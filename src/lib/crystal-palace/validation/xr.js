import * as T from 'three';
import {graph} from './plots.js';

export function projectCell(nodes,path){
  const root=new T.Group(),positions=[],colors=[];
  const main=new Set(path?.route);
  for(const [j,n] of nodes.entries()){
    if(!n.areaUm2)continue;
    const tint=new T.Color(main.has(j)?0xffefae:n.sectionType==='axon'?0xff9871:n.sectionType==='apic'?0x96f7db:0x82cfff);
    for(let i=1;i<n.pathUm.length;i++){
      positions.push(...n.pathUm[i-1],...n.pathUm[i]);
      colors.push(...tint.toArray(),...tint.toArray());
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({vertexColors:true,toneMapped:false}));
  const soma=new T.Mesh(new T.SphereGeometry(nodes[0].diameterUm/2,20,14),new T.MeshBasicMaterial({color:0xffcb75,toneMapped:false}));
  const cell=new T.Group();cell.add(lines,soma);
  const markers=[];
  path?.probes.forEach((index,i)=>{
    const marker=new T.Mesh(new T.SphereGeometry(10,14,10),
      new T.MeshBasicMaterial({color:[0xcab4ff,0x7ef1d8,0xff95ad][i],toneMapped:false}));
    marker.name='Axon probe '+(i+1);
    marker.position.fromArray(nodes[index].centerUm);
    markers.push(marker);cell.add(marker);
  });
  const bounds=new T.Box3().setFromObject(cell);
  cell.position.copy(bounds.getCenter(new T.Vector3())).negate();
  const scale=1/Math.max(...bounds.getSize(new T.Vector3()).toArray());
  cell.scale.setScalar(scale);cell.position.multiplyScalar(scale);root.add(cell);
  return {root,dispose(){for(const o of [soma,lines,...markers]){o.geometry.dispose();o.material.dispose();}}};
}

// This panel reads the same session as the desktop. No DOM or iframe is placed in XR.
export function createPanel(scene,session){
  const canvas=document.createElement('canvas'),w=1280,h=890;
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const mesh=new T.Mesh(new T.PlaneGeometry(1.14,1.14*h/w),new T.MeshBasicMaterial({map:tex,toneMapped:false,depthTest:false,depthWrite:false}));
  mesh.visible=false;mesh.renderOrder=2020;scene.add(mesh);
  const dot=new T.Mesh(new T.CircleGeometry(.007,16),new T.MeshBasicMaterial({color:0xffcf72,depthTest:false,depthWrite:false}));
  dot.renderOrder=2021;mesh.add(dot);dot.visible=false;
  const ray=new T.Raycaster(),actions=[];
  let dirty=false,last=0;
  function hit(r){
    if(!mesh.visible||!r)return null;
    ray.ray.copy(r);mesh.updateMatrixWorld();
    const uv=ray.intersectObject(mesh,false)[0]?.uv;
    if(!uv)return null;
    dot.position.set((uv.x-.5)*1.14,(uv.y-.5)*1.14*h/w,.004);
    return {x:uv.x*w,y:(1-uv.y)*h};
  }
  function draw(){
    const s=session();dirty=false;last=performance.now();
    actions.length=0;
    c.fillStyle='#102d30';c.fillRect(0,0,w,h);
    function text(t,x,y,size=26,color='#f9f2dc',max=1195){
      c.fillStyle=color;c.font=size+'px system-ui';c.fillText(t,x,y,max);
    }
    function button(label,x,y,width,fn,active=false){
      c.fillStyle=active?'#277164':'#30494a';c.fillRect(x,y,width,64);
      text(label,x+15,y+43,26,'#fff4de',width-30);
      actions.push({x,y,width,fn});
    }
    function cycle(k,inc=1){
      const f=s.field(k);
      if(f.options)f.selectedIndex=(f.selectedIndex+inc+f.length)%f.length;
      else f.value=Math.min(+f.max,Math.max(+f.min,+f.value+inc));
      s.change(k);
    }
    text('Neuron validation',30,58,36);
    button('Close',1070,17,180,()=>s.action('close'));
    ['Recorded cell','Current clamp','Array test','Axon propagation'].forEach((t,i)=>{
      const page=[0,1,2,4][i];
      button(t,30+i*308,94,296,()=>{if(page!==s.page)s.tab(page);},page===s.page);
    });
    if(s.page===0){
      button('‹  Prior',30,177,155,()=>cycle('sweep',-1));
      button(s.field('sweep').selectedOptions[0].textContent+'    ›',200,177,430,()=>cycle('sweep'));
      button(s.field('variant').selectedOptions[0].textContent,645,177,380,()=>cycle('variant'));
      button('Project cell',1040,177,210,()=>s.action('project'));
    }else if(s.page===1){
      button('Cell '+s.field('cell').value+'  ›',30,177,296,()=>cycle('cell'));
      button('− 20 pA',342,177,147,()=>cycle('amp',-20));
      button(s.field('amp').value+' pA  +20',506,177,204,()=>cycle('amp',20));
      button('Width '+s.field('width').value+' ms  ›',727,177,286,()=>{
        const f=s.field('width');f.value=({40:100,100:200,200:600})[f.value]||40;s.change('width');
      });
      button('Project cell',1030,177,220,()=>s.action('project'));
    }else if(s.page===4){
      ['Neither','A','B','Both','Soma'].forEach((t,i)=>button(t,30+i*149,177,137,()=>s.command(i),s.selected===i));
      button('Cell '+'ABC'[+s.field('axonCell').value]+'  ›',785,177,172,()=>cycle('axonCell'));
      button('Project axon',970,177,280,()=>s.action('axonProject'));
    }else{
      ['Neither','A','B','Both'].forEach((t,i)=>button(t,30+i*183,177,168,()=>{if(s.run)s.command(i);},s.selected===i));
      button('Use saved fabrication',766,177,484,()=>s.action('local'));
    }
    if(s.series.length){
      text(s.title+'    /    '+s.series.filter(t=>t.v).map(t=>t.name).join('   ·   '),30,282,24,'#ffcf92');
      c.save();c.translate(20,298);graph(c,1240,296,s.series,s.protocol,null,21);c.restore();
      const i=s.info;
      text(s.page===4?i.description:s.page===2?'Requested A/B    '+s.run.cases[s.selected].command+'    /    Observed A/B/C    '+s.run.cases[s.selected].pattern:
        (i.bio?'Recorded '+i.bio.count+'    /    Native '+i.native.count+'    /    ':'')+'Model '+i.sim.count+' somatic events',30,635,29);
    }else text('Select settings, then run the solver.',32,416,31);
    if(s.page===4){
      button(s.field('arrayDt').value+' µs  ›',30,662,166,()=>cycle('arrayDt'));
      button(s.field('axonDx').value+' µm  ›',208,662,166,()=>cycle('axonDx'));
      button('Reference',386,662,184,()=>s.action('reset'));
      button('Saved array',582,662,170,()=>s.action('local'));
    }else if(s.page===2){
      button('Drive '+s.field('drive').value+' µA  +5',30,662,300,()=>cycle('drive',5));
      button('− 5 µA',342,662,137,()=>cycle('drive',-5));
      button('Gap '+s.field('gap').value+' µm  ›',494,662,241,()=>cycle('gap'));
    }else{
      button('Step '+s.field('dt').value+' µs  ›',30,662,225,()=>cycle('dt'));
      button('Recall saved',272,662,220,()=>s.action('restore'));
      if(s.run)button('Save run',509,662,226,()=>s.action('save'));
    }
    button(s.busy?'Cancel':'Run solver',765,662,485,()=>s.action(s.busy?'cancel':s.page===4?'axonSolve':s.page===2?'array':'run'),true);
    text(s.message,30,780,24,'#b1e4ce');
    text(s.page===4?'* Mesh-sensitive speed   /   Uniform axon fit   /   Biologically unverified':'Research model   /   Short synthetic axon   /   Propagation unverified',30,841,22,'#c2cbc3');
    tex.needsUpdate=true;
  }
  return {
    get visible(){return mesh.visible;},
    open(camera){
      camera.getWorldQuaternion(mesh.quaternion);camera.getWorldPosition(mesh.position);
      mesh.translateZ(-1.08);mesh.visible=true;dot.visible=false;draw();
    },
    tick(){if(dirty&&performance.now()-last>120)draw();},
    paint(){dirty=true;},
    hover(r){dot.visible=!!hit(r);return dot.visible;},
    select(r){
      if(!mesh.visible)return false;
      if(dirty)draw();
      const p=hit(r);
      if(p)actions.find(a=>p.x>=a.x&&p.x<=a.x+a.width&&p.y>=a.y&&p.y<=a.y+64)?.fn();
      dirty=true;return true;
    },
    close(){mesh.visible=false;},
    dispose(){mesh.removeFromParent();tex.dispose();for(const m of [mesh,dot]){m.geometry.dispose();m.material.dispose();}}
  };
}
