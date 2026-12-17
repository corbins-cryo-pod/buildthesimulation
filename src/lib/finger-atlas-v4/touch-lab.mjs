import { endings, peripheralDistance, conductionMs } from './guide.mjs';

const get = (id) => document.getElementById(id);
const shape = (d, color, width = 2) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
const svg = (h, label, drawing) =>
  `<svg role="img" aria-label="${label}" viewBox="0 0 480 ${h}">${drawing}</svg>`;
const label = (x, y, text, align = 'start') =>
  `<text x="${x}" y="${y}" fill="currentColor" font-size="15" text-anchor="${align}">${text}</text>`;

// Independent display scales. These are didactic shapes, never firing rates.
function adaptation() {
  const hold = Number(get('hold').value),
    a = 139,
    b = a + hold * 0.46;
  get('hold-label').textContent = hold + ' ms';
  get('adaptation').innerHTML = svg(
    158,
    'Fast-adapting response at onset and release. Slowly adapting response through the hold.',
    `<rect x="${a}" y="4" width="${b - a}" height="127" fill="var(--teal)" opacity=".08"/>` +
      label(5, 30, 'Contact') +
      label(5, 77, 'FA I') +
      label(5, 123, 'SA I') +
      shape(`M100 34H${a - 5}L${a + 5} 10 H${b - 5} L${b + 5} 34 H473`, 'currentColor', 1.5) +
      shape(
        `M100 80H${a - 4}L${a} 49Q${a + 3} 80 ${a + 18} 80 H${b - 4} L${b} 55 Q${b + 4} 80 ${b + 20} 80 H473`,
        'var(--rust)',
        2.4,
      ) +
      shape(
        `M100 126H${a - 4}L${a} 94 Q${a + 3} 110 ${a + 17} 110 L${b} 112 Q${b + 2} 126 ${b + 10} 126 H473`,
        'var(--teal)',
        2.4,
      ) +
      label(a - 4, 148, 'Press', 'end') +
      label(b + 4, 148, 'Release'),
  );
}

function conduction(cell) {
  const velocity = Number(get('velocity').value);
  const d = peripheralDistance(cell),
    ms = conductionMs(cell, velocity);
  get('velocity-label').textContent = velocity.toFixed(1) + ' m/s';
  const x = (t) => 50 + t * 13;
  get('conduction').innerHTML = svg(
    82,
    'Peripheral travel time of ' +
      ms.toFixed(2) +
      ' milliseconds, with a band for 36 to 73 meters per second.',
    `<rect x="${x(d / 73)}" y="23" width="${x(d / 36) - x(d / 73)}" height="19" fill="var(--teal)" opacity=".14"/>` +
      shape('M50 34H440', 'var(--muted)', 1) +
      shape(`M50 34H${x(ms)}`, 'var(--rust)', 3) +
      `<circle cx="${x(ms)}" cy="34" r="5" fill="var(--rust)"/>` +
      label(x(ms), 16, ms.toFixed(2) + ' ms', 'middle') +
      [0, 5, 10, 15, 20, 25, 30]
        .map(
          (t) =>
            shape(`M${x(t)} 42v5`, 'currentColor', 1) + label(x(t), 66, t === 30 ? '30 ms' : t, 'middle'),
        )
        .join(''),
  );
  get('latency').textContent = `${d.toFixed(1)} mm ÷ ${velocity.toFixed(1)} m/s ≈ ${ms.toFixed(2)} ms`;
}

export function showTouchLab(cell) {
  get('experiment-fiber').textContent =
    `Fiber ${cell.id.slice(-3)} · ${endings[cell.type][0]}. The shaded band spans the estimated travel times from this ending to the dorsal root ganglion T-junction.`;
  get('hold').oninput = adaptation;
  get('velocity').oninput = () => conduction(cell);
  adaptation();
  conduction(cell);
}
