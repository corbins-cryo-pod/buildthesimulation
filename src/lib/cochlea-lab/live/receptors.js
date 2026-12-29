import { CochleaPlace as P } from '../science/place.js';

// Align with the local 3D tangent, including taper and pitch. An angle-only
// alignment tilts the last row diagonally across the viewport at the apex.
export function rowTilt(length) {
  return Math.PI / 2 + Math.atan(0.115) - Math.atan2(0.00335, length);
}
export function rowAzimuth(p, tilt) {
  const a = P.base(Math.max(0, p - 0.00045)).xyz,
    b = P.base(Math.min(1, p + 0.00045)).xyz;
  const [x, y, z] = b.map((v, i) => v - a[i]);
  return Math.atan2(-z, x) + Math.asin(P.clamp(y / Math.tan(tilt) / Math.hypot(x, z), -0.95, 0.95));
}

// Show the reticular surface in plan, with the pillar heads separating
// inner and outer receptors. Its borders and supporting tiles are schematic.
export function mosaic(c, station, project, scale) {
  const top = Math.min(1, station + 0.022),
    bottom = Math.max(0, station - 0.022);
  const n = Math.ceil((top - bottom) * 4000);
  const sections = Array.from({ length: n + 1 }, (_, i) => {
    const p = bottom + ((top - bottom) * i) / n,
      f = P.base(p);
    return [
      -0.031,
      -0.014,
      -0.007,
      0.016 + 0.03 * p,
      0.032 + 0.03 * p,
      0.044 + 0.03 * p,
      0.06 + 0.03 * p,
    ].map((t) => project(f.point(t, 0.075 + 0.005 * p)));
  });
  for (let k = 0; k < 6; k++) {
    const stripe = new Path2D();
    sections.forEach((s, i) => (i ? stripe.lineTo(...s[k].slice(0, 2)) : stripe.moveTo(...s[k].slice(0, 2))));
    c.lineWidth = 0.8;
    c.strokeStyle = '#96cfc472';
    c.stroke(stripe);
    for (let j = n; j >= 0; j--) stripe.lineTo(sections[j][k + 1][0], sections[j][k + 1][1]);
    stripe.closePath();
    c.fillStyle = ['#315f60', '#58827c', '#31585d', '#355153', '#334f50', '#3a5251'][k];
    c.fill(stripe);
    c.beginPath();
    for (let j = 1; j < n; j++) {
      const a = sections[j][k],
        b = sections[j + (k % 2 ? 0 : 1)][k + 1];
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
    }
    c.strokeStyle = k === 1 ? '#c4e6c77d' : '#94c6ba4a';
    c.lineWidth = Math.min(1.1, scale * 0.0004);
    c.stroke();
  }
}

// Project the long axis, apical face and hair bundles independently.
// Bundles represent their shape and polarity, not a count of stereocilia.
export function hairCell(c, a, id, project, scale) {
  const inner = id < 3500,
    row = inner ? 0 : 1 + Math.floor((id - 3500) / 4000);
  const p = a.places[id],
    f = P.base(p);
  const tilt = inner ? -0.06 : 0.09 + 0.014 * row;
  const h = a.length[id],
    r = inner ? 0.0041 : 0.00355;
  const half = (h * 0.5) / Math.hypot(tilt, 1),
    q = a.points.subarray(id * 3, id * 3 + 3);
  const at = (u, y, z) =>
    project([q[0] + u * f.normal[0] + z * f.tangent[0], q[1] + y, q[2] + u * f.normal[2] + z * f.tangent[2]]);
  const high = at(tilt * half, half, 0),
    low = at(-tilt * half, -half, 0),
    R = scale * r;
  const dx = low[0] - high[0],
    dy = low[1] - high[1],
    height = Math.hypot(dx, dy);
  const cap = Math.sqrt(Math.max(0, 1 - (height / (h * scale)) ** 2));
  const mouth = inner ? 0.74 : 0.91;
  c.save();
  c.translate(high[0], high[1]);
  c.rotate(-Math.atan2(dx, dy));
  const g = c.createLinearGradient(-R, 0, R, 0);
  const colors = inner
    ? ['#854329', '#e19e55', '#ffdf94', '#ba7040', '#7f452c']
    : ['#682e2b', '#de7c64', '#f9b897', '#ad5749', '#733335'];
  [0, 0.15, 0.38, 0.83, 1].forEach((stop, i) => g.addColorStop(stop, colors[i]));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-mouth * R, 0);
  c.bezierCurveTo(
    -R * (inner ? 0.46 : 1),
    height * 0.29,
    -R * (inner ? 1.36 : 1),
    height * 0.75,
    -R * 0.82,
    height,
  );
  c.bezierCurveTo(-R * 0.58, height + R * cap, R * 0.58, height + R * cap, R * 0.82, height);
  c.bezierCurveTo(R * (inner ? 1.36 : 1), height * 0.75, R * (inner ? 0.46 : 1), height * 0.29, mouth * R, 0);
  c.closePath();
  c.fill();
  c.strokeStyle = '#10262795';
  c.lineWidth = 0.8;
  c.stroke();
  c.beginPath();
  c.ellipse(0, height * 0.77, R * 0.48, R * 0.54, 0, 0, Math.PI * 2);
  c.fillStyle = '#723f4280';
  c.fill();
  c.restore();
  // Work in the local radial/tangential plane so the apex of each V
  // always faces laterally, even after a 180 degree camera rotation.
  const end = (u, t, y = 0) => at(tilt * half + u * r, half + y - tilt * u * r, t * r);
  c.beginPath();
  for (let j = 0; j <= 20; j++) {
    const theta = (j * Math.PI) / 10;
    const v = end(mouth * Math.cos(theta), mouth * Math.sin(theta));
    if (!j) c.moveTo(v[0], v[1]);
    else c.lineTo(v[0], v[1]);
  }
  c.closePath();
  c.fillStyle = inner ? '#efb663' : '#d77c64';
  c.fill();
  c.strokeStyle = inner ? '#ffe0a0' : '#ffc3a6';
  c.lineWidth = 1;
  c.stroke();
  for (let j = 0; j < 3; j++) {
    c.beginPath();
    for (let b = -6; b <= 6; b++) {
      const z = b / 6,
        u = (inner ? 0.29 - 0.19 * z * z : 0.57 - 0.68 * Math.abs(z)) - 0.16 * j;
      const height = (0.00165 + 0.0039 * p) * (1 - 0.22 * j);
      const v = end(u, z * 0.69),
        w = end(u + 0.04, z * 0.69, height);
      c.moveTo(v[0], v[1]);
      c.lineTo(w[0], w[1]);
    }
    c.lineWidth = Math.max(0.62, Math.min(1.5, scale * 0.00032));
    c.lineCap = 'round';
    c.strokeStyle = ['#ffefb3', '#ffda86', '#835136'][j];
    c.stroke();
  }
}
