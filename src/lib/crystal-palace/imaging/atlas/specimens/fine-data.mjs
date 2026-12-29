// All lengths in µm. The frame is right handed, centred between the nerve exits.
export const D=Object.freeze({
 id:'BTSD-PNI-0005', revision:'Schiefer-2013.3', width:10000,height:1500,depth:7000,
 diameter:500,pitch:2000,offset:1000,axial:1600,wall:1500,left:-6800,right:7800,
 radius:750,corner:460,round:155,lip:18,recess:70,foil:35,back:40,diamond:865,
 snapX:6280,bore:680,shaft:520,head:735,flare:800,tip:2130,
 wire:33,jacket:52,coil:205,turn:540,tubeInside:300,tube:405,
 tail:4750,relief:740,opening:13,cut:620
});
export const source='https://pmc.ncbi.nlm.nih.gov/articles/PMC3809099/';
export const figure='https://cdn.ncbi.nlm.nih.gov/pmc/blobs/8514/3809099/c097610430dd/nihms515089f1.jpg';
export const half=D.height/2;
export const outside=half+D.wall;
export function locations(){
 return Array.from({length:8},(_,index)=>{
   const side=index<4?1:-1,j=index%4,key=(side===1?'U':'L')+(j+1);
   const x=D.pitch*(j-1.5)+side*D.offset/2,z=(j%2?-1:1)*D.axial;
   return {index,id:'site-'+index,key,side,center:[x,side*(half+D.recess),z],normal:[0,-side,0],
    part:'floors',instance:'PtIr-'+key,terminal:'T-'+key,lead:'wire-'+key,face:'top',
    areaUm2:Math.PI*(D.diameter/2)**2,wetAreaUm2:null,effectiveAreaUm2:null};
 });
}
// A kinematic V opening. The left web tapers to zero displacement at the cable.
// The hinge is an interpolation of shape, never a stress or contact solution.
export function movePoint([x,y,z],side,deg){
 const p=-D.width/2,a=deg*side*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 if(x<p){const t=Math.max(0,(x-D.left)/(p-D.left));return [x-t*s*y,y*(1+t*(c-1)),z]}
 return [p+(x-p)*c-y*s,(x-p)*s+y*c,z];
}
export function posed(site,deg){
 const a=deg*Math.PI/180;
 return {...site,center:movePoint(site.center,site.side,deg),normal:[Math.sin(a),-site.side*Math.cos(a),0]};
}
