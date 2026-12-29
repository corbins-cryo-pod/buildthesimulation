// External NP1110 probe package in a straight, unstrained inspection pose.
// All unreported details are visual estimates, including the Z allocation.
// Electrical pins below are surface geometry only. No inferred net list.
export function package1110(d,add,terminals){
 const {baseW,baseL,smdW,smdL,capW,capL,spacerW,spacerL,flexW,flexL,flexT}=d.package;
 const start=d.length,junction=start+baseL,neck=junction+smdL,tail=neck+flexL;
 const byType=new Map();
 function plate(id,category,name,mat,xy,z,h){
  add({id,name,registry:category,shape:{type:'prism',xy,height:h},faces:{all:mat},layers:[mat],instances:[{id:id+'-01',at:[0,0,z]}],exposed:['top','wall']});
 }
 function box(id,category,name,mat,x,y,z,w,l,h,instance){
  const key=[id,w,l,h].join('/');let p=byType.get(key);
  if(!p){
   const a=w/2,b=l/2;
   p={id,name,registry:category,shape:{type:'prism',xy:[[-a,-b],[a,-b],[a,b],[-a,b]],height:h},
    faces:{all:mat},layers:[mat],instances:[],exposed:['top','wall']};
   byType.set(key,p);add(p);
  }
  p.instances.push({id:instance??id+'-'+(p.instances.length+1),at:[x,y+l/2,z]});
 }
 const a=baseW/2,b=smdW/2,c=flexW/2;
 // Die lies against the root end of the shank. Joined extrusions meet end to end.
 plate('base','package','Probe base','epoxy',[[-a+400,start],[a-400,start],[a,start+400],[a,junction],[-a,junction],[-a,start+400]],-24,344);
 box('spacer','package','Silicon spacer','spacerSi',0,start+300,320,spacerW,spacerL,635);
 const capStart=start+480;
 box('lid','package','Metal cap','cap',0,capStart,955,capW,capL,615);
 for(const s of [-1,1])box('rail','package','Cap shoulder','cap',s*(capW/2-380),capStart,1570,760,capL,206);
 plate('seal','package','Bond encapsulation','epoxy',[[-a,start+8800],[a,start+8800],[a,junction],[-a,junction]],320,580);
 plate('board','smd','Component carrier','pcb',[[-a,junction],[a,junction],[b,junction+580],[b,neck-480],[b-480,neck],[-b+480,neck],[-b,neck-480],[-b,junction+580]],-24,344);
 box('ic','smd','IC envelope','chip',-520,junction+4730,320,3740,3950,710);
 box('mark','smd','Orientation mark','rim',-2000,junction+8020,1030,260,260,9);
 for(const s of [-1,1]){
  for(let j=0;j<7;j++) box('lead','smd','IC land','solder',-520+s*2080,junction+4940+j*535,320,420,270,165);
 }
 function passive(x,y){
  box('mlcc','smd','Passive body','ceramic',x,y+175,320,445,610,405);
  for(const dy of [0,785])box('end','smd','Termination','solder',x,y+dy,320,445,175,405);
 }
 for(let k=0;k<9;k++)for(let j=0;j<3;j++)passive((k-4)*684,junction+500+j*1280);
 for(let j=0;j<4;j++)passive(2590,junction+4500+j*1150);
 for(let k=0;k<7;k++)passive((k-3)*850,junction+9650);
 // Two stagger-free rows at the package junction, visible in imec Fig. 3.
 for(const s of [-1,1])box('land','smd','Bond landing','metal',s*1520,neck-830,320,2760,700,25);
 box('ribbon','flex','Flex circuit','flex',0,neck,-24,flexW,flexL,flexT);
 const z=flexT-24;
 for(let j=0;j<19;j++)box('line','flex','Visible flex stripe','copper',(j-9)*148,neck,z,69,flexL,3);
 // Functional labels follow the arrows in the front photograph, viewed with tip down.
 for(const side of [-1,1]){
  const bus=side<0?'REF':'GND';
  for(let i=0;i<4;i++){
   const y=neck+[600,10400,21800,32800][i],x=side*(c-365),id=bus+'-'+i;
   box('pad','pads','External reference and ground pads','metal',x,y,z,500,2700,10,id);
   terminals.push({id,role:bus==='REF'?'reference':'return',bus,instance:id,channel:null,center:[x,y+1350,z+10]});
  }
 }
 const tongueW=13200;
 plate('fan','flex','Connector fan-out','flex',[[-c,tail],[c,tail],[tongueW/2,tail+2650],[-tongueW/2,tail+2650]],-24,flexT);
 box('tongue','flex','Connector tongue','pcb',0,tail+2650,-24,tongueW,3280,flexT);
 for(let j=0;j<45;j++)box('finger','flex','ZIF contact','metal',(j-22)*280,tail+2870,z,155,2840,10,'ZIF-'+(j+1));
}
