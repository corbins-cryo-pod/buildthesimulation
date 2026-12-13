"""Rebuild the preselected subset with the fresh 50 um calibration."""
import json,sys
import numpy as np
from pathlib import Path
from freeze import line
root=Path(sys.argv[1])
ids=[r['cell']for r in json.loads((root/'narrow.json').read_text())['bank']]
alt={r['cell']:r['weights'] for r in json.loads((root/'fit50.json').read_text())['bank']}
with (root/'adapt.plan').open('w')as f:
    for row in (root/'subset.plan').read_text().splitlines():
        name=row.split()[0];bits=int(name[1:])
        v=sum((np.array(alt[c]) for i,c in enumerate(ids) if bits>>i&1),start=np.zeros(32))
        f.write(line(name,v))
