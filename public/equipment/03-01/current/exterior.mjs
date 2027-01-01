// Authored, static exterior refinement of the exact original BJD1800 donor.
// Photo-observed motifs, not a scanned instrument, OEM CAD or operational controls.
export const EXTERIOR_REV='wayne-family-static-exterior-v1';
export const EXTERIOR_VIEWS=Object.freeze({
 rack:{p:[-.443,.92,2.5],t:[-.443,.92,.25],span:1.45},
 module:{p:[-.443,1.324,2.5],t:[-.443,1.324,.25],span:.3375},
 cabinet:{p:[.315,.52,2.5],t:[.315,.52,.35],span:.85},
 chamber:{p:[.75,1.28,1.5],t:[.34,1.08,-.07],span:.60},
});
export const PHOTO_EVIDENCE=Object.freeze({
 wayne:'https://nfab.eng.wayne.edu/_resources/images/bjd.jpg',
 wayneRecord:'https://nfab.eng.wayne.edu/capabilities/e-beam.html',
 wayneManual:'https://nfab.eng.wayne.edu/_resources/pdfs/bjd-1800-sop.pdf#page=1',
 technion:'https://mnfu.technion.ac.il/e-beam-evaporator-airco-temescal-bjd-1800/',
 ucsd:'https://nanofab.ucsd.edu/fabrication-and-characterization/',
});
const GLYPHS={
 A:'01110/10001/10001/11111/10001/10001/10001',B:'11110/10001/10001/11110/10001/10001/11110',C:'01111/10000/10000/10000/10000/10000/01111',
 D:'11110/10001/10001/10001/10001/10001/11110',E:'11111/10000/10000/11110/10000/10000/11111',F:'11111/10000/10000/11110/10000/10000/10000',
 G:'01111/10000/10000/10111/10001/10001/01111',H:'10001/10001/10001/11111/10001/10001/10001',I:'111/010/010/010/010/010/111',
 J:'00111/00010/00010/00010/10010/10010/01100',K:'10001/10010/10100/11000/10100/10010/10001',L:'10000/10000/10000/10000/10000/10000/11111',
 M:'10001/11011/10101/10101/10001/10001/10001',N:'10001/11001/10101/10011/10001/10001/10001',O:'01110/10001/10001/10001/10001/10001/01110',
 P:'11110/10001/10001/11110/10000/10000/10000',Q:'01110/10001/10001/10001/10101/10010/01101',R:'11110/10001/10001/11110/10100/10010/10001',
 S:'01111/10000/10000/01110/00001/00001/11110',T:'11111/00100/00100/00100/00100/00100/00100',U:'10001/10001/10001/10001/10001/10001/01110',
 V:'10001/10001/10001/10001/10001/01010/00100',W:'10001/10001/10001/10101/10101/11011/10001',X:'10001/10001/01010/00100/01010/10001/10001',
 Y:'10001/10001/01010/00100/00100/00100/00100',Z:'11111/00001/00010/00100/01000/10000/11111',
 '0':'01110/10001/10011/10101/11001/10001/01110','1':'010/110/010/010/010/010/111','2':'01110/10001/00001/00010/00100/01000/11111',
 '3':'11110/00001/00001/01110/00001/00001/11110','4':'00010/00110/01010/10010/11111/00010/00010','5':'11111/10000/10000/11110/00001/00001/11110',
 '6':'01110/10000/10000/11110/10001/10001/01110','7':'11111/00001/00010/00100/01000/01000/01000','8':'01110/10001/10001/01110/10001/10001/01110',
 '9':'01110/10001/10001/01111/00001/00001/01110','-':'000/000/000/111/000/000/000','/':'00001/00001/00010/00100/01000/10000/10000',
 ' ':'000/000/000/000/000/000/000','·':'0/0/0/1/0/0/0'
};
function bitmapText(T,text){
 const rows=[...text.toUpperCase()].map(c=>(GLYPHS[c]??GLYPHS[' ']).split('/')),unit=3,w=rows.reduce((n,r)=>n+r[0].length+1,0)+1,h=9;
 const bytes=new Uint8Array(w*unit*h*unit*4);let x=1;
 for(const chars of rows){for(let i=0;i<7;i++)for(let j=0;j<chars[i].length;j++)if(chars[i][j]==='1')for(let py=0;py<unit;py++)for(let px=0;px<unit;px++){
   const index=4*((((h-2-i)*unit+py)*w*unit)+(x+j)*unit+px);bytes[index]=bytes[index+1]=bytes[index+2]=bytes[index+3]=255;
 }x+=chars[0].length+1}
 const tex=new T.DataTexture(bytes,w*unit,h*unit,T.RGBAFormat);tex.needsUpdate=true;tex.magFilter=T.NearestFilter;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;
 return {tex,aspect:w/h};
}
function brushedRoughness(T){
 const w=128,h=32,bytes=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   // Directional roughness only: a deterministic fine finish, no photographic texture.
   const k=4*(y*w+x),v=181+Math.round(20*Math.sin(x*2.1)+9*Math.sin(x*.37+y*.11));
   bytes[k]=bytes[k+1]=bytes[k+2]=v;bytes[k+3]=255;
 }
 const tex=new T.DataTexture(bytes,w,h,T.RGBAFormat);tex.needsUpdate=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,1);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;return tex;
}
function bevelBox(T,w,h,d,b=.002){
 b=Math.min(b,w*.13,h*.13,d*.24);const x=w/2-b,y=h/2-b,s=new T.Shape();
 s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();
 const depth=d-2*b,g=new T.ExtrudeGeometry(s,{depth,steps:1,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:1});
 g.translate(0,0,-depth/2);g.computeBoundingBox();return g;
}
export function actuallyVisible(o,root){
 for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===root)return true}return false;
}
export function firstVisibleHit(ray,root){
 return ray.intersectObject(root,true).find(h=>actuallyVisible(h.object,root))??null;
}
export function makeExterior(T,rig){
 const benchSource=rig.node('bench'),rackSource=rig.node('static_panels'),coverSource=rig.cover;
 if(benchSource.children.length!==7||rackSource.children.length!==5||coverSource.children.length!==3||
    benchSource.children.map(n=>n.material.name).join(',')!=='ink,gray,silver,enamel,slate,rubber,red'||
    rackSource.children.map(n=>n.material.name).join(',')!=='ink,bolt,steel,slate,rubber'||
    coverSource.children.map(n=>n.material.name).join(',')!=='steel,silver,rubber')throw Error('Refinement requires exact original visual primitives.');
 const hidden=[...benchSource.children.slice(3,6),...rackSource.children,...coverSource.children];
 const checks=hidden.map(n=>({node:n,parent:n.parent.name,material:n.material.name,visible:n.visible}));
 const fixed=new T.Group();fixed.name='Authored exterior · static family motifs';rig.root.add(fixed);
 const mobile=new T.Group();mobile.name='Authored exterior · same original source cover';coverSource.add(mobile);
 const all=[],features=[],targets={},rough=brushedRoughness(T);
 const mat=(name,color,metalness,roughness,extra={})=>new T.MeshStandardMaterial({name,color,metalness,roughness,...extra});
 const M={
  enamel:mat('Inferred warm ivory enamel',0xd9d4c2,.09,.50),powder:mat('Dark powder coat',0x282b2b,.11,.69),
  charcoal:mat('Dark anodized rack face',0x373c3d,.24,.47),black:mat('Recess shadow',0x111719,.06,.72),
  steel:mat('Brushed stainless exterior',0xc0c9c8,.43,.30,{roughnessMap:rough}),steelDark:mat('Satin metal rim',0x788987,.40,.39,{roughnessMap:rough}),
  chrome:mat('Machined edge',0xd2d7d2,.53,.24),darkGlass:mat('Unlit opaque smoked face',0x1e302f,.15,.20),
  darkWindow:mat('Dark blind viewport motif',0x203130,.16,.26),plastic:mat('Inactive knob housing',0x232727,.07,.60),
  warmBlank:mat('Unlit ivory instrument bezel',0x8b8976,.09,.47),seal:mat('Illustrative dark seam',0x161a19,.02,.78),
  accent:mat('Muted warm panel marker',0x9e6847,.05,.55),white:mat('Blank ivory button',0xc6c7b5,.05,.61),
 };
 function add(parent,name,g,material,pos,q){
  const m=new T.Mesh(g,material);m.name=name;m.position.fromArray(pos);if(q)m.quaternion.copy(q);m.userData.btsExterior=true;
  parent.add(m);all.push(m);return m;
 }
 function box(parent,name,pos,w,h,d,material,b=.002){return add(parent,name,bevelBox(T,w,h,d,b),material,pos)}
 const yz=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(0,0,1));
 function disc(parent,name,pos,r,d,material,segments=36,q=yz,r2=r){return add(parent,name,new T.CylinderGeometry(r2,r,d,segments,1,false),material,pos,q)}
 function torus(parent,name,pos,r,tube,material,q=null,segments=64){
  return add(parent,name,new T.TorusGeometry(r,tube,8,segments),material,pos,q);
 }
 function label(parent,name,text,pos,h,maxW,color=0xcac9b7){
  const {tex,aspect}=bitmapText(T,text);const w=Math.min(maxW,h*aspect);
  const mesh=add(parent,name,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({name:'Authored static legend',map:tex,color,transparent:true,depthWrite:false,alphaTest:.35,side:T.FrontSide}),pos);
  mesh.userData.legend=text;return mesh;
 }
 function feature(id,name,kind,placement){
  features.push(Object.freeze({id,name,kind,placement,operation:false,source:'Wayne photo; cross-facility motif only'}));
 }
 // Broad bench front: under the unchanged red source stripe, separate black
 // instrument bay from the ivory fascia/door. Hide the old generic faces and
 // handles in this mode, never stack a visible duplicate.
 box(fixed,'Left instrument bay inset', [.065,.552,.354],.430,.487,.022,M.black,.003);
 box(fixed,'Left instrument bay face', [.065,.563,.368],.406,.453,.010,M.charcoal,.002);
 box(fixed,'Left lower ivory identity fascia',[.065,.178,.354],.430,.230,.022,M.enamel,.003);
 box(fixed,'Left lower shallow seam', [.065,.299,.368],.418,.007,.003,M.seal,.0006);
 box(fixed,'Wide right ivory access panel',[.527,.432,.355],.462,.747,.020,M.enamel,.004);
 // Seam lips around the photographed broad door, rather than an invented opening.
 for(const x of [.302,.752])box(fixed,'Right door vertical shadow reveal',[x,.433,.367],.004,.725,.002,M.seal,.0004);
 for(const y of [.072,.792])box(fixed,'Right door horizontal shadow reveal',[.527,y,.367],.444,.004,.002,M.seal,.0004);
 label(fixed,'Authored family inscription','TEMESCAL',[.065,.206,.367],.032,.345,0x303330);
 label(fixed,'Authored model inscription','BJD 1800',[.065,.160,.367],.023,.26,0x46504b);
 label(fixed,'Inert front bay legend','STATIC INSTRUMENT BAY',[.065,.758,.374],.018,.365);
 // Irregular front bay: non-operational controller motifs; all indicators blank.
 box(fixed,'Upper left blank instrument enclosure',[-.018,.659,.378],.204,.110,.022,M.black,.003);
 box(fixed,'Upper left dark display bezel',[-.018,.668,.392],.167,.061,.010,M.steelDark,.002);
 box(fixed,'Unlit upper left display',[-.018,.669,.399],.143,.043,.004,M.darkGlass,.002);
 box(fixed,'Upper right inactive small module',[.173,.650,.379],.110,.128,.020,M.charcoal,.003);
 for(const y of [.675,.628])disc(fixed,'Inactive front dial housing',[.173,y,.394],.016,.021,M.plastic,24);
 box(fixed,'Lower asymmetrical front chassis', [.065,.477,.379],.354,.166,.022,M.powder,.003);
 for(const [x,y,w,h] of [[-.050,.506,.107,.052],[.066,.498,.094,.063],[.179,.515,.068,.036]]){
   box(fixed,'Inactive front chassis blank bezel',[x,y,.393],w,h,.007,M.steelDark,.0015);
   box(fixed,'Unlit front chassis face',[x,y,.398],w*.81,h*.68,.003,M.darkGlass,.0011);
 }
 for(const x of [-.073,-.036,.007,.049,.092,.136,.179])box(fixed,'Inactive front face button housing',[x,.437,.394],.019,.022,.010,M.plastic,.0014);
 feature('bench-bay','Split static instrument bay and ivory identity fascia','photo motif','dimensions and blank components authored');
 targets.bay={node:fixed,point:new T.Vector3(-.018,.669,.402),expectedAction:null};
 // The large photographed round port is opaque and cannot be operated.
 const pc=[.535,.594];
 disc(fixed,'Right door port mounting flange',[pc[0],pc[1],.373],.080,.021,M.steelDark,64);
 disc(fixed,'Right door port machined front rim',[pc[0],pc[1],.386],.070,.012,M.steel,64);
 disc(fixed,'Right door port opaque insert',[pc[0],pc[1],.394],.050,.005,M.darkWindow,64);
 torus(fixed,'Right door port inner metal rim',[pc[0],pc[1],.397],.052,.0032,M.chrome,null,64);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;disc(fixed,'Static port flange fastener',[pc[0]+.064*Math.cos(a),pc[1]+.064*Math.sin(a),.395],.0050,.007,M.chrome,12)}
 feature('round-port','Round dark viewport-style flange on right door','photo motif','Wayne/Technion style; opaque, not a pressure or optical access path');
 targets.port={node:fixed,point:new T.Vector3(pc[0],pc[1],.398),expectedAction:null};
 box(fixed,'Static right door latch mounting pad',[.716,.481,.378],.027,.137,.023,M.black,.002);
 box(fixed,'Static right door latch grip',[.716,.481,.395],.020,.084,.021,M.plastic,.003);
 targets.latch={node:fixed,point:new T.Vector3(.716,.481,.408),expectedAction:null};
 feature('latch','Offset dark latch exterior','photo motif','authored location; no door motion');
 // Restrained rear and side panel reveals: noncommittal, not service mapping.
 box(fixed,'Rear static access panel', [.315,.452,-.389],.82,.645,.009,M.powder,.002);
 for(const x of [-.075,.705])for(const y of [.153,.75])disc(fixed,'Rear static access fastener',[x,y,-.396],.006,.004,M.steelDark,12,yz);
 box(fixed,'Right side shallow panel lip',[.824,.444,-.025],.008,.614,.570,M.powder,.0015);
 // A rack whose modules are visibly different without invented functioning keys.
 // Installation-specific faceplate layouts are inference; exact OEM labels
 // / versions are not reconstructed. Facility record supports the IC4 and
 // sweep-control classes; all screen indications are blank.
 const modules=[
  {id:'upper-blank',name:'Upper rack blank',y:1.505,h:.125,color:'powder',text:'STATIONARY RACK'},
  {id:'ic4-class',name:'IC4 monitor class housing',y:1.324,h:.200,color:'charcoal',text:'IC4 / MONITOR CLASS',kind:'ic4'},
  {id:'sweep-class',name:'Sweep-control class housing',y:1.130,h:.155,color:'powder',text:'SWEEP CONTROL CLASS',kind:'sweep'},
  {id:'instrument',name:'Blank instrument bay',y:.951,h:.175,color:'charcoal',text:'INSTRUMENT BAY',kind:'meter'},
  {id:'power-class',name:'Power-unit class housing',y:.750,h:.202,color:'powder',text:'POWER UNIT CLASS',kind:'vent'},
  {id:'instrument-lower',name:'Lower blank controller housing',y:.554,h:.158,color:'charcoal',text:'INACTIVE MODULE',kind:'knobs'},
  {id:'lower-blank',name:'Lower dark blank bay',y:.355,h:.215,color:'black',text:'STATIC SERVICE BAY',kind:'lower'},
  {id:'base',name:'Rack base blank',y:.131,h:.180,color:'powder',text:'NO POWER',kind:'base'},
 ];
 for(const row of modules){
  const y=row.y,h=row.h,X=-.443;
  box(fixed,row.name+' face',[X,y,.233],.434,h,.018,M[row.color],.0025);
  for(const x of [-.643,-.243])for(const dy of [-h*.31,h*.31])disc(fixed,row.name+' rack ear screw',[x,y+dy,.245],.0048,.005,M.steelDark,12);
  label(fixed,row.name+' legend',row.text,[X,y+h/2-.027,.246],.015,.365);
  if(row.kind==='ic4'){
   box(fixed,'IC4-class display metal surround',[-.510,y-.008,.250],.222,.086,.013,M.steelDark,.002);
   box(fixed,'IC4-class unlit screen',[-.510,y-.008,.258],.198,.061,.004,M.darkGlass,.001);
   for(const [x,dy] of [[-.354,.024],[-.312,.024],[-.270,.024],[-.354,-.020],[-.312,-.020],[-.270,-.020]])box(fixed,'IC4-class inactive key housing',[x,y+dy,.254],.026,.025,.016,M.plastic,.002);
   label(fixed,'IC4 inactive legend','INACTIVE',[-.510,y-.061,.246],.010,.13,0xaaa893);
   targets.monitor={node:fixed,point:new T.Vector3(-.51,y-.008,.261),expectedAction:null};
  }else if(row.kind==='sweep'){
   for(const x of [-.567,-.443,-.319]){
    box(fixed,'Sweep-class inactive scale face',[x,y-.006,.251],.086,.056,.013,M.black,.0018);
    disc(fixed,'Sweep-class knob housing',[x,y-.025,.266],.022,.022,M.plastic,24);
    disc(fixed,'Sweep-class knob solid cap',[x,y-.025,.279],.015,.005,M.steelDark,24);
   }
  }else if(row.kind==='meter'){
   for(const x of [-.552,-.334]){
    box(fixed,'Unlit instrument bezel',[x,y-.013,.251],.166,.076,.015,M.warmBlank,.002);
    box(fixed,'Unlit instrument window',[x,y-.013,.261],.143,.054,.006,M.darkGlass,.0014);
   }
   for(const x of [-.587,-.515,-.371,-.299])box(fixed,'Instrument blank key housing',[x,y-.063,.252],.023,.018,.013,M.plastic,.0014);
  }else if(row.kind==='vent'){
   box(fixed,'Power-unit closed louver backing',[X,y-.018,.248],.346,.106,.015,M.black,.002);
   for(let i=0;i<11;i++)box(fixed,'Power-unit exterior rib',[X,y-.060+i*.0085,.259],.327,.0035,.012,M.charcoal,.0004);
  }else if(row.kind==='knobs'){
   box(fixed,'Lower blank display',[-.527,y-.015,.254],.157,.061,.013,M.darkGlass,.002);
   for(const x of [-.385,-.328,-.272])disc(fixed,'Lower inactive dial housing',[x,y-.020,.263],.017,.018,M.plastic,24);
  }else if(row.kind==='lower'){
   for(const x of [-.555,-.331])box(fixed,'Closed blank lower rack panel',[x,y-.019,.248],.169,.113,.013,M.powder,.002);
  }else if(row.kind==='base'){
   for(let i=0;i<6;i++)box(fixed,'Rack base shallow vent strip',[X,y-.036+i*.009,.247],.310,.003,.009,M.black,.0004);
  }
  feature(row.id,row.name,row.kind==='ic4'||row.kind==='sweep'||row.kind==='vent'?'facility class, visual inference':'photo motif, visual inference','authored size and blank face details; no functioning controls');
 }
 // Thin exposed rack rail hardware, original intake rack remains visible.
 for(const x of [-.676,-.208])for(const y of [.12,.60,1.08,1.52])disc(fixed,'Static rack rail fastener',[x,y,.240],.0041,.005,M.chrome,12);
 // The original cover parent remains the only actionable cover. Keep the
 // cosmetic closed shell in the original source cover AABB; source exact
 // comparator still contains each original primitive with original material.
 const center=new T.Vector3(0,0,0);
 const pts=[[0,.000],[.228,.000],[.244,.004],[.244,.014],[.241,.023],[.238,.050],[.232,.080],[.222,.104],[.212,.119],[.195,.137],[.173,.153],[.147,.165],[.111,.176],[.084,.180],[0,.180]].map(([x,y])=>new T.Vector2(x,y));
 add(mobile,'Smooth exterior spun cover, opaque underside',new T.LatheGeometry(pts,96),M.steel,[0,0,0]);
 disc(mobile,'Lower metal sealing rim motif',[0,.004,0],.248,.020,M.steelDark,96,new T.Quaternion());
 torus(mobile,'Cover lower circumferential seam',[0,.017,0],.241,.0025,M.seal,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2),96);
 disc(mobile,'Cover top collar',[0,.174,0],.093,.020,M.chrome,72,new T.Quaternion());
 // A dark, taller-looking housing within the source top-height bound.
 box(mobile,'Dark upper exterior housing',[0,.186,0],.153,.037,.140,M.powder,.004);
 box(mobile,'Upper dark face insert',[0,.196,.003],.139,.015,.122,M.black,.002);
 // Oblique forward viewing-boss motif. Opaque, not an internal view or real port.
 const n=new T.Vector3(.42,.28,.86).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n);
 const base=new T.Vector3(.126,.091,.122);
 function along(d){return base.clone().addScaledVector(n,d).toArray()}
 disc(mobile,'Oblique cover viewing-boss barrel',along(.012),.039,.029,M.steelDark,56,q);
 disc(mobile,'Oblique cover viewing-boss metal face',along(.027),.040,.010,M.steel,56,q);
 disc(mobile,'Oblique cover boss opaque insert',along(.034),.028,.005,M.darkWindow,56,q);
 const qPlane=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),n);
 torus(mobile,'Oblique cover boss concentric rim',along(.038),.030,.0024,M.chrome,qPlane,56);
 targets.boss={node:mobile,point:base.clone().addScaledVector(n,.040),expectedAction:'cover'};
 // Two small integrated exterior grips within source’s 540 mm overall width.
 for(const side of [-1,1]){
  for(const z of [-.049,.049])box(mobile,'Source-aligned static grip mount',[side*.243,.024,z],.028,.027,.025,M.steelDark,.002);
  box(mobile,'Source-aligned static side grip',[side*.257,.029,0],.024,.017,.110,M.steel,.002);
 }
 targets.housing={node:mobile,point:new T.Vector3(0,.204,0),expectedAction:'cover'};
 feature('cover-dome','Smooth spun cover exterior, rim and black upper housing','photo motif','authored opaque surface within original source cover envelope; same virtual lift');
 feature('cover-boss','Oblique circular boss with static opaque insert','photo motif','authored capped exterior only, attached to source display cover');
 feature('cover-grips','Exterior side grip silhouettes','photo motif','authored static shell detail, original cover action only');
 // New geometry is authored and never a second wafer, carrier, pocket or
 // control state. Keep both source and refined variants in the same rig.
 let mode='source';
 function setMode(next){
  if(!['source','refined'].includes(next))throw Error('Unknown exterior mode.');
  mode=next;const yes=mode==='refined';for(const c of checks)c.node.visible=yes?false:c.visible;
  fixed.visible=mobile.visible=yes;for(const m of all)m.visible=yes;rig.root.updateMatrixWorld(true);return mode;
 }
 function summary(){
  const b=new T.Box3(),full=new T.Box3(),cb=new T.Box3();rig.root.updateMatrixWorld(true);
  for(const m of all){b.union(new T.Box3().setFromObject(m));if(m.parent===mobile)cb.union(new T.Box3().setFromObject(m))}
  rig.root.traverse(o=>{if(o.isMesh&&actuallyVisible(o,rig.root))full.union(new T.Box3().setFromObject(o))});
  return {revision:EXTERIOR_REV,mode,meshCount:all.length,triangleCount:all.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0),
   replacedSourcePrimitives:checks.map(c=>({parent:c.parent,material:c.material,visible:c.node.visible})),
   authoredBounds:b.min.toArray().concat(b.max.toArray()),visibleBounds:full.min.toArray().concat(full.max.toArray()),coverAuthoredBounds:cb.min.toArray().concat(cb.max.toArray()),
   features:features.map(f=>({...f})),sourceLinks:{...PHOTO_EVIDENCE},operation:false};
 }
 setMode('source');
 return {revision:EXTERIOR_REV,fixed,mobile,all,checks,features,targets,setMode,summary,get mode(){return mode}};
}
