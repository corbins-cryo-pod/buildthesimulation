// Placement rules for NEW exterior infill only (+X east, +Z south, metres).
// Optical reserves are finite tapered volumes, not permanently barren wedges:
// cover below a view, branches above it and trees behind a feature can coexist.
// All envelopes are compiled once, outside the render loop.
const EYE_FALLS = [-6.5445, 11.02, -10.4734]; // 'waterfall', 1.62 m eye
const EYE_PALMS = [.65, 1.62, 16.75];         // South exterior landing
const EYE_EAST = [16.75, 1.62, .18];         // East exterior landing
const EYE_RAVINE = [8.1634, 11.02, 9.0664];  // 'canopy', 1.62 m eye

const openings = [];
// Convex hull between an eye box and a target box. A camera can sway or change
// height slightly without a pinhole view suddenly disappearing. Axis/slab
// inequalities below share one t, preventing unrelated X, Y and Z overlaps.
function view(eye, low, high, eyeWidth=.24, eyeHeight=.40) {
  const half = [eyeWidth,eyeHeight,eyeWidth];
  const limits = [];
  for(let i=0;i<3;i++){
    const a=eye[i]-half[i],b=eye[i]+half[i];
    limits.push({lo:a, hi:b, dlo:low[i]-a, dhi:high[i]-b,
      min:Math.min(a,low[i]), max:Math.max(b,high[i])});
  }
  openings.push(limits);
}

// Primary two lips, descending veils and lower plunge pool. Limits enclose
// actual falling-water triangles in BOTH shipped meshes. Cover the balcony
// lookout and the lower, uphill glazing as well (source shelves viewpoint).
for(const eye of [EYE_FALLS,[-7.1,5.08,-14.94]]){
  view(eye,[-14.4,.45,-23.5],[-10.30,11.22,-16.4]);
}
view(EYE_FALLS,[-18.2,11.15,-24.4],[-14.9,19.55,-21.3]); // umbrella bole/fork
view([-6.2,2.1,-15.60],[-18.0,10.95,-24.4],[-15.1,16.7,-21.6]);

// Seven different crowns, not a single protected horizontal panorama. These
// are the released two-tier crown centres and metres of visible blade radius.
const palms = [
  [15.95,2.82,14.65,1.1],[12.7,4.50,17.63,.95],
  [14.12,6.51,19.68,1.35],[8.95,8.21,20.37,1.60],
  [4.87,1.54,19.59,.55],[11.28,2.04,26.59,1.25],[8.61,4.18,25.58,1.05],
];
for(const [x,y,z,r] of palms)view(EYE_PALMS,[x-r,y-.8*r,z-r],[x+r,y+1.3*r,z+r]);

// Include the different dry fork/fern anchors in BOTH forest GLBs rather than
// protecting a nominal 'east' compass direction that can miss the host tree.
view(EYE_EAST,[18.7,3.85,-10.2],[23.5,6.65,-7.2]);
view(EYE_EAST,[19.48,1.15,-12.45],[20.44,2.14,-11.50]);
// A slim finite lookout into the middle of the southeast ravine. This is an
// optical depth cue above the valley floor, not a requirement to clear it.
view(EYE_RAVINE,[40,-8,45],[44,-5,49]);

// Existing trunks, protected against a second plant occupying the very same
// space. Unlike a 2D disc, the root-zone does not ban an unrelated high crown.
const trunks=[
  [-16.5,-23,11.0,19.1,1.32],
  [15.85,14.61,-.8,2.9,.49],[12.83,17.39,-.8,4.55,.41],
  [14.49,19.94,-2.0,6.6,.31],[8.83,20.5,-1.1,8.3,.44],
  [4.81,19.52,-.35,1.6,.18],[11.51,26.43,-3.36,2.12,.35],
  [8.78,25.91,-2.86,4.25,.50],
];

function clipsView(lines,lo,hi) {
  let enter=0,exit=1;
  for(let i=0;i<3;i++){
    const s=lines[i];
    if(hi[i]<s.min||lo[i]>s.max)return false;
    // blo(t)<=candidate.hi AND bhi(t)>=candidate.lo
    if(s.dlo>0)exit=Math.min(exit,(hi[i]-s.lo)/s.dlo);
    else if(s.dlo<0)enter=Math.max(enter,(hi[i]-s.lo)/s.dlo);
    if(s.dhi>0)enter=Math.max(enter,(lo[i]-s.hi)/s.dhi);
    else if(s.dhi<0)exit=Math.min(exit,(lo[i]-s.hi)/s.dhi);
    if(enter>exit)return false;
  }
  return true;
}

/**
 * Test a conservative upright cylindrical envelope in Palace world metres.
 * y is its actual BOTTOM, not the local or world-space center. For big trees
 * call once for the trunk and once for its elevated crown. This is
 * a build-time composition/clearance filter, not a walkability classifier.
 */
export function admitsExteriorVolume(x,y,z,radius,height) {
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)||
    !Number.isFinite(radius)||!Number.isFinite(height)||radius<0||height<0||!Number.isFinite(y+height))return false;
  if(Math.hypot(x,z)-radius<15.47)return false; // existing glass, not an infinite flat door wedge
  const top=y+height;
  // Original walkable pads end at 17.222m, half-width 1.177. Reserve a
  // little lead-out to frame the thresholds; allow the forest to close back
  // over the paths and beyond their ends. Rounded corner via circle distance.
  if(top>=-.30 && y<=3.15) {
    const lateral=Math.min(Math.abs(x),Math.abs(z)),longitudinal=Math.max(Math.abs(x),Math.abs(z));
    if(Math.hypot(Math.max(0,lateral-1.58),Math.max(0,longitudinal-19.15))<=radius)return false;
  }
  // Large stands beyond every authored feature need no optical calculation.
  // Include the candidate radius so a near edge can still enter the envelope.
  if(x+radius < -19 || x-radius > 44 || z+radius < -25 || z-radius > 49)return true;
  for(const [tx,tz,base,tip,r] of trunks){
    if(top>=base && y<=tip && Math.hypot(x-tx,z-tz)<=radius+r)return false;
  }
  const lo=[x-radius,y,z-radius],hi=[x+radius,top,z+radius];
  for(const lines of openings)if(clipsView(lines,lo,hi))return false;
  return true;
}
