import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as S from '../../../src/lib/equipment/08-05/registration-ledger.mjs';
import {chartGeometry} from '../../../src/lib/equipment/08-05/registration-charts.mjs';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:32,height:32,close(){}});
globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const need=(p,m)=>{if(!p)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const original=readFileSync('public/equipment/08-05/fl300.glb'),gz=readFileSync('public/simulations/crystal-palace/working-models/08-05.glb.gz'),historical=gunzipSync(gz);
need(original.length===490040&&sha(original)==='9977e0a4d69bca4f1f69af406b7cef5cadd97e28d398c5206ef8ecd57b898402'&&gz.length===153355&&sha(gz)==='b96bbb59a0a6c972b48b29ea50a881b239360e02e402630d836715b39a3e731f'&&historical.length===1412872&&sha(historical)==='20de89cd739d4ee8b5feef49b255c63255c8f4c21b5210d4a8c60562f7ab9086','exact immutable original source donors');
function glb(b){const n=b.readUInt32LE(12);return {json:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)}}
const jsonDirect=glb(original),jsonHistory=glb(historical),j=jsonHistory.json;
need(j.images.length===2&&j.images[0].bufferView===560&&j.images[1].bufferView===561&&j.images.every(x=>x.mimeType==='image/png'),'exact two original embedded images');
const imagePins=[[27244,'4ba558044cde05c3ab8bd9d20514517fbf059faa924e2c942181f0927169f52e',64],[13932,'fd7de859eb389db5beb11745e0bd6d5ca76ad5c02805e6cc343325ac8baa99e6',66]];
const parse=async b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const a=await parse(original),h=await parse(historical);
const nodeLabels={direct:[11,2,3,4,13,21,26,6,7,12,17,22,23,27,30,29],history:[82,102,83,103,85,77,78,119,120,123,129,134,142,143,146,152,157,64,66,2,116,163]};
const records={},ownerMaps={};
for(const [kind,gltf,raw,expectedCounts]of [['direct',a,jsonDirect.json,[34,23,7458]],['history',h,j,[183,183,20577]]]){
 gltf.scene.updateMatrixWorld(true);const nodes=new Map();
 gltf.scene.traverse(o=>{const n=gltf.parser.associations.get(o)?.nodes;if(n!==undefined){need(!nodes.has(n),'unique original node association');nodes.set(n,o)}});
 const triangles=raw.meshes.flatMap(m=>m.primitives).reduce((c,p)=>c+raw.accessors[p.indices??p.attributes.POSITION].count/3,0);
 need(nodes.size===expectedCounts[0]&&raw.nodes.length===expectedCounts[0]&&raw.meshes.length===expectedCounts[1]&&triangles===expectedCounts[2]&&Array.from({length:nodes.size},(_,i)=>nodes.has(i)).every(Boolean),'exact original mesh/node/triangle roster');
 ownerMaps[kind]=new Map();records[kind]=nodes;
 for(const i of nodeLabels[kind]){
  const n=nodes.get(i);need(n&&!new T.Box3().setFromObject(n).isEmpty(),'exact nonempty named source node '+i);
  n.traverse(o=>{if(o.isMesh){need(!ownerMaps[kind].has(o),'unique source labels');ownerMaps[kind].set(o,String(i))}})
 }
 need(new Set(ownerMaps[kind].values()).size===nodeLabels[kind].length,'complete source documentary owner roster');
}
function meshRows(scene,owners,prefix=[]){
 scene.updateMatrixWorld(true);const out=[];
 function walk(o,path){if(o.isMesh){const p=o.geometry.attributes.position;out.push({path,name:o.name,originalName:o.userData?.name??null,matrix:o.matrixWorld.elements.slice(),inverse:o.matrixWorld.clone().invert().elements.slice(),uv:o.geometry.attributes.uv?Array.from({length:o.geometry.attributes.uv.count},(_,i)=>[o.geometry.attributes.uv.getX(i),o.geometry.attributes.uv.getY(i)]).flat():null,position:Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat(),itemSize:p.itemSize,index:o.geometry.index?Array.from(o.geometry.index.array):null,side:Array.isArray(o.material)?o.material.map(m=>m.side):o.material.side,material:Array.isArray(o.material)?o.material.map(m=>m.color?.getHexString()??null):o.material.color?.getHexString()??null,visible:o.visible,owner:owners.get(o)??null})}o.children.forEach((c,i)=>walk(c,path.concat(i)))}
 walk(scene,prefix);return out
}
function anchors(kind){const result={};for(const id of nodeLabels[kind])result[String(id)]=new T.Box3().setFromObject(records[kind].get(id)).getCenter(new T.Vector3()).toArray();return result}
const directVariants={},directPreviewAnchors={};
for(const open of [false,true])for(const approach of [false,true]){
 const k=String(Number(open))+String(Number(approach)),guard=records.direct.get(5),head=records.direct.get(17);
 need(guard.name==='guard_hinge'&&head.name==='pickup_head','exact original preview node identity');
 guard.rotation.y=open?-72*Math.PI/180:0;
 head.position.y=1.2079999446868896-(approach?.0295:0);
 a.scene.updateMatrixWorld(true);directVariants[k]=meshRows(a.scene,ownerMaps.direct,[0,0]);directPreviewAnchors[k]=anchors('direct')
}
records.direct.get(5).rotation.y=0;records.direct.get(17).position.y=1.2079999446868896;a.scene.updateMatrixWorld(true);
const historyRows=meshRows(h.scene,ownerMaps.history,[0,0]),labelAnchors={direct:directPreviewAnchors['00'],history:anchors('history')};
const embedded=imagePins.map(([n,digest,node],i)=>{
 const v=j.bufferViews[j.images[i].bufferView],data=jsonHistory.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
 need(data.length===n&&sha(data)===digest&&data.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&data.subarray(12,16).toString()==='IHDR','exact original source embedded PNG');
 const bound=historyRows.filter(x=>x.owner===String(node));need(bound.length===1,'exact source bitmap owner mesh');const row=bound[0],o=records.history.get(node);need(o.isMesh&&o.material.map&&o.material.map.flipY===false&&row.uv,'actual original bitmap texture association');
 return {image:i,bufferView:j.images[i].bufferView,owner:String(node),mesh:historyRows.indexOf(row),meshName:row.name,path:row.path,bytes:data.length,sha256:digest,mime:'image/png',width:data.readUInt32BE(16),height:data.readUInt32BE(20),dimensions:[data.readUInt32BE(16),data.readUInt32BE(20)],base64:data.toString('base64')}
});
const ports=['A','B','C'],offsets=[-6,-3,0,3,6],angles=[-30,0,30],positions=[-8,0,8],desk=new T.Scene(),owners=new Map(),texts={},markers=new Map(),receivers=new Map(),keys=new Map();
const mat=(hex,side=0)=>new T.MeshBasicMaterial({color:hex,side});
const P={source:mat('#9c8060'),target:mat('#647c83'),near:mat('#d6ad6a'),link:mat('#9f9586'),base:mat('#373631'),panel:mat('#ded0b5'),grid:mat('#968b77'),key:mat('#9c8060'),white:mat('#ffffff',T.DoubleSide)};
function add(n,g,p,m,owner=null,rot=false){const x=new T.Mesh(g,m);x.name=n;x.position.set(...p);if(rot)x.rotation.x=-Math.PI/2;desk.add(x);if(owner)owners.set(x,owner);return x}
const box=(n,w,h,d,x,y,z,m,o=null)=>add(n,new T.BoxGeometry(w,h,d),[x,y,z],m,o);
function plane(n,text,x,y,z,w,d,o=null){texts[n]={text,size:[Math.round(w*2048),Math.round(d*2048)],face:[w,d]};return add(n,new T.PlaneGeometry(w,d),[x,y,z],P.white,o,true)}
box('Fictional transverse registration base',1.24,.035,1.10,0,.018,-.03,P.base);
plane('Board identity','FICTIONAL REGISTRATION / TWO PLANES',0,.037,-.535,1.10,.068);
plane('Legend source','SOURCE',-.51,.044,-.16,.18,.054);
plane('Legend target','RECEIVER',.51,.044,-.16,.18,.054);
box('Detached source surface',.82,.014,.36,0,.051,-.16,P.panel);
function marker(id,receiver){
 const name=(receiver?'Receiver':'Source'),o=receiver?null:['selected',id],m=receiver?P.target:P.source;
 const body=add(name+' port '+id,new T.CylinderGeometry(.018,.018,.008,32),[0,0,0],m,o),ring=add(name+' ring '+id,new T.TorusGeometry(.023,.004,12,36),[0,0,0],m,o,true),text=plane(name+' plaque '+id,(receiver?'R':'S')+' '+id,0,0,0,.102,.054,o);
 return {body,ring,text}
}
for(const id of ports){markers.set(id,marker(id,false));receivers.set(id,marker(id,true))}
const frameDefs=[{xy:[0,2.2],w:.50,d:.012},{xy:[0,-2.2],w:.50,d:.012},{xy:[-9.75,0],w:.012,d:.11},{xy:[9.75,0],w:.012,d:.11}],rails=frameDefs.map((f,i)=>box('Receiver frame rail '+i,f.w,.012,f.d,0,.195,0,P.target));
const links=ports.map(id=>add('Selected geometric difference '+id,new T.CylinderGeometry(.0032,.0032,1,10),[0,0,0],P.link));
const key=(name,text,x,z,owner)=>{const m=box(name,.184,.022,.074,x,.047,z,P.key,owner);plane('Control '+name,text,x,.060,z,.174,.064,owner);keys.set(name,m)};
const keyDefs=[['x-minus','X -'],['x-plus','X +'],['y-minus','Y -'],['y-plus','Y +'],['reset','RESET'],['angle-minus','TURN -'],['angle-plus','TURN +']];
for(let i=0;i<keyDefs.length;i++)key('Key '+keyDefs[i][0],keyDefs[i][1],-.44+(i%5)*.22,i<5?.43:.31,[keyDefs[i][0]]);
for(let i=0;i<ports.length;i++)key('Select '+ports[i],ports[i],-.44+(i+2)*.22,.31,['selected',ports[i]]);
const pos=(p,receiver)=>[p[0]*.025,receiver?.205:.076,-.16-p[1]*.025];
function independentlyCompare(x,y,angle){
 const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
 const source=ports.map((id,i)=>({id,xy:[positions[i],0]}));
 const target=ports.map((id,i)=>({id,xy:[x+c*positions[i],y+s*positions[i]]}));
 const rows=source.map(p=>({source:p.id,pairs:target.map(q=>{const delta=[q.xy[0]-p.xy[0],q.xy[1]-p.xy[1]],distanceSquared=delta[0]*delta[0]+delta[1]*delta[1];return {target:q.id,delta,distanceSquared,score:Math.exp(-distanceSquared/18),paired:p.id===q.id}})}));
 const pairedMean=rows.reduce((n,r,i)=>n+r.pairs[i].score,0)/3,largestOffPair=Math.max(...rows.flatMap((r,i)=>r.pairs.filter((_,k)=>k!==i).map(p=>p.score)));
 return {source,target,rows,pairedMean,largestOffPair}
}
const up=new T.Vector3(0,1,0);
function setFixture(s){
 const g=independentlyCompare(s.x,s.y,s.angle),selected=g.rows.find(r=>r.source===s.selected),best=Math.min(...selected.pairs.map(p=>p.distanceSquared)),nearest=selected.pairs.filter(p=>Math.abs(p.distanceSquared-best)<=1e-10).map(p=>p.target);
 for(const [list,rec,receiver]of [[g.source,markers,false],[g.target,receivers,true]])for(const p of list){
  const r=rec.get(p.id),[x,y,z]=pos(p.xy,receiver);r.body.position.set(x,y,z);r.ring.position.set(x,y+.006,z);r.text.position.set(x,y+.010,z+(receiver?-.060:.060));r.body.material=r.ring.material=!receiver&&p.id===s.selected?P.near:receiver?P.target:P.source
 }
 const ang=s.angle*Math.PI/180,c=Math.cos(ang),sn=Math.sin(ang);
 for(const [i,f]of frameDefs.entries()){const q=pos([s.x+c*f.xy[0]-sn*f.xy[1],s.y+sn*f.xy[0]+c*f.xy[1]],true);rails[i].position.set(q[0],.205-.015,q[2]);rails[i].rotation.y=ang}
 const p=g.source.find(q=>q.id===s.selected);
 for(const [i,q]of g.target.entries()){const a=new T.Vector3(...pos(p.xy,false)),b=new T.Vector3(...pos(q.xy,true)),d=b.clone().sub(a),m=links[i];m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(up,d.clone().normalize());m.scale.y=d.length();m.material=nearest.includes(q.id)?P.near:P.link}
 for(const [name,m]of keys){const step=name.match(/^Key (x|y|angle)-(minus|plus)$/),values=step?.[1]==='angle'?angles:offsets,limited=step&&s[step[1]]===values[step[2]==='plus'?values.length-1:0];m.material=name==='Select '+s.selected?P.near:limited?P.grid:P.key}
 desk.updateMatrixWorld(true);return {g,nearest}
}
const initial={...S.initial()};setFixture(initial);const expected={direct:directVariants['00'],history:historyRows,desk:meshRows(desk,owners)};
need(expected.direct.length===23&&expected.history.length===183&&expected.desk.length===50&&expected.desk.filter(x=>x.owner).length===29&&Object.keys(texts).length===19&&keys.size===10,'exact independent source mesh/action/texture roster');
const dynamic=[...markers.values(),...receivers.values()].flatMap(v=>[v.body,v.ring,v.text]).concat(rails,links,[...keys.values()]);
const layouts={},fixtures=[];
for(const x of offsets)for(const y of offsets)for(const angle of angles)for(const selected of ports){
 const v={...initial,x,y,angle,selected},ind=setFixture(v),res=S.solve(v),r=JSON.stringify(S.report(v));need(ind.nearest.join('|')===res.selected.nearest.join('|'),'independent exact nearest relation');
 for(const [i,row]of ind.g.rows.entries())for(const [k,p]of row.pairs.entries()){const q=res.rows[i].pairs[k];need(Math.abs(p.distanceSquared-q.distanceSquared)<1e-10&&Math.abs(p.score-q.score)<1e-12,'independent numeric pair proof')}
 const curve=Array.from({length:25},(_,i)=>independentlyCompare(i-12,y,angle));for(const [i,g]of curve.entries())need(Math.abs(g.pairedMean-res.curve[i].pairedMean)<1e-12&&Math.abs(g.largestOffPair-res.curve[i].largestOffPair)<1e-12,'independent numerical curve proof');
 layouts[[x,y,angle,selected].join(':')]=Object.fromEntries(dynamic.map(m=>[m.name,{matrix:m.matrixWorld.elements.slice(),inverse:m.matrixWorld.clone().invert().elements.slice(),material:m.material.color.getHexString()}]));
 fixtures.push({raw:S.encode(v),reportDigest:sha(r),reportJSON:r,chart:chartGeometry(v,res)})
}
need(fixtures.length===225&&Object.keys(layouts).length===225,'all 225 exact fictional state fixtures');
const matte=Object.fromEntries([['light','#e8dfce'],['dark','#302f2d']].map(([k,v])=>{const rgb=new T.Color(v).getRGB(new T.Color(),T.SRGBColorSpace);return [k,[Math.fround(rgb.r),Math.fround(rgb.g),Math.fround(rgb.b),1]]}));
const bounds={direct:new T.Box3().setFromObject(a.scene),history:new T.Box3().setFromObject(h.scene)};
console.log(JSON.stringify({geometry:expected,directVariants,directPreviewAnchors,labelAnchors,fixtures,layouts,texts,matte,bounds:Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,[v.min.toArray(),v.max.toArray()]])),source:{three:T.REVISION,modelBytes:original.length,modelSha:sha(original),historyBytes:gz.length,historySha:sha(gz),historyRawSha:sha(historical),embedded}}));
