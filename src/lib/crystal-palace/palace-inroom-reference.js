import { CanvasTexture, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';
import { sourceIndex08, sourceAction08, requestSource08 } from './palace-08-02-reference.js';
import { PALACE_EQUIPMENT_JSON, PALACE_EQUIPMENT_SCHEMA, isStationId, localMediaUrl } from './palace-equipment-contract.js';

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

  function init() {
    if(node) return;
    surface=doc.createElement('canvas');surface.width=W;surface.height=H;
    context=surface.getContext('2d',{alpha:false});
    if(!context) return;
    texture=new CanvasTexture(surface);
    texture.colorSpace=SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=LinearFilter;
    node=new Mesh(new PlaneGeometry(2.05,2.05*H/W),
      new MeshBasicMaterial({map:texture,toneMapped:false,depthTest:false,depthWrite:false}));
    node.name='Equipment reference · in-room';node.visible=false;node.renderOrder=80;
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
    if(run)controls.push({x,y,w,h,run,label});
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
    if(!node?.visible) return;
    controls=[];
    context.fillStyle=PALETTE[0];context.fillRect(0,0,W,H);
    context.strokeStyle='#7f684b';context.lineWidth=5;context.strokeRect(10,10,W-20,H-20);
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
          btn(source.label,55,1018,760,72,event=>{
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
        controls.push({x:left,y:pos,w:1690,h:105,run:()=>openItem(row),label:row.title});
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
    const s=++serial;dataAbort?.abort();dataAbort=new AbortController();dataState='loading';draw();
    fetch(PALACE_EQUIPMENT_JSON+station.id+'.json',{signal:dataAbort.signal,credentials:'omit'})
      .then(r=>{if(!r.ok)throw Error('station');return r.json();}).then(value=>{
        if(s!==serial)return;
        if(value?.schema!==PALACE_EQUIPMENT_SCHEMA||value.id!==station.id)throw Error('station');
        record=value;dataState='ready';draw();
      }).catch(()=>{if(s===serial){dataState='failed';draw();}});
  }
  function open(hit,camera) {
    if(!isStationId(hit?.stationId)||!camera)return false;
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
  function close(){
    if(!node?.visible)return;
    dataAbort?.abort();serial++;releaseMedia();node.visible=false;controls=[];record=null;station=null;onClose();
  }
  function select(raycaster,event=null){
    if(!node?.visible)return false;
    const hit=raycaster.intersectObject(node,false)[0];
    if(hit?.uv){
      const x=hit.uv.x*W, y=(1-hit.uv.y)*H;
      focus=-1;controls.find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)?.run(event);
    }
    return true;
  }
  function key(code,event=null){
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
  return {open,close,select,key,get isOpen(){return !!node?.visible;},dispose(){
    close();if(node){scene.remove(node);node.geometry.dispose();node.material.dispose();texture.dispose();}
  }};
}
