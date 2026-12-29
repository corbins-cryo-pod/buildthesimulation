// Orthographic depth buffer for the tapered lead. The image is cached with
// the static organ and regenerated only for changes in view or condition.
export function drawCarrier(c, mesh, project, scale) {
  const { width: w, height: h } = c.canvas;
  const d = c.getTransform().a;
  const pixels = c.getImageData(0, 0, w, h),
    p = pixels.data;
  const depth = new Float32Array(w * h).fill(-Infinity);
  function triangle(a, b, c, gold) {
    const u0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))),
      u1 = Math.min(w - 1, Math.floor(Math.max(a[0], b[0], c[0])));
    const v0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))),
      v1 = Math.min(h - 1, Math.floor(Math.max(a[1], b[1], c[1])));
    if (u0 > u1 || v0 > v1) return;
    const x1 = b[0] - a[0],
      x2 = c[0] - a[0],
      y1 = b[1] - a[1],
      y2 = c[1] - a[1],
      det = x1 * y2 - y1 * x2;
    if (Math.abs(det) < 1e-8) return;
    for (let y = v0; y <= v1; y++)
      for (let x = u0; x <= u1; x++) {
        const s = ((x - a[0]) * y2 - (y - a[1]) * x2) / det;
        const t = ((y - a[1]) * x1 - (x - a[0]) * y1) / det;
        if (s < -1e-7 || t < -1e-7 || s + t > 1.0000001) continue;
        const m = 1 - s - t,
          z = m * a[2] + s * b[2] + t * c[2],
          idx = y * w + x;
        if (z < depth[idx]) continue;
        depth[idx] = z;
        const j = 4 * idx,
          value = m * a[3] + s * b[3] + t * c[3],
          shine = m * a[4] + s * b[4] + t * c[4];
        p[j] = (gold ? 258 : 79) * value + shine;
        p[j + 1] = (gold ? 181 : 166) * value + shine;
        p[j + 2] = (gold ? 82 : 179) * value + shine;
      }
  }
  function tube(rings, gold) {
    let last;
    for (let i = 0; i < rings.length; i++) {
      const { vertices, r, center } = rings[i],
        v = project(center);
      const arc = vertices.map((pt) => {
        const q = project(pt);
        const nx = (q[0] - v[0]) / (scale * r),
          ny = (q[1] - v[1]) / (scale * r),
          nz = (q[2] - v[2]) / r;
        const light = Math.max(0, -0.36 * nx - 0.62 * ny + 0.694 * nz);
        const spec = Math.max(0, -0.18 * nx - 0.33 * ny + 0.925 * nz) ** 24;
        const raised = gold && (i === 1 || i === 11);
        return [
          q[0] * d - 0.5,
          q[1] * d - 0.5,
          q[2],
          0.29 + 0.54 * light + 0.18 * Math.abs(nz),
          spec * (gold ? 148 : 79) + (raised ? 70 : 0),
        ];
      });
      if (last)
        for (let j = 0; j < arc.length - (rings[i].open ? 1 : 0); j++) {
          const k = (j + 1) % arc.length;
          triangle(last[j], arc[j], last[k], gold);
          triangle(last[k], arc[j], arc[k], gold);
        }
      if (!gold && (!i || i === rings.length - 1)) {
        const mid = [v[0] * d - 0.5, v[1] * d - 0.5, v[2], 0.57, 25];
        for (let j = 0; j < arc.length; j++) triangle(mid, arc[j], arc[(j + 1) % arc.length], gold);
      }
      last = arc;
    }
  }
  tube(mesh.body, false);
  for (const band of mesh.bands) tube(band, true);
  c.putImageData(pixels, 0, 0);
}
