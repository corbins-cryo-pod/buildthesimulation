import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { PRESETS } from '../../lib/designer/catalog.js';
import { generateArray, patternSize, LAYOUTS } from '../../lib/designer/patterns.js';
import { layoutBounds } from '../../lib/designer/model.js';
import { geometry } from '../../lib/designer/device.js';
import { drawContact, fitView } from '../../lib/designer/canvas.js';
import { Dialog, Icon, fmt, labelFor } from './Fields.jsx';

const favoriteKey = 'bts-designer-stars-v2';
const categoryList = [...new Set(PRESETS.map((p) => p.category))];
const tags = [
  ['all', 'All masks', () => true],
  ['surface', 'Surface', (p) => p.device.family === 'surface'],
  ['comb', 'Flat shanks', (p) => p.device.family === 'penetrating' && p.device.architecture === 'comb'],
  ['needles', 'Needles', (p) => p.device.family === 'penetrating' && p.device.architecture === 'needles'],
  ['light', 'Optical', (p) => p.device.optical !== 'none'],
  ['fluid', 'Channels', (p) => p.device.fluid !== 'none'],
  ['gel', 'Hydrogel', (p) => p.device.gel !== 'none'],
];
const aliases = {
  Au: 'gold',
  Pt: 'platinum',
  PtIr: 'platinum iridium',
  IrOx: 'iridium oxide',
  TiN: 'titanium nitride',
  Cu: 'copper',
  Al: 'aluminum aluminium',
  Ti: 'titanium',
  ITO: 'indium tin oxide',
  PDMS: 'soft polymer silicone',
  Silicone: 'soft polymer',
  TPU: 'soft polymer polyurethane',
  SEBS: 'soft polymer elastomer',
  Polyimide: 'polymer PI',
  LCP: 'liquid crystal polymer',
  'Parylene-C': 'parylene polymer',
  'SU-8': 'epoxy polymer',
  SiN: 'silicon nitride',
};
function tagsFor(p) {
  const { device: d, routing: r } = p;
  return [
    p.name,
    p.category,
    p.description,
    d.family,
    d.family === 'penetrating' ? d.architecture : '',
    d.optical !== 'none' ? 'optogenetic optogenetics optrode light photonics' : '',
    d.fluid !== 'none' ? 'microchannel microchannels microfluidic microfluidics lumen' : '',
    aliases[d.finish],
    aliases[r.material],
    aliases[r.dielectric],
    d.finish,
    d.optical,
    d.fluid,
    d.gel,
    r.dielectric,
    r.material,
    r.style,
    p.pattern.shape,
    p.pattern.layout,
    labelFor(LAYOUTS, p.pattern.layout),
    patternSize(p.pattern),
    ...tags.filter((t) => t[2](p)).map((t) => t[1]),
  ]
    .join(' ')
    .toLowerCase();
}
const byTag = new Map(PRESETS.map((p) => [p.id, tagsFor(p)]));

function drawTile(canvas, p) {
  const ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  const contacts = generateArray(p.pattern),
    g = geometry({ ...p, contacts }, { pads: [] });
  const b = g.shanks.length ? g.board : layoutBounds(contacts);
  if (g.shanks.length) b.maxY = g.shanks[0].tipY;
  for (const t of g.channels)
    for (const point of t.points) {
      b.minX = Math.min(b.minX, point.x);
      b.maxX = Math.max(b.maxX, point.x);
      b.minY = Math.min(b.minY, point.y);
      b.maxY = Math.max(b.maxY, point.y);
    }
  const v = fitView({ width: w, height: h }, b, 0.8),
    z = v.scale;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#18282b';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#25383c';
  ctx.beginPath();
  for (let i = 12; i < w; i += 24) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i, h);
  }
  for (let i = 12; i < h; i += 24) {
    ctx.moveTo(0, i);
    ctx.lineTo(w, i);
  }
  ctx.stroke();
  ctx.translate(w / 2 + v.x, h / 2 + v.y);
  ctx.scale(z, z);
  ctx.fillStyle = '#5d7977';
  for (const s of g.shanks) {
    ctx.beginPath();
    s.points.forEach(({ x, y }) => ctx.lineTo(x, y));
    ctx.fill();
  }
  ctx.fillStyle = '#c5749560';
  for (const c of g.gel) drawContact(ctx, c);
  for (const { points, width } of [...g.channels, ...g.guides]) {
    ctx.beginPath();
    ctx.strokeStyle = '#73d5c891';
    ctx.lineWidth = Math.max(3 / z, width);
    points.forEach(({ x, y }) => ctx.lineTo(x, y));
    ctx.stroke();
  }
  ctx.fillStyle = '#efc47b';
  for (const c of contacts) {
    if (c.w * z < 4) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, (contacts.length > 250 ? 1.15 : 2.25) / z, 0, 2 * Math.PI);
      ctx.fill();
    } else drawContact(ctx, c);
  }
  ctx.fillStyle = '#79e9fa';
  for (const a of g.lights) drawContact(ctx, a);
}

export function Preview({ preset }) {
  const ref = useRef(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          drawTile(ref.current, preset);
          observer.disconnect();
        }
      },
      { rootMargin: '240px' }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [preset]);
  return <canvas width="420" height="184" ref={ref} aria-hidden="true" />;
}

export function Library({ active, close, load }) {
  const [query, setQuery] = useState(''),
    [tag, setTag] = useState('all'),
    [category, setCategory] = useState('');
  const [stars, setStars] = useState(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(favoriteKey) || '[]'));
    } catch {
      return new Set();
    }
  });
  const toggle = (id) => {
    const next = new Set(stars);
    next.has(id) ? next.delete(id) : next.add(id);
    setStars(next);
    try {
      localStorage.setItem(favoriteKey, JSON.stringify([...next]));
    } catch {}
  };
  const list = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/);
    const matches = tag === 'stars' ? (p) => stars.has(p.id) : tags.find((t) => t[0] === tag)[2];
    return PRESETS.filter(
      (p) =>
        (!category || p.category === category) &&
        matches(p) &&
        terms.every((term) => byTag.get(p.id).includes(term))
    );
  }, [tag, query, category, stars]);
  const grid = useRef(null);
  useEffect(() => {
    grid.current.scrollTop = 0;
  }, [tag, category, query]);
  return (
    <Dialog title="Mask catalog" eyebrow="Pattern book  /  editable studies" close={close} wide>
      <div class="nd-filter">
        <input
          data-focus
          type="search"
          aria-label="Search presets"
          placeholder="Search layouts, materials, site counts…"
          value={query}
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
        <select
          aria-label="Preset collection"
          value={category}
          onChange={(e) => setCategory(e.currentTarget.value)}
        >
          <option value="">All collections</option>
          {categoryList.map((key) => (
            <option value={key}>{key}</option>
          ))}
        </select>
        <output>
          {list.length} of {PRESETS.length}
        </output>
      </div>
      <div class="nd-tags">
        {tags.map(([key, name]) => (
          <button aria-pressed={tag === key} onClick={() => setTag(key)}>
            {name}
          </button>
        ))}
        <button aria-pressed={tag === 'stars'} onClick={() => setTag('stars')}>
          <Icon name="star" size={13} /> Saved ({stars.size})
        </button>
      </div>
      <div class="nd-plates" ref={grid}>
        {!list.length && (
          <div class="nd-nothing">
            No matching masks.{' '}
            <button
              onClick={() => {
                setCategory('');
                setTag('all');
                setQuery('');
              }}
            >
              Show all
            </button>
          </div>
        )}
        {list.map((p) => (
          <div key={p.id} class={'nd-tile' + (p.id === active ? ' nd-current' : '')}>
            <button onClick={() => load(p)} class="nd-choose" aria-label={'Load ' + p.name}>
              <Preview preset={p} />
              <span class="nd-tile-no">
                {p.device.family === 'surface' ? 'S' : 'P'} ·{' '}
                {String(PRESETS.indexOf(p) + 1).padStart(3, '0')}
              </span>
              <span class="nd-tile-count">{fmt(patternSize(p.pattern))} sites</span>
              <span class="nd-tile-meta">
                {p.category} / {p.routing.dielectric}
              </span>
              <strong>{p.name}</strong>
              <span class="nd-caption">{p.description}</span>
            </button>
            <button
              class="nd-star"
              title="Save preset to favorites"
              aria-label={'Favorite ' + p.name}
              aria-pressed={stars.has(p.id)}
              onClick={() => toggle(p.id)}
            >
              <Icon name="star" size={16} fill={stars.has(p.id) ? 'currentColor' : 'none'} />
            </button>
          </div>
        ))}
      </div>
      <div class="nd-dialog-foot">
        Select a study to replace the drawing. Undo restores the previous design. Thumbnails show the site
        pattern.
      </div>
    </Dialog>
  );
}
