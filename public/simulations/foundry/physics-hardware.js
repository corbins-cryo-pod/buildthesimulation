import {setup,setting,forecast} from './physics.js';

// Ray, pinch and twist use the Palace workbench's existing object-space
// gesture integrator. The stylus touches an indexed, multiplexed test strip
// on the carrier rim. The strip is fixture hardware, not implant artwork.
export function analyzer(T,line,frame,holder,api,box,sideRail){
 const panel=new T.Group();frame.add(panel);panel.position.set(0,.196,-.106);
 if(sideRail){sideRail.add(panel);panel.position.set(0,0,0);panel.scale.setScalar(.45);}
 const shell=0x163636,metal=0xd8ab5f,cream=0xffe4aa;
 box(panel,.704,.09,.045,0,0,-.023,shell);
 const face=document.createElement('canvas');face.width=1800;face.height=232;
 const texture=new T.CanvasTexture(face);texture.colorSpace=T.SRGBColorSpace;
 const strip=new T.Mesh(new T.PlaneGeometry(.7,.09),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
 panel.add(strip);
 const k=face.getContext('2d');
 k.fillStyle='#193e3e';k.fillRect(0,0,1800,232);
 k.textAlign='center';k.font='bold 40px Arial';
 const devices=[
   ['scope','SCOPE','Cycle work order, process, response, inspection and sweep','button'],
   ['param','PARAM','Select fabrication parameter'],
   ['minus','−','Reduce setting','button'],
   ['trim','TRIM','Adjust current setting'],
   ['normal','NORM','Restore selected reference setting','button'],
   ['channel','CH','Scan path or select local defect'],
   ['stride','STEP','Set trim and channel increment','button'],
   ['frequency','Hz','Sweep test tone'],
   ['inputLoad','LOAD','Select amplifier input resistance'],
   ['contactTest','TEST','Engage or lift test contacts','lever']
 ];
 const rings={};
 const rim=new T.CylinderGeometry(.023,.025,.007,28);
 const grip=new T.CylinderGeometry(.019,.021,.019,16,1,false);
 const disc=new T.CylinderGeometry(.016,.016,.003,32);
 const paints=new Map();
 function part(p,geo,color,z){
   if(!paints.has(color))paints.set(color,new T.MeshStandardMaterial({color,metalness:.37,roughness:.34,flatShading:true}));
   const o=new T.Mesh(geo,paints.get(color));p.add(o);o.rotation.x=Math.PI/2;o.position.z=z;return o;
 }
 const lever=new T.Group();
 devices.forEach(([id,label,note,mode='dial'],i)=>{
   const x=(i-4.5)*.070;
   k.fillStyle=i===0||i===9?'#ffc16e':'#fff3d8';k.fillText(label,90+180*i,49,166);
   if(mode==='dial'){
     for(let j=-4;j<=4;j++){
       k.fillStyle='#cbb48a';k.fillRect(88+72*Math.sin(j*.56),133-70*Math.cos(j*.56),5,j===0?14:9);
     }
   }
   const p=new T.Group();panel.add(p);p.position.set(x,-.008,0);
   api.control(panel,id,note,x,0,.013,.063,.083,.045,mode);
   part(p,rim,metal,.004);
   if(mode==='lever'){
     p.add(lever);lever.position.z=.007;
     box(lever,.009,.009,.039,0,0,.019,metal,.6);
     box(lever,.038,.017,.018,0,0,.039,0xdd7536);return;
   }
   const knob=new T.Group();p.add(knob);rings[id]=knob;
   part(knob,grip,mode==='dial'?0x122323:0x326769,.014);
   part(knob,disc,mode==='dial'?0x3b5956:id==='scope'?metal:cream,.024);
   if(mode==='dial')box(knob,.0035,.015,.002,0,.009,.026,cream);
 });
 const n=setup(line).n,count=Math.min(n,32),pitch=.113/count;
 const pads=new T.InstancedMesh(new T.BoxGeometry(pitch*.78,.001,.005),
   new T.MeshStandardMaterial({color:metal,roughness:.27,metalness:.43}),count);
 holder.add(pads);
 const center=i=>(i-(count-1)/2)*pitch;
 for(let i=0;i<count;i++)pads.setMatrixAt(i,new T.Matrix4().makeTranslation(center(i),.0125,.054));
 box(frame,.151,.006,.012,0,.015,.104,metal,.6);
 const carriage=new T.Group();frame.add(carriage);carriage.name='Multiplexed contact carriage';
 box(carriage,.025,.018,.017,0,.020,.104,shell);
 box(carriage,.005,.063,.005,0,.045,.104,metal);
 const head=new T.Group();carriage.add(head);
 box(head,.017,.010,.040,0,0,.089,shell);
 box(head,.008,.016,.008,0,-.003,.073,metal);
 const tip=box(head,.0018,.018,.0018,0,-.016,.073,cream);
 const lamp=box(head,.011,.005,.005,0,.001,.110,metal);
 lamp.material.emissive.setHex(0x794812);
 let last='',closed=0,x=0;
 return function update(s,dt=1/72){
   const a=s.physics,{k,val}=setting(line,s);
   const key=[a.channel,a.knob,a.freq,a.load,a.down,val,s.locked,s.running,s.history.length].join(':');
   if(last!==key){
     last=key;
     for(const [id,value] of Object.entries({param:a.knob,trim:(val-k.nominal)/k.step,channel:a.channel-1,frequency:a.freq-4,inputLoad:a.load})){
       rings[id].rotation.z=-value*.56;
     }
     if(a.down){
       const m=forecast(line,s),row=m.channels[a.channel-1];
       lamp.material.emissive.setHex(row.open||row.area===0||row.detail?.referenceLost?0xe33519:row.flags.length||m.net.adj[a.channel-1].length?0xd67912:0x19ca94);
     }else lamp.material.emissive.setHex(0x794812);
   }
   const drag=Math.min(1,Math.abs(api.travel('contactTest')??0)*1.6);
   const target=center((a.channel-1)%count);
   // Spring retracts before moving laterally, then compresses at contact.
   const active=s.locked&&!s.running&&(a.down?1-drag:drag);
   const contact=Math.abs(x-target)<.00015?active:0;
   closed+=(contact-closed)*(1-Math.exp(-22*dt));
   if(closed<.15)x+=(target-x)*(1-Math.exp(-28*dt));
   carriage.position.x=x;head.position.y=.076-.023*closed;
   tip.position.y=-.016+Math.max(0,closed-.87)*.003/.13;
   lever.rotation.x=-.59+1.18*(a.down?1-drag:drag);
 };
}
