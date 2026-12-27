// Original explanatory geometry in arbitrary drawing units. These meshes do
// not supply dimensions, trajectories or stimulation parameters to the lab.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = T.Vector3;
const pi = Math.PI;
type Finish = T.MeshStandardMaterial;
type Study = {
  group: T.Group;
  camera: T.Vector3;
  size: [number, number];
  center: T.Vector3;
  adjust: (n: number) => T.Vector3[];
};
function surface(color: number, metalness = .15, roughness = .54) {
  return new T.MeshStandardMaterial({color, metalness, roughness, side:T.DoubleSide});
}
function add(g:T.Group, geo:T.BufferGeometry, mat:Finish, x=0,y=0,z=0) {
  const mesh=new T.Mesh(geo,mat);
  mesh.position.set(x,y,z);
  g.add(mesh);
  return mesh;
}
function box(g:T.Group,m:Finish,x:number,y:number,z:number,w:number,h:number,d:number) {
  return add(g,new T.BoxGeometry(w,h,d),m,x,y,z);
}
function rim(g:T.Group,m:Finish,y:number,r:number,w:number) {
  add(g,new T.TorusGeometry(r,w,8,96),m,0,y).rotation.x=pi/2;
}
function disk(g:T.Group,m:Finish,y:number,r:number,h:number) {
  add(g,new T.CylinderGeometry(r,r,h,96),m,0,y);
}
function tube(g:T.Group,m:Finish,pts:T.Vector3[],r:number,n=24) {
  add(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,7),m);
}
function grid(n:number,k:number,point:(i:number,j:number)=>T.Vector3) {
  const verts:number[]=[],idx:number[]=[],uv:number[]=[];
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
    const a=j*(n+1)+i;
    verts.push(...point(i/n,j/k).toArray());
    uv.push(i/n,j/k);
    if(i<n&&j<k)idx.push(a,a+1,a+n+1,a+n+1,a+1,a+n+2);
  }
  const q=new T.BufferGeometry();
  q.setIndex(idx);
  q.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  q.computeVertexNormals();
  return q;
}
// Combine repeated geometry by finish. Dynamic layers stay separate.
function bake(g:T.Group) {
  const groups=new Map<Finish,T.BufferGeometry[]>();
  for(const item of [...g.children]) {
    if(!(item instanceof T.Mesh))continue;
    item.updateMatrix();
    const q=item.geometry.index?item.geometry.toNonIndexed():item.geometry;
    q.applyMatrix4(item.matrix);
    q.deleteAttribute('uv');
    if(!groups.has(item.material))groups.set(item.material,[]);
    groups.get(item.material)!.push(q);
    if(q!==item.geometry)item.geometry.dispose();
    g.remove(item);
  }
  for(const [m,geos] of groups) {
    add(g,mergeGeometries(geos),m);
    geos.forEach(q=>q.dispose());
  }
}

const silver=()=>surface(0xc6c8c1,.8,.34);
const gold=()=>surface(0xd09c48,.72,.32);
const slate=()=>surface(0x2b393c,.55,.38);

// A local transverse section. Two independently contoured curves define
// the pial boundary and the gray/white transition around the central fold.
function cortex():Study {
  const group=new T.Group(), brain=new T.Group(), vessels=new T.Group(), device=new T.Group();
  group.add(brain,vessels,device);
  const clip=new T.Plane(new V(0,0,-1),0);
  function cut(m:Finish) {m.clippingPlanes=[clip];return m;}
  const outer=[[-12,1.7],[-11,2.3],[-9.3,2.4],[-8.4,1.2],[-8.3,-.8],[-7.9,-1.3],[-7.6,-.65],[-7.55,1.35],[-6.8,2.55],[-5.6,3.16],[-3.7,3.26],[-2,2.8],[-1,1.65],[-.73,-.4],[-.44,-2.45],[-.88,-4.74],[-.72,-5.84],[-.1,-6.26],[.51,-5.78],[.48,-4.1],[.9,-2.6],[.63,-.8],[.81,1.3],[1.9,2.87],[3.52,3.37],[5.25,3.32],[6.63,2.6],[7.35,1.35],[7.55,-.45],[7.86,-1.15],[8.22,-.66],[8.27,1.15],[9.51,2.20],[10.7,2.32],[12,1.72]];
  const inner=[[-12,-.35],[-11,.17],[-10.7,.05],[-10.40,-.72],[-10,-2.1],[-8,-3.35],[-6.04,-2.4],[-5.27,-.71],[-5,.13],[-4.6,.71],[-4,.94],[-3.51,.79],[-3.13,.23],[-2.87,-.98],[-2.74,-2.23],[-3,-4.46],[-2.44,-7.15],[-.14,-8.21],[1.97,-7.12],[2.59,-4.65],[3.14,-2.9],[2.87,-1.13],[2.97,.32],[3.67,1.06],[4.35,1.17],[5.03,.88],[5.32,.24],[5.39,-.34],[5.85,-1.95],[7.66,-3.25],[9.79,-2.18],[10.21,-.68],[10.58,-.08],[11,.17],[12,-.42]];
  const spline=(rows:number[][])=>new T.CatmullRomCurve3(rows.map(([x,y])=>new V(x,y,0)),false,'catmullrom',.42);
  const pia=spline(outer),white=spline(inner);
  const sample=(t:number,u:number)=>pia.getPoint(t).lerp(white.getPoint(t),u);
  const rear=-6,front=4.4,floor=-10.18,N=(outer.length-1)*8;
  function warp(p:T.Vector3,z:number) {
    const r=T.MathUtils.smoothstep(p.y,floor,0);
    const x=p.x;
    p.x+=r*(.084*z+.2*Math.sin(.55*z+.25*x));
    p.y+=r*(.24*Math.sin(.93*z+.52*x)+.09*Math.cos(.55*z-.85*x));
    p.z=z;
    return p;
  }
  // Slight depth-dependent shading puts the sulci behind the crowns.
  const piaMesh=grid(N,42,(t,d)=>warp(sample(t,0),T.MathUtils.lerp(rear,front,d)));
  const rgb:number[]=[];
  const coord=piaMesh.getAttribute('position');
  for(let i=0;i<coord.count;i++){
    const [x,y,z]=[coord.getX(i),coord.getY(i),coord.getZ(i)];
    const grain=.014*Math.cos(6*x+5*z)+.018*Math.sin(5*x-3*z);
    rgb.push(...new T.Color(0xdfad99).multiplyScalar(.51+.5*T.MathUtils.smoothstep(y,-2.8,3)+grain).toArray());
  }
  piaMesh.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const skin=cut(surface(0xffffff,.025,.54));skin.vertexColors=true;
  add(brain,piaMesh,skin);
  const wm=surface(0xe6ca9e,.015,.79);
  const side=cut(wm.clone());
  // Short association fibers and radiating bundles on the two section faces.
  // Paint in drawing coordinates so the fiber field deforms with the tissue.
  const paper=document.createElement('canvas');
  paper.width=1024;
  paper.height=512;
  const ink=paper.getContext('2d')!;
  ink.fillStyle='#fff';
  ink.fillRect(0,0,paper.width,paper.height);
  ink.setTransform(1024/24,0,0,-512/12,512,64);
  let state=83;
  const rnd=()=>((state=state*16807%2147483647)/2147483647);
  ink.strokeStyle='rgba(123,77,34,.125)';
  for(const sign of [-1,1]){
    for(let i=0;i<230;i++){
      const x=rnd()*5, y=rnd()*1.7;
      ink.lineWidth=.008+.022*rnd();
      ink.beginPath();
      ink.moveTo(sign*(x+2.3*y),-10.5);
      ink.bezierCurveTo(sign*(4+x*.68),-7+y,sign*(3.2+x*.39),-3.5+y,sign*(2.45+x*.68),1.4);
      ink.stroke();
    }
    for(let i=0;i<148;i++){
      const r=2.1+rnd()*3.9;
      ink.lineWidth=.008+.022*rnd();
      ink.beginPath();
      ink.moveTo(sign*(8-r*.62),.15+rnd());
      ink.bezierCurveTo(sign*(7-r*.5),-r*1.58,sign*(9+r*.73),-r*1.5,sign*(8+r*.85),1.32);
      ink.stroke();
    }
  }
  for(let i=0;i<112;i++){
    const r=rnd()*3.8;
    ink.lineWidth=.008+.022*rnd();
    ink.beginPath();
    ink.moveTo(-3.6-r*.57,-1-rnd()*2.5);
    ink.bezierCurveTo(-4-r,-10-r,3.97+r,-10-r,3.5+r*.43,-1-rnd()*2.5);
    ink.stroke();
  }
  wm.map=new T.CanvasTexture(paper);
  wm.map.colorSpace=T.SRGBColorSpace;
  for(const s of [0,1]){
    add(brain,grid(1,42,(t,j)=>{
      const p=sample(s,1);
      p.y=T.MathUtils.lerp(p.y,floor,t);
      return warp(p,T.MathUtils.lerp(rear,front,j));
    }),side);
  }
  add(brain,new T.PlaneGeometry(24,front-rear).rotateX(-pi/2),side,0,floor,(front+rear)/2);
  const layers=[0,.026,.14,.35,.38,.50,.556,.67,.86,.97,1];
  const shades=[0x955042,0xe5ae92,0xd3927b,0xcc866d,0xc8806c,0xf0c8a3,0xc78770,0xd49479,0xd69f80,0xe2b693];
  const finishes=shades.map(c=>surface(c,.01,.88));
  // Clip the surface and vessels and move the section face to the exact same plane.
  const movers:((z:number)=>void)[]=[];
  function section(z:number, movable:boolean){
    const cap=new T.Group();brain.add(cap);
    const fill=new T.Shape();
    fill.moveTo(-12,floor);
    for(let i=0;i<=N;i++){const p=sample(i/N,1);fill.lineTo(p.x,p.y);}
    fill.lineTo(12,floor);fill.closePath();
    const geo=new T.ShapeGeometry(fill);
    const uv=geo.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/24+.5,(uv.getY(i)+10.5)/12);
    add(cap,geo,wm);
    for(let i=0;i<finishes.length;i++){
      add(cap,grid(N,1,(t,v)=>sample(t,layers[i+v])),finishes[i]);
      if(!movable)for(const end of [0,1])add(brain,grid(1,42,(v,j)=>warp(sample(end,layers[i+v]),T.MathUtils.lerp(rear,front,j))),cut(finishes[i].clone()));
    }
    for(const mesh of cap.children as T.Mesh[]){
      const attr=mesh.geometry.getAttribute('position');
      const original=Array.from({length:attr.count},(_,i)=>new V(attr.getX(i),attr.getY(i),0));
      const place=(d:number)=>{
        original.forEach((p,i)=>{const q=warp(p.clone(),d);attr.setXYZ(i,q.x,q.y,q.z);});
        attr.needsUpdate=true;
        mesh.geometry.computeBoundingSphere();
      };
      place(z);
      if(movable)movers.push(place);
    }
  }
  section(rear,false);section(0,true);
  // Surface arterioles follow the pial contour, including at the lips of the fold.
  const red=cut(surface(0x9c3028,.09,.5)),vein=cut(surface(0x6b4550,.08,.51));
  for(const [index,base] of [1.1,8.87,11.28,23.38,26.03,32.64].entries()) {
    const trunk=nearest(base);
    function nearest(a:number){return (z:number)=>a+.51*Math.sin(z*.69+base)+.14*Math.sin(z*1.8+index);}
    const vesselPoint=(p:number,z:number)=>warp(sample(T.MathUtils.clamp(p/(outer.length-1),0,1),-.016),z);
    const m=index%3===0?vein:red;
    tube(vessels,m,Array.from({length:33},(_,k)=>{const z=rear+(front-rear)*k/32;return vesselPoint(trunk(z),z);}),.068,72);
    for(let branch=0;branch<8;branch++){
      const sign=branch%2?1:-1, z0=rear+1.18*branch+.55;
      for(let split=0;split<3;split++){
        const path:T.Vector3[]=[];
        for(let j=0;j<=11;j++){
          const t=j/11*(split ? .48:1)+(split ? .52:0);
          const z=z0+t*1.44+.065*Math.sin(t*13)+ (split===1 ? .49:split===2?-.77:0)*j/11;
          const p=trunk(z0)+sign*(t*(1.56+.43*Math.sin(branch))+.12*Math.sin(t*7)+(split ? .4:0)*j/11);
          if(z<=front&&p>=0&&p<outer.length-1)path.push(vesselPoint(p,z));
        }
        if(path.length>1)tube(vessels,m,path,split ? .013:.031,16);
      }
    }
  }
  bake(vessels);
  // Illustrative carrier with a central silicon tile under a clear window.
  const dark=slate(),pins=gold(),steel=silver(),base=surface(0x546461,.51,.46);
  const housing=new T.Group();
  device.add(housing);housing.position.set(0,7.55,-.86);
  disk(housing,dark,0,4.5,.81);
  disk(housing,base,.44,4.4,.12);
  rim(housing,steel,.49,4.48,.17);
  rim(housing,steel,-.39,4.42,.145);
  rim(housing,pins,.64,4.26,.05);
  box(housing,dark,0,.69,0,4.15,.38,3.45);
  box(housing,steel,0,.90,0,3.97,.05,3.27);
  for(const x of [-1,1])for(const z of [-1,1]){
    box(housing,dark,x*1,.96,z*.82,1.91,.06,1.56);
    for(let i=0;i<18;i++){
      box(housing,pins,x*(.14+.10*i),.585,z*2.4,.042,.08,1.3);
      box(housing,pins,x*2.69,.585,z*(.12+.086*i),1.4,.08,.04);
    }
  }
  for(let i=0;i<80;i++){
    const a=i*2*pi/80;
    box(housing,steel,3.87*Math.sin(a),.62,3.87*Math.cos(a),.15,.17,.28).rotation.y=a;
  }
  const lid=surface(0xbed8de,.09,.18);lid.transparent=true;lid.opacity=.28;lid.depthWrite=false;
  disk(housing,lid,.88,4.54,.57);
  rim(housing,steel,1.15,4.52,.071);
  const film=surface(0x9a6117,.46,.41),line=surface(0xffc557,.42,.39);
  box(device,dark,0,6.99,-.6,6.1,.44,3.8);
  for(let row=0;row<3;row++){
    const z=.1-row*1.44;
    for(const [i,x] of [-5,-3.88,-2.29,-1.68,1.74,2.38,3.88,5.04].entries()){
      const start=(i-3.5)*.77;
      const end=Math.abs(x)<2 ? -5.35 : Math.abs(x)<3 ? -1.88 : 1.53;
      const track=new T.CatmullRomCurve3([new V(start,6.88,z),new V(start*1.12,6.03,z+.15),
        new V(x*.98,4.94,z-.12),new V(x,3.54,z),new V(x+.11,2.25,z),new V(x,end,z)]);
      add(device,grid(2,52,(a,t)=>{
        const p=track.getPointAt(t);
        return p.add(new V((a-.5)*(.32-.146*t),0,Math.sin(pi*a)*.05));
      }),film);
      for(const side of [-.047,.047]){
        tube(device,line,Array.from({length:24},(_,j)=>track.getPointAt(j/23).add(new V(side,0,.052))),.022,40);
      }
      const count=Math.abs(x)>3 ? 3 : 5;
      for(let k=0;k<count;k++){
        const p=track.getPointAt(1-k*(count===3 ? .45 : .58)/track.getLength());
        box(device,pins,p.x,p.y,p.z+.05,.26,.35,.09);
        box(device,dark,p.x,p.y,p.z+.107,.185,.268,.045);
      }
    }
  }
  bake(housing);bake(device);
  return {group,camera:new V(8,11,37),center:new V(0,-.6,-.62),size:[28,24.6],adjust(n){
    const z=T.MathUtils.lerp(-3.6,4.4,n/100);
    clip.constant=z;
    movers.forEach(fn=>fn(z));
    return [new V(.2,8.55,.18),new V(-4.65,4.78,.16),warp(new V(1.66,-.19,0),z),warp(new V(7.31,-6,0),z)];
  }};
}

// A four-contact example. The openings are cut through the cover so the
// conductor and contact windows still align at zero separation.
function thread():Study {
  const group=new T.Group(),back=new T.Group(),conductors=new T.Group(),cover=new T.Group();
  group.add(back,conductors,cover);
  const amber=surface(0xc98a36,.12,.36),top=surface(0xdea652,.08,.31);
  top.transparent=true;top.opacity=.59;top.depthWrite=false;
  const pad=surface(0x42454b,.48,.55),metal=gold(),under=silver();
  const outline=()=>{
    const f=new T.Shape();
    f.moveTo(-11,-2.7);f.lineTo(7.3,-1.53);
    f.bezierCurveTo(8.5,-1.41,8.1,-1.98,9.6,-1.98);
    f.bezierCurveTo(12.42,-1.98,12.42,1.98,9.6,1.98);
    f.bezierCurveTo(8.1,1.98,8.5,1.41,7.3,1.53);
    f.lineTo(-11,2.7);f.closePath();
    const loop=new T.Path();
    loop.absellipse(9.7,0,1.19,.92,0,2*pi,true,0);
    f.holes.push(loop);
    return f;
  };
  function window(x:number,z:number,w:number,h:number,r:number,f=new T.Path()){
    f.moveTo(x-w+r,z-h);f.lineTo(x+w-r,z-h);f.quadraticCurveTo(x+w,z-h,x+w,z-h+r);
    f.lineTo(x+w,z+h-r);f.quadraticCurveTo(x+w,z+h,x+w-r,z+h);f.lineTo(x-w+r,z+h);
    f.quadraticCurveTo(x-w,z+h,x-w,z+h-r);f.lineTo(x-w,z-h+r);f.quadraticCurveTo(x-w,z-h,x-w+r,z-h);
    f.closePath();return f;
  }
  function sheet(g:T.Group,shape:T.Shape,depth:number,y:number,m:Finish){
    const q=new T.ExtrudeGeometry(shape,{depth,bevelSegments:3,bevelSize:.036,bevelThickness:.025,curveSegments:18});
    add(g,q.rotateX(-pi/2),m,0,y);
  }
  const opening=outline();
  sheet(back,outline(),.27,-.43,amber);
  for(let i=0;i<4;i++){
    const x=-7+i*4.35,sign=i%2?-1:1, z=sign*[.48,1.29,1.29,1.58][i];
    opening.holes.push(window(x,0,1.18,.95,.29));
    const trace=new T.Shape();
    trace.moveTo(-11,z-.079);trace.lineTo(x-2.59,z-.079);
    trace.lineTo(x-1.36,-.079);trace.lineTo(x,-.079);
    trace.lineTo(x,.079);trace.lineTo(x-1.42,.079);trace.lineTo(x-2.65,z+.079);trace.lineTo(-11,z+.079);
    trace.closePath();
    sheet(conductors,trace,.095,-.112,metal);
    const edge=window(x,0,1.34,1.11,.28,new T.Shape()) as T.Shape;
    sheet(conductors,edge,.119,-.133,under);
    const contact=window(x,0,1.11,.88,.25,new T.Shape()) as T.Shape;
    sheet(conductors,contact,.162,.038,pad);
    // A field of stipple catches the side light without assigning porosity.
    for(let j=0;j<14;j++){
      const z0=(j-6.5)*.119;
      box(conductors,pad,x,.2,z0,Math.abs(z0)>.7?1.8:2.08,.022,.045);
    }
  }
  sheet(cover,opening,.29,.023,top);
  bake(conductors);
  return {group,camera:new V(6,20,16),center:new V(.25,0,0),size:[25.9,15.55],adjust(n){
    cover.position.y=4.04*n/100;
    back.position.y=-cover.position.y;
    return [new V(-9,cover.position.y+.24,-1.56),new V(1.7,.19,0),new V(-5.3,-.04,-1.29),new V(10,back.position.y,1.46)];
  }};
}

function silicon():Study {
  const group=new T.Group(),carrier=new T.Group();
  group.add(carrier);
  const board=surface(0x2c4c44,.26,.46),ceramic=surface(0xc6baa3,.25,.55);
  const die=surface(0x202936,.55,.37),goldM=gold(),steel=silver();
  const inactive=surface(0x65645e,.4,.45);
  const litho=surface(0x47434e,.3,.42);
  box(carrier,ceramic,0,-1.17,0,24.2,.74,20.55);
  box(carrier,board,0,-.67,0,24.27,.36,20.59);
  box(carrier,steel,0,-.31,0,18.95,.32,15.8);
  box(carrier,die,0,.03,0,18.61,.46,15.54);
  for(const axis of [0,1]){
    const n=axis?36:44;
    const side=axis?9.02:7.53;
    for(const sign of [-1,1]){
      for(let i=0;i<n;i++){
        const u=(i-(n-1)/2)*.393;
        const p=(x:number,y:number,z:number)=>axis?new V(z*sign,y,x):new V(x,y,z*sign);
        const pad=p(u,.3,side);
        box(carrier,goldM,pad.x,pad.y,pad.z,.22,.07,.22);
        const lead=p(u*1.16,-.47,side+1.81);
        box(carrier,goldM,lead.x,lead.y,lead.z,axis ? .91:.21,.08,axis ? .21:.91);
        tube(carrier,goldM,[pad,p(u*1.012,.65,side+.52),p(u*1.1,.51,side+1.13),lead],.035,10);
      }
    }
  }
  const positions:T.Matrix4[]=[];
  for(const sx of [-1,1])for(const sz of [-1,1]){
    box(carrier,litho,sx*4.97,.29,sz*3.81,7.44,.056,6.55);
    for(let i=0;i<21;i++){
      for(let j=0;j<20;j++){
        const x=sx*(1.65+i*.334), z=sz*(.82+j*.315);
        positions.push(new T.Matrix4().makeTranslation(x,.365,z));
        box(carrier,inactive,x,.338,z,.3,.024,.25);
      }
    }
  }
  const hdr=surface(0x3dabc3,.6,.26);
  for(const sign of [-1,1])for(let i=0;i<8;i++){
    box(carrier,hdr,sign*(1.9+.92*i),.383,0,.67,.14,.69);
    for(let k=0;k<4;k++)box(carrier,steel,sign*(1.65+.92*i+.154*k),.461,0,.034,.027,.47);
  }
  box(carrier,steel,0,.426,0,2.69,.13,2.41);
  box(carrier,die,0,.578,0,2.42,.24,2.21);
  for(let j=0;j<6;j++)for(let i=0;i<8;i++)
    box(carrier,i<2?goldM:litho,-.99+i*.282,.735,-.87+j*.34,.196,.074,.26);
  for(const sign of [-1,1])for(let i=0;i<16;i++){
    const x=sign*(.34+.35*(i%3)),z=sign*(1.62+i*.335);
    box(carrier,steel,x,.364,z,.146,.062,.118);
    box(carrier,litho,0,.341,z,2.22,.048,.16);
  }
  bake(carrier);
  const sites=new T.InstancedMesh(new T.BoxGeometry(.286,.065,.243),surface(0xf7c36c,.6,.29),positions.length);
  positions.forEach((p,i)=>sites.setMatrixAt(i,p));
  sites.computeBoundingSphere();
  group.add(sites);
  return {group,camera:new V(8,30,19),center:new V(0,-.36,0),size:[33,26.35],adjust(n){
    sites.count=n;
    return [new V(-5,.35,-3.66),new V(5.55,.45,0),new V(0,.82,0),new V(6.6,.58,8.17)];
  }};
}

export function mountBlindsight(root:HTMLElement){
  const canvas=root.querySelector('canvas')!;
  const stage=canvas.parentElement!;
  const poster=root.querySelector<HTMLElement>('.bs-poster')!;
  const tabs=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-view]'));
  const pins=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-pin]'));
  const modes=Array.from(root.querySelectorAll<HTMLElement>('.bs-mode'));
  const labels=modes.map(m=>Array.from(m.querySelectorAll<HTMLButtonElement>('[data-part]')));
  const sliders=modes.map(m=>m.querySelector('input')!);
  const notes=modes.map(m=>m.querySelector<HTMLElement>('.bs-info')!);
  const original=notes.map(n=>n.textContent);
  const ui=root.querySelectorAll<HTMLElement>('.bs-markers, .bs-tools, .bs-instructions');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.localClippingEnabled=true;
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.79;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-16,16,13,-13,.02,220);
  const studio=new RoomEnvironment();
  const pmrem=new T.PMREMGenerator(renderer);
  const env=pmrem.fromScene(studio,0,.1,100,{size:64});
  scene.environment=env.texture;
  scene.environmentIntensity=.78;
  studio.dispose();
  pmrem.dispose();
  const light=new T.DirectionalLight(0xfff5ea,1.87);
  light.position.set(-4,7,3);
  const rimLight=new T.DirectionalLight(0xf2faff,1.14);
  rimLight.position.set(3,5,-5);
  scene.add(light,rimLight,new T.HemisphereLight(0xfff5df,0xb4a08b,.45));
  const orbit=new OrbitControls(camera,canvas);
  orbit.enablePan=false;
  orbit.rotateSpeed=.68;
  orbit.zoomSpeed=.7;
  orbit.minZoom=.6;
  orbit.maxZoom=5.2;
  let current=-1,selected=-1,markers:T.Vector3[]=[];
  const cache:Study[]=[];
  const build=[cortex,thread,silicon];
  let pending=0;
  function paint(){
    if(pending)return;
    pending=requestAnimationFrame(()=>{
      pending=0;
      renderer.render(scene,camera);
      const w=stage.clientWidth,h=stage.clientHeight;
      const used:[number,number][]=[];
      markers.forEach((point,i)=>{
        const p=point.clone().project(camera),x=(p.x+1)*w/2,y=(1-p.y)*h/2;
        const pin=pins[i];
        pin.hidden=x<12||x>w-12||y<12||y>h-12||used.some(([a,b])=>Math.hypot(x-a,y-b)<25);
        if(!pin.hidden)used.push([x,y]);
        pin.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px)';
      });
    });
  }
  function frame(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    const [a,b]=cache[current].size;
    const extent=Math.max(b,a*h/w);
    camera.top=extent/2;
    camera.bottom=-camera.top;
    camera.right=extent*w/(2*h);
    camera.left=-camera.right;
    camera.updateProjectionMatrix();
    paint();
  }
  function inspect(index:number){
    selected=index===selected?-1:index;
    labels[current].forEach((b,i)=>{
      const on=String(selected===i);
      b.setAttribute('aria-pressed',on);
      pins[i].setAttribute('aria-pressed',on);
      pins[i].setAttribute('aria-label',b.textContent!.trim().slice(1).trim());
    });
    notes[current].textContent=labels[current][selected]?.dataset.info??original[current];
  }
  function adjust(){
    const n=sliders[current].valueAsNumber;
    markers=cache[current].adjust(n);
    const display=current===2?n.toLocaleString('en-US')+' / 1,680':n+'%';
    modes[current].querySelector('output')!.value=display;
    sliders[current].setAttribute('aria-valuetext',display);
    paint();
  }
  function view(i:number){
    if(current>=0)cache[current].group.visible=false;
    if(!cache[i]){
      cache[i]=build[i]();
      scene.add(cache[i].group);
    }
    current=i;
    modes.forEach((m,j)=>{
      m.hidden=j!==i;
      tabs[j].setAttribute('aria-pressed',String(i===j));
    });
    canvas.setAttribute('aria-label',modes[i].dataset.description+' Use arrows to rotate, + and − to zoom, and Home to reset.');
    const study=cache[i];
    study.group.visible=true;
    orbit.target.copy(study.center);
    camera.position.copy(study.camera).add(study.center);
    camera.zoom=1;
    orbit.update();
    frame();adjust();inspect(-1);
  }
  function reset(){
    sliders[current].value=sliders[current].defaultValue;
    view(current);
  }
  function zoom(factor:number){
    camera.zoom=T.MathUtils.clamp(camera.zoom*factor,orbit.minZoom,orbit.maxZoom);
    camera.updateProjectionMatrix();
    paint();
  }
  const events=new AbortController(),opts={signal:events.signal};
  const watcher=new ResizeObserver(frame);
  function dispose(){
    events.abort();
    watcher.disconnect();
    cancelAnimationFrame(pending);
    orbit.removeEventListener('change',paint);
    orbit.dispose();
    const finishes=new Set<T.Material>();
    scene.traverse((q:T.Object3D)=>{
      if(q instanceof T.Mesh){
        finishes.add(q.material);
        q.geometry.dispose();
        if(q instanceof T.InstancedMesh)q.dispose();
      }
    });
    finishes.forEach(m=>{
      if(m instanceof T.MeshStandardMaterial)m.map?.dispose();
      m.dispose();
    });
    env.dispose();renderer.dispose();
  }
  function fallback(){
    poster.hidden=false;
    canvas.hidden=true;
    ui.forEach(e=>e.hidden=true);
    root.querySelector<HTMLElement>('[data-unavailable]')!.hidden=false;
    dispose();
  }
  tabs.forEach((b,i)=>b.addEventListener('click',()=>view(i),opts));
  pins.forEach((b,i)=>b.addEventListener('click',()=>inspect(i),opts));
  labels.forEach(keys=>keys.forEach((b,i)=>b.addEventListener('click',()=>inspect(i),opts)));
  sliders.forEach(s=>s.addEventListener('input',adjust,opts));
  root.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach(b=>b.addEventListener('click',()=>zoom(Number(b.dataset.zoom)),opts));
  root.querySelectorAll('[data-reset]').forEach(b=>b.addEventListener('click',reset,opts));
  canvas.addEventListener('keydown',event=>{
    const angle=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
    switch(event.key){
      case 'ArrowLeft': angle.theta-=.14;break;
      case 'ArrowRight': angle.theta+=.14;break;
      case 'ArrowDown': angle.phi+=.14;break;
      case 'ArrowUp': angle.phi-=.14;break;
      case '+': case '=': zoom(1.25);break;
      case '-': zoom(.8);break;
      case 'Home': event.preventDefault(); reset();return;
      default:return;
    }
    event.preventDefault();
    angle.makeSafe();
    camera.position.setFromSpherical(angle).add(orbit.target);
    orbit.update();
  },opts);
  canvas.addEventListener('webglcontextlost',fallback,opts);
  window.addEventListener('pagehide',event=>{if(!event.persisted)dispose()},opts);
  orbit.addEventListener('change',paint);
  poster.hidden=true;
  canvas.hidden=false;
  ui.forEach(e=>e.hidden=false);
  try{view(0);watcher.observe(stage);}catch{fallback();}
}
