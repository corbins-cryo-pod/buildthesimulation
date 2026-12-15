"""Replay every subset of each archived eight-cell group, without fitting."""
import json
from pathlib import Path
import sys
from experiment import read, replay, score

HERE = Path(__file__).resolve().parent
INPUT = json.loads((HERE / 'frozen-eight.json').read_text())
GRIDS = ('2.5', '5')
GAINS = (100, 95, 105)

def commands(group, gain):
    assert gain in GAINS and len(group) == len({x['id'] for x in group}) == 8
    pads = [j for r in group for j, a in r['w']]
    assert len(pads) == len(set(pads))
    result = {}
    for mask in range(256):
        active = [r for i, r in enumerate(group) if mask >> i & 1]
        weights = sorted([j, round(a * gain / 100, 8)] for r in active for j, a in r['w'])
        assert all(abs(a) <= .5 for j, a in weights)
        result[f'm{mask}'] = dict(targets=[r['id'] for r in active], w=weights)
    return result

def label(mesh, gain):
    return 'control-' + mesh + '-' + str(gain)

if __name__ == '__main__':
    root, seed, mesh = sys.argv[1:4]
    assert mesh in GRIDS
    for gain in GAINS:
        replay(Path(root) / seed, commands(INPUT['groups'][seed], gain), label(mesh,gain), mesh)
