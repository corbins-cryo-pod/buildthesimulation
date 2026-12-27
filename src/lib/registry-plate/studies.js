// Local coordinates are millimetres for metric crops, arbitrary units otherwise.
// Identical primitives share geometry so the plate loader can instance them.
import * as T from 'three';
const palette = {
  amber: [0xad5b19,.26], gold:[0xffba3a,.72], copper:[0xbd632f,.5],
  metal:[0x95a5b2,.64], platinum:[0xd1d9dd,.65], oxide:[0x384458,.38],
  glass:[0x488fa2,.04,.49], gel:[0x328995,.05,.53], blue:[0x327a94,.28],
  film:[0xb16b20,.20,.84], ceramic:[0xf2e2bd,.05], silicon:[0x394c63,.38],
  black:[0x202937,.12], red:[0xc4533d,.22], green:[0x35c68f,.19], light:[0x49caff,.13],
  tissue:[0xc86c5a,.02], axon:[0xeb9f5c,.06], white:[0xe2e6e1,.05]
};
const tau=2*Math.PI, {sin,cos}=Math;
const seq=(n,fn)=>{for(let i=0;i<n;i++)fn(i,i-(n-1)/2)};
export function buildStudy(n){
 const root=new T.Group(), shapes=new Map(), materials=new Map();
 function put(k,c,x,y,z,sig,make){
   if(!materials.has(c)){
     const [color,metalness,opacity=1]=palette[c];
     materials.set(c,new T.MeshStandardMaterial({color,metalness,roughness:.36,opacity,
       transparent:opacity<1,depthWrite:opacity===1,side:T.DoubleSide}));
   }
   const key=sig?.join('/');
   if(key&&!shapes.has(key))shapes.set(key,make());
   const m=new T.Mesh(key?shapes.get(key):make(),materials.get(c));
   m.name=m.userData.registryPart=k;
   m.position.set(x,y,z); root.add(m);return m;
 }
 function box(k,c,x,y,z,w,h,t,r=0){
   return put(k,c,x,y,z,['b',w,h,t,r],()=>{
     if(!r)return new T.BoxGeometry(w,h,t);
     const s=new T.Shape(),a=w/2,b=h/2;
     r=Math.min(r,a,b);
     s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);
     s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);
     s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
     const bevel=Math.min(t*.16,r*.2);
     // Three extrudes the bevel outwards. Keep the requested envelope exact.
     const g=new T.ExtrudeGeometry(s,{depth:t-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:8});
     g.computeBoundingBox();
     const dims=g.boundingBox.getSize(new T.Vector3());
     return g.center().scale(w/dims.x,h/dims.y,t/dims.z);
   });
 }
 function rod(k,c,x,y,z,d,h,top=d,segments=32){
   return put(k,c,x,y,z,['r',d,h,top,segments],()=>new T.CylinderGeometry(top/2,d/2,h,segments).rotateX(Math.PI/2));
 }
 function ball(k,c,x,y,z,w,h=w,t=w){
   return put(k,c,x,y,z,['o',w,h,t],()=>new T.SphereGeometry(.5,22,14).scale(w,h,t));
 }
 function line(k,c,r,points,segments=24){
   return put(k,c,0,0,0,null,()=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),segments,r,8,false));
 }
 function ring(k,c,x,y,z,r,w,h,start=0,arc=tau){
   return put(k,c,x,y,z,['a',r,w,h,start,arc],()=>{
     const s=new T.Shape();s.absarc(0,0,r+w,start,start+arc,false);
     s.absarc(0,0,r,start+arc,start,true);s.closePath();
     return new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:36}).translate(0,0,-h/2);
   });
 }
 function spiral(k,c,r,rad,len,turns,a=0){
   const m=Math.ceil(turns*40);
   line(k,c,r,Array.from({length:m+1},(_,i)=>[rad*cos(a+tau*turns*i/m),rad*sin(a+tau*turns*i/m),len*(i/m-.5)]),m*2);
 }
 function flex(x,y,w,len,t,tracks=8){
   box('tail','amber',x,y+len/2,0,w,len,t,w*.06);
   seq(tracks,(i,u)=>{
     const X=x+u*w*.88/tracks;
     box('routes','copper',X,y+.48*len,t*.52,w*.22/tracks,len*.95,t*.08);
     box('terminal','gold',X,y+.9*len,t*.65,w*.6/tracks,len*.16,t*.3);
   });
 }
 function array(cols,rows,p,d,options={}){
   const {omit=0,t=.052*p,base='film',pad='gold',x=0,y=0,z=0,tail=true}=options;
   const w=(cols+.55)*p,h=(rows+.55)*p;
   box('film',base,x,y,z-t/2,w,h,t,p*.7);
   if(tail)flex(x,y+h*.48,w*.38,w*.36,t);
   seq(cols,(i,u)=>{
     const X=x+u*p;
     if(options.traces!==false)box('routes','copper',X,y,z+.007*p,p*.045,Math.max(rows-1,.5)*p,.014*p);
     seq(rows,(j,v)=>{
       if(omit&&[0,cols-1].includes(i)&&[0,rows-1].includes(j))return;
       const Y=y+v*p;
       if(options.square)box('contacts',pad,X,Y,z+.018*p,d,d,.036*p);
       else rod('contacts',pad,X,Y,z+.018*p,d,.036*p,d,20);
       if(options.led)box('led',options.led,X,Y,z+.11*p,d*.78,d*.78,p*.11);
     });
   });
 }
 function shanks(count,sites,L,w,t,d,pitch,gap,lanes=1,c='silicon'){
   const W=(count-1)*gap+w;
   box('base',c,0,L*.5,0,W+w*1.35,w*1.7,t*1.2,w*.16);
   seq(count,(j,u)=>{
     const X=u*gap;
     box('shank',c,X,0,0,w,L,t,Math.min(.45*w,L*.02));
     seq(lanes,(_,v)=>box('routes','copper',X+v*w/lanes,.02*L,t*.52,w*.055,L*.94,.04*t));
     seq(sites,i=>rod('contacts','gold',X+(i%lanes-(lanes-1)/2)*w/lanes,-L/2+w*.6+Math.floor(i/lanes)*pitch,t*.6,d,t*.2,d,20));
   });
 }
 function strands(count,L,w,d,edge,columns=1,perWire=1){
   seq(columns,(_,a)=>{
     const X=a*edge*1.15;
     box('base','amber',X,L*.44,0,edge*.53,L*.12,w*1.55,w);
     seq(count,(i,u)=>{
       const x=X+edge*u/count,y=-L*(.45-.12*Math.pow(u/count*2,2)),j=w*sin(3*i);
       line('fibers',n===204?'gel':n===207?'blue':'amber',w/2,[[X+(x-X)*.46,.43*L,0],[X+(x-X)*.51,.2*L,j],[x,.02*L,j*2],[x,y,0]]);
       seq(perWire,l=>{
         if(n===92)box('contacts','metal',x,y,w*.28,d,d,w*.65);
         else rod('contacts',n===207?'black':'gold',x,y+l*d*1.6,w*.28,d,w*.65);
       });
     });
   });
 }
 function bundle(count,p,d,L,diameter){
   const pts=[],a=Math.ceil(Math.sqrt(count));
   for(let y=-a;y<=a;y++)for(let x=-a;x<=a;x++)pts.push([x+.5*(y%2),y*.8660254]);
   pts.sort(([x,y],[u,v])=>x*x+y*y-u*u-v*v);
   rod('base','silicon',0,0,-diameter*.043,diameter,diameter*.086);
   rod('base','metal',0,0,-diameter*.096,diameter*.91,diameter*.025);
   for(const [x,y] of pts.slice(0,count)){
     rod('fibers',n===109?'glass':'copper',x*p,y*p,L*.47,d,L*.94,d,12);
     rod('contacts','gold',x*p,y*p,L*.97,d,L*.06,d,12);
   }
 }
 function lead(N,D,H,P,seg=false){
   const L=(N-1)*P+H;
   rod('shaft','blue',0,0,0,D*.98,n===235?L:L+H);
   seq(N,(i,u)=>{
     const segments=seg&&i>0&&i<N-1?3:1;
     seq(segments,j=>ring('contacts','platinum',0,0,u*P,D*.48,D*.02,H,tau*j/segments,segments===1?tau:tau/3-.13));
   });
 }
 function cuff(D,L,rows,cols,angle=tau/cols,padWidth=.75){
   const r=D/2;
   ring('cuff','gel',0,0,0,r,D*.084,L,.34,tau-.68);
   seq(rows,(i,v)=>seq(cols,(j,u)=>{
     const a=Math.PI+u*angle;
     ring('contacts','gold',0,0,v*.78*L/rows,r*.968,r*.032,L*.53/rows,a-angle*padWidth/2,angle*padWidth);
     rod('routes','copper',r*1.045*cos(a),r*1.045*sin(a),0,D*.014,L*.91);
   }));
 }
 function packageBody(w,h,t,ports=2){
   box('case','metal',0,-h*.075,0,w,h*.85,t,w*.29);
   box('case','oxide',0,-h*.075,0,w,h*.85,t*.055,w*.29);
   box('header','glass',0,h*.365,0,w*.7,h*.27,t*.88,w*.1);
   seq(ports,(i,u)=>{const x=w*.48*u/ports;
     rod('ports','platinum',x,h*.398,0,t*.28,h*.20).rotateX(Math.PI/2);
     rod('ports','black',x,h*.491,0,t*.16,h*.018).rotateX(Math.PI/2);
   });
 }
 function die(x,y,z,w,h,t){
   box('chip','silicon',x,y,z,w,h,t,w*.035);
   seq(7,(_,u)=>seq(2,(_,v)=>box('bonds','gold',x+u*w*.129,y+h*v*.9,z+t*.51,w*.07,h*.072,t*.07)));
 }
 function coil(x,y,z,d,thick){
   seq(7,(i)=>ring('coil','copper',x,y,z,d*(.29+i*.03),d*.024,thick));
 }
 function graft(length,clusters,axonCount){
   const d=length*(n===218 ? .096 : n===217 ? .135 : n===215 ? .255 : .19);
   rod('matrix','glass',0,0,0,d,length);
   seq(axonCount,(i)=>{
     const a=tau*i/axonCount,r=d*(.11+.21*sin(i*39)**2),x=r*cos(a),y=r*sin(a);
     line('axons','axon',d*.012,[[x,y,-.44*length],[x*.7,y*.8,-.22*length],[x*.8+.03*d,y*.8,0],[x*.68,y*.62,.26*length],[x,y,.44*length]]);
     seq(clusters,j=>ball('cells','tissue',x,y,(j-.5)*.87*length+d*.09*sin(i),d*(.14+.065*cos(i))));
   });
 }
 function lattice(size,p,r,web=false){
   seq(size,(_,u)=>seq(size,(_,v)=>{
     const x=p*u,y=p*v;
     if(web){rod('islands','amber',x,y,0,1.45,.06);ball('contacts','gold',x,y,.03,.9,.9,.38)}
     for(const [a,b] of [[1,0],[0,1]]){
       if((a?u:v)===(size-1)/2)continue;
       const path=Array.from({length:11},(_,i)=>[x+p*(i*a/10+.13*b*sin(i*tau/10)),y+p*(i*b/10+.13*a*sin(i*tau/10)),0]);
       line('lattice',web?'blue':'amber',r,path,20);
     }
   }));
 }
 function stent(r,L,rows){
   seq(rows,(_,j)=>{
     const points=Array.from({length:25},(_,i)=>[r*cos(tau*i/24),r*sin(tau*i/24),(j+.33*(i%2?1:-1))*L/rows]);
     line('stent','metal',r*.038,points,120);
     if(j<(rows-1)/2)seq(4,(i)=>rod('stent','metal',r*cos(i*tau/4),r*sin(i*tau/4),(j+.5)*L/rows,.065*r,L/rows));
   });
 }
 switch(n){
   // Cortical recording, depth probes and energy conversion
   case 222: array(32,16,1,.52);break;
   case 223: array(5,8,.8,.31,{base:'glass',pad:'platinum'});break;
   case 224:
     rod('base','glass',0,0,-.14,2.5,.28);
     seq(4,(i,x)=>seq(4,(j,y)=>{
       const h=1+(i*3+j)/12,X=x*.38,Y=y*.38;
       rod('bonds','gold',X,Y,0,.17,.085);
       rod('fibers','black',X,Y,(h-.12)/2,.04,h-.12);
       rod('contacts','oxide',X,Y,h-.06,.04,.12,.009);
     }));break;
   case 225:lattice(8,3,.116,true);break;
   case 226:
     box('shank','silicon',0,0,0,.48,5.75,.2,.2);
     seq(2,(i,y)=>seq(12,(j,u)=>{
       const x=u*.032;
       box(i?'reference':'sensor','gold',x,5*y,.102,.015,.045,.004);
       box('routes','metal',x,5*y+(j%2?1:-1)*.022,.101,.034,.005,.002);
     }));
     seq(2,(_,x)=>box('routes','copper',x*.426,0,.101,.018,5.52,.002));break;
   case 227:
     rod('shaft','metal',0,0,0,.33,4.1,.046);
     rod('ends','gold',0,0,-2.15,.37,.20,.33);
     rod('ends','gold',0,0,2.15,.046,.2,.004);break;
   case 228:
     box('film','glass',0,0,-.06,12,24,.12,.8);
     seq(5,(i,v)=>{
       const x=(i%2?1:-1)*2.25;
       rod('contacts','platinum',x,4*v,.02,.95,.04);
       line('routes','gold',.066,[[x,4*v,0],[v*.41,4*v+.55,0],[v*.41,11.8,0]],28);
     });break;
   case 229:
     array(2,16,.6,.202,{t:.025,tail:false});
     seq(16,(_,y)=>box('led','light',0,y*.6,.054,.18,.18,.095,.02));break;
   case 230: packageBody(48,47.2,7.6);break;
   case 231:
     shanks(1,32,10,.17,.01,.015,.194,0,1,'amber');
     box('coating','gel',0,0,0,.21,10,.05,.084);
     rod('reference','metal',0,-4.95,.006,Math.sqrt(.02/Math.PI),.002);break;
   case 232:
     ball('gel','gel',0,0,0,2.45,1.67,1.2);
     seq(16,(i,u)=>line('matrix','blue',.016,Array.from({length:9},(_,j)=>[.81*cos(j*1.6+i*.51),u*.065,.28*sin(i+j*.94)])));
     break;
   case 233:
     box('film','glass',0,0,-.074,5.2,5.2,.108,.56);
     seq(4,(_,u)=>seq(4,(i,v)=>{
       const x=1.2*u,y=1.2*v;
       line('routes','metal',.03,[[x,y,-.016],[x+.21+i*.12,y+.19,-.016],[x+.21+i*.12,2.59,-.016]]);
       rod('pads','metal',x,y,-.01,.3,.02);
       rod('contacts','gold',x,y,.006,.233,.012);
     }));break;
   case 234:
     box('coating','glass',0,0,0,.18,.92,.12,.014);
     box('optical','light',0,0,0,.06,.92,.04);
     box('output','blue',0,-.46,0,.06,.001,.04);break;
   case 235: lead(15,.8,1,1.52);break;
   case 236:
     ring('lumen','glass',0,0,0,.65,.6,10);
     spiral('film','amber',.105,1.26,8,3);
     spiral('routes','gold',.031,1.348,8,3);
     seq(2,(_,v)=>ring('contacts','platinum',0,0,v*1.02+3.89,1.25,.052,.72,-2.14,1.14));break;
   case 237:
     seq(2,(_,v)=>{
       const x=v*2;
       box('shank','amber',x,0,0,.45,5,.1,.16);
       box('fluid','light',x-.16,0,.07,.03,4.96,.03);
       box('led','blue',x+.036,-2.3,.075,.27,.22,.05);
       box('routes','gold',x+.036,.1,.061,.051,4.41,.018);
       rod('reservoir','glass',x,2,.4,1.56,.72);
       ring('valve','blue',x,2,.72,.25,.13,.13);
     });break;
   case 238:
     spiral('film','amber',.205,1,7.3,4);
     seq(3,(_,u)=>spiral('routes','gold',.026,1.177,7.3,4,u*.11));
     seq(6,i=>{
       const a=tau*i/3;
       ball('contacts','oxide',1.18*cos(a),1.18*sin(a),7.3*(i/12-.5),.34);
     });break;
   case 239:{
     rod('film','glass',0,0,-.1,20,.2);
     // Small patch at the pitch of the dense variant. Do not infer the bank wiring.
     const edge=.75/Math.sqrt(3);
     seq(15,(i,v)=>seq(15,(j,u)=>{
       if(u*u+v*v>52)return;
       const x=(u+.5*(i%2))*.75,y=v*.75*Math.sqrt(3)/2;
       rod('contacts','blue',x,y,.003,.04,.006);
       box('routes','gold',x+.19,y,.002,.38,.014,.004);
       seq(3,(l)=>{
         const a=l*tau/6;
         box('lattice','oxide',x+.375*cos(a),y+.375*sin(a),.003,.02,edge,.006).rotateZ(a);
       });
     }));break;
   }
   case 240:
     box('frame','glass',0,0,0,5,5.7,1.9,.64);
     box('piezo','ceramic',0,.68,.29,3.66,3.42,.82,.22);
     box('matching','blue',0,.68,.78,3.66,3.42,.16,.21);
     die(0,-1.78,.3,2,.8,.47);break;
   case 241:
     ring('lumen','glass',0,0,0,.76,.27,4.2);
     rod('actuator','blue',0,0,-1.16,1.5,1.83);
     rod('piston','metal',0,0,0,1.45,.47);
     rod('shank','gold',0,0,2.14,.16,4.28,.043);
     seq(2,(_,v)=>box('piezo','ceramic',0,v*2.14,-1,1.11,.23,1.78,.058));break;
   case 242:
     stent(1.8,8,6);
     box('piezo','ceramic',0,-1.83,.13,1.84,.24,3,.12);
     ring('contacts','gold',0,0,-2.47,1.84,.08,.55,-2.4,1.7);break;
   case 243:
     box('film','amber',0,0,0,4,6,.16,.41);
     seq(3,(j,v)=>{
       rod(['working','reference','counter'][j],['black','metal','gold'][j],v*1.21,-1.93,.102,.91,.062);
       box('routes','copper',v*1.21,.6,.09,.094,4.25,.02);
     });die(0,1.52,.27,3.1,1.89,.38);break;
   case 244: strands(18,7,.043,.067,3.54,2);break;
   case 245: lead(4,1.32,1.51,2.12,true);break;
   case 246: lead(3,1.10,10,30);break;
   case 247:
     lead(4,1,1.02,2.27);
     seq(4,(_,u)=>seq(8,(i)=>{
       const a=tau*i/8;
       ball('micro','gold',.488*cos(a),.488*sin(a),u*2.27-.76,.117);
     }));break;
   case 248:
     line('shaft','blue',.29,[[-6,2,0],[-6,-1,0],[-4,-3,0],[0,-3,0],[4,-3,0],[6,-1,0],[6,2,0]]);
     seq(2,(_,u)=>seq(2,(_,v)=>rod('contacts','platinum',u*12,v*2.67,0,.6,1.3).rotateX(Math.PI/2)));break;
   case 249:
     seq(8,(j,v)=>{
       const a=v*.36;
       box('film','gel',0,3*sin(a),3*(1-cos(a)),5.7,1.1,.12,.12).rotateX(a);
       seq(5,(_,u)=>rod('contacts','gold',u,2.935*sin(a),3-2.935*cos(a),.47,.07).rotateX(a));
     });break;
   case 250:
     packageBody(38,44,9);
     seq(2,(_,u)=>line('extensions','blue',.82,[[u*9.1,22,0],[u*14,29,0],[u*42,26,0],[u*52,7,0],[u*49,-7,0]]));break;
   // Peripheral nerve and spinal systems
   case 251:
     box('frame','glass',0,0,0,3,10,5,.35);
     box('clamp','oxide',0,4.15,0,2.65,1.37,4.44);
     box('beam','metal',0,0,0,2.44,8.35,.24);
     box('piezo','ceramic',0,.37,.31,2.27,6.3,.38);
     box('magnet','blue',0,-3.52,.82,2.42,1.79,1.4,.23);break;
   case 252:
     // Flat development shows the full pad lengths without a guessed cuff diameter.
     box('cuff','glass',0,0,-.066,9.75,10,.132,.49);
     seq(2,(_,u)=>{
       box('bands','platinum',0,u*8.6,.03,9.18,.5,.06);
       seq(14,(_,v)=>box('contacts','gold',v*.65,u*3.74,.03,.35,3,.06,.043));
     });break;
   case 253: cuff(3,5.6,4,8,5.47/8);break;
   case 254:
     rod('case','gel',0,0,0,1.22,9);
     rod('receiver','oxide',0,0,0,.87,7.9);
     seq(2,i=>spiral(i?'second':'first',i?'gold':'platinum',.061,.639,8,5,i*Math.PI));break;
   case 255:
     ring('stent','glass',0,0,0,1.8,.007,6.24);
     seq(2,(_,v)=>ring('bands','gold',0,0,3.7*v,1.807,.018,1.5));
     seq(3,(i)=>ring('piezo','ceramic',0,0,(i-1)*.42,1.71,.09,1.06,i*tau/3,.69));
     die(0,-1.78,0,1,.39,1.57);break;
   case 256:
     ring('matrix','glass',0,0,0,1.5,.35,8);
     seq(8,(_,v)=>ring('frame','ceramic',0,0,v*1,1.51,.26,.22));
     seq(5,(i)=>spiral('fibers','metal',.068,1.77,8,2,i*tau/5));break;
   case 257:
     coil(0,0,0,12,1.22);
     ring('frame','glass',0,0,0,2.37,4,2);
     seq(2,(_,u)=>{
       line('arms','blue',.92,[[u*10,0,0],[u*15,0,2],[u*16,2,7],[u*19,4,8]]);
       box('paddles','white',u*19,4,8,5.56,9.2,1.1,2);
       seq(2,(_,v)=>rod('contacts','metal',u*19,4+v*4.1,8.65,2.95,.22));
     });break;
   case 258:
     cuff(.8,1.1,2,3,1.48,.63);
     flex(0,.41,.52,1.32,.064,4);break;
   case 259:
     box('film','amber',0,0,0,1,20,.1,.05);
     seq(2,(_,v)=>{
       box('pickups','metal',0,v*19,.061,.9,.9,.022);
       box('contacts','platinum',0,v*1.4,.061,.6,.6,.022);
       box('routes','gold',v*.8,0,.056,.057,18.97,.012);
     });break;
   case 260: cuff(3,3.84,1,6,50*tau/360);break;
   case 261:
     box('film','gel',0,1.9,0,4,1.7,.15,.32);
     box('film','gel',0,-.88,0,1.27,3.74,.15,.29);
     seq(2,(_,v)=>{
       rod('contacts','metal',v*.63,-2.35,.077,.2,.004);
       box('terminal','gold',v*1.92,1.91,.078,.96,.84,.006,.06);
       line('routes','gold',.024,[[v*.63,-2.35,.06],[v*.63,.98,.06],[v*1.92,1.91,.06]]);
     });break;
   case 262:
     array(8,8,1,.55,{omit:4,base:'glass'});
     die(0,5.87,.16,2.79,1.21,.28);break;
   case 263:
     seq(5,(_,v)=>seq(6,(i,u)=>{
       const x=u+.5*(v%2),y=v*.93;
       ring('matrix','gel',x,y,0,.36,.19,1.25);
       seq(3,j=>rod('piezo','amber',x+.4*cos(tau*j/3),y+.4*sin(tau*j/3),.67,.063,.43,.012).rotateY(u*.19));
     }));break;
   case 265:
     seq(7,(i,v)=>seq(2,(_,u)=>{
       const h=5-.2*i;
       rod('fibers','blue',v*6,u*3,(h-.5)/2,.058,h-.5);
       rod('contacts','gold',v*6,u*3,h-.25,.05,.5);
       line('extensions','copper',.029,[[v*6,u*3,0],[v*6,u*6,-.54],[v*5.91,u*10,-.8]]);
     }));break;
   case 266:
     box('film','gel',0,0,0,10,2.6,.21,.62);
     box('coating','glass',0,0,-.24,10,2.6,.26,.62);
     seq(6,(_,u)=>{
       rod('contacts','oxide',1.49*u,-.41,.143,.86,.087);
       line('routes','metal',.085,[[1.49*u,-.41,.096],[1.45*u,.27,.1],[1.25*u,.89,.11],[1.17*u,1.3,.1]]);
     });break;
   // Visual and auditory interfaces
   case 267:
     box('optical','blue',0,0,-.153,3,3,.006);
     box('base','silicon',0,0,-.09,3,3,.12);
     seq(6,(_,u)=>seq(6,(_,v)=>{
       box('pixels','oxide',u*.5,v*.5,-.015,.46,.46,.03);
       rod('contacts','platinum',u*.5,v*.5,.03,.02,.06);
     }));break;
   case 268:
     box('gel','gel',0,0,0,6,4,.52,1.15);
     seq(16,(i)=>{
       const x=(i%4-1.5)*1.26, y=(Math.floor(i/4)-1.5)*.88;
       line('algae','green',.039,Array.from({length:49},(_,j)=>[x+.9*(j/48-.5),y+.113*cos(tau*j/12)+.14*sin(i*j/24),.13+.11*sin(tau*j/12)]),72);
     });break;
   case 269:
     box('base','glass',0,0,0,3.6,2.6,.28,.25);
     box('counter','oxide',0,0,-.161,3.27,2.26,.042);
     seq(14,(_,u)=>seq(10,(_,v)=>{
       rod('fibers','blue',u*.23,v*.23,.385,.15,.49,.112);
       ball('absorber','gold',u*.23,v*.23,.63,.142);
     }));break;
   case 270:
     rod('field','glass',0,0,0,6,.14);
     box('external','silicon',0,0,2.37,2,1.6,.73,.29);
     rod('optical','blue',0,0,2.84,1.17,.27);
     ring('optical','metal',0,0,2.9,.48,.13,.195);
     seq(3,(i)=>ring('signal','blue',0,0,.1+i*.44,2.4-.74*i,.084,.038));
     break;
   case 272:
     rod('base','ceramic',0,0,0,5,.34);
     coil(0,0,-.37,4.86,.23);
     die(0,0,-.42,1.69,1.47,.46);
     seq(3,(j,v)=>seq(6,(i,u)=>{
       const x=.62*u,y=.91*v,h=1.32+.18*(i%3);
       rod('shank','oxide',x,y,h/2+.17,.138,h,.085);
       rod((i===0&&j===0)||(i===5&&j===2)?'aux':'contacts','metal',x,y,h+.25,.085,.16,.017);
     }));break;
   case 273:
     box('base','silicon',0,0,-.037,2.56,2.16,.074,.28);
     // A close-packed arrangement for the large pixel version. Each return
     // surrounds its own pillar. Do not combine the 40 µm control dimensions.
     [5,6,7,10,9,10,7,6,5].forEach((count,row)=>seq(count,(_,u)=>{
       const x=u*.25,y=(row-4)*.25*Math.sqrt(3)/2;
       rod('pixels','blue',x,y,.001,.2,.002);
       ring('returns','oxide',x,y,.003,.085,.015,.002);
       rod('contacts','black',x,y,.015,.05,.026,.04);
     }));break;
   case 274:
     array(6,5,1,.46,{base:'gel'});
     box('case','metal',0,6,0,5,2.68,.9,.66);
     coil(0,6,.53,2.28,.081);break;
   case 275:case 278:{
     const N=n===275?16:0;
     const curve=f=>[3*cos(f*7.58)*(1-f*.72),3*sin(f*7.58)*(1-f*.72),.74*f];
     line('shaft','gel',.224,Array.from({length:48},(_,i)=>curve(i/47)),100);
     seq(N,(i)=>ball('contacts','platinum',...curve((i+1)/16),.468));
     line('extensions','blue',.142,[[3,0,0],[3.73,-2,0],[6,-2.4,0],[7,-.39,0]]);
     box('case','metal',7,1,0,3.26,3.5,.89,1.3);
     if(N){
       line('sensor','gold',.115,[[6.4,2.3,0],[5.5,3,0],[4.47,2.81,0]]);
       ball('sensor','oxide',4.41,2.81,0,.6);
       box('battery','oxide',11,0,0,2.1,4,.85,.76);
       line('extensions','blue',.12,[[8,1,0],[9,2,0],[10.6,1.61,0]]);
     }else{
       rod('mic','oxide',8.73,2,.19,2.15,.81);
       ring('mic','metal',8.73,2,.61,.63,.22,.07);
       coil(7,1,-.59,4.82,.15);
     }break;
   }
   case 277:
     box('film','amber',0,0,0,.37,3.21,.08,.17);
     seq(2,(_,v)=>box('routes','copper',v*.21,0,.044,.04,2.98,.008));
     seq(10,(_,v)=>{
       box('led','oxide',0,v*.3,.088,.22,.27,.082,.012);
       box('output','green',0,v*.3,.14,.13,.116,.027);
     });break;
   case 279:
     box('case','metal',0,0,0,27.5,32.2,6.7,9);
     rod('mic','metal',-27,0,0,19.6,5.5).scale.y=26.1/19.6;
     ring('mic','oxide',-27,0,2.76,6,1,.04);
     ring('coil','gel',31,0,0,7.6,6.9,3.3);
     coil(31,0,0,29,1.72);break;
   // Earlier research arrays
   case 21:
     lattice(6,1,.061);
     seq(9,(i)=>{
       const x=i%3*2-2,y=Math.floor(i/3)*2-2;
       ball('cells','tissue',x,y,.22,.41);
       seq(5,(j)=>line('axons','axon',.023,[[x,y,.21],[x+.29*cos(j),y+.31*sin(j),.39],[x+.7*cos(1.25*j),y+.7*sin(1.25*j),.58+.18*cos(i)]]));
     });break;
   case 23:
     seq(9,(_,u)=>box('lattice','amber',u*.25,0,0,.02,3,.009));
     seq(9,(_,v)=>box('lattice','amber',0,v*.333,0,2,.02,.009));
     seq(4,(_,v)=>seq(4,(_,u)=>rod('contacts','gold',u*.5,v*.666,.008,.066,.008)));break;
   case 30:
     box('film','film',0,0,0,.152,.69,.014,.029);
     seq(4,(_,u)=>{box('led','light',0,u*.104,.010225,.05,.05,.00645);box('routes','gold',u*.04,.01,.0074,.006,.61,.0008)});
     box('contacts','platinum',0,-.302,.01,.02,.02,.006);break;
   case 34: array(4,3,3,1,{base:'glass',tail:false});break;
   case 35:
     box('shank','silicon',0,.05,0,.042,.10,.012,.008);
     box('routes','gold',0,.01,.007,.003,.12,.002);
     rod('contacts','gold',0,-.05,.008,.003,.002);break;
   case 42: array(32,32,.4,.05,{base:'amber',tail:false});break;
   case 45: array(12,6,1,.47,{base:'blue',pad:'platinum'});break;
   case 64: strands(32,.88,.007,.01,.54);break;
   case 66: strands(64,1.72,.016,.021,1.8);break;
   case 67: shanks(4,16,1.62,.08,.014,.02,.04,.33,2,'amber');break;
   case 76: array(32,32,1,.62,{led:'light',base:'blue',tail:false});break;
   case 77:
     box('shank','silicon',0,0,0,.35,10,.02,.12);
     seq(16,(_,u)=>box('contacts','gold',0,u*.05-4.34,.013,.033,.033,.006));
     seq(2,(_,u)=>box('fluid','light',u*.236,-4.35,.013,.04,.4,.006));
     seq(16,(_,v)=>box('routes','metal',v*.008,.5,.0105,.004,8.86,.001));break;
   case 81:
     seq(3,(i,v)=>{
       const pts=Array.from({length:16},(_,j)=>[v*.52+.136*sin(j*1.22+i),j*.24,.26*cos(j*1.11)]);
       line('fibers','oxide',.102,pts);ball('sensor','blue',...pts[0],.31);
     });break;
   case 90: array(28,18,.072,.02,{base:'glass'});die(0,1.41,.1,.97,.39,.19);break;
   case 92: strands(64,3,.007,.013,1.13,4);break;
   case 94: bundle(1300,.2,.018,1,10);break;
   case 96: bundle(251,.1,.015,1.38,2.1);break;
   case 98:{
     const shape=new T.Shape([[-.018,-.99],[.018,-.99],[.05,.99],[-.05,.99]].map(p=>new T.Vector2(...p)));
     put('shank','amber',0,0,0,null,()=>new T.ExtrudeGeometry(shape,{depth:.001,bevelEnabled:false}));
     seq(32,(_,v)=>rod('contacts','metal',0,v*.06,.0011,.024,.0002));
     break;
   }
   case 100: shanks(1,64,4.12,.294,.015,.02,.06,0,1,'amber');break;
   case 102: strands(16,.91,.009,.01,.31);break;
   case 109: bundle(91,.1,.048,1.31,1.18);break;
   case 120:
     ring('lumen','glass',0,0,0,.131,.169,4.8);
     seq(2,(_,u)=>line('routes','gold',.046,[[u*.4,0,-2.26],[u*.4,0,2.26]]));
     break;
   case 124:case 126:{
     const a=n===124,w=2,h=a?3:4,t=a ? .2 : .12;
     box('laminate','blue',0,0,0,w,h,t);
     seq(2,(_,v)=>box('frame','metal',0,0,v*t*.82,w*.98,h*.98,t*.18));
     die(0,.06,.31,a?1:1.5,a ? .8:1,.29);
     if(!a)seq(2,(_,v)=>box('contacts','gold',0,v*2.87,.187,1,1,.21));
     break;
   }
   case 137:
     box('chip','silicon',0,0,0,6.4,7.8,.15,.13);
     box('sensor','oxide',0,0,.081,4.8,6.4,.012);
     seq(4,(_,x)=>seq(6,(_,y)=>seq(2,(i,u)=>box('led',i?'red':'light',x*1.18+u*.284,y*1.07,.14,.228,.228,.098,.032))));
     break;
   case 143:case 144:case 146:{
     const d=n===144 ? .085:.2,count=n===143?2:n===144?7:6;
     rod('shaft','glass',0,0,0,d,d*2.5);
     if(n!==144)rod('optical','light',0,0,0,d*.36,d*2.5);
     seq(count,(i)=>{
       const a=tau*i/count;
       rod('contacts',n===144?'metal':'oxide',d*.336*cos(a),d*.336*sin(a),0,n===144 ? .005:d*.16,d*2.52);
     });break;
   }
   case 159:
     cuff(3,5.9,1,2,1.56);
     box('case','metal',-2.17,0,0,2.4,3.71,5.61,1.05);break;
   case 160:lead(4,1.3,3,6);break;
   case 164:
     spiral('fibers','metal',.042,.28,4,18);
     rod('contacts','gold',.28,0,2.38,.103,.76,.046);break;
   case 172:lead(8,1.30,3,7);break;
   case 173:
     lead(3,1.16,1,2);
     rod('shaft','blue',0,0,-5.48,1.12,5.1);
     rod('receiver','metal',0,0,-14,1.16,12);break;
   case 174:array(6,9,.04,.032,{square:true,tail:false,pad:'black',base:'gel'});break;
   case 175:
     box('case','glass',0,0,0,9,9,11,1.56);
     seq(2,(_,u)=>{
       box('laminate','blue',u*1.4,0,0,.28,3,7.5);
       rod('contacts','gold',0,0,u*11,1.5,.06);
     });box('magnet','oxide',0,0,0,1,2,3.5);break;
   case 178:shanks(3,64,4.8,.17,.014,.05,.065,1,1,'amber');break;
   case 179:array(16,16,3,1.3,{base:'glass',pad:'metal'});break;
   case 180:
     array(6,4,1,.62,{base:'gel'});
     rod('case','metal',0,6,0,4.3,.96);
     coil(0,6,.55,3.78,.12);break;
   case 181:
     strands(8,5,.067,.13,1.63,2,4);
     rod('case','metal',0,3.75,0,3.35,.49);break;
   case 182:
     array(4,6,1,.62,{base:'glass',tail:false});
     seq(2,(_,u)=>{rod('shank','blue',u*3.4,6.65,0,.38,5).rotateX(Math.PI/2);
       line('extensions','copper',.084,[[u*3.4,4.16,0],[u*3,3.85,0],[u*2.6,3,0]])});break;
   case 183:array(8,8,1,.4,{pad:'metal',base:'blue'});break;
   case 184:shanks(4,12,5,.24,.034,.091,.26,1.1,1,'amber');break;
   case 186:shanks(4,32,5,.105,.0025,.042,.13,.82,1,'amber');break;
   case 187:array(4,4,.288,.098,{t:.014,base:'amber'});
     box('matrix','glass',0,0,-.1,1.7,1.48,.17,.53);break;
   case 189:
     stent(1.44,7,5);
     seq(5,(i,u)=>ball('contacts','gold',1.41*cos(i*2.4),1.41*sin(i*2.4),u*1.4,.45));
     break;
   case 191:
     rod('shaft','gel',0,0,0,.196,4.35);
     seq(60,(i,u)=>ring('contacts','gold',0,0,u*.07,.098,.002,.044,i*.68,1.21));break;
   case 193:array(16,8,.342,.143,{t:.009,base:'gel',pad:'oxide'});break;
   case 194:
     rod('fibers','oxide',0,0,0,.03,.22);
     seq(9,i=>spiral('texture','blue',.00073,.0148,.22,.31,i*tau/9));break;
   case 195:
     rod('base','film',0,0,0,.98,.05);
     seq(8,(i)=>{
       const a=tau*i/8;
       line('lattice','amber',.035,Array.from({length:40},(_,j)=>{
         const x=j/39*2.25+.35,y=j<19 ? .088*sin(j*1.65):0;
         return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),j*.019];
       }),100);
       seq(30,j=>rod('contacts','gold',(1.68+j*.03)*cos(a),(1.68+j*.03)*sin(a),.47+j*.0099,.026,.027));
     });break;
   case 196:
     seq(2,(i,v)=>{
       const x=v*1.65;
       box('shank','silicon',x,0,0,i ? .2:.35,5.7,.052,.125);
       if(i)seq(12,j=>rod('contacts','gold',x,-2.52+j*.09,.032,.02,.012));
       else {
         rod('working','blue',x,-2.47,.03,.18,.008);
         ring('reference','metal',x,-2.47,.03,.099,.018,.008);
         box('counter','platinum',x,-2.02,.031,.18,.23,.01);
         seq(10,j=>rod('contacts','gold',x+.146*cos(j*tau/10),-2.47+.146*sin(j*tau/10),.031,.02,.01));
       }
     });box('base','silicon',0,3,0,2.36,.48,.061,.14);break;
   case 199:
     seq(16,(j,v)=>{
       const x=v*.4;
       box('film','amber',x,0,0,.31,6.9,.051,.13);
       seq(16,(_,u)=>rod('contacts','metal',x,u*.4,.042,.16,.035));
     });box('base','amber',0,3.41,0,6.53,.44,.064,.12);break;
   case 200:
     box('film','amber',0,0,0,2,6,.1,.26);
     seq(4,(i,v)=>{
       box('routes','oxide',v*.36,.12,.06,.11,5.55,.015);
       rod('contacts','black',v*.36,-2.64,.071,.31,.042);
     });break;
   case 201:
     box('base','silicon',0,0,0,1.84,1.84,.17,.08);
     seq(4,(_,u)=>seq(4,(_,v)=>{
       rod('shank','oxide',u*.45,v*.45,.59,.16,1.01,.035);
       rod('contacts','gold',u*.45,v*.45,1.12,.035,.05,.004);
     }));break;
   case 202:
     box('film','glass',0,0,0,4.44,4,.16,.12);
     seq(4,(_,v)=>box('stripes','blue',v,0,.092,.5,3.7,.026));break;
   case 204:strands(16,.68,.015,.016,.52);break;
   case 205:case 206:
     rod('shaft','glass',0,0,0,n===206 ? .00048:.0003,.00075,.0001);
     rod(n===206?'optical':'sensor',n===206?'light':'blue',0,0,.00002,.000084,.00079);
     ring('contacts',n===206?'oxide':'gold',0,0,.000395,.000042,.000008,.00004);break;
   case 207:strands(4,.46,.015,.018,.157);break;
   case 209:array(8,8,.1,.01,{omit:4,base:'glass',tail:false});break;
   case 210:
     array(8,4,1,.58,{base:'glass'});
     box('case','metal',0,7,0,6.6,4.38,1.1,1.8);break;
   case 211:
     seq(2,(_,u)=>seq(2,(_,v)=>array(4,3,1,.59,{x:u*5.08,y:v*4.87,tail:false,base:'gel'})));break;
   case 212:
     // Cross-section through the acoustic path. No implanted element.
     box('scalp','tissue',0,0,-1.63,7,4,.45,.68);
     box('bone','ceramic',0,0,-2.31,7,4,.91,.68);
     box('external','blue',0,0,0,5.51,2,2.1,.74);
     seq(6,(_,u)=>box('acoustic','metal',u*.74,0,-1.15,.59,1.42,.21,.07));break;
   case 215:graft(3,1,29);break;
   case 216:graft(4,2,22);break;
   case 217:graft(6,1,39);break;
   case 218:graft(50,2,55);break;
   case 219:
     seq(2,(_,u)=>{
       box('external','white',u*4.12,0,0,3.73,5,.26,.76);
       box('skinPads','oxide',u*4.12,0,.149,3.29,4.61,.072,.59);
       line('extensions','blue',.117,[[u*4.12,0,-.22],[u*5,1,-.38],[u*3,3,-.31],[u*1,6,0]]);
     });break;
   default:throw new Error('Missing plate study '+n);
 }
 return root;
}
