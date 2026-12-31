// Authored unitless planar line-segment comparison. No electrospinning, materials, hardware, calibration or biological model.
const need=(q,m)=>{if(!q)throw Error(m)};
export const ROWS=Object.freeze([16,32,64]),ORIENTATIONS=Object.freeze(['balanced','parallel','crossed','diagonal']);
export const SHEET='BTS-NSLAB-INDEPENDENT-LINE-TILE-001';
const D=Object.freeze([[1,0],[1,1],[0,1],[-1,1]].map(Object.freeze)),CO=Object.freeze([1,0,-1,0]),SI=Object.freeze([0,1,0,-1]);
export function sheet(count,orientation){
 need(ROWS.includes(count)&&ORIENTATIONS.includes(orientation),'Unknown synthetic sheet input');
 const segments=[],hist=[0,0,0,0];
 // Integer grid 160 × 160: eight rows, eight columns. Interleave anchors across all quadrants.
 for(let i=0;i<count;i++){
  const n=(i*17)%64,c=n%8,r=Math.floor(n/8),x=10+c*20,y=10+r*20,a=orientation==='parallel'?0:orientation==='crossed'?(i%2)*2:orientation==='diagonal'?1:i%4,[dx,dy]=D[a];
  segments.push({id:i+1,a:[x-4*dx,y-4*dy],b:[x+4*dx,y+4*dy],axis:a*45});hist[a]++;
 }
 const C=hist.reduce((s,n,i)=>s+n*CO[i],0),S=hist.reduce((s,n,i)=>s+n*SI[i],0);
 return {schema:'bts.independent-line-tile.v1',fixture:SHEET,scope:'Authored planar segment counts; unrelated to the cabinet or actual fibers',physicalClaim:false,units:'dimensionless integer plotting coordinates',side:160,count,orientation,histogram:[0,45,90,135].map((degrees,i)=>({degrees,count:hist[i]})),relativeCount:{numerator:count,denominator:16},axialOrder:{cos2Numerator:C,sin2Numerator:S,denominator:count,magnitude:Math.hypot(C,S)/count},segments};
}
