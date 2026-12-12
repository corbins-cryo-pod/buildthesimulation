import * as T from 'three';
import {loadCell} from './cells.js';
import {fromSearch,placement,intersectsDevice} from './geometry.js';
import {dt,simulate} from './solve.js';
import {makeNeuron,makeProbe,fieldSlice} from './display.js';
import {lengthLabel} from '../anatomy/catalog.js';

// Clip only this projection. The Palace renderer's global clipping state and
// the electrical model both stay untouched, even with several experiments.
function crop(object,center,radius){
  const group=object.root;
  if(group.matrixAutoUpdate) group.updateMatrix();
  group.traverse(m=>{
    if(!m.material)return;
    for(const material of [m.material].flat()){
      material.onBeforeCompile=shader=>{
        shader.uniforms.fieldOrigin={value:center};
        shader.uniforms.fieldRadius={value:radius};
        shader.uniforms.fieldPose={value:group.matrix};
        shader.vertexShader='varying vec3 fieldPos; uniform mat4 fieldPose; uniform vec3 fieldOrigin;\n'+shader.vertexShader
          .replace('#include <project_vertex>',`
            vec4 fieldVertex = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              fieldVertex = instanceMatrix * fieldVertex;
            #endif
            fieldPos = (fieldPose * fieldVertex).xyz - fieldOrigin;
            #include <project_vertex>`);
        shader.fragmentShader='varying vec3 fieldPos; uniform float fieldRadius;\n'+shader.fragmentShader
          .replace('#include <clipping_planes_fragment>',`
            if(any(greaterThan(abs(fieldPos),vec3(fieldRadius)))) discard;
            #include <clipping_planes_fragment>`);
      };
    }
  });
}

export async function projectFields(query,signal){
  const state=fromSearch(query), cell=await loadCell(state.cell);
  signal?.throwIfAborted();
  const root=new T.Group(), placed=placement(state);
  const target=cell.nodes[state.target]?.areaUm2?state.target:cell.focus;
  const center=new T.Vector3(...cell.nodes[target].centerUm);
  const span=Math.max(420,placed.probe.size*3,2.35*center.distanceTo(new T.Vector3(...placed.site.center)),
    2.1*state.neighbor,2.1*Math.abs(state.slice-center.z));
  const bounds=new T.Box3().setFromCenterAndSize(center,new T.Vector3().setScalar(span));
  const probe=makeProbe(placed), neuron=makeNeuron(cell);
  const objects=[probe,neuron];
  if(state.neighbor){
    const other=makeNeuron(cell,true);other.root.position.x=state.neighbor;objects.push(other);
  }
  for(const o of objects){crop(o,center,.5*span);root.add(o.root);}
  const box=new T.BoxGeometry(span,span,span);
  const frame=new T.LineSegments(new T.EdgesGeometry(box),
    new T.LineBasicMaterial({color:0x8fcab7,transparent:true,opacity:.25,depthWrite:false}));
  box.dispose();
  frame.position.copy(center);root.add(frame);
  const halo=new T.Mesh(new T.TorusGeometry(span*.027,span*.0016,6,36),
    new T.MeshBasicMaterial({color:0xa2ffcd,toneMapped:false}));
  halo.position.copy(center);root.add(halo);
  let map,label;
  function update(action){
    if(action==='record'||action==='stim'){state.mode=action;state.frame=-1;}
    if(action==='membrane'||action==='field'||action==='voltage'||action==='off')state.layer=action;
    if(/^[xyz][+-]$/.test(action)){
      const key=action[0], next=state[key]+(action[1]==='+'?10:-10);
      const p=placement({...state,[key]:next});
      if(Math.abs(next)>40000||!bounds.containsPoint(new T.Vector3(...p.site.center)))return;
      state[key]=next;
    }
    const pose=placement(state);
    probe.update(pose);
    const run=simulate(cell,pose,state);
    const f=state.frame<0?run.peak:state.frame;
    if(map){root.remove(map.root);map.dispose();map=null;}
    neuron.paint(state.layer==='membrane'?run:null,f);
    if(state.layer==='field'||state.layer==='voltage'){
      map=fieldSlice(run,f,state,[center.x,center.y,state.slice],span,76);
      root.add(map.root);
    }
    const overlap=intersectsDevice(cell,pose)||(state.neighbor&&intersectsDevice(cell,pose,state.neighbor));
    const quantity=state.mode==='stim'?'ΔV':'Pad';
    const value=Number(run.trace[f].toPrecision(3))+(state.mode==='stim'?' mV':' µV');
    label=quantity+' '+value+' at '+(f*dt).toFixed(2)+' ms · '+pose.probe.name+' · '+lengthLabel(span)+' window'+(overlap?' · Check overlap':'');
  }
  function dispose(){
    map?.dispose();
    for(const o of objects)o.dispose();
    for(const o of [frame,halo]){o.geometry.dispose();o.material.dispose();}
    root.removeFromParent();
  }
  try{update();}catch(e){dispose();throw e;}
  const api={state,bounds,update,dispose,get label(){return label;}};
  root.userData.fields=api;
  return root;
}
