// Educational traces from virtual patch cables or an opt-in passive model snapshot.
// These overlays do not emulate the hardware
// controls, triggering, bandwidth, or voltage loading.
import {
  BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, Matrix4,
  Mesh, MeshBasicMaterial, Vector3,
} from 'three';

export const BNC_SCOPE_CRT=Object.freeze({
  deviceId:'09-05', center:Object.freeze([0,.090,.14555]),
  width:.084, height:.058, coordinateSpace:'equipmentBasis',
});
const portIds=['ch1','ch2'].map(portId=>Object.freeze({deviceId:BNC_SCOPE_CRT.deviceId,portId}));
const steps=96, x0=-.039,x1=.039, y0=-.026,y1=.015, traceHalf=.00058;
const glyphs={
  V:['10001','10001','10001','10001','10001','01010','00100'],
  I:['111','010','010','010','010','010','111'],
  R:['1110','1001','1001','1110','1010','1001','1001'],
  T:['11111','00100','00100','00100','00100','00100','00100'],
  U:['1001','1001','1001','1001','1001','1001','0110'],
  A:['0110','1001','1001','1111','1001','1001','1001'],
  L:['1000','1000','1000','1000','1000','1000','1111'],
  D:['1110','1001','1001','1001','1001','1001','1110'],
  E:['1111','1000','1000','1110','1000','1000','1111'],
  M:['10001','11011','10101','10101','10001','10001','10001'],
  O:['0110','1001','1001','1001','1001','1001','0110'],
};
function overlayGrid(label='VIRTUAL DEMO'){
  const xyz=[], rgb=[], z=0, dim=new Color(0x365747), gold=new Color(0xd1c39b);
  const fill=(x,y,w,h,c)=>{
    xyz.push(x,y,z,x+w,y,z,x+w,y+h,z,x,y,z,x+w,y+h,z,x,y+h,z);
    for(let i=0;i<6;i++)rgb.push(c.r,c.g,c.b);
  };
  const w=x1-x0,h=y1-y0;
  for(let i=0;i<=10;i++)fill(x0+w*i/10,y0,.00026,h,dim);
  for(let i=0;i<=8;i++)fill(x0,y0+h*i/8,w,.00026,dim);
  const px=.00070, width=Array.from(label).reduce((acc,c)=>acc+(glyphs[c]?.[0].length??3)+1,0)*px;
  let x=-width/2;const y=.019;
  for(const c of label){
    const g=glyphs[c];
    if(!g){x+=4*px;continue;}
    for(let row=0;row<g.length;row++)for(let col=0;col<g[row].length;col++)
      if(g[row][col]==='1')fill(x+col*px,y+(6-row)*px,.87*px,.87*px,gold);
    x+=(g[0].length+1)*px;
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(new Float32Array(xyz),3));
  geo.setAttribute('color',new BufferAttribute(new Float32Array(rgb),3));
  geo.computeBoundingSphere();
  const m=new Mesh(geo,new MeshBasicMaterial({vertexColors:true,toneMapped:false,depthWrite:false}));
  m.name='CRT graticule and '+label+' label'; m.renderOrder=6; m.raycast=()=>{};
  return m;
}
function traceMesh(hex,i){
  const geo=new BufferGeometry(), attr=new BufferAttribute(new Float32Array((steps+1)*6),3);
  attr.setUsage(DynamicDrawUsage);geo.setAttribute('position',attr);
  const indices=new Uint16Array(steps*6);
  for(let j=0;j<steps;j++){
    const k=2*j,b=6*j;
    indices[b]=k;indices[b+1]=k+2;indices[b+2]=k+1;indices[b+3]=k+2;indices[b+4]=k+3;indices[b+5]=k+1;
  }
  geo.setIndex(new BufferAttribute(indices,1));geo.setDrawRange(0,0);
  const m=new Mesh(geo,new MeshBasicMaterial({color:hex,toneMapped:false,depthWrite:false}));
  m.name='465B CH '+(i+1)+' virtual test trace'; m.visible=false; m.frustumCulled=false; m.renderOrder=7+i; m.raycast=()=>{};
  return m;
}
function drawTrace(m,state,ref,window,span){
  const attr=m.geometry.getAttribute('position');
  const mid=(y0+y1)/2, scale=(y1-y0)*.43/span;
  for(let i=0;i<=steps;i++){
    const t=i/steps, x=x0+(x1-x0)*t, sample=state.valueAt(ref,window*t);
    if(!Number.isFinite(sample)){m.geometry.setDrawRange(0,0);return false;}
    const y=mid+Math.max(-span,Math.min(span,sample))*scale;
    attr.setXYZ(2*i,x,y-traceHalf,.0003);attr.setXYZ(2*i+1,x,y+traceHalf,.0003);
  }
  attr.needsUpdate=true;m.geometry.setDrawRange(0,steps*6);return true;
}
const active=(state,p)=>{
  const s=state.trace(p)?.cable?.signal;
  return s?.status==='active'&&s.kind==='analog'&&s.to?.deviceId===p.deviceId&&s.to?.portId===p.portId?s.profile:null;
};

export function createBncScopePreview({parent,targets,state}){
  const group=new Group();group.name='Tektronix 465B | virtual-demo CRT';group.matrixAutoUpdate=false;
  group.visible=false;parent.add(group);
  const grid=overlayGrid(), traces=[traceMesh(0x92f5a5,0),traceMesh(0xf5bf6f,1)];group.add(grid,...traces);
  const basis=new Matrix4(), local=new Matrix4().makeTranslation(...BNC_SCOPE_CRT.center);
  const relative=new Matrix4(),world=new Matrix4(),position=new Vector3();
  let lastTime=-Infinity,lastSignature='', hasTrace=false;
  // A snapshot is a display-only source. It never changes patch state,
  // and even a silent physical connection overrides both simulated channels.
  let snapshot=null;
  const occupied=()=>portIds.some(ref=>state.trace(ref)?.attachment);
  function clearSnapshot(){
    if(!snapshot)return;
    grid.geometry.dispose();grid.geometry=overlayGridGeometry;
    grid.name='CRT graticule and VIRTUAL DEMO label';
    traces[0].material.color.setHex(0x92f5a5);
    traces[1].material.color.setHex(0xf5bf6f);
    snapshot=null;lastSignature='';lastTime=-Infinity;group.visible=hasTrace=false;
  }
  const overlayGridGeometry=grid.geometry;
  function showSnapshot(result){
    const station=targets.portFrame(BNC_SCOPE_CRT.deviceId);
    if(occupied()||!station||!Array.isArray(station.userData.equipmentBasis))return false;
    clearSnapshot();
    const curves=[result.target.trace,result.rival.trace];
    const peak=Math.max(0,...curves.flatMap(row=>row.map(Math.abs)));
    const sample={
      valueAt(i,time){
        const {times}=result;
        let j=1;
        while(j<times.length-1 && times[j]<time)j++;
        const f=(time-times[j-1])/(times[j]-times[j-1]);
        return curves[i][j-1]*(1-f)+curves[i][j]*f;
      }
    };
    const label=overlayGrid('MODEL');
    grid.geometry=label.geometry;grid.name=label.name;label.material.dispose();
    traces.forEach((mesh,i)=>{
      mesh.material.color.setHex(i?0xff9581:0xffc871);
      mesh.visible=drawTrace(mesh,sample,i,result.times.at(-1),peak||1);
    });
    snapshot=result;hasTrace=true;return true;
  }
  function patchChanged(){
    if(snapshot&&occupied())clearSnapshot();
  }
  function update(timeMs,eye=null) {
    if(snapshot && (timeMs-lastTime>=120||timeMs<lastTime)){
      lastTime=timeMs;
      patchChanged();
    }
    const station=targets.portFrame(BNC_SCOPE_CRT.deviceId);
    if(!station || !Array.isArray(station.userData.equipmentBasis)){
      group.visible=false;return;
    }
    station.updateWorldMatrix(true,false);
    basis.fromArray(station.userData.equipmentBasis);
    world.multiplyMatrices(station.matrixWorld,basis).multiply(local);
    position.setFromMatrixPosition(world);
    if(eye&&position.distanceToSquared(eye)>7*7){group.visible=false;return;}
    if(!snapshot&&(!Number.isFinite(timeMs)||timeMs-lastTime>=120||timeMs<lastTime)){
      lastTime=timeMs;
      const profiles=portIds.map(p=>active(state,p)), signature=JSON.stringify(profiles);
      if(signature!==lastSignature){
        lastSignature=signature;hasTrace=false;
        // Shared, automatically sized axes for this preview only. Take two
        // periods of the faster non-DC signal; slower channels share that axis.
        let freq=0, span=.2;
        for(const p of profiles)if(p){
          freq=Math.max(freq,p.frequencyHz);
          span=Math.max(span,Math.abs(p.offsetV)+p.amplitudeV);
        }
        const window=freq>0?2/freq:.002;
        profiles.forEach((p,i)=>{
          const m=traces[i];
          m.visible=!!p&&drawTrace(m,state,portIds[i],window,span);
          if(m.visible)hasTrace=true;
        });
      }
    }
    group.visible=hasTrace;
    if(!hasTrace)return;
    parent.updateWorldMatrix(true,false);
    relative.copy(parent.matrixWorld).invert().multiply(world);
    group.matrix.copy(relative);group.matrixWorldNeedsUpdate=true;
  }
  function dispose(){
    clearSnapshot();parent.remove(group);
    for(const item of [grid,...traces]){item.geometry.dispose();item.material.dispose();}
  }
  return {update,dispose,group,showSnapshot,clearSnapshot,patchChanged,get snapshot(){return snapshot;}};
}
