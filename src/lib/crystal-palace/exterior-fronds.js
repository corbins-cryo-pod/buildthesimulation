// A petiole or rachis is rendered as straight tapered segments. Insert every
// leaflet on that actual stem, not on the smooth curve between the segments.
// The gap between those two can exceed the stem diameter on a mature palm.
export function sampledShoot(curve, knots) {
  const points = knots.map(curve);
  function at(t) {
    let i = 1;
    while (i < knots.length - 1 && t > knots[i]) i++;
    const u = (t - knots[i-1]) / (knots[i] - knots[i-1]);
    return points[i-1].clone().lerp(points[i], u);
  }
  return {points, at};
}

// Oblique attachment, broad shoulder, then a curled taper. With a narrow
// leaflet the extra contour vertex matters more than a crease down the centre.
// Three to four triangles cover a complete blade, including its pointed tip.
export function addPinna(batch, vertex, fourFaces) {
  const root = vertex(0, 0);
  const a = vertex(.21, -.83);
  const b = vertex(fourFaces ? .24 : .38, 1);
  const c = vertex(.66, -.74);
  const tip = vertex(1, 0);
  batch.tri(root, a, b);
  batch.tri(b, a, c);
  if (fourFaces) {
    const d = vertex(.71, .61);
    batch.tri(b, c, d);
    batch.tri(d, c, tip);
  } else {
    batch.tri(b, c, tip);
  }
}
