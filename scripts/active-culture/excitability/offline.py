"""Build the downloadable interactive report and numerical supplement after audit.py."""
import json,sys,zipfile
from pathlib import Path
dest=Path(sys.argv[1]); work=Path(sys.argv[2])
dest.mkdir(exist_ok=True,parents=True)
base=Path('public/models/cortex/validation')
model=base/'culture/excitability'
page=Path('public/simulations/crystal-palace/validation/culture/active/steering/network/excitability/index.html')
html=page.read_text()
html=html.replace('@import url("/models/cortex/validation/culture/replay/fonts.css");',(base/'culture/replay/fonts.css').read_text())
html=html.replace('<nav><a href="../sensitivity/">Synaptic study</a><a href="../">Connected network</a></nav>','<nav><a href="#all">All sweeps</a><a href="#methods">Protocol</a></nav>').replace('<details>','<details id="methods">')
data={str(f.relative_to(base)):json.loads(f.read_text()) for f in [model/'results.json',*model.glob('wave-*.json')]}
for row in data['culture/excitability/results.json']['sweeps']:
    name='sweep-'+str(row['sweep'])+'.json'
    obj=json.loads((base/name).read_text())
    data[name]={k:obj[k] for k in ['sweep','specimen','offset','raw','native']}
js=(model/'plot.js').read_text().replace('export ','')+'\n'+(model/'app.js').read_text().split('\n',1)[1]
bundle='<script>window.offline='+json.dumps(data,separators=(',',':')).replace('</','<\\/')+';\n'+js+'</script>'
html=html.replace('<script type="module" src="/models/cortex/validation/culture/excitability/app.js"></script>',bundle)
html=html.replace('</body>','<!--\n'+(base/'culture/replay/FONT-LICENSES.txt').read_text().replace('--','—')+'\n--></body>')
assert 'type="module"' not in html and 'src="/models' not in html and 'window.offline=' in html
(dest/'Neuron-Firing-Lab.html').write_text(html)
with zipfile.ZipFile(dest/'Neuron-Firing-Data.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
    for f in [*sorted(work.glob('trace-*.csv')),work/'convergence.csv',work/'scores.csv',work/'bias.csv',model/'results.json']:
        z.write(f,f.name)
    for prefix in ['','delayed/']:
        for file in ['frozen.json','ensemble.json']:
            z.write(work/(prefix+file),('fitted/' if prefix else 'adaptation/')+file)
    z.writestr('README.txt',"""Crystal Palace 06 R   /   Somatic current clamp   /   14 December 2026
Specimen 571654895, one archived human cell. Each trace CSV is one sweep.
Recorded voltage already includes the stored -14 mV offset. Do not apply it twice.
ms = time relative to current onset. All voltage columns in mV.
recording = human, native = archived Allen replay, original = network template,
adapt = separately fitted adaptation model, delay = fitted cable with transient current.
Test sweeps 58, 54, 14, 12. Training sweeps 51, 41, 68, 15.
scores.csv uses the sample times of each recorded trace. matched_5ms counts one-to-one
matches within 5 ms. rmse_mV uses the entire trace including baseline and tail.
times_ms is a space-separated list of observed threshold crossings, empty if none.
convergence.csv uses the solver clock. step_us is in microseconds. times in milliseconds.
bias.csv uses the 120 pA command and varies only the holding current (bias, in pA).
Both audit CSVs use count = spikes and times = space-separated spike latencies in ms.
Parameter vectors in order: leak reversal mV, relative dendrite area, relative
dendritic coupling, capacitance, leak, dendritic sodium, somatodendritic potassium,
AIS sodium, somatic sodium, post-spike increment nS, decay ms, transient strength nS
(last entry is absent or zero in adaptation only). Fit scores are arbitrary optimization
loss units. Ensemble members are correlated candidates from a single search.
Each row of results.json controls and candidates follows the sweep order in sweeps.
The case codes step10, step5, step2.5 specify microseconds. noAfter removes
spike-triggered adaptation. noTransient removes the delayed outward conductance.
Source https://api.brain-map.org/api/v2/well_known_file_download/618228920
Methods https://github.com/corbins-cryo-pod/buildthesimulation/blob/research/neuron-validation-workstation/docs/cortex/PALACE_EXCITABILITY.md
""")
