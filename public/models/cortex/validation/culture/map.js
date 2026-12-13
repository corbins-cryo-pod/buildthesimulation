// AIS markers are symbols, while the contact rectangles and ruler share a physical scale.
const widthUm=3850,heightUm=2100,colors=['#809a9b','#f3b77b','#a2b6fa','#70e2c0'];
const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
const mounted=new WeakMap();

export function mountMap(canvas,describe){
  mounted.get(canvas)?.dispose();
  const c=canvas.getContext('2d'),abort=new AbortController();
  let data,focus=-1,view;
  if(!canvas.hasAttribute('tabindex'))canvas.tabIndex=0;
  if(!canvas.hasAttribute('role'))canvas.setAttribute('role','button');
  if(!canvas.hasAttribute('aria-label'))canvas.setAttribute('aria-label',
    'Culture map. Press Enter to inspect a cell, use arrow keys to browse, then Escape to return.');

  function draw(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!data||!width||!height)return;
    const {cells,status,cols,rows,pitch,ox,oy,w,h,selected}=data;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    c.fillStyle='#102d30';c.fillRect(0,0,width,height);
    const target=cells[focus],site=selected[focus]??-1;
    const sx=ox+site%cols*pitch,sy=oy+Math.floor(site/cols)*pitch;
    const dx=site<0?0:Math.abs(target.x-sx)+w/2,dy=site<0?0:Math.abs(target.y-sy)+h/2;
    const frameW=Math.max(1,width-22),frameH=Math.max(1,height-38);
    const scale=target?Math.min(Math.min(frameW,frameH)/Math.max(144,5*pitch),
      frameW/(2*dx+30),frameH/(2*dy+30)):Math.min(frameW/widthUm,frameH/heightUm);
    const left=(width-Math.min(frameW,widthUm*scale))/2,top=(height-23-Math.min(frameH,heightUm*scale))/2;
    const right=width-left,bottom=height-23-top;
    const x0=target?clamp(target.x-(right-left)/(2*scale),0,widthUm-(right-left)/scale):0;
    const y0=target?clamp(target.y-(bottom-top)/(2*scale),0,heightUm-(bottom-top)/scale):0;
    const X=x=>left+(x-x0)*scale,Y=y=>top+(y-y0)*scale;
    view={left,top,x0,y0,scale};
    canvas.style.cursor=target?'zoom-out':'zoom-in';
    canvas.setAttribute('aria-pressed',String(!!target));
    c.lineWidth=1;c.strokeStyle='#486765';
    c.strokeRect(left-.5,top-.5,right-left+1,bottom-top+1);
    c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
    if(target){
      const loX=Math.max(0,Math.ceil((x0-ox-w/2)/pitch));
      const loY=Math.max(0,Math.ceil((y0-oy-h/2)/pitch));
      c.fillStyle='#1d4345';c.strokeStyle='#507677';
      for(let j=loY;j<rows&&Y(oy+j*pitch-h/2)<bottom;j++){
        for(let i=loX;i<cols&&X(ox+i*pitch-w/2)<right;i++){
          const x=X(ox+i*pitch-w/2),y=Y(oy+j*pitch-h/2);
          if(data.currents){
            const value=data.currents[i+j*cols];
            const opacity=Math.min(1,.28+Math.abs(value)/1.5);
            c.fillStyle=!value?'#1d4345':value>0?'rgba(255,241,187,'+opacity+')':'rgba(194,125,211,'+opacity+')';
          }
          c.fillRect(x,y,w*scale,h*scale);c.strokeRect(x,y,w*scale,h*scale);
        }
      }
      if(site>=0){
        c.fillStyle='#f8efd345';c.strokeStyle='#ffefd1';c.lineWidth=1.6;
        c.fillRect(X(sx-w/2),Y(sy-h/2),w*scale,h*scale);
        c.strokeRect(X(sx-w/2),Y(sy-h/2),w*scale,h*scale);
        c.beginPath();c.moveTo(X(sx),Y(sy));c.lineTo(X(target.x),Y(target.y));c.stroke();
      }
    }
    const r=target?3.2:clamp(scale*7,.75,1.28);
    function dot(i,x,y,radius){
      const code=status[i];
      if(data.contrast&&!target)radius*=code===0 ? .58 : code===3 ? 1.36 : 2;
      c.fillStyle=data.contrast&&code===0?'#557776':code===4?'#edc9ff':colors[code];
      c.beginPath();c.arc(x,y,radius,0,2*Math.PI);c.fill();
    }
    for(let i=0;i<cells.length;i++){
      const x=X(cells[i].x),y=Y(cells[i].y);
      if(x>=left&&x<=right&&y>=top&&y<=bottom)dot(i,x,y,r);
    }
    c.restore();
    if(target){
      const x=X(target.x),y=Y(target.y);
      c.beginPath();c.arc(x,y,8,0,2*Math.PI);c.lineWidth=1.5;c.strokeStyle='#fff6de';c.stroke();
      dot(focus,x,y,4.3);
    }
    const length=[1000,500,200,100,50,20,10,5,1].find(v=>v*scale<=(right-left)*.22)||1;
    const end=left+length*scale,y=bottom+15;
    c.fillStyle='#c6dfd8';c.strokeStyle='#c6dfd8';c.lineWidth=1.4;
    c.beginPath();c.moveTo(left,y-3);c.lineTo(left,y+3);c.moveTo(left,y);c.lineTo(end,y);
    c.moveTo(end,y-3);c.lineTo(end,y+3);c.stroke();
    c.font='11px monospace';c.textAlign='left';c.fillText(length+' µm',end+7,y+4);
    c.textAlign='right';
    c.fillText(target?'← Whole culture':'Inspect a cell',right,y+4,Math.max(1,right-end-61));
  }
  function inspect(i){
    focus=i;draw();describe(i);
  }
  function pick(x,y){
    if(!view||!data.cells.length)return;
    if(focus>=0)return inspect(-1);
    const {x0,y0,left,top,scale}=view;
    const px=x0+(x-left)/scale,py=y0+(y-top)/scale;
    let nearest=-1,min=Infinity;
    data.cells.forEach((point,i)=>{
      const d=(point.x-px)**2+(point.y-py)**2;
      if(d<min){nearest=i;min=d;}
    });
    inspect(nearest);
  }
  canvas.addEventListener('click',e=>{
    const box=canvas.getBoundingClientRect();
    pick((e.clientX-box.left)*canvas.clientWidth/box.width,(e.clientY-box.top)*canvas.clientHeight/box.height);
  },{signal:abort.signal});
  canvas.addEventListener('keydown',e=>{
    if(!data?.cells.length)return;
    if(e.key==='Enter'||e.key===' ')pick(canvas.clientWidth/2,(canvas.clientHeight-23)/2);
    else if(focus>=0&&e.key==='Escape')inspect(-1);
    else if(focus>=0&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      const delta=e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1;
      inspect((focus+delta+data.cells.length)%data.cells.length);
    }else return;
    e.preventDefault();
  },{signal:abort.signal});
  const resize=new ResizeObserver(draw);resize.observe(canvas);
  function update(next){
    if(data?.cells!==next.cells||focus>=next.cells.length)focus=-1;
    data=next;draw();
  }
  update.inspect=i=>{if(Number.isInteger(i)&&i>=0&&i<data.cells.length)inspect(i);};
  update.reset=()=>{if(focus>=0)inspect(-1);};
  update.dispose=()=>{
    resize.disconnect();abort.abort();
    if(mounted.get(canvas)===update)mounted.delete(canvas);
  };
  mounted.set(canvas,update);
  return update;
}
