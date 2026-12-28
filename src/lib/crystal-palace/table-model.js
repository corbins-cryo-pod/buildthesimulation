import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DoubleSide, DynamicDrawUsage,
  Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Quaternion, SRGBColorSpace, Vector2, Vector3
} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createPalaceFinishes} from './palace-finishes.js';
import {tableSurface} from './table-surfaces.js';
import {tableBayDepth} from './table-profiles.js';

const up=new Vector3(0,1,0), unit=new Vector3(1,1,1), identity=new Quaternion();
const v=(x,y,z)=>new Vector3(x,y,z);
const zAxis=[0,0,1], xAxis=[1,0,0], yAxis=[0,1,0];
const paint=(name,color,metalness,roughness,options={})=>
  new MeshStandardMaterial({name,color,metalness,roughness,...options});
function turned(profile) {
  return new LatheGeometry(profile.map(([r,h])=>new Vector2(r,h)),24);
}

// Actual constructor-owned known furniture motion receipt. It is not a
// geometry, immutable raw-buffer, collision or visible-scene certificate.
const referenceFurniture=new WeakMap();
export function observeTableReferenceEpoch(group){return referenceFurniture.get(group)?.receipt??null;}
export function createTableModel(layout) {
  const group=new Group();
  group.name='Crystal Palace | fitted steel worktables';
  const referenceState={receipt:Object.freeze({kind:'known-table-source-epoch'})};referenceFurniture.set(group,referenceState);
  const controls=[],occluders=[],heads=[],batches=new Map(),moving=[],staticTops=[],plaques=[];
  const finishes=createPalaceFinishes();
  const steel=paint('Directional satin stainless',0xd4d9d8,.87,.29);
  const bright=paint('Polished steel edges',0xc8ced0,.9,.19);
  const frame=paint('Deep olive enamel',0x565e51,.46,.33);
  const enamel=paint('Graphite-olive drawer enamel',0x747c6d,.43,.34);
  const sand=paint('Warm machine enamel',0xa49f8d,.39,.36);
  const charcoal=paint('Charcoal instrument enamel',0x4d5552,.42,.34);
  const ash=paint('Smoke bronze cabinet trim',0x95846b,.58,.32);
  const graphite=paint('Graphite lining',0x393c39,.21,.55);
  const brass=paint('Brushed brass hardware',0xb58e55,.77,.26);
  const glass=paint('Opal lamp lens',0xffe9c1,.05,.43,{emissive:0xffdd9a,emissiveIntensity:1.9});
  const proxyMaterial=new MeshBasicMaterial({visible:false});
  const box=new BoxGeometry(1,1,1), tube=new CylinderGeometry(1,1,1,12);
  const foot=new CylinderGeometry(1,1,1,10);
  const shade=turned([[.082,-.055],[.083,-.051],[.078,-.040],[.063,-.020],[.040,-.002],[.023,.004],[.018,.018]]);
  const lampBase=turned([[.001,0],[.074,0],[.076,.003],[.071,.014],[.059,.019],[.036,.022],[.001,.022]]);
  const lens=turned([[0,-.046],[.058,-.049],[.077,-.051],[.077,-.048],[0,-.043]]);
  glass.side=DoubleSide;
  const materials=[steel,bright,frame,enamel,sand,charcoal,ash,graphite,brass,glass,proxyMaterial];
  for(const m of [steel,bright])finishes.apply(m,'steel');
  for(const m of [frame,enamel,sand,charcoal])finishes.apply(m,'enamel');
  for(const m of [brass,ash])finishes.apply(m,'brass');
  const geometries=[box,tube,foot,shade,lampBase,lens],textures=[];
  const matrix=new Matrix4(),vector=new Vector3();
  const drivers=new Map();
  function shape(parent,geometry,material,position,scale,rotation=identity,hit=false) {
    const local=new Matrix4().compose(position,rotation,scale);
    const key=geometry.uuid+material.uuid;
    let batch=batches.get(key);
    if(!batch){
      batch={geometry,material,items:[]};
      batches.set(key,batch);
    }
    const driver=drivers.get(parent);
    const item={parent,local,batch,index:batch.items.length};
    batch.items.push(item);
    if(driver) driver.items.push(item);
    if(hit || driver){
      const proxy=new Mesh(geometry,proxyMaterial);
      proxy.matrixAutoUpdate=false;
      proxy.matrix.copy(local);
      parent.add(proxy);
      if(!driver)occluders.push(proxy);
    }
  }
  function block(p,m,x,y,z,w,h,d,occludes=false){
    shape(p,box,m,v(x,y,z),v(w,h,d),identity,occludes);
  }
  function rod(p,m,start,end,radius){
    const a=v(...start), b=v(...end), diff=b.clone().sub(a);
    shape(p,tube,m,a.add(b).multiplyScalar(.5),v(radius,diff.length(),radius),
      new Quaternion().setFromUnitVectors(up,diff.normalize()));
  }
  function joint(parent,id,key,label,axis,type,min,max,x,y,z) {
    const object=new Group();
    object.name=label;object.position.set(x,y,z);parent.add(object);
    controls.push({stationId:id,partId:key,label,type,axis,min,max,object});
    const driver={object,items:[],last:new Matrix4()};
    drivers.set(object,driver);moving.push(driver);
    return object;
  }
  function drawer(parent,m,id,{key,y,x,width,depth,height,tray=false,z=0,sign=1,travel=depth*.76,finish=enamel,style=''}) {
    const label=(tray?'Pull-out work shelf':height>.20?'Parts drawer':'Instrument drawer')+' · '+(m.stationId??m.id)
      +(sign<0?' · opposite aisle':'');
    const p=joint(parent,id,key,label,zAxis,'slide',0,travel,x,y,z);
    if(sign<0)p.rotation.y=Math.PI;
    p.userData.face=sign===1?'front':'rear';
    const f=depth*.5-.014;
    if(tray){
      block(p,steel,0,.014,0,width-.018,.026,depth-.035);
      block(p,graphite,0,.031,-.003,width-.052,.006,depth-.075);
    }else{
      block(p,steel,0,.011,0,width-.027,.018,depth-.04);
      for(const side of [-1,1])block(p,steel,side*(width/2-.019),height*.33,-.006,.012,height*.59,depth-.055);
      block(p,steel,0,height*.33,-f+.013,width-.03,height*.59,.012);
      if(height<.19)for(const part of [-.17,.17])block(p,steel,width*part,.029,.015,.005,.047,depth-.092);
    }
    block(p,tray?frame:finish,0,height*.5,f,width-.012,height-.006,.023);
    if(style==='cabinet'||style==='trestle'){
      block(p,style==='cabinet'?ash:graphite,0,height*.20,f+.013,width-.032,.009,.005);
    }
    const bar=Math.min(.112,width*.26),handleY=height*(tray?.5:.70);
    p.userData.grip=[0,handleY,f+.047];
    for(const side of [-1,1])block(p,bright,side*bar,handleY,f+.025,.014,.015,.040);
    block(p,bright,0,handleY,f+.047,bar*2+.013,.016,.013);
    if(!tray && width>.35){
      block(p,brass,width*.31,height*.32,f+.013,.058,.024,.003);
      block(p,graphite,width*.31,height*.32,f+.015,.049,.015,.0015);
    }
  }
  function cabinet(parent,m,id,x,width,depth){
    const z=(depth-Math.min(depth,.64))/2;
    depth=Math.min(depth,.64);
    const top=.801,bottom=.123;
    for(const side of [-1,1])block(parent,frame,x+side*(width/2-.012),(top+bottom)/2,z,.024,top-bottom,depth,true);
    block(parent,frame,x,(top+bottom)/2,z-depth/2+.011,width,top-bottom,.022,true);
    block(parent,frame,x,bottom,z,width,.028,depth,true);
    block(parent,graphite,x,.085,z-.013,width-.042,.065,depth-.045);
    let y=.142;
    for(const [i,h] of [.294,.196,.154].entries()){
      drawer(parent,m,id,{key:'drawer'+(i+1),y,x,z,width:width-.047,depth:depth-.024,height:h});
      y+=h+.007;
    }
  }
  // A center spine separates the opposing boxes. A drawer stays on its
  // own rails and can never travel through the facing bank when both are open.
  function fittedStorage(parent,table,m,id,width,depth){
    const access=m.storageAccess??{},style=table.profile.style;
    const front=access.front,rear=access.rear;
    const sides=[{sign:1,max:front},{sign:-1,max:rear}].filter(o=>o.max);
    if(!sides.length)return;
    const dual=sides.length===2;
    const cases={
      bridge:{span:.69,levels:[.168,.147],top:.80,finish:sand,base:false},
      scribe:{span:.64,levels:[.205,.161],top:.798,finish:sand,base:false},
      rail:{span:.78,levels:[.164,.137],top:.806,finish:charcoal,base:false},
      cabinet:{span:.63,levels:[.286,.197,.147],top:.807,finish:enamel,base:true},
      pedestal:{span:.73,levels:[.295,.231,.132],top:.805,finish:sand,base:true},
      trestle:{span:.83,levels:[.17,.132],top:.802,finish:charcoal,base:false},
    };
    const {span,levels,top,finish,base}=cases[style]??cases.bridge;
    const shellW=Math.min(.735,width*span),shellD=Math.max(.15,depth-.112),edge=shellD/2;
    const center=0,bottom=top-levels.reduce((n,h)=>n+h+.010,0);
    const stop=dual?.035:0;
    const splitD=dual?edge-stop:shellD-.028;
    const depthBox=Math.max(.10,splitD-.011);
    const oldIndex=Number.isFinite(Number((m.stationId??'').split('-')[1]))?
      Number(m.stationId.split('-')[0])*13+Number(m.stationId.split('-')[1]):m.index;
    const oldCabinet=m.cabinet||oldIndex%3===0||width>1.06;
    // Glides and recessed kick plates provide one grounded silhouette, with
    // open knee space under the elevated instrument banks.
    for(const x of [-shellW/2+.011,shellW/2-.011])block(parent,frame,x,(top+bottom)/2,center,.022,top-bottom,shellD,true);
    block(parent,frame,0,bottom-.009,center,shellW,.018,shellD,true);
    if(base){
      block(parent,graphite,0,Math.max(.07,bottom)*.50,0,shellW*.88,Math.max(.07,bottom)-.018,shellD*.76,true);
      block(parent,bright,0,.023,0,shellW*.86,.027,shellD*.73,true);
    }
    if(dual)block(parent,frame,0,(top+bottom)/2,0,shellW,top-bottom,.033,true);
    else block(parent,frame,0,(top+bottom)/2,-sides[0].sign*(edge-.015),shellW,top-bottom,.022,true);
    for(const {sign,max} of sides){
      const term=sign===1?'':'Rear';
      const z=sign*(edge-depthBox/2);
      let y=bottom+.012;
      for(const [i,height] of levels.entries()){
        // Preserve saved front joint names wherever that kind still exists.
        // Rear names never alias a front instance on the same station.
        const key=term ? 'drawerRear'+(i+1) : (i===0&&!oldCabinet?'workShelf':'drawer'+(i+1));
        drawer(parent,m,id,{key,y,x:0,z,sign,width:shellW-.046,depth:depthBox,height,
          travel:Math.min(max,depthBox*.78),finish,style});
        y+=height+.010;
      }
    }
  }
  function cubbies(parent,x,width,depth){
    // A shallow six-cell pigeonhole bank fits under the top; below it is knee space.
    const back=depth*.09,front=depth*.47,h=.245,cy=.685;
    block(parent,frame,x,cy,back,width,h,.011,true);
    for(const y of [cy-h/2,cy,cy+h/2])block(parent,enamel,x,y,(front+back)/2,width,.012,front-back,true);
    for(const fraction of [-.5,-1/6,1/6,.5])block(parent,enamel,x+width*fraction,cy,(front+back)/2,.012,h,front-back,true);
  }
  function lamp(parent,m,id,lx,lz){
    shape(parent,lampBase,brass,v(lx,.9,lz),unit);
    const swivel=joint(parent,id,'lampTurn','Task lamp swivel · '+(m.stationId??m.id),yAxis,'hinge',-.88,.88,lx,.922,lz);
    rod(swivel,brass,[0,0,0],[0,.111,0],.017);
    const elbow=joint(swivel,id,'lampArm','Lamp arm · '+(m.stationId??m.id),xAxis,'hinge',-.42,.46,0,.106,0);
    for(const x of [-.012,.012])rod(elbow,bright,[x,0,0],[x,.249,.064],.008);
    rod(elbow,brass,[-.028,0,0],[.028,0,0],.025);
    const boom=joint(elbow,id,'lampReach','Lamp reach · '+(m.stationId??m.id),xAxis,'hinge',-.52,.48,0,.249,.064);
    rod(boom,brass,[-.026,0,0],[.026,0,0],.023);
    for(const y of [-.009,.009])rod(boom,bright,[0,y,0],[0,y+.048,.218],.007);
    const head=joint(boom,id,'lampHead','Lamp shade · '+(m.stationId??m.id),xAxis,'hinge',-.63,.63,0,.048,.218);
    rod(head,brass,[-.016,0,0],[.016,0,0],.015);
    rod(head,brass,[0,-.038,0],[0,.004,0],.012);
    shape(head,shade,brass,v(0,-.045,0),unit);
    shape(head,lens,glass,v(0,-.045,0),unit);
    heads.push(head);
  }
  function module(table,m){
    const parent=new Group(), {width}=m;
    parent.rotation.y=m.yaw+(m.front===-1?Math.PI:0);
    const {offset,depth}=tableBayDepth(table,m,parent.rotation.y);
    parent.position.set(m.x+Math.sin(parent.rotation.y)*offset,0,m.z+Math.cos(parent.rotation.y)*offset);
    parent.name=(table.profile?.name??'Bench')+' · '+(m.stationId??m.id);
    parent.userData.tableId=table.id;
    group.add(parent);
    const id='prop-table-'+(m.stationId??m.id);
    const style=table.profile?.style;
    const edge=depth/2-.058,side=Math.max(.08,width/2-.04);
    // Welded rectangular tubing, rear stretcher and levelling glides.
    for(const x of [-side,side]){
      for(const z of [-edge,edge]){
        if(style==='trestle'||style==='pedestal'){
          const rise=style==='trestle'?.13:.04;
          const leanStyle=style==='trestle'?.072:.052;
          const legX=Math.sign(x)*Math.max(.028,Math.abs(x)-leanStyle);
          const footZ=Math.sign(z)*Math.max(.055,Math.abs(z)-.022);
          rod(parent,bright,[legX,.04,footZ],[x,.825,Math.sign(z)*(Math.abs(z)-rise)],style==='trestle'?.019:.021);
        }else block(parent,bright,x,.44,z,style==='rail'?.022:.031,.785,style==='bridge'?.04:.031);
        shape(parent,foot,graphite,v(x,.027,z),v(.024,.026,.024));
      }
      block(parent,bright,x,.159,0,.020,.023,2*edge);
    }
    if(style==='trestle'){
      block(parent,frame,0,.355,0,width-.069,.041,.029);
    }else if(!style||style==='rail'||style==='bridge')block(parent,bright,0,.16,-edge,width-.07,.025,.021);
    for(const z of [-edge,edge])block(parent,frame,0,.831,z,width-.065,.047,.027);
    if(m.supportOnly)return;
    // Tool IDs retain their cabinetry and saved joints if a footprint list is reordered.
    const [category,number]=(m.stationId??'').split('-').map(Number);
    const index=Number.isFinite(number) ? category*13+number : m.index;
    const bankWidth=Math.min(width*.56,.505), bankX=-(width-bankWidth)*.46;
    if(table.profile){
      fittedStorage(parent,table,m,id,width,depth);
    }else if(!m.cabinet && index%10===2){
      cubbies(parent,0,Math.min(width-.098,.70),depth-.035);
    }else if(m.cabinet || index%3===0 || width>1.06){
      cabinet(parent,m,id,bankX,bankWidth,depth-.084);
      if(width-bankWidth>.58){
        drawer(parent,m,id,{key:'workShelf',y:.735,x:bankX+width*.49,width:width-bankWidth-.09,
          depth:Math.min(.66,depth-.083),z:Math.max(0,(depth-.083-.66)/2),height:.065,tray:true});
      }
    }else{
      drawer(parent,m,id,{key:'workShelf',y:.725,x:0,width:Math.min(.82,width-.115),
        depth:Math.min(.66,depth-.088),z:Math.max(0,(depth-.088-.66)/2),height:.08,tray:true});
    }
    if(m.stationId) {
      plaques.push({parent,id:m.stationId,w:Math.min(.142,width*.18),x:side-.085,z:edge+.016});
    }
    if(m.lamp){
      parent.updateWorldMatrix(true,false);
      const local=parent.worldToLocal(v(m.lamp.x,.9,m.lamp.z));
      lamp(parent,m,id,local.x,local.z);
    }
  }
  for(const table of layout.tables){
    const geometry=tableSurface(table.polygon,table.row[5]);
    staticTops.push(geometry);
    const proxy=new Mesh(geometry,proxyMaterial);
    group.add(proxy);occluders.push(proxy);geometries.push(geometry);
    for(const m of table.modules)module(table,m);
  }
  if(staticTops.length){
    const g=mergeGeometries(staticTops),tops=new Mesh(g,steel);
    tops.name='Rolled stainless work surfaces'; tops.castShadow=tops.receiveShadow=true;
    group.add(tops);geometries.push(g);
  }
  group.updateMatrixWorld(true);
  // Compact engraved ID plates reuse a single atlas and single draw.
  if(plaques.length && typeof document!=='undefined'){
    const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=2**Math.ceil(Math.log2(Math.ceil(plaques.length/8)*32));
    const ctx=atlas.getContext('2d');
    if(ctx){
      const faces=[];
      plaques.forEach(({parent,id,x,z,w},i)=>{
        const col=i%8,row=Math.floor(i/8),u=col*128,y=row*32;
        ctx.fillStyle='#414943';ctx.fillRect(u,y,128,32);
        ctx.strokeStyle='#b8b6a3';ctx.strokeRect(u+2,y+2,124,28);
        ctx.fillStyle='#e1dccc';ctx.textAlign='center';ctx.font='bold 22px monospace';ctx.fillText(id,u+64,y+23);
        const g=new PlaneGeometry(w,.035),uv=g.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setXY(j,(u+2+124*uv.getX(j))/atlas.width,1-(y+2+28*(1-uv.getY(j)))/atlas.height);
        g.translate(x,.831,z).applyMatrix4(parent.matrixWorld);
        faces.push(g);
      });
      const map=new CanvasTexture(atlas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
      const mat=paint('Instrument ID plates',0xffffff,.36,.37,{map});
      const g=mergeGeometries(faces);faces.forEach(f=>f.dispose());
      group.add(new Mesh(g,mat));geometries.push(g);textures.push(map);materials.push(mat);
    }
  }
  for(const batch of batches.values()){
    const mesh=new InstancedMesh(batch.geometry,batch.material,batch.items.length);
    mesh.name=batch.material.name;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    batch.mesh=mesh;
    for(const item of batch.items)mesh.setMatrixAt(item.index,matrix.multiplyMatrices(item.parent.matrixWorld,item.local));
    mesh.computeBoundingSphere();
    // Full travel of any moving component is less than one metre.
    mesh.boundingSphere.radius+=1;
    group.add(mesh);
  }
  // Actual articulated lamp heads are the sources of the world-space task field.
  const lampPositions=heads.map((head,i)=>({id:'bench-lamp-'+i,x:0,y:0,z:0,dx:0,dy:-1,dz:0,power:3.4,range:2.8,angle:.93,penumbra:.64}));
  const origin=new Vector3(),direction=new Vector3();
  function updateLights(){
    let changed=false;
    for(const driver of moving){
      const {object,last,items}=driver;
      object.updateWorldMatrix(false,false);
      if(last.equals(object.matrixWorld))continue;
      last.copy(object.matrixWorld);
      for(const {batch,index,local} of items){
        batch.mesh.setMatrixAt(index,matrix.multiplyMatrices(last,local));
        batch.mesh.instanceMatrix.addUpdateRange(index*16,16);
        batch.mesh.instanceMatrix.needsUpdate=true;changed=true;
      }
    }
    if(changed)referenceState.receipt=Object.freeze({kind:'known-table-source-epoch'});
  }
  function lampSources(){
    for(let i=0;i<heads.length;i++){
      const head=heads[i],source=lampPositions[i];
      head.updateWorldMatrix(true,false);
      origin.set(0,-.099,0).applyMatrix4(head.matrixWorld);
      direction.set(0,-1,0).transformDirection(head.matrixWorld);
      Object.assign(source,{x:origin.x,y:origin.y,z:origin.z,dx:direction.x,dy:direction.y,dz:direction.z});
    }
    return lampPositions;
  }
  function setLampLevel(value){glass.emissiveIntensity=1.9*Math.max(0,Math.min(1,value));}
  function dispose(){
    referenceFurniture.delete(group);
    group.removeFromParent();
    finishes.dispose();
    for(const batch of batches.values())batch.mesh.dispose();
    for(const geometry of geometries)geometry.dispose();
    for(const texture of textures)texture.dispose();
    for(const material of materials)material.dispose();
  }
  return {group,controls,occluders,updateLights,lampSources,setLampLevel,dispose};
}
