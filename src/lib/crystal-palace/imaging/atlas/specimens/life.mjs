// Thota 2015. All construction coordinates are µm. Local +X runs along the wire.
export const lifeID='BTSD-PNI-0004';
export const lifeRevision='Thota-2015.DIME.r3';
export const nominal=Object.freeze({diameter:25,coat:6,active:1000,stub:500});
export const wireSource='https://pmc.ncbi.nlm.nih.gov/articles/PMC4312748/';
const properties={rho:2.45e-7,metalPa:202e9,jacketPa:496e6};
const evidence=(id,status,source,note)=>({id,status,source,note,uncertainty:null});
const sources=[
  evidence('thota','Reported',wireSource,'Thota et al. §2.1.3, Fig. 1 steps 1–3. Each 25 µm Pt/Ir wire has 6 µm radial PTFE, 37 µm overall. About 1 mm is stripped approximately 2 cm from the distal end. No manufacturing tolerance given.'),
  evidence('deployment','Reported',wireSource,'Fig. 2 steps 3–5 distinguish the wire from its removable needle. Fig. 4 describes differential recording with another LIFE outside the fascicle.'),
  evidence('crop','Assumed',wireSource,'The straight crop has 500 µm of jacket at either end. Square annular shoulders and a full circumference are idealizations. Neither section plane is a terminal. Fig. 2 cannot resolve the profile.'),
  evidence('area','Calculated',wireSource,'Ideal wetted area πdL. The side projection is dL. Microscopic and electrochemical areas remain unknown.'),
  evidence('alloy','Proxy','https://deringerney.com/products/precious-metal-alloys/pt10lr/','Deringer-Ney Pt10Ir physical properties. 24.5 µΩ cm as a bench surrogate. Alloy ratio, temper and resistivity of this specimen are unknown.'),
  evidence('elastic','Proxy','https://integration.alleima.com/contentassets/d924a327aa0b484daa02e79df0997e08/datasheet-alleima-ptir-alloy-medical-wire-en-v2025-06-02-0823-version-1.pdf/download#page=2','Alleima, p. 2. Annealed Pt10Ir at 20 °C, 202 GPa. The actual wire temper is unknown.'),
  evidence('jacket','Proxy','https://www.teflon.com/en/products/product-selection-guide','Chemours, PTFE flexural modulus, ASTM D790, 496 MPa. Bulk value used as an elastic proxy.'),
  evidence('appearance','Illustrative',wireSource,'Fig. 2 gives context only. Light response, metal finish, PTFE transmission and secondary electron yield are assumed. There is no measured texture map.'),
  evidence('bench','Assumed','Ideal bench example','A uniform line in an infinite isotropic conductor with a remote return. Electrode impedance, phase and hardware noise for this revision remain unknown.')
];

// Separate normal domains at physical edges. No internal disks at the shoulders.
// Core ranges are both display cuts, active sidewall, then buried sidewalls.
function wireMesh(n,r,R,half,stub,side){
  const xyz=[],indices=[],q=half+stub;
  const ring=(x,radius)=>{
    const base=xyz.length/3;
    for(let i=0;i<n;i++){
      const t=2*Math.PI*i/n;
      xyz.push(x,radius*Math.cos(t),radius*Math.sin(t));
    }
    return base;
  };
  function strip(a,b,reverse=false){
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      if(reverse)indices.push(a+i,b+j,a+j,a+i,b+i,b+j);
      else indices.push(a+i,a+j,b+j,a+i,b+j,b+i);
    }
  }
  function disk(x){
    const a=ring(x,r),c=xyz.length/3; xyz.push(x,0,0);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      if(x<0)indices.push(c,a+j,a+i);else indices.push(c,a+i,a+j);
    }
  }
  if(!side){
    disk(-q);disk(q);
    const a=ring(-q,r),b=ring(-half,r),c=ring(half,r),d=ring(q,r);
    const top=indices.length;strip(b,c);
    const bottom=indices.length;strip(a,b);strip(c,d);
    return {type:'mesh',xyz,indices,faceCuts:[top,bottom]};
  }
  const [x0,x1]=side<0?[-q,-half]:[half,q];
  strip(ring(x0,R),ring(x1,R));strip(ring(x0,r),ring(x1,r),true);
  strip(ring(x0,r),ring(x0,R));strip(ring(x1,r),ring(x1,R),true);
  return {type:'mesh',xyz,indices,rowClip:true};
}
export function life(options={}){
  const {diameter:d,coat:t,active:L,stub}=Object.assign({},nominal,options);
  if(![d,t,L,stub].every(x=>Number.isFinite(x)&&x>0))throw Error('Positive µm dimensions required');
  const D=d+2*t,a=L/2,r=d/2,detailStub=Math.min(60,stub);
  const dims=u=>({length:L+2*u,width:D,thickness:D,coreDiameter:d,radialPTFE:t,activeLength:L,coveredEach:u,shoulders:[-a,a],cuts:[-a-u,a+u]});
  const detailAssembly={dimensions:dims(detailStub),shapes:{}};
  function part(id,name,instance,side){
    const mat=side?'PTFE':'PtIr';
    detailAssembly.shapes[id]=wireMesh(1024,r,D/2,a,detailStub,side);
    return {id,name,shape:wireMesh(512,r,D/2,a,stub,side),layers:[mat],faces:{all:mat},
      exposed:side?[]:['wall'],instances:[{id:instance,at:[0,0,0]}]};
  }
  const field=(id,label,caption,x,span,tilt,roll,axis,focus,na,readout,fit='square')=>
    ({id,label,caption,center:[x,0],span,semTilt:tilt,optTilt:tilt,roll,axis,focus,na,readout,fit});
  const material=(id,name,rgb,metal,roughness,transmission,yieldSE,youngPa,conductivitySm,evidence)=>
    ({id,name,optical:{rgb,metal,roughness,transmission,profile:'plain'},sem:{yield:yieldSE},
      mechanics:{youngPa},electrical:{conductivitySm},evidence});
  return {
    format:'bts.atlas/1',id:lifeID,revision:lifeRevision,title:'LIFE · DIME 2015',
    units:'um',origin:'Axis through the middle of the exposure',axes:['along wire','radial Y','radial Z'],
    pose:{translation:[0,0,0],rotation:[0,0,0]},dimensions:dims(stub),scope:'One LIFE · straight display crop with a single lateral exposure',
    limits:[6,16000],lod:{detailBelowUm:135,coarseBelowPx:1,standardSides:512,exportDetailSides:1024},
    materials:[material('PtIr','Platinum–iridium',[.44,.49,.54],.93,.205,0,158,properties.metalPa,1/properties.rho,'thota'),
      material('PTFE','PTFE insulation',[.93,.90,.80],.012,.61,.035,85,properties.jacketPa,0,'thota')],
    parts:[part('core','Continuous Pt/Ir','wire-01',0),part('sleeve-A','PTFE · A','jacket-A',-1),part('sleeve-B','PTFE · B','jacket-B',1)],
    detailPart:'core',detailAssembly,openings:[],initial:0,
    sites:[{id:'site-0',index:0,part:'core',instance:'wire-01',face:'wall',center:[0,0,r],axisCenter:[0,0,0],
      centerMeaning:'Surface datum at midspan, +Z meridian',terminal:'T1',areaUm2:d*L,wetAreaUm2:Math.PI*d*L,effectiveAreaUm2:null,
      mask:{xUm:[-a,a],azimuthRad:[0,2*Math.PI],exclude:['buried','cut-A','cut-B']}}],
    terminals:[{id:'T1',instance:'wire-01',role:'dual',channel:null}],
    circuit:{kind:'bidirectional',maxChannels:1,impedanceOhm:null,phaseDeg:null,references:[],returns:[],routing:null,
      conditions:'One conductor. No assigned hardware channel. The bench uses a separate ideal return at infinity.',
      bench:{selected:'T1',channel:0,return:'R∞',reference:'V(∞) = 0',mediumSm:1.5,feedMm:10,currentUA:10,phaseUs:100,
        gapUs:50,reverseRatio:1,bandHz:[300,3000],temperatureK:293.15,ampNvRootHz:5,interfaceFperM2:.2,interfaceOhmM2:.01}},
    fields:[
      field('full','Window','2 mm',0,(L+2*stub)*1.12,0,-5,0,r,.18,'The two outer planes are display cuts. The wire continues beyond them.','axial'),
      field('first','Shoulder A','−500 µm',-a,85,22,-17,180,15,.38,'PTFE ends here. The 6 µm radial step changes the diameter by 12 µm.'),
      {...field('contact','Conductor','Ø 25 µm',0,67,0,57,0,r,.46,'Only the bare sidewall carries the signal. The named point lies on its upper meridian.'),follow:'site'},
      field('second','Shoulder B','+500 µm',a,85,17,70,0,15,.38,'PTFE resumes here. This view looks back along the same continuous wire.'),
      field('section','Section','Ø 37 µm',-a-stub,54,90,0,0,0,.5,'Display cut A. The annulus surrounds the metal. Neither cut face is active.')
    ],provenance:sources
  };
}
