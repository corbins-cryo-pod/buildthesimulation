// Survey coordinates are in metres, +X east and +Z south. The glazed wedge
// occupies the remaining 120 degrees, between its two radial return walls.
const rad = Math.PI / 180;
const bridgeAngle = 50 * rad;
const cos = Math.cos(bridgeAngle), sin = Math.sin(bridgeAngle);
export const galleryBay = 4; // Blender gallery bays count from +Z toward +X.
// Lower intermediate gallery; outer balcony remains at its authored elevation.
export const galleryY = 6.75;
export const polar = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)];
const local = (q, t, y) => [q*cos-t*sin, y, q*sin+t*cos];
const point = ([x,y,z]) => ({x,y,z});

export function planAtriumGallery(layout) {
  const inner = 4.2, width = 1.50, outer = inner + width;
  const spiralRadius = 1.24, hub = .145;
  const mast = Math.sqrt(inner**2 - spiralRadius**2);
  const spiral = (r, a, y) => local(mast+r*Math.cos(a),r*Math.sin(a),y);
  const portalHalf = layout.balconyInner * Math.tan(5*rad);
  const flightHalf = width/2;
  // Preserve a full-width passage behind the stairwell at the bowed landing.
  const mouth = mast + spiralRadius + width;
  const slabs = [], rails = [], posts = [], walks = [];
  // Retain the opposite 120-degree sector, with a small extension for the spiral exit.
  const start = 45*rad, end = 165*rad;
  // Extend just the stair-end landing to bear over its restored frame.
  const landingT = -1.74;
  const landingStart = bridgeAngle + Math.asin(landingT/inner);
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
  arc(bridgeAngle+seamAngle,end);
  rail('gallery',...ordinary(end));

  // A crescent cut into the deck gives a full standing-height opening above
  // the spiral. Its final wedge opens onto the flat tongue on the left.
  const cuts = [landingT,-spiralRadius,-flightHalf,-hub,0,flightHalf,spiralRadius,seam];
  function section(t,pocket) {
    const a = Math.asin(t/inner);
    let q = inner*Math.cos(a);
    if (Math.abs(t)<=spiralRadius) q = mast + (pocket ? Math.sqrt(Math.max(0,spiralRadius**2-t*t)) : 0);
    const blend = Math.min(1, Math.max(0,(Math.abs(t)-flightHalf)/(seam-flightHalf)));
    const s = blend*blend*(3-2*blend);
    return [local(q,t,galleryY),local(mouth*(1-s)+outer*Math.cos(a)*s,t*(1-s)+outer*Math.sin(a)*s,galleryY)];
  }
  for(let i=1;i<cuts.length;i++) {
    const from=cuts[i-1], to=cuts[i], mid=(from+to)/2;
    const pocket=mid>-hub && mid<spiralRadius;
    const openSpiral=mid>-spiralRadius && mid< -hub;
    const count=Math.ceil((to-from)/.12);
    for(let j=0;j<count;j++) strip(section(from+(to-from)*j/count,pocket),
      section(from+(to-from)*(j+1)/count,pocket),!openSpiral,Math.abs(mid)>flightHalf);
  }
  rail('gallery', section(-hub,false)[0],section(-hub,true)[0]);
  // Close the new terminal edge without blocking the upper flight entrance.
  rail('gallery',...section(landingT,false));

  const spiralCount=Math.ceil(galleryY/.18), turn=2*Math.PI/20, finalAngle=-Math.PI/2;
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
  function bridge(q0,q1,y,previous,kind,endHalf=flightHalf) {
    slab(kind,[local(q0,-flightHalf,y),local(q1,-endHalf,y),local(q1,endHalf,y),local(q0,flightHalf,y)],kind==='flight'?.055:.11);
    for(const side of [-1,1])rail('flight',local(q0,side*flightHalf,previous),local(q1,side*endHalf,y));
  }
  bridge(mouth,flightStart,galleryY,galleryY,'landing');
  for(let i=0;i<count;i++){
    const q=flightStart+(flightEnd-flightStart)*i/count, next=q+(flightEnd-flightStart)/count;
    const y=galleryY+(upper-galleryY)*(i+1)/count;
    bridge(q,next,y,galleryY+(upper-galleryY)*i/count,'flight');
    walks.push(point(local((q+next)/2,0,y)));
  }
  bridge(flightEnd,pier,upper,upper,'landing',portalHalf);
  walks.push(point(local(pier+.40,0,upper)));
  // Inner and outer bearings follow their respective deck edges around the
  // stair opening. Keep the end plinths clear of the cleanroom jambs and benches.
  function bearing(angle,side) {
    const delta=angle-bridgeAngle;
    const edge=Math.abs(delta)<seamAngle ? section(inner*Math.sin(delta),true)[side] : ordinary(angle)[side];
    const radius=Math.hypot(edge[0],edge[2]);
    const nearEnd=end-angle;
    const endRelief=Math.max(0,Math.min(1,(11*rad-nearEnd)/(6*rad)));
    const offset=side===0 ? .04-.30*endRelief : -.04;
    return [edge[0]*(1+offset/radius),0,edge[2]*(1+offset/radius)];
  }
  // Restore the two columns at the stair-end frame. Preserve the wider
  // spiral bay; the regular bays use nearly uniform angular spacing. The
  // final outer station is inset to clear the cleanroom jamb and furniture.
  const stations=[[28,28],[76,76],[108,108],[135,135],[164,160]];
  const frames=stations.map(angles=>angles.map((deg,side)=>bearing(deg*rad,side)));
  const spans=[];
  for(const side of [0,1]){
    const angles=[landingStart,...stations.map(station=>station[side]*rad),end];
    for(let i=1;i<angles.length;i++){
      const a=angles[i-1],b=angles[i];
      // Only the short end overhangs are unarched. Every complete bay,
      // including the stair landing, springs between actual column frames.
      spans.push({at:u=>bearing(a+(b-a)*u,side),arched:i>1 && i<angles.length-1,
        divisions:Math.max(4,Math.ceil((b-a)/(1.5*rad)))});
    }
  }
  for(const pair of frames)for(const p of pair) posts.push({p,r:.105,h:galleryY-.24});
  posts.push({p:local(mast,0,0),r:hub,h:galleryY+1.02});

  return {slabs,rails,frames,spans,posts,start,end,landingStart,inner,outer,width,portalHalf,spiral,spiralRadius,hub,
    startAngle,spiralCount,turn,walks,locations:[
      {id:'gallery-stairs',label:'Atrium · spiral stair',...point(spiral(.85,startAngle-.65,0)),
        yaw:Math.atan2(Math.sin(bridgeAngle+startAngle),-Math.cos(bridgeAngle+startAngle))},
      {id:'hologram-gallery',label:'Atrium · hologram gallery',...point(polar(inner+.7,112*rad,galleryY)),yaw:Math.PI/2-112*rad,pitch:-.77},
    ],
    atPortal(x,z,cushion) {return x*cos+z*sin>pier-.65 && Math.abs(z*cos-x*sin)<portalHalf-cushion;},
  };
}
