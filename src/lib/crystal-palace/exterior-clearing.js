// The lower terrace looks southeast down a shallow, irregular oval of low planting.
// Coordinates are in palace metres. All canopy layers use this same forest edge.
export function inRavineClearing(x, z) {
  const downslope = (x + z) * Math.SQRT1_2;
  const across = (x - z) * Math.SQRT1_2 - 2.4 * Math.sin(downslope / 13);
  return ((downslope - 32) / 26) ** 2 + (across / 18) ** 2 < 1;
}
