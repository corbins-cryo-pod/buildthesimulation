// Survey coordinates are in metres, +X east and +Z south. The glazed wedge
// occupies the remaining 120 degrees, between its two radial return walls.
const rad = Math.PI / 180;
const bridgeAngle = 50 * rad;
const cos = Math.cos(bridgeAngle), sin = Math.sin(bridgeAngle);
export const galleryBay = 4; // Blender gallery bays count from +Z toward +X.
export const galleryY = 7.71;
export const polar = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)];
const local = (q, t, y) => [q*cos-t*sin, y, q*sin+t*cos];
const point = ([x,y,z]) => ({x,y,z});

export function planAtriumGallery(layout) {
  const inner = 4.2, width = 2 * layout.groundRadius * Math.tan(5*rad), outer = inner + width;
  const spiralRadius = 1.24, hub = .145;
  const mast = Math.sqrt(inner**2 - spiralRadius**2);
  const spiral = (r, a, y) => local(mast+r*Math.cos(a),r*Math.sin(a),y);
  const portalHalf = layout.balconyInner * Math.tan(5*rad);
  const mouth = outer + .48;
  const slabs = [], rails = [], posts = [], walks = [];
  const bayAngles = [-75,-38,0,32,68,100,132,165].map(a=>a*rad);
  const columns = bayAngles.map(a=>polar(inner-.04,a,0));
  const slab = (kind, corners, depth) => slabs.push({kind,corners,depth,y:corners[0][1]});
  const rail = (kind,a,b) => rails.push({kind,a,b});
  const strip = (a,b,innerRail=true,outerRail=true) => {
    slab('deck',[a[0],a[1],b[1],b[0]],.11);
    if (innerRail) rail('gallery',a[0],b[0]);
    if (outerRail) rail('gallery',a[1],b[1]);
  };
  const seam = 1.8;
  const seamAngle = Math.asin(seam/inner);
  const ordinary = a => [polar(inner,a,galleryY),polar(outer,a,galleryY)];
  function arc(start,end) {
    const count = Math.ceil((end-start)/(4*rad));
    for(let i=0;i<count;i++) strip(ordinary(start+(end-start)*i/count),ordinary(start+(end-start)*(i+1)/count));
  }
  arc(bayAngles[0],bridgeAngle-seamAngle);
  arc(bridgeAngle+seamAngle,bayAngles.at(-1));
  for (const a of [bayAngles[0],bayAngles.at(-1)]) rail('gallery',...ordinary(a));

  // A crescent cut into the deck gives a full standing-height opening above
  // the spiral. Its final wedge opens onto the flat tongue on the left.
  const cuts = [-seam,-spiralRadius,-portalHalf,-hub,0,portalHalf,spiralRadius,seam];
  function section(t,pocket) {
    const a = Math.asin(t/inner);
    let q = inner*Math.cos(a);
    if (Math.abs(t)<=spiralRadius) q = mast + (pocket ? Math.sqrt(Math.max(0,spiralRadius**2-t*t)) : 0);
    const blend = Math.min(1, Math.max(0,(Math.abs(t)-portalHalf)/(seam-portalHalf)));
    const s = blend*blend*(3-2*blend);
    return [local(q,t,galleryY),local(mouth*(1-s)+outer*Math.cos(a)*s,t*(1-s)+outer*Math.sin(a)*s,galleryY)];
  }
  for(let i=1;i<cuts.length;i++) {
    const from=cuts[i-1], to=cuts[i], mid=(from+to)/2;
    const pocket=mid>-hub && mid<spiralRadius;
    const openSpiral=mid>-spiralRadius && mid< -hub;
    const count=Math.ceil((to-from)/.12);
    for(let j=0;j<count;j++) strip(section(from+(to-from)*j/count,pocket),
      section(from+(to-from)*(j+1)/count,pocket),!openSpiral,Math.abs(mid)>portalHalf);
  }
  rail('gallery', section(-hub,false)[0],section(-hub,true)[0]);

  const spiralCount=44, turn=2*Math.PI/20, finalAngle=-Math.PI/2;
  const startAngle=finalAngle-spiralCount*turn;
  for(let i=0;i<spiralCount;i++) {
    const a=startAngle+i*turn, b=a+turn, y=galleryY*(i+1)/spiralCount, previous=galleryY*i/spiralCount;
    slab('spiral',[spiral(hub,a,y),spiral(spiralRadius,a,y),spiral(spiralRadius,b,y),spiral(hub,b,y)],.045);
    rail('spiral',spiral(spiralRadius,a,previous),spiral(spiralRadius,b,y));
    walks.push(point(spiral(.85,(a+b)/2,y)));
  }
  walks.unshift(point(spiral(.85,startAngle-.18,0)));
  walks.push(point(local(mast+.18,-.85,galleryY)),point(local(mast+1.56,-.85,galleryY)),
    point(local(mouth-.24,0,galleryY)));

  const upper = layout.balconyY, pier = layout.balconyInner;
  const flightStart = mouth+.32, flightEnd=pier-.50, count=Math.ceil((upper-galleryY)/.18);
  function bridge(q0,q1,y,previous,kind) {
    slab(kind,[local(q0,-portalHalf,y),local(q1,-portalHalf,y),local(q1,portalHalf,y),local(q0,portalHalf,y)],kind==='flight'?.055:.11);
    for(const t of [-portalHalf,portalHalf])rail('flight',local(q0,t,previous),local(q1,t,y));
  }
  bridge(mouth,flightStart,galleryY,galleryY,'landing');
  for(let i=0;i<count;i++){
    const q=flightStart+(flightEnd-flightStart)*i/count, next=q+(flightEnd-flightStart)/count;
    const y=galleryY+(upper-galleryY)*(i+1)/count;
    bridge(q,next,y,galleryY+(upper-galleryY)*i/count,'flight');
    walks.push(point(local((q+next)/2,0,y)));
  }
  bridge(flightEnd,pier,upper,upper,'landing');
  walks.push(point(local(pier+.40,0,upper)));
  for(const p of columns) posts.push({p,r:.105,h:galleryY-.24});
  posts.push({p:local(mast,0,0),r:hub,h:galleryY+1.02});

  return {slabs,rails,columns,posts,bayAngles,inner,outer,width,portalHalf,spiral,spiralRadius,hub,
    startAngle,spiralCount,turn,walks,locations:[
      {id:'gallery-stairs',label:'Atrium · spiral stair',...point(spiral(.85,startAngle-.65,0)),
        yaw:Math.atan2(Math.sin(bridgeAngle+startAngle),-Math.cos(bridgeAngle+startAngle))},
      {id:'hologram-gallery',label:'Atrium · hologram gallery',...point(polar(inner+.7,-12*rad,galleryY)),yaw:Math.PI/2+12*rad,pitch:-.77},
    ],
    atPortal(x,z,cushion) {return x*cos+z*sin>pier-.65 && Math.abs(z*cos-x*sin)<portalHalf-cushion;},
  };
}
