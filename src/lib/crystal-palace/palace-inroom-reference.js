import { CanvasTexture, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Raycaster, SRGBColorSpace, Vector3, Vector4, WebGLRenderer } from 'three';
import { hasNativeReferenceSceneMembership, observeNativeReferenceAnchorCurrent } from './native-reference-geometry.js';
import {readVirtualReferencePresentationGrant} from './native-wedge-route.js';
import {sampleReferenceDesktopPointer,sameReferenceDesktopPair,virtualReferenceDrawGeometry} from './native-reference-desktop.js';
import {armReferenceXRDraw,isReferenceXRSample,sameReferenceXRPair,referenceXRSampleDraw,virtualReferenceXRDrawGeometry} from './native-reference-xr.js';
import { sourceIndex08, sourceAction08, requestSource08 } from './palace-08-02-reference.js';
import { PALACE_EQUIPMENT_JSON, PALACE_EQUIPMENT_SCHEMA, isStationId, localMediaUrl } from './palace-equipment-contract.js';

const fixturePresenters=new WeakMap();
// Source-owned local QA bridge, no operation authority or input.
export function inertReferenceFixturePresenter(panel,scene){
  const p=fixturePresenters.get(panel);return p?.scene===scene?p.open:null;
}
export function virtualReferenceFixturePresenter(panel,scene){const p=fixturePresenters.get(panel);return p?.scene===scene?p.openVirtual:null;}

const W = 1800, H = 1240, PALETTE = ['#2a2722','#3a3227','#f7ebd5','#dbc395','#bcaa8b'];
const FONT = 'system-ui, sans-serif';
const tabs = [['overview','Instrument'],['photos','Photos'],['documents','Documentation']];

function fileName(url) {
  try { const u = new URL(url); return u.protocol === 'https:' ? u.hostname : ''; }
  catch { return ''; }
}
export function referenceContent(record, id, tab) {
  const rows = (items) => (Array.isArray(items) ? items : []).filter(x=>x && typeof x.title==='string');
  if (record?.id !== id || record.schema !== PALACE_EQUIPMENT_SCHEMA) return [];
  if(tab === 'overview') return rows(record.project).map(x=>({...x,kind:'project'}));
  const kind = tab === 'photos' ? 'photo' : 'pdf';
  const citations=rows(tab === 'photos' ? record.photos : record.handbooks);
  return [
    ...(id==='08-02'?[]:rows(record.media)).filter(x=>x.kind===kind && localMediaUrl(id,kind,x.assetUrl)),
    ...(sourceIndex08(record,id,tab,citations)??citations.map(x=>({...x,kind:'citation'}))),
  ];
}

export function createPalaceInroomReference({scene, doc=document, announce=()=>{}, onClose=()=>{}}) {
  let node, texture, surface, context, station, record, tab, item, media, pdf, pdfPage, pdfZoom,
    pdfScroll, pdfRender, pdfFrame, dataAbort, dataState, mediaState, listPage, controls = [], focus = -1, serial = 0, pdfSerial = 0;
  const centre=new Vector3(), direction=new Vector3();
  let fixed=null,disposed=false,ownedGeometry,ownedMaterial,ownedAfterRender,drawLease=null;
  const scaleFixed=.50/2.05;
  const identity=new Matrix4();
  // This local presentation requires the real identity-root scene: the
  // certified matrix is already in world coordinates. No parent transform
  // guessing, camera-follow or alternate placement.
  function identityScene(){
    return hasNativeReferenceSceneMembership(scene,scene)&&(scene.matrixAutoUpdate
      ?new Matrix4().compose(scene.position,scene.quaternion,scene.scale):scene.matrix).equals(identity);
  }
  function fixedCurrent(){
    const f=fixed;if(!f)return false;
    return identityScene()&&hasNativeReferenceSceneMembership(scene,node,{direct:true})&&node.visible===true&&
      node.matrixAutoUpdate===false&&node.matrixWorldAutoUpdate===true&&node.matrixWorld.equals(f.matrix)&&node.matrix.equals(f.matrix)&&node.geometry===f.geometry&&node.material===f.material&&
      node.material.map===texture&&texture.image===surface&&node.material.depthTest===true&&
      node.material.depthWrite===true&&node.renderOrder===0&&
      (f.virtual===true?f.grant.current():observeNativeReferenceAnchorCurrent(f.plan,{...f.scope,scene}));
  }
  function retireFixedIfStale(){
    if(fixed&&!fixedCurrent()){close();return true;}return false;
  }

  function init() {
    if(node||disposed) return;
    surface=doc.createElement('canvas');surface.width=W;surface.height=H;
    context=surface.getContext('2d',{alpha:false});
    if(!context) return;
    texture=new CanvasTexture(surface);
    texture.colorSpace=SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=LinearFilter;
    ownedGeometry=new PlaneGeometry(2.05,2.05*H/W);
    ownedMaterial=new MeshBasicMaterial({map:texture,toneMapped:false,depthTest:false,depthWrite:false});
    node=new Mesh(ownedGeometry,ownedMaterial);
    node.name='Equipment reference · in-room';node.visible=false;node.renderOrder=80;ownedAfterRender=node.onAfterRender;
    scene.add(node);
  }
  function write(s,x,y,size=35,colour=PALETTE[2],weight=400) {
    context.fillStyle=colour;context.font=weight+' '+size+'px '+FONT;
    context.fillText(String(s??''),x,y);
  }
  function lines(s,x,y,limit,{size=35,max=3,step=size*1.28,colour=PALETTE[2],weight=400}={}) {
    const words=String(s??'').trim().split(/\s+/).slice(0,350);
    context.font=weight+' '+size+'px '+FONT;
    let row='', n=0;
    for(let i=0;i<words.length;i++) {
      let w=words[i];
      while(w.length>1 && context.measureText(w).width>limit) w=w.slice(0,-2)+'…';
      const next=row?row+' '+w:w;
      if(context.measureText(next).width<=limit){row=next;continue;}
      if(n===max-1){while(row.length>1&&context.measureText(row+'…').width>limit) row=row.slice(0,-1);write(row+'…',x,y+n*step,size,colour,weight);return (n+1)*step;}
      write(row,x,y+n++*step,size,colour,weight);row=w;
    }
    if(row)write(row,x,y+n++*step,size,colour,weight);
    return n*step;
  }
  function btn(label,x,y,w,h,run,active=false){
    context.fillStyle=active?'#674d31':PALETTE[1];context.fillRect(x,y,w,h);
    context.strokeStyle=active?'#e3ca99':'#6b5841';context.lineWidth=2;context.strokeRect(x,y,w,h);
    lines(label,x+19,y+Math.min(48,h-18),w-38,{size:33,max:1,weight:600});
    if(run&&!fixed)controls.push({x,y,w,h,run,label});
  }
  function showImage(img,x,y,w,h) {
    const iw=img.naturalWidth??img.width,ih=img.naturalHeight??img.height;
    if(!iw||!ih)return;
    const scale=Math.min(w/iw,h/ih), dw=iw*scale,dh=ih*scale;
    context.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
  }
  function finishDraw() {
    if(focus>=controls.length)focus=-1;
    if(focus>=0){
      const r=controls[focus];
      context.strokeStyle='#f6e0a1';context.lineWidth=5;
      context.strokeRect(r.x+4,r.y+4,r.w-8,r.h-8);
    }
    texture.needsUpdate=true;
  }
  function draw() {
    if(!node?.visible||retireFixedIfStale()) return;
    controls=[];
    context.fillStyle=PALETTE[0];context.fillRect(0,0,W,H);
    context.strokeStyle='#7f684b';context.lineWidth=5;context.strokeRect(10,10,W-20,H-20);
    // Distinct virtual reader is nonphysical and never asserts current
    // clearance. The tested dense/static and earlier inert fixed content
    // remain intact; only this local fixture draws an actual Close affordance.
    if(fixed?.virtual===true){
      const f=fixed,metrics=[];f.typography=null;f.lastDraw=null;f.closeDown=null;
      const line=(text,x,y,size,colour=PALETTE[2],weight=400,maxWidth=1690)=>{
        context.fillStyle=colour;context.font=weight+' '+size+'px '+FONT;const m=context.measureText(text);
        context.fillText(text,x,y,maxWidth);metrics.push(Object.freeze({text,baseline:Object.freeze([x,y]),maxWidth,font:context.font,colour:context.fillStyle,
          width:m.width,left:m.actualBoundingBoxLeft,right:m.actualBoundingBoxRight,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent}));
      };
      line('08-02 · K&S 4523D',55,240,150,PALETTE[3],700);
      if(dataState!=='ready'||!f.contentReady){line('REFERENCE LOADING',55,420,150);finishDraw();return;}
      line('MANUAL WEDGE BONDER',55,375,128);
      line('VIRTUAL · READ-ONLY',55,510,140);
      line('CLEARANCE UNKNOWN',55,645,140);
      line('NO LICENSED COPY',55,780,150,PALETTE[3]);
      line('K&S PORTAL',55,930,135,PALETTE[3],400,1000);
      const gallery=referenceContent(record,'08-02','photos')[0];
      line(sourceAction08(gallery)?.kind==='facility-gallery'?'KTH GALLERY':'KTH UNKNOWN',55,1095,140,PALETTE[3],400,1000);
      context.fillStyle=PALETTE[1];context.fillRect(1100,800,645,420);context.strokeStyle='#dbc395';context.lineWidth=5;context.strokeRect(1100,800,645,420);
      line('CLOSE',1140,1060,150,PALETTE[2],650,565);
      finishDraw();
      if(fixed===f&&f.contentReady&&f.contentSerial===serial&&metrics.length===8&&metrics.every(a=>[a.width,a.left,a.right,a.ascent,a.descent].every(Number.isFinite)))
        f.typography=Object.freeze({surface,contentSerial:serial,textureVersion:texture.version,lines:Object.freeze(metrics)});
      return;
    }
    // The fixed half-metre plate is ~223–268 CSS px wide at the
    // verified operator camera. Do not reuse the dense 2.05 m reader's
    // type sizes or paint buttons that this inert fixture cannot operate.
    // Keep the first glyph below the reserved top margin; same texture,
    // same actual plane, no input callbacks or source-media requests.
    if(fixed){
      const f=fixed,metrics=[];f.typography=null;
      const line=(label,y,size,colour=PALETTE[2],weight=400)=>{
        context.fillStyle=colour;context.font=weight+' '+size+'px '+FONT;
        const m=context.measureText(label);
        const row={text:label,baseline:[55,y],maxWidth:1690,font:context.font,colour:context.fillStyle,
          width:m.width,left:m.actualBoundingBoxLeft,right:m.actualBoundingBoxRight,
          ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent};
        context.fillText(label,55,y,1690);
        metrics.push(Object.freeze({...row,baseline:Object.freeze(row.baseline)}));
      };
      line('08-02 · K&S 4523D',240,150,PALETTE[3],700);
      if(dataState!=='ready'||!fixed.contentReady){
        line('REFERENCE LOADING',420,150);line('READ-ONLY',600,160,PALETTE[3]);
      }else{
        line('MANUAL WEDGE BONDER',420,128);
        line('READ-ONLY · NO MEDIA',600,140);
        line('NO LICENSED COPY',780,150,PALETTE[3]);
        line('K&S MANUAL PORTAL',960,150);
        const gallery=referenceContent(record,'08-02','photos')[0];
        line(sourceAction08(gallery)?.kind==='facility-gallery'?'KTH PHOTO GALLERY':'PHOTO SOURCE UNKNOWN',1140,150);
      }
      finishDraw();
      // Private observation of this actual paint, not a new draw or input
      // authority. Never associate pending or previous texture contents.
      if(fixed===f&&f.contentReady&&f.contentSerial===serial&&dataState==='ready'&&metrics.length===6&&
         metrics.every(a=>[a.width,a.left,a.right,a.ascent,a.descent].every(Number.isFinite)))
        f.typography=Object.freeze({surface,contentSerial:serial,textureVersion:texture.version,lines:Object.freeze(metrics)});
      return;
    }
    const left=55;
    write('SIMULATION LABORATORY  /  EQUIPMENT REFERENCE  /  '+station.id,left,65,28,PALETTE[3],650);
    lines(record?.name || station.label,left,116,1420,{size:51,max:1,weight:700});
    if(record?.model && record.model!==record.name)lines(record.model,left,153,1450,{size:28,max:1,colour:PALETTE[3]});
    btn('Close',1575,63,170,76,close);
    if(item?.kind==='pdf') {
      btn('Back',55,164,160,68,back);
      lines(item.title,240,210,1500,{size:34,max:1,weight:650});
      if(pdfFrame) {
        if(pdfZoom===1) showImage(pdfFrame,50,250,1700,870);
        else {
          const dw=Math.min(1600,pdfFrame.width*870/pdfFrame.height*pdfZoom);
          const sh=Math.min(pdfFrame.height, 870*pdfFrame.width/dw);
          const sy=Math.round((pdfFrame.height-sh)*pdfScroll);
          context.drawImage(pdfFrame,0,sy,pdfFrame.width,sh,(W-dw)/2,250,dw,870);
        }
      } else write(mediaState,left,320);
      const n=pdf?.numPages??0;
      btn('Previous',55,1145,240,65,pdfPage>1?()=>changePdf(pdfPage-1):null);
      write(n?'Page '+pdfPage+' / '+n:'Reading copy',318,1190,32);
      btn('Next',580,1145,160,65,pdfPage<n?()=>changePdf(pdfPage+1):null);
      btn(pdfZoom===1?'Zoom in':'Fit page',765,1145,225,65,pdfFrame?()=>{
        pdfZoom=pdfZoom===1?1.9:1;pdfScroll=0;draw();
      }:null);
      if(pdfZoom!==1){
        btn('Up',1020,1145,140,65,()=>{pdfScroll=Math.max(0,pdfScroll-.23);draw();});
        btn('Down',1180,1145,170,65,()=>{pdfScroll=Math.min(1,pdfScroll+.23);draw();});
      }
      finishDraw();return;
    }
    if(item){
      btn('Back',55,164,160,68,back);
      let y=285;
      if(item.kind==='photo'&&media) {
        showImage(media,55,255,1080,855);
        y+=lines(item.title,1170,y,550,{size:37,max:5,weight:700})+32;
        y+=lines(item.credit,1170,y,550,{size:29,max:3,colour:PALETTE[3]})+17;
        lines(item.scope,1170,y,550,{size:28,max:10,colour:PALETTE[4]});
        write(fileName(item.sourceUrl),1170,1150,26,PALETTE[4]);
      } else {
        y+=lines(item.title,55,y,1680,{size:50,max:4,weight:700})+28;
        y+=lines([item.publisher??item.author,item.edition].filter(Boolean).join('  ·  '),55,y,1670,{size:35,max:3,colour:PALETTE[3]})+25;
        if(item.scope||item.provenanceNote) y+=lines(item.scope??item.provenanceNote,55,y,1630,{size:35,max:10})+32;
        const src=fileName(item.sourceUrl??item.url);
        if(src)write('Source: '+src,55,Math.min(y,1095),29,PALETTE[4]);
        const source=sourceAction08(item);
        if(source){
          // This is an external link action, not a local image or PDF viewer.
          lines(source.url,55,Math.min(y+39,915),1680,{size:28,max:2,colour:PALETTE[3]});
          const portal=source.kind==='manufacturer-portal';
          write(portal?'Access portal only · licensed manual copy unavailable':'Link only · no local image or handbook copy',55,984,29,PALETTE[3]);
          const selected=item;
          btn(fixed?(portal?'Manufacturer portal · source only':'Original gallery · source only'):source.label,55,1018,760,72,event=>{
            if(item!==selected||!node?.visible)return;
            const status=requestSource08(selected,doc,event);
            mediaState=portal?(status==='requested'?'Manufacturer portal requested. Manual availability is unverified.':'Manufacturer portal unavailable here. Leave immersive VR and use the equipment dossier; licensed copy unavailable.'):status==='requested'?'External tab requested. If blocked, use the original link in the equipment dossier.':
              'External tab unavailable here. Use the source in the equipment dossier; leave immersive VR first.';
            announce(mediaState);draw();
          });
          lines(mediaState,55,1138,1680,{size:29,max:2,colour:PALETTE[3]});
        } else if(item.kind==='citation')write(tab==='photos'?'The reference image is not hosted in the simulation.':'The full document is not hosted in the simulation.',55,1168,30,PALETTE[3]);
        if(item.kind==='photo')write(mediaState,55,1168,30,PALETTE[3]);
      }
      finishDraw();return;
    }
    tabs.forEach(([key,label],i)=>btn(label,left+i*382,167,350,73,()=>{tab=key;listPage=0;draw();},tab===key));
    let y=306;
    if(dataState!=='ready') {
      write(dataState==='failed'?'References did not load.':'Loading this station’s references…',left,y,39);
      if(dataState==='failed')btn('Retry',55,365,230,76,load);
    } else {
      if(tab==='overview'){
        y+=lines(record.kind==='virtual'?'Virtual instrument exercise':record.kind==='documentary'?'Documentary instrument model':'Instrument reference',left,y,1600,{size:40,max:1,colour:PALETTE[3],weight:700})+22;
        if(record.model && record.model!==record.name) y+=lines(record.model,left,y,1660,{size:39,max:2,weight:650})+16;
        if(record.scope)y+=lines(record.scope,left,y,1660,{size:37,max:5})+42;
      } else {
        y+=lines(tab==='photos'?'Credited photographs and source records':'Reading copies and original source records',left,y,1660,{size:38,max:1,colour:PALETTE[3],weight:650})+20;
      }
      const all=referenceContent(record,station.id,tab), stride=tab==='overview'?3:6;
      const first=listPage*stride;
      if(!all.length)write(tab==='overview'?'Choose Photos or Documentation to see available references.':'No reviewed references are available for this station yet.',left,y,35,PALETTE[4]);
      for(const [i,row] of all.slice(first,first+stride).entries()){
        const tag=row.kind==='photo'?'VIEW PHOTO':row.kind==='pdf'?'READ HERE':'SOURCE RECORD';
        const pos=y+i*120;
        context.fillStyle=PALETTE[1];context.fillRect(left,pos,1690,105);
        write(tag,left+22,pos+32,24,PALETTE[3],650);
        lines(row.title,left+22,pos+76,1620,{size:35,max:1,weight:600});
        if(!fixed)controls.push({x:left,y:pos,w:1690,h:105,run:()=>openItem(row),label:row.title});
      }
      if(first>0)btn('Previous',55,1145,230,65,()=>{listPage--;draw();});
      if(first+stride<all.length)btn('Next',305,1145,180,65,()=>{listPage++;draw();});
    }
    finishDraw();
  }

  function releaseMedia() {
    pdfSerial++;pdfRender?.cancel(); pdfRender=null;
    pdfFrame=null;media=null;
    pdf?.dispose?.().catch(()=>{});pdf=null;
  }
  function back() { releaseMedia();item=null;draw(); }
  async function changePdf(index) {
    const token=++pdfSerial;pdfPage=index;pdfScroll=0;pdfRender?.cancel();
    pdfFrame=null;mediaState='Loading page…';draw();
    try {
      const page=await pdf.document.getPage(index);
      if(pdfSerial!==token)return;
      const normal=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:Math.min(1800/normal.height,1700/normal.width)});
      const frame=doc.createElement('canvas');
      frame.width=Math.ceil(viewport.width);frame.height=Math.ceil(viewport.height);
      pdfRender=page.render({canvasContext:frame.getContext('2d',{alpha:false}),viewport,canvas:frame});
      await pdfRender.promise;
      if(pdfSerial!==token)return;
      pdfRender=null;pdfFrame=frame;draw();
    }catch{if(pdfSerial===token){mediaState='This page could not be displayed.';draw();}}
  }
  async function openItem(row){
    releaseMedia();item=row;mediaState=sourceAction08(row)?.kind==='manufacturer-portal'?'Manufacturer access portal only. Licensed manual copy unavailable.':sourceAction08(row)?'Link only. The original is not hosted in the simulation.':'Loading…';pdfPage=1;pdfZoom=1;pdfScroll=0;draw();
    const token=pdfSerial;
    try{
      if(row.kind==='photo'){
        const image=doc.createElement('img');image.src=row.assetUrl;
        await image.decode();
        if(token===pdfSerial){media=image;draw();}
      } else if(row.kind==='pdf'){
        const m=await import('./palace-equipment-pdf.js');
        if(token!==pdfSerial)return;
        pdf=m.openPalacePdf(row.assetUrl);
        const original=pdf;const doc=await original.ready;
        if(token!==pdfSerial||pdf!==original)return;
        pdf.document=doc;pdf.numPages=doc.numPages;pdfZoom=1;
        await changePdf(1);
      }
    }catch{if(token===pdfSerial){mediaState='This file could not be displayed.';draw();}}
  }
  function load(){
    const s=++serial;dataAbort?.abort();dataAbort=new AbortController();dataState='loading';
    if(fixed){fixed.contentReady=false;fixed.contentSerial=s;}
    draw();
    fetch(PALACE_EQUIPMENT_JSON+station.id+'.json',{signal:dataAbort.signal,credentials:'omit'})
      .then(r=>{if(!r.ok)throw Error('station');return r.json();}).then(value=>{
        if(s!==serial||retireFixedIfStale())return;
        if(value?.schema!==PALACE_EQUIPMENT_SCHEMA||value.id!==station.id)throw Error('station');
        if(fixed){
          const citation=referenceContent(value,'08-02','documents')[0];
          if(value.name!=='Manual wedge bonder'||value.model!=='Kulicke & Soffa 4523'||
             sourceAction08(citation)?.kind!=='manufacturer-portal'){close();return;}
          if(fixed.contentSerial!==s){close();return;}
          item=citation;mediaState='Fixed presentation only · no input or external request.';
          fixed.contentReady=true;
        }
        record=value;dataState='ready';draw();
      }).catch(()=>{if(s===serial){if(fixed){close();return;}dataState='failed';draw();}});
  }
  function open(hit,camera) {
    if(disposed||fixed||!isStationId(hit?.stationId)||!camera)return false;
    init();if(!node)return false;
    releaseMedia();
    station={id:hit.stationId,label:hit.label};record=null;tab='overview';item=null;listPage=0;focus=-1;
    camera.updateWorldMatrix(true,false);
    camera.getWorldPosition(centre);camera.getWorldDirection(direction);
    const distance=1.75;
    node.position.copy(centre).addScaledVector(direction,distance);
    const aspect=camera.isArrayCamera?1:Number(camera.aspect)||1;
    const size=aspect<1 ? Math.max(.3, .91*(2*distance*Math.tan((camera.fov??66)*Math.PI/360)*aspect)/2.05) : 1;
    node.scale.setScalar(Math.min(1,size));
    camera.getWorldQuaternion(node.quaternion);node.updateMatrixWorld(true);node.visible=true;
    announce('Equipment reference: '+station.label+'. Select a tab or Close.');load();return true;
  }
  // Local inert presentation only. The route must separately own future
  // actual admission, painted visibility and input; this method has no
  // host, renderer, route or XR caller and never grants authority.
  function openFixedFixture(plan,{T,placement,donor}={}){
    if(disposed||fixed||node?.visible||!identityScene()||
      !observeNativeReferenceAnchorCurrent(plan,{T,scene,placement,donor}))return false;
    init();if(!node||!hasNativeReferenceSceneMembership(scene,node,{direct:true})||node.geometry!==ownedGeometry||
      node.material!==ownedMaterial||ownedMaterial.map!==texture||texture.image!==surface)return false;
    const saved={matrix:node.matrix.clone(),world:node.matrixWorld.clone(),auto:node.matrixAutoUpdate,
      needs:node.matrixWorldNeedsUpdate,worldAuto:node.matrixWorldAutoUpdate,order:node.renderOrder,depthTest:node.material.depthTest,depthWrite:node.material.depthWrite};
    const matrix=new Matrix4().fromArray(plan.worldMatrix).multiply(new Matrix4().makeScale(scaleFixed,scaleFixed,scaleFixed));
    fixed={plan,scope:{T,placement,donor},saved,matrix,geometry:node.geometry,material:node.material,
      contentSerial:null,contentReady:false};
    node.matrixAutoUpdate=false;node.matrix.copy(matrix);node.matrixWorldNeedsUpdate=true;
    node.material.depthTest=true;node.material.depthWrite=true;node.renderOrder=0;node.visible=true;
    node.updateMatrixWorld(true);
    releaseMedia();station={id:'08-02',label:'Kulicke & Soffa 4523D'};record=null;
    tab='documents';item=null;listPage=0;focus=-1;
    if(!fixedCurrent()){close();return false;}
    load();return !!fixed;
  }
  function openVirtualFixture(permit){
    const grant=readVirtualReferencePresentationGrant(permit,scene);
    if(!grant||disposed||fixed||node?.visible||!identityScene()||!grant.current())return false;
    init();if(!node||!hasNativeReferenceSceneMembership(scene,node,{direct:true})||node.geometry!==ownedGeometry||node.material!==ownedMaterial||ownedMaterial.map!==texture||texture.image!==surface)return false;
    const saved={matrix:node.matrix.clone(),world:node.matrixWorld.clone(),auto:node.matrixAutoUpdate,needs:node.matrixWorldNeedsUpdate,worldAuto:node.matrixWorldAutoUpdate,order:node.renderOrder,depthTest:node.material.depthTest,depthWrite:node.material.depthWrite};
    const matrix=new Matrix4().fromArray(grant.matrix).multiply(new Matrix4().makeScale(scaleFixed,scaleFixed,scaleFixed));
    fixed={virtual:true,grant,saved,matrix,geometry:node.geometry,material:node.material,contentSerial:null,contentReady:false,lastDraw:null,closeDown:null};
    node.matrixAutoUpdate=false;node.matrix.copy(matrix);node.matrixWorldNeedsUpdate=true;node.material.depthTest=true;node.material.depthWrite=true;node.renderOrder=0;node.visible=true;node.updateMatrixWorld(true);
    releaseMedia();station={id:'08-02',label:'Kulicke & Soffa 4523D'};record=null;tab='documents';item=null;listPage=0;focus=-1;
    if(!fixedCurrent()){close();return false;}load();return !!fixed;
  }
  function virtualCloseEdge(f,event,phase){
    if(f.grant.xrScope)return null; // distinct raw controller path only

    try{
    if(fixed!==f||f.virtual!==true||retireFixedIfStale())return null;
    const previous=f.closeDown;f.closeDown=null;
    const sample=sampleReferenceDesktopPointer({T:f.grant.T,canvas:f.grant.canvas,camera:f.grant.camera,event,phase}),last=f.lastDraw,d=last?.receipt;
    const eq=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
    // A replaced/lost texture or renderer cannot supply another close
    // target from this retired paint. Hide/retire without a new epoch.
    if(d&&(last.renderer.domElement!==f.grant.canvas||last.renderer.getContext()!==last.gl||last.gl.isContextLost()!==false||d.textureVersion!==texture.version)){close();return null;}
    if(!sample||!d||!virtualReferenceDrawGeometry(f.grant.T,d)||!eq(sample.rect,d.cssRect)||!eq(sample.world,d.cameraWorld)||!eq(sample.projection,d.cameraProjection)||!eq(node.matrixWorld.toArray(),d.matrixWorld))return null;
    const ray=new Raycaster(new Vector3().fromArray(sample.origin),new Vector3().fromArray(sample.direction),.035,2.3);ray.layers.mask=sample.layerMask;
    const hit=ray.intersectObject(node,false)[0];if(!hit?.uv||hit.object!==node||!Number.isInteger(hit.faceIndex))return null;
    const x=hit.uv.x*W,y=(1-hit.uv.y)*H;if(x<1100||x>=1745||y<800||y>=1220||f.grant.blockedClose(sample,hit.point.toArray())||!fixedCurrent())return null;
    // Blocker observation may synchronously invalidate the admitted paint.
    // Never act on a retired draw or touch a replacement presentation.
    if(fixed!==f||f.lastDraw!==last)return null;
    if(last.renderer.domElement!==f.grant.canvas||last.renderer.getContext()!==last.gl||last.gl.isContextLost()!==false||d.textureVersion!==texture.version){if(fixed===f)close();return null;}
    if(fixed!==f||f.lastDraw!==last)return null;
    if(phase==='pointerdown'){f.closeDown={sample,face:hit.faceIndex,x,y,version:texture.version};return Object.freeze({armed:true,inputAuthority:false,operationQualified:false});}
    if(!previous||!sameReferenceDesktopPair(previous.sample,sample)||previous.face!==hit.faceIndex||previous.version!==texture.version||Math.abs(previous.x-x)>1e-8||Math.abs(previous.y-y)>1e-8)return null;
    const closed=f.grant.finish();close();return closed;
    }catch{f.closeDown=null;return null;}
  }
  // Separate actual raw XR Close. No synthetic desktop event, DOM hit,
  // media action, generic input or carried stale gesture is accepted.
  function virtualCloseXREdge(f,sample){
    try{
      if(fixed!==f||!f.grant.xrScope||retireFixedIfStale())return null;
      const prior=f.closeDown;f.closeDown=null;
      const {grant}=f,last=f.lastDraw,d=last?.receipt;
      if(d&&(texture.version!==d.textureVersion||node.material.map!==texture||texture.image!==surface||last.renderer.getContext()!==last.gl||last.gl.isContextLost()!==false)){close();return null;}
      const current=()=>fixed===f&&isReferenceXRSample(sample,{scope:grant.xrScope,scene,canvas:grant.canvas,owner:grant.owner})&&
        f.lastDraw===last&&fixedCurrent()&&f.lastDraw===last&&referenceXRSampleDraw(sample,d)&&texture.version===d.textureVersion&&
        node.material.map===texture&&texture.image===surface&&node.matrixWorld.equals(f.matrix);
      if(!d||!current()||!virtualReferenceXRDrawGeometry(grant.T,d))return null;
      const ray=new Raycaster(new Vector3().fromArray(sample.origin),new Vector3().fromArray(sample.direction),.035,2.3);ray.layers.mask=sample.layerMask;
      const hit=ray.intersectObject(node,false)[0];
      if(!hit?.uv||hit.object!==node||!Number.isInteger(hit.faceIndex))return null;
      const x=hit.uv.x*W,y=(1-hit.uv.y)*H;
      if(x<1100||x>=1745||y<800||y>=1220||grant.blockedClose(sample,hit.point.toArray())||!current()){
        if(fixed===f&&texture.version!==d.textureVersion)close();
        return null;
      }
      if(sample.phase==='selectstart'){f.closeDown={sample,face:hit.faceIndex,x,y,version:texture.version};return Object.freeze({armed:true,inputAuthority:false,operationQualified:false});}
      if(!prior||!sameReferenceXRPair(prior.sample,sample)||prior.face!==hit.faceIndex||prior.version!==texture.version||Math.abs(prior.x-x)>1e-8||Math.abs(prior.y-y)>1e-8)return null;
      const closed=grant.finish(sample);if(fixed===f)close();return closed;
    }catch{if(fixed===f)f.closeDown=null;return null;}
  }
  function armVirtualXRDraw(f,renderer,camera,frame,frameId){
    if(fixed!==f||!f.grant.xrScope||drawLease||!observeFixedFixture().valid)return null;
    const paint=f.typography;
    if(!paint||paint.surface!==surface||paint.contentSerial!==serial)return null;
    if(paint.textureVersion!==texture.version){close();return null;}
    const current=()=>fixed===f&&f.typography===paint&&paint.surface===surface&&paint.contentSerial===serial&&
      paint.textureVersion===texture.version&&fixedCurrent()&&f.contentReady===true;
    const typography=Object.freeze({contentSerial:paint.contentSerial,textureVersion:paint.textureVersion,lines:paint.lines});
    const lease=armReferenceXRDraw({scope:f.grant.xrScope,frame,frameId,renderer,scene,camera,node,geometry:ownedGeometry,material:ownedMaterial,texture,current,typography});
    if(!lease)return null;
    const restore=()=>{if(drawLease?.lease===lease)drawLease=null;lease.cancel();};
    drawLease={lease,restore};
    return Object.freeze({finish(){
      if(drawLease?.lease!==lease)return null;drawLease=null;
      const d=lease.finish();
      if(!d||!current()||!virtualReferenceXRDrawGeometry(f.grant.T,d)){
        // A first offscreen view is not a usable Close. Actual user head
        // look may bring this fixed plane into both eyes. No forced camera,
        // alternate scale, earlier stale receipt or hidden input fallback.
        f.lastDraw=null;f.closeDown=null;return null;
      }
      f.lastDraw=Object.freeze({receipt:d,renderer,gl:renderer.getContext()});return d;
    }});
  }
  function observeFixedFixture(){
    const unqualified={inputAuthority:false,operationQualified:false,renderedVisibilityVerified:false};
    if(!fixed||retireFixedIfStale())return Object.freeze({valid:false,geometryValid:false,contentReady:false,reason:'fixed-presentation-unavailable',...unqualified});
    const contentReady=fixed.contentReady===true&&fixed.contentSerial===serial&&dataState==='ready'&&
      record?.id==='08-02'&&sourceAction08(item)?.kind==='manufacturer-portal';
    if(fixed.virtual===true)return Object.freeze({kind:'virtual-reference-presentation',valid:contentReady,panelIdentityCurrent:true,geometryValid:false,
      nonphysical:true,clearanceCurrent:false,completeScene:false,contentReady,reason:contentReady?'virtual-content-ready':'virtual-content-pending',...unqualified});
    return Object.freeze({valid:contentReady,geometryValid:true,contentReady,
      reason:contentReady?'fixed-content-ready':'fixed-content-pending',...unqualified});
  }
  // One actual normal renderer submission witness on the owned plane.
  // It proves the specific draw callback, not occlusion, covered pixels,
  // optical accuracy, XR or input authority. No forced draw/readback.
  function armFixedFixtureDraw(f,renderer,camera,frameId){
    if(fixed!==f||f.grant?.xrScope||drawLease||!Number.isSafeInteger(frameId)||frameId<1||
       !(renderer instanceof WebGLRenderer)||!(camera instanceof PerspectiveCamera)||renderer.xr?.isPresenting||
       node.onAfterRender!==ownedAfterRender||Object.hasOwn(node,'onAfterRender')||!observeFixedFixture().valid)return null;
    const typography=f.typography;
    const currentTypography=()=>typography&&f.typography===typography&&typography.surface===surface&&texture.image===surface&&
      typography.contentSerial===serial&&f.contentSerial===serial&&typography.textureVersion===texture.version;
    if(!currentTypography())return null;
    const canvas=renderer.domElement,gl=renderer.getContext();
    if(!canvas||!gl||gl.isContextLost()!==false||f.virtual===true&&(canvas!==f.grant.canvas||camera!==f.grant.camera))return null;
    const dimensions=()=>{const r=canvas.getBoundingClientRect(),v=renderer.getCurrentViewport(new Vector4());
      return {cssRect:[r.left,r.top,r.width,r.height],buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
        canvas:[canvas.width,canvas.height],viewport:v.toArray()};};
    const finiteList=a=>Array.isArray(a)&&a.every(Number.isFinite);
    const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
    let count=0,receipt=null,finished=false;
    const hook=function(r,s,c,g,m,group){
      ownedAfterRender.call(this,r,s,c,g,m,group);
      count++;
      try{
        if(this!==node||fixed!==f||r!==renderer||s!==scene||c!==camera||g!==ownedGeometry||m!==ownedMaterial||
           node.material.map!==texture||texture.image!==surface||r.domElement!==canvas||r.getContext()!==gl||
           gl.isContextLost()!==false||!node.visible||!node.matrixWorld.equals(f.matrix)||!currentTypography())return;
        const d=dimensions(),world=node.matrixWorld.toArray(),view=camera.matrixWorld.toArray(),projection=camera.projectionMatrix.toArray();
        if(!Object.values(d).every(finiteList)||!finiteList(world)||!finiteList(view)||!finiteList(projection)||
           d.cssRect[2]<=0||d.cssRect[3]<=0||d.buffer.some(v=>v<=0)||d.viewport[2]<=0||d.viewport[3]<=0)return;
        const corners=[];
        for(const x of [-2.05/2,2.05/2])for(const y of [-2.05*H/W/2,2.05*H/W/2])
          corners.push(new Vector3(x,y,0).applyMatrix4(node.matrixWorld).project(camera).toArray());
        if(corners.some(a=>!finiteList(a)))return;
        receipt={frameId,nodeId:node.id,geometryId:g.id,materialId:m.id,textureId:texture.id,textureVersion:texture.version,
          texturePixels:[surface.width,surface.height],typography:Object.freeze({contentSerial:typography.contentSerial,textureVersion:typography.textureVersion,lines:typography.lines}),matrixWorld:world,cameraWorld:view,cameraProjection:projection,cornersNdc:corners,...d,
          sourceDrawObserved:true,completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,...(f.virtual===true?{nonphysical:true,clearanceCurrent:false}:{})};
      }catch{receipt=null;}
    };
    const restore=()=>{if(drawLease?.hook===hook)drawLease=null;if(node.onAfterRender===hook)delete node.onAfterRender;};
    drawLease={hook,restore};node.onAfterRender=hook;
    return Object.freeze({finish(){
      if(finished)return null;finished=true;restore();
      try{
        if(count!==1||!receipt||fixed!==f||!currentTypography()||renderer.domElement!==canvas||renderer.getContext()!==gl||
           gl.isContextLost()!==false||!observeFixedFixture().valid||!eq(receipt.cameraWorld,camera.matrixWorld.toArray())||
           !eq(receipt.cameraProjection,camera.projectionMatrix.toArray())||
           !eq(receipt.matrixWorld,node.matrixWorld.toArray())||receipt.textureVersion!==texture.version)return null;
        const now=dimensions();if(Object.keys(now).some(k=>!eq(now[k],receipt[k])))return null;
        const current=Object.freeze(receipt);
        if(f.virtual===true){
          // An unreadable/unusable virtual Close is not a current input
          // surface. Retire the local pane rather than trapping controls.
          if(!virtualReferenceDrawGeometry(f.grant.T,current)){close();return null;}
          f.lastDraw=Object.freeze({receipt:current,renderer,gl});
        }
        return current;
      }catch{return null;}
    }});
  }
  // Close only this private fixed presentation; never close a later
  // generic static reader through a stale QA holder.
  function closeFixedFixture(){if(!fixed)return false;close();return true;}
  function close(){
    if(!node?.visible&&!fixed)return;
    const previous=fixed;fixed=null;drawLease?.restore();
    dataAbort?.abort();serial++;releaseMedia();node.visible=false;controls=[];record=null;station=null;
    if(previous){
      const s=previous.saved;
      node.geometry=ownedGeometry;node.material=ownedMaterial;ownedMaterial.map=texture;
      node.matrix.copy(s.matrix);node.matrixWorld.copy(s.world);node.matrixAutoUpdate=s.auto;node.matrixWorldAutoUpdate=s.worldAuto;
      node.matrixWorldNeedsUpdate=s.needs;node.renderOrder=s.order;
      previous.material.depthTest=s.depthTest;previous.material.depthWrite=s.depthWrite;
      if(previous.virtual===true)previous.grant.invalidate();
      // Do not invoke the old static route-reset callback for this unbound
      // presentation fixture. No actual route is opened/closed here.
      return;
    }
    onClose();
  }
  function select(raycaster,event=null){
    if(fixed){retireFixedIfStale();return true;}
    if(!node?.visible)return false;
    const hit=raycaster.intersectObject(node,false)[0];
    if(hit?.uv){
      const x=hit.uv.x*W, y=(1-hit.uv.y)*H;
      focus=-1;controls.find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)?.run(event);
    }
    return true;
  }
  function key(code,event=null){
    if(fixed){retireFixedIfStale();return true;}
    if(!node?.visible||!controls.length)return false;
    if(code==='Enter' || code==='Space'){
      if(focus>=0){const choice=controls[focus];focus=-1;choice.run(event);}
      return true;
    }
    if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(code))return false;
    const delta=code==='ArrowLeft'||code==='ArrowUp'?-1:1;
    focus=focus<0?(delta>0?0:controls.length-1):(focus+delta+controls.length)%controls.length;
    announce(controls[focus].label);draw();return true;
  }
  const api={open,openFixedFixture,observeFixedFixture,closeFixedFixture,close,select,key,get isOpen(){return !!node?.visible;},dispose(){
    if(disposed)return;disposed=true;close();if(node){scene.remove(node);ownedGeometry.dispose();ownedMaterial.dispose();texture.dispose();}
  }};
  fixturePresenters.set(api,Object.freeze({scene,open(plan,scope){
    if(!openFixedFixture(plan,scope))return null;
    const f=fixed;
    return Object.freeze({
      observe:()=>fixed===f?observeFixedFixture():Object.freeze({valid:false,geometryValid:false,contentReady:false,reason:'fixed-presentation-retired'}),
      close:()=>fixed===f&&closeFixedFixture(),
      armDraw:(renderer,camera,frameId)=>fixed===f?armFixedFixtureDraw(f,renderer,camera,frameId):null,
      state:()=>Object.freeze({mode:fixed===f?'fixed':fixed?'different-fixed':node.visible?'static-open':'static-closed',
        nodeId:node.id,geometryId:node.geometry.id,materialId:node.material.id,textureId:texture.id,
        texturePixels:[surface.width,surface.height],visible:node.visible,matrixAutoUpdate:node.matrixAutoUpdate,
        depthTest:node.material.depthTest,depthWrite:node.material.depthWrite,renderOrder:node.renderOrder,
        matrix:node.matrix.toArray(),inputAuthority:false,operationQualified:false}),
    });
  },openVirtual(permit){
    if(!openVirtualFixture(permit))return null;const f=fixed;
    return Object.freeze({observe:()=>fixed===f?observeFixedFixture():Object.freeze({valid:false,geometryValid:false,contentReady:false,reason:'virtual-presentation-retired'}),
      armDraw:(renderer,camera,frameId)=>fixed===f?armFixedFixtureDraw(f,renderer,camera,frameId):null,
      closeEdge:(event,phase)=>virtualCloseEdge(f,event,phase),
      closeXREdge:sample=>virtualCloseXREdge(f,sample),
      armXRDraw:(renderer,camera,frame,frameId)=>armVirtualXRDraw(f,renderer,camera,frame,frameId),
      cancelCloseEdge:()=>{if(fixed===f)f.closeDown=null;},
      retire:()=>{if(fixed!==f)return false;close();return true;},
      state:()=>Object.freeze({mode:fixed===f?'virtual':'static-closed',nodeId:node.id,textureId:texture.id,visible:node.visible,nonphysical:true,clearanceCurrent:false,inputAuthority:false,operationQualified:false,
        ...(f.grant.xrScope&&fixed===f&&fixedCurrent()?{matrixWorld:Object.freeze(node.matrixWorld.toArray()),geometryId:ownedGeometry.id,materialId:ownedMaterial.id,textureVersion:texture.version}: {})})});
  }}));
  return api;
}
