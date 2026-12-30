import * as T from 'three';
import {centerUm,simulate,compile} from '../../../../public/equipment/06-01/voxel.mjs';
// Original cabinet remains documentary, this adjacent exposed assembly is an authored
// schematic separate from the opaque shell. Metric physical scale and enlarged data view differ.
const matte=(color,metalness=.12,roughness=.6)=>new T.MeshStandardMaterial({color,metalness,roughness});
export const CONTROL_NAMES=Object.freeze({GT2_Place:'mount',GT2_Begin:'begin',GT2_Next:'step',GT2_Stop:'hold',GT2_Release:'eject',GT2_Recover:'recover'});
const materials={tan:matte('#c4b89c'),metal:matte('#738086',.6,.34),black:matte('#25292a'),glass:matte('#7d939a',.18,.35),gold:matte('#b88b58',.3,.4),ivory:matte('#e5d9be'),edge:matte('#877b67'),screen:matte('#282622'),focus:new T.MeshStandardMaterial({color:'#edc288',emissive:'#a56d38',emissiveIntensity:.45}),solid:matte('#ddad74',.1,.52)};
const box=(n,s,p,m,parent)=>{const o=new T.Mesh(new T.BoxGeometry(...s),m);o.name=n;o.position.set(...p);parent.add(o);return o;};
const cyl=(n,r,h,p,m,parent,r2=r)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r2,h,32),m);o.name=n;o.position.set(...p);parent.add(o);return o;};
// Use the browser's actual glyph ink bounds rather than a text-length guess.
// Maintain the original physical card planes and charcoal/tan texture palette.
// Height-first fitting permits bounded horizontal condensation when needed;
// it does not imply that tiny native viewport glyphs are readable.
export function cardGlyphLayout(g,text,width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('Invalid card texture extent');
 const padX=Math.max(14,Math.ceil(width*.04)),padY=Math.max(12,Math.ceil(height*.12)),availableW=width-2*padX,availableH=height-2*padY,minScaleX=.55;
 if(availableW<=0||availableH<=0)throw Error('Card text has no padded extent');
 g.textAlign='left';g.textBaseline='alphabetic';
 const measure=size=>{
  const font='bold '+size+'px Arial, sans-serif';g.font=font;
  const m=g.measureText(text),left=m.actualBoundingBoxLeft,right=m.actualBoundingBoxRight,ascent=m.actualBoundingBoxAscent,descent=m.actualBoundingBoxDescent;
  const inkW=left+right,inkH=ascent+descent;
  if(![left,right,ascent,descent,inkW,inkH].every(Number.isFinite)||inkW<=0||inkH<=0)throw Error('Actual card glyph bounds unavailable');
  return {font,size,left,right,ascent,descent,inkW,inkH};
 };
 let lo=1,hi=Math.max(1,Math.ceil(height*2)),best=null;
 while(lo<=hi){const size=Math.floor((lo+hi)/2),m=measure(size);
  if(m.inkH<=availableH&&m.inkW*minScaleX<=availableW){best=m;lo=size+1;}else hi=size-1;
 }
 if(!best)throw Error('Card text cannot fit measured padded bounds');
 const q=measure(best.size),scaleX=Math.min(1,availableW/q.inkW),x=(q.left-q.right)/2,y=(q.ascent-q.descent)/2;
 const ink={left:width/2-scaleX*q.inkW/2,right:width/2+scaleX*q.inkW/2,top:height/2-q.inkH/2,bottom:height/2+q.inkH/2};
 if(scaleX<minScaleX||ink.left<padX-1e-9||ink.right>width-padX+1e-9||ink.top<padY-1e-9||ink.bottom>height-padY+1e-9)throw Error('Measured card glyph extent escaped padding');
 return {...q,scaleX,x,y,padX,padY,ink};
}
function card(n,text,w,h,p,parent){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
 const g=c.getContext('2d');g.fillStyle='#252421';g.fillRect(0,0,c.width,c.height);g.strokeStyle='#c8b999';g.lineWidth=4;g.strokeRect(5,5,c.width-10,c.height-10);
 const q=cardGlyphLayout(g,text,c.width,c.height);g.fillStyle='#eadfc8';g.font=q.font;g.save();g.translate(c.width/2,c.height/2);g.scale(q.scaleX,1);g.fillText(text,q.x,q.y);g.restore();
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,toneMapped:false}));o.name=n;o.position.set(...p);parent.add(o);return o;
}
// These three computed annotations are displayed data, not physical blockers
// or interaction surfaces. Default Three line/point thresholds are in metres;
// letting them intersect physical controls would falsely refuse visible picks.
// All actual mesh, cabinet, legend and occupied-cell raycasts remain unchanged.
function nonphysicalDataOverlay(o){
 o.userData.nonphysicalDataOverlay=true;o.raycast=()=>{};return o;
}
export function buildRig(){
 const root=new T.Group();root.name='GT2 documented exterior plus explicitly inferred conceptual bench';
 const fixture=new T.Group();fixture.name='Concept_Optical_Bench';fixture.position.set(.97,0,0);root.add(fixture);
 box('Teaching frame base',[.57,.045,.61],[0,.83,0],materials.metal,fixture);
 for(const x of [-.235,.235])for(const z of [-.24,.24]){
  box('Separate teaching support',[.04,.8,.04],[x,.4,z],materials.black,fixture);
  cyl('Floor leveling foot',.033,.028,[x,.014,z],materials.metal,fixture);
 }
 for(const x of [-.208,.208])box('Conceptual vertical gantry',[.05,.39,.08],[x,1.047,-.17],materials.metal,fixture);
 box('Conceptual objective support',[.45,.056,.105],[0,1.267,-.16],materials.black,fixture);
 box('Conceptual optical head',[.17,.115,.16],[0,1.19,-.085],materials.tan,fixture);
 for(const [r,h,y]of [[.041,.047,1.105],[.035,.028,1.066],[.025,.026,1.04],[.014,.018,1.018]])cyl('Concept objective barrel',r,h,[0,y,-.085],materials.metal,fixture);
 cyl('Focal datum — geometric only',.004,.002,[0,.973,-.085],materials.focus,fixture);
 for(const x of [-.107,.107])box('Concept stage guide',[.032,.033,.39],[x,.88,.018],materials.metal,fixture);
 const stage=new T.Group();stage.name='Concept_Moving_Stage';fixture.add(stage);
 box('Concept stage carriage',[.23,.046,.2],[0,.906,0],materials.black,stage);
 box('Concept stage top',[.18,.022,.16],[0,.94,0],materials.metal,stage);
 for(const x of [-.078,.078])box('Concept support rails',[.015,.012,.14],[x,.957,0],materials.edge,stage);
 const carrier=new T.Group();carrier.name='Virtual_Inert_Carrier';fixture.add(carrier);
 box('Inert carrier plate',[.072,.006,.072],[0,0,0],materials.glass,carrier);
 box('Inert schematic volume datum',[.027,.004,.027],[0,.005,0],materials.gold,carrier);
 const carrierTag=card('Carrier ID label','GT2 / INERT',.074,.016,[0,.007,.038],carrier);carrierTag.rotation.x=-Math.PI/3;
 // Above the schematic, separate clear printed notice avoids misleading cabinet internals.
 card('Conceptual section label','CONCEPTUAL OPTICS',.41,.041,[0,1.322,-.105],fixture);
 card('Conceptual section label2','SOURCE CABINET CLOSED',.41,.028,[0,1.274,.007],fixture);
 const panel=new T.Group();panel.name='Teaching_Command_Panel';panel.position.set(0,.79,.324);panel.rotation.x=-.23;fixture.add(panel);
 box('Teaching panel shell',[.53,.175,.045],[0,0,0],materials.black,panel);
 card('Teaching control heading','GEOMETRIC TEACHING CONTROLS',.48,.035,[0,.06,.024],panel);
 const buttons=[['GT2_Place','PLACE'],['GT2_Begin','BEGIN'],['GT2_Next','LAYER'],['GT2_Stop','HOLD'],['GT2_Release','EJECT'],['GT2_Recover','RECOVER']];
 for(let i=0;i<buttons.length;i++){const[n,l]=buttons[i],x=-.218+i*.087;
  const b=box(n,[.073,.057,.019],[x,-.013,.032],materials.tan,panel);
  card(n+'_legend',l,.067,.025,[x,-.013,.0425],panel).userData.actionSurface=b;
 }
 // Enlarged explicit data view — not a fitted device or physical internal image.
 const inset=new T.Group();inset.name='Enlarged_Geometric_Data';inset.position.set(1.70,.83,.02);root.add(inset);
 box('Data pedestal',[.39,.052,.42],[0,0,0],materials.black,inset);
 card('Data view legend','ENLARGED DATA • 1 µm = 10 mm',.38,.034,[0,.025,.213],inset);
 const base=nonphysicalDataOverlay(new T.GridHelper(.16,32,'#c9b998','#6f6653'));base.name='Computed lattice reference grid';base.position.y=.032;inset.add(base);
 const sample=new T.Group();sample.name='Source data geometry';sample.position.y=.033;inset.add(sample);
 const particle=new T.InstancedMesh(new T.BoxGeometry(.0049,.0049,.0049),materials.solid,16384);
 particle.name='Computed occupied lattice cells';particle.count=0;particle.instanceMatrix.setUsage(T.DynamicDrawUsage);sample.add(particle);
 const lines=nonphysicalDataOverlay(new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#d9c098'})));lines.name='Computed scan center lines';sample.add(lines);
 const outline=new T.Group();outline.name='Input exact lattice box edges';sample.add(outline);
 const dummy=new T.Object3D();let targetStage=.2,targetCarrier=.2,carrierY=.966,last='';
 const mapped=u=>[u[0]*.01,u[2]*.01,-u[1]*.01];
 function setState(s){
  const active=s.phase!=='empty';targetStage=active?-.085:.20;targetCarrier=targetStage;carrierY=.966;
  const layer=s.result&&s.phase==='empty'?Infinity:s.layer;const key=JSON.stringify([s.design,s.kernel,layer]);
  if(key===last)return;last=key;
  const r=simulate(s.design,s.kernel,layer);const c=compile(s.design,s.kernel);
  for(const o of [...outline.children]){outline.remove(o);o.geometry.dispose();o.material.dispose();}
  // Target outline uses exact transformed cell positions, not untransformed authored boxes.
  const points=[];
  for(const p of r.targetPoints){const v=mapped(centerUm(...p));points.push(...v);}
  const target=nonphysicalDataOverlay(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3)),new T.PointsMaterial({color:'#8e9da1',size:.0022,depthWrite:false})));target.name='Exact input sample centers';outline.add(target);
  for(let i=0;i<r.solids.length;i++){dummy.position.set(...mapped(centerUm(...r.solids[i])));dummy.updateMatrix();particle.setMatrixAt(i,dummy.matrix);}
  particle.count=r.solids.length;particle.instanceMatrix.needsUpdate=true;particle.computeBoundingSphere();
  const path=[];for(const line of c.lines){for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i];if(Math.abs(a[0]-b[0])!==1)continue;path.push(...mapped(centerUm(...a)),...mapped(centerUm(...b)));}}
  lines.geometry.dispose();lines.geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(path,3));return r;
 }
 function animate(dt){
  const rate=Math.min(1,Math.max(0,dt)*7),step=(a,b)=>Math.abs(a-b)<.00002?b:a+(b-a)*rate;
  stage.position.z=step(stage.position.z,targetStage);carrier.position.z=step(carrier.position.z,targetCarrier);carrier.position.y=step(carrier.position.y,carrierY);
  return stage.position.z!==targetStage||carrier.position.z!==targetCarrier||carrier.position.y!==carrierY;
 }
 stage.position.z=.2;carrier.position.set(0,.966,.2);
 const isSettled=()=>stage.position.z===targetStage&&carrier.position.z===targetCarrier&&carrier.position.y===carrierY;
 return {root,fixture,stage,carrier,inset,particle,lines,setState,animate,isSettled};
}
export function firstAction(root,ray){
 const hit=ray.intersectObject(root,true).find(h=>h.object.visible&&h.object.material?.visible!==false&&(!Array.isArray(h.object.material)||h.object.material.some(m=>m.visible!==false)));
 if(!hit)return null;
 const obj=hit.object.userData.actionSurface??hit.object;
 return Object.hasOwn(CONTROL_NAMES,obj.name)?CONTROL_NAMES[obj.name]:null;
}
