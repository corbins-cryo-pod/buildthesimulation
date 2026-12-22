"""Check each die's GDS metal connectivity against its exported netlist.

Run with one or more mask ZIPs, or --catalog after npm ci. Needs gdstk.
This is a two-dimensional connectivity check. It cannot verify fabrication
tolerances, layer access, needle shafts, dielectric coverage or device safety.
"""
import argparse
import csv
import io
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

import gdstk


ROOT = Path(__file__).resolve().parents[1]
# Use the exact same export entry point as the UI. The independent readback
# below only sees the resulting files, never the in-memory router geometry.
GENERATE = """
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PRESETS } from './src/lib/designer/catalog.js';
import { fromPreset } from './src/lib/designer/project.js';
import { geometry } from './src/lib/designer/device.js';
import { routeDesign } from './src/lib/designer/routing.js';
import { checkDesign } from './src/lib/designer/checks.js';
import { designReview } from './src/lib/designer/review.js';
import { fileFor } from './src/lib/designer/download.js';
for (const preset of PRESETS) {
  const doc = fromPreset(preset), g = geometry(doc);
  const result = routeDesign(doc.contacts, doc.routing, undefined, g);
  result.checks = checkDesign(doc.contacts, doc.routing, result, g);
  result.checks = designReview(doc, result);
  writeFileSync(join(process.argv[2], preset.id+'.zip'), fileFor(doc, result, 'zip').body);
}
"""


def require(ok, message):
    if not ok:
        raise ValueError(message)


def verify(path, scratch):
    with zipfile.ZipFile(path) as archive:
        def read(name, limit):
            entries = [e for e in archive.infolist() if e.filename == name]
            require(len(entries) == 1, f"Expected one {name}")
            require(entries[0].file_size <= limit, f"{name} exceeds the reader limit")
            return archive.read(entries[0])

        project = json.loads(read("project.json", 64_000_000))
        rows = list(csv.DictReader(io.StringIO(read("netlist.csv", 8_000_000).decode("utf-8"))))
        scratch.write_bytes(read("interface.gds", 128 * 1024**2))

    library = gdstk.read_gds(str(scratch))
    require(math.isclose(library.unit, 1e-6) and math.isclose(library.precision, 1e-9),
            "Expected micrometre layout units and a 1 nm grid")
    die = next((cell for cell in library.cells if cell.name == "DIE"), None)
    require(die is not None, "Missing DIE cell")
    contacts = project["contacts"]
    require(0 < len(contacts) == len(rows) <= 4096, "Contact and net counts must agree")
    require(sorted(int(r["channel"]) for r in rows) == list(range(1, len(contacts)+1)),
            "Channels must be a one-to-one map into contact order")
    planes = {m: [] for m in range(1, project["routing"]["layers"] + 1)}
    for row in rows:
        site = contacts[int(row["channel"]) - 1]
        name = site["id"]
        require(row["status"] == "routed", f"{name} is {row['status']}")
        require(row["pad_id"] == "P-" + name, f"{name} has a mismatched connector ID")
        # Probe the annular wall instead of its empty centre. All other site
        # shapes contain their centre, irrespective of the rotation angle.
        dx = (site["w"] + site["inner"]) / 4 if site["shape"] == "ring" else 0
        contact = (site["x"] + dx, -site["y"])
        pad = (float(row["pad_x_um"]), -float(row["pad_y_um"]))
        planes[int(row["layer"])].append((name, pad, contact))

    for plane, nets in planes.items():
        shapes = die.get_polygons(layer=plane, datatype=0)
        regions = gdstk.boolean(shapes, [], "or", precision=0.001) if shapes else []
        boxes = [(region.bounding_box(), region) for region in regions]
        seen = {}
        for name, (x, y), contact in nets:
            hits = [i for i, (((x0, y0), (x1, y1)), region) in enumerate(boxes)
                    if x0 <= x <= x1 and y0 <= y <= y1 and region.contain(x, y)]
            require(len(hits) == 1, f"M{plane} pad for {name} has {len(hits)} matching regions")
            index = hits[0]
            require(index not in seen, f"M{plane} short between {name} and {seen.get(index)}")
            seen[index] = name
            require(regions[index].contain(*contact), f"M{plane} {name} cannot reach its pad")
        require(len(regions) == len(nets), f"M{plane} has unassigned or disconnected metal")
    return len(rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", nargs="*", type=Path, help="Designer mask ZIP files")
    parser.add_argument("--catalog", action="store_true", help="Also generate and test every preset")
    args = parser.parse_args()
    if not args.files and not args.catalog:
        parser.error("Supply a mask ZIP or --catalog")
    failed = checked = 0
    with tempfile.TemporaryDirectory(prefix="designer-gds-") as temp:
        folder = Path(temp)
        if args.catalog:
            subprocess.run(["node", "--input-type=module", "-", temp], check=True,
                           cwd=ROOT, input=GENERATE, text=True)
            generated = sorted(folder.glob("*.zip"))
            require(generated, "No catalog files generated")
            args.files.extend(generated)
        for path in args.files:
            try:
                count = verify(path, folder / "layout.gds")
            except (OSError, ValueError, RuntimeError, KeyError, TypeError, csv.Error, zipfile.BadZipFile) as error:
                failed += 1
                print(f"FAIL {path.name} — {error}", file=sys.stderr)
            else:
                checked += count
                print(f"OK {path.name} — {count} single-die connections")
    print(f"Checked {len(args.files)} designs, {checked} connections in passing designs, {failed} failed")
    return int(failed > 0)


if __name__ == "__main__":
    sys.exit(main())
