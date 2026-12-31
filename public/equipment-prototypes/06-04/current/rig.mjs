import {sourceGeometry} from './original-model.mjs';
import {ENVELOPE} from './slicing.mjs';
export const VIEWS=Object.freeze({
 whole:{eye:[1.40,1.01,1.58],target:[.21,.275,0],width:1.15,height:.8},
 cabinet:{eye:[.92,.78,1.18],target:[0,.277,0],width:.76,height:.72},
 front:{eye:[0,.285,1.65],target:[0,.277,0],width:.75,height:.69},
 rear:{eye:[-.51,.65,-1.45],target:[0,.277,0],width:.75,height:.69},
 detached:{eye:[.72,.47,.69],target:[.466,.12,.025],width:.39,height:.34},
 build:{eye:[.46,.42,.62],target:[0,.105,0],width:.36,height:.31},
 coupon:{eye:[.26,.25,.36],target:[0,.055,0],width:.22,height:.18}
});
export function viewFor(name){const v=VIEWS[name];if(!v)throw Error('Unknown fixed source camera.');return {...v,eye:[...v.eye],target:[...v.target],near:.001,far:15}}
const palette={part:0xb9c8b8,post:0xc49b5b,plane:0x83bdb5,frameDark:0xd0b583,frameLight:0x6e5d3e,outside:0xb65f49};
const map=(v,s,off)=>[(v[0]-off[0])*s,v[2]*s,-(v[1]-off[1])*s];
function createAnalytic(T,name,scale,nominal){
 const root=new T.Group();root.name=name;const tags=new Map();let generated=[];
 const tag=(mesh,n,label)=>{mesh.name=n;tags.set(mesh,Object.freeze({asset:nominal?'build':'coupon',source:false,authored:true,node:null,primitive:null,name:n,action:null,label}));root.add(mesh);generated.push(mesh)};
 function clear(){for(const o of generated){root.remove(o);o.geometry?.dispose();o.material?.dispose();tags.delete(o)}generated=[]}
 function addBox(box,color,off,label){const lo=box.min,hi=box.max,d=hi.map((x,i)=>(x-lo[i])*scale),center=hi.map((x,i)=>(x+lo[i])/2);
  const g=new T.BoxGeometry(d[0],d[2],d[1]),m=new T.Mesh(g,new T.MeshStandardMaterial({color,metalness:0,roughness:.74}));m.position.fromArray(map(center,scale,off));tag(m,box.id,label);return m
 }
 function rebuild(value,theme){
  clear();const {geometry:g,current,envelope,contacts}=value,off=nominal?[0,0]:[(g.part.min[0]+g.part.max[0])/2,(g.part.min[1]+g.part.max[1])/2];
  if(nominal){
   const d=ENVELOPE.max.map((v,i)=>(v-ENVELOPE.min[i])*scale),wireBox=new T.BoxGeometry(d[0],d[2],d[1]),edges=new T.EdgesGeometry(wireBox);wireBox.dispose();
   const line=new T.LineSegments(edges,new T.LineBasicMaterial({color:theme==='dark'?palette.frameDark:palette.frameLight}));line.name='Nominal maximum build envelope · not measured clearance';line.position.y=d[2]/2;root.add(line);generated.push(line)
  }
  const gpart=new T.BufferGeometry();gpart.setAttribute('position',new T.Float32BufferAttribute(g.verticesUm.flatMap(v=>map(v,scale,off)),3));gpart.setIndex(g.triangles.flatMap(t=>[t[0],t[1],t[2]]));
  // X,Z,-Y mapping is a proper rotation; source triangle winding unchanged.
  gpart.computeVertexNormals();const mesh=new T.Mesh(gpart,new T.MeshStandardMaterial({color:envelope.status==='outside'?palette.outside:palette.part,roughness:.72,transparent:true,opacity:.72,depthWrite:true}));tag(mesh,'Authored geometric coupon','Authored rectangular fixture, not fabricated or printable qualification');
  for(const p of g.posts){const c=contacts.find(x=>x.id===p.id);addBox(p,c.state==='overlap'?palette.outside:palette.post,off,'Authored support post · '+c.state+' · no load, adhesion or resin model')}
  const cxy=nominal?[[ENVELOPE.min[0],ENVELOPE.min[1]],[ENVELOPE.max[0],ENVELOPE.max[1]]]:[[g.part.min[0]-1000,g.part.min[1]-1000],[g.part.max[0]+1000,g.part.max[1]+1000]];
  const z=current.midpointUm2/2,a=cxy[0],b=cxy[1],points=[[a[0],a[1],z],[b[0],a[1],z],[b[0],b[1],z],[a[0],b[1],z]].map(v=>map(v,scale,off)),planeG=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));planeG.setIndex([0,1,2,0,2,3]);planeG.computeVertexNormals();
  const plane=new T.Mesh(planeG,new T.MeshBasicMaterial({color:palette.plane,side:T.DoubleSide,transparent:true,opacity:.28,depthWrite:false}));plane.renderOrder=2;tag(plane,'Logical slice midpoint','Selected synthetic half-open layer midpoint; not optical exposure');
  // Show the actual section outline separately from its translucent plane.
  for(const section of [current.part,...current.posts].filter(Boolean)){
   const [u,v]=[section.min,section.max],pp=[[u[0],u[1],z],[v[0],u[1],z],[v[0],v[1],z],[u[0],v[1],z],[u[0],u[1],z]].map(t=>map(t,scale,off));
   const l=new T.Line(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pp.flat(),3)),new T.LineBasicMaterial({color:section.id==='part'?0x386e63:0xb68138,depthTest:false}));l.renderOrder=3;root.add(l);generated.push(l)
  }
  root.updateMatrixWorld(true)
 }
 return {root,tags,rebuild,clear}
}
export function createRig(T,d,h,texture){
 const root=new T.Group(),direct=sourceGeometry(T,d),history=sourceGeometry(T,h,texture),build=createAnalytic(T,'Authored nominal maximum build volume',1e-6,true),coupon=createAnalytic(T,'Authored magnified coupon ten times',1e-5,false);
 root.add(direct.root,history.root,build.root,coupon.root);
 const ownBlock=direct.groups[44],originalX=ownBlock.position.x,blockMesh=ownBlock.children[0],sourceCounts={direct:direct.tags.size,history:history.tags.size};
 if(!blockMesh?.isMesh||sourceCounts.direct!==45||sourceCounts.history!==62)throw Error('Original source structure missing.');
 let selected='direct';
 const all={direct,history,build,coupon};
 function choose(asset){if(!Object.hasOwn(all,asset))throw Error('Unknown viewer source.');selected=asset;for(const [k,v]of Object.entries(all))v.root.visible=k===asset;root.updateMatrixWorld(true)}
 function refresh(state,theme){
  const c=state.clearance;ownBlock.position.x=originalX+c.centerMm[0]/1000;
  blockMesh.material.color.setHex(c.status==='outside'?0xd96846:c.status==='touching'?0xd3ad57:0x64aba9);
  build.rebuild(state.slice,theme);coupon.rebuild(state.slice,theme);root.updateMatrixWorld(true)
 }
 function nearest(ray){
  const a=all[selected];for(const hit of ray.intersectObject(a.root,true)){
   let o=hit.object,visible=true;for(let x=o;x;x=x.parent)if(!x.visible){visible=false;break}
   if(!visible)continue;
   // No through-hit on a genuine mesh, including an authored plane.
   if(o.isMesh){const t=a.tags.get(o);if(!t)return null;return {...t,uuid:o.uuid,point:hit.point.toArray(),distance:hit.distance,faceIndex:hit.faceIndex}}
  }return null
 }
 function dispose(){
  build.clear();coupon.clear();const g=new Set(),m=new Set();root.traverse(o=>{if(o.geometry)g.add(o.geometry);for(const a of Array.isArray(o.material)?o.material:[o.material])if(a)m.add(a)});
  for(const x of g)x.dispose();for(const x of m)x.dispose();texture?.dispose()
 }
 choose('direct');return Object.freeze({root,direct,history,build,coupon,choose,refresh,nearest,dispose,get asset(){return selected}})
}
