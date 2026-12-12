"""Extract selected, aligned Allen NWB windows and solve the same commands in NEURON.
Usage and scope in docs/cortex/PALACE_VALIDATION.md. No web solution is read.
"""
from importlib.machinery import SourceFileLoader
from pathlib import Path
import sys, hashlib, json
import h5py
import numpy as np
from neuron import h, __version__

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'public/models/cortex/validation'
source = Path(sys.argv[1])
sha = hashlib.sha256(source.read_bytes()).hexdigest()
assert sha == '6f03d3f64902cc538dfe4885d3e08c040bbe6aa88604ab1f235a68526faed479'
assert __version__ == '9.0.1'
model = SourceFileLoader('pinned', str(ROOT/'scripts/cortex-active-model.py')).load_module()
model.load_mechanisms()
OUT.mkdir(exist_ok=True, parents=True)

def extract(f, sweep):
    stimulus = f[f'stimulus/presentation/Sweep_{sweep}']
    recording = f[f'acquisition/timeseries/Sweep_{sweep}']
    assert int(f['general/aibs_specimen_id'][()]) == 571654895
    assert stimulus['data'].attrs['unit'] == b'Amps' and recording['data'].attrs['unit'] == b'Volts'
    for stream in [stimulus, recording]:
        assert stream['starting_time'].attrs['rate'] == 50000 and stream['data'].attrs['conversion'] == 1
    assert recording['starting_time'][()] == stimulus['starting_time'][()]
    # The first transient is the acquisition test pulse. Keep just the main square.
    cmd = stimulus['data'][:].astype(float)*1e12
    changes = np.flatnonzero(abs(np.diff(cmd)) > .01)+1
    assert len(changes) == 4
    on, off = changes[-2:]
    duration = int((off-on)//50)
    assert duration in (3,1000) and (off-on)==duration*50
    start, tail = (20, 47) if duration==3 else (100,100)
    lo, hi = on-start*50, off+tail*50
    amp = int(round(cmd[on]))
    assert np.allclose(cmd[on:off],amp,atol=.001)
    assert not np.any(cmd[lo:on]) and not np.any(cmd[off:hi+1])
    # Keep the bias distinct. Add it as DC on the model side only.
    bias = round(float(recording['bias_current'][()])*1e12, 5)
    raw = recording['data'][lo:hi+1].astype(float)*1000
    stride=1 if duration==3 else 5
    r = dict(schema='palace-current-clamp/1', specimen=571654895, sweep=sweep, sourceSha256=sha,
             source='https://api.brain-map.org/api/v2/well_known_file_download/618228920',
             sampleMs=stride/50, start=start, duration=duration, tail=tail, amp=amp, bias=bias,
             dt=.005, dx=40, settle=100, offset=-14, firstSample=int(lo), neuron=__version__,
             raw=np.round(raw[::stride],4).tolist())
    return r

def solve(r):
    sections, soma, stub, center = model.make_cell(r['dx'])
    h.CVode().active(0)
    h.secondorder=0
    h.dt=r['dt']
    h.steps_per_ms=1/h.dt
    clamp=h.IClamp(soma(.5))
    clamp.delay=0
    clamp.dur=1e9
    clamp.amp=r['bias']/1000
    h.finitialize(-80)
    for _ in range(round(r['settle']/h.dt)):
        h.fadvance()
    output = [soma(.5).v]
    for span, amp in [(r['start'],0),(r['duration'],r['amp']),(r['tail'],0)]:
        clamp.amp=(r['bias']+amp)/1000
        for k in range(1,round(span/h.dt)+1):
            h.fadvance()
            if k%round(r['sampleMs']/h.dt)==0:
                output.append(soma(.5).v)
    assert len(output)==len(r['raw']) and np.isfinite(output).all()
    r['native']=np.round(output,4).tolist()
    print(r['sweep'],r['amp'],r['bias'],max(output),flush=True)
    (OUT/f"sweep-{r['sweep']}.json").write_text(json.dumps(r,separators=(',',':'))+'\n')

with h5py.File(source) as f:
    for n in (list(map(int,sys.argv[2:])) or [15,14,12,68,41,51,54,58]):
        solve(extract(f,n))
