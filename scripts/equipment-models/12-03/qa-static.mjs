import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import * as solver from '../../../public/equipment/12-03/solver.mjs';
import {createCodec} from '../../../public/equipment-prototypes/12-03/current/session.mjs';
import {replay,seedRows,sections,provePlot,proveTexture,proveProfile} from './qa-science.mjs';
import {reconstruct,expectedRay,findProbe,proveFixedView} from './qa-geometry.mjs';
import * as T from '../../../public/vendor/three/three.module.js';
import {OrbitControls} from '../../../public/vendor/three/OrbitControls.js';
const codec=createCodec(solver),rows=seedRows(codec),tests=[];const add=(name,fn)=>{fn();tests.push(name)},bad=(name,fn)=>add(name,()=>assert.throws(fn));
const raw=rows[1].raw;
add('14 exact independent canonical cases',()=>{assert.equal(rows.length,14);assert.equal(createHash('sha256').update(JSON.stringify(rows)+'\n').digest('hex'),'9e8ebc1e35a6551f9a02bb6a58dc554d897f5d1f9eb2880e970765054a38954a')});
bad('forged flags',()=>replay(raw.replace('"physical":false','"physical":true')));
bad('forged source checkpoint',()=>replay(raw.replace('"revision":1','"revision":2')));
bad('noncanonical suffix',()=>replay(raw+' '));
bad('wrong event payload',()=>replay(raw.replace('"payload":null','"payload":0')));
bad('missing report flag',()=>replay(raw.replace('"reported":true','"reported":false')));
bad('invalid texture byte count',()=>proveTexture(raw,'light','XY',{width:1,height:1,rgba:'AAAA'}));
bad('invalid plot byte count',()=>provePlot(raw,'light',{width:700,height:430,rgba:'AAAA'}));
bad('fabricated profile nodes',()=>proveProfile(raw,'light',[]));
add('original geometry and historical distinct',()=>{const d=reconstruct('direct'),h=reconstruct('history');assert.deepEqual([d.prim,d.tri,h.prim,h.tri],[57,1452,120,9947]);assert.notEqual(d.root.name,h.root.name)});
add('background widths unresolved and registered original planes',()=>{const s=sections(rows[7].raw);assert(s.r.report.widths.every(x=>x.widthUm===null));assert.equal(s.panes.length,3)});
function fixed(name,width=800,height=600,client=[Math.round(width),Math.round(height)]){
 const roster={display:[[1.31,1.43,1.56],[.97,1.01,.03],.73,.66],rear:[[.15,1.02,-4.3],[.15,.75,0],2.7,1.75],whole:[[3.05,2.60,4.15],[.15,.75,0],2.95,1.95]};
 const [eye,target,w0,h0]=roster[name],a=client[0]/client[1],w=Math.max(w0,h0*a),c=new T.OrthographicCamera(-w/2,w/2,w/a/2,-w/a/2,.00004,15),o=new OrbitControls(c);o.enableDamping=false;o.enablePan=true;o.minZoom=.5;o.maxZoom=10;c.zoom=1;c.position.fromArray(eye);o.target.fromArray(target);c.updateProjectionMatrix();o.update();c.updateMatrixWorld(true);return {canvas:{rect:[0,0,width,height],backing:client.slice(),dpr:1},host:{id:'lsm-host',rect:[-1,-1,width+2,height+2],border:['1px','1px','1px','1px'],client:client.slice(),owner:true,contains:true},viewport:[Math.ceil(width),Math.ceil(height)],camera:{position:c.position.toArray(),quaternion:c.quaternion.toArray(),zoom:c.zoom,left:c.left,right:c.right,top:c.top,bottom:c.bottom,near:c.near,far:c.far,matrix:c.matrixWorld.toArray(),projection:c.projectionMatrix.toArray()}};
}
const display=fixed('display'),rear=fixed('rear');
add('independent fixed display and real direct pad ray',()=>{assert(proveFixedView('display',display));const q=findProbe('direct',display,'plane_select_overlay');assert(q);assert.equal(q.nearest.action,'cycle');assert.equal(q.nearest.node,56);assert.deepEqual(expectedRay('direct',display,q.point),{nearest:q.nearest,underlyingAction:q.underlyingAction})});
add('independent real rear occlusion before action',()=>{assert(proveFixedView('rear',rear));const q=findProbe('direct',rear,'plane_select_overlay','occluded-cycle');assert(q);assert.equal(q.nearest.action,null);assert.equal(q.underlyingAction.action,'cycle')});
bad('wrong metric fixed camera',()=>{let q=structuredClone(display);q.camera.position[0]+=.01;proveFixedView('display',q)});
bad('point outside native viewport rejected',()=>expectedRay('direct',display,[-1,5]));
function modeledPlot(){
 const q=sections(raw),p=q.r.plane,[nx,ny]=p.shape,[dx,dy]=p.spacingUm,w=700,h=430,b=Buffer.alloc(w*h*4),k=Math.min((w-60)/(nx*dx),(h-75)/(ny*dy)),sx=dx*k,sy=dy*k,x=(w-nx*sx)/2,y=(h+ny*sy)/2-10,[cu,cv]=q.panes.find(v=>v.selected).crossIndex;
 const set=(X,Y,c)=>b.set(c,4*(Math.floor(X)+Math.floor(Y)*w));
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let u=Math.max(0,Math.min(1,p.values[i+nx*j]-.04));set(x+(i+.5)*sx,y-(j+.5)*sy,[...([231,222,206].map((v,z)=>Math.round(v+([57,49,38][z]-v)*u))),255])}
 set(x+(cu+.5)*sx,y-1.5*sy,[167,109,52,255]);set(x+1.5*sx,y-(cv+.5)*sy,[167,109,52,255]);set(w-30-.25*k,h-18,[37,37,34,255]);return {width:w,height:h,rgba:b.toString('base64'),scale:[w-30-.25*k,h-18],cross:[x+(cu+.5)*sx,y-1.5*sy]};
}
add('modeled exact native sample and accent stroke receipt admitted',()=>assert(provePlot(raw,'light',modeledPlot()).tested>1000));
bad('erased scale stroke rejected',()=>{let z=modeledPlot(),b=Buffer.from(z.rgba,'base64');b.fill(0,4*(Math.floor(z.scale[0])+Math.floor(z.scale[1])*700),4*(Math.floor(z.scale[0])+Math.floor(z.scale[1])*700)+4);z.rgba=b.toString('base64');provePlot(raw,'light',z)});
bad('erased crosshair stroke rejected',()=>{let z=modeledPlot(),b=Buffer.from(z.rgba,'base64');b.fill(0,4*(Math.floor(z.cross[0])+Math.floor(z.cross[1])*700),4*(Math.floor(z.cross[0])+Math.floor(z.cross[1])*700)+4);z.rgba=b.toString('base64');provePlot(raw,'light',z)});
for(const [label,w,h]of [['desktop',825.578125,648],['390',353,364.59375],['768',704.9375,443.4375]])add('fractional CSS '+label+' exact native client aspect',()=>assert(proveFixedView('display',fixed('display',w,h))));
bad('forged native client dimension rejected',()=>{let f=fixed('display',825.578125,648);f.host.client[0]-=1;proveFixedView('display',f)});
bad('forged native backing rejected',()=>{let f=fixed('display',353,364.59375);f.canvas.backing[1]-=1;proveFixedView('display',f)});
bad('foreign host border rejected',()=>{let f=fixed('display',704.9375,443.4375);f.host.border[1]='2px';proveFixedView('display',f)});
bad('unadmitted device pixel ratio rejected',()=>{let f=fixed('display');f.canvas.dpr=2;proveFixedView('display',f)});
bad('old fractional CSS camera rejected despite exact native dimensions',()=>{let f=fixed('display',825.578125,648);f.camera=fixed('display',825.578125,648,[825.578125,648]).camera;proveFixedView('display',f)});
console.log(JSON.stringify({mode:'modeled independent source only',tests},null,2));
