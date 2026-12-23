// Surround the installed instrument with a single, reusable Palace bay.
// Only the scenery faces the landing. The table always follows the asset's
// measured footprint, even when navigation chooses an oblique viewpoint.
import * as T from 'three';

function canvasMap(w,h,paint){
  if(typeof document==='undefined')return null;
  const el=document.createElement('canvas');el.width=w;el.height=h;
  paint?.(el.getContext('2d'));
  const map=new T.CanvasTexture(el);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

function repeat(map,x,y){
  if(map){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(x,y);}
  return map;
}

// Low-resolution radiance for the frosted window ribs and two ceiling
// strips. Specular surfaces can reflect the room without a per-eye capture.
function reflections(){
  const w=256,h=128,rgba=new Uint16Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h;
    const pane=v>.58&&v<.80&&x%12>2;
    const light=v>.8&&v<.91&&Math.abs(u%.5-.25)<.11;
    const k=light?3.2:pane?1.4:v>.5?.15:.045;
    const i=(y*w+x)*4;
    rgba[i]=T.DataUtils.toHalfFloat(k*(pane?.77:1));
    rgba[i+1]=T.DataUtils.toHalfFloat(k);
    rgba[i+2]=T.DataUtils.toHalfFloat(k*(light?.81:1.09));
    rgba[i+3]=T.DataUtils.toHalfFloat(1);
  }
  const env=new T.DataTexture(rgba,w,h,T.RGBAFormat,T.HalfFloatType);
  env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;
  return env;
}

function tiles(c){
  c.fillStyle='#4c6262';c.fillRect(0,0,512,512);
  // Small stone chips provide scale without a shiny floor at headset height.
  for(let i=1;i<2700;i++){
    c.fillStyle=i%3?'#182c3019':'#bad2c727';
    c.fillRect(i*293.13%512,i*i*3.29%512,1+i%5,1+i%3);
  }
  c.fillStyle='#2a4243';c.fillRect(0,0,512,3);c.fillRect(0,0,3,512);
  c.fillStyle='#6d7d76';c.fillRect(3,3,509,1);c.fillRect(3,3,1,509);
}

// One mullioned bay repeated around the room. Backlit glass and the
// reflections on its flutes are baked once, with no shadow passes in XR.
function glassBay(c){
  const band=(top,bottom,colors)=>{
    const g=c.createLinearGradient(0,top,0,bottom);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    c.fillStyle=g;c.fillRect(0,top,768,bottom-top);
  };
  band(0,1800,['#193638','#376063','#132a32']);
  band(935,1280,['#225254','#386260','#335452','#1f3d3b']);
  band(1280,1800,['#122624','#284545','#1f3938']);
  for(let i=0;i<768;i+=64){
    c.fillStyle='#172e2e';c.fillRect(i,1280,3,520);
    c.fillStyle='#46615d';c.fillRect(i+3,1280,2,520);
  }
  c.save();
  c.beginPath();c.arc(384,455,336,Math.PI,2*Math.PI);c.lineTo(720,926);c.lineTo(48,926);c.closePath();
  c.lineWidth=34;c.strokeStyle='#172b2c';c.stroke();
  c.lineWidth=15;c.strokeStyle='#af8851';c.stroke();
  c.clip();
  band(118,928,['#f6e8c5','#c3dad0','#90bebb','#507475']);
  for(let x=48;x<720;x+=10){
    c.fillStyle='#ffffff21';c.fillRect(x,100,2,840);
    c.fillStyle='#204e511d';c.fillRect(x+5,100,3,840);
  }
  c.strokeStyle='#234548';c.lineWidth=12;
  c.beginPath();
  for(let i=1;i<6;i++){
    const a=i*Math.PI/6;
    c.moveTo(384,455);c.lineTo(384+344*Math.cos(a),455-344*Math.sin(a));
  }
  c.stroke();
  c.beginPath();c.arc(384,455,118,Math.PI,2*Math.PI);c.stroke();
  c.fillStyle='#264748';c.fillRect(0,448,768,16);c.fillRect(0,638,768,11);
  for(const x of [216,384,552])c.fillRect(x-6,450,12,490);
  c.restore();
}

function plaque(c,station,title){
  c.fillStyle='#143436';c.fillRect(0,0,1536,320);
  c.strokeStyle='#b6905a';c.lineWidth=3;c.strokeRect(17,17,1502,286);
  c.fillStyle='#e7bf79';
  for(const x of [40,1496])for(const y of [40,280]){
    c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill();
  }
  c.textAlign='center';c.textBaseline='middle';
  c.font='bold 42px system-ui, sans-serif';c.fillText('STATION',242,95);
  c.font='bold 100px monospace';c.fillText(station,242,208,354);
  c.fillRect(452,62,3,196);
  c.textAlign='left';c.fillStyle='#a3d6c8';c.font='bold 42px system-ui, sans-serif';
  c.fillText('CRYSTAL PALACE    /    FOUNDRY',520,92,910);
  c.fillStyle='#fff4d6';c.font='bold 102px Georgia, serif';c.fillText(title,516,208,938);
}

// Batch static trim by finish. The cart and instrument retain ownership
// of all interactive parts. No studio mesh participates in their ray tests.
function blocks(parent,unit,material,rows){
  const batch=new T.InstancedMesh(unit,material,rows.length);
  const m=new T.Matrix4();
  rows.forEach(([x,y,z,w,h,d],i)=>batch.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z)));
  parent.add(batch);
  return batch;
}

function makeCabinet(unit,metal,brass,green){
  // Unit width, height and depth. Upper surface is at y=0.
  const table=new T.Group();table.name='Instrument base cabinet';
  blocks(table,unit,metal,[
    [0,-.036,0,1,.056,1],[0,-.50,0,.954,.87,.90],[0,-.955,-.025,.91,.09,.79],
    [-.232,-.495,.465,.024,.026,.036],[.232,-.495,.465,.024,.026,.036]
  ]);
  blocks(table,unit,green,[
    [0,-.004,0,1,.008,1],[-.232,-.52,.457,.446,.772,.024],[.232,-.52,.457,.446,.772,.024]
  ]);
  const trim=[[0,-.039,.50,.994,.006,.004]];
  for(const sign of [-1,1]){
    trim.push([sign*.055,-.34,.484,.011,.16,.018]);
    for(let i=0;i<5;i++)trim.push([sign*.243,-.744-i*.019,.47,.218,.004,.002]);
  }
  blocks(table,unit,brass,trim);
  return table;
}

export function createProbeStudio(scene){
  const unit=new T.BoxGeometry(),plane=new T.PlaneGeometry();
  const metal=new T.MeshStandardMaterial({color:0x183335,metalness:.30,roughness:.39});
  const brass=new T.MeshStandardMaterial({color:0xc69355,metalness:.48,roughness:.38});
  const green=new T.MeshStandardMaterial({color:0x32605a,roughness:.58});
  const shell=new T.Group(),back=new T.Group(),base=new T.Group();
  shell.name='Foundry studio';back.name='Glazed Palace bay';base.name='Instrument footprint';
  scene.add(shell,base);shell.add(back);
  function surface(parent,mat,w,h,x,y,z,horizontal=false){
    const m=new T.Mesh(plane,mat);m.scale.set(w,h,1);m.position.set(x,y,z);
    if(horizontal)m.rotation.x=-Math.PI/2;
    parent.add(m);return m;
  }
  const floor=new T.MeshStandardMaterial({map:repeat(canvasMap(512,512,tiles),16,16),roughness:.72});
  surface(shell,floor,10,10,0,-.001,0,true);
  const panes=new T.MeshBasicMaterial({map:repeat(canvasMap(768,1800,glassBay),7,1),toneMapped:false});
  surface(back,panes,10.5,3.6,0,1.8,0);
  const posts=[[0,.047,.025,10.5,.094,.05],[0,1.03,.027,10.5,.070,.054],[0,1.74,.034,10.5,.065,.068]];
  const trim=[[0,1.052,.057,10.5,.009,.006],[0,1.706,.055,10.5,.012,.014]];
  for(let i=-3.5;i<=3.5;i++){
    posts.push([i*1.5,1.8,.028,.078,3.6,.056]);
    trim.push([i*1.5,1.5,.058,.009,.81,.008]);
  }
  blocks(back,unit,metal,posts);blocks(back,unit,brass,trim);
  blocks(shell,unit,metal,[[0,3.63,0,10,.06,10],[0,1.8,4.65,10,3.6,.1]]);
  for(const sign of [-1,1]){
    const side=surface(shell,panes,10.5,3.6,sign*4.75,1.8,0);
    side.rotation.y=-sign*Math.PI/2;
  }
  const sign=new T.Group();sign.name='Station identifier';back.add(sign);
  const ink=canvasMap(1536,320);
  blocks(sign,unit,brass,[[0,0,0,1.194,.262,.023]]);
  surface(sign,new T.MeshBasicMaterial({map:ink,toneMapped:false}),1.18,.246,0,0,.012);
  const table=makeCabinet(unit,metal,brass,green);base.add(table);
  const shadow=canvasMap(256,256,c=>{
    const g=c.createRadialGradient(128,128,28,128,128,128);
    g.addColorStop(0,'#081919e0');g.addColorStop(.68,'#08191984');g.addColorStop(1,'#08191900');
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const contact=surface(base,new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),1,1,0,.0003,0,true);
  contact.name='Footprint shadow';
  scene.background=new T.Color(0x254242);
  scene.environment=reflections();scene.environmentIntensity=.44;
  shell.add(new T.HemisphereLight(0xfff7e8,0xc5e1ed,1.42));
  for(const [color,intensity,x,y,z] of [[0xffedd0,1.84,-2,3,2.7],[0xb2e6ff,.94,2,2,-2]]){
    const lamp=new T.DirectionalLight(color,intensity);
    lamp.position.set(x,y,z);shell.add(lamp,lamp.target);
  }
  let last='';
  return (feet,row)=>{
    shell.visible=base.visible=!!row;
    if(!row)return;
    const [cx,cz,w,d,yaw,topY,baseY]=row,ground=feet.y||0;
    base.position.set(cx,baseY,cz);base.rotation.y=yaw;
    table.visible=baseY-ground>.1;
    const width=Math.max(1.28,w*2+.20),depth=Math.max(.63,d*2+.14);
    table.scale.set(width,baseY-ground,depth);
    // Keep the front edge close to the instrument even for shallow cases.
    table.position.z=d+.025-depth/2;
    contact.scale.set(Math.min(w*2.6,width),table.visible?2*d+.045:d*2.55,1);
    shell.position.set(cx,ground,cz);shell.rotation.y=feet.yaw;
    scene.environmentRotation.y=feet.yaw;
    const c=Math.abs(Math.cos(yaw-feet.yaw)),s=Math.abs(Math.sin(yaw-feet.yaw));
    back.position.z=-(w*s+d*c+.69);
    // Move the sign beside tall tools, keeping it above low ones.
    const tall=topY-ground>1.42,span=w*c+d*s,reach=w*s+d*c;
    const x=(span+.33)*(reach*2+1.53)/(.84+reach)+.12;
    sign.position.set(tall?Math.min(x,3.52):0,1.66,.085);
    const station=feet.station||'',title=feet.label||'Probe fabrication';
    if(ink&&last!==station+'|'+title){
      plaque(ink.image.getContext('2d'),station,title);ink.needsUpdate=true;
      last=station+'|'+title;
    }
  };
}
