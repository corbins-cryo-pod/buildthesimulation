// Model recipes keyed by explicit configuration; all geometry is in mm,
// except ARC-IM which is a deliberately UNSCALED contact topology.
export function makeSpecial(T,r) {
 const g=new T.Group(), colors={body:0x826e57, shell:0xc4b395, film:0xaf905e, pt:0xdfd6c9, gold:0xdab575, silicon:0x686564, pzt:0xc3bba4, dark:0x54504b, glass:0xdfcabb};
 const mats={};const M=(k)=>mats[k]??=new T.MeshStandardMaterial({color:colors[k],roughness:['pt','gold'].includes(k)?.42:.60,metalness:['pt','gold'].includes(k)?.35:.13,side:T.DoubleSide,transparent:k==='glass',opacity:k==='glass'?.26:1,depthWrite:k!=='glass'});
 function A(k,geometry,m,x=0,y=0,z=0){const mesh=new T.Mesh(geometry,M(m));mesh.userData.registryPart=k;mesh.name=k;mesh.position.set(x,y,z);g.add(mesh);return mesh;}
 const box=(k,x,y,z,w,d,h,m)=>A(k,new T.BoxGeometry(w,d,h),m,x,y,z);
 const disk=(k,x,y,z,d,m)=>A(k,new T.CircleGeometry(d/2,32),m,x,y,z);
 const rod=(k,x,y,z,R,h,m)=>{const geo=new T.CylinderGeometry(R,R,h,48);geo.rotateX(Math.PI/2);return A(k,geo,m,x,y,z);};
 function rounded(w,l,a){const s=new T.Shape(),x=-w/2,y=-l/2;s.moveTo(x+a,y);s.lineTo(-x-a,y);s.quadraticCurveTo(-x,y,-x,y+a);s.lineTo(-x,-y-a);s.quadraticCurveTo(-x,-y,-x-a,-y);s.lineTo(x+a,-y);s.quadraticCurveTo(x,-y,x,-y-a);s.lineTo(x,y+a);s.quadraticCurveTo(x,y,x+a,y);return s;}
 const extr=(k,s,h,z,m)=>A(k,new T.ExtrudeGeometry(s,{depth:h,curveSegments:18,bevelEnabled:false}),m,0,0,z);
 const paddle=(w,l,t,corner)=>extr('carrier',rounded(w,l,corner),t,-t,'body');
 function tube(k,R,t,z,len,m,phi=0,span=Math.PI*2){
  const s=new T.Shape(),end=phi+span;if(span<Math.PI*2-.00001){s.absarc(0,0,R+t,phi,end,false);s.lineTo(R*Math.cos(end),R*Math.sin(end));s.absarc(0,0,R,end,phi,true);s.closePath();}
  else {s.absarc(0,0,R+t,0,Math.PI*2,false);const hole=new T.Path();hole.absarc(0,0,R,0,Math.PI*2,true);s.holes.push(hole);}return extr(k,s,len,z-len/2,m);
 }
 const pad=(k,x,y,z,w,h,m)=>A(k,new T.PlaneGeometry(w,h),m,x,y,z);
 if(r.kind==='octrode'){
  rod('carrier',0,0,26,.7,52,'body');for(let i=0;i<8;i++)tube('contacts',.7,.0001,1.5+i*7,3,'pt');
 }else if(r.kind==='inspire'||r.kind==='altius'){
  const insp=r.kind==='inspire',R=insp?1.5:3.75,L=insp?9.9:20;
  tube('carrier',R,insp?.32:.45,L/2,L,'shell',.33,5.5);
  const pos=insp?[2.5,4.95,7.4]:[6.5,13.5];for(const [i,z] of pos.entries()){
   tube(insp?(i===1?'middle':'outer'):'contacts',R-.007,.006,z,insp?1.1:1.6,'pt',insp?1.3:.55,insp?2.55:4.95);
  }
 }else if(r.kind==='revi'){
  // Long axis in Y; the two terminal segments have source diameters/lengths.
  const axis=(k,y,rad,l,m)=>{const mesh=rod(k,0,y,0,rad,l,m);mesh.rotation.x=Math.PI/2;return mesh;};
  axis('carrier',.5*(1.7-4),1.65,30-1.7-4,'shell').scale.y=1.75/1.65;axis('short',-15+.85,1.35,1.7,'pt');axis('long',15-2,1.35,4,'pt');
  const s=rounded(13,12,3.5);extr('wings',s,.40,-.2,'film'); // contiguous outward fixation flange
 }else if(r.kind==='arc'){
  paddle(5,14,.36,1.2);
  const rows=8,cols=2;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const x=(i-(cols-1)/2)*2,y=(j-(rows-1)/2)*1.6;
   pad('contacts',x,y,.0001,1.1,.95,'pt');
  }
 }else if(['ci1032','flex28','slimj'].includes(r.kind)){
  const ci=r.kind==='ci1032',f=r.kind==='flex28';
  const n=ci?22:f?12:16,p=ci?14/21:f?2.10:1.30,L=ci?14.6:f?28:20.8;
  const prox=ci?[.475,.50]:f?[.8,.8]:[.65,.70],apex=ci?[.35,.40]:f?[.5,.4]:[.45,.45];
  // Y is the length axis. Preserve elliptical transverse taper and place pads
  // on its curved surface; the flat pose is never used as an in-vivo geometry.
  const dims=y=>{const u=(y+L/2)/L;return [(prox[0]+(apex[0]-prox[0])*u)/2,(prox[1]+(apex[1]-prox[1])*u)/2];};
  const vertices=[],index=[];for(let j=0;j<=24;j++){const y=-L/2+L*j/24,[rx,rz]=dims(y);
   for(let i=0;i<=48;i++){const t=i*Math.PI/24;vertices.push(rx*Math.sin(t),y,rz*Math.cos(t));if(j&&i){const k=j*49+i;index.push(k-50,k-1,k,k-50,k,k-49);}}}
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(vertices,3));gg.setIndex(index);gg.computeVertexNormals();A('carrier',gg,'body');
  for(const y of [-L/2,L/2]){const [rx,rz]=dims(y),cap=A('carrier',new T.CircleGeometry(1,48),'body',0,y,0);cap.rotation.x=Math.PI/2;cap.scale.set(rx,rz,1);}
  function strip(k,y,ang,span,len){const vv=[],ii=[];for(let j=0;j<2;j++)for(let i=0;i<=16;i++){const yy=y+(j-.5)*len,[rx,rz]=dims(yy),t=ang+(i/16-.5)*span;vv.push((rx+.0002)*Math.sin(t),yy,(rz+.0002)*Math.cos(t));if(i&&j){const x=j*17+i;ii.push(x-18,x-1,x,x-18,x,x-17);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vv,3));g.setIndex(ii);g.computeVertexNormals();A(k,g,'pt');}
  for(let i=0;i<n;i++){const y=(i-(n-1)/2)*p;if(f&&i<7){strip('pairs',y,.70,1.05,.50);strip('pairs',y,-.70,1.05,.50);}
   else {let span=f?1.65:ci?1.6:1.5,len=f?.48:.44;if(ci){const [rx,rz]=dims(y);
    // Integrate the elliptical arc length at the contact center, then choose
    // width along Y for ~0.155 mm². Corner contour and taper stay illustrative.
    let arc=0;for(let j=0;j<64;j++){const a=((j+.5)/64-.5)*span;arc+=Math.hypot(rx*Math.cos(a),rz*Math.sin(a))*span/64;}len=.155/arc;}
    strip(f?'single':'contacts',y,0,span,len);}}
 }else if(r.kind==='stimdust'||r.kind==='net50'){
  const st=r.kind==='stimdust',w=st?.80:.05,l=st?1.9:.10,t=st?.10:.001;paddle(w,l,t,st?.07:.003);
  if(st){for(const y of [-.5,.5])pad('contacts',0,y,.00001,.55,.55,'gold');}else pad('contacts',0,0,.000001,.03,.03,'gold');
 }else if(r.kind==='edura'){
  paddle(3,25,.12,.6);for(const y of [-6,0,6])for(const x of y===0?[0]:[-.9,0,.9])disk('contacts',x,y,.00001,.3,'pt');
  // Open-roof window in a fluidic wall to make the hollow section inspectable.
  box('fluid',-.77,0,.025,.025,22,.05,'film');box('fluid',-.645,0,.025,.025,22,.05,'film');
 }else if(r.kind==='hybridfiber'){
  const L=.22;rod('optical',0,0,L/2,.1059/2,L,'pzt');
  // Leave fluid lumens and wire cut faces unobstructed at the section surface.
  const sh=new T.Shape();sh.absarc(0,0,.192,0,Math.PI*2,false);
  const holes=[[0,0,.1059/2]];
  for(let i=0;i<6;i++){const t=i*Math.PI/3,x=.112*Math.cos(t),y=.112*Math.sin(t),fluid=i%2===1,R=fluid?.1154/2:.080/2;holes.push([x,y,R]);
    if(fluid){const t=tube('fluid',.054/2,(.1154-.054)/2,L/2,L,'film');t.position.set(x,y,0);}
    else{rod('sleeves',x,y,L/2,R,L,'body');for(let j=0;j<7;j++){const th=j*Math.PI/3,dd=j===6?0:.022;rod('wires',x+dd*Math.cos(th),y+dd*Math.sin(th),L/2+.00002,.00475/2,L,'pt');}}
  }
  for(const [x,y,rad] of holes){const hole=new T.Path();hole.absarc(x,y,rad,0,2*Math.PI,true);sh.holes.push(hole);}extr('matrix',sh,L,0,'glass');
 }else if(r.kind==='laminate'){
  box('pzt',0,0,0,3,2,.25,'pzt');for(const z of [-.1365,.1365])box('metglas',0,0,z,3,2,.023,'pt');
 }else if(r.kind==='ultra'){
  const sh=new T.Shape();sh.moveTo(-.035,0);sh.lineTo(.035,0);sh.lineTo(.035,9.825);sh.lineTo(0,10);sh.lineTo(-.035,9.825);sh.closePath();const gp=new T.ExtrudeGeometry(sh,{depth:.024,bevelEnabled:false});gp.rotateX(Math.PI/2);gp.translate(0,.012,0);A('shank',gp,'silicon');
  const verts=[],ind=[];const sample=[];for(let j=0;j<768;j++)for(let i=0;i<8;i++){const x=(i-3.5)*.006,y=-.01201,z=9.80-j*.006,h=.0025,n=verts.length/3;verts.push(x-h,y,z-h,x+h,y,z-h,x+h,y,z+h,x-h,y,z+h);ind.push(n,n+1,n+2,n,n+2,n+3);
   if([0,170,380,640,767].includes(j)&&[0,3,7].includes(i))sample.push({point:[x,y,z],size:[.005,.00005,.005]});}
  const gp2=new T.BufferGeometry();gp2.setAttribute('position',new T.Float32BufferAttribute(verts,3));gp2.setIndex(ind);gp2.computeVertexNormals();const mesh=A('contacts',gp2,'pt');mesh.userData.featureSamples=sample;
 }
 return g;
}
