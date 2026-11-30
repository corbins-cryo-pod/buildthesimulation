// A deliberately separated 3D legend, not a family or product reconstruction.
// Line glyphs distinguish function, the plinth associates a symbol with its
// callout. No inter-station cable, implied relative size, or scale is drawn.
export function makeSymbolIndex(T,rec){
 const root=new T.Group();
 const body=new T.MeshStandardMaterial({color:0x947b5a,metalness:.14,roughness:.64});
 const brass=new T.MeshStandardMaterial({color:0xdec59c,metalness:.40,roughness:.5,side:T.DoubleSide});
 const dark=new T.MeshStandardMaterial({color:0x544b40,metalness:.11,roughness:.7,side:T.DoubleSide});
 const glass=new T.MeshStandardMaterial({color:0xc8b798,transparent:true,opacity:.48,roughness:.50,side:T.DoubleSide});
 const n=rec.parts.length,cols=Math.min(4,Math.ceil(Math.sqrt(n))),rows=Math.ceil(n/cols);
 rec.parts.forEach(([k,name,role],i)=>{
  const hull=new T.Group(),row=Math.floor(i/cols),col=i%cols,count=Math.min(cols,n-cols*row);
  hull.position.set((col-(count-1)/2)*3.6,((rows-1)/2-row)*3.15,0);root.add(hull);
  function add(g,m,x=0,y=0,z=0){const mesh=new T.Mesh(g,m);mesh.userData.registryPart=k;mesh.name=k;mesh.position.set(x,y,z);hull.add(mesh);return mesh;}
  const plate=new T.CylinderGeometry(1.05,1.2,.12,36);plate.rotateX(Math.PI/2);add(plate,body,0,0,-.12);
  const line=(coords,m,rr=.035)=>{const points=coords.map(p=>new T.Vector3(...p));const curve=new T.CatmullRomCurve3(points);return add(new T.TubeGeometry(curve,Math.max(16,coords.length*3),rr,7,false),m);};
  const bar=(w,d,h,x,y,z,m=brass)=>add(new T.BoxGeometry(w,d,h),m,x,y,z);
  const loop=(radius,rr,z,m=brass)=>add(new T.TorusGeometry(radius,rr,10,40),m,0,0,z);
  const words=(name||'').toLowerCase();
  if(/coil|induct|antenna|magnet/.test(words)){
   const p=[];for(let t=0;t<100;t++){const a=t/99*Math.PI*5,rad=.26+.53*t/99;p.push([rad*Math.cos(a),rad*Math.sin(a),.14+.10*t/99]);}line(p,brass,.055);
  }else if(/lead|wire|cable|fiber|fibre|filament|thread|interconnect|tendril/.test(words)){
   for(const x of [-.23,0,.23])line([[x-.2,-.73,.12],[x+.24,-.2,.36],[x-.25,.32,.28],[x+.15,.74,.12]],brass,.045);
  }else if(/neuron|neural tissue|axon|living|tissue bridge|graft|cell|biolog/.test(words)){
   add(new T.SphereGeometry(.26,16,12),brass,0,0,.28);for(let a=0;a<6;a++){const phi=a*Math.PI/3;line([[0,0,.26],[.45*Math.cos(phi),.45*Math.sin(phi),.20],[.72*Math.cos(phi+.12),.72*Math.sin(phi+.12),.14]],body,.045);}
  }else if(/optic|light|laser|phot|emitter|camera|lens/.test(words)){
   const cone=new T.ConeGeometry(.55,.75,24,1,true);cone.rotateX(-Math.PI/2);add(cone,glass,0,0,.55);loop(.55,.05,.92);loop(.28,.065,.10);
  }else if(/cuff|scaffold|sleeve|conduit|stent|tube|lumen/.test(words)){
   const ring=new T.TorusGeometry(.62,.135,12,36,Math.PI*1.7);add(ring,brass,0,-.23,.48).rotation.x=Math.PI/2.8;add(ring,brass,0,.28,.48).rotation.x=Math.PI/2.8;
  }else if(/pad|array|contact|electrode|pixel|channel|recording site/.test(words)){
   bar(1.25,1.0,.11,0,0,.07,dark);for(const x of [-.36,0,.36])for(const y of [-.27,.27]){const puck=new T.CylinderGeometry(.115,.115,.07,20);puck.rotateX(Math.PI/2);add(puck,brass,x,y,.17);}
  }else if(/sensor|microphone|pressure|transduc|piezo|acoustic/.test(words)){
   for(const [j,a] of [.33,.55,.78].entries()){const h=new T.TorusGeometry(a,.045,8,24,Math.PI*1.45);add(h,brass,0,0,.16+j*.08).rotation.z=-Math.PI*.22;}
  }else if(/telemetry|communication|relay|radio|wireless|link/.test(words)){
   bar(.13,.13,.85,-.42,0,.48);for(let j=0;j<3;j++){const h=new T.TorusGeometry(.18+.22*j,.044,8,16,1.9);const o=add(h,brass,-.38,0,.79);o.rotation.x=Math.PI/2;o.rotation.z=-.95;}
  }else if(/power|battery|storage|capacitor|supply/.test(words)){
   for(let j=0;j<3;j++)bar(1.12,.70,.09,0,0,.12+j*.24,j===1?body:brass);bar(.09,.11,.48,-.43,0,.37);bar(.09,.11,.48,.43,0,.37);
  }else if(/package|encaps|encas|housing|case|seal|carrier|backing|substrate|package/.test(words)){
   bar(1.15,.88,.5,0,0,.25,body);bar(1.19,.92,.07,0,0,.52,brass);
  }else if(/signal|decod|software|process|computer|algorithm|waveform/.test(words)){
   line([[-.84,0,.35],[-.54,0,.35],[-.28,0,.61],[-.12,0,.17],[.07,0,.78],[.25,0,.25],[.41,0,.42],[.78,0,.42]],brass,.06);
  }else {
   bar(.85,.86,.30,0,0,.22,brass);for(const side of [-1,1])for(let j=0;j<3;j++)bar(.22,.065,.075,side*.52,(j-1)*.23,.18,body);
  }
 });
 return root;
}
