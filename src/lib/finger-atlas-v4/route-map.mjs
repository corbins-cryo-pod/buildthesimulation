/**
 * Original teaching plate. All coordinates are illustration units, intentionally
 * independent of the registered 3D atlas. The viewer faces the subject. Enlarged
 * structures and the axial inset are schematic and have no common physical scale.
 *
 * Anatomical references include the NCBI Bookshelf chapters on the sensory
 * system (NBK547656), medial lemniscus (NBK526040), anterior white commissure
 * (NBK546614) and corticospinal tract (NBK535423). For the sensory ganglion
 * T-junction see PMID 23148321. No conduction rates are inferred from the art.
 */
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const r = (n) => Math.round(n * 10) / 10;
const ink = '#593d30',
  umber = '#936347',
  light = '#fff4d6';
// Keep a dark pigment over pale tissue in either page theme.
const first = 'color-mix(in srgb, var(--rust, #a34226) 45%, #a33719)';
const second = 'color-mix(in srgb, var(--teal, #156661) 45%, #005249)';
const third = 'var(--atlas-gold, #885a12)';
const line = (d, width = 1, color = ink, opacity = 1, fill = 'none') =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" opacity="${opacity}" fill="${fill}"/>`;
const shape = (d, fill, opacity = 1) => line(d, 0, 'none', opacity, fill);
const dot = (x, y, radius, fill, stroke = 'none', width = 1) =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const translate = (x, y, body, angle = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle})">${body}</g>`;
const gradient = (id, stops, x = 1, y = 0) =>
  `<linearGradient id="fp-${id}" x2="${x}" y2="${y}">${stops
    .map((color, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${color}"/>`)
    .join('')}</linearGradient>`;

function definitions() {
  return `<defs>
    ${gradient('skin', ['#b47e59', '#edc39b', '#f6dbb5', '#e1b58c', '#ba835d'], 0.95, 0.08)}
    ${gradient('flesh', ['#9a5945', '#de9c7c', '#f3bea1', '#ce8c6d', '#b3745c'], 0.75, 0.5)}
    ${gradient('tendon', ['#d7ae81', '#fff1cf', '#f9e2b9', '#d2a773'], 0.78, 0.3)}
    ${gradient('cortex', ['#e8b099', '#efc9a5', '#f4d5ac', '#d79b83'], 0.9, 0.35)}
    ${gradient('white', ['#f4d9af', '#fff1cc', '#f5dfbb', '#e5c698'], 0, 1)}
    ${gradient('shadow', ['#bc8062', '#dda884', '#b97c58'], 0.1, 0.9)}
    ${gradient('cord', ['#ac704c', '#fad7a1', '#f3d6aa', '#ffebbf', '#a97150'])}
    <radialGradient id="fp-fade" cx=".43" cy=".39" r=".52">
      <stop offset=".52" stop-color="white"/><stop offset=".92" stop-color="black"/>
    </radialGradient>
    <mask id="fp-torso"><path fill="url(#fp-fade)" d="M322 159H682V474H322Z"/></mask>
    <pattern id="fp-lines" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(35)">
      <path d="M0 0V4" stroke="#673d2c" stroke-width="1.2"/>
    </pattern>
    <pattern id="fp-grain" patternUnits="userSpaceOnUse" width="17" height="19">
      ${repeat(12, (i) => dot((i * 7) % 17, (i * i * 3 + 2) % 19, 0.4 + 0.12 * (i % 2), ink))}
    </pattern>
  </defs>`;
}

// Interpolate striations between the two cubic edges of each muscle, tendon or fold.
function bundle(a, b, count, fill = 'url(#fp-flesh)', pigment = '#803d2f', density = 0.66) {
  const curve = (p) => `M${p[0]} ${p[1]}C${p.slice(2).join(' ')}`;
  const rim = `${curve(a)}L${b[6]} ${b[7]}C${b[4]} ${b[5]} ${b[2]} ${b[3]} ${b[0]} ${b[1]}Z`;
  const strokes = [[], []];
  for (let i = 1; i < count; i++) {
    const t = i / count;
    strokes[i % 4 === 1 ? 1 : 0].push(curve(a.map((v, j) => r(v + (b[j] - v) * t))));
  }
  return (
    line(rim, 0.85, ink, 0.95, fill) +
    line(strokes[0].join(''), 0.54, pigment, density) +
    line(strokes[1].join(''), 0.8, light, 0.54)
  );
}

function shoulder() {
  const torso = `M462 184C461 232 462 275 442 298Q426 313 370 322
    L339 385Q380 409 369 474H654V343Q629 317 589 305C562 297 566 246 570 184Z`;
  return `<g mask="url(#fp-torso)">
    ${line(torso, 1.45, ink, 1, 'url(#fp-white)')}
    ${shape(torso, 'url(#fp-grain)', 0.28)}
    ${repeat(
      2,
      (i) => `<g transform="${i ? 'translate(1034 0) scale(-1 1)' : ''}">
      ${bundle([464, 188, 465, 260, 460, 285, 409, 320], [476, 187, 469, 255, 484, 285, 458, 334], 13, 'url(#fp-skin)', umber)}
      ${bundle([466, 193, 459, 283, 480, 300, 498, 347], [477, 183, 475, 267, 505, 293, 508, 344], 16)}
      ${line('M458 268Q433 308 391 316L372 321L407 328Q459 304 458 268Z', 1, umber, 0.88, 'url(#fp-skin)')}
      ${repeat(12, (j) => line(`M${405 + j * 2} ${322 + j * 0.6}Q466 284 ${464 + j * 0.9} ${244 + 2 * j}`, 0.65, ink, 0.45))}
      ${bundle([352, 377, 405, 361, 426, 319, 503, 353], [353, 385, 411, 425, 453, 443, 504, 444], 28)}
      ${line('M363 361C395 297 471 347 504 340Q517 349 501 353C448 356 398 329 364 376Z', 1.1, ink, 1, 'url(#fp-tendon)')}
      ${line('M371 356C408 316 450 347 492 345M402 335Q448 343 469 350', 0.9, umber)}
      ${line('M505 360L506 446M502 361L503 422M497 363L500 417', 0.9, ink, 0.63)}
    </g>`,
    )}
  </g>`;
}

const limb = `M94 299
  C93 280 66 271 59 250Q51 231 51 210
  C50 193 39 177 29 145C23 126 26 116 35 114Q47 109 53 130L73 177Q77 186 78 176
  L62 92C58 72 64 62 75 61C87 59 91 72 93 88L105 160Q107 170 110 158
  L102 61C100 40 106 30 119 30C131 30 136 45 134 65L137 156Q139 165 143 152
  L155 72C157 52 167 44 178 47C190 50 191 63 187 79L176 154
  C174 173 178 186 185 187C194 190 204 177 221 163
  C232 151 245 146 253 154C262 165 250 177 237 190
  Q220 208 211 232C205 257 177 270 173 300
  C176 331 198 350 212 378Q228 402 242 447
  C254 428 275 383 304 351C324 329 351 313 380 317
  C405 320 426 339 422 364C419 393 391 409 365 417
  C339 452 337 485 306 530C270 591 217 615 179 567
  C150 536 145 497 132 456C117 410 100 354 94 299Z`;

function fingerprint(x, y, angle, scale) {
  return translate(
    x,
    y,
    `<g transform="scale(${scale})" stroke-linecap="round">
    ${repeat(8, (j) => {
      const w = 1.5 + j * 1.52,
        h = 2.3 + j * 1.78;
      return line(
        `M${r(-w - 1)} ${r(h + 3)}C${r(-w)} 5 ${r(-w * 1.25)} ${r(-h)} 1 ${r(-h)}C${r(w)} ${r(-h)} ${r(w + 1)} 4 ${r(w)} ${r(h)}`,
        0.56,
        ink,
        0.65,
      );
    })}
    ${line('M-3 7Q-1 3 0 0Q2 4 1 8M-9 14Q-5 11-5 7M-1 10Q6 14 7 20', 0.6, ink, 0.65)}
  </g>`,
    angle,
  );
}

function palm() {
  const creases = [
    [47, 154, -19, 9],
    [59, 183, -20, 9],
    [73, 208, -28, 10],
    [81, 108, -10, 12],
    [88, 144, -13, 13],
    [93, 181, -11, 11],
    [120, 84, -3, 13],
    [122, 122, -4, 14],
    [122, 169, -6, 13],
    [167, 91, 9, 12],
    [162, 126, 10, 14],
    [155, 168, 12, 14],
    [225, 182, 47, 11],
    [199, 211, 33, 13],
  ];
  return `<g>
    ${shape('M50 196Q72 176 90 172T129 157Q169 154 176 166C174 197 133 195 120 226Q95 240 83 265Q45 251 50 196', '#edca9f', 0.9)}
    ${shape('M94 293Q85 251 71 231C65 212 79 204 100 204Q65 179 50 213L64 286Z', 'url(#fp-lines)', 0.33)}
    ${shape('M128 264Q124 238 134 198Q146 187 168 189Q130 219 128 264', '#b87a53', 0.47)}
    ${shape('M131 251C131 203 186 174 199 218Q211 241 165 276Q128 299 131 251', '#f7d5ab', 0.87)}
    ${repeat(17, (j) => line(`M${134 + j * 0.8} ${271 + j * 0.8}Q${117 + j * 4} ${230 + j * 1.7} ${171 + j * 2.2} ${198 + j * 1.2}`, 0.56, ink, 0.29))}
    ${repeat(13, (j) => line(`M${60 + j * 1.2} ${216 - j * 0.6}Q${59 + j * 2} 246 ${103 + j * 1.5} ${282 - j * 0.4}`, 0.6, ink, 0.36))}
    ${line(
      `M54 218C88 184 111 190 145 189M59 219Q94 188 124 194M68 203L82 203
      M170 178Q139 188 129 216C118 244 133 270 153 282M162 184Q132 195 128 235
      M170 179Q145 206 99 217L78 231M153 198Q132 214 103 219
      M118 272Q113 253 118 225M105 267Q103 230 125 209
      M96 276Q104 282 133 273M155 291Q169 268 182 262`,
      1.1,
      ink,
      0.86,
    )}
    ${line(
      `M134 195L78 205M158 186L156 177M115 183L105 191M90 223L101 234M97 239L119 223
      M136 239L169 201M140 253L162 219M146 268L184 237M124 263L99 235
      M190 226L167 254M71 227L95 254M85 211L119 186M116 199L112 182M132 206L131 181`,
      0.65,
      ink,
      0.49,
    )}
    ${fingerprint(39, 130, -18, 0.75)}
    ${fingerprint(77, 81, -9, 0.89)}
    ${fingerprint(118, 51, -4, 0.99)}
    ${fingerprint(172, 66, 9, 0.99)}
    ${fingerprint(237, 166, 46, 0.77)}
    ${creases
      .map(([x, y, a, w]) =>
        translate(
          x,
          y,
          line(`M-${w} 0Q-1 -3 ${w} -1M-${w * 0.9} 3Q-2 0 ${w * 0.7} 3`, 0.95, ink, 0.84) +
            line(
              `M-${w} 5L-2 2M1 4L${w} 5M-${w * 0.8} -3L2 -2M-${w} -6L-1 -3M3 -2L${w} -6`,
              0.63,
              umber,
              0.78,
            ),
          a,
        ),
      )
      .join('')}
    ${line('M90 287Q127 297 173 286M93 293Q134 302 174 293M95 298Q137 307 171 299M93 304Q118 312 151 308', 1, ink, 0.8)}
    ${line('M35 149L53 179M66 99L77 138M109 92L114 117M161 96L155 121M180 87L175 114M185 193L203 197', 0.9, light, 0.9)}
  </g>`;
}

function upperArm() {
  return `
    ${bundle([236, 515, 252, 485, 275, 360, 354, 340], [236, 522, 304, 521, 372, 378, 369, 353], 23)}
    ${bundle([238, 536, 276, 531, 327, 418, 363, 361], [247, 558, 297, 538, 357, 442, 381, 377], 17)}
    ${bundle([218, 549, 235, 524, 239, 490, 265, 469], [236, 568, 269, 551, 306, 461, 300, 445], 12, 'url(#fp-tendon)', umber)}
    ${bundle([306, 429, 268, 380, 355, 303, 397, 326], [310, 430, 388, 387, 396, 341, 397, 326], 27)}
    ${bundle([311, 432, 384, 409, 415, 331, 394, 324], [332, 431, 396, 425, 451, 344, 397, 325], 20)}
    ${line('M330 323C363 347 391 338 409 354M293 371Q324 320 365 323M292 378Q321 350 327 344', 0.96, light, 0.8)}
    ${line('M278 400C302 339 356 293 408 337M302 417Q325 417 331 445M339 421Q361 401 400 390M266 465Q274 455 289 451', 1.15, ink, 0.83)}
    ${shape('M372 379Q346 411 341 447L316 496Q319 440 320 431Q346 420 372 379', 'url(#fp-lines)', 0.53)}
    ${line('M276 486Q260 525 230 542M283 480Q272 518 253 535M246 568Q277 561 306 515M256 577Q299 539 323 494', 0.95, ink, 0.7)}
    ${line('M233 569Q196 551 178 500Q181 545 209 562Q223 573 233 569', 0.95, umber, 0.9, 'url(#fp-tendon)')}
  `;
}

function forearm() {
  return `
    ${bundle([98, 311, 128, 402, 123, 502, 184, 556], [109, 308, 151, 410, 198, 461, 188, 555], 22)}
    ${bundle([104, 310, 129, 380, 139, 500, 188, 548], [121, 308, 178, 398, 209, 487, 190, 548], 17, 'url(#fp-tendon)', umber)}
    ${bundle([119, 301, 137, 396, 177, 524, 207, 546], [133, 301, 164, 352, 246, 511, 212, 549], 22)}
    ${bundle([132, 303, 161, 386, 189, 491, 215, 520], [149, 302, 179, 373, 235, 438, 219, 510], 19)}
    ${bundle([146, 303, 167, 389, 204, 448, 228, 505], [160, 301, 188, 350, 239, 421, 239, 491], 13, 'url(#fp-tendon)', umber)}
    ${bundle([158, 299, 178, 393, 235, 457, 244, 481], [171, 295, 204, 358, 225, 376, 247, 477], 22)}
    ${bundle([188, 406, 213, 417, 223, 464, 244, 477], [174, 398, 194, 471, 215, 482, 241, 481], 11)}
    ${bundle([125, 301, 128, 340, 148, 397, 176, 449], [137, 305, 137, 332, 152, 373, 178, 437], 6, 'url(#fp-tendon)', umber)}
    ${bundle([148, 302, 147, 323, 184, 402, 201, 433], [155, 300, 163, 323, 185, 392, 202, 431], 5, 'url(#fp-tendon)', umber)}
    ${line('M231 436Q241 477 268 490M245 449Q237 463 240 481M183 529Q215 506 249 519M184 534Q216 511 261 529M179 535L233 560Q252 558 266 539', 0.9, ink, 0.8)}
    ${line('M113 308Q112 324 130 341M160 303Q169 322 173 349M100 337L147 481M236 496Q258 475 270 425', 0.9, umber, 0.7)}
    ${shape('M191 546Q230 566 263 524L303 465Q290 518 254 564Q197 603 191 546', 'url(#fp-lines)', 0.3)}
  `;
}

function arm() {
  return `<defs><clipPath id="fp-arm"><path d="${limb}"/></clipPath></defs>
    ${shape(limb, 'url(#fp-skin)')}
    <g clip-path="url(#fp-arm)">
      ${line(limb, 20, 'url(#fp-lines)', 0.49)}
      ${line(limb, 7, '#7f4c2d', 0.16)}
      ${palm()}
      ${upperArm()}
      ${forearm()}
      ${shape(limb, 'url(#fp-grain)', 0.23)}
    </g>
    ${line(limb, 1.57, ink)}
    ${line('M26 136Q24 118 34 114M62 99Q54 62 73 61M103 54C100 31 116 24 126 31M186 89Q199 41 172 46M54 241L70 263M121 427L138 487M151 523Q193 629 263 580M312 523L331 480', 0.67, ink, 0.82)}`;
}

// Frontal teaching section. Draw each half from the interhemispheric fissure
// out to the temporal lobe. A narrower parallel wash defines the cortical ribbon.
const gyrus = `M518 92Q516 85 519 78
  C525 70 522 61 520 54Q515 34 529 30Q541 28 540 42L536 57
  Q545 47 545 36C544 22 568 23 573 35Q581 44 567 52L556 59
  C565 54 575 58 580 45C584 34 597 37 605 43Q616 50 605 60L585 70
  Q599 66 613 59C626 53 642 74 634 84Q626 92 608 92
  C616 96 627 96 637 91C649 85 658 108 649 114Q643 119 623 113L598 108
  Q615 118 632 120C657 123 652 139 648 149Q641 162 632 153L624 136
  C623 147 628 158 633 165C638 178 614 194 603 185Q598 180 601 161
  C596 173 599 186 594 190C582 207 556 196 560 182L569 169
  C558 170 548 181 539 174Q520 163 519 142Z`;

function hemisphere() {
  return `<g>
    ${shape(gyrus, 'url(#fp-white)')}
    <g clip-path="url(#fp-hemi)">
      ${line(gyrus, 28, '#9a694f', 0.78)}
      ${line(gyrus, 26, 'url(#fp-cortex)')}
      ${line(gyrus, 23, 'url(#fp-grain)', 0.75)}
      ${line(gyrus, 8, 'url(#fp-lines)', 0.41)}
      ${line(gyrus, 4, '#f8cfb0', 0.65)}
      ${repeat(27, (i) => {
        const a = (i * Math.PI) / 30;
        const x = r(526 + Math.sin(a) * 110),
          y = r(114 - Math.cos(a) * 77);
        return line(`M${x} ${y}Q${r((x + 566) / 2)} ${r((y + 105) / 2)} 554 144`, 0.56, umber, 0.47);
      })}
      ${line(
        `M521 90C542 85 548 65 531 72Q523 76 528 83M523 97Q547 88 545 72
        M552 77Q567 79 582 62M550 71L566 64M577 87Q593 85 604 78L615 74
        M581 98Q603 105 618 99M583 110Q614 119 625 132M584 117Q605 128 612 143
        M593 146Q591 163 575 174M607 166Q606 178 616 181M618 172L612 151
        M576 185L588 178M533 50Q534 35 523 39M562 33L560 42M594 46L589 55
        M629 69L619 76M642 101L626 102`,
        0.86,
        ink,
        0.64,
      )}
      ${line('M576 91Q592 93 603 97C589 97 588 116 602 128Q620 145 613 162M579 96C595 101 582 113 602 135Q613 147 608 158', 1, ink, 0.63)}
      ${line('M547 110Q576 101 600 142Q571 153 547 110Z', 1, ink, 0.86, 'url(#fp-shadow)')}
      ${repeat(8, (j) => line(`M${552 + j * 4} ${113 + j}Q${560 + j * 4} ${131 + j} ${582 + j * 2} ${137 + j * 0.6}`, 0.65, ink, 0.58))}
      ${line('M579 108Q607 141 606 151M580 113Q597 134 601 143M547 138Q571 168 595 156M558 146Q577 154 586 150', 0.9, ink, 0.66)}
      ${line('M575 156Q597 165 581 172Q575 177 567 171Q578 165 575 156Z', 1, ink, 0.93, '#78583d')}
      ${line('M530 98C555 73 577 108 555 107Q543 103 534 115Z', 1, ink, 0.95, 'url(#fp-shadow)')}
      ${line('M529 107Q539 87 546 100Q545 112 537 116L532 116Z', 1, ink, 0.85, 'url(#fp-grain)')}
      ${line('M520 114C539 102 558 127 550 143C544 155 523 154 520 137Z', 1.3, ink, 1, 'url(#fp-shadow)')}
      ${line('M523 119C536 110 553 132 541 144M525 124Q535 128 540 139M522 135Q533 143 542 143', 0.72, ink, 0.57)}
      ${shape('M522 114C536 106 555 128 550 143Q541 160 523 143Z', 'url(#fp-lines)', 0.55)}
      ${line('M521 151Q529 160 547 156Q552 162 543 168Q531 170 521 161Z', 1, umber, 0.88, 'url(#fp-shadow)')}
    </g>
    ${line(gyrus, 1.4, ink)}
  </g>`;
}

function brain() {
  return `<defs>
    <clipPath id="fp-hemi"><path d="${gyrus}"/></clipPath>
    <g id="fp-half">${hemisphere()}</g>
  </defs>
  <use href="#fp-half"/>
  <use href="#fp-half" transform="translate(1034 1) scale(-1 1.015)"/>
  ${line('M465 106Q483 80 517 83Q554 80 568 106C561 99 551 95 546 100Q517 96 488 103Q474 97 465 106Z', 1, ink, 0.96, 'url(#fp-white)')}
  ${repeat(5, (j) => line(`M${473 + 2 * j} ${100 - 1.2 * j}Q516 ${74 + 3 * j} ${559 - 2 * j} ${99 - j}`, 0.6, umber, 0.55))}
  ${line('M515 101Q493 87 487 104C482 115 489 122 501 115Q503 108 515 111ZM519 101Q536 89 544 102Q552 122 533 114Q530 108 519 111Z', 1, ink, 0.94, '#7a553d')}
  ${line('M517 113L519 145L516 154L514 145Z', 0.9, ink, 1, '#815a41')}
  ${line('M517 45Q510 78 517 83M514 84Q501 82 490 89M519 85Q541 83 554 92', 0.86, ink, 0.85)}
  `;
}

function brainstem() {
  const stem = `M487 156Q482 174 494 187
    C472 196 477 220 485 227C494 244 497 259 497 285
    Q495 319 497 351L537 351Q539 319 537 285
    C537 259 540 244 549 227C556 218 562 195 540 187Q551 169 547 156`;
  return `
    ${line(stem, 1.5, ink, 1, 'url(#fp-cord)')}
    ${repeat(
      2,
      (i) => `<g transform="${i ? 'translate(1034 0) scale(-1 1)' : ''}">
      ${bundle([476, 152, 486, 154, 485, 193, 508, 198], [493, 150, 495, 159, 517, 175, 510, 199], 11, 'url(#fp-shadow)', ink)}
      ${bundle([489, 224, 496, 244, 503, 275, 502, 350], [497, 222, 500, 243, 512, 257, 510, 350], 6, 'url(#fp-tendon)', umber)}
      ${bundle([499, 225, 501, 247, 513, 264, 511, 350], [511, 229, 516, 255, 516, 282, 516, 351], 4, 'url(#fp-white)', umber)}
      ${line('M492 228C478 247 506 263 500 242Q496 229 492 228Z', 0.9, ink, 0.96, 'url(#fp-shadow)')}
      ${line('M491 232Q490 243 497 248M493 235L497 244M488 225Q501 229 504 238', 0.8, ink, 0.68)}
      ${repeat(7, (j) => line(`M500 ${273 + j * 11}q-7 1 -16 6l-15 6M501 ${275 + j * 11}q-12 5 -17 5l-18 6M506 ${276 + j * 11}q-21 4 -31 9`, 0.77, umber, 0.66))}
    </g>`,
    )}
    ${line('M479 219Q488 231 517 232C556 232 571 206 547 189Q536 182 517 188C493 180 472 194 479 219Z', 1.4, ink, 1, 'url(#fp-cord)')}
    ${repeat(12, (i) => line(`M${r(489 - Math.sin(i * 0.25) * 10)} ${r(192 + i * 2.65)} Q501 ${r(188 + i * 3.83)} 517 ${191 + i * 3.36}Q533 ${r(188 + i * 3.83)} ${r(545 + Math.sin(i * 0.25) * 10)} ${r(192 + i * 2.65)}`, 0.61, ink, 0.74))}
    ${line('M517 166V346M513 181Q511 205 514 235M521 181Q524 205 520 235', 0.9, ink, 0.69)}
    ${line('M479 212Q489 238 543 226M481 205Q517 211 554 205', 1.7, light, 0.69)}
    ${shape('M496 340H538V362H496Z', 'url(#fp-grain)', 0.5)}
  `;
}

// Anatomical framing and the path overlay share the same brachial landmarks.
const forearmPath = 'C144 337 165 362 183 406S214 496 234 504';
const upperPath = 'C258 512 290 451 317 417S361 362 384 353';
const plexus = 'C415 341 426 330 458 313Q475 306 502 301';
const indexPath = {
  distal: 'M172 66C169 90 167 104 164 123Q161 143 156 163',
  middle: 'M166 108Q162 140 156 163',
  proximal: 'M158 146L156 163',
};
const origin = { distal: [172, 66], middle: [166, 108], proximal: [158, 146] };
const palmPath = 'C150 201 133 235 139 295';
const stemPath = 'Q536 217 535 203Q534 188 538 176Q545 157 544 137';
const corticalPath = 'C561 120 555 94 574 77Q587 66 593 50';
const ascent = 'C502 284 503 267 503 252';
const arcuate = 'C495 246 514 244 526 235Q531 231 533 224';
const anterolateral = 'C515 314 534 307 534 288L533 224';
const sensoryPath = indexPath.distal + palmPath + forearmPath + upperPath + plexus;
const radialPath = 'C323 344 305 422 272 481Q254 515 227 485C194 443 183 402 176 377';
const ulnarPath =
  'C340 379 319 469 267 534C238 566 193 552 169 497S112 342 111 290Q110 240 127 235Q157 230 164 211';
const medianPath = 'C361 362 344 383 317 417S258 512 234 504C214 496 201 445 185 417';
const motorSpinal = 'C507 338 441 346 384 353';
const motorTract =
  'M584 51C581 73 572 93 566 118Q557 149 538 176Q533 196 533 203C532 221 529 235 530 244C531 259 500 255 503 273L505 302';
const motorLink = 'Q513 306 506 319';

function nerveBed(sensory) {
  // The unaccented paths depict bundles within the arm, not synaptic edges.
  const strands = [
    'M139 295C135 245 110 208 112 168L116 59M115 185Q124 181 133 163L129 63',
    'M120 203Q96 182 98 164L82 80M139 267Q143 219 187 199L239 166',
    'M111 290Q94 235 96 199L75 84M104 235Q74 216 67 186L39 133',
    'M175 203Q165 215 153 212L144 178L156 85M172 217Q144 232 138 266',
    `M384 353${radialPath}`,
    `M384 353${ulnarPath}`,
    'M458 278Q453 306 383 353M476 289Q444 334 385 352M464 342Q394 332 372 368M473 353Q396 339 373 368',
    sensoryPath,
  ];
  return `<g opacity=".8">${strands
    .map(
      (d, i) =>
        line(d, i < 4 ? 2.9 : 4.9, ink, 0.81) +
        line(d, i < 4 ? 1.75 : 3.3, '#f5ca73') +
        line(d, 0.6, light, 0.77),
    )
    .join('')}</g>
    ${sensory ? line('M433 325C445 313 444 299 457 295Q474 290 479 304C486 315 474 314 458 318Z', 0.94, ink, 1, 'url(#fp-white)') : ''}`;
}

function tract(d, color, width = 3.8) {
  return line(d, width + 3.5, ink, 0.82) + line(d, width + 2.2, light) + line(d, width, color);
}

function arrow(x, y, angle, color) {
  return translate(x, y, line('M0 -8L6 6L0 3L-6 6Z', 1.1, light, 1, color), angle);
}
const node = (x, y, color) => dot(x, y, 5.2, light, ink, 0.9) + dot(x, y, 3.55, color);

// Project the labels onto a polyline once, before inserting the SVG. Native
// getPointAtLength can measure the whole path again for every sampled point.
// These centerlines contain only absolute M, L, Q, C and smooth C (S) commands.
function fractionsOn(path) {
  const chords = [];
  let x,
    y,
    cx,
    cy,
    total = 0;
  for (const [, cmd, values] of path.matchAll(/([MLQCS])([ .\d-]+)/g)) {
    const a = values.trim().split(/\s+/).map(Number);
    if (cmd === 'M') {
      [x, y] = a;
      continue;
    }
    if (cmd === 'S') a.unshift(2 * x - cx, 2 * y - cy);
    [cx, cy] = a.length === 6 ? a.slice(2, 4) : a.slice(-2);
    const x0 = x,
      y0 = y,
      steps = cmd === 'L' ? 1 : 24;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps,
        u = 1 - t;
      const at = (start, k) =>
        a.length === 6
          ? u * u * u * start + 3 * u * u * t * a[k] + 3 * u * t * t * a[k + 2] + t * t * t * a[k + 4]
          : a.length === 4
            ? u * u * start + 2 * u * t * a[k] + t * t * a[k + 2]
            : a[k];
      const dx = at(x0, 0) - x,
        dy = at(y0, 1) - y,
        len = Math.hypot(dx, dy);
      if (len) chords.push({ x, y, dx, dy, len, total });
      x += dx;
      y += dy;
      total += len;
    }
  }
  return ([px, py]) => {
    let best = Infinity,
      distance = 0;
    for (const edge of chords) {
      const { x, y, dx, dy, len } = edge;
      const t = Math.min(1, Math.max(0, ((px - x) * dx + (py - y) * dy) / (len * len)));
      const gap = (px - x - dx * t) ** 2 + (py - y - dy * t) ** 2;
      if (gap < best) {
        best = gap;
        distance = edge.total + t * len;
      }
    }
    return Number((distance / total).toFixed(6));
  };
}

// The moving point follows just the serial path. The sensory ganglion cell
// body and the proprioceptive collateral are off that path.
function signal(kind, nerve, receptor, segment) {
  const motor = kind === 'motor',
    pain = kind === 'pain',
    proprio = kind === 'proprioception';
  const destination = nerve === 'ulnar' ? ulnarPath : nerve === 'radial' ? radialPath : medianPath;
  const start = proprio
    ? (receptor === 'golgi' ? 'M158 365Q163 384 183 406' : 'M181 430Q184 422 194 433') + 'Q218 492 234 504'
    : indexPath[segment] + palmPath + forearmPath;
  const pieces = motor
    ? [motorTract, motorLink, motorSpinal + destination]
    : [
        start + upperPath + plexus + (pain ? '' : ascent),
        (pain ? anterolateral : arcuate) + stemPath,
        corticalPath,
      ];
  const p = pieces.join('');
  const splitAt = motor ? ['M505 302', 'M506 319'] : [pain ? 'M502 301' : 'M503 252', 'M544 137'];
  const colors = [first, second, motor ? second : third];
  const tip = origin[segment];
  const art = `
    <path id="signal-path" d="${p}" fill="none" stroke="none"/>
    ${pieces.map((part, i) => tract((i ? splitAt[i - 1] : '') + part, colors[i])).join('')}
    ${
      motor
        ? `
      ${node(584, 51, first)}${node(505, 302, second)}${node(506, 319, second)}
      ${arrow(565, 121, 197, first)}${arrow(531, 226, 186, first)}
      ${arrow(411, 349.5, 263, second)}
      ${
        nerve === 'ulnar'
          ? arrow(312, 462, 207, second) + arrow(123, 362, -16, second) + node(164, 211, second)
          : nerve === 'radial'
            ? arrow(295, 435, 205, second) + node(176, 377, second)
            : arrow(307, 430, 216, second) + node(185, 417, second)
      }`
        : `
      ${tract('M458 313L461 301', first, 2.5)}
      ${dot(461, 301, 6, first, light, 1.2)}${dot(461, 301, 2, light)}
      ${node(pain ? 502 : 503, pain ? 301 : 252, second)}
      ${node(544, 137, third)}${node(593, 50, third)}
      ${arrow(306.5, 431, 36, first)}${arrow(408, 342.3, 62, first)}
      ${arrow(536, 187, 8, second)}${arrow(569, 82, 38, third)}
      ${
        proprio
          ? `
        ${tract('M502 301Q509 302 511 295', first, 2)}
        ${node(511, 295, second)}${receptor === 'golgi' ? node(158, 365, first) : node(181, 430, first)}`
          : node(tip[0], tip[1], first) + arrow(142.5, 223, 191, first) + arrow(184, 408, 158, first)
      }`
    }
  `;
  return { art, fraction: fractionsOn(p) };
}

function labelling({ kind, nerve, receptor, segment, active, occurrence, compact, fraction }) {
  const motor = kind === 'motor',
    pain = kind === 'pain',
    proprio = kind === 'proprioception';
  const textSize = compact ? 29 : 18;
  const rows = {
    cortex: 0,
    thalamus: 1,
    midbrain: motor ? 1 : 2,
    pons: motor ? 2 : 3,
    medulla: motor ? 3 : 4,
    spinal: motor || pain ? 4 : 5,
  };
  // Each label owns the nearest point on the serial path in viewBox units.
  // A DRG leader, for example, points at the junction, off which the soma sits.
  function label(region, point, x, y, elbow, title, note, short = title, nth = 0) {
    // Spread the six central callouts over the entire right margin on phones.
    if (compact && region in rows) {
      y = 48 + 70 * (rows[region] + nth);
      elbow = [elbow[0], y - 9];
    }
    const selected = active === region && (region !== 'spinal' || nth === occurrence);
    const text = compact ? short : title;
    const detail = compact ? '' : note;
    const [px, py] = point;
    const w = Math.max(61, text.length * textSize * 0.54, detail.length * 7.65);
    const leadStart = x < px ? (elbow[2] ?? Math.min(elbow[0], x + w + 10)) : x - 10;
    const path = `M${px} ${py}L${elbow[0]} ${elbow[1]}H${leadStart}`;
    return `<g class="fp-label" role="button" tabindex="0" data-region="${region}"
      data-occurrence="${nth}" data-point="${px},${py}" data-fraction="${fraction(point)}" aria-label="${title} · ${note}"${selected ? ' aria-current="step"' : ''}>
      <title>${title} · ${note}</title>
      <rect x="${x - 7}" y="${y - (compact ? 44 : 21)}" width="${Math.min(843 - x, w + 19)}" height="${compact ? 70 : 43}" fill="transparent"/>
      ${line(path, 2.7, 'var(--paper,#f5f1e6)', 0.88)}
      ${line(path, 1, 'currentColor')}
      <circle cx="${px}" cy="${py}" r="4.1" fill="currentColor" stroke="var(--paper,#f5f1e6)" stroke-width="1.3"/>
      <circle class="fp-halo" cx="${px}" cy="${py}" r="10" fill="none" stroke="currentColor" stroke-width="2"/>
      <text x="${x}" y="${y}" font-size="${textSize}" fill="currentColor">${text}</text>
      ${
        detail
          ? `<text x="${x}" y="${y + 18}" font-size="14" font-style="italic" fill="var(--muted)"
        font-family="var(--book,var(--font-body,Georgia,serif))">${detail}</text>`
          : ''
      }
    </g>`;
  }
  const endings = {
    meissner: 'Meissner corpuscle',
    merkel: 'Merkel complex',
    pacinian: 'Pacinian corpuscle',
    sa2: 'SA-II afferent',
    free: 'Free nerve ending',
  };
  const motorTarget =
    nerve === 'ulnar'
      ? label('nmj', [164, 211], 245, 233, [222, 226], 'Motor endplate', 'Intrinsic hand muscle', 'Hand NMJ')
      : nerve === 'radial'
        ? label('nmj', [176, 377], 13, 352, [111, 346, 87], 'Endplate', 'Extensor', 'NMJ')
        : label('nmj', [185, 417], 13, 399, [123, 392, 87], 'Endplate', 'Flexor', 'NMJ');
  const muscle =
    receptor === 'golgi'
      ? label('proprio', [158, 365], 10, 342, [114, 333, compact ? 105 : 93], 'Tendon', 'Golgi organ')
      : label('proprio', [181, 430], 14, 404, [121, 397, compact ? 110 : 83], 'Muscle', 'Spindle');
  const motorNerve =
    nerve === 'ulnar'
      ? label('arm', [226, 550.5], 310, 576, [288, 570], 'Ulnar nerve', 'Motor axon', 'Ulnar')
      : nerve === 'radial'
        ? label('arm', [272, 481], 326, 559, [299, 553], 'Radial nerve', 'Motor axon', 'Radial')
        : label('arm', [317, 417], 345, 530, [316, 523], 'Median nerve', 'Motor axon', 'Median');

  // DOM and keyboard order follow conduction, including sequential steps
  // in one cord segment. Medullary transit is not a nociceptive relay.
  const cortex = label(
    'cortex',
    motor ? [584, 51] : [593, 50],
    679,
    53,
    [655, 47],
    motor ? 'Motor cortex' : 'Sensory cortex',
    motor ? 'Left M1' : 'Left S1',
    motor ? 'Left M1' : 'Left S1',
  );
  const midbrain = label('midbrain', [538, 176], 679, 173, [643, 166], 'Midbrain', 'Axon transit');
  const pons = label('pons', motor ? [533, 203] : [535, 203], 679, 226, [634, 219], 'Pons', 'Axon transit');
  const medulla = label(
    'medulla',
    motor ? [517, 257] : [516, 241],
    679,
    278,
    [624, 272],
    'Medulla',
    motor ? 'Pyramidal crossing' : 'Cuneate relay, crossing',
  );
  const spinal = motor
    ? label('spinal', [505, 302], 679, 330, [621, 324], 'Cervical cord', 'Spinal interneuron', 'Cord') +
      label('spinal', [506, 319], 679, 382, [625, 376], 'Ventral horn', 'Lower motor neuron', 'Motor cell', 1)
    : pain
      ? label('spinal', [502, 301], 679, 278, [630, 272], 'Dorsal horn', 'Cervical relay', 'Dorsal horn') +
        label('spinal', [517, 307.5], 679, 337, [630, 331], 'Cervical cord', 'Spinal crossing', 'Crossing', 1)
      : label('spinal', [502, 301], 679, 337, [627, 331], 'Cervical cord', 'Dorsal column', 'Cord');
  const periphery = proprio
    ? muscle
    : label(
        'tip',
        origin[segment],
        227,
        60,
        [205, 54],
        'Right index',
        endings[receptor] || 'Skin receptor',
        'Right index',
      ) + label('nerve', [139, 295], 220, 284, [192, 278], 'Median nerve', 'Sensory axon', 'Median n.');
  const ganglion = label(
    'drg',
    [458, 313],
    compact ? 253 : 260,
    compact ? 213 : 223,
    [423, compact ? 207 : 217, compact ? 388 : 414],
    'Dorsal root ganglion',
    'Cell body on a branch',
    'Ganglion',
  );
  const thalamus = label('thalamus', [544, 137], 679, 118, [654, 112], 'Thalamus', 'VPL relay', 'VPL');
  const labels = motor
    ? [cortex, midbrain, pons, medulla, spinal, motorNerve, motorTarget]
    : [periphery, ganglion, spinal, pain ? '' : medulla, pons, midbrain, thalamus, cortex];
  return `<g font-family="'Futura Book',Arial,sans-serif">${labels.join('')}</g>`;
}

// Enlarged transverse section, dorsal up. The spinal segment is intentionally
// shown in a second projection. No second cell is inserted at the T-junction.
function inset(kind, compact) {
  const motor = kind === 'motor',
    pain = kind === 'pain',
    proprio = kind === 'proprioception';
  const cord = `M689 450C664 438 630 445 613 463C589 491 592 529 618 552
    C635 569 663 575 681 566L689 548L697 566C720 574 750 565 767 544
    C791 515 777 475 757 459C740 444 708 438 689 450Z`;
  const horn = `M635 464Q646 471 658 475
    Q668 479 669 488Q673 501 691 501L691 512Q671 512 666 529
    C662 543 646 547 636 534Q626 519 639 509Q651 501 641 485Q631 468 635 464`;
  const dorsal = 'M455 516Q481 517 501 504C518 491 543 491 558 488Q596 482 627 471';
  const ventralRoot = 'C600 576 541 529 510 522Q484 516 455 516';
  const ventral = 'M634 540' + ventralRoot;
  const enlargement = 'M488 326L456 463M539 328L658 390';
  const ganglion =
    'M474 509C489 503 493 489 495 475C498 449 519 442 539 451C555 459 555 482 582 482L583 488Q566 491 550 500C531 510 500 502 478 516Z';
  const ascending = 'C648 457 658 471 668 460';
  const sensory = 'M455 516C488 516 502 498 526 494Q595 482 627 471';
  const spinal = 'M649 482Q658 521 689 521Q721 523 753 519';
  const collateral = 'M648 466Q667 479 661 496';
  const annotation = (x, y, text, path) =>
    `${line(path, 0.8, 'var(--muted)', 0.92)}
     <text text-anchor="middle" x="${x}" y="${y}">${text}</text>`;
  return `<g>
    <path d="${enlargement}" stroke="var(--muted)" stroke-width=".8" stroke-dasharray="3 5" opacity=".53" fill="none"/>
    ${line(ventral, 9, umber)}${line(ventral, 7.5, light)}
    ${line(dorsal, 9, umber)}${line(dorsal, 7.5, light)}
    ${line(ganglion, 1.2, ink, 1, 'url(#fp-white)')}
    ${shape(ganglion, 'url(#fp-grain)', 0.66)}
    ${repeat(7, (j) => line(`M488 ${505 + j}Q519 ${479 + j * 3} 564 ${483 + j}`, 0.75, umber, 0.72))}
    ${[
      [504, 474],
      [500, 489],
      [546, 479],
      [541, 463],
      [511, 489],
      [549, 491],
    ]
      .map(([x, y], i) => dot(x, y, i % 2 ? 4 : 5.5, '#e1b685', umber, 0.65) + dot(x - 0.4, y, 1.8, umber))
      .join('')}
    ${repeat(12, (j) => translate(524, 471, line('M-3 -15Q-1 -16 3 -15', 1.6, ink, 0.77), j * 30 + 15))}
    ${repeat(6, (i) =>
      line(
        `M564 ${484 + i}Q610 ${469 + i * 5} ${637 + i} ${457 + 4 * i}
      M550 ${531 + i} Q601 ${562 + i} ${629 + i * 4} ${526 + i * 4}`,
        1,
        umber,
        0.89,
      ),
    )}
    ${line(cord, 1.6, ink, 1, 'url(#fp-white)')}
    ${shape(cord, 'url(#fp-grain)', 0.72)}
    ${repeat(
      2,
      (i) => `<g transform="${i ? 'translate(1378 0) scale(-1 1)' : ''}">
      ${repeat(8, (j) =>
        line(
          `M${690 - j * 3} ${449 + j * 0.1}Q${690 - j * 6} 489 671 503
         M${606 + j * 0.7} ${479 - j * 2}Q${602 + j * 4} ${516 + j * 2} ${624 + j * 1.2} ${537 - j * 1.7}
         M${656 + j * 3} 560L${665 + j * 3} ${540 - j * 2}`,
          0.65,
          umber,
          0.54,
        ),
      )}
      ${line('M629 458Q604 480 604 508Q607 550 648 562M673 559Q655 559 642 550', 1, umber, 0.69)}
      ${line(horn, 1.2, ink, 1, 'url(#fp-shadow)')}
      ${shape(horn, 'url(#fp-lines)', 0.66)}
      ${line('M653 489L642 472M646 513Q660 517 660 532M644 519L655 538M641 529L655 538', 0.9, ink, 0.66)}
    </g>`,
    )}
    ${line('M689 450L689 494M689 531L689 547', 1.2, ink, 0.79)}
    ${dot(689, 506, 3, light, ink, 1)}
    ${
      motor
        ? `
      ${dot(524, 471, 13, '#d7ab7c', ink, 0.8)}${dot(523, 470, 6, light, umber, 0.8)}${dot(522, 469, 2, umber)}
      ${line('M526 484L527 494', 2, umber)}
      ${tract('M620 498Q643 490 656 512', first, 3.1)}
      ${tract('M656 512L649 528L634 540' + ventralRoot, second, 3.2)}
      ${node(620, 498, first)}${node(656, 512, second)}${node(649, 528, second)}
      ${arrow(559, 540, 288, second)}`
        : `
      ${tract(sensory + (pain ? 'Q640 470 649 482' : ascending), first, 3.3)}
      ${tract('M526 494L524 471', first, 2.6)}
      ${dot(524, 471, 13, first, ink)}${dot(522, 470, 6, light, ink, 0.85)}${dot(521, 469, 2, ink)}
      ${dot(526, 494, 3, first)}
      ${arrow(568, 486, 77, first)}
      ${pain ? tract(spinal, second, 3) + node(649, 482, second) + node(753, 519, second) + arrow(711, 521, 90, second) : node(668, 460, first)}
      ${proprio ? tract(collateral, first, 2.6) + node(661, 496, second) : ''}`
    }
    <g font-family="var(--book,var(--font-body,Georgia,serif))" font-style="italic" font-size="${compact ? 23 : 15}" fill="var(--muted)">
      ${
        motor
          ? annotation(514, 433, 'Ganglion', 'M514 438L514 448')
          : annotation(519, 433, 'Cell body', 'M519 439L523 457')
      }
      ${
        motor
          ? annotation(537, 588, 'Ventral root', 'M537 567L557 539')
          : annotation(526, 588, 'T-junction', 'M526 567L526 499')
      }
      ${
        motor
          ? annotation(
              702,
              434,
              compact ? 'Corticospinal' : 'Corticospinal tract',
              'M663 440L620 462L620 492',
            )
          : pain
            ? annotation(664, 434, 'Dorsal horn', 'M661 439L650 474')
            : annotation(683, 434, 'Dorsal column', 'M688 439L671 456')
      }
      ${
        motor
          ? annotation(696, 600, 'Motor neuron', 'M691 581L652 533')
          : pain
            ? annotation(696, 600, 'Spinal crossing', 'M696 580L689 525')
            : proprio
              ? annotation(696, 600, 'Local branch', 'M693 580L664 501')
              : annotation(696, 600, 'Ventral root', 'M679 581L612 548')
      }
    </g>
  </g>`;
}

export function routeMap({
  kind = 'touch',
  nerve = 'median',
  active = '',
  compact = false,
  receptor = '',
  segment = 'distal',
  occurrence = 0,
} = {}) {
  const site = ['distal', 'middle', 'proximal'].includes(segment) ? segment : 'distal';
  const motor = kind === 'motor';
  const { art, fraction } = signal(kind, nerve, receptor, site);
  const caption =
    { touch: 'Touch', pain: 'Nociception', proprioception: 'Proprioception', motor: 'Motor control' }[kind] ||
    'Touch';
  return `<svg viewBox="0 0 840 620" xmlns="http://www.w3.org/2000/svg" class="fp-map"
    role="group" aria-label="${caption} pathway, front view. Anatomical right is on your left."
    stroke-linejoin="round" stroke-linecap="round" width="100%" height="100%">
    <style>
      .fp-map #signal-point[hidden] {display:none}
      .fp-map .fp-label {color:var(--ink,#211c18);cursor:pointer;outline:none}
      .fp-map .fp-label .fp-halo {visibility:hidden}
      .fp-map .fp-label:is([aria-current],:hover,:focus-visible) {color:var(--rust,#a34226)}
      .fp-map .fp-label:is([aria-current],:hover,:focus-visible) .fp-halo {visibility:visible}
      .fp-map .fp-label:focus-visible rect {stroke:currentColor;stroke-width:1.5}
      .fp-map .fp-label[aria-current] text:first-of-type {text-decoration:underline}
    </style>
    <desc>Right hand raised with palm facing you. ${motor ? 'The descending pathway crosses in the lower medulla and exits the spinal cord through a ventral root.' : kind === 'pain' ? 'The projection crosses in the cervical cord after the dorsal horn relay.' : 'The pathway ascends on the right to the cuneate nucleus and crosses in the medulla.'}
      The inset shows the cervical cord with its dorsal side at the top. Structures are drawn at different scales.</desc>
    ${definitions()}
    <g aria-hidden="true" pointer-events="none">
      ${shoulder()}${arm()}${brain()}${brainstem()}${nerveBed(!motor)}
      ${art}
      ${inset(kind, compact)}
    </g>
    ${labelling({ kind, nerve, active, occurrence, compact, receptor, segment: site, fraction })}
    <circle id="signal-point" hidden="" r="6.5" fill="#ffcf54" stroke="#3f2e22" stroke-width="2.5" pointer-events="none"/>
  </svg>`;
}
