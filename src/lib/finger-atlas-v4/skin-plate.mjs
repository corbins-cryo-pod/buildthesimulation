/**
 * Interpretive section through a friction ridge. The receptors are independently
 * enlarged to show their architecture. This plate has no physical scale, and
 * its drawing coordinates never enter the registered, millimetre atlas.
 */
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const f = (n) => Math.round(n * 10) / 10;
const curve = (n, xy) =>
  'M' +
  repeat(
    n + 1,
    (i) =>
      xy(i / n)
        .map(f)
        .join(',') + ' ',
  );
const ink = '#633c2b';
const path = (d, stroke, sw = 1, fill = 'none', opts = '') =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${sw}" fill="${fill}" ${opts}/>`;
const oval = (x, y, w, h, fill, stroke = 'none', sw = 0.7, angle = 0) =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w)}" ry="${f(h)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${angle ? ` transform="rotate(${angle} ${f(x)} ${f(y)})"` : ''}/>`;
const fillBox = (id, color) => `<use href="#${id}" fill="${color}"/>`;
const g = (id, colors, angle = '0%') =>
  `<linearGradient id="${id}" x2="${angle}" y2="100%">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;

// The same front edge is used by the stratum corneum and the top ridges.
const top = (x, z = 0) =>
  118 - z * 69 - 4.6 * Math.cos(((x - 226) * Math.PI) / 23 - z * 0.7) - 7 * Math.sin((x - 178) / 159);
const border = (x) => 219 - 32 * Math.cos(((x - 226) * Math.PI) / 46) + 3 * Math.sin((x - 174) * 0.22);
const pad = (x) => 380 + 12 * Math.cos((x - 160) / 42) + 8 * Math.sin(x / 12);
const line = (fn, delta = 0, reverse = false) =>
  curve(248, (t) => {
    const x = 180 + 460 * (reverse ? 1 - t : t);
    return [x, fn(x) + delta];
  });
const band = (a, b) => line(a) + 'L' + line(b, 0, true).slice(1) + 'Z';
const dx = 106,
  dy = -69;
function tissue(random) {
  const r = random;
  const skinFront = band((x) => top(x), border);
  const corneum = band(
    (x) => top(x),
    (x) => top(x) + 23,
  );
  const ridge = (x, t) => [
    x + dx * t + 7 * Math.sin(t * 3.14) + 2 * Math.sin(t * 8 + x * 0.02) * Math.sin(t * 3.14),
    top(x, t),
  ];
  const rear = curve(248, (t) => ridge(180 + t * 460, 1));
  const surface = `${rear} L640,${top(640)} L${line((x) => top(x), 0, true).slice(1)} Z`;
  const bottom = (x) => 476 + 4 * Math.sin(x / 80);
  const fat = band(pad, bottom);
  const face = band((x) => top(x), bottom);
  const flank = `M640,${top(640)}l106,-69 V${bottom(640) - 69}l-106,69Z`;
  return `
    <defs>
      ${g('keratin', ['#f1cd9e', '#df9864', '#e8b47f'])}
      ${g('skin-top', ['#f9e4bf', '#edc397', '#da9366'], '30%')}
      ${g('cells', ['#de9677', '#eaae8f', '#ba6755'])}
      ${g('dermis', ['#f7d9ba', '#f1ccab', '#d9a481'])}
      ${g('lipids', ['#f9e9b1', '#e0ac5e'], '55%')}
      ${g('fibres', ['#fff4cf', '#e4aa51', '#b2783a'], '60%')}
      <pattern id="atlas-etch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <path d="M0 0V5" stroke="#613325" stroke-width="1.1" opacity=".42"/>
      </pattern>
      <pattern id="atlas-dots" width="12" height="15" patternUnits="userSpaceOnUse">
        ${repeat(7, () => oval(r() * 12, r() * 15, 0.5, 0.5, '#5c3b26'))}
      </pattern>
      <path id="front-shape" d="${face}"/>
      <path id="fat-shape" d="${fat}"/>
      <path id="ridge-shape" d="${surface}"/>
      <path id="epi-shape" d="${skinFront}"/>
      <clipPath id="front-clip">${fillBox('front-shape', 'black')}</clipPath>
      <clipPath id="fat-clip">${fillBox('fat-shape', 'black')}</clipPath>
      <clipPath id="top-clip">${fillBox('ridge-shape', 'black')}</clipPath>
      <clipPath id="epi-clip">${fillBox('epi-shape', 'black')}</clipPath>
    </defs>
    ${path(flank, ink, 1.6, '#d59775')}
    ${path(`M640,${top(640)}l106,-69v100l-106,69Z`, ink, 0.6, '#ae654f')}
    ${path(`M640,${pad(640)}l106,-69V${bottom(640) - 69}l-106,69Z`, ink, 0.8, '#d9a654')}
    ${repeat(18, (i) => path(`M640 ${f(151 + i * 17)} q28 -13 52 -33 t54 -36`, '#683e2c', 0.7, 'none', 'opacity=".36"'))}
    ${path(flank, ink, 1, 'url(#atlas-etch)')}
    ${path(surface, ink, 1.3, 'url(#skin-top)')}
    <g clip-path="url(#top-clip)">
      ${repeat(10, (i) => {
        const x = 180 + i * 46;
        return (
          repeat(13, (j) => {
            const p = curve(24, (t) => ridge(x + j * 3.8, t));
            return path(
              p,
              j === 0 ? ink : j < 4 ? '#a26448' : j === 6 ? '#fff3d0' : '#ad694a',
              j === 0 ? 1.6 : j === 6 ? 2.4 : 0.75,
              'none',
              `opacity="${j === 0 ? 0.8 : j < 5 ? 0.6 : 0.4}"`,
            );
          }) +
          repeat(3, (j) => {
            const [u, v] = ridge(x + 23, 0.19 + j * 0.3 + r() * 0.12);
            return (
              oval(u, v, 3.7, 1.6, '#e2a37c', '#8a5339', 0.65, -10) + oval(u + 0.7, v - 0.2, 1.9, 0.8, ink)
            );
          })
        );
      })}
    </g>
    ${path(face, ink, 1.7, 'url(#dermis)')}
    <g clip-path="url(#front-clip)">
      <g opacity=".42">
        ${repeat(340, (i) => {
          const x = r() * 500 + 158,
            y = r() * 236 + 185,
            a = r() * 50 - 25;
          return path(
            `M${f(x)} ${f(y)} q13 -6 25 0 t31 1`,
            i % 3 ? '#a76e53' : '#fff7cd',
            i % 3 ? 0.7 : 2.6,
            'none',
            `transform="rotate(${f(a)} ${f(x)} ${f(y)})"`,
          );
        })}
        ${repeat(135, () => oval(r() * 460 + 180, 182 + r() * 210, r() * 4 + 2, 1.1, '#824741', 'none', 0, r() * 150 - 75))}
      </g>
      ${path(fat, '#ad7548', 1.3, '#e5bb76')}
      <g clip-path="url(#fat-clip)">
        ${repeat(6, (j) =>
          repeat(17, (i) => {
            const x = 169 + i * 30 + (j % 2) * 15 + r() * 6,
              y = 367 + j * 23 + r() * 6;
            return (
              oval(x, y, 15.4, 12 + r() * 3, 'url(#lipids)', '#9d6a40', 0.85, r() * 68 - 34) +
              oval(x - 10, y + 3, 1.5, 3, '#8e5637') +
              oval(x + 1, y - 6, 6, 2, '#fff0bd')
            );
          }),
        )}
      </g>
      ${path(skinFront, ink, 1.4, 'url(#cells)')}
      <g clip-path="url(#epi-clip)">
        ${repeat(12, (j) =>
          repeat(35, (i) => {
            const x = 177 + i * 14 + (j % 2) * 7 + r() * 3,
              y = 135 + j * 10 + 0.13 * (border(x) - 219) + r() * 4;
            return (
              oval(x, y, 7 + r() * 2, 4 + j * 0.18, 'none', '#ad6657', 0.55, r() * 26 - 13) +
              oval(x, y, 2.6, 1.6, '#96554d')
            );
          }),
        )}
        ${path(line(border), '#925044', 14)}
        ${repeat(85, (i) => {
          const x = 178 + i * 5.5;
          return oval(
            x,
            border(x) - 6,
            1.5,
            3.2,
            '#f7b69a',
            'none',
            0,
            Math.atan((border(x + 1) - border(x - 1)) * 0.5) * 57,
          );
        })}
      </g>
      ${path(corneum, ink, 1, 'url(#keratin)')}
      ${repeat(6, (i) =>
        path(
          line((x) => top(x) + 3.5 * i + 1),
          i % 2 ? '#98563c' : '#fff4d8',
          0.85,
          'none',
          'opacity=".6"',
        ),
      )}
      <g opacity=".22">${fillBox('front-shape', 'url(#atlas-dots)')}</g>
    </g>
    ${path(face, ink, 1.6)}
    <path d="M640 114v360l106-69V45Z" fill="url(#atlas-etch)" opacity=".45"/>
  `;
}

const nerve = (d, w = 6, coat = '#86481d', core = '#ffd775') =>
  path(d, coat, w + 2) + path(d, core, w) + path(d, '#ffefb7', w * 0.24);
const vessel = (d, w = 4) =>
  path(d, '#7b3d31', w + 1.6) + path(d, '#b44d32', w) + path(d, '#f18562', w * 0.33);
const node = (d, w) => nerve(d, w, '#674021', '#edab39');
function capillaries() {
  return `<g opacity=".83">
    ${vessel('M181 356C248 327 330 381 405 342S567 295 638 342', 5)}
    ${path('M181 368C246 339 329 389 419 354S564 305 638 352', '#356d72', 6)}
    ${path('M181 368C246 339 329 389 419 354S564 305 638 352', '#93b5af', 2)}
    ${repeat(3, (i) => {
      const x = [318, 410, 594][i],
        y = [359, 343, 324][i];
      return vessel(
        `M${x - 25} ${y} q31 -28 11 -61 T${x - 4} 211 q4 -10 8 2c-6 46 32 43 10 64 Q${x} ${y - 20} ${x + 16} ${y}`,
        2,
      );
    })}
  </g>`;
}
function meissner() {
  return (
    nerve('M369 465C346 366 194 412 225 269', 8) +
    oval(226, 235, 22, 38, '#f4d4a9', ink, 1.65, -4) +
    oval(226, 235, 18, 34, '#d8e0ce', '#a26540', 1.25, -4) +
    repeat(10, (i) => {
      const y = 206 + i * 6.3,
        x = 226 + (i - 5) * 0.6,
        w = 14.9 * Math.sqrt(1 - ((i - 4.5) / 5.7) ** 2);
      return (
        oval(x, y, w, 3.2, '#85b1a1', '#145952', 1, i % 2 ? -6 : 5) +
        oval(x + w * (i % 2 ? 0.64 : -0.64), y, 2.3, 1.3, '#255c56')
      );
    }) +
    node(
      'M225 272C219 264 214 262 223 255S242 249 227 242S208 235 218 230S241 225 225 216Q217 213 221 208',
      3.1,
    )
  );
}
function merkel() {
  return (
    nerve('M381 468C378 418 354 394 358 333Q362 309 364 285', 8) +
    repeat(7, (i) => {
      const x = 349 + i * 6,
        y = border(x) - 4;
      return (
        node(`M364 290 Q${359 + i * 3} ${f(y + 23)} ${x} ${f(y + 6)}`, 2.5) +
        oval(x, y + 4, 4.6, 2.6, '#f2ba5a', '#703f21', 0.9) +
        oval(x, y, 4.7, 6.3, '#92c3b1', '#244c4c', 1, i * 6 - 21) +
        oval(x, y - 1, 2.5, 3, '#256864')
      );
    })
  );
}
function free() {
  return (
    nerve('M394 473 C370 388 547 362 508 286', 3.2) +
    repeat(6, (i) => {
      const x = 464 + i * 14,
        y = 156 + (i % 3) * 17;
      const d = `M508 286 C${490 + i * 5} 266 ${x - 5} 253 ${x + 9} 221 S${x - 6} ${y + 31} ${x + 4} ${y + 20} Q${x + 8} ${y + 10} ${x - 1} ${y}`;
      return (
        path(d, '#703420', 3) +
        path(d, '#ffbd51', 1.25) +
        path(`M${x + 5} ${y + 19}l-9 -9l-3 -9`, '#703420', 1.5) +
        oval(x - 1, y, 2.2, 2.7, '#f7cb71', '#703420', 1)
      );
    })
  );
}
function pacinian() {
  return (
    nerve('M418 471C430 414 478 462 512 426', 9) +
    `<g transform="translate(546 393) rotate(-32)">
    ${repeat(17, (i) => {
      const a = 74 - i * 3.5,
        b = 46 - i * 2.32;
      return (
        oval(0, 0, a, b, i % 2 ? '#b5c8ad' : '#f7e4be', i % 2 ? '#3c5e58' : '#7f6744', 0.95) +
        oval(0, 0, a - 1, b - 0.9, 'none', '#fff6d9', 0.7) +
        oval(0, b - 1, 4, 1.4, '#537b70', 'none', 0, i % 2 ? 0 : 180)
      );
    })}
    ${oval(0, 0, 20, 9, '#639287', '#1b5650', 1)}
    ${node('M-59 9C-43 4 -34 1 -15 1L13 0', 4)}
    ${oval(13, 0, 3.4, 2.7, '#f8c458', '#764425')}
    </g>`
  );
}
function stretch() {
  // SA-II is a physiological class. Leave the identity and shape open.
  return (
    nerve('M361 473C339 414 282 454 283 391', 6) +
    oval(282, 388, 34, 16, '#ebbc8e', '#68321b', 1.5, -12).replace(
      '<ellipse',
      '<ellipse stroke-dasharray="4 4"',
    ) +
    path('M263 393l-7 -2 5 -6 M256 390l16 -3 M302 379l7 3 -5 6 M309 383l-15 3', '#76361d', 1.7) +
    '<text x="282" y="395" font-size="20" font-weight="bold" text-anchor="middle" fill="#553728">?</text>'
  );
}

const systems = [
  {
    id: 'meissner',
    name: 'Meissner',
    role: 'Flutter · FA I',
    fn: meissner,
    x: 226,
    y: 236,
    w: 27,
    h: 46,
    left: true,
    ly: 190,
  },
  {
    id: 'merkel',
    name: 'Merkel',
    role: 'Pressure · SA I',
    fn: merkel,
    x: 366,
    y: 253,
    w: 34,
    h: 22,
    left: true,
    ly: 300,
  },
  {
    id: 'sa2',
    name: 'SA II fiber',
    role: 'Skin stretch',
    fn: stretch,
    x: 282,
    y: 388,
    w: 40,
    h: 26,
    left: true,
    ly: 411,
  },
  {
    id: 'free',
    name: 'Free ending',
    role: 'Nociception',
    fn: free,
    x: 503,
    y: 174,
    w: 54,
    h: 38,
    left: false,
    ly: 171,
  },
  {
    id: 'pacinian',
    name: 'Pacinian',
    role: 'Vibration · FA II',
    fn: pacinian,
    x: 546,
    y: 393,
    w: 84,
    h: 58,
    left: false,
    ly: 389,
  },
];

const smallLabels = {
  meissner: [216, 26, 226, 209],
  merkel: [394, 3, 366, 241],
  free: [608, 0, 519, 165],
  sa2: [248, 545, 281, 391],
  pacinian: [628, 542, 589, 416],
};

function compactMarker(s) {
  const [x, y, cx, cy] = smallLabels[s.id];
  const start = y < cy ? y + 11 : y - 32;
  const d = `M${x} ${start}V${start + (y < cy ? 22 : -22)}L${cx} ${cy}`;
  return `<g class="receptor" data-receptor="${s.id}" role="button" tabindex="0" aria-label="Follow ${s.name}, ${s.role}">
    <ellipse class="skin-target" cx="${s.x}" cy="${s.y}" rx="${s.w + 6}" ry="${s.h + 7}" fill="transparent" transform="rotate(${s.id === 'pacinian' ? -32 : 0} ${s.x} ${s.y})"/>
    <g class="skin-callout">
      ${path(d, '#f7eed8', 5)}${path(d, 'currentColor', 2)}
      <circle cx="${cx}" cy="${cy}" r="5" fill="currentColor" stroke="#fff1d7" stroke-width="2"/>
      <rect x="${x - 84}" y="${y - 44}" width="168" height="80" fill="transparent"/>
      <text x="${x}" y="${y}" text-anchor="middle" font-size="29" fill="currentColor">${s.name}</text>
    </g>
  </g>`;
}

function marker(s) {
  const x = s.left ? 155 : 765,
    a = s.left ? 'end' : 'start',
    elbow = s.left ? 182 : 744;
  const [cx, cy] = {
    meissner: [206, 236],
    merkel: [351, 245],
    sa2: [253, 395],
    free: [531, 177],
    pacinian: [605, 377],
  }[s.id];
  const d = `M${x} ${s.ly} H${elbow} L${cx} ${cy}`;
  return `<g class="receptor" data-receptor="${s.id}" role="button" tabindex="0" aria-label="Follow ${s.name}, ${s.role}">
    <ellipse cx="${s.x}" cy="${s.y}" rx="${s.w + 6}" ry="${s.h + 7}" fill="transparent" class="skin-target" transform="rotate(${s.id === 'pacinian' ? -32 : 0},${s.x},${s.y})"/>
    <g class="skin-callout">
      ${path(d, '#f7eed8', 3.2)}${path(d, 'currentColor', 1.4)}
      <circle cx="${cx}" cy="${cy}" r="4" fill="currentColor" stroke="#f5f1e6" stroke-width="1.4"/>
      <rect x="${s.left ? 6 : 755}" y="${s.ly - 40}" width="156" height="80" fill="transparent"/>
      <text x="${x}" y="${s.ly - 10}" font-size="21" text-anchor="${a}" fill="currentColor">${s.name}</text>
      <text x="${x}" y="${s.ly + 19}" font-size="15.8" text-anchor="${a}" fill="currentColor">${s.role}</text>
    </g>
  </g>`;
}

const cache = new Map();
export function skinPlate(compact = false) {
  if (cache.has(compact)) return cache.get(compact);
  let seed = 8714;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const result = `<svg viewBox="${compact ? '125 -33 645 594' : '0 0 920 553'}" class="skin-plate" role="group" aria-label="Section of glabrous index skin. Select a sensory ending." xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
    <g aria-hidden="true">
      ${tissue(random)}
      ${capillaries()}
      ${systems.map((s) => `<g data-fiber="${s.id}">${s.fn()}</g>`).join('')}
      ${repeat(6, (i) => nerve(`M${360 + i * 12} ${458 + Math.abs(i - 2) * 4}C${370 + i * 12} 489 ${377 + i * 10} 520 ${416 + i * 10} 534`, 7.5))}
      ${path('M352 458Q381 445 429 459Q432 507 472 531Q451 544 413 540C370 530 371 497 352 458Z', ink, 1.35, 'url(#atlas-etch)')}
      <g class="skin-labels" ${compact ? 'display="none"' : ''} fill="var(--muted)" font-size="15.5">
        <text x="25" y="68">Epidermis</text>${path('M108 63H147L194 145', 'currentColor', 1)}
        <text x="762" y="280">Dermis</text>${path('M770 287H702L666 265', 'currentColor', 1)}
        <text x="646" y="515">Subcutaneous fat</text>${path('M637 511H585L567 460', 'currentColor', 1)}
        <text x="143" y="530">Digital nerve fibers</text>${path('M282 525H346L393 501', 'currentColor', 1)}
      </g>
    </g>
    ${systems.map(compact ? compactMarker : marker).join('')}
  </svg>`;
  cache.set(compact, result);
  return result;
}
