// Persistent workpiece for the Palace instrument route. All transport and
// seat dimensions are metres. The same grip survives every change of form.
import {makeWorkpiece} from './cleanroom-workpiece-3d.js';
import {artwork64D} from './cleanroom-64d-artwork.js';
import {contact64,etched64} from './physics-64d.js';
import {solidSpec} from './probe-catalog.js';
import {makeProbeSolid} from './probe-solids.js';
import {nativeStep} from './probe-native-map.js';

const mm=.001,um=1e-6;
function release(group){
  if(!group)return;
  const owned=new Set();
  group.traverse(o=>{
    if(o.geometry)owned.add(o.geometry);
    if(o.material)for(const m of [o.material].flat())owned.add(m);
    if(o.isInstancedMesh)owned.add(o);
  });
  for(const o of owned)o.dispose();
  group.removeFromParent();
}

// Use a single draw per finish for the pad, its graduations and socket contacts.
function bars(T,parent,name,color,rows,metalness=.25){
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({
    color,metalness,roughness:.42}),rows.length);
  m.name=name;
  const a=new T.Matrix4();
  rows.forEach(([x,y,z,w,h,d],i)=>m.setMatrixAt(i,a.makeScale(w,h,d).setPosition(x,y,z)));
  parent.add(m);
  return m;
}

function makePad(T){
  const deck=new T.Group();deck.name='Indexed antistatic rest';
  deck.scale.setScalar(mm);
  // Cart top is 15 mm below the seat. Nothing protrudes into the panel,
  // including the corners of the 177.8 mm glass.
  bars(T,deck,'Anodized base',0x38505e,[[0,-9,0,220,12,220]],.55);
  bars(T,deck,'Replaceable non-slip insert',0x1a2930,[[0,-1.5,0,208,3,208]],.05);
  const rails=[],ticks=[];
  for(const sign of [-1,1]){
    rails.push([sign*107,-1,0,4,4,184],[0,-1,sign*107,184,4,4]);
    for(let i=-9;i<=9;i++){
      const d=i===0?8:i%5===0?5:2.5;
      ticks.push([i*10,.025,sign*(104-d/2),1,.05,d],[sign*(104-d/2),.025,i*10,d,.05,1]);
    }
  }
  bars(T,deck,'Edge stops',0xc4974e,rails,.68);
  bars(T,deck,'10 mm scale',0xb4ccd3,ticks);

  for(const r of [16,38.1,50.8,75,100]){
    const g=new T.RingGeometry(r-.95,r,96);
    g.rotateX(-Math.PI/2);
    const circle=new T.Mesh(g,new T.MeshStandardMaterial({color:0x718f95,roughness:.62}));
    circle.position.y=.025;circle.name='Locator Ø'+r*2;deck.add(circle);
  }
  return deck;
}

// Retain the source polygons at the selected field. The optical drawing
// and exposed faces come from the same clipping model as the electrical
// solver. Never show the prospective settings of a later, unfiled operation.
function reticle(T,article,n,record){
  const p={...record?.values,targets:record?.targets};
  const A=artwork64D;
  const byName=name=>article.getObjectByName(name);
  function replace(mesh,shapes,y){
    if(!shapes.length){mesh.visible=false;return;}
    const g=new T.ShapeGeometry(shapes);
    g.rotateX(-Math.PI/2);g.translate(0,y,0);
    mesh.geometry.dispose();mesh.geometry=g;
  }
  if(n>=4&&p.biasUm){
    const etched=etched64(p.biasUm).map(ring=>new T.Shape(ring.map(([x,z])=>new T.Vector2(z,x))));
    replace(byName('64 independent metal polygons · source layout'),etched,4);
  }
  if(n>=6){
    const open=[],areas=[],holes=[];
    for(const [i,[x,z]] of A.sitesUm.entries()){
      const site=contact64(p,i+1);
      const polygon=vertices=>new T.Shape(vertices.map(([u,v])=>new T.Vector2(z+v,x+u)));
      areas.push(site.areaUm2);
      if(n===6)open.push(polygon(site.aperture));
      else if(site.areaUm2>0){
        const shape=polygon(site.overlap);
        open.push(shape);holes.push(shape);
      }
    }
    if(n===6){
      for(const ring of A.bondOpeningPolysUm){
        open.push(new T.Shape(ring.map(([x,z])=>new T.Vector2(z+(p.dzUm||0),x+(p.dxUm||0)))));
      }
      replace(byName('Site and bond aperture mask'),open,14);
    }else{
      const cover=new T.Shape(A.outlineUm.map(([x,z])=>new T.Vector2(z,x)));
      cover.holes=holes;
      replace(byName('Passivation · translucent routing view'),[cover],9);
      replace(byName('64 site faces · 10 µm squares'),open,15);
      byName('64 bond faces · source outlines').visible=(p.etchNm??400)>=(p.topNm??400);
    }
    article.userData.contactAreaUm2=n>=7?areas:null;
  }

  // The bench geometry crops the PCB at the bond seat. Restore its measured
  // footprint while retaining the source seat and all wire loop endpoints.
  // The dark socket envelope and contact pitch are display details only.
  if(n>=13){
    const [width,length]=A.boardSizeMm.map(x=>x*1000),edge=-2320;
    const board=byName('Cropped PCB · modeled die seat');
    board.name='64D · full PCB envelope';
    board.setMatrixAt(0,new T.Matrix4().makeScale(length,700,width).setPosition(edge-length/2,-414,-20));
    board.computeBoundingBox();board.computeBoundingSphere();
    if(p.dieUm){
      for(const m of article.children)if(!/PCB|wire loops|encapsulant/.test(m.name))m.position.x+=p.dieUm;
    }
    // Draw a separation only when the selected joint has actually lifted
    // off. The visible clearance is illustrative; partial adhesion has no
    // known displacement. Keep all ten segments joined at their endpoints.
    if(n>=14&&p.liftPct===100){
      const i=(p.targets?.liftPct??32)-1;
      const wires=byName('64 die-to-board wire loops');
      const [bx,bz]=A.bondPadCentersUm[i],side=bx>0?-1:1;
      const axis=new T.Vector3(0,1,0),link=new T.Object3D();
      const sample=t=>new T.Vector3(bz,16-60*t+243*Math.sin(t*Math.PI)+65*(1-t)**3,-bx*(1-t)+side*1170*t);
      for(let j=0;j<10;j++){
        const start=sample(j/10),end=sample((j+1)/10);
        link.position.lerpVectors(start,end,.5);
        link.scale.set(16,start.distanceTo(end),16);
        link.quaternion.setFromUnitVectors(axis,end.sub(start).normalize());
        link.updateMatrix();wires.setMatrixAt(10*i+j,link.matrix);
      }
      wires.computeBoundingBox();wires.computeBoundingSphere();
    }
    const x=edge-length+2600;
    bars(T,article,'Connector housing',0x1e252d,[[x,860,0,3900,1850,8350]]);
    const lands=[];
    for(let k=0;k<32;k++)for(const sign of [-1,1])lands.push([x+sign*1250,1820,(k-15.5)*247,850,110,146]);
    bars(T,article,'Connector lands · illustrative',0xdcad54,lands,.68);
  }
}

// The 64D selection in cleanroom-silicon.js specifies a 22 mm square
// reticle. Only mark complete fields. The center holds the single tracked
// design, without inventing any physical traces on the rest of the wafer.
function fieldGuide(T,solid,diameter){
  const pitch=.022,positions=[],corners=[];
  const full=(x,z)=>pitch*Math.hypot(Math.abs(x)+.5,Math.abs(z)+.5)<=diameter/2;
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    if(!full(i,j))continue;
    const x=(i-.5)*pitch,z=(j-.5)*pitch;
    positions.push(x,0,z,x+pitch,0,z,x,0,z,x,0,z+pitch);
    if(!full(i+1,j))positions.push(x+pitch,0,z,x+pitch,0,z+pitch);
    if(!full(i,j+1))positions.push(x,0,z+pitch,x+pitch,0,z+pitch);
  }
  for(const x of [-1,1])for(const z of [-1,1]){
    corners.push(.010*x,0,.006*z,.010*x,0,.010*z,.010*x,0,.010*z,.006*x,0,.010*z);
  }
  for(const [vertices,color,opacity,name] of [[positions,0xd7ecff,.29,'22 mm field boundaries'],[corners,0xffcb63,.94,'Selected field corners']]){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    const lines=new T.LineSegments(g,new T.LineBasicMaterial({color,opacity,transparent:true,depthWrite:false}));
    lines.name=name;solid.add(lines);
  }
}

// A released sample with an actual dimensional reference stays at plan
// scale. Fitted models are explicitly marked when a length is unspecified.
export function stageSolid(T,line,n,record,substrate,preview){
  const {id}=line;
  const solid=makeProbeSolid(T,solidSpec(line,n)),article=solid.children[0];
  const design=solid.userData.fidelity==='design-only';
  if(id==='03'&&n)reticle(T,article,n,record);
  // Undo the bench magnification. The source meshes are still in their own
  // authored units. Never use a magnified comparison piece as a wafer.
  article.position.set(0,0,0);article.scale.setScalar(1);
  const box=new T.Box3().setFromObject(article);
  const span=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  const units=design||preview?null:solid.userData.fidelity==='foundry-reference'?1:
    ({'03':um,'11':um,'16':mm,'10':mm*solid.userData.features.pitchMm})[id];
  const width=substrate?Math.min(.056,substrate.widthMm*.00054):.073;
  const factor=preview?Math.min(.135/span.x,.07/span.y,.125/span.z):
    units??Math.min(width/span.x,.045/span.y,.064/span.z);
  article.scale.setScalar(factor);
  // Keep the field drawing thin on an intact wafer. Its relief is for
  // contrast. It must not lift the workpiece off a matched dry chuck.
  if(substrate)article.scale.y=Math.min(factor,.000065/span.y);
  article.position.set(-center.x*factor,-box.min.y*article.scale.y,-center.z*factor);
  if(id==='03'&&substrate)fieldGuide(T,solid,substrate.widthMm*mm);
  solid.userData.magnified=units==null;
  solid.userData.scaleNote=preview?'Enlarged inspection model':units==null?
    'Illustrative fitted profile':'Plan units follow the source. Vertical relief is illustrative.';
  return {solid,height:span.y*article.scale.y,width:span.x*factor,depth:span.z*factor};
}

// Sub-centimetre articles ride on a small indexed slide so there is a
// physical object to pick up without putting fingers over the active face.
function makeSlide(T,seatMm){
  const slide=new T.Group();slide.name='Recessed sample slide';
  slide.scale.setScalar(mm);
  bars(T,slide,'Slide',0x687f8d,[[0,1,0,62,2,38]]);
  bars(T,slide,'Sample seat',0x1b2834,[[0,1+seatMm/2,0,41,seatMm-2,28]]);
  const jaws=[];
  for(const sign of [-1,1]){
    for(let i=0;i<5;i++)jaws.push([sign*(22+i*1.8),2.5,0,.9,1,31]);
    for(let i=-8;i<=8;i++)jaws.push([i*2,2.025,sign*16,.25,.05,i%5===0?3:1.5]);
  }
  bars(T,slide,'Finger grips and scale',0xd2ac5a,jaws,.55);
  return slide;
}

function workpiece(T,line,group){
  let wafer,slide,solid,lastN,lastRecord;
  const mount=new T.Group();mount.name='Specimen mount';group.add(mount);
  let support=null;
  function turnOver(s,n){
    // An authored temporary carrier allows a face-down flip. Animate the
    // handling step separately from the irreversible change of solid.
    const before=line.steps[n-1]?.surfaceFeatures?.carrierAfter;
    const toward=line.steps[n]?.surfaceFeatures?.carrierAfter;
    const flip=before?1:toward&&s.index===n&&s.seat==='chuck'?ease(((s.progress||0)-.56)/.24):0;
    if(!support&&!flip)return;
    if(!support){
      const r=group.userData.width/2;
      support=new T.Mesh(new T.CylinderGeometry(r-.001,r,.005,80),
        new T.MeshStandardMaterial({color:0x465c61,metalness:.34,roughness:.53}));
      support.name='Temporary wafer support';group.add(support);
    }
    const angle=flip*Math.PI;
    mount.rotation.z=angle;
    mount.position.y=(group.userData.width/2+.012)*Math.sin(angle)
      +(.0052+group.userData.height)*flip;
    support.visible=flip>.25;
    support.position.y=.0025*ease((flip-.25)/.3);
  }
  return {
    update(s){
      const n=s.preview?line.total:s.history.length;
      const record=s.preview?null:s.history.at(-1)?.fabrication;
      if(lastN===n&&record===lastRecord&&group.userData.serial===s.serial&&group.userData.preview===!!s.preview){
        turnOver(s,n);return;
      }
      release(solid);solid=null;
      if(wafer)wafer.group.visible=false;
      if(slide)slide.visible=false;
      const step=line.steps[Math.max(0,n-1)];
      // A free article can replace a wafer only once the release is filed.
      const shape=n?step.outgoingShape||step.workpieceShape:step.workpieceShape;
      const blank=!n&&shape==='die'&&['01','16'].includes(line.id);
      let base=null,width=0,depth=0,height=0;
      if(blank||step.sizeMm&&(shape==='wafer'||shape==='panel')){
        if(!wafer){wafer=makeWorkpiece(T);mount.add(wafer.group);}
        const authored={...step.surfaceFeatures,face:step.processFace};
        // The 64D field already supplies actual aperture and edge geometry.
        // Generic teaching slots would punch extra centimetre-wide openings
        // through the entire wafer around the selected field.
        if(line.id==='03'){
          if(['openings','box-clear'].includes(authored.afterFeature))authored.afterFeature='blanket-film';
          if(['front-trenches','back-trenches'].includes(authored.afterFeature))authored.afterFeature='blank';
        }
        base=wafer.update({
          shape:blank?'panel':shape,sizeMm:step.sizeMm||4,
          // Several surface records only describe the film. Keep the
          // incoming carrier thickness until the substrate changes.
          thicknessMm:step.thicknessMm??line.steps[0].surfaceFeatures?.thicknessMm,
          authored,effect:step.effect,
          before:step.before,after:step.after,progress:n?1:0
        });
        width=depth=base.widthMm*mm;height=base.substrateThicknessMm*mm;
        // Replace generic four-track marks with the selected probe field.
        wafer.group.traverseVisible(o=>{
          if(/^(Surface metallization lines|Independent metallized site|Pattern image witness)/.test(o.name))o.visible=false;
          if(/^(Reticle guide grid|Selected-region inspection brackets)/.test(o.name))o.visible=n>0&&line.id!=='03';
          if(shape==='wafer'&&o.name==='Solid silicon body'&&step.surfaceFeatures?.substrate==='silicon'){
            // Polished front, diffuse saw edge. Retain the source film colors.
            const face=o.material[0];
            face.roughness=.115;face.metalness=.53;face.color.setHex(0x596f95);
          }
        });
      }
      let magnified=false,scaleNote=base?.scaleNote;
      if(!base||n>0&&!(line.id==='11'&&n===1)){
        const drawn=stageSolid(T,line,n,record,base,s.preview);
        solid=drawn.solid;
        if(base)solid.position.y=height+.000045;
        else {
          ({width,depth,height}=drawn);
          ({magnified,scaleNote}=solid.userData);
        }
        mount.add(solid);
      }
      const fieldWidth=width,fieldDepth=depth;
      if(width<=.038&&depth<=.024){
        // The 64D board rests on the same relieved slide throughout its
        // journey. 2.221 mm + 0.764 mm PCB depth + 15 µm pad = 3 mm.
        const seatMm=line.id==='03'?2.221:2.5;
        if(!slide){slide=makeSlide(T,seatMm);mount.add(slide);}
        slide.visible=true;
        (solid||wafer.group).position.y=seatMm*mm;
        width=.062;depth=.038;height+=seatMm*mm;
      }else if(base)wafer.group.position.y=0;
      const layoutOrigin=line.id==='03'&&n>=13?solid.children[0].position.clone():null;
      group.userData={layoutOrigin,serial:s.serial,index:n,shape,preview:!!s.preview,width,depth,height,fieldWidth,fieldDepth,magnified,scaleNote};
      lastN=n;lastRecord=record;
      turnOver(s,n);
    },
    dispose(){
      wafer?.dispose();wafer?.group.removeFromParent();release(slide);release(support);release(solid);
    }
  };
}

function ease(t){
  const u=Math.min(1,Math.max(0,t));
  return u*u*(3-2*u);
}

// A short, fixed-length pair of edge tongs travels with the automatic
// handoff. Swivelling shoes stay parallel to the rim. Release in reverse
// order so the open shoes always clear the two stationary guide rails.
function edgeTongs(T,holder){
  const tool=new T.Group();tool.name='Automatic edge tongs';tool.visible=false;
  holder.add(tool);
  const block=new T.BoxGeometry();
  const paint=(color,metalness)=>new T.MeshStandardMaterial({color,metalness,roughness:.35,transparent:true});
  const alloy=paint(0xa8bdc4,.62),knurl=paint(0x284052,.16),brass=paint(0xf1bb63,.54);
  function box(parent,mat,x,y,z,w,h,d){
    const mesh=new T.Mesh(block,mat);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);
    parent.add(mesh);return mesh;
  }
  const grip=new T.Group();tool.add(grip);
  box(grip,alloy,0,0,0,.029,.011,.025);
  box(grip,knurl,0,0,.044,.023,.019,.077);
  box(grip,brass,0,0,.019,.025,.020,.004);
  box(grip,brass,0,0,.076,.025,.020,.004);
  const length=.17;
  const sides=[-1,1].map(sign=>{
    const arm=new T.Group();grip.add(arm);arm.position.x=sign*.008;
    box(arm,alloy,0,0,-length/2,.005,.004,length);
    box(arm,brass,0,0,-length,.007,.007,.009);
    const pad=box(tool,knurl,0,0,0,.0018,.019,.008);
    pad.name='Edge shoe';
    return {arm,pad,sign};
  });
  function pose(edge,article){
    tool.visible=edge>0;
    if(!tool.visible)return;
    const {width,height}=article.userData;
    const fade=ease(edge/.045);
    alloy.opacity=brass.opacity=knurl.opacity=fade;
    const reach=1-ease(edge/.091),open=1-ease((edge-.045)/.059);
    const lift=.049*reach+.009*(1-ease((edge-.105)/.034));
    tool.position.set(0,article.position.y+lift,.056*reach);
    const x=width/2+.0009+.013*open;
    const angle=Math.asin((x-.008)/length);
    const h=Math.max(.019,height+.006);
    grip.position.set(0,h,length*Math.cos(angle));
    for(const {arm,pad,sign} of sides){
      arm.rotation.y=-sign*angle;
      pad.scale.y=h;
      pad.position.set(sign*x,h/2+.00008,0);
    }
  }
  return {pose,dispose:()=>release(tool)};
}

// The machined plate stays in the chuck slot. Only the workpiece itself
// can be picked up and the same slot follows the real mechanism. A shallow
// compliant stop on each edge closes to the slide width (not a dummy wafer).
function slideAdapter(T,chuck){
  const frame=new T.Group();frame.name='Keyed slide adapter';chuck.add(frame);
  const plate=new T.Mesh(new T.CylinderGeometry(1,1,1,80),
    new T.MeshStandardMaterial({color:0x596f76,metalness:.69,roughness:.36}));
  plate.name='Machined saddle';frame.add(plate);
  const feet=[];
  for(const sign of [-1,1]){
    const edge=bars(T,frame,'Register finger',0xd6af63,[[0,.0005,0,.003,.001,.011]],.63);
    const side=bars(T,frame,'Side stop',0xd6af63,[[0,.0005,0,.011,.001,.003]],.63);
    feet.push({sign,edge,side});
  }
  const key=bars(T,frame,'Clocking mark',0xf6e4b4,[[0,.00005,0,.003,.0001,.006]]);
  function pose(spec,data){
    frame.visible=!!spec;
    if(!spec)return 0;
    const r=spec.diameterMm*mm/2,t=spec.thicknessMm*mm;
    plate.scale.set(r,t,r);plate.position.y=-t/2;
    frame.position.y=(chuck.userData.surface?-.00035:spec.baseY)+t;
    key.position.z=r-.004;
    for(const {edge,side,sign} of feet){
      edge.position.x=sign*(data.width/2+.0016);
      side.position.z=sign*(data.depth/2+.0016);
    }
    return frame.position.y;
  }
  return {pose,dispose:()=>release(frame)};
}

export function createProbeTransport(T,line,api){
  const frame=new T.Group();
  const shelf=api.slot(frame,'shelf','Park workpiece',0,0,0);
  const chuck=api.slot(frame,'chuck','Seat workpiece',0,0,0);
  const pad=makePad(T),holder=new T.Group(),article=new T.Group();
  holder.name='Probe workpiece · grip';article.name='Current article';
  holder.add(article);shelf.add(pad,holder);
  const work=workpiece(T,line,article),tongs=edgeTongs(T,holder);
  const saddle=slideAdapter(T,chuck);
  const inserts=line.steps.map(step=>nativeStep(step).adapter);
  let disposed=false;
  const gripShape=new T.BoxGeometry(.1,.032,.1);
  const item={group:holder,gripShape,update(s){
    if(disposed)return;
    work.update(s);
    const hit=holder.children.find(o=>o.geometry===gripShape);
    if(hit){
      const {width,depth,height}=article.userData;
      hit.scale.set(Math.max(.073,width)/.1,Math.max(.032,height*1.7)/.032,Math.max(.061,depth)/.1);
    }
  }};
  const start=new T.Vector3(),end=new T.Vector3(),forward=new T.Vector3();
  const from=new T.Quaternion(),to=new T.Quaternion(),local=new T.Quaternion();
  function update(s,held,auto){
    if(disposed)return;
    item.update(s);
    const loading=auto.phase==='load',parking=auto.phase==='park';
    const seated=s.seat==='chuck';
    const portion=loading?auto.portion:parking?1-auto.portion:Number(seated);
    const u=Math.max(0,Math.min(1,(portion-.14)/.72));
    const adapter=auto.kind==='native'&&!s.preview&&inserts[s.index];
    const saddleTop=saddle.pose(adapter,article.userData);
    if(held.length){
      tongs.pose(0,article);
      return; // The shared interaction layer owns both pose and parent.
    }
    // Native waypoints use the wafer mid-plane. The external rack and
    // fixture supporting plate instead reference their supporting surfaces.
    const seatY=adapter?saddleTop:chuck.userData.surface?-.00035:chuck.userData.slide?0:-article.userData.height/2;
    article.position.y=seatY*ease(u);
    tongs.pose(Math.min(portion,1-portion),article);
    if(!loading&&!parking){
      holder.position.set(0,0,0);holder.quaternion.identity();
      return;
    }
    // Follow moving anchors even if the cart and instrument belong to
    // different, rotated station frames. Lift off the slide vertically,
    // clear the front edge, turn in free air, then lower onto the receiver.
    shelf.getWorldPosition(start);chuck.getWorldPosition(end);
    shelf.getWorldQuaternion(from);chuck.getWorldQuaternion(to);
    forward.set(0,0,1).applyQuaternion(from);
    const lift=Math.max(start.y,end.y)+.135;
    holder.position.lerpVectors(start,end,ease((u-.15)/.70));
    holder.position.y=start.y+(lift-start.y)*ease(u/.41)+(end.y-lift)*ease((u-.59)/.41);
    const arc=ease((u-.10)/.36)*ease((.90-u)/.36);
    holder.position.addScaledVector(forward,.102*arc);
    holder.parent.worldToLocal(holder.position);
    holder.parent.getWorldQuaternion(local).invert();
    holder.quaternion.slerpQuaternions(from,to,ease((u-.26)/.48)).premultiply(local);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;work.dispose();tongs.dispose();saddle.dispose();release(pad);gripShape.dispose();holder.removeFromParent();
  }
  return {shelf,chuck,item,update,dispose};
}
