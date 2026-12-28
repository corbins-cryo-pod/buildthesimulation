import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/three.module.js';
import {studioReflection} from '../public/equipment-prototypes/08-02/current/studio-light.mjs';

// Real authored Three scene/camera-light input and real stock CPU blur
// calculation; fake renderer callback solely to observe source protocol.
// This is not a GPU, pixel, clinical or physical lighting claim.
test('standalone source PMREM retains exact authored cards/sigma and requests documented supported size128',()=>{
 let captured=null,disposed=false,geometries=0,materials=0;
 const renderer={};const target={texture:{}};
 class ObservePMREM{
  constructor(r){assert.equal(r,renderer);}
  fromScene(scene,sigma,near,far,options){
   assert.ok(scene instanceof T.Scene);assert.equal(scene.background.getHex(),0x777974);
   captured={sigma,near,far,options,cards:scene.children.map(mesh=>{
    assert.ok(mesh instanceof T.Mesh&&mesh.geometry instanceof T.PlaneGeometry&&mesh.material instanceof T.MeshBasicMaterial);
    assert.equal(mesh.material.side,T.DoubleSide);assert.equal(mesh.material.toneMapped,false);
    // Exact stock lookAt semantics, including the authored vertical
    // lower card's parallel-up perturbation (not an invented perfect normal).
    const expected=new T.Object3D();expected.position.copy(mesh.position);expected.lookAt(0,0,0);
    assert.deepEqual(mesh.quaternion.toArray(),expected.quaternion.toArray());
    mesh.geometry.addEventListener('dispose',()=>geometries++);mesh.material.addEventListener('dispose',()=>materials++);
    return {position:mesh.position.toArray(),width:mesh.geometry.parameters.width,height:mesh.geometry.parameters.height,color:mesh.material.color.toArray()};
   })};return target;
  }
  dispose(){disposed=true;}
 }
 const returned=studioReflection({...T,PMREMGenerator:ObservePMREM},renderer);
 assert.equal(returned,target);assert.equal(disposed,true);assert.equal(geometries,4);assert.equal(materials,4);
 assert.deepEqual(captured,{sigma:.045,near:.1,far:16,options:{size:128},cards:[
  {position:[-2,2.6,2.4],width:2.8,height:2,color:[2.8,2.65,2.4]},
  {position:[2.1,1.25,1.6],width:1.7,height:2.5,color:[1.1,1.2,1.24]},
  {position:[.35,2.8,-1.8],width:2.2,height:1.5,color:[1.45,1.45,1.5]},
  {position:[0,-2,0],width:3.8,height:3.8,color:[.20,.19,.17]}
 ]});
});

test('actual pinned Three r182 two half-blur calls reproduce original sample clipping and candidate normalized legal kernel; no GL render',()=>{
 assert.equal(T.REVISION,'182');
 function stockHalfBlur(size){
  const targetIn=new T.WebGLRenderTarget(size,size),targetOut=new T.WebGLRenderTarget(3*size,2*size);
  const uniforms=Object.fromEntries(['envMap','samples','weights','latitudinal','poleAxis','dTheta','mipInt'].map(k=>[k,{value:null}]));
  const material={uniforms},mesh={},calls=[],warnings=[];
  const renderer={setRenderTarget:t=>assert.equal(t,targetOut),render:m=>{assert.equal(m,mesh);calls.push({samples:uniforms.samples.value,weights:[...uniforms.weights.value],dTheta:uniforms.dTheta.value,latitudinal:uniforms.latitudinal.value});}};
  const probe={_renderer:renderer,_blurMaterial:material,_lodMeshes:[mesh],_sizeLods:[size],_lodMax:Math.log2(size),_cubeSize:size};
  const warn=console.warn;try{
   console.warn=(...args)=>warnings.push(args.map(String).join(' '));
   for(const dir of ['latitudinal','longitudinal'])T.PMREMGenerator.prototype._halfBlur.call(probe,targetIn,targetOut,0,0,.045,dir);
  }finally{console.warn=warn;targetIn.dispose();targetOut.dispose();}
  return {calls,warnings};
 }
 const prior=stockHalfBlur(256),candidate=stockHalfBlur(128);
 assert.equal(prior.warnings.length,2);assert.ok(prior.warnings.every(w=>w.includes('22 samples')&&w.includes('maximum is set to 20')));
 assert.deepEqual(prior.calls.map(x=>x.samples),[22,22]);
 assert.deepEqual(candidate.warnings,[]);assert.deepEqual(candidate.calls.map(x=>x.samples),[11,11]);
 for(const x of candidate.calls){const sum=x.weights[0]+2*x.weights.slice(1,x.samples).reduce((a,b)=>a+b,0);assert.ok(Math.abs(sum-1)<1e-12);assert.ok(x.weights.every(v=>Number.isFinite(v)&&v>=0));}
 assert.deepEqual(candidate.calls.map(x=>x.latitudinal),[true,false]);
 console.log('Pinned stock CPU PMREM protocol: prior 256/.045 requests 22 twice; candidate 128/.045 requests 11 twice, no warning. Actual matched GPU pixels unverified.');
});
