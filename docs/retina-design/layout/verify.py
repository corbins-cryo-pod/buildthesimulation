"""Independent stream readback and geometry checks with KLayout.

This reports agreement to a design intent, not compliance with a foundry deck.
The verifier intentionally does not import the GDS generation code.
"""

from __future__ import annotations

import csv
import json
from math import acos, ceil, cos, floor, pi, radians, sin, sqrt
from pathlib import Path

from klayout import db

DBUM = 0.001


def require(value, error):
    if not value:
        raise ValueError(error)


def open_cell(path):
    ly = db.Layout()
    ly.read(str(path))
    require(abs(ly.dbu - DBUM) < 1e-12, f"Bad database unit in {path.name}")
    tops = list(ly.top_cells())
    require(len(tops) == 1, f"{path.name} has {len(tops)} top cells")
    return ly, tops[0]


def reg(ly, cell, layer):
    idx = ly.find_layer(layer, 0)
    return db.Region() if idx is None else db.Region(cell.begin_shapes_rec(idx)).merged()


def loadcsv(path):
    with path.open(newline="", encoding="utf-8") as file:
        return list(csv.DictReader(file))


def intended(spec, d):
    # Independent half-pitch raster. Only columns matching row parity belong.
    p = d["pitch"]
    high = spec["width"] - 2 * spec["edge"]
    jm = floor((high - 2 * p / sqrt(3)) / (sqrt(3) * p) + 1e-11)
    im = floor((high - p) / p + 1e-11)
    dest = {}
    for j in range(-jm, jm + 1):
        for x in range(-im, im + 1):
            if (x - j) % 2:
                continue
            xy = (round(x * p * 500), round(j * p * sqrt(3) * 500))
            dest[xy] = ((x - j % 2) // 2, j)
    return dest


def centers(ly, top, name):
    out = []
    for inst in top.each_inst():
        require(ly.cell(inst.cell_index).name == name, "Unexpected unit reference")
        for tr in inst.cell_inst.each_trans():
            require(tr.angle == 0 and not tr.is_mirror(), "Unexpected array transform")
            out.append((tr.disp.x, tr.disp.y))
    return out


def separation(a, b, start, stop):
    """Bracket nearest KLayout Euclidean edge distance on the 1 nm grid."""
    require((a & b).is_empty(), "Geometric intersection")
    while start + 1 < stop:
        mid = (start + stop) // 2
        if a.separation_check(b, mid).is_empty():
            start = mid
        else:
            stop = mid
    return start, stop


def area_error(shape, area):
    return abs(shape.area() * DBUM**2 / area - 1) * 100


def cap(radius, distance):
    if distance >= radius:
        return 0.0
    return radius * radius * acos(distance / radius) - distance * sqrt(
        radius * radius - distance * distance
    )


def sweep(workdir, spec):
    """Compare a continuous annulus with the drawn isolated unit at 72 directions.

    Components of a 0.25 um alignment error are rounded to the database grid.
    The circle intersects only shallow, disjoint segments of the side faces.
    """
    out = []
    for d in spec["designs"]:
        stem = d["id"]
        ly, t = open_cell(workdir / (stem + ".gds"))
        u = ly.cell("U_" + stem)
        dti = reg(ly, u, 1)
        ring = reg(ly, u, 3).sized(100)
        p = d["pitch"]
        faces = [a * pi / 3 for a in range(6)]
        rr = d["outer"] + 0.10
        inrad = d["inner"] - 0.10
        require(rr + 0.251 < (p - 1.7) / sqrt(3), "Check potential cap overlap")
        require(rr + 0.251 < (p + 1.7) / 2, "Return extends beyond the trench")
        for direction in range(0, 360, 5):
            dx, dy = round(250 * cos(radians(direction))), round(250 * sin(radians(direction)))
            shifted = ring.moved(dx, dy)
            s = (shifted & dti).area() * DBUM**2
            ds = [p / 2 - 0.85 - (dx * cos(a) + dy * sin(a)) * DBUM for a in faces]
            analytic = sum(cap(rr, h) - cap(inrad, h) for h in ds)
            require((s > 0) == (min(ds) < rr), "Projected overlap disagrees with analytic sign")
            require(abs(analytic - s) < 0.025, "Projection disagreement greater than 0.025 um²")
            out.append(
                dict(
                    design=stem,
                    angle_deg=direction,
                    dx_nm=dx,
                    dy_nm=dy,
                    min_margin_um=round(min(ds) - rr, 6),
                    analytic_overlap_um2=round(analytic, 6),
                    klayout_overlap_um2=round(s, 6),
                    abs_error_um2=round(abs(s - analytic), 6),
                )
            )
    return out


def inspect(workdir, spec, d):
    label = d["id"]
    ly, t = open_cell(workdir / (label + ".gds"))
    require(t.name == "DIE_" + label, "Bad cell name")
    c = ly.cell("U_" + label)
    out = centers(ly, t, c.name)
    wanted = intended(spec, d)
    require(set(out) == wanted.keys() and len(out) == len(wanted), "Wrong site centers")
    data = loadcsv(workdir / (label + "-sites.csv"))
    require(len(data) == len(wanted), "Wrong site address count")
    for n, row in enumerate(data):
        xy = (round(float(row["x_um"]) * 1000), round(float(row["y_um"]) * 1000))
        require(xy == out[n] and int(row["index"]) == n and row["design"] == label, "Unstable addresses")
        require(wanted[xy] == (int(row["i"]), int(row["j"])), "Grid coordinates incorrect")
    p, r, ri, ro, g = d["pitch"], d["r"], d["inner"], d["outer"], spec["guard"]
    half = round(spec["width"] * 500)
    actual = reg(ly, t, 90)
    require((actual ^ db.Region(db.Box(-half, -half, half, half))).is_empty(), "Die bounds")
    outer = half + 20000
    expected = db.Region(db.Box(-outer, -outer, outer, outer)) - actual
    require((reg(ly, t, 5) ^ expected).is_empty(), "Outer release envelope")
    a = {x: reg(ly, c, x) for x in [1, 2, 3, 4, 6, 7, 8, 91, 92]}
    require((a[7] ^ a[3]).is_empty(), "Return area and reveal disagree")
    target = 6 if d["h"] else 8
    require((a[target] ^ a[2]).is_empty() and a[14 - target].is_empty(), "Active reveal disagrees")
    if d["h"]:
        require((a[2] ^ a[4]).is_empty(), "Pillar mold geometry")
    else:
        require(a[4].is_empty(), "Mold on a flat design")
    expected_areas = {
        1: 2 * sqrt(3) * 1.7 * p,
        2: pi * r * r,
        3: pi * (ro**2 - ri**2),
        91: pi * ((ri - g) ** 2 - (r + g) ** 2),
        92: p * p * sqrt(3) / 2,
    }
    errors = {layer: area_error(a[layer], target) for layer, target in expected_areas.items()}
    require(max(errors.values()) < 0.08, f"{label} area errors {errors}")
    for layer in expected_areas:
        require(
            a[layer].count() == 1 and next(a[layer].each()).holes() == int(layer in [1, 3, 91]),
            "Disconnected region",
        )
    target_g = (p * 0.5 - 0.85 - ro) * 1000
    full = reg(ly, t, 1)
    # Every tile must leave exactly one isolated inner area in the full, merged opening.
    opening_holes = sum(poly.holes() for poly in full.each())
    require(
        full.count() == 1 and opening_holes == len(out),
        f"{label} trench connections, {full.count()} pieces, {opening_holes} enclosed regions vs {len(out)}",
    )
    b = full.bbox()
    actual_margin = (half - max(abs(x) for x in [b.left, b.right, b.top, b.bottom])) * DBUM
    require(actual_margin >= spec["edge"] - 1, "More than 1 um trench overhang beyond tile boundary")
    # Tile DTI intentionally overlaps. Include neighbouring copies in the worst
    # separation test, with each distinct quantized step to the rows above and
    # below. The inner neighbours at ±p and the two adjacent rows are sufficient.
    yvals = sorted(set(y for _, y in out))
    dy = set(b - a for a, b in zip(yvals, yvals[1:]))
    domain = a[1].dup()
    for sign in [-1, 1]:
        domain += a[1].moved(round(sign * p / DBUM), 0)
        for step in dy:
            domain += a[1].moved(round(sign * p / 2 / DBUM), step)
            domain += a[1].moved(round(sign * p / 2 / DBUM), -step)
    lo, hi = separation(a[3], domain.merged(), 0, ceil(target_g) + 10)
    require(abs(lo - target_g) <= 3, "Metal to trench clearance")
    for contact in [2, 3]:
        edge, _ = separation(a[contact], a[91], 0, 1000 * g + 20)
        require(abs(edge - 1000 * g) < 5, "Optical clearance")
    # Deliberately translate the return and expand it by the prescribed
    # amounts. Direction is along a face normal at x = pitch / 2.
    spread = a[3].sized(100).moved(250, 0)
    overlap = (spread & domain.merged()).area() * DBUM**2
    if abs(target_g - 350) > 3:
        require((overlap > 0) == (target_g < 350), "Unexpected shifted geometry result")
    return dict(
        design=label,
        n_sites=len(out),
        trench_holes=opening_holes,
        physical_margin_um=round(actual_margin, 3),
        min_gap_lower_nm=lo,
        min_gap_upper_nm=hi,
        trial_overlap_um2=round(overlap, 6),
        max_relative_area_error_pct=round(max(errors.values()), 6),
        active_area_error_pct=round(errors[2], 6),
        return_area_error_pct=round(errors[3], 6),
        optical_area_error_pct=round(errors[91], 6),
        readback="match",
    )


def coupons(workdir, spec):
    ly, t = open_cell(workdir / "COUPON.gds")
    require(t.name == "COUPON_01", "Coupon name")
    rows = loadcsv(workdir / "coupon-index.csv")
    insts = list(t.each_inst())
    require(len(rows) == len(insts) == 8 + len(spec["designs"]), "Coupon count")
    bbox = reg(ly, t, 90).bbox()
    for ref, row in zip(insts, rows):
        require(ly.cell(ref.cell_index).name == row["cell"], "Coupon address")
        require(
            (ref.trans.disp.x, ref.trans.disp.y, ref.trans.angle * 90)
            == (int(row["x_um"]) * 1000, int(row["y_um"]) * 1000, int(row["rotation_deg"])),
            "Coupon placement",
        )
        require(bbox.contains(ref.bbox().p1) and bbox.contains(ref.bbox().p2), "Coupon edge")
    for i, ref in enumerate(insts):
        for other in insts[:i]:
            require(not other.bbox().overlaps(ref.bbox()), "Coupon overlap")
    v = ly.cell("VERNIER")
    for level, step in [(40, 5000), (41, 4950)]:
        centers = sorted(p.bbox().center().x for p in reg(ly, v, level).each())
        require(centers == [step * i for i in range(-10, 11)], "Vernier pitch")
    for w in (1300, 1500, 1700, 1900, 2100):
        c = ly.cell(f"COMB_{w}")
        metal, slots = reg(ly, c, 42), reg(ly, c, 43)
        require(
            metal.count() == 2 and slots.count() == 13 and (metal & slots).is_empty(),
            "Isolation witness",
        )
        require(all(p.bbox().height() == w for p in slots.each()), "Wrong slots")
    m = ly.cell("SHEET_WITNESS")
    film, pads = reg(ly, m, 44), reg(ly, m, 45)
    require(film.count() == 1 and pads.count() == 2 and (film & pads).count() == 2, "Meander continuity")
    require((film - pads).area() == 400000 * 4000, "Meander film size")
    for d in spec["designs"]:
        sub = ly.cell("TEST_" + d["id"])
        require(len(list(sub.each_inst())) == 19, "Density block count")
        require(sum(q.holes() for q in reg(ly, sub, 1).each()) == 19, "Density block isolation")
    return True


def test_strip(workdir, spec):
    """Read the proposed isolated shunt coupon and inspect two distinct nets."""
    ly, t = open_cell(workdir / "STRIP.gds")
    require(t.name == "STRIP_28", "Missing routing witness")
    d = next(d for d in spec["designs"] if d["id"] == "S28")
    a = {i: reg(ly, t, i) for i in (1, 2, 3, 50, 51, 52, 53, 54, 91)}
    film = a[50]
    both = a[51] + a[52]
    require(both.merged().count() == 2, "Metal shorted before adding the film")
    require(((film + both).merged()).count() == 1, "Disconnected film")
    require((both & a[91]).is_empty(), "Landing in light path")
    require((both & a[1]).is_empty(), "Landing over trench")
    require((a[51] - a[2]).is_empty() and (a[52] - a[3]).is_empty(), "Metal extends beyond target area")
    require((a[53] & a[54]).is_empty(), "Openings coincide")
    for layer in (53, 54):
        require(a[layer].count() == 2, "Wrong opening count")
        require((a[layer] & film).is_empty(), "Opening on shunt")
        for pad in (51, 52):
            require((a[layer] & a[pad]).count() == 1, "Bad landing")
        require((a[layer].sized(400) - both).is_empty(), "Insufficient landing enclosure")
    require((a[54].sized(400) - (a[2] + a[3])).is_empty(), "Top opening enclosure")
    strip = (film - both).merged()
    b = strip.bbox()
    require(strip.area() == b.width() * b.height(), "Resistive strip is not rectangular")
    length, width = b.width() * DBUM, b.height() * DBUM
    ohm = 300 * length / width
    require(abs(ohm - d["shunt"]) < 0.15, "Nominal resistance and drawing differ")
    shadow = (film & a[91]).area() * DBUM**2
    return dict(
        design=d["id"],
        sheet_kohm_per_square=300,
        exposed_length_um=round(length, 3),
        film_width_um=round(width, 3),
        nominal_kohm=round(ohm, 3),
        model_kohm=d["shunt"],
        low_kohm=round(300 * (length - 0.20) / (width + 0.20), 3),
        high_kohm=round(300 * (length + 0.20) / (width - 0.20), 3),
        contact_area_um2=round((a[51] & film).area() * DBUM**2, 4),
        min_enclosure_check_um=0.4,
        metal_window_occlusion_um2=0,
        film_window_area_um2=round(shadow, 6),
        opaque_limit_pct=round(100 * shadow / (a[91].area() * DBUM**2), 6),
    )


def check(workdir, spec):
    results = []
    for d in spec["designs"]:
        result = inspect(workdir, spec, d)
        print(
            d["id"],
            result["n_sites"],
            "sites",
            result["min_gap_lower_nm"],
            "to",
            result["min_gap_upper_nm"],
            "nm",
        )
        results.append(result)
    coupons(workdir, spec)
    print("Verified metrology structures and contact continuity.")
    return results


if __name__ == "__main__":
    import sys

    source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent
    inputs = json.loads((source / "spec.json").read_text())
    check(source, inputs)
    if any(d["id"] == "S28" for d in inputs["designs"]):
        print(test_strip(source, inputs))
    print("Verified", len(sweep(source, inputs)), "registration projections.")
