// Original diagram, arranged by anatomical layer, sizes enlarged independently.
// Positions and the uncertain SA2 association follow Abraira & Ginty (2013).
(() => {
  const ink='#3b342a', paper='#f7f4eb', color={SA1:'#a04126',FA1:'#17655f',SA2:'#776021',FA2:'#565387'};
  const path=(d,s=ink,w=1,f='none',a='')=>'<path d="'+d+'" stroke="'+s+'" stroke-width="'+w+'" fill="'+f+'" '+a+'/>';
  const oval=(x,y,rx,ry,f,s='none',w=1,a='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" '+a+'/>';
  const rep=(count,func)=>Array.from({length:count},(_,i)=>func(i)).join('');
  const group=(attributes,html)=>'<g '+attributes+'>'+html+'</g>';
  const xform=(transform,html)=>group('transform="'+transform+'"',html);
  const rot=(x,y,d,html)=>xform('translate('+x+' '+y+') rotate('+d+')',html);
  let seed=381, serial=0;
  const r=()=> (seed=Math.imul(16807,seed)>>>0)/4294967296;
  const pick=(n)=>Math.floor(r()*n);
  const surf='M152 25'+rep(4,i=>' c10 -13 19 -1 30 -6 s20 -5 31 2 q8 6 18 4');
  const base='M152 107'+rep(4,i=>' c25 0 13 -54 39 -54 s14 54 40 54');
  const deep='M152 253 C195 240 227 271 256 252 S302 268 339 247 S440 246 468 238';
  const skinclip=surf+' L468 323 Q430 330 395 324 T308 324 T232 324 T152 323Z';
  const defs='<defs>'+
    '<clipPath id="sk-plate"><path d="'+skinclip+'"/></clipPath>'+
    '<clipPath id="sk-upper"><path d="'+base+' V0H152Z"/></clipPath>'+
    '<clipPath id="sk-lower"><path d="'+deep+' V340H152Z"/></clipPath>'+
    '<pattern id="sk-cells" width="41" height="31" patternUnits="userSpaceOnUse">'+
      path('M0 1H9L15 6L9 11H0M9 1L15 -4H27L32 1L27 6H15M32 1H41M32 11H41M32 11L27 6M9 11L15 16H27L32 11M15 16L9 22H0M27 16L32 22H41M9 22L15 27H27L32 22M15 27L9 32H0M27 27L32 32H41','#987e65',.45)+
      [[2,6],[21,1],[21,12],[2,17],[21,22],[2,27],[37,6],[37,17],[37,27]].map(([x,y])=>oval(x,y,1.6,1.1,'#92755e')).join('')+
    '</pattern>'+
    '<pattern id="sk-etch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">'+path('M1 0V5','#796044',.55)+'</pattern>'+
    '<pattern id="sk-fat" width="90" height="64" patternUnits="userSpaceOnUse">'+
      [[0,0,21,16],[44,0,21,16],[90,0,21,16],[0,64,21,16],[44,64,21,16],[90,64,21,16],[67,32,26,18],[21,32,18,18]].map(([x,y,w,h])=>oval(x,y,w,h,'#faf2d7','#bb9d70',.8)+oval(x,y,w-2,h-2,'none','#d7bf94',.6)+oval(x-w+4,y,1,4,'#ad9265')).join('')+
    '</pattern></defs>';
  const collagen=rep(122,()=>{
    let x=128+pick(355),y=54+pick(231),n=24+pick(38);
    return rot(x,y,pick(100)-50,rep(1+pick(3),i=>path('M0 '+2*i+' q9 -5 20 -1 t'+(n-18)+' -3','#8e7e62',.55)));
  });
  const specks=rep(130,()=>rot(153+pick(310),54+pick(201),pick(172)-86,oval(0,0,1+pick(4),.9,'#8c7c64')));
  const tissue=defs+path(skinclip,'none',0,'#f4ebd6')+
    group('clip-path="url(#sk-plate)"',
      group('opacity=".41"',collagen+specks)+
      group('clip-path="url(#sk-lower)"',path('M152 222H468V339H152Z','none',0,'#e9d9ad')+path('M152 222H468V339H152Z','none',0,'url(#sk-fat)'))+path(deep,'#ac9067',.9)+
      group('clip-path="url(#sk-upper)"',
        path('M152 0H468V121H152Z','none',0,'#e8c2a2')+
        path('M152 0H468V121H152Z','none',0,'url(#sk-cells)')+
        path(surf+' V-20H152Z','#f2ddbc',32,'#f2ddbc')+
        rep(5,i=>xform('translate(0 '+(3+i*3)+')',path(surf,'#88694d',.7)))+
        path(base,'#7d503f',12,'none','stroke-dasharray="1 4"')+
        path(base,'#693f31',1.9))+
      path(base,'#663f32',1.2)+
      path('M152 0H161V340H152ZM455 5H468V339H455Z','none',0,'url(#sk-etch)','opacity=".7"'))+
    path(skinclip,ink,1.4)+path(surf,ink,1.7);
  function shaft(d) {
    return path(d,paper,10)+path(d,'currentColor',7.6)+path(d,ink,5.7,'none','stroke-dasharray="24 3"')+path(d,paper,4.5,'none','stroke-dasharray="24 3"')+path(d,'currentColor',2);
  }
  function fork(d) {return path(d,paper,4.7)+path(d,'currentColor',2.8);}
  const merkel=shaft('M249 324C223 294 266 263 281 228S283 186 257 155')+
    fork('M257 155Q230 143 231 108 M257 155Q269 128 253 86 M234 133Q202 121 211 86 M249 149Q242 121 242 102 M221 128Q215 120 219 101')+
    [[211,82,61],[219,97,41],[231,101,0],[242,97,-39],[253,82,-61]].map(([x,y,a])=>rot(x,y,a,
    oval(0,0,7,5,'#f4bc95','currentColor',1.3)+oval(-.7,0,3,2.3,'currentColor')+path('M-7 3Q-1 9 7 3Q1 15 -7 3Z','currentColor',.8,'currentColor'))).join('');
  const meissner=shaft('M282 325C258 277 342 253 325 201S356 154 349 108')+
    rot(349,88,3,oval(0,0,15,29,'#bbd7c9','currentColor',1.5)+oval(0,0,13,26,paper,'currentColor',.8)+
    rep(9,i=>{let x=i%2?1:-1, y=5*i-20, w=11-Math.round(y*y/100);return rot(0,y,x*10,oval(0,0,w,2.6,'#bdd4c1','currentColor',.8)+oval(x*(w-3),0,2.4,1.3,'currentColor'));})+
    path('M0 25 Q-9 20 0 16T0 6T0 -4T0 -14T0 -22','currentColor',2));
  const ruffini=shaft('M212 325Q227 299 206 274T188 222')+
    rot(222,208,-10,rep(7,i=>path('M-66 '+(i*2-8)+'Q-54 '+(5-i*2)+' -45 '+(i-3)+' L49 '+(6-i*2)+'q6 -3 8 1','#907c43',.9))+
    path('M-51 0Q-1 -37 51 0Q1 36 -51 0Z','currentColor',1.4,'#efe2b5')+
    rep(7,i=>path('M-52 0q25 '+(i*5-15)+' 50 '+(4*i-12)+' Q20 '+(i*5-15)+' 54 0','currentColor',.65))+
    path('M-39 9Q-29 -4 -9 0T20 1M-14 0L-3 -6 9 -8M0 2L9 10 19 8M22 1L34 -1','currentColor',2.6)+
    [[9,-8],[19,8],[34,-1],[-12,-1]].map(([x,y])=>oval(x,y,3.1,2.3,'currentColor')).join(''));
  const pacinian=shaft('M332 325Q317 305 347 285')+
    rot(389,247,39,oval(0,0,43,67,paper,'currentColor',1.8)+
      rep(13,i=>oval(0,0,40-i*2.65,64-i*2.98,i%2?'#e1dccf':'#f7f2e4','currentColor',i%2?.7:1.1))+
      rep(35,i=>{const a=r()*Math.PI*2, l=pick(12);return rot(Math.round((40-l*2.65)*Math.cos(a)),Math.round((64-l*2.98)*Math.sin(a)),Math.round(180*a/Math.PI),oval(0,0,.96,2.7,'currentColor'));})+
      path('M0 64V-24',paper,5.7)+path('M0 64V-24','currentColor',3.4)+oval(0,-21,3,5,'currentColor'));
  const text=(x,y,t,size,c=ink,more='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" '+more+'>'+t+'</text>';
  const organ=(type,name,detail,origin,y,leader,drawing,selected)=>{
    const x=origin+7, active=type===selected, c=color[type];
    const box='<rect x="'+origin+'" y="'+y+'" width="135" height="82" fill="'+c+'" opacity="'+(active?.085:0)+'"/>';
    return group('data-type="'+type+'" color="'+c+'" tabindex="0" role="button" aria-label="'+type+' '+name+', '+detail+'" aria-pressed="'+active+'" style="cursor:pointer"',
      '<title>'+name+' · '+type+'</title>'+drawing+box+
      '<rect class="sk-focus" x="'+origin+'" y="'+y+'" width="135" height="82" stroke="'+c+'" fill="transparent" stroke-width="1.2" opacity="0"/>'+
      (active?path('M'+origin+' '+y+'v82',c,3):'')+
      path(leader,ink,1)+path(leader,'transparent',16)+
      text(x,y+22,type,18,c,'style="font-family:monospace;font-weight:bold;letter-spacing:1px"')+
      text(x,y+47,name,21,c,'font-weight="bold"')+
      text(x,y+68,detail,15,ink,'font-style="italic"'));
  };
  const cache={};
  window.skinPlate=(selected='SA1')=>{
    if(!cache[selected]) cache[selected]=
    '<svg xmlns="http://www.w3.org/2000/svg" width="620" height="365" viewBox="0 0 620 365" style="display:block;width:100%;height:auto;font-family:Georgia,serif" stroke-linecap="round" stroke-linejoin="round" role="group" aria-label="Schematic section of a hairless fingertip. Select a sensory ending.">'+
    '<style>g[data-type]:is(:hover,:focus-visible) > .sk-focus{opacity:1}</style>'+
    tissue+
    organ('SA1','Merkel','Basal epidermis',4,48,'M62 64H176L207 89',merkel,selected)+
    organ('FA1','Meissner','Dermal papilla',482,48,'M482 64H408L365 82',meissner,selected)+
    organ('SA2','Ruffini','Putative link',4,190,'M62 206H146L177 212',ruffini,selected)+
    organ('FA2','Pacinian','Deep tissue',482,218,'M482 234H452L436 241',pacinian,selected)+
    text(310,355,'Schematic section  ·  Endings enlarged',15,'#655b4a','text-anchor="middle" font-style="italic"')+'</svg>';
    return cache[selected].replaceAll('sk-', 'skin'+ (++serial) +'-');
  };
})();
