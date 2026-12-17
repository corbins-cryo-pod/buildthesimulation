"""Validate the checker against five deliberate faults in disposable copies."""

import json
import shutil
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from klayout import db

from verify import coupons, inspect, test_strip


def main(src, work):
    spec = json.loads((src / "spec.json").read_text())
    d = next(d for d in spec["designs"] if d["id"] == "S28")
    shutil.copyfile(src / "S28-sites.csv", work / "S28-sites.csv")
    shutil.copyfile(src / "coupon-index.csv", work / "coupon-index.csv")

    def trial(name, f, edit, verify):
        ly = db.Layout()
        ly.read(str(src / (f + ".gds")))
        edit(ly)
        ly.write(str(work / (f + ".gds")))
        try:
            verify()
        except ValueError as e:
            print(name, "=>", e)
        else:
            raise RuntimeError("Mutation escaped", name)

    def trench(ly):
        ly.cell("U_S28").shapes(ly.find_layer(1, 0)).clear()

    def bridge(ly):
        ly.top_cell().shapes(ly.find_layer(52, 0)).insert(db.Box(-2000, -200, 11000, 200))

    def comb(ly):
        ly.cell("COMB_1700").shapes(ly.find_layer(42, 0)).insert(db.Box(-83000, -200, 83000, 200))

    def optical(ly):
        ly.cell("U_S28").shapes(ly.find_layer(91, 0)).insert(db.Box(-8000, -8000, 8000, 8000))

    def grid(ly):
        r = next(ly.top_cell().each_inst())
        r.transform(db.Trans(10, 0))

    for n, e in [("10 nm row error", grid), ("Removed trench", trench), ("Optical overlap", optical)]:
        trial(n, "S28", e, lambda: inspect(work, spec, d))
    trial("Metal bridge", "STRIP", bridge, lambda: test_strip(work, spec))
    trial("Comb short", "COUPON", comb, lambda: coupons(work, spec))


if __name__ == "__main__":
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent
    with TemporaryDirectory() as folder:
        main(source, Path(folder))
    print("Rejected all five deliberately altered layouts.")
