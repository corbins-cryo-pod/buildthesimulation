import { MAX_CONTACTS, normalizedContact } from './model.js';
import { freeId } from './project.js';

// The first instance is the source. Only produce the additions for one undoable edit.
export function replicate(contacts, selection, settings) {
  const { kind, cols, rows, dx, dy, turns, cx, cy, angle, orient } = settings;
  const radial = kind === 'radial';
  const count = radial ? turns : cols * rows;
  const source = contacts.filter((c) => selection.has(c.id));
  const total = contacts.length + source.length * (count - 1);
  const copies = [];
  const failed = (error) => ({ error, total, copies: [] });
  if (!source.length || !Number.isInteger(count) || count < 2)
    return failed('Include at least two instances.');
  if (total > MAX_CONTACTS) return failed('Reduce the copies to stay under 4,096 sites.');
  if (radial ? !angle : (cols > 1 && !dx) || (rows > 1 && !dy))
    return failed('Increase the step between copies.');
  let next = freeId(contacts);
  const position = (x, y) => Math.round(x * 1e6) + ',' + Math.round(y * 1e6);
  const centers = new Set(contacts.map((c) => position(c.x, c.y)));
  let collisions = 0;
  for (let instance = 1; instance < count; instance++) {
    const rotation = radial ? instance * angle : 0;
    const a = (rotation * Math.PI) / 180;
    const cos = Math.cos(a),
      sin = Math.sin(a);
    for (const c of source) {
      const x = radial ? cx + (c.x - cx) * cos - (c.y - cy) * sin : c.x + (instance % cols) * dx;
      const y = radial ? cy + (c.x - cx) * sin + (c.y - cy) * cos : c.y + Math.floor(instance / cols) * dy;
      if (!Number.isFinite(x + y) || Math.max(Math.abs(x), Math.abs(y)) > 1e6)
        return failed('A copy leaves the ±1,000,000 µm workspace.');
      const key = position(x, y);
      if (centers.has(key)) collisions++;
      centers.add(key);
      copies.push(
        normalizedContact({ ...c, id: 'E' + next++, x, y, rotation: c.rotation + (orient ? rotation : 0) })
      );
    }
  }
  return {
    copies,
    total,
    error: collisions ? collisions + ' copied site centers coincide. Change the spacing or pivot.' : '',
  };
}
