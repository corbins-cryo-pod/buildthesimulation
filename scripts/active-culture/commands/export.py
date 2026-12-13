"""Assemble an offline replay, a data archive and the static website assets."""
import hashlib
import json
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root, out = map(Path, sys.argv[1:])
results = root / 'results'
web = Path('public/models/cortex/validation/culture')
player = web / 'optimization'
template = Path('public/simulations/crystal-palace/validation/culture/active/steering/network/optimization/index.html')
study = (results / 'study.json').read_text()
data = json.loads(study)
records = data.pop('records')
assert len(records) == 40
for i in range(4):
    subset = records[i * 10:(i + 1) * 10]
    (player / f'round-{i+1}.json').write_text(json.dumps(subset, separators=(',', ':')) + '\n')
(player / 'study.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
out.mkdir(exist_ok=True)
page = template.read_text().replace('@import url("/models/cortex/validation/culture/replay/fonts.css");',
                                    (web / 'replay/fonts.css').read_text())
page = page.replace('<a id="home" href="../">← Return to the ten-pattern experiment</a>', '')
page = page.replace('<a href="../volume/">Explore implant geometry and scarring in a 3D culture →</a>', '')
script = '\n'.join((player / f).read_text().replace('export function ', 'function ') for f in ('events.js', 'player.js'))
license_text = (web / 'replay/FONT-LICENSES.txt').read_text()
page = page.split('<script type="module"')[0] + '<script>\n' + script + '\nwindow.ready=playback(' + study + ',{numbers,unpack,when,evaluate});\n</script>\n<!-- ' + license_text + ' -->\n</body></html>\n'
(out / 'Connected-Steering.html').write_text(page)
readme = """Connected steering • synthetic culture • 40 paired commands
============================================================
Start with patterns.csv and cells.csv. Read summary.json for the original
ten (1-10), 30 additional commands (11-40), four separate rounds and
the full set (1-40). Each group has 1,000 targets. Cell IDs start at 1.
The cell table gives the four global pattern numbers assigned to each cell.

before = original joint spatial steering, evaluated WITH synapses.
fit = retuned first pulse plus a later waveform, evaluated WITH synapses.
For each pattern, its own first replay guided its adjustments. These are
in-sample scores in a fixed simulated culture. No hardware calibration or
claim of safe experimental inputs is supplied. Every run starts at rest.

The event tables have 10,000 rows, one row per cell. Time indices are
first observed voltage samples at 0.01 ms per step. -1 means absent.
The opening pulse ends at step 50 and monitoring begins at step 51.
The strict target rule requires full_end plus positive steps at both
side tips. The strict off-cue rule counts any soma or terminal crossing.
Full requires soma and main tip with an earlier shaft crossing. A single
error disqualifies the cell across all 40 patterns. prior_full is the
earlier simplified calibration model classification, not the baseline.
The extra 30 ms audit and voltages are for pattern 1, cell 6380 only
for the voltage traces. Full population event tables are included there.

sites counts the union of driven contacts, ignoring roundoff. abs_nC sums
the absolute charge of all phases on all contacts including returns.
peak_phase_nC is the largest absolute charge of one phase on one contact.
bank_uA is the largest instantaneous sum over one polarity. Each stored
weight vector is a little-endian float64 numerical array, 210 rows by
385 columns, x advancing first. Original and fit-main are signed weights
for the opening pulse. The fit-late array multiplies envelope.csv. Weights
are in model µA and are inputs to an idealized field solver. Positions are
in µm. spaced.csv contains the calibration data and AIS centers.

Code and full definitions
https://github.com/corbins-cryo-pod/buildthesimulation/blob/research/neuron-validation-workstation/docs/cortex/PALACE_CONNECTED_STEERING.md
"""
checks = []
with ZipFile(out / 'Connected-Steering-Data.zip', 'w', compression=ZIP_DEFLATED, compresslevel=6) as archive:
    def add(name, content):
        checks.append(hashlib.sha256(content).hexdigest() + '  ' + name)
        archive.writestr(name, content)
    add('README.txt', readme.encode())
    for name in ('summary.json', 'patterns.csv', 'cells.csv', 'extension.csv'):
        add(name, (results / name).read_bytes())
    for name in ('masks', 'envelope.csv', 'spaced.csv', 'spaced.txt', 'plan'):
        add('model/' + name, (root / name).read_bytes())
    for p in range(1, 41):
        for group in ('before', 'fit'):
            name = f'{group}-{p}.csv'
            add('events/' + name, (root / name).read_bytes())
        for tag, name in [('before', f'base-all-{p}-40-steered'), ('fit-main', f'fit-{p}-main'), ('fit-late', f'fit-{p}-late')]:
            add(f'weights/{p:02}-{tag}.bin', (root / (name + '.bin')).read_bytes())
    for name in sorted([*root.glob('*-extended.csv'), *root.glob('*-trace-6380.csv')]):
        add('audit/' + name.name, name.read_bytes())
    archive.writestr('SHA256SUMS.txt', '\n'.join(checks) + '\n')
