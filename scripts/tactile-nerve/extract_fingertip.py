"""Rebuild fingertip.json from the Delhaye et al. CC BY 4.0 deposition.

Run python extract_fingertip.py from a fresh directory (Python 3, scipy, numpy).
The three files below will download from Zenodo if absent (~128 MB total).
Pass a directory as argument to use its copies. MATLAB binary data are read
with scipy.io without executing MATLAB code. The table layout is specific
to the three exact source versions checked here.
"""
from pathlib import Path
import io
import sys
import json
import hashlib
from urllib.request import urlopen

import numpy as np
import scipy.io

BASE = 'https://zenodo.org/api/records/4818439/files/'
DIGEST = {
    'data_summary.mat':'cdebecfaf58a92e99907bbb17acbeba07c35c2dd025544e00998d66d837b74b7',
    'U104-02-trans1.mat':'a6e82e67d7feaa415876652423508158311e01a9e37d53fb815e4f7c0f5ccee8',
    'U103-03-trans1.mat':'a93000c3d30083180c64349a22c607089d6af9bd22c966d5b47cd440aa8fa68c',
}
directory = Path(sys.argv[1]) if len(sys.argv)>1 else Path('.')

def load_table(name, summary=False):
    path = directory / name
    if not path.exists():
        with urlopen(BASE + name + '/content',timeout=180) as connection:
            data = connection.read()
        if hashlib.sha256(data).hexdigest()!=DIGEST[name]:
            raise ValueError('Unexpected Zenodo file: '+name)
        path.write_bytes(data)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=DIGEST[name]:
        raise ValueError('Source hash mismatch: '+name)

    # Embedded MATLAB 5 MCOS table. Read only the first inner structure.
    raw = scipy.io.loadmat(path,simplify_cells=True)['__function_workspace__'].tobytes()
    assert raw[:4] == b'\x00\x01IM'
    end = 16 + int.from_bytes(raw[12:16],'little')
    head = b'MATLAB 5.0 MAT-file'.ljust(124,b' ') + raw[:4]
    workspace = scipy.io.loadmat(io.BytesIO(head+raw[8:end]),simplify_cells=True)
    block = workspace['__function_workspace__'].item().MCOS[0][3]
    fields, values = (block[7],block[2]) if summary else (block[4],block[5])
    assert len(fields)==len(values)==len(set(fields))
    return dict(zip(fields,values))

def extract():
    result = {
        'credit':'Adapted from Benoit P. Delhaye, Ewa Jarocka, Allan Barrea, Jean-Louis Thonnard, Benoni B. Edin and Philippe Lefèvre (2021). High-resolution imaging of skin deformation shows that afferents from human fingertips signal slip onset. Zenodo, CC BY 4.0. Six trials selected, indices rebased and forces subsampled.',
        'doi':'https://zenodo.org/records/4818439',
        'license':'CC BY 4.0',
        'licenseURL':'https://creativecommons.org/licenses/by/4.0/',
        'paper':'https://doi.org/10.7554/eLife.64679',
        'durationMs':6900, 'forceStepMs':20,
        'method':'Right median nerve microneurography in separate fingertip trials. Each recording starts at the first sample of its trial. Events from the published spk matrix have 1 ms resolution. Contact, release and movement times use the study’s MATLAB indices minus one. Movement markers refer to the glass plate, not exact local slip onset. Filtered normal and tangential force channels are sampled every 20 ms and rounded to 0.001 N. No raw voltage or simultaneous population recording.',
        'protocol':'The plate pressed against a fixed fingertip with a target normal force of 4 N. It moved 8 mm at 5.5 mm/s and returned 12 mm. A hydrophobic coating reduced friction relative to plain glass.',
        'sha256':DIGEST,'records':[]
    }
    metadata=load_table('data_summary.mat',True)
    for name in list(DIGEST)[1:]:
        idx, = np.flatnonzero(metadata['FileNameUCL']==Path(name).stem)
        row={key:vals[idx] for key,vals in metadata.items()}
        a=load_table(name)
        assert not row['isVoid'] and row['TargetNF']==4 and row['WithinCA']==1
        assert a['spk'].shape==(6901,40)
        for trial in [11,31,16]:
            j=trial-1
            assert not row['isInvalid'][j]
            direction={'R':'Radial','P':'Proximal'}[row['Direction_str'][j]]
            surface={'glass':'plain','rainoff':'coated'}[row['Material_str'][j]]
            kind={'SAI':'SA-I','FAI':'FA-I'}[row['UnitType']]
            finger={2:'Index',3:'Middle'}[int(row['Digit'])]
            # Each column records 0 to 6,900 ms, including the end sample.
            spk=a['spk'][:,j]
            assert np.isin(spk,[0,1]).all() and spk[-1]==0
            times=np.flatnonzero(spk==1)
            assert np.diff(times).min()>=1 and times.size==int(spk.sum())
            # Check the time base against instantaneous frequency in the source.
            mid=(times[:-1]+times[1:])//2
            assert np.median(np.abs(1000/np.diff(times)-a['fq'][mid,j]))<1
            def force(key):
                v=a[key][:,j]
                assert np.isfinite(v).all()
                return np.round(v[::20],3).tolist()
            contact=int(row['contactIdx'][j])-1
            release=int(row['releaseIdx'][j])-1
            f0,f1=(int(t)-1 for t in row['fwdIdx'][j])
            b0,b1=(int(t)-1 for t in row['bwdIdx'][j])
            assert 0<contact<f0<f1<b0<b1<release<6900
            assert abs((f1-f0)*.0055-8)<.15 and abs((b1-b0)*.0055-12)<.2
            result['records'].append(dict(
                type=kind,unit=str(row['Unit']),trial=trial,finger=finger,
                direction=direction,surface=surface,gesture=direction+' · '+surface,
                stimulus=f'{direction} movement on {surface} glass, then reversal.',
                spikesMs=times.tolist(),count=len(times),
                contactMs=contact,forwardMs=f0,forwardEndMs=f1,
                backwardMs=b0,backwardEndMs=b1,releaseMs=release,
                normalN=force('fzFilt'),tangentialN=force('ftFilt')))
    return result

if __name__=='__main__':
    Path('fingertip.json').write_text(json.dumps(extract(),ensure_ascii=False,
        allow_nan=False,separators=(',',':'))+'\n',encoding='utf-8')
