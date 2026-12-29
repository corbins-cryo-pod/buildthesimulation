import {plate,clip,lip} from './ng-solids.mjs';
import {bench} from './ng-bench.mjs';
export const ngID='BTSD-ACAD-0003';
export const ngDimensions=Object.freeze({count:16,pitch:40,window:10,thickness:4,base:2,Ti:.01,Pt:.15,Au:.05,
  pad:14,overlap:12,overlapHeight:.29,recess:.52,flare:.64,line:1.6,first:8.6,step:3.8,
  halfNeck:960,halfTail:2300,north:460,shoulder:-3200,south:-4880,endInset:12});
const article='https://buzsakilab.org/content/PDFs/Khodagholy2014.pdf';
const supp='https://buzsakilab.org/content/PDFs/Khodagholy2014Supp.pdf';
const provenance=[
  ['report','Reported',article,'Fig. 1a & Methods · 256 sites, 10 µm squares, 30 µm spacing, ~4 µm film. Ti / Pt / Au 10 / 150 / 50 nm.'],
  ['spacing','Image inference',supp,'Fig. S1a inset and Fig. 1a · inset estimates of 35–37 µm support a 30 µm gap. Model pitch 40 µm.'],
  ['mask','Reconstruction',supp,'Fig. S1a · shoulder and bundles constrained by the image. Individual lanes, cut edges, overlap, flare and recess are estimates.'],
  ['response','Approximation',supp,'Fig. S1d · PBS, tungsten reference. Magnitude digitized from main curve. Phase and series contributions unknown.'],
  ['bend','Transfer only',supp,'Fig. S1b · 100 µm cylinder diameter, 64 channels. The bend calculation for this film is illustrative.'],
  ['finish','Display',article,'Tints, transmission, SEM yields and interference are illustrative. No measured surface texture or calibrated optical constants.']
].map(([id,status,source,note])=>({id,status,source,note,uncertainty:null}));
const material=(id,name,rgb,roughness,metal,transmission,yieldSE)=>({id,name,
  optical:{rgb,roughness,metal,transmission,profile:'plain'},sem:{yield:yieldSE},
  mechanics:{youngPa:null},electrical:{conductivitySm:null},evidence:'report'});
function materials(){
  const film=material('C','Parylene C',[.56,.665,.69],.32,0,.66,126);
  film.optical.filmUm=ngDimensions.base;film.optical.index=1.64;
  return [film,material('Ti','Titanium',[.38,.4,.45],.56,.68,0,135),material('Pt','Platinum',[.72,.74,.77],.37,.8,0,164),
    material('Au','Gold',[1,.685,.23],.26,.76,0,190),material('P','PEDOT:PSS',[.093,.125,.155],.78,.035,0,69)];
}
const centered=(x,y,w)=>[x-w/2,y-w/2,x+w/2,y+w/2];
const round=v=>Math.round(v*1e6)/1e6;
const box=(x,y,u,v)=>[Math.min(x,u),Math.min(y,v),Math.max(x,u),Math.max(y,v)].map(round);
export function address(i){
  const {count,pitch}=ngDimensions,r=Math.floor(i/count),c=i%count;
  return {id:'r'+r+'-c'+c,r,c,x:(c-(count-1)/2)*pitch,y:(r-(count-1)/2)*pitch};
}
// One possible disjoint escape. No acquired channel number follows from this order.
export function route(i){
  const d=ngDimensions,{id,r,c,x,y}=address(i),s=Math.sign(x),h=d.line/2,end=d.south+d.endInset;
  const points=[[x,y]],offset=k=>k?round(d.first+(k-1)*d.step):0;
  if(r<8){
    const u=x+offset(r);if(r)points.push([u,y]);points.push([u,end]);
  }else{
    const k=Math.min(c,15-c),j=8*(r-8)+k,v=y+offset(k),u=s*(350+j*8.5);
    if(k)points.push([x,v]);
    const bend=-4370+16*j,w=s*(678+j*23.4);
    points.push([u,v],[u,bend],[w,bend],[w,end]);
  }
  const mask=[centered(x,y,d.pad)];
  let length=0;
  for(let j=1;j<points.length;j++){
    const [x0,y0]=points[j-1],[x1,y1]=points[j];
    mask.push(box(Math.min(x0,x1)-h,Math.min(y0,y1)-h,Math.max(x0,x1)+h,Math.max(y0,y1)+h));
    length+=Math.hypot(x1-x0,y1-y0);
  }
  return {id,points,mask,length:round(length)};
}
const field=(id,label,caption,center,span,tilt=0,more={})=>({id,label,caption,center,span,semTilt:tilt,optTilt:tilt,na:.78,axis:0,roll:0,focus:-.26,fit:'square',...more});
export function neurogrid(index=null){
  const detail=Number.isInteger(index),d=ngDimensions,parts=[],sites=[],terminals=[],routes=[],holes=[],overlaps=[],mouths=[];
  const home=address(detail?index:119),frame=centered(home.x,home.y,32);
  const outline=detail?[frame]:[[-d.halfNeck,d.shoulder,d.halfNeck,d.north],[-d.halfTail,d.south,d.halfTail,d.shoulder]];
  const origin=detail?[home.x,home.y,0]:[0,0,0];
  const put=(id,name,m,shape,instances=[{id,at:[0,0,0]}],exposed=[])=>parts.push({id,name,shape,instances,faces:{all:m},exposed,layers:[m]});
  const repeat=(tag,z)=>sites.map(s=>({id:tag+'-'+s.id,at:[s.center[0],s.center[1],z]}));
  const floor=-d.recess,base=d.base-d.thickness,metalTop=round(base+d.Ti+d.Pt+d.Au),shoulder=round(metalTop+d.overlapHeight);
  const masks=[];
  for(let i=0;i<d.count**2;i++){
    const {x,y,id,r,c}=address(i),path=route(i);
    const rows=detail?path.mask.map(a=>clip(a,frame)).filter(Boolean):path.mask;
    if(rows.length){
      masks.push(...rows);
      let lo=base;
      for(const m of ['Ti','Pt','Au']){
        const hi=round(lo+d[m]);
        put(m+'-'+id,m+' · '+id,m,plate(rows,[],lo,hi));lo=hi;
      }
    }
    if(detail&&i!==index)continue;
    const instance='face-'+id,terminal='T-'+id;
    sites.push({index:sites.length,id,part:'windows',instance,terminal,face:'top',center:[x,y,floor],
      areaUm2:d.window**2,wetAreaUm2:null,row:r,col:c,sourceIndex:i,normal:[0,0,1]});
    terminals.push({id:terminal,instance,role:'sense',channel:null,route:id,connectedBeyondCrop:null});
    routes.push(path);holes.push(centered(x,y,d.window));mouths.push(centered(x,y,d.window+2*d.flare));
    overlaps.push(centered(x,y,d.overlap));
  }
  put('support','Backing','C',plate(outline,[],-d.thickness,base));
  put('fill','Insulation around traces','C',plate(outline,masks,base,metalTop));
  put('seal','Overlap seal','C',plate(outline,overlaps,metalTop,shoulder));
  put('cover','Encapsulation','C',plate(outline,holes,shoulder,floor));
  put('surface','Window openings','C',plate(outline,mouths,floor,0));
  put('lip','Tapered aperture','C',lip(d.window/2,d.window/2+d.flare,d.recess),repeat('lip',floor));
  const prism=(w,h)=>({type:'prism',xy:[[-1,-1],[1,-1],[1,1],[-1,1]].map(p=>p.map(v=>v*w/2)),height:h});
  put('overlap','Buried PEDOT overlap','P',prism(d.overlap,d.overlapHeight),repeat('overlap',metalTop));
  put('windows','Recording window','P',prism(d.window,round(floor-shoulder)),repeat('face',shoulder),['top']);
  return {format:'bts.atlas/1',id:ngID,revision:'K15.3',title:'NeuroGrid · 256',units:'um',
    axes:['columns +X','rows +Y','recording face +Z'],origin:'Lattice center, z=0 outer film. Crop at negative Y. Coordinates in µm.',
    pose:{translation:[0,0,0],rotation:[0,0,0]},cropOrigin:origin,parameters:d,
    dimensions:{width:detail?32:2*d.halfTail,length:detail?32:d.north-d.south,thickness:d.thickness},
    scope:detail?'32 µm explanatory cut, side faces insulated in the intact patch':'2015 recording patch · estimated fan-out to crop · wiring order unknown',
    limits:[2,25000],initial:detail?0:55,materials:materials(),parts,sites,terminals,routes,provenance,
    openings:[],squareWindows:sites.map(s=>({id:s.id,floor:s.instance,side:d.window,through:false})),
    circuit:{kind:'recording',maxChannels:256,activeChannels:null,returns:[],references:[],routing:null,impedanceOhm:null,
      conditions:'Open-circuit recording. External reference. 256 possible nodes, simultaneous channels unknown.',bench},
    detailPart:'windows',lod:{detailBelowUm:145,coarseBelowPx:1},initialField:'four',neutralTransmission:true,scanline:true,
    fields:[field('full','Patch','16 × 16',[0,0],748),field('four','Four sites','40 µm pitch',[0,-160],78,0,{landmark:'neighbors'}),
      field('contact','Window','10 µm',[0,0],23,16,{follow:'site'}),
      field('rim','Overlap','Estimated',[0,0],8,36,{follow:'site',shift:5}),
      field('edge','Film edge','Crop',[-3.8,d.south+12],91,44,{axis:90,landmark:'end'}),
      field('fan','Fan-out','Inferred',[0,-2210],5710,0,{na:.26})]};
}
export function neurogridDetail(spec,chosen){return neurogrid(spec.sites[chosen].sourceIndex)}
