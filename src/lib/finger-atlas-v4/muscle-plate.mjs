/**
 * Enlarged, independent examples in a longitudinal view of striated muscle.
 * Drawing coordinates are independent of the registered atlas. The spindle
 * lies parallel to extrafusal fibers. Collagen in the tendon organ continues
 * a group of muscle fibers in series. The motor ending is on another fiber.
 *
 * Anatomical references: Purves et al., Neuroscience, ch. 16 (NBK10809 and
 * NBK10986); human Ia endings, Kennedy et al. (PMID 127831); neuromuscular
 * junctions, Davis et al. review (PMC10461538). No specimen was traced.
 */
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const f = (n) => Math.round(n * 10) / 10;
const ink = '#633c2b';
const path = (d, stroke, width = 1, fill = 'none', opacity = 1) =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}" opacity="${opacity}"/>`;
const oval = (x, y, w, h, fill, stroke = 'none', width = 0.7, angle = 0) =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w)}" ry="${f(h)}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"${angle ? ` transform="rotate(${angle} ${f(x)} ${f(y)})"` : ''}/>`;
const curve = (n, xy) =>
  repeat(
    n + 1,
    (i) =>
      xy(i / n)
        .map(f)
        .join(',') + ' ',
  );
const gradient = (id, colors) =>
  `<linearGradient id="muscle-${id}" x2="0%" y2="100%">${colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
const paint = (id) => `url(#muscle-${id})`;
const nerve = (d, w = 6) =>
  path(d, '#754120', w + 2.1) + path(d, '#f0ad48', w) + path(d, '#ffea9b', w * 0.46);
const arrow = (d) => path(d, '#ffe9ba', 4.2) + path(d, '#673d25', 2.4);
function axon(d, width) {
  // The axon continues across each break in the drawn myelin.
  return nerve(d, 2.1) + `<g stroke-dasharray="30 5">${nerve(d, width)}</g>`;
}

function definitions() {
  return `<defs>
    ${gradient('contractile', ['#ffca98', '#eb9a7c', '#d16b53', '#b45443', '#8b422f'])}
    ${gradient('section', ['#fac89e', '#e08c69', '#ad5243'])}
    ${gradient('tendon', ['#faedc9', '#e4bb82', '#fff0c8', '#e0bd92', '#b28560'])}
    ${gradient('capsule', ['#faf0cd', '#e4c397', '#aa7254'])}
    ${gradient('fluid', ['#78aa9c', '#d6e3c7', '#a6cabc'])}
    ${gradient('ending', ['#ffee82', '#efa93d', '#bc5e28'])}
    <pattern id="muscle-etch" width="4.5" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      ${path('M0 0V5', ink, 1.15, 'none', 0.56)}
    </pattern>
    <pattern id="muscle-grain" width="12" height="12" patternUnits="userSpaceOnUse">
      ${repeat(6, (i) => oval(0.7 + ((i * 121) % 11.3), 0.7 + ((i * 53) % 10.9), 0.52, 0.52, '#6f2d26'))}
    </pattern>
    <clipPath id="muscle-cut">${oval(219, 276, 41, 178, 'black')}</clipPath>
  </defs>`;
}

// A single fascicle tapers into the tendon. Each row of transverse bands
// follows a different longitudinal contour of the fascicle's surface.
const contour = (x, k) =>
  276 + k * (58 + 126 / (1 + Math.exp((x - 474) / 48))) + 3 * Math.sin((x - 200) / 118);
const edge = (k, reverse = false) =>
  curve(53, (t) => {
    const x = 219 + (reverse ? 1 - t : t) * 509;
    return [x, contour(x, k)];
  });
function muscleSurface() {
  const tendon = `M${edge(-1)}Q754 276 728 333L${edge(1, true)}Z`;
  const count = 12;
  const fibers = repeat(count, (i) => {
    const k = ((i + 0.5 - count / 2) * 2) / count;
    const end = 537 + 32 * Math.sin(i * 1.9) - 28 * k * k;
    const at = (t, s) => {
      const x = 218 + t * (end - 218);
      const taper = 1 - t ** 6 * 0.74;
      // Widen a single extrafusal fiber around the illustrated junction so
      // its contact islands do not run across neighboring muscle fibers.
      const row = i + 0.5 + s * 0.5;
      const bulge = Math.exp(-((x - 371) ** 2) / 7200) * Math.max(0, 1 - Math.abs(row - 8) / 2);
      return [x, contour(x, k + (s / count) * taper) + 23 * bulge];
    };
    const line = (s, b = false) => curve(30, (t) => at(b ? 1 - t : t, s));
    const outline = `M${line(-0.98)}Q${end + 7} ${f(contour(end, k))} ${line(0.98, true)}Z`;
    const bands = repeat(32, (j) => {
      const t = (j + 0.39 + ((i * 1.1) % 1) * 0.33) / 32;
      const [x, y] = at(t, -0.93),
        [xx, yy] = at(t, 0.93);
      return `M${f(x)} ${f(y)} Q${f(xx - 4)} ${f((y + yy) * 0.5)} ${f(xx)} ${f(yy)}`;
    });
    return `<g>
      ${path(outline, ink, 1.4, paint('contractile'))}
      ${path(bands, '#763c2b', 2.8, 'none', 0.38)}
      <g transform="translate(2.7 0)">${path(bands, '#fbd6a4', 0.9, 'none', 0.6)}</g>
      ${repeat(5, (j) => path('M' + line((j - 2) * 0.36), j % 2 ? '#772b26' : '#ffdda7', 0.75, 'none', 0.48))}
      ${repeat(3, (j) => {
        const [x, y] = at(0.19 + j * 0.28 + 0.071 * Math.cos(i + j), j % 2 ? 0.69 : -0.68);
        const [a, b] = at(0.19 + j * 0.28 + 0.071 * Math.cos(i + j) + 0.01, j % 2 ? 0.69 : -0.68);
        return oval(x, y, 6, 1.8, '#733737', '#f6b79b', 0.6, f((Math.atan2(b - y, a - x) * 180) / Math.PI));
      })}
      ${path(outline, 'none', 0, paint('grain'), 0.52)}
      ${path(`M${line(0.55)}L${line(0.96, true)}Z`, 'none', 0, paint('etch'), 0.9)}
    </g>`;
  });
  return `
    ${path(tendon, ink, 1.8, paint('tendon'))}
    ${repeat(38, (i) => {
      const k = (i - 18.5) / 19;
      const trace = curve(100, (t) => {
        const x = 423 + t * (304 + 6 * (1 - k * k));
        return [x, contour(x, k) + 1.7 * Math.sin(x * 0.16 + i * 0.57)];
      });
      return path('M' + trace, i % 2 ? '#feddae' : '#946b45', i % 2 ? 1.5 : 0.9, 'none', 0.92);
    })}
    ${path(`M${edge(0.68)}Q733 319 728 333L${edge(1, true)}Z`, 'none', 0, paint('etch'))}
    ${path(`M${edge(-1)}Q740 276 728 333L${edge(1, true)}Z`, ink, 1.3)}
    ${oval(728, 276, 12, 58, paint('tendon'), ink, 1.65)}
    ${oval(728, 276, 10, 55, paint('etch'), ink, 0.85)}
    ${repeat(13, (i) => oval(727 + 2.5 * Math.cos(i * 2), 229 + i * 7.8, 2.9, 2.7, '#f4d3a1', '#785336'))}
    ${fibers}
    ${oval(219, 276, 44, 183, paint('capsule'), ink, 1.8)}
    <g clip-path="url(#muscle-cut)">
      ${oval(219, 276, 42, 179, '#f0b994', '#7f442e')}
      ${repeat(6, (j) =>
        repeat(14, (i) => {
          const x = 179 + j * 16,
            y = 89 + i * 31 + (j % 2) * 16;
          const field = `M${x} ${y - 16}l7 -10q5 4 8 13l-1 17 -8 9 -6 -10Z`;
          return (
            path(field, '#8b4533', 0.83, paint('section')) +
            oval(x + 7, y - 3, 5, 16, paint('grain')) +
            oval(x + 4, y - 8, 1.3, 3.4, '#773737')
          );
        }),
      )}
    </g>
    ${oval(219, 276, 41, 178, 'none', ink, 1.3)}
  `;
}

// Show a few intrafusal fibers within a cut-open capsule. A single branching
// primary ending and a flanking secondary ending are shown. Gamma efferents
// and additional intrafusal fibers are outside this illustration.
function spindle() {
  const intrafusal = repeat(3, (i) => {
    const offset = (i - 1) * 23;
    const position = (u, v = 0) => {
      const x = 248 + u * 258;
      const peak = Math.sin(u * Math.PI);
      const shaft = 3.2 + (i === 0 ? 6 : 2) * Math.exp(-((x - 370) ** 2) / 800);
      return [x, 182 + offset * peak + 2 * Math.sin(2 * Math.PI * u) + v * shaft];
    };
    const line = (v, reverse = false) => curve(40, (t) => position(reverse ? 1 - t : t, v));
    const outline = `M${line(-1)}L${line(1, true)}Z`;
    return (
      path(outline, '#78402d', 1.15, paint('contractile')) +
      path('M' + line(-0.55), '#f9c992', 1) +
      repeat(23, (j) => {
        const t = (j + 1) / 24;
        if (t > 0.27 && t < 0.68) return '';
        const [x, y] = position(t, -0.91),
          [, z] = position(t, 0.91);
        return path(`M${f(x)} ${f(y)}V${f(z)}`, '#8d3f2d', 1.35);
      }) +
      repeat(i === 0 ? 12 : 7, (j) => {
        const t = 0.4 + (i === 0 ? Math.floor(j / 2) : j) * 0.024;
        const [x, y] = position(t, i === 0 ? (j % 2 ? 0.36 : -0.36) : 0);
        return oval(x, y, 2.9, 2.3, '#604448', '#f8bd97', 0.6);
      })
    );
  });
  const capsule =
    'M244 182Q265 178 294 157C329 129 412 119 461 157Q491 180 511 182Q489 186 461 208C421 240 339 243 294 207Q263 186 244 182Z';
  return `
    ${path(capsule, ink, 1.5, paint('capsule'))}
    ${path(capsule, 'none', 0, paint('etch'))}
    ${path('M265 182Q283 177 303 158C345 132 406 132 454 159Q472 176 489 182Q471 186 449 206C406 236 335 234 302 204Q281 186 265 182Z', '#345d53', 1.35, paint('fluid'))}
    ${intrafusal}
    ${axon('M309 39C306 100 366 84 353 136', 8.1)}
    ${nerve('M353 131C349 146 326 144 332 164S327 197 337 208', 3.5)}
    ${repeat(3, (i) => {
      const y = 159 + i * 23;
      const h = i === 0 ? 10 : 7;
      const turns = [342, 355, 368, 381];
      const stem = `M332 ${y}Q345 ${y - h - 3} 357 ${y - h}T385 ${y - h + 1}`;
      return (
        nerve(stem, 2.25) +
        turns
          .map((base, j) => {
            const x = base + 2 * Math.sin(i * 3 + j * 4);
            const u = j % 2 ? 5 : -2;
            return (
              nerve(`M${f(x)} ${y - h}q-6 ${h} ${u} ${h * 2 - 1}q4 2 ${j % 2 ? 4 : 7} -1`, 2.4) +
              oval(x - 2, y + i - j, 2.2, 2.9, paint('ending'), '#874623', 0.65, -12)
            );
          })
          .join('')
      );
    })}
    ${axon('M462 40C473 98 429 112 429 148', 6.2)}
    ${nerve('M429 144Q428 158 420 177T420 205', 2.5)}
    ${repeat(2, (i) => {
      const y = 180 + 23 * i;
      return repeat(4, (j) => {
        const x = 410 + j * 7;
        const tip = y + i * (2 - j * 2);
        return (
          nerve(`M419 ${y + 3} Q${x} ${y + 8} ${x} ${tip - 1}`, 1.4) +
          oval(x, tip - 2, 2.1, 3.1, paint('ending'), '#784929', 0.9)
        );
      });
    })}
    ${arrow('M302 58l7 -12 8 11M454 58l8 -12 8 11')}
  `;
}

function golgi() {
  const capsule =
    'M471 277C504 268 525 234 574 234C625 234 653 262 687 277C655 284 635 317 575 318C522 319 505 289 471 277Z';
  return `
    ${path(capsule, ink, 1.5, paint('capsule'))}
    ${path(capsule, 'none', 0, paint('etch'))}
    ${path('M491 277C532 259 526 241 576 241C623 241 644 267 670 277C629 295 625 311 577 311C534 311 529 291 491 277Z', '#345d53', 1.25, paint('fluid'))}
    ${repeat(7, (i) => {
      const trace = curve(64, (t) => [
        485 + 189 * t,
        276 + Math.sin(t * Math.PI) * ((i - 3) * 8 + Math.sin(20 * t + i) * 2.1),
      ]);
      return (
        path('M' + trace, '#7e6446', 5.6) +
        path('M' + trace, '#ffedbd', 4.1) +
        path('M' + trace, '#bd9460', 0.8)
      );
    })}
    ${axon('M587 308C594 377 672 375 664 490', 7.3)}
    ${nerve('M588 311C587 294 568 307 568 286Q565 269 555 259M587 300Q617 293 600 265', 2.8)}
    ${nerve('M554 259Q542 264 528 264M557 261Q572 250 588 258M562 269Q546 268 546 275L520 276M566 282Q562 289 537 287M567 285Q575 282 583 275L591 275M571 295Q583 296 587 289M572 296L552 295', 1.95)}
    ${nerve('M604 273Q606 263 622 268M604 276L637 275M604 282L591 283M603 289Q616 292 632 282M598 294L611 296M602 269L588 270L578 266', 1.8)}
    ${[
      [528, 264],
      [587, 258],
      [522, 276],
      [536, 287],
      [552, 295],
      [622, 268],
      [635, 275],
      [630, 283],
      [611, 296],
      [576, 266],
    ]
      .map(([x, y]) => oval(x, y, 3.3, 1.9, paint('ending'), '#884126', 0.8))
      .join('')}
    ${arrow('M657 473l7 11 8 -10')}
  `;
}

// Human-like groups of small endplate islands rather than a rodent pretzel.
// All the islands belong to one junction on one large extrafusal fiber.
function junction() {
  const islands = [
    [310, 341, 12, 7, -5],
    [331, 330, 9, 6, -10],
    [341, 345, 12, 7, 12],
    [356, 332, 9, 7, 0],
    [371, 344, 11, 7, 5],
    [384, 331, 9, 6, -3],
    [399, 341, 10, 6, -3],
    [420, 332, 8, 6, 2],
  ];
  return `
    ${axon('M299 513C287 455 371 446 365 382', 8.6)}
    ${path('M351 375Q325 365 304 349C291 339 306 321 334 319C358 316 413 314 427 325C454 345 381 357 369 375Z', '#73442f', 1.2, '#ffdab2', 0.7)}
    ${islands
      .map(
        ([x, y, a, b, angle]) =>
          oval(x, y, a + 2.3, b + 2, '#7bb2a0', '#29594f', 1.15, angle) +
          oval(x, y, a, b, '#d4e1b8', '#386a61', 0.9, angle),
      )
      .join('')}
    ${nerve('M365 383C362 372 345 367 329 350 M365 375C375 362 392 367 409 342', 3.8)}
    ${islands
      .map(([x, y, a, b, angle], i) => {
        const origin = i < 2 ? '329 350' : i < 4 ? '351 367' : i < 6 ? '382 363' : '409 342';
        return (
          nerve(`M${origin}Q${x + 6} ${y + 14} ${x} ${y}`, 2.3) +
          oval(x, y, a * 0.72, b * 0.75, paint('ending'), '#854021', 0.9, angle) +
          oval(x - 2, y - 1, a * 0.3, b * 0.3, '#fff3b8')
        );
      })
      .join('')}
    ${arrow('M292 499l8 -11 7 12')}
  `;
}

const structures = [
  {
    id: 'spindle',
    name: 'Muscle spindle',
    role: 'Length & velocity',
    draw: spindle,
    x: 377,
    y: 182,
    rx: 136,
    ry: 56,
    labelY: 159,
    tip: [271, 181],
  },
  {
    id: 'golgi',
    name: 'Tendon organ',
    role: 'Golgi · tension',
    draw: golgi,
    x: 579,
    y: 276,
    rx: 111,
    ry: 48,
    labelY: 281,
    tip: [661, 277],
    right: true,
  },
  {
    id: 'nmj',
    name: 'Motor endplate',
    role: 'Motor input',
    draw: junction,
    x: 367,
    y: 344,
    rx: 79,
    ry: 35,
    labelY: 367,
    tip: [307, 339],
  },
];

const compactLabels = {
  spindle: { sx: 290, sy: -3, lead: 'M243 36V119', tip: [291, 176], role: 'Stretch · Ia & II' },
  golgi: {
    sx: 617,
    sy: 93,
    lead: 'M650 134V191',
    tip: [617, 251],
    name: 'Golgi tendon organ',
    role: 'Tension · Ib',
  },
  nmj: { sx: 425, sy: 542, lead: 'M428 506V432', tip: [396, 345], role: 'Motor input' },
};
function marker({ id, name, role, x, y, rx, ry, labelY, tip, right }, compact) {
  const note = compact
    ? compactLabels[id]
    : {
        sx: right ? 766 : 154,
        sy: labelY - 10,
        lead: `M${right ? 766 : 154} ${labelY}H${right ? 743 : 178}`,
        tip,
      };
  const { sx, sy } = note;
  const d = `${note.lead}L${note.tip.join(' ')}`;
  const anchor = compact ? 'middle' : right ? 'start' : 'end';
  return `<g class="receptor" data-receptor="${id}" role="button" tabindex="0" aria-label="Follow ${note.name || name}, ${note.role || role}">
    <ellipse class="skin-target" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="transparent"/>
    <g class="skin-callout">
      ${path(d, 'var(--paper)', compact ? 5 : 3.2)}${path(d, 'currentColor', compact ? 2.5 : 1.4)}
      ${oval(...note.tip, compact ? 5 : 4, compact ? 5 : 4, 'currentColor', 'var(--paper)', 1.4)}
      <rect x="${compact ? sx - 132 : right ? 755 : 6}" y="${sy - 30}" width="${compact ? 264 : 156}" height="80" fill="transparent"/>
      <text x="${sx}" y="${sy}" font-size="${compact ? 30 : 21}" text-anchor="${anchor}" fill="currentColor">${note.name || name}</text>
      <text x="${sx}" y="${sy + 29}" font-size="${compact ? 24 : 15.8}" text-anchor="${anchor}" fill="currentColor">${note.role || role}</text>
    </g>
  </g>`;
}

let drawing;
export function musclePlate(compact = false) {
  drawing ??= `${definitions()}<g aria-hidden="true">
      ${muscleSurface()}
      ${structures.map((s) => `<g data-fiber="${s.id}">${s.draw()}</g>`).join('')}
    </g>`;
  return `<svg viewBox="${compact ? '155 -37 610 626' : '0 0 920 553'}" class="muscle-plate" role="group" aria-label="Muscle and tendon. Choose one sensory or motor ending." xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
    ${drawing}
    ${
      compact
        ? ''
        : `<g class="skin-labels" aria-hidden="true" fill="var(--muted)" font-size="15.5">
        <text x="308" y="25" text-anchor="middle">Ia · primary afferent</text>
        <text x="462" y="25" text-anchor="middle">II · secondary afferent</text>
        <text x="22" y="69">Extrafusal fibers</text>
        ${path('M135 64H185L245 119', 'currentColor', 1)}
        <text x="621" y="144">Tendon</text>
        ${path('M679 139H700L684 229', 'currentColor', 1)}
        <text x="299" y="538" text-anchor="middle">α motor axon</text>
        <text x="664" y="515" text-anchor="middle">Ib · tendon afferent</text>
    </g>`
    }
    ${structures.map((s) => marker(s, compact)).join('')}
  </svg>`;
}
