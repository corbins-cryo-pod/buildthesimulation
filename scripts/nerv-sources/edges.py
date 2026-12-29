"""Digitize CC BY 4.0 Sukumar et al. (2022) eLife 81476, Figs 1C/D and 2.

This is a pixel measurement of published results. It never accesses the
authenticated Dryad archive. Requires Python 3.11+, numpy, Pillow, Poppler.
"""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess
import tempfile
import urllib.request

import numpy as np
from PIL import Image

PDF = 'https://pmc-oa-opendata.s3.amazonaws.com/PMC9642991.1/PMC9642991.1.pdf'
SHA256 = 'b1a106865054b64f9846a92a9bd6ae844b4d57e6229571c361221a99cf47f4a8'
SPEEDS = [15,20,30,45,60,90,120,180]
# Measured source coordinates, in pixels. Each of the two rows of plots
# has three sub-rows of 15 independent repeats. Zero based, top to bottom.
TEMPORAL_Y = (576,716,856)
SPATIAL_Y = (1057,1197,1337)
CENTER = (326.5,688.0,1047.0,1401.0)
PITCH = 77/15


def marks(panel, line, center, half, threshold=145):
    # Three adjacent scanlines reduce antialiasing sensitivity. Ascertain
    # dark contiguous marks, then use their ink centroid for location.
    offset = int(center-half)
    band = np.median(panel[line-1:line+2,offset:int(center+half)],axis=0)
    active = (band < threshold).astype('int8')
    indexes = np.flatnonzero(np.diff(np.r_[0,active,0])).reshape(-1,2)
    ticks = []
    for a,b in indexes:
        assert a>0 and b<len(band),(line,center,half,threshold,a,b)
        tick = np.average(np.arange(a-1,b+1),weights=255-band[a-1:b+1])
        ticks.append(tick+offset)
    return np.array(ticks)


def digitize(panel):
    assert panel.shape==(1430,2300,3)
    gray=panel[:,:,0]
    # Figure 1C, 100 ms at 30 mm/s, independently fixes 3 mm in 117 px.
    # Figure 1D prints 3 mm under an identically long bar. Its caption says
    # 2 mm. We use the scale consistent with the time-domain rasters.
    for y in (737,1221):
        x=np.flatnonzero(gray[y,430:575]<140)+430
        assert x[0]==449 and x[-1]==565 and len(x)==117
    result=[]
    disagreements=[]
    residual=[]
    n_tested=0
    for i,v in enumerate((30,60,90)):
        for j,angle in enumerate((-10,-5,5,10)):
            center=CENTER[j]
            repeats=[]
            deltas=[]
            for repeat in range(15):
                dy=round((repeat+.5)*PITCH)
                spatial=marks(gray,SPATIAL_Y[i]+dy,center,112)
                # The temporal panel is a second rendering of the same
                # events at a different horizontal scale. Compare event
                # spacing after removing the unknown plot origin.
                temporal=marks(gray,TEMPORAL_Y[i]+dy,center,120/(i+1))
                if len(spatial)==len(temporal):
                    deltas.extend(temporal-spatial/(i+1))
                else:
                    disagreements.append((v,angle,repeat+1,len(temporal),len(spatial)))
                # Check thresholds 110, 145, 180 and neighboring scanlines.
                sizes=[len(marks(gray,SPATIAL_Y[i]+dy+delta,center,112,cut))
                       for delta in (-1,0,1) for cut in (110,145,180)]
                assert np.median(sizes)==len(spatial)
                n_tested+=len(sizes)
                pos=(spatial-center)*3000/117 # µm from spatial panel midpoint
                assert np.max(np.abs(pos))<4000 and np.all(np.diff(pos)>0)
                repeats.append(np.rint(pos).astype(int).tolist())
            residual.extend(np.array(deltas)-np.median(deltas))
            result.append(dict(speed=v,angle=angle,repeats=repeats))
    assert disagreements==[(60,-10,12,13,15)] # one merged temporal cluster
    assert np.max(np.abs(residual))<.22
    total=sum(len(row) for item in result for row in item['repeats'])
    assert total==2658,(total,[sum(map(len,a["repeats"])) for a in result])
    print('Figure 1D, 180 rasters,',total,'ticks,',n_tested,'threshold/offset checks')
    print('1C vs 1D counts disagree in',disagreements)
    print('Largest residual',round(float(np.max(np.abs(residual))),3),'temporal pixel')
    return result


def groups(panel):
    assert panel.shape==(594,1842,3)
    panel=panel.astype(float)
    red=panel[:,:,0]-panel[:,:,2]
    means=[]
    # In each plot use the midpoint of the longest vertical run of the
    # class color at the sampled speed, with its half extent as the SEM.
    for i,x0 in enumerate((108,162,237,312,366,441,495,570)):
        for name,color in [('FA-I',red),('SA-I',-red)]:
            row=dict(speed=SPEEDS[i],kind=name)
            for dx,limit,field in [(0,125,'mean'),(629.5,300,'peak'),(1251.8,25,'count')]:
                x=round(x0+dx)
                y=np.flatnonzero(color[:,x-1:x+2].max(axis=1)>100)
                y=max(np.split(y,np.flatnonzero(np.diff(y)>1)+1),key=len)
                mid=(y[0]+y[-1])/2
                mean=limit*(519.5-mid)/503.5
                sem=limit*len(y)/1007
                row[field]=[round(float(mean),1),round(float(sem),1)]
            means.append(row)
    assert len(means)==16
    return means


def build(cache,out):
    cache.mkdir(exist_ok=True,parents=True)
    out.mkdir(exist_ok=True,parents=True)
    pdf=cache/'9642991.pdf'
    if not pdf.exists(): urllib.request.urlretrieve(PDF,pdf)
    assert hashlib.sha256(pdf.read_bytes()).hexdigest()==SHA256
    with tempfile.TemporaryDirectory() as folder:
        base=Path(folder)/'fig'
        subprocess.run(['pdfimages','-f','3','-l','6','-png',str(pdf),str(base)],check=True)
        with Image.open(str(base)+'-000.png') as fig1:
            rows=digitize(np.asarray(fig1))
        with Image.open(str(base)+'-001.png') as fig2:
            means=groups(np.asarray(fig2))
    encode=lambda v: json.dumps(v,separators=(',',':'))
    dest=out/'sukumar.mjs'
    dest.write_text('// Digitized from Sukumar et al., eLife 81476, Figs. 1C–D and 2 (CC BY 4.0).\n'
                    '// Relative positions in µm, approximate. See docs/nerv/references.md.\n'
                    + 'export const edgeScans='+encode(rows)+';\n'
                    + 'export const edgeMeans='+encode(means)+';\n')
    print(dest,dest.stat().st_size,'bytes')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('cache',type=Path)
    p.add_argument('--out',type=Path,default=Path('public/nerv/recordings'))
    a=p.parse_args()
    build(a.cache,a.out)
