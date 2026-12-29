import {P,seq,mesh,measure,solidPart,um,section} from './ci1032-geometry.mjs';
const {PI,sin,cos,min,max,hypot,sqrt}=Math;
const tau=2*PI;
export const exit=[-2*P.leadRadius,2*P.drop+PI*P.leadRadius-P.lead+P.tip,0];
export const housing=[exit[0]+P.exitPitch/2,exit[1]];
export const coil=[housing[0],exit[1]+P.overall-P.coil[0]/2];
const [x0,y0]=housing;
function route(d,ret){
 const r=ret?P.returnRadius:P.leadRadius,x=exit[0]+(ret?P.exitPitch:0);
 if(d<=P.drop)return [x,y0-d,0];
 let a=min(PI,(d-P.drop)/r);
 return [x+r*(1-cos(a)),y0-P.drop-r*sin(a)+max(0,d-P.drop-r*PI),a];
}
// Sweep a normal section with no accumulated twist. Start/end disks excluded
// from the MP1 current mask. Only its cylindrical wall and hemisphere are wet.
function hose(rows,ret,angles){
 const g=mesh();let prev,start,end,first;
 for(const [d,b,a=b] of rows){
   const [x,y,t]=route(d,ret);
   const row=angles.map(q=>g.pt([x-b*cos(t)*cos(q),y-b*sin(t)*cos(q),-a*sin(q)]));
   if(prev)g.bridge(prev,row);else {first=row;start=g.pt([x,y,0])}
   end=[x,y,0];prev=row;
 }
 const stop=g.indices.length;
 g.fan(first,start,true);if(new Set(prev).size>1)g.fan(prev,g.pt(end));
 return {g,stop,end};
}
function rounded(w,h,r,n=14){
 const out=[];
 for(let i=0;i<4;i++)for(let j=0;j<=n;j++){
   const q=(i+j/n)*PI/2,x=(i===0||i===3?1:-1)*(w/2-r),y=(i<2?1:-1)*(h/2-r);
   out.push([x+r*cos(q),y+r*sin(q)]);
 }
 return out;
}
function disk(r,n=144){return seq(n,i=>[r*cos(tau*i/n),r*sin(tau*i/n)])}
function stack(x,y,rows){
 const g=mesh();let prev;
 for(const [z,xy] of rows){
   const row=xy.map(([u,v])=>g.pt([u+x,v+y,z]));
   if(prev)g.bridge(prev,row);else g.fan(row,g.pt([x,y,z]),true);
   prev=row;
 }
 g.fan(prev,g.pt([x,y,rows.at(-1)[0]]));
 return g;
}
function annular(x,y,r,d,z,h,n=128){
 const g=mesh();let prev,first;
 for(let i=0;i<=16;i++){
   const a=tau*i/16;
   const row=disk(r+d*cos(a),n).map(([u,v])=>g.pt([x+u,y+v,z+h*max(-.92,sin(a))]));
   if(prev)g.bridge(prev,row);
   prev=row;
 }
 return g;
}
export function body(angles){
 const parts=[],returns=[];
 function add(id,label,mat,group,g,wet=null){
   const p=solidPart(id,label,mat,group,g,wet);parts.push(p);return p;
 }
 const regular=seq(48,i=>tau*i/48);
 for(const ret of [false,true]){
   const R=ret?P.returnRadius:P.leadRadius,b=ret?P.returnShaft:P.shaftRadius,top=ret?.89:1.04;
   const rows=[[0,top],[.35,top-.02],[1.1,b+.25],[2,b+.17],[4,b+.045],[6,b],[P.drop,b],
     ...seq(72,i=>[P.drop+(i+1)*PI*R/72,b])];
   if(ret){
     const d=P.mp1-P.rodLength,r=P.mp1Diameter/2;
     add('MP1-jacket','Return lead','sil','leads',hose([...rows,[d-1,b],[d-.22,.34],[d,r]],true,regular).g);
     const {g,stop,end}=hose([[d,r],[P.mp1-r,r],...seq(16,i=>[P.mp1-r+r*sin((i+1)*PI/32),r*cos((i+1)*PI/32)])],true,regular);
     const p=add('MP1','Rod return','pt','returns',g,[0,stop]);
     returns.push({id:'MP1',part:p.id,instance:p.instances[0].id,role:'return',channel:null,center:um(end),wetAreaUm2:measure(g,stop).area*1e6,wetIndices:[0,stop]});
   }else{
     const d=P.lead-P.tip,L=d-P.active/42;
     // Smooth lead reduction at the sheath reload land. Sheath omitted.
     rows.push([d-12,b],[d-10,.53],[d-9,.445],[d-8.35,.415],[d-7,.415],[d-6.5,.36],[d-5.5,.25,.2375]);
     let curr=rows,n=0;
     const jacket=()=>add('jacket-'+(++n),'Array lead '+n,'sil','leads',hose(curr,false,angles).g);
     for(const [i,m] of [...P.markers].reverse().entries()){
       let a=P.lead-m-.18,c=a+.36;
       curr.push([a,.25,.2375]);jacket();
       add('depth-'+(3-i),'Depth marker '+(3-i),'white','markers',hose([[a,.25,.2375],[a+.02,.261,.248],[a+.05,.264,.251],[c-.05,.264,.251],[c-.02,.261,.248],[c,.25,.2375]],false,angles).g);
       curr=[[c,.25,.2375]];
     }
     curr.push([L,.25,.2375]);jacket();
     const mark=mesh();
     const C=route(d-8,false),r=P.alignment/2;
     // White moulded collar with a true bore. Its inside wall seats on the lead.
     let prev;
     for(const [x,y] of [[.415,-.21],[r-.08,-.21],[r-.02,-.18],[r,-.13],[r,.13],[r-.02,.18],[r-.08,.21],[.415,.21],[.415,-.21]]){
       let row=angles.map(q=>mark.pt([C[0]+x*cos(q),C[1]+y,-x*sin(q)]));
       if(prev)mark.bridge(prev,row);prev=row;
     }
     add('alignment','Alignment collar','white','markers',mark);
   }
 }
 // Receiver transitions into the circular plate via a saddle matching its radius.
 // The local y dimensions refer to the case bounding rectangle.
 const R=P.coil[0]/2,Y=coil[1]-y0;
 function saddle(d){
   const h=23-2*d,w=24-2*d,outline=rounded(w,h,4.8-d,22),out=[];
   for(let i=0;i<outline.length;i++){
     let a=outline[i],b=outline[(i+1)%outline.length];
     for(let j=0;j<(i===22?80:1);j++){
       let x=a[0]+(b[0]-a[0])*j/80,y=a[1]+(b[1]-a[1])*j/80;
       if(y>6)y=min(11.5-d,11.67-d-(11.5-d-y)*.18);
       // Share the two centre facets of the 144-sided plate. Clear the
       // chordal error on the rest of the saddle (nominally silicone).
       const join=d===0&&Math.abs(x)<1.10 ? Y-R
         : Y-sqrt(max(0,(R+d)**2-x*x))-(Math.abs(x)>7?.032:.006);
       out.push([x,min(y,join-11.5)]);
     }
   }
   return out;
 }
 const layers=[[-1.92,1.2],[-1.90,.83],[-1.68,.39],[-1.38,.12],[-.95,0],[.95,0],[1.25,.12],[1.43,.42],[1.54,.83],[1.56,1.2]];
 add('case','Receiver encapsulation','sil','receiver',stack(x0,y0+11.5,layers.map(([z,d])=>[z,saddle(d)])));
 const yy=y0+9.76;
 const rect=(x,y,w,h,r,steps)=>stack(x,y,steps.map(([z,b])=>[z,rounded(w-2*b,h-2*b,r-b)]));
 add('bezel','Titanium case relief','ti','receiver',rect(x0,yy,20.95,16.8,3.15,[[1.56,0],[1.57,.035],[1.60,.2],[1.65,.38],[1.67,.51],[1.67,.63],[1.65,.71],[1.64,.82]]));
 add('return-bed','Plate seat','sil','receiver',rect(x0,yy,11.7,14.9,.68,[[1.64,0],[1.87,0],[1.92,.038],[1.947,.12]]));
 const plate=rect(x0,yy,11.7,14.9,.68,[[1.947,.12],[1.948,.12],[1.95,.124]]);
 // Plate underside and seated wall are insulated. Leave the upper bevel wet.
 const count=rounded(11.7,14.9,.68).length;
 const mask=[count*9,plate.indices.length];
 const mp=add('MP2','Plate return','pt','returns',plate,mask);
 returns.push({id:'MP2',part:'MP2',instance:mp.instances[0].id,role:'return',channel:null,center:um([x0,yy,1.95]),wetAreaUm2:measure(plate,mask[1],[0,0,1],mask[0]).area*1e6,wetIndices:mask});
 add('bone','Bone-side case panel','ti','receiver',rect(x0,yy,19.6,16.4,2.8,[[-1.95,.14],[-1.94,.055],[-1.92,0]]));
 function disc(id,title,m,x,y,steps,n=144){
   add(id,title,m,'coil',stack(x,y,steps.map(([z,r])=>[z,disk(r,n).map(([u,v])=>[u,r===R&&Math.abs(u)<.7&&v<0?-R:v])])));
 }
 const [cx,cy]=coil;
 disc('coil','Receiver coil plate','sil',cx,cy,[[-1.61,12.65],[-1.67,12.95],[-1.89,13.18],[-1.95,13.38],[-1.95,13.8],[-1.89,14.44],[-1.75,14.96],[-1.5,15.31],[-1.1,R], [.8,R],[1.1,15.37],[1.24,15.1],[1.27,14.8]]);
 // Separate visual ridges represent the winding under its translucent cover.
 // No winding terminal, wire gauge, turn count or electrical path is inferred.
 for(let j=0;j<3;j++)add('gold-'+(j+1),'Coil trace '+(j+1),'gold','coil',annular(cx,cy,13.29+.59*j,.192,1.385,.125));
 add('pocket-ring','Pocket bead','sil','coil',annular(cx,cy,11.34,.58,1.50,.25));
 disc('cassette','Cassette pocket','cover',cx,cy,[[1.27,10.65],[1.38,10.64],[1.59,10.38],[1.68,9.8]]);
 disc('boss','Cassette relief','sand',cx,cy,[[1.68,6.99],[1.71,6.83],[1.84,6.34],[1.89,5.97]]);
 add('orientation','Skin-side ring','gold','coil',annular(cx,cy,4.86,.255,1.9176,.03,96));
 disc('index','Orientation dot','cover',cx,cy,[[1.89,1.02],[1.93,1.01],[1.95,.92]],48);
 for(let i=0;i<6;i++){
   let a=(i%3-1)*.48+(i>2?PI:0);
   disc('seat-'+i,'Cassette seat '+i,'shadow',cx+8.4*cos(a),cy+8.4*sin(a),[[1.68,.53],[1.696,.48],[1.70,.39]],32);
 }
 return {parts,returns};
}
