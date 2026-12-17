"""Top-view reference plates. All scale bars apply to their named panel only."""

from html import escape
from math import ceil, cos, pi, sin, sqrt

from klayout import db

PAPER, INK, FAINT, TEAL, ORANGE, GOLD, RED = (
    "#f9f6ec",
    "#142e32",
    "#78908a",
    "#3b847a",
    "#b36731",
    "#f1bc67",
    "#973427",
)
MONO = "DejaVu Sans Mono,monospace"
SERIF = "Liberation Serif,serif"


def val(x):
    return f"{x:g}"


class Sheet:
    def __init__(self, title, slug, subtitle, height=1020):
        self.lines = []
        self.emit(
            f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1600" height="{height}" viewBox="0 0 1600 {height}">'
        )
        self.emit("<title>" + escape(title) + "</title>")
        self.rect(0, 0, 1600, height, PAPER)
        self.label(50, 45, "VISION LABORATORY   /   SUBRETINAL PHOTOVOLTAICS", 19, MONO)
        self.label(1550, 45, slug, 19, MONO, "end")
        self.line(50, 63, 1550, 63, INK, 3)
        self.label(50, 125, title, 54)
        self.label(1550, 118, subtitle, 22, SERIF, "end", slant=True)
        self.line(50, 150, 1550, 150, INK, 1.5)

    def emit(self, s):
        self.lines.append(s)

    def rect(self, x, y, w, h, fill, stroke="none", sw=1):
        self.emit(
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
        )

    def label(self, x, y, text, size=19, font=SERIF, anchor="start", color=INK, slant=False):
        style = "italic" if slant else "normal"
        self.emit(
            f'<text x="{x}" y="{y}" font-family="{font}" font-size="{size}" text-anchor="{anchor}" fill="{color}" font-style="{style}">{escape(text)}</text>'
        )

    def line(self, x1, y1, x2, y2, color=INK, sw=1):
        self.emit(f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{color}" stroke-width="{sw}" />')

    def dim(self, x1, x2, y, caption):
        self.line(x1, y, x2, y)
        for x in [x1, x2]:
            self.line(x, y - 7, x, y + 7)
        self.label((x1 + x2) / 2, y - 10, caption, 18, MONO, "middle")

    def disc(self, x, y, r, color):
        self.emit(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{color}"/>')

    def poly(self, points, color):
        pts = " ".join(f"{x:.3f},{y:.3f}" for x, y in points)
        self.emit(f'<polygon points="{pts}" fill="{color}"/>')

    def save(self, path):
        path.write_text("\n".join(self.lines + ["</svg>", ""]), encoding="utf-8")


def plot_die(path, spec, d, rows, summary):
    ident = d["id"]
    s = Sheet(
        f"{ident}   /   " + ("Pillar array" if d["h"] else "Flat array"),
        f"PLATE   /   {ident}",
        "Plan view   ·   dimensions in µm   ·   research geometry",
    )
    w = spec["width"]
    p = d["pitch"]
    g = spec["guard"]
    s.label(50, 185, "01   SITE CENTERS", 18, MONO)
    s.label(704, 185, f"{len(rows):,} sites", 24, SERIF, "end")
    s.line(744, 150, 744, 870, FAINT)
    s.label(778, 185, "02   UNIT CELL", 18, MONO)
    s.label(1550, 185, "Target footprints before process corrections", 22, SERIF, "end", slant=True)
    s.dim(84, 668, 241, "2,000 µm")
    s.rect(84, 255, 584, 584, "#e2eade", INK, 2)
    scale = 584 / w
    e = spec["edge"] * scale
    s.rect(84 + e, 255 + e, 584 - 2 * e, 584 - 2 * e, "none", FAINT, 1)
    r = round(p * scale * 0.31, 3)
    # Compact vector raster, one marker per GDS site.
    dots = []
    for row in rows:
        x, y = 376 + float(row["x_um"]) * scale, 547 - float(row["y_um"]) * scale
        dots.append(f"M{x:.2f} {y:.2f}h0.001")
    s.emit(
        f'<path d="{"".join(dots)}" fill="none" stroke="{TEAL}" stroke-width="{2 * r}" stroke-linecap="round"/>'
    )
    s.disc(376, 547, max(3.1, r), ORANGE)
    s.line(376, 502, 376, 533, INK, 1.5)
    s.line(376, 561, 376, 592, INK, 1.5)
    s.line(331, 547, 362, 547, INK, 1.5)
    s.line(390, 547, 421, 547, INK, 1.5)
    s.label(84, 862, "Center at (0, 0)    /    +x right    /    +y up", 16, MONO)
    s.label(669, 862, "500 µm", 16, MONO, "end")
    s.line(460, 856, 460 + 500 * scale, 856, INK, 5)
    x, y = 1028, 519
    f = 412 / p
    for m, color in [(p + 1.7, INK), (p - 1.7, "#e2eade")]:
        s.poly(
            [
                (
                    x + m * f / sqrt(3) * cos(pi / 6 + j * pi / 3),
                    y + m * f / sqrt(3) * sin(pi / 6 + j * pi / 3),
                )
                for j in range(6)
            ],
            color,
        )
    for k, color in [
        (d["outer"], ORANGE),
        (d["inner"], "#e2eade"),
        (d["inner"] - g, TEAL),
        (d["r"] + g, "#e2eade"),
        (d["r"], GOLD),
    ]:
        s.disc(x, y, k * f, color)
    s.dim(x - p * f / 2, x + p * f / 2, 241, f"{p:g} µm pitch")
    ticks = max(1, round(0.25 * p / 5)) * 5
    s.line(815, 820, 815 + ticks * f, 820, INK, 5)
    s.label(815, 856, val(ticks) + " µm", 16, MONO)
    s.label(1250, 855, "ENLARGED", 16, MONO, "end")
    s.line(1275, 220, 1275, 870, FAINT)
    for j, (name, v, color) in enumerate(
        [
            ("Active diameter", val(2 * d["r"]) + " µm", GOLD),
            ("Return radii", f"{d['inner']:g}–{d['outer']:g} µm", ORANGE),
            ("Optical radii", f"{d['r'] + g:g}–{d['inner'] - g:g} µm", TEAL),
            ("Top trench", "1.7 µm", INK),
            ("Active height", val(d["h"]) + " µm", GOLD),
            ("Die light fraction", f"{summary['light_pct_of_die']:.1f}%", TEAL),
            ("Outer DTI to edge", f"{summary['outer_trench_to_die_um']:.2f} µm", INK),
            ("Ring to trench", f"{summary['trench_gap_um']:.2f} µm", ORANGE),
        ]
    ):
        dy = 251 + 80 * j
        s.rect(1300, dy - 14, 12, 12, color)
        s.label(1325, dy, name, 21)
        s.label(1325, dy + 28, v, 20, MONO)
    s.line(50, 889, 1550, 889, INK, 1.5)
    s.label(50, 926, "TOLERANCE STUDY", 18, MONO)
    margin = summary["after_overlay_and_growth_um"]
    desc = (
        f"{abs(margin):.2f} µm "
        + ("projected overlap" if margin < 0 else "clearance")
        + " with 0.25 µm overlay and 0.10 µm outward return growth."
    )
    s.label(335, 928, desc, 25, SERIF, color=RED if margin <= 0 else INK)
    s.label(
        50,
        976,
        "Site markers locate centers only. Rings are local to each pixel. Electrical routing, enclosures, mask polarity and process bias remain open.",
        23,
        SERIF,
        slant=True,
    )
    s.save(path / (ident + ".svg"))


def plot_coupon(path, spec, entries):
    """Use KLayout to render the actual GDS polygons, including all transforms."""
    c = db.Layout()
    c.read(str(path / "COUPON.gds"))
    top = c.top_cell()
    box = top.bbox(c.find_layer(90, 0))
    w, h = box.width() * c.dbu, box.height() * c.dbu
    z = 1440 / w
    bottom = 248 + h * z
    s = Sheet(
        "Process witnesses",
        "PLATE   /   M",
        "Top view   ·   1 nm database grid   ·   separate coupon",
        height=round(bottom + 210),
    )
    s.label(50, 193, "03   ALIGNMENT, THIN FILM, ISOLATION AND DENSITY", 18, MONO)
    s.label(1550, 193, "Individual coupon origins in coupon-index.csv", 22, SERIF, "end", slant=True)
    s.rect(80, 248, w * z, h * z, "#e4eadf", INK, 1.5)

    def draw(cell, levels, x0, y0):
        for lev, color in levels:
            idx = c.find_layer(lev, 0)
            if idx is None:
                continue
            it = cell.begin_shapes_rec(idx)
            while not it.at_end():
                poly = it.shape().polygon.transformed(it.trans())
                s.poly(
                    [(x0 + pt.x * c.dbu * z, y0 - pt.y * c.dbu * z) for pt in poly.each_point_hull()],
                    color,
                )
                it.next()

    s.emit("<defs>")
    for d in spec["designs"]:
        k = d["id"]
        s.emit(f'<g id="u{k}">')
        draw(c.cell("U_" + k), [(1, INK), (91, TEAL), (2, GOLD), (3, ORANGE)], 0, 0)
        s.emit("</g>")
    s.emit("</defs>")
    draw(top, [(40, INK), (41, ORANGE), (42, INK), (43, RED), (44, TEAL), (45, ORANGE)], 80, bottom)
    byid = {d["id"]: d for d in spec["designs"]}
    for index in range(len(byid), 4 * ceil(len(byid) / 4)):
        if index + 1 != 4 * ceil(len(byid) / 4):
            continue
        x0 = 80 + (310 + index % 4 * 600) * z - 90
        y0 = bottom - (715 + index // 4 * 610) * z - 90
        s.label(x0, y0, "SITE KEY", 16, MONO)
        for i, (color, n) in enumerate(
            [
                (GOLD, "Active disk"),
                (ORANGE, "Local return"),
                (TEAL, "Collection area"),
                (INK, "Isolation trench"),
            ]
        ):
            s.rect(x0, y0 + 27 + i * 36, 13, 13, color)
            s.label(x0 + 25, y0 + 40 + i * 36, n, 20)
    for row in entries:
        x = 80 + row["x_um"] * z
        y = bottom - row["y_um"] * z
        if row["name"].endswith("_19"):
            k = row["name"][:-3]
            d = byid[k]
            for inst in c.cell(row["cell"]).each_inst():
                dx = x + inst.trans.disp.x * z * c.dbu
                dy = y - inst.trans.disp.y * z * c.dbu
                s.emit(f'<use x="{dx:.4f}" y="{dy:.4f}" xlink:href="#u{k}"/>')
            lift = max(59, 2.5 * z * d["pitch"] + 13)
            s.label(x, y - lift, k + "   × 19", 17, MONO, "middle")
            s.label(
                x,
                y + lift + 14,
                f"{2 * d['r']:g} µm face   /   {d['h']:g} µm height",
                15,
                MONO,
                "middle",
            )
        elif row["name"] in ["X_ALIGN", "Y_ALIGN"]:
            s.label(x, y + 73, row["name"][0] + " marks", 15, MONO, "middle")
        elif row["name"] == "FILM":
            s.label(x, y + 50, "100 squares", 16, MONO, "middle")
        else:
            s.label(x, y + 73, row["name"][5:] + " µm", 16, MONO, "middle")
    s.label(
        50,
        bottom + 53,
        "50 nm vernier increments    ·    4 µm meander    ·    13 slots per comb    ·    19 sites per nominal design",
        20,
        SERIF,
    )
    s.line(1170, bottom + 48, 1170 + 500 * z, bottom + 48, INK, 5)
    s.label(1550, bottom + 54, "500 µm", 17, MONO, "end")
    s.line(50, bottom + 84, 1550, bottom + 84)
    s.label(
        50,
        bottom + 127,
        "Coupon features are isolated witnesses. Pad routing, process-specific corrections and acceptance limits require a qualified test program.",
        22,
        SERIF,
        slant=True,
    )
    s.label(50, bottom + 172, "VISION LABORATORY   /   DESIGN STUDY", 17, MONO)
    s.label(1550, bottom + 172, f"{w:g} × {h:g} µm nominal envelope", 18, MONO, "end")
    s.save(path / "COUPON.svg")


def plot_strip(path, spec, info):
    """Show the actual projected witness layers with an enlarged contact view."""
    c = db.Layout()
    c.read(str(path / "STRIP.gds"))
    top = c.top_cell()
    s = Sheet(
        "S28   /   Shunt witness",
        "PLATE   /   R",
        "Separate cell   ·   no routing added to the die streams",
    )
    s.label(50, 188, "04   SITE PLAN", 18, MONO)
    s.label(785, 188, "05   LANDINGS", 18, MONO)
    s.line(740, 151, 740, 878, FAINT)
    film = "#7049a0"

    def draw(x0, y0, z, clip=False):
        layers = [
            (1, INK),
            (91, "#a2d3c3"),
            (2, "#e3c27a"),
            (3, "#cf986e"),
            (50, film),
            (51, INK),
            (52, INK),
            (53, "#f7c6a6"),
            (54, "#76e0cc"),
        ]
        for lev, color in layers:
            if clip and (lev < 50 or lev > 54):
                continue
            it = top.begin_shapes_rec(c.find_layer(lev, 0))
            while not it.at_end():
                p = it.shape().polygon.transformed(it.trans())
                s.poly(
                    [(x0 + pt.x * c.dbu * z, y0 - pt.y * c.dbu * z) for pt in p.each_point_hull()], color
                )
                it.next()

    draw(391, 529, 17.4)
    s.rect(391 - 4 * 17.4, 529 - 2.5 * 17.4, 16.25 * 17.4, 5 * 17.4, "none", RED, 1.8)
    s.dim(391 - 14 * 17.4, 391 + 14 * 17.4, 856, "28 µm pitch")
    x0, y0, z = 975, 373, 46
    draw(x0, y0, z, True)
    xl = x0 + 1.067 * z
    xr = x0 + 10.25 * z
    s.dim(xl, xr, 251, f"{info['exposed_length_um']:.3f} µm  ×  1 µm")
    for x in [xl, xr]:
        s.line(x, 257, x, 284, FAINT)
    for x, label in [(x0 - 1.2 * z, "Inner metal"), (x0 + 11 * z, "Return")]:
        s.label(x, 501, label, 21, SERIF, "middle")
    s.label((xl + xr) / 2, 501, "Amorphous silicon", 23, SERIF, "middle", film)
    for x, color, desc in [(794, "#f7c6a6", "Lower opening"), (1050, "#76e0cc", "Upper opening")]:
        s.rect(x, 537, 20, 20, color, INK)
        s.label(x + 34, 555, desc, 21)
    s.label(1545, 555, "0.6 µm square", 17, MONO, "end")
    s.line(785, 591, 1550, 591, FAINT)
    for j, (name, amount) in enumerate(
        [
            ("Nominal film contribution", f"{info['nominal_kohm'] / 1000:.4f} MΩ"),
            (
                "Width and length corners",
                f"{info['low_kohm'] / 1000:.3f}–{info['high_kohm'] / 1000:.3f} MΩ",
            ),
            ("Aperture area crossed by film", f"{info['film_window_area_um2']:.3f} µm²"),
            ("Aperture loss if film is opaque", f"{info['opaque_limit_pct']:.3f}%"),
            ("Metal overlap with optical aperture", "0 µm²"),
        ]
    ):
        s.label(786, 635 + j * 50, name, 23)
        s.label(1545, 635 + j * 50, amount, 20, MONO, "end")
    s.line(50, 894, 1550, 894, INK)
    s.label(
        50,
        937,
        "The film extends 1.25 µm under each landing. The 300 kΩ per square assumption excludes contact resistance, current crowding and optical interference.",
        22,
    )
    s.label(
        50,
        977,
        "The two contact levels still require a validated layer stack. Width and length vary independently by ±0.20 µm for this geometry check.",
        22,
        SERIF,
        slant=True,
    )
    s.save(path / "STRIP.svg")
