import {PLATES,COUPON} from './engine.mjs';
const required=['DoorPivot','DoorHandle','CouponRoot','CouponBody','HookRoot','Plate1','Plate2','Plate3','Plate4','TiltControl','TransferControl','SealCheckPoint','TouchTerminalDormant','EmergencyMushroom'];
export const hits=Object.freeze({DoorPivot:'door',DoorHandle:'door',Plate2:'plate2',Plate4:'plate4',TiltControl:'tilt',TransferControl:'transfer',SealCheckPoint:'seal',VirtualPump:'pump',VirtualIgnite:'ignite',VirtualStop:'stop',VirtualVent:'vent',VirtualDose:'dose'});
const clamp=x=>Math.min(1,Math.max(0,x)),lerp=(a,b,x)=>a+(b-a)*x,DOOR_OPEN=-105*Math.PI/180;
export function createRig(T,root){
  const nodes={};root.traverse(n=>{if(n.name)nodes[n.name]=n;});
  for(const n of required)if(!nodes[n])throw Error('Donor missing '+n);
  const mat=nodes.CouponBody.material.clone();nodes.CouponBody.material=mat;
  const base=mat.color.clone(),cleaned=new T.Color('#c6baa3');
  const rack=nodes.CouponRoot.position.clone(),hookRack=nodes.HookRoot.position.clone();
  const glow=new T.PointLight(0xf2c6a0,0,.27,1.5);glow.position.set(-.015,1.09,.31);root.add(glow);
  const marker=new T.Mesh(new T.BoxGeometry(.020,.00025,.040),new T.MeshBasicMaterial({color:0x9a694c,transparent:true,opacity:.48,depthWrite:false}));
  marker.position.set(0,.00125,0);nodes.CouponRoot.add(marker);
  const outline=new T.LineSegments(new T.EdgesGeometry(nodes.CouponBody.geometry),new T.LineBasicMaterial({color:0xf5e1ad,depthTest:false,transparent:true,opacity:.94}));
  outline.name='CouponInspectionOutline';outline.renderOrder=12;nodes.CouponBody.add(outline);outline.visible=false;outline.raycast=()=>{};
  const annotation=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,.002,0),new T.Vector3(0,.025,.045),new T.Vector3(.035,.025,.045)]),new T.LineBasicMaterial({color:0xf5e1ad,depthTest:false}));
  annotation.name='CouponInspectionLeader';annotation.renderOrder=13;annotation.visible=false;annotation.raycast=()=>{};nodes.CouponRoot.add(annotation);
  for(const key of ['DemonstratorPlinth','TransferControl','TiltControl','SealCheckPoint']){
    const m=nodes[key]?.material;if(m?.color){nodes[key].material=m.clone();nodes[key].material.color.set(key==='DemonstratorPlinth'?'#665444':'#b2a38a');}
  }
  const panel=new T.Group();panel.name='VirtualControlBoard';panel.position.set(.37,1.116,.40);root.add(panel);
  const support=new T.Mesh(new T.BoxGeometry(.028,.22,.028),new T.MeshStandardMaterial({color:0x64625e,metalness:.65,roughness:.44}));support.position.set(0,-.21,-.012);panel.add(support);
  panel.add(new T.Mesh(new T.BoxGeometry(.22,.25,.026),new T.MeshStandardMaterial({color:0x564c41,roughness:.65})));
  const textures=[];
  function label(text,w,h,color='#eadbc4',bg='#42392f'){
    const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);
    const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=color;ctx.font='bold '+Math.max(22,Math.floor(c.height*.43))+'px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,c.height/2,c.width-18);
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;textures.push(texture);
    return {mesh:new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture})),ctx,texture,canvas:c};
  }
  const heading=label('VIRTUAL PROCESS',.20,.024);heading.mesh.position.set(0,.103,.014);panel.add(heading.mesh);
  const indicator=label('AMBIENT',.20,.028,'#e8c6a2','#272421');indicator.mesh.position.set(0,.071,.014);panel.add(indicator.mesh);
  for(const [name,caption,x,y] of [['VirtualPump','EVACUATE',-.054,.02],['VirtualIgnite','EXPOSE',.054,.02],['VirtualStop','HOLD',-.054,-.027],['VirtualVent','VENT',.054,-.027],['VirtualDose','DOSE ±',0,-.076]]){
    const w=name==='VirtualDose'?.16:.095,h=.035;
    const control=new T.Mesh(new T.BoxGeometry(w,h,.013),new T.MeshStandardMaterial({color:0xb3a389,roughness:.75}));control.name=name;control.position.set(x,y,.019);
    const tag=label(caption,w-.006,h-.005,'#26221e','#c9b99d');tag.mesh.position.z=.007;control.add(tag.mesh);panel.add(control);
  }
  let last=null,transition=null;
  function setInspection(enabled){outline.visible=!!enabled;annotation.visible=!!enabled;}
  function render(s,now=0,instant=false){
    if(last&&s.location!==last.location&&!instant)transition={kind:'transfer',start:now,from:last.location,to:s.location,plate:s.plate,tilt:s.tilt};
    if(last&&s.door!==last.door&&!instant)transition={kind:'door',start:now,from:last.door,to:s.door};
    if(!last||s.mode!==last.mode||s.requestDose!==last.requestDose){const c=indicator.canvas,ctx=indicator.ctx;ctx.fillStyle='#272421';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#e8c6a2';ctx.font='bold 44px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s.mode.toUpperCase()+' / '+s.requestDose,c.width/2,c.height/2,c.width-18);indicator.texture.needsUpdate=true;}
    last=s;const tr=transition,u=tr?clamp((now-tr.start)/(tr.kind==='door'?430:880)):1;
    nodes.DoorPivot.rotation.y=s.door==='open'?DOOR_OPEN:0;
    if(tr?.kind==='door'){const old=tr.from==='open'?DOOR_OPEN:0;nodes.DoorPivot.rotation.y=lerp(old,nodes.DoorPivot.rotation.y,u);}
    nodes.CouponRoot.rotation.x=0;nodes.CouponRoot.position.copy(rack);nodes.HookRoot.position.copy(hookRack);
    if(s.location==='plate')nodes.CouponRoot.position.set(-.015,PLATES[s.plate].y+COUPON.thicknessMm/2000,.24);
    if(tr?.kind==='transfer'){
      const q=tr.to==='plate'?u:1-u,p=PLATES[tr.plate].y,a=tr.tilt*Math.PI/180,r=COUPON.hookMm/1000,o=COUPON.thicknessMm/1000,l=COUPON.lengthMm/1000;let y,z,g=0,hy,hz;
      if(q<.27){const t=q/.27;y=lerp(rack.y,p+r+o/2,t);z=lerp(rack.z,.432,t);hy=y-o/2;hz=z;}
      else if(q<.48){g=a*(q-.27)/.21;y=p+r+(l*Math.sin(g)+o*Math.cos(g))/2;z=.432;hy=p+r;hz=z;}
      else if(q<.81){const t=(q-.48)/.33;g=a*(1-t);y=p+r+(l*Math.sin(g)+o*Math.cos(g))/2;z=lerp(.432,.24,t);hy=p+r;hz=z;}
      else{const t=(q-.81)/.19;y=p+o/2+r*(1-t);z=.24;hz=lerp(.24,hookRack.z,Math.min(t*1.4,1));hy=lerp(p+r,hookRack.y,Math.max(0,(t-.5)*2));}
      nodes.CouponRoot.position.set(-.015,y,z);nodes.CouponRoot.rotation.x=-g;nodes.HookRoot.position.set(-.015,hy,hz);
    }
    if(u===1)transition=null;mat.color.copy(base).lerp(cleaned,1-s.surface.coverage);marker.material.opacity=.48*s.surface.coverage;glow.intensity=s.mode==='exposure'?.42:0;nodes.TiltControl.rotation.y=s.tilt*Math.PI/180;
  }
  function commandFromObject(o){for(let n=o;n&&n!==root;n=n.parent)if(hits[n.name])return hits[n.name];return null;}
  function dispose(){marker.geometry.dispose();marker.material.dispose();mat.dispose();outline.geometry.dispose();outline.material.dispose();annotation.geometry.dispose();annotation.material.dispose();glow.dispose?.();root.remove(glow);panel.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});textures.forEach(t=>t.dispose());root.remove(panel);}
  return {nodes,render,setInspection,commandFromObject,dispose,busy:()=>transition!==null};
}
