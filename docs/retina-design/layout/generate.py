"""Write traceable, uncorrected geometry-study GDS files in micrometres.

Run from the archived layout folder with Python 3.12. KLayout independently
reads each stream before any archive is written. See README.md for exclusions.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import html
import json
import re
import shutil
import zipfile
from datetime import datetime
from math import ceil, cos, pi, sin, sqrt
from pathlib import Path

import gdstk

from verify import check, sweep, test_strip

HERE = Path(__file__).resolve().parent
STAMP = datetime(2000, 1, 1)
DB = 0.001
TRENCH = 1.7  # Full top width in um
BACK = 20.0  # Illustrative outer release guide
OVERLAY, BIAS = 0.25, 0.10  # Assumed registration norm and return growth
X3 = sqrt(3)
COLORS = {
    1: "#c24436",
    2: "#995928",
    3: "#994211",
    4: "#8655a0",
    5: "#59737e",
    6: "#f1bf45",
    7: "#e9ae79",
    8: "#e18839",
    40: "#00516d",
    41: "#ec8d34",
    42: "#9a6636",
    43: "#ac4547",
    44: "#3d6350",
    45: "#d37a31",
    50: "#7b4d99",
    51: "#bb7132",
    52: "#035460",
    53: "#d25449",
    54: "#0f764d",
    90: "#282821",
    91: "#428e82",
    92: "#1a313b",
    93: "#48547e",
    99: "#636960",
}
LAYERS = {
    1: ("Isolation trench", "Finished top opening. Union the overlapping shared hex edges."),
    2: ("Active SIROF", "Final disk footprint. At the tip for pillars, at z = 0 for flat."),
    3: ("Return SIROF", "One independent return per photodiode. No shared metal."),
    4: ("Pillar mold", "Pillar only. Nominal diameter before mask/process correction."),
    5: ("Outer release", "Backside singulation guide, 20 um band outside the 2 mm die."),
    6: ("Tip reveal", "Pillar only. Target face after processing."),
    7: ("Ring reveal", "Target exposed return. No extra process enclosure drawn."),
    8: ("Flat reveal", "Flat only. Target active area after processing."),
    40: ("Vernier fixed", "Coupon. 5 um pitch."),
    41: ("Vernier moving", "Coupon. 4.95 um pitch."),
    42: ("Comb conductors", "Coupon. Two interleaved nets per comb."),
    43: ("Comb slots", "Coupon. Trench-width sweep between facing teeth."),
    44: ("Film meander", "Coupon. Nominal 100-square uncorrected route."),
    45: ("Meander pads", "Coupon. Two contact pads."),
    50: ("Film on strip witness", "STRIP only. 1 um proposed amorphous silicon bridge."),
    51: ("Inner metal", "STRIP only. Center landing."),
    52: ("Outer metal", "STRIP only. Return landing."),
    53: ("Lower apertures", "STRIP only. Candidate ohmic contact openings."),
    54: ("Upper apertures", "STRIP only. Candidate passivation openings."),
    90: ("Die boundary", "Guide. Do not expose."),
    91: ("Optical input", "Guide. Mathematical light collection area only."),
    92: ("Hex tile", "Guide. Space assigned to one site."),
    93: (
        "Die setback",
        "Guide. Half-pitch and tile vertices count. Physical trench can extend past it.",
    ),
    99: ("Drawing notes", "Guide. Do not expose."),
}


def um(v):
    return round(v, 3)


def putcsv(path, rows):
    with path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=list(rows[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def library(name):
    return gdstk.Library(name=name, unit=1e-6, precision=1e-9)


def add_polygon(cell, layer, points):
    cell.add(gdstk.Polygon([(um(x), um(y)) for x, y in points], layer=layer))


def box(cell, layer, x1, y1, x2, y2):
    cell.add(gdstk.rectangle((um(x1), um(y1)), (um(x2), um(y2)), layer=layer))


def frame(cell, layer, half, width):
    for side in [-1, 1]:
        box(cell, layer, -half - width, side * half, half + width, side * (half + width))
        box(cell, layer, side * half, -half, side * (half + width), half)


def circle(radius, count, rotate=0):
    return [
        (radius * cos(rotate + i * 2 * pi / count), radius * sin(rotate + i * 2 * pi / count))
        for i in range(count)
    ]


def disk(cell, layer, radius):
    add_polygon(cell, layer, circle(radius, 192))


def annulus(cell, layer, inner, outer):
    # Eight simple sectors avoid holes, mask-writer keyholes and vertex overflow.
    inside, outside = circle(inner, 768), circle(outer, 768)
    for a in (inside, outside):
        a.append(a[0])
    for i in range(0, 768, 96):
        add_polygon(cell, layer, outside[i : i + 97] + inside[i : i + 97][::-1])


def hexagon(apothem):
    return circle(2 * apothem / X3, 6, pi / 6)


def hexagon_band(cell, layer, a, b):
    ins, out = hexagon(a), hexagon(b)
    for j in range(6):
        add_polygon(cell, layer, [ins[j - 1], out[j - 1], out[j], ins[j]])


def pixel(lib, d, spec):
    p, r, ri, ro, g = d["pitch"], d["r"], d["inner"], d["outer"], spec["guard"]
    assert re.fullmatch("[A-Za-z][A-Za-z_0-9]{1,15}", d["id"])
    assert 0 < r < r + g < ri - g < ri < ro < (p - TRENCH) / 2 and d["h"] >= 0
    cell = lib.new_cell("U_" + d["id"])
    hexagon_band(cell, 1, (p - TRENCH) / 2, (p + TRENCH) / 2)
    disk(cell, 2, r)
    annulus(cell, 3, ri, ro)
    if d["h"] > 0:
        disk(cell, 4, r)
        disk(cell, 6, r)
    else:
        disk(cell, 8, r)
    annulus(cell, 7, ri, ro)
    annulus(cell, 91, r + g, ri - g)
    add_polygon(cell, 92, hexagon(p / 2))
    return cell


def groups(spec, d):
    p = d["pitch"]
    size = spec["width"] / 2 - spec["edge"]
    n = ceil(2 * size / p) + 2
    for j in range(-n, n + 1):
        y = j * p * X3 / 2
        if abs(y) + p / X3 > size + 1e-8:
            continue
        xs = [
            (i, (i + 0.5 * (j % 2)) * p)
            for i in range(-n, n + 1)
            if abs((i + 0.5 * (j % 2)) * p) + p / 2 <= size + 1e-8
        ]
        if xs:
            yield j, um(y), xs


def die(path, spec, d):
    ident = d["id"]
    lib = library("RET_" + ident)
    unit = pixel(lib, d, spec)
    cell = lib.new_cell("DIE_" + ident)
    half = spec["width"] / 2
    frame(cell, 5, half, BACK)
    box(cell, 90, -half, -half, half, half)
    clear = half - spec["edge"]
    box(cell, 93, -clear, -clear, clear, clear)
    rows = []
    for j, y, xs in groups(spec, d):
        cell.add(
            gdstk.Reference(
                unit, origin=(xs[0][1], y), columns=len(xs), rows=1, spacing=(d["pitch"], d["pitch"])
            )
        )
        for i, x in xs:
            rows.append(dict(design=ident, index=len(rows), i=i, j=j, x_um=f"{x:.3f}", y_um=f"{y:.3f}"))
    lib.write_gds(path / f"{ident}.gds", timestamp=STAMP)
    putcsv(path / f"{ident}-sites.csv", rows)
    return rows


def vernier(lib):
    # Zero at the center. If the second level is translated +0.05 along
    # the measurement axis, marks labeled +1 line up.
    v = lib.new_cell("VERNIER")
    for k in range(-10, 11):
        length = 50 if k == 0 else (38 if k % 5 == 0 else 25)
        box(v, 40, k * 5 - 1, -length, k * 5 + 1, -1)
        box(v, 41, k * 4.95 - 1, 1, k * 4.95 + 1, length)
    return v


def comb(lib, w):
    cell = lib.new_cell("COMB_" + str(round(w * 1000)))
    n = 14
    # Cross section at x=0: 5 um conductor, 0.15 margin on both sides of trench.
    step = 5 + w + 0.3
    for j in range(n):
        y = (j - (n - 1) / 2) * step
        x0, x1 = (-85, 55) if j % 2 == 0 else (-55, 85)
        box(cell, 42, x0, y - 2.5, x1, y + 2.5)
        if j < n - 1:
            box(cell, 43, -60, y + 2.65, 60, y + 2.65 + w)
    for sign in (1, -1):
        box(cell, 42, sign * 80, -56, sign * 90, 56)
        box(cell, 42, sign * 89, -35, sign * 159, 35)
    return cell


def meander(lib):
    # 5*58 + 4*20 + 2*15 = 400 um between inner pad edges.
    m = lib.new_cell("SHEET_WITNESS")
    path = [
        (-27, 0),
        (58, 0),
        (58, 20),
        (0, 20),
        (0, 40),
        (58, 40),
        (58, 60),
        (0, 60),
        (0, 80),
        (85, 80),
    ]
    m.add(*gdstk.FlexPath(path, 4, joins="miter", layer=44).to_polygons())
    box(m, 45, -95, -40, -15, 40)
    box(m, 45, 73, 40, 153, 120)
    return m


def coupons(path, spec):
    lib = library("RET_METROLOGY")
    top = lib.new_cell("COUPON_01")
    data = []

    def mark(name, child, x, y, label, angle=0):
        top.add(gdstk.Reference(child, (x, y), rotation=angle))
        top.add(gdstk.Label(name, (x, y), layer=99))
        data.append(
            dict(
                name=name,
                cell=child.name,
                x_um=x,
                y_um=y,
                rotation_deg=round(angle * 180 / pi),
                measurement=label,
            )
        )

    v = vernier(lib)
    for i in range(2):
        mark(
            ("X", "Y")[i] + "_ALIGN",
            v,
            150 + 180 * i,
            200,
            "Align centers at zero. Each mark is 50 nm.",
            i * pi / 2,
        )
    mark(
        "FILM",
        meander(lib),
        550,
        160,
        "Two pads. Fit sheet resistance only with contact and bend corrections.",
    )
    for i, w in enumerate([1.3, 1.5, 1.7, 1.9, 2.1]):
        mark(
            f"SLOT_{w:.1f}",
            comb(lib, w),
            900 + 345 * i,
            200,
            f"Projected trenches {w:.1f} um wide between comb teeth.",
        )
    for k, d in enumerate(spec["designs"]):
        p = d["pitch"]
        f = lib.new_cell("TEST_" + d["id"])
        unit = pixel(lib, d, spec)
        for j in range(-2, 3):
            for i in range(-2, 3):
                if abs(i + j) <= 2:
                    f.add(gdstk.Reference(unit, ((i + j * 0.5) * p, um(j * p * X3 / 2))))
        mark(
            d["id"] + "_19",
            f,
            310 + (k % 4) * 600,
            715 + (k // 4) * 610,
            "19 sites. Inspect coating, diameter, alignment and adhesion.",
        )
    box(top, 90, 0, 0, 2490, 410 + 610 * ceil(len(spec["designs"]) / 4))
    putcsv(path / "coupon-index.csv", data)
    lib.write_gds(path / "COUPON.gds", timestamp=STAMP)
    return data


def strip(path, spec):
    """S28 routing exercise, isolated from all masked die articles."""
    d = next((d for d in spec["designs"] if d["id"] == "S28"), None)
    if d is None:
        return []
    if (d["pitch"], d["r"], d["inner"], d["outer"]) != (28, 5, 10, 12):
        raise ValueError("The strip witness must be redrawn for this geometry.")
    lib = library("RET_STRIP")
    witness = lib.new_cell("STRIP_28")
    witness.add(gdstk.Reference(pixel(lib, d, spec)))
    width = 1
    xb = 10.25
    xa = um(xb - d["shunt"] / 300 * width)
    box(witness, 50, xa - 1.25, -width / 2, xb + 1.25, width / 2)
    box(witness, 51, -3.5, -2, xa, 2)
    box(witness, 52, xb, -2, 11.75, 2)
    for x in [-2.5, 11]:
        for k, y in [(53, 1.3), (54, -1.3)]:
            box(witness, k, x - 0.3, y - 0.3, x + 0.3, y + 0.3)
    lib.write_gds(path / "STRIP.gds", timestamp=STAMP)
    return ["STRIP.gds", "STRIP.svg", "strip.csv"]


def ledger(spec, d, rows):
    p, r, ri, ro, g = d["pitch"], d["r"], d["inner"], d["outer"], spec["guard"]
    count = len(rows)
    light = pi * ((ri - g) ** 2 - (r + g) ** 2)
    half = spec["width"] / 2
    margin = min(
        half - max(float(row["x_um"]) for row in rows) - (p + TRENCH) / 2,
        half - max(float(row["y_um"]) for row in rows) - (p + TRENCH) / X3,
    )
    nom = (p - TRENCH) / 2 - ro
    out = dict(
        design=d["id"],
        pitch_um=p,
        pillar_height_um=d["h"],
        n_sites=count,
        active_diameter_um=r * 2,
        return_inner_radius_um=ri,
        return_outer_radius_um=ro,
        ring_band_um=ro - ri,
        light_width_um=ri - r - 2 * g,
        active_area_um2=pi * r * r,
        return_area_um2=pi * (ro * ro - ri * ri),
        light_area_um2=light,
        light_pct_of_tile=100 * light / (p * p * X3 / 2),
        light_pct_of_die=100 * light * count / (spec["width"] ** 2),
        trench_gap_um=nom,
        after_overlay_and_growth_um=nom - OVERLAY - BIAS,
        outer_trench_to_die_um=margin,
        pillar_aspect_ratio=d["h"] / (2 * r),
        shunt_kohm=d["shunt"],
    )
    return {k: round(v, 5) if isinstance(v, float) else v for k, v in out.items()}


def lyp(path):
    with (path / "layers.lyp").open("w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<layer-properties>\n')
        for k, (name, _) in LAYERS.items():
            vis = "false" if k in [4, 6, 7, 8, 90, 92, 93, 99] else "true"
            f.write(
                f"<properties><frame-color>{COLORS[k]}</frame-color><fill-color>{COLORS[k]}</fill-color>"
                f"<visible>{vis}</visible><dither-pattern>I{0 if k != 91 else 3}</dither-pattern>"
                f"<name>{k}/0 {html.escape(name)}</name><source>{k}/0@1</source></properties>\n"
            )
        f.write("</layer-properties>\n")


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def make(specfile, workdir, archive):
    from plates import plot_coupon, plot_die, plot_strip

    spec = json.loads(specfile.read_text())
    assert spec["units"] == "um" and spec["schema"] == "bts.retina.design.1"
    parts = spec["designs"]
    assert len({d["id"] for d in parts}) == len(parts)
    workdir.mkdir(exist_ok=True, parents=True)
    # Explicit member list keeps any older study output out of a new run.
    members = []
    summary = []
    for d in parts:
        ident = d["id"]
        rows = die(workdir, spec, d)
        summary.append(ledger(spec, d, rows))
        plot_die(workdir, spec, d, rows, summary[-1])
        members.extend([ident + ".gds", ident + "-sites.csv", ident + ".svg"])
    extras = strip(workdir, spec)
    if extras:
        info = test_strip(workdir, spec)
        putcsv(workdir / "strip.csv", [info])
        plot_strip(workdir, spec, info)
    members.extend(extras)
    data = coupons(workdir, spec)
    plot_coupon(workdir, spec, data)
    putcsv(workdir / "dimensions.csv", summary)
    putcsv(
        workdir / "layers.csv",
        [dict(layer=k, datatype=0, name=a, note=b, color=COLORS[k]) for k, (a, b) in LAYERS.items()],
    )
    lyp(workdir)
    summary_checks = check(workdir, spec)
    angles = sweep(workdir, spec)
    for row in summary_checks:
        subset = [r for r in angles if r["design"] == row["design"]]
        row.update(
            angle_count=len(subset),
            angle_intersections=sum(a["klayout_overlap_um2"] > 0 for a in subset),
            angle_max_difference_um2=max(a["abs_error_um2"] for a in subset),
        )
    putcsv(workdir / "checks.csv", summary_checks)
    putcsv(workdir / "registration.csv", angles)
    members.append("registration.csv")
    members.extend(
        [
            "layers.csv",
            "dimensions.csv",
            "layers.lyp",
            "COUPON.gds",
            "COUPON.svg",
            "coupon-index.csv",
            "checks.csv",
        ]
    )
    for name in [
        "README.md",
        "requirements.txt",
        "generate.py",
        "verify.py",
        "plates.py",
        "challenge.py",
        "spec.json",
    ]:
        shutil.copyfile(specfile if name == "spec.json" else HERE / name, workdir / name)
        members.append(name)
    (workdir / "SHA256SUMS").write_text("".join(f"{sha(workdir / f)}  {f}\n" for f in sorted(members)))
    members.append("SHA256SUMS")
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in sorted(members):
            info = zipfile.ZipInfo("Retinal-layouts/" + f, STAMP.timetuple()[:6])
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            # Keep the small die streams and report readable directly by the site.
            plain = f in ("SHA256SUMS", "checks.csv", "spec.json") or (
                f.endswith(".gds") and f != "COUPON.gds"
            )
            method = zipfile.ZIP_STORED if plain else zipfile.ZIP_DEFLATED
            z.writestr(info, (workdir / f).read_bytes(), compress_type=method, compresslevel=9)
    print("Wrote", archive, len(members), "members", archive.stat().st_size, "bytes")
    print(sha(archive))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument(
        "--spec",
        type=Path,
        default=HERE / "spec.json" if (HERE / "spec.json").is_file() else HERE.parent / "spec.json",
    )
    ap.add_argument("--out", type=Path, default=HERE / "build")
    ap.add_argument("--zip", type=Path, default=HERE / "release.zip")
    args = ap.parse_args()
    if args.out.resolve() in [HERE, args.spec.resolve().parent]:
        ap.error("Use a dedicated output directory.")
    make(args.spec, args.out, args.zip)
