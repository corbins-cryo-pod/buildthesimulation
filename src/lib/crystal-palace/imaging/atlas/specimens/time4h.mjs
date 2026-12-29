import {params,evidence,stack,positions,terminalTable} from './time4h-data.mjs';
import {harness,loopMesh,tube} from './time4h-solids.mjs';


const materials=[
 ['base','BPDA-PPD substrate',[.72,.38,.087],0,.51,0,134,'stack'],
 ['pi','Polyimide insulation',[.97,.61,.18],0,.38,.53,147,'stack'],
 ['wall','Etched polyimide',[.61,.26,.06],0,.58,0,100,'stack'],
 ['sic','Silicon carbide',[.66,.67,.61],.14,.34,.2,117,'stack'],
 ['pt','Platinum',[.98,.96,.87],.81,.23,0,200,'mask'],
 ['ir','Iridium',[.48,.52,.56],.69,.31,0,175,'stack'],
 ['oxide','Porous SIROF',[.155,.139,.13],.28,.82,0,118,'mask'],
 ['alloy','MP35N',[.59,.64,.70],.82,.29,0,177,'guiho'],
 ['pei','Polyesterimide',[.58,.38,.22],0,.3,.38,141,'guiho'],
 ['silicone','Silicone tube',[.54,.57,.55],0,.43,.7,108,'guiho'],
 ['boot','Mount and strain relief',[.78,.75,.65],0,.65,.08,131,'pose'],
 ['ceramic','Printed ceramic',[.36,.48,.39],.08,.61,0,141,'guiho'],
 ['ivory','Connector dielectric',[.94,.91,.79],0,.41,0,149,'pose'],
 ['pin','Connector poles',[.22,.17,.09],.6,.39,0,173,'pose'],
 ['suture','Prolene sling',[.17,.35,.63],0,.37,.05,115,'guiho'],
 ['steel','Needle',[.62,.65,.71],.8,.21,0,181,'pose']
].map(([id,name,rgb,metal,roughness,transmission,yieldValue,evidence])=>({
 id,name,evidence,optical:{rgb,metal,roughness,transmission,profile:id==='oxide'?'porous':'plain',...(id==='oxide'?{grainUm:.054}:{})},
 sem:{yield:yieldValue},mechanics:{youngPa:null},electrical:{conductivitySm:null}
}));
function fields(p){
  const make=(id,label,caption,span,center,roll=0,tilt=0,extra={})=>({id,label,caption,span,center,roll,axis:0,na:.55,optTilt:tilt,semTilt:tilt,...extra});
  return [
    make('edge','Site edge','SIROF',124,[0,0],-66,5,{follow:'site',pivotUm:0,dy:-36,na:.34}),
    make('contact','Aperture','80 µm',127,[0,0],-25,0,{follow:'site',pivotUm:0,fit:'square',na:.62}),
    make('row','One face','L1–7',6190,[0,7250],-90,0,{side:'L',na:.18}),
    make('opposed','Opposed','R1–7',6190,[0,7625],-90,180,{side:'R',na:.18}),
    make('offset','Both rows','flat pair',6220,[0,7437.5],-90,0,{layout:'register',na:.16}),
    make('ground','Ground','109',955,[6400,45],0,0,{target:14+33+20,na:.3}),
    make('pore','Oxide','rim',14,[0,0],-52,14,{follow:'site',pivotUm:0,dy:-39,na:.84}),
    make('fold','Distal loop','pose',1360,[0,p.run-300],-90,71,{na:.18}),
    make('film','Thin film','L pose',24500,[10200,5400],0,0,{fit:'outline',height:14600,na:.15}),
    make('full','Assembly','Fig. 2a',115000,[51500,9800],0,0,{fit:'outline',height:34000,na:.15})
  ];
}
export function time4h(options={}){
  const p={...params,...options},s=stack(p),sites=positions(p),terminals=terminalTable(sites),parts=[],openings=[];
  const defs=new Map();
  function part(id,mat,shape,group='film',wall){
    const d={id,name:id.replaceAll('-',' '),group,shape,layers:[mat],faces:{all:mat,...(wall?{wall}:{})},instances:[],exposed:id==='sirof'?['top']:[]};
    parts.push(d);defs.set(id,d);return d;
  }
  function place(key,id,at,rotation=[0,0,0],tags={}){
    defs.get(key).instances.push({id,at,rotation,...tags});
  }
  const cyl=(r,h)=>({type:'cylinder',radius:r,height:h});
  const win=(w,l,r,h)=>({type:'aperture',width:w,length:l,radius:r,height:h});
  const box=(w,h,t)=>({type:'prism',height:t,xy:[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]});
  const a=p.aperture/2,b=p.landing/2,g=p.groundPitch,H=g*Math.sqrt(3)/2;
  part('sirof','oxide',cyl(a,p.oxide),'active');
  part('iridium','ir',cyl(a,p.ir),'metal');
  part('landing','pt',cyl(b,p.pt),'metal');
  part('adhesion','sic',cyl(b,p.lowerSiC),'metal');
  part('active-rim','pi',win(p.strip,250,a,p.cap),'film','wall');
  part('return-rim','pi',win(g,H,a,p.cap),'film','wall');
  for(const k of ['active-rim','return-rim'])openings.push({part:k,through:false,floor:'sirof'});
  part('pad-seal','sic',tube([[0,0,0],[0,0,p.upperSiC]],b,160,a),'metal');
  const trackLayers=[['sic',p.lowerSiC,p.base],['pt',p.pt,p.base+p.lowerSiC],['sic',p.upperSiC,s.metal]];
  for(const side of ['L','R']){
    const sign=side==='L'?1:-1,rot=[sign===1?0:180,0,0],Z=h=>sign*(p.foldRadius-s.neutral+h);
    const local=sites.filter(o=>o.side===side),drive=local.slice(0,7),ret=local.slice(7);
    let seq=0;
    function put(k,x,y,h,region,extra={},id){
      place(k,id??side+'-'+k+'-'+(++seq),[x,y,Z(h)],rot,{side,region,...extra});
    }
    function rect(mat,x1,y1,x2,y2,z,t,region,group='film',net){
      if(x2-x1<1e-6||y2-y1<1e-6)return;
      const w=x2-x1,l=y2-y1,id=mat+'-'+group+'-'+[w,l,t].map(n=>+n.toFixed(5)).join('x');
      if(!defs.has(id))part(id,mat,box(w,l,t),group);
      put(id,(x1+x2)/2,(y1+y2)/2,z,region,{net});
    }
    function metal(x1,y1,x2,y2,net,region){
      for(const [m,t,z] of trackLayers)rect(m,x1,y1,x2,y2,z,t,region,'metal',net);
    }
    for(const o of local){
      const [x,y]=o.center,key=o.terminal,net={net:key};
      put('sirof',x,y,s.metal+p.ir,key,net,o.instance);
      put('iridium',x,y,s.metal,key,net);
      put('landing',x,y,p.base+p.lowerSiC,key,net);
      put('adhesion',x,y,p.base,key,net);
      put('pad-seal',x,y,s.metal,key,net);
      put(o.role==='drive'?'active-rim':'return-rim',x,y,s.track,key);
    }
    // Seven parallel Pt routes, each stepping onto the centreline only
    // after passing the previous landing. Split at every detail crop.
    const W=p.strip/2,T=p.trace/2,Y=i=>-205-i*31;
    const cuts=[460,...drive.flatMap(d=>[d.center[1]-125,d.center[1]+125]),p.run];
    for(let j=0;j<cuts.length-1;j++){
      const y0=cuts[j],y1=cuts[j+1],detail=j%2?drive[(j-1)/2].id:undefined;
      rect('base',-W,y0,W,y1,0,p.base,detail);
      if(!detail)rect('pi',-W,y0,W,y1,s.track,p.cap);
      for(const x of [-W,W-8])rect('base',x,y0,x+8,y1,p.base,s.track-p.base,detail);
      for(const [i,o] of drive.entries()){
        const x=p.trackCenters[i],y=o.center[1],end=y-(i?85:b-.3);
        if(y0>=end)continue;
        metal(x-T,y0,x+T,Math.min(y1,end),o.id,detail);
        if(i&&y1>end){
          metal(x-T,end,T,end+2*T,o.id,detail);
          metal(-T,end+2*T,T,y-b+.3,o.id,detail);
        }
      }
    }
    // Full L ribbon, central return and a meander-free signal bundle.
    const G='G'+side;
    rect('base',-W,-460,16200,460,0,p.base,G);
    // Close only the free edges. Trace bundles cross both the strip neck
    // at Y=460 and the MFI fan seam at X=16200.
    rect('base',-W,-460,-W+8,460,p.base,s.track-p.base);
    rect('base',-W+8,-460,16200,-452,p.base,s.track-p.base);
    rect('base',W-8,452,16200,460,p.base,s.track-p.base);
    rect('pi',-W,-460,16200,p.groundY-1.5*H,s.track,p.cap,G);
    rect('pi',-W,p.groundY+1.5*H,16200,460,s.track,p.cap,G);
    for(let row=0;row<3;row++){
      const list=ret.filter(o=>o.id.startsWith(G+'-'+(row+1)+'-'));
      const y=list[0].center[1];
      rect('pi',-W,y-H/2,list[0].center[0]-g/2,y+H/2,s.track,p.cap,G);
      rect('pi',list.at(-1).center[0]+g/2,y-H/2,16200,y+H/2,s.track,p.cap,G);
      for(const [j,o] of list.entries()){
        const x=o.center[0];
        if(j)metal(x-g+b-.3,y-T,x-b+.3,y+T,G,G);
        if(row!==1&&x<8650){
          // Vertical cross-ties intersect the horizontal bridge halfway
          // between two middle-row disks, without cutting an aperture.
          const yA=row===0?y+b-.3:p.groundY+T,yB=row===0?p.groundY-T:y-b+.3;
          metal(x-T,yA,x+T,yB,G,G);
        }
      }
    }
    const end=ret.at(-1).center;
    metal(end[0]+b-.3,end[1]-T,16200,end[1]+T,G,G);
    for(let i=0;i<7;i++){
      const x=p.trackCenters[i],y=Y(i);
      metal(x-T,y-T,x+T,460,drive[i].id);
      metal(x+T,y-T,16200,y+T,drive[i].id);
    }
    // Four true through-eyes, two per flap position and face.
    for(const x of [620,10000])for(const d of [-1,1]){
      if(!defs.has('eyelet')){
        part('eyelet','base',win(850,840,246,s.total),'film','wall');
        openings.push({part:'eyelet',through:true});
      }
      put('eyelet',x,d*880,0);
    }
    // MFI transition with three holes per pad. Exact fan-out is illustrative.
    const outline=[[0,-460],[1200,-1032],[1200,1032],[0,460]];
    for(const [mat,z,t] of [['base',0,p.base],['pi',s.track,p.cap]]){
      const id='fan-'+mat;
      if(!defs.has(id))part(id,mat,{type:'prism',height:t,xy:outline},'joint');
      put(id,16200,0,z);
    }
    rect('base',17400,-1032,p.filmEnd-1000,1032,0,p.base,undefined,'joint');
    rect('pi',17400,-1032,19800,1032,s.track,p.cap,undefined,'joint');
    for(let j=0;j<8;j++){
      const net=j===7?G:drive[6-j].id,from=j===7?end[1]:Y(6-j),y=(j-3.5)*258;
      const key='fan-trace-'+side+j;
      part(key,'pt',{type:'prism',height:p.pt,xy:[[0,-T],[1200,sign*(y-from)-T],[1200,sign*(y-from)+T],[0,T]]},'joint');
      put(key,16200,from,p.base+p.lowerSiC,null,{net});
      for(const [suffix,z,height] of [['under',p.base,p.lowerSiC],['over',s.metal,p.upperSiC]]){
        const label=key+'-'+suffix;
        part(label,'sic',{...defs.get(key).shape,height},'joint');
        put(label,16200,from,z,null,{net});
      }
      metal(17400,y-T,19800,y+T,net);
      for(const [k,m,r,h,z] of [['pi','pi',92,p.cap,s.track],['pt','pt',48,p.pt,p.base+p.lowerSiC],['sic','sic',48,p.lowerSiC,p.base],['substrate','base',48,p.base,0]]){
        const key='mfi-'+k;
        if(!defs.has(key)){
          part(key,m,win(1000/3,k==='pt'||k==='sic'?218:258,r,h),'joint');
          openings.push(k==='pi'?{part:key,through:false,floor:'mfi-pt'}:{part:key,through:true});
        }
        for(let l=0;l<3;l++)put(key,19800+(l+.5)*1000/3,y,z,undefined,{net});
      }
    }
  }
  part('distal-loop','base',loopMesh(p,s.total),'film');
  place('distal-loop','bend',[0,p.run,0]);
  harness(p,part,place,s.total);
  // Parallel inspection strips are a registered plan comparison only.
  // The folded coordinates and every electrical ID remain immutable.
  for(const o of sites.slice(0,14))o.layouts={register:[o.normal[2]*285,o.center[1],0]};
  for(const def of parts)for(const ob of def.instances){
    if(ob.side&&ob.at[1]>460&&Math.abs(ob.at[0])<190){
      const sign=ob.side==='L'?1:-1;
      ob.layouts={register:{at:[ob.at[0]+sign*285,ob.at[1],sign*ob.at[2]-sites[0].center[2]],rotation:[0,0,0]}};
    }
  }
  return {format:'bts.atlas/1',id:p.id,title:'TIME-4H',revision:p.revision,parameters:p,
    scope:'14 sites · 2 returns · 232 openings. Fold and lead pose estimated',
    origin:'Ribbon elbow on the plane between arms. X toward cable, Y toward loop, L outward +Z.',
    axes:['lead','strip','L normal'],pose:{translation:[0,0,0],rotation:[0,0,0]},units:'um',
    dimensions:{width:p.strip,length:p.run,thickness:s.total},limits:[2,260000],lod:{detailBelowUm:260,coarseBelowPx:2},
    materials,parts,openings,sites,terminals,detailPart:'sirof',detailRegions:true,initial:3,
    provenance:evidence,fields:fields(p),defaultMode:'light',defaultEye:false,orbitSite:true,showBuried:true,mergeCoplanar:true,
    circuit:{kind:'stimulation',maxChannels:14,impedanceOhm:null,measurements:p.EIS,conditions:'STIMEP bipolar pair. GL and GR kept separate. Choose an opening for the saline calculation.',references:[],returns:['GL','GR'],routing:null}};
}
