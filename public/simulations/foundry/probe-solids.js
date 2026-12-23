/**
 * Frozen, magnified witnesses for the Palace's carrier. The caller owns the
 * returned geometry, instance buffers and materials. No WebGL context, external
 * loader, native engine or DOM required. Dimensions are fitted for viewing.
 * Stage numbers in the builders are counts of committed operations, so a
 * workpiece waiting at stop 0 never acquires an outgoing layer prematurely.
 */
import {artwork64D,source64D} from './cleanroom-64d-artwork.js';
import {makeDeviceProfiles} from './cleanroom-device-profiles-3d.js';
import {makeUtahWorkpiece} from './cleanroom-utah-3d.js';
import {makeRetinaWorkpiece} from './cleanroom-retinal-3d.js';

const tau=2*Math.PI;
const palette={
  silicon:[0x405771,.34],cut:[0x93aaba,.46],glass:[0x82dcd7,.12,.36],
  pi:[0xe5ab52,.12,.80],film:[0x7acad2,.10,.52],oxide:[0x5091a4,.21],
  resist:[0xb16eae,.18],gold:[0xffc34c,.54],pt:[0xe2eef5,.60],
  ir:[0x384687,.42],nano:[0x706d87,.39],carbon:[0x154956,.18,.77],
  pcb:[0x10675b,.12],case:[0x152735,.20],gate:[0x4fe8d7,.24],red:[0xe44c58,.32],
};

// Repeated geometry is grouped into instanced draws. Even the highest density
// arrays do not issue a draw call for each contact, post, or wire segment.
function tools(T,root){
  const materials=new Map(),batches=new Map(),axis=new T.Vector3(0,1,0);
  function mat(id){
    if(!materials.has(id)){
      const [color,metalness,opacity=1]=palette[id];
      const m=new T.MeshStandardMaterial({color,metalness,roughness:.40,opacity,
        transparent:opacity<1,depthWrite:opacity===1,side:T.DoubleSide});
      m.name=id;materials.set(id,m);
    }
    return materials.get(id);
  }
  function add(name,id,geometry){
    const m=new T.Mesh(geometry,mat(id));m.name=name;root.add(m);return m;
  }
  const temp=new T.Object3D(),v=new T.Vector3();
  function instance(type,name,id,x,y,z,w,h,d,q){
    const key=[name,id,type].join('/');
    if(!batches.has(key))batches.set(key,{name,id,type,matrices:[]});
    temp.position.set(x,y,z);temp.scale.set(w,h,d);
    if(q)temp.quaternion.copy(q);else temp.quaternion.identity();
    temp.updateMatrix();batches.get(key).matrices.push(temp.matrix.clone());
  }
  const box=(name,id,...a)=>instance('box',name,id,...a);
  const disk=(name,id,x,y,z,r,h)=>instance('disc',name,id,x,y,z,r,h,r);
  const post=(name,id,x,y,z,r,h)=>instance('post',name,id,x,y,z,r,h,r);
  const q=new T.Quaternion();
  function link(name,id,a,b,width,depth=width){
    v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const length=v.length();if(!length)return;
    q.setFromUnitVectors(axis,v.normalize());
    instance('box',name,id,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,width,length,depth,q);
  }
  function flush(){
    for(const {name,id,type,matrices} of batches.values()){
      const g=type==='box'?new T.BoxGeometry():new T.CylinderGeometry(type==='post'?.065:1,1,1,type==='post'?16:20);
      const m=new T.InstancedMesh(g,mat(id),matrices.length);m.name=name;
      matrices.forEach((a,i)=>m.setMatrixAt(i,a));
      m.computeBoundingBox();m.computeBoundingSphere();root.add(m);
    }
  }
  return {box,disk,post,link,add,mat,flush};
}

const profileSlugs=['time-4h-foundry','stentrode-foundry','self-closing-cuff-foundry','rolled-microchannels-foundry'];
const pvPhases=['soi','window','drie','fill','cmp','n-plus','p-plus','anneal','route','nitride','reopen','electrode','release'];
// Reproduce the original seven-center field from the Foundry photovoltaic
// engine's coupon(size). The nominal pixel width is measured across flats.
export function wangCoupon(size){
  const pitch=size+5,r=size/Math.sqrt(3);
  const pixels=Array.from({length:7},(_,i)=>{
    const a=(i-1)*tau/6,x=i?pitch*Math.cos(a):0,y=i?pitch*Math.sin(a):0;
    return {id:i?'N'+i:'C',x,y,poly:Array.from({length:6},(_,k)=>
      [x+r*Math.cos((k+.5)*tau/6),y+r*Math.sin((k+.5)*tau/6)])};
  });
  return {pixels,widthUm:size,activeDiameterUm:size/3.5,modelCenterDistanceUm:pitch,thicknessUm:30,outerGapUm:5};
}

function nativeSolid(T,root,{slug,branch,sites},n){
  const stage=n-1;
  let model,meta,source;
  if(slug==='utah-array-fabrication'){
    model=makeUtahWorkpiece(T);
    source='cleanroom-utah-3d.js · D00 Utah teaching reference';
    meta=model.update({stage:Math.min(4,stage),progress:1});
  }else if(slug==='retinal-photovoltaic-foundry'){
    model=makeRetinaWorkpiece(T);
    source='cleanroom-retinal-3d.js · Wang teaching coupon';
    const size=Number(String(branch).match(/280|140|70/)?.[0]??140);
    meta=model.update({profile:slug,phaseId:'pv-'+pvPhases[Math.min(12,stage)],branch:'wang',
      progress:1,dataset:{size,coupon:wangCoupon(size)}});
  }else{
    model=makeDeviceProfiles(T);
    source='cleanroom-device-profiles-3d.js · Foundry peripheral geometry';
    const cuff=slug==='self-closing-cuff-foundry';
    // The native playback reopens the cuff at the end of its cycle. Freeze
    // the maximum-wrap witness, so the flex and apertures remain inspectable.
    const progress=cuff&&stage===10?.69:1;
    const dataset={mode:branch,layout:sites===28||/28/.test(branch)?28:3};
    meta=model.update({profile:slug,branch,stage,progress,dataset});
  }
  if(!model.group.visible||!meta||meta.shape==='none'){
    model.dispose();return null;
  }
  // A static witness never needs the other process stages. Keep hidden
  // meshes out of the fit calculation and out of the carrier's pick volume.
  function prune(parent){
    for(const child of [...parent.children]){
      if(!child.visible)parent.remove(child);
      else prune(child);
    }
  }
  prune(model.group);root.add(model.group);
  return {fidelity:'foundry-reference',source,features:meta,
    limitations:meta.scaleNote||meta.profileSource||'Authored teaching solid. Tool geometry and placement are illustrative.'};
}

// Local reticle coordinates are in micrometers. Map +Zlayout to +Xdisplay,
// -Xlayout to +Zdisplay, matching the orientation in make64DFieldOverlay.
function reticle(T,{add,box,link},n){
  const A=artwork64D;
  function ring(vertices){
    const shape=new T.Shape();
    vertices.forEach(([x,z],i)=>i?shape.lineTo(z,x):shape.moveTo(z,x));
    shape.closePath();return shape;
  }
  function surface(name,color,polys,y){
    const geom=new T.ShapeGeometry(polys.map(ring));
    geom.rotateX(-Math.PI/2);geom.translate(0,y,0);add(name,color,geom);
  }
  if(n<12){
    const depth=n>=10?90:200;
    box('SOI field support','silicon',-2350,(n<8?-24:-64)-depth/2,-20,8060,depth,2160);
  }
  if(n<8)box('Selected field',n===3?'pt':n>=2?'oxide':'cut',-2350,-12,-20,7820,24,1990);
  else {
    const die=new T.ExtrudeGeometry(ring(A.outlineUm),{depth:64,bevelEnabled:false});
    die.rotateX(-Math.PI/2);die.translate(0,-64,0);add('64D · extracted die perimeter','silicon',die);
  }
  if(n>=4){
    surface('64 independent metal polygons · source layout',n>=5?'gold':'pt',A.metalPolysUm,4);
    if(n>=5){
      const cover=ring(A.outlineUm);
      const [dx,dz]=A.siteOpeningUm.map(x=>x/2);
      const sites=A.sitesUm.map(([x,z])=>[[x-dx,z-dz],[x+dx,z-dz],[x+dx,z+dz],[x-dx,z+dz]]);
      const openings=sites.concat(A.bondOpeningPolysUm);
      // On this field several bond pads meet the die edge. Use the exposed
      // source faces for the pad openings, avoiding edge-touching mesh holes.
      if(n>=7)cover.holes=sites.map(ring);
      const coat=new T.ShapeGeometry(cover);
      coat.rotateX(-Math.PI/2);coat.translate(0,9,0);add('Passivation · translucent routing view','film',coat);
      if(n===6)surface('Site and bond aperture mask','resist',openings,14);
      if(n>=7){
        surface('64 site faces · 10 µm squares',n>=16?'gold':'pt',sites,15);
        surface('64 bond faces · source outlines','pt',A.bondOpeningPolysUm,15);
      }
    }
  }
  if(n>=13){
    box('Cropped PCB · modeled die seat','pcb',-4510,-201,-20,4380,274,3070);
    for(const [x,z] of A.bondPadCentersUm){
      const side=x>0?-1:1;
      box('PCB landing fingers','gold',z,-54,side*1170,73,20,410);
      if(n>=14){
        // Endpoints are actual bond centers. Intermediate heights and outer
        // board fingers are illustrative, never used to infer a connector map.
        let last=[z,16,-x];
        for(let j=1;j<=10;j++){
          const t=j/10;
          const next=[z,16-60*t+243*Math.sin(t*Math.PI),-x*(1-t)+side*1170*t];
          link('64 die-to-board wire loops','gold',last,next,16);last=next;
        }
      }
    }
    if(n>=15)box('Clear bond encapsulant','glass',-4200,110,-20,3470,354,2500);
  }
  return {fidelity:'source-polygons',source:'cleanroom-64d-artwork.js',reticleSha256:source64D.reticleSha256,
    features:{nativeSiteCount:n>=7?64:0,metalPolygons:n>=4?64:0,bondCount:n>=14?64:0,carrierAttached:n<12},
    limitations:'Extracted short-field reticle and source contact centers. Buried traces shown through a translucent cover. Thickness, PCB crop and loops are illustrative. No continuity or yield inferred.'};
}

// Comparison figures use local teaching dimensions. Report capacity and drawn
// pads independently: multiple banks may address the same readout channels.
function neuropixels(T,{box,add},n,{slug,branch}){
  const comparison=slug==='neuropixels-family';
  const variants={
    np1:[1,960,384],np2s:[1,1280,384],np2m:[4,1280,384],ultra:[1,6144,384],
    nhp25:[1,2496,384],nhp45:[1,4416,384],quad:[4,1280,1536],nxt:[4,null,1536],opto:[1,960,384],
  };
  const key=comparison?(Object.hasOwn(variants,branch)?branch:'np2m'):'np1';
  const [shanks,count,channels]=variants[key];
  const length=key==='nhp25'?250:key==='nhp45'?450:100;
  const cols=key==='ultra'?8:2,colsShift=key==='np1'||key==='opto';
  const width=cols===8?6:3.6;
  const released=comparison||n>=16,sites=comparison||n>=12;
  if(!released){
    box('Selected CMOS field','silicon',27,-1.2,0,156,2.4,52);
    if(n>=2)for(let j=-1;j<=1;j+=2)
      box('Isolation boundaries',n<4?'resist':n===4?'cut':'oxide',-22,0,j*10,23,.22,1.3);
  }
  if(comparison||n>=6){
    box('CMOS die base','silicon',-18,.5,0,36,1,42);
    if(comparison||n>=8){
      for(let i=0;i<6;i++)box('Readout circuit blocks','oxide',-15,1.2,(i-2.5)*5.9,24,.42,4.55);
      for(let i=0;i<32;i++)box('Base pads · symbolic grouping','gold',-32,1.17,(i-15.5)*1.19,3.1,.28,.83);
    }
  }
  if(comparison||n>=10){
    for(let shank=0;shank<shanks;shank++){
      const z=(shank-(shanks-1)/2)*9.8;
      const outline=new T.Shape();
      outline.moveTo(0,-width/2);outline.lineTo(length-5,-width/2);outline.lineTo(length,0);
      outline.lineTo(length-5,width/2);outline.lineTo(0,width/2);outline.closePath();
      const blade=new T.ExtrudeGeometry(outline,{depth:.56,bevelEnabled:false});
      blade.rotateX(-Math.PI/2);blade.translate(0,.10,z);
      add('Shank '+(shank+1),!comparison&&n<14?'oxide':'silicon',blade);
      if(count)for(let k=0;k<count;k++){
        const row=Math.floor(k/cols),spacing=(length-6)*cols/count;
        const center=length-5.25-(row+.5)*spacing;
        const off=((k%cols)-(cols-1)/2)*(width/cols)+(colsShift?((row%2)-.5)*.56:0);
        const highlighted=comparison&&n>=2&&k<channels/shanks;
        box(sites?'Electrode sites · shank '+(shank+1):'Electrode mask',
          !sites?'resist':highlighted?'gate':'pt',center,.72,z+off,spacing*.70,.12,width/cols*.54);
      }
      if(key==='opto')for(let j=0;j<14;j++)for(let k of [-1,1])
        box('Optical emitter markers',k>0?'red':'gate',(j+1)*6.2,.79,z+k*1.56,.48,.18,.27);
    }
  }
  if(comparison||n>=18){
    box('Interface flex','pi',-49,-.32,0,29,.64,27);
    box('Reader socket','case',-62,.7,0,7,2,30);
    for(let i=0;i<20;i++)box('Flex conductor groups','gold',-47,.06,(i-9.5)*1.20,23,.12,.60);
  }
  return {fidelity:comparison?'capacity-comparison':'teaching-reconstruction',source:'Foundry Neuropixels profiles',
    features:{profile:key,shanks,nominalSites:count===null?null:count*shanks,channels,carrierAttached:!released},
    limitations:'Bank capacity and shank counts only. Width, marker sizes and grouping enlarged. No proprietary CMOS or switch matrix.'+
      (key==='nxt'?' Physical site coordinates unavailable.':'')};
}

function slant({box,post,disk},n,branch){
  const flat=branch==='flat',min=branch==='overview'?.50:.75;
  if(n<2)box('Silicon blank','silicon',0,.1,0,4,.2,4);
  else{
    for(let i=0;i<9;i++)for(let k=0;k<2;k++){
      const p=(i-4)*.4;
      if(n>=3)box('Rear glass kerfs','film',k?p:0,.088,k?0:p,k?.119:4,.175,k?4:.119);
    }
    for(let j=0;j<10;j++)for(let i=0;i<10;i++){
      const x=(i-4.5)*.4,z=(j-4.5)*.4;
      box('Isolated base blocks','silicon',x,.1,z,.28,.2,.28);
      if(n>=4){
        const h=flat?1.5:min+(1.50-min)*j/9;
        post('Modeled row gradient','cut',x,.2+h/2,z,.083,h);
        if(n>=6)disk('Terminal markers',(i===0||i===9)&&(j===0||j===9)?'case':'gold',x,.2+h,z,.018,.046);
      }
    }
  }
  return {fidelity:'geometry-comparison',source:'Foundry Utah vs Slant study envelope',
    features:{nominalSites:100,pitchUm:400,gradientMm:flat?[1.5,1.5]:[min,1.50],virtualOutputs:96},
    limitations:'Modeled linear interpolation and tip profile. Four corner markers distinguish virtual exclusions. No measured lead map.'};
}

function ecog({box,disk,link},n,branch){
  const rigid=branch!=='poly';
  if(n<12){
    const thickness=n>=11?.35:1.8;
    disk('Selected silicon support','silicon',0,-thickness/2,0,29,thickness);
  }
  if(n===2)box('Backside protection footprint','oxide',-16,.04,0,12,.12,25);
  if(n>=3){
    if(n<9)disk('Continuous PI',n===5||n===6?'gold':'pi',0,.06,0,26,.12);
    else {
      disk('Flexible electrode field','pi',10,.06,0,12,.12);
      for(const s of [1,-1])box('Split tail','pi',-5,.06,s*2.8,15,.12,4.6);
    }
    box('Retained silicon island','silicon',-16,-.46,0,12,.9,24);
    box('Bank landings',n>=4&&rigid?'oxide':'pi',-16,.10,0,12,.2,24);
  }
  if(n>=6){
    // Four 31-contact sectors and four independent paths to one shared disk.
    for(let bank=0;bank<4;bank++){
      const row=(bank-1.5)*5.6;
      for(let i=0;i<31;i++){
        const ring=i<4?0:i<10?1:i<19?2:3;
        const a=(bank+((i-[0,4,10,19][ring])+.5)/[4,6,9,12][ring])*tau/4;
        const r=3.05+ring*2.48;
        const x=10+r*Math.cos(a),z=r*Math.sin(a);
        disk('Recording faces','gold',x,.24,z,.405,.18);
        if(n>=7)link('Sector traces · grouped','gold',
          [x-1.66*Math.cos(a),.15,z-1.66*Math.sin(a)],[x,.15,z],.074);
      }
      if(n>=7){
        for(let p=0;p<32;p++){
          const x=-20+(p%16)*.505,z=row+(p<16?-1:1);
          box('Four banks of 32','gold',x,.34,z,.34,.27,1.15);
        }
        const trunk='Bank trunks · paths grouped';
        // Gather the outer banks on the island before crossing each PI strap.
        link(trunk,'gold',[-12.15,.31,row],[-10.35,.31,row/2],.20);
        link(trunk,'gold',[-10.35,.31,row/2],[1,.24,row/2],.20);
      }
      if(n>=13){
        box('Connector housings','case',-16,.96,row,9,1.6,2.9);
        box('Open connector slots','cut',-16,1.80,row,7.2,.24,.60);
        for(let j=0;j<16;j++)for(const side of [-1,1]){
          box('Bank spring contacts','gold',-16+(j-7.5)*.477,1.79,row+.81*side,.18,.13,.65);
        }
      }
    }
    if(n>=8&&n<10)disk('Closed cover','film',10,.46,0,12,.12);
    if(n>=9){
      const folded=n>=15;
      disk('Common reference','gold',folded?10:23.6,folded?-.16:.23,0,1.95,.23);
      if(!folded)box('Reference hinge','pi',21.8,.10,0,2,.14,2.4);
    }
    if(n>=14)box('Connector encapsulant','glass',-16,.48,0,10.4,.68,23);
  }
  return {fidelity:'teaching-reconstruction',source:'Foundry flex-rigid ECoG · '+(rigid?'Type C':'Type B'),
    features:{landing:rigid?'oxide':'PI',nominalSites:124,referenceNets:1,connectorPositions:128,carrierAttached:n<12},
    limitations:'Four 31-site sectors, split tail and shared folding reference. Layout, grouped trunks, bank positions and joint relief are illustrative.'};
}

// Instance one tile with a physical through-hole at the catalog diameter.
// Offset each site from the tile center so the opening remains unobstructed.
export function gridSpec(branch){
  return ({small:[32,32,1024,.15],narrow:[16,64,1024,.20],wide:[46,45,2048,1.8]})[branch]??[32,32,1024,1];
}
function ptnr(T,root,{box,disk,link,mat},n,branch){
  const [cols,rows,count,pitch]=gridSpec(branch);
  const w=rows,h=cols,holes=pitch===1||pitch===1.8;
  if(n<14)box('Glass panel excerpt','glass',0,-.42,0,w+7,.8,h+7);
  if(n>=3){
    if(n>=12&&holes){
      const cell=new T.Shape(),hole=new T.Path();
      cell.moveTo(-.5,-.5);cell.lineTo(.5,-.5);cell.lineTo(.5,.5);cell.lineTo(-.5,.5);cell.closePath();
      hole.absarc(0,0,.25,0,tau,true);cell.holes.push(hole);
      const g=new T.ExtrudeGeometry(cell,{depth:.11,curveSegments:8,bevelEnabled:false});
      g.rotateX(-Math.PI/2);g.translate(0,-.055,0);
      const web=new T.InstancedMesh(g,mat('film'),w*h),m=new T.Matrix4();
      web.name='Parylene web · through-apertures';
      for(let i=0;i<w;i++)for(let j=0;j<h;j++){
        web.setMatrixAt(i*h+j,m.makeTranslation(i-w/2+.5,0,j-h/2+.5));
      }
      root.add(web);
    }else box('Parylene film','film',0,0,0,w,.11,h);
    if(n>=4){
      box('Printed tail','film',-w/2-5.5,0,0,11,.11,h*.68);
      for(let i=0;i<16;i++){
        if(n<6&&i%2)continue;
        const z=(i-7.5)*h*.039;
        box('Split route buses',n===4?'resist':'gold',-w/2-5.5,.11,z,11,.09,h*.018);
        if(n>=5)link('Fanout · grouped','gold',[-w/2,.11,z],[-w/2+1.5,.11,z*1.53],.085);
      }
    }
  }
  if(n>=8){
    const material=n===8?'resist':n<15?'pt':'nano';
    for(let i=0;i<count;i++){
      const x=Math.floor(i/cols)-w/2+.12,z=i%cols-h/2+.12;
      disk('PtNR contacts',material,x,.136,z,.097,.14);
    }
    if(n===10||n===11)box('Site cover',n===10?'film':'oxide',0,.24,0,w,.06,h);
  }
  if(n>=16){
    box('Extender PCB','pcb',-w/2-13,-.46,0,8,.99,h*.88);
    if(n>=17)box('Reader interface','case',-w/2-16,.76,0,3,1.4,h*.91);
  }
  return {fidelity:branch==='wide'?'logical-index':'teaching-reconstruction',source:'Foundry PtNRGrid geometry presets',
    features:{nominalSites:count,rows,cols,pitchMm:pitch,carrierAttached:n<14},
    limitations:'Logical contact grid. The glass panel is cropped, contacts enlarged, hole shape schematic and routing grouped. No recovered pin map.'};
}

// Planar coordinates from the existing four-mask engine's buildRoutes. The
// stem is long relative to its width. Open rails and pads remain distinct even
// at high magnification. Only the joins and layer thickness are embellished.
export function meshSite(i,pop){
  const half=pop===16,j=half?i+8:i,rail=Math.floor(i/2),s=i%2?-1:1;
  const z=((pop/2-1)*.5-rail)*(half?270:142);
  return {j,s,x:500+(j*7%32)*2000/31,z,tip:z+s*24};
}
function meshElectronics({box,disk,link},n,{branch,sites}){
  const half=branch==='16'||branch==='half'||sites===16,pop=half?16:32;
  if(n<7)box('Si support','silicon',19200,-126,0,39300,220,3020);
  if(n>=2&&n<7)box('Sacrificial nickel','cut',19200,-9,0,39100,16,2740);
  if(n>=3){
    const pitch=half?270:142,height=(pop/2-1)*pitch;
    for(let k=0;k<pop/2;k++){
      const y=height/2-k*pitch;
      box('SU-8 rails','pi',3550,12,y,7100,24,36);
      if(k)for(let i=0;i<11;i++){
        const x=130+i*626;
        link('Open diagonal braces','pi',[x,12,y],[x+270,12,y+pitch],23);
      }
      const j=k+(half?4:0);
      link('Tapered stem supports','pi',[7100,12,y],[12600,12,-24-j*19],30);
    }
    box('Stem','pi',25400,12,-168,25600,24,328);
    box('Pad field','pi',30250,12,370,16100,24,1390);
  }
  if(n>=4)for(let i=0;i<pop;i++){
    const {j,s,x,z,tip}=meshSite(i,pop),trunk=-20-j*9.5,pad=22500+500*j;
    const path=[[x,tip],[x+10,z+s*3.85],[7100,z+s*3.85],[12600,trunk],[pad,trunk],[pad,46]];
    for(let k=1;k<path.length;k++){
      const [u,v]=path[k-1],[a,b]=path[k];
      link('Cr/Au paths','gold',[u,28,v],[a,28,b],4.3);
    }
    box('I/O fingers','gold',pad,32,550,400,16,1020);
    disk('Electrode support','pi',x,12,tip,46,24);
    if(n>=5)disk('Platinum faces','pt',x,45,tip,34,35);
  }
  if(n>=6)box('Stem insulation','film',25400,38,-168,25600,9,328);
  if(n>=8){
    box('Fixture edge','case',30250,24,1080,16100,240,385);
    for(let i=0;i<32;i++)box('32-position receiver','pt',22500+500*i,124,730,109,74,878);
  }
  return {fidelity:'teaching-reconstruction',source:'mesh-electronics/src/engine.js · buildRoutes',
    features:{populated:pop,terminalCount:32,carrierAttached:n<7},
    limitations:'Four-mask teaching path centers. Enlarged site, brace and thickness relief. Blank pins remain in the half-populated fixture.'};
}

function neurogrid({box,link},n,branch){
  const active=branch==='oect';
  if(n<6)box('Temporary support','silicon',0,-1.1,0,55,2.05,54);
  if(n>=2)box('Lower parylene','film',0,0,0,51,.23,active?24:51);
  if(n>=3&&active){
    for(const d of [-1,1]){
      box(d<0?'Source':'Drain','gold',10*d,.23,0,14,.23,15);
      box('Dry pads','gold',21*d,.23,0,8,.23,9);
      if(n>=5)box('Lead passivation','film',12*d,.54,0,14,.20,19);
    }
    if(n>=4)box('PEDOT:PSS channel · 6 by 15','ir',0,.43,0,9,.31,15);
    if(n>=6){
      box('Separate gate terminal','pt',0,8,-10,2,8,2);
      box('External gate arm','case',0,12,-14,3,2,10);
    }
  }else if(n>=3){
    for(let j=0;j<16;j++){
      const z=(j-7.5)*3;
      link('Conductor bundles','gold',[-25,.24,z],[23,.24,z],.16);
      for(let i=0;i<16;i++){
        const x=(i-7.5)*3;
        box('16 × 16 recording sites',n>=5?'ir':'gold',x,n>=5?.54:.28,z,1,.25,1);
      }
    }
    if(n>=4)box('Upper parylene','film',0,.414,0,51,.158,51);
  }
  return {fidelity:'teaching-reconstruction',source:'Foundry NeuroGrid and OECT bench',
    features:active?{transistors:1,channelUm:[6,15],dryTerminals:2}:{nominalSites:256,siteUm:[10,10],pitchUm:30},
    limitations:active?'Single channel and separate gate. Complete published array layout omitted.':'30 µm interpreted as pitch. Trunk lines show groups of routes, without continuity claims.'};
}

function graphene({box,disk},n,branch){
  const rigid=branch==='delft';
  if(rigid)box('Retained fused silica','glass',0,-1.5,0,48,3,30);
  else{
    if(n<10)box('Temporary silicon','silicon',0,-1.65,0,54,3,34);
    if(n>=2)box('Parylene substrate','film',0,-.08,0,48,.20,30);
  }
  if(rigid&&n>=2){
    box('Mo beneath inner lead','cut',1,.14,0,17,.15,1.7);
    if(n<11)disk('Mo at contact','cut',13,.14,0,4.90,.16);
    if(n===2)box('Rear registration marker','cut',-16,-3.10,0,2,.2,22);
  }
  if(n>=(rigid?6:3)){
    box('Outer metal pad','gold',-19,.18,0,9,.2,7);
    box('Metal routing','gold',-11,.18,0,8,.18,1.7);
  }
  const layers=rigid?Number(n>=4):Math.min(4,Math.max(0,n-3));
  for(let i=0;i<layers;i++){
    const y=.34+i*.11;
    box('Carbon path','carbon',2,y,0,20,.08,1.4);
    disk('Transparent face','carbon',13,y,0,5,.08);
  }
  if(rigid?n>=5&&n<10:n>=8&&n<11)disk('Sacrificial cap',rigid?'pt':'oxide',13,.81,0,5,.21);
  if(n>=(rigid?7:9))box('Route passivation','film',-3,.78,0,24,.14,6);
  if(n>=12){
    box(rigid?'Readout PCB':'Polyimide stiffener',rigid?'pcb':'pi',-26,-.62,0,11,1.0,18);
    box('External socket','case',-30,1,0,6,2,15);
    box('Readout tongue','gold',-24,.21,0,7,.31,2);
  }
  return {fidelity:'teaching-coupon',source:'Foundry graphene stack comparison',
    features:{modeledPaths:1,transfers:rigid?0:layers,retainedSilica:rigid,referenceSites:rigid?null:16},
    limitations:'One illustrative route and contact. Layer spacing and transparency exaggerated. The CLEAR source device has 16 sites.'};
}

function design({box}){
  box('Drawing support · no deposited material','case',0,0,0,42,1.25,27);
  for(const x of [-17,17])for(const z of [-10,10]){
    box('Display registration marks','gate',x,.75,z,3,.23,.32);
    box('Display registration marks','gate',x,.75,z,.32,.23,3);
  }
  for(let j=-2;j<=2;j++){
    box('Drawing guide','oxide',0,.75,j*2.7,30,.16,.12);
    box('Drawing guide','oxide',j*5,.75,0,.12,.16,17);
  }
  return {fidelity:'design-only',source:'Palace inspection support',features:{physicalArticle:false},
    limitations:'Registration guide. There is no fabricated output at this step.'};
}

export function makeProbeSolid(T,{slug,branch='',index=0,total=0,finished=false,label,sites}={}){
  const root=new T.Group(),article=new T.Group(),kit=tools(T,article);
  const n=finished&&total?total:Math.max(0,Math.min(total||index,Math.trunc(index)));
  let meta;
  if(n>0){
    if(profileSlugs.includes(slug)||slug==='utah-array-fabrication'||slug==='retinal-photovoltaic-foundry')
      meta=nativeSolid(T,article,{slug,branch,sites},n);
    else switch(slug){
      case 'masmanidis-64d-foundry':meta=reticle(T,kit,n);break;
      case 'neuropixels-foundry':
      case 'neuropixels-family':meta=neuropixels(T,kit,n,{slug,branch});break;
      case 'utah-slant-compare':meta=slant(kit,n,branch);break;
      case 'flex-rigid-ecog-foundry':meta=ecog(kit,n,branch);break;
      case 'ptnrgrid-foundry':meta=ptnr(T,article,kit,n,branch);break;
      case 'mesh-electronics-foundry':if(n>1)meta=meshElectronics(kit,n,{branch,sites});break;
      case 'neurogrid-oect-foundry':if(n>1)meta=neurogrid(kit,n,branch);break;
      case 'graphene-stack-compare':meta=graphene(kit,n,branch);break;
    }
  }
  if(!meta)meta=design(kit);
  kit.flush();root.add(article);
  // A single uniform magnification preserves the article's aspect ratio.
  const bbox=new T.Box3().setFromObject(article);
  const size=bbox.getSize(new T.Vector3());
  if(size.z>size.x*1.12){
    article.rotation.y=Math.PI/2;
    bbox.setFromObject(article);bbox.getSize(size);
  }
  const s=Math.min(.142/size.x,.074/size.y,.094/size.z);
  const mid=bbox.getCenter(new T.Vector3());
  article.scale.setScalar(s);article.position.set(-mid.x*s,-bbox.min.y*s,-mid.z*s);
  root.updateMatrixWorld(true);root.name=label||slug||'Inspection support';
  root.userData={slug,branch,index:n,total,finished:!!finished,magnified:true,...meta};
  return root;
}
