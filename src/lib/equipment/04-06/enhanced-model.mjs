// 04-06 documentary dry enclosure. Canonical geometry for browser AND offline review.
// NIST six-foot cover is a form reference, not an identification or an exact measured CAD model.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const SOURCE=Object.freeze({width:1.8288,height:1.68,depth:.88,photo:'https://www.nist.gov/system/files/documents/2017/05/09/Manual_6ft_WetChem_Bench.pdf#page=1',family:'https://www.reynoldstech.com/fume-hoods'});
export const PARTS=Object.freeze([
 ['100','Lower documentary cabinet','whole','passive'],['101','Recessed toe space and seated plinth','toe','passive'],['102','Main fascia and blue edge band','front','passive'],['103','Left empty basin and rim','basin','passive'],['104','Dry central inset and lifted empty tray','tray','tray'],['105','Right blank bottle cradle','bottles','passive'],['106','Back sheet and visible blind slot row','deck','passive'],['107','Upper headcase and visible housing seams','head','passive'],['108','Blank display and passive controls','controls','passive'],['109','Circular blank instrument face','dial','passive'],['110','Clear movable documentary shield and grip','shield','shield'],['111','Fixed hinge brackets and shield upper rail','shield','passive'],['112','Inert DI-shaped wand and fixed seat','wand','wand'],['113','Side covers and seat fasteners','side','passive'],['114','Rear outer panels and blank seams','rear','passive']
].map(([id,label,view,action])=>Object.freeze({id,label,view,action})));
export const VIEWS=Object.freeze({whole:{p:[2.42,1.93,3.45],t:[0,.82,.02]},front:{p:[0,1.23,3.65],t:[0,.84,0]},side:{p:[2.65,1.40,.85],t:[.19,.85,0]},rear:{p:[1.88,1.65,-3.15],t:[0,.85,-.04]},toe:{p:[1.4,.38,2.07],t:[0,.19,.23]},deck:{p:[1.38,1.93,2.12],t:[0,.95,.08]},basin:{p:[-.96,1.58,1.52],t:[-.49,.88,.02]},tray:{p:[.38,1.59,1.39],t:[.16,.93,.04]},bottles:{p:[1.22,1.56,1.36],t:[.60,.99,.12]},head:{p:[1.29,1.91,2.13],t:[0,1.48,.26]},controls:{p:[.91,1.66,1.62],t:[.23,1.51,.34]},dial:{p:[1.14,1.70,1.13],t:[.766,1.578,.215]},shield:{p:[1.41,1.69,2.09],t:[0,1.28,.42]},wand:{p:[-1.03,1.45,1.42],t:[-.72,1.03,.07]}});
const PALETTE={
 shell:[0xe2dfd7,.04,.56],panel:[0xf0eee3,.03,.46],edge:[0xc8cbc3,.04,.46],trim:[0x203b59,.09,.39],recess:[0x858e8b,.05,.56],dark:[0x202a2b,.04,.56],rubber:[0x202325,0,.84],metal:[0xafb9bb,.68,.31],brushed:[0x7e8d91,.55,.43],glass:[0xb6d7da,.02,.22],display:[0x1d2729,.1,.28],red:[0xa73932,.04,.43],green:[0x427e65,.04,.45],amber:[0xb29c52,.04,.49],bottle:[0xe6e6d8,.01,.52],cap:[0x6c9294,.02,.48],label:[0xdddccf,0,.74]
};
const V=(a)=>new T.Vector3(...a);
const round=(n)=>Math.round(n*1e9)/1e9;
export function createEnhanced(){
 const scene=new T.Group();scene.name='04-06 Enhanced documentary dry enclosure';
 const owners=new Map(),glazing=new Set(),groups=new Map(),materials={};
 for(const [k,[color,metalness,roughness]] of Object.entries(PALETTE)){
  materials[k]=new T.MeshStandardMaterial({name:k,color,metalness,roughness,side:T.DoubleSide,...(k==='glass'?{transparent:true,opacity:.19,depthWrite:false}:null)});
 }
 function group(id,where=scene){const g=new T.Group();g.name=PARTS.find(p=>p.id===id)?.label??id;where.add(g);groups.set(id,g);return g}
 function mesh(id,n,geo,xyz,mat,parent=groups.get(id)){const m=new T.Mesh(geo,materials[mat]);m.name=n;m.position.set(...xyz);m.userData.owner=id;m.userData.glazing=mat==='glass';parent.add(m);owners.set(m,id);if(m.userData.glazing)glazing.add(m);return m}
 function box(id,n,dim,xyz,mat,r=.002,parent){const [a,b,c]=dim;return mesh(id,n,r>0?new RoundedBoxGeometry(a,b,c,2,Math.min(r,a*.48,b*.48,c*.48)):new T.BoxGeometry(a,b,c),xyz,mat,parent)}
 function rod(id,n,a,b,r,mat,parent,seg=20){const p=V(a),q=V(b),v=q.clone().sub(p);const m=mesh(id,n,new T.CylinderGeometry(r,r,v.length(),seg,1,false),p.add(q).multiplyScalar(.5).toArray(),mat,parent);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m}
 function tube(id,n,points,r,mat,parent,closed=false){const curve=new T.CatmullRomCurve3(points.map(V),closed,'centripetal');return mesh(id,n,new T.TubeGeometry(curve,Math.max(24,points.length*10),r,10,closed),[0,0,0],mat,parent)}
 function disk(id,n,xyz,r,depth,mat,axis='z',parent){const m=mesh(id,n,new T.CylinderGeometry(r,r,depth,32,1,false),xyz,mat,parent);if(axis==='z')m.rotation.x=Math.PI/2;else if(axis==='x')m.rotation.z=Math.PI/2;return m}
 function bearing(id,n,xyz,inner,outer,length,parent){const h=length/2,g=new T.LatheGeometry([[inner,-h],[outer,-h],[outer,h],[inner,h],[inner,-h]].map(p=>new T.Vector2(...p)),32);const m=mesh(id,n,g,xyz,'metal',parent);m.rotation.z=-Math.PI/2;return m}
 function screw(id,n,xyz,axis='z',parent){disk(id,n+' seated head',xyz,.0058,.0035,'metal',axis,parent);let d=axis==='z'?[.008,.0016,.0015]:[.0015,.0016,.008];box(id,n+' blind slot',d,axis==='z'?[xyz[0],xyz[1],xyz[2]+.002]:[xyz[0]+.002,xyz[1],xyz[2]],'dark',.0003,parent)}
 for(const p of PARTS)group(p.id);
 // Lower external cabinet: true toe opening, solid plinth and side structure.
 box('100','Left lower side outer shell',[.034,.902,.876],[-.895,.451,0],'shell',.009);
 box('100','Right lower side outer shell',[.034,.902,.876],[.895,.451,0],'shell',.009);
 box('100','Lower rear opaque shell',[1.754,.896,.036],[0,.45,-.422],'shell',.008);
 box('100','Lower front access face',[1.754,.682,.029],[0,.512,.4175],'panel',.009);
 box('100','Seated front underside apron',[1.754,.046,.030],[0,.872,.418],'shell',.003);
 // Solid support rails outside both actual basin footprints; no internal intersecting slab.
 for(const z of [-.371,.364])box('100','Upper underside cabinet support rail '+z,[1.762,.032,.064],[0,.877,z],'edge',.004);
 for(const sign of [-1,1]){
  box('101','Toe pedestal '+sign,[.326,.186,.836],[sign*.731,.093,0],'shell',.012);
  box('101','Pedestal underside pad '+sign,[.289,.012,.77],[sign*.731,.006,.007],'rubber',.004);
 }
 box('101','Recessed dark toe rear panel',[1.134,.165,.018],[0,.094,.135],'dark',.003);
 box('101','Toe opening top crosspiece',[1.15,.025,.274],[0,.183,.276],'edge',.004);
 box('102','Continuous navy lower fascia stripe',[1.748,.021,.005],[0,.194,.434],'trim',.001);
 box('102','Upper access door seam',[1.732,.003,.004],[0,.804,.433],'edge',.001);
 box('102','Neutral front access plate',[.095,.080,.007],[-.365,.61,.434],'brushed',.004);
 box('102','Seated dark access pull',[.040,.015,.015],[-.365,.631,.442],'dark',.003);
 for(const x of [-.83,.83])for(const y of [.232,.779])screw('102','Front panel fastener '+x+' '+y,[x,y,.4335],'z');
 // Top deck tessellated around two actual rectangular openings (no solid face beneath the openings).
 const Y=.910,top=.93, thick=.04;
 const cuts=[[-.790,-.122,-.24,.282],[.014,.334,-.19,.235]];
 const xs=[-.894,...cuts.flatMap(c=>c.slice(0,2)),.894].sort((a,b)=>a-b),zs=[-.407,...cuts.flatMap(c=>c.slice(2)),.414].sort((a,b)=>a-b);
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
  const a=xs[i],b=xs[i+1],c=zs[j],d=zs[j+1],x=(a+b)/2,z=(c+d)/2;
  if(cuts.some(q=>x>q[0]&&x<q[1]&&z>q[2]&&z<q[3]))continue;
  box('103','Actual deck section '+i+' '+j,[b-a,thick,d-c],[x,Y,z],'panel',0);
 }
 box('103','Continuous front raised edge',[1.788,.032,.028],[0,.936,.421],'panel',.006);
 for(const sign of [-1,1])box('103','Raised outer deck edge '+sign,[.028,.033,.84],[sign*.89,.936,0],'panel',.007);
 function tub(id,n,c,bottom,wall=.014){
  const [x0,x1,z0,z1]=c,w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,h=top-bottom;
  // closed bottom and true four wall inner surfaces; no active outlet or pipe.
  box(id,n+' dry floor',[w,.021,d],[cx,bottom+.0105,cz],'recess',.003);
  for(const k of [-1,1]){
   box(id,n+' side wall '+k,[wall,h,d],[cx+k*(w-wall)/2,bottom+h/2,cz],'edge',.002);
   box(id,n+' end wall '+k,[w-2*wall+.008,h,wall],[cx,bottom+h/2,cz+k*(d-wall)/2],'edge',.002);
   box(id,n+' raised side lip '+k,[wall+.016,.021,d+.028],[cx+k*(w-wall)/2,.937,cz],'panel',.004);
   box(id,n+' raised end lip '+k,[w-2*wall,.021,wall+.020],[cx,.937,cz+k*(d-wall)/2],'panel',.004);
  }
 }
 tub('103','Left empty basin',cuts[0],.748);
 tub('104','Central blind inset',cuts[1],.812);
 // An empty liftable mock cover on a rim seat. Dry visual movement only, not a real procedure.
 const trayPivot=new T.Group();trayPivot.name='Dry tray visual pivot';groups.get('104').add(trayPivot);trayPivot.position.set(.174,.957,.254);
 box('104','Empty lid panel',[.297,.016,.397],[0,-.0015,-.233],'panel',.004,trayPivot);
 for(const x of [-.088,.088])box('104','Lift handle mount '+x,[.026,.033,.026],[x,.019,-.233],'dark',.003,trayPivot);
 rod('104','Empty lid handle',[-.09,.038,-.233],[.09,.038,-.233],.009,'dark',trayPivot);
 for(const s of [-1,1]){
  box('104','Inset hinge fixed seat '+s,[.039,.032,.037],[.174+s*.15,.946,.254],'edge',.003);
  disk('104','Inset fixed hinge collar '+s,[.174+s*.15,.957,.254],.011,.024,'metal','x');
  bearing('104','Inset moving annular hinge '+s,[s*.112,0,0],.0072,.0115,.028,trayPivot);
  rod('104','Inset moving attachment arm '+s,[s*.112,.008,-.014],[s*.112,.004,-.038],.005,'metal',trayPivot,16);
 }
 rod('104','Inset hinge axis',[.012,.957,.254],[.336,.957,.254],.007,'brushed');
 // Bottle cradle, no reagent contents or compatibility claims. Seated on contiguous right deck.
 box('105','Plain right dry cradle base',[.38,.025,.353],[.59,.942,.025],'edge',.005);
 for(const x of [.407,.773])box('105','Cradle side lip '+x,[.016,.060,.353],[x,.977,.025],'panel',.003);
 for(const z of [-.143,.193])box('105','Cradle end lip '+z,[.356,.060,.016],[.59,.977,z],'panel',.003);
 for(let j=0;j<3;j++){
  const x=.475+j*.115,z=.025,k=j===1?'cap':'bottle';
  const body=mesh('105','Unmarked inert bottle body '+j,new T.LatheGeometry([[0,0],[.044,0],[.047,.008],[.047,.098],[.042,.110],[.024,.127],[.022,.145],[0,.145]].map(([a,b])=>new T.Vector2(a,b)),40),[x,.9544,z],'bottle');
  disk('105','Closed bottle blank collar '+j,[x,1.104,z],.026,.016,k,'y');
  disk('105','Seated opaque bottle cap '+j,[x,1.121,z],.034,.026,'cap','y');
  for(let i=0;i<20;i++){const a=i*Math.PI/10;const m=box('105','Cap grip rib '+j+' '+i,[.003,.019,.004],[x+.033*Math.cos(a),1.121,z+.033*Math.sin(a)],'cap',.0008);m.rotation.y=-a;}
  // Deliberately unmarked opaque bottle surface; no detached label stickers.
 }
 // Rear work wall: blind visible slots on their backing, not an exhaust duct or airflow claim.
 box('106','Seated rear surface',[1.748,.430,.035],[0,1.145,-.237],'panel',.005);
 box('106','Rear upper continuous support seam',[1.748,.064,.035],[0,1.38,-.237],'panel',.003);
 box('106','Continuous rear slot mounting strip',[1.715,.096,.018],[0,1.048,-.2115],'edge',.003);
 for(let j=0;j<38;j++){
  const x=-.759+j*.041;
  box('106','Visible blind rear aperture silhouette '+j,[.013,.066,.004],[x,1.048,-.2015],'dark',.004);
 }
 for(const x of [-.824,.824])box('106','Rear blank fixture silhouette '+x,[.061,.089,.026],[x,1.076,-.198],'dark',.004);
 // Fixed upper shell and fascia. Real blank control silhouettes supported on panel faces.
 for(const side of [-1,1])box('113','External hood side structural column '+side,[.048,.751,.38],[side*.881,1.275,-.221],'shell',.007);
 box('107','Upper headcase shell',[1.818,.276,.45],[0,1.542,-.058],'shell',.011);
 box('107','Upper visible face panel',[1.759,.219,.027],[0,1.548,.179],'panel',.006);
 box('107','Navy top continuous edge',[1.797,.020,.017],[0,1.666,.175],'trim',.003);
 box('107','Lower headcase underside lip',[1.797,.024,.038],[0,1.416,.172],'edge',.004);
 for(const x of [-.843,-.258,.29,.843])for(const y of [1.45,1.644])screw('107','Headcase panel fastener '+x+' '+y,[x,y,.1939]);
 function panel(id,name,x,y,w,h){box(id,name+' bezel',[w,h,.013],[x,y,.196],'dark',.004);box(id,name+' blank face',[w-.010,h-.010,.004],[x,y,.203],'display',.002)}
 function button(x,y,color){disk('108','Seated passive socket '+x+' '+y,[x,y,.196],.014,.010,'dark');disk('108','Unwired passive cap '+x+' '+y,[x,y,.207],.010,.014,color)}
 for(const [x,y,w,h]of [[-.62,1.565,.056,.050],[-.30,1.565,.088,.052],[.037,1.575,.109,.071],[.275,1.575,.088,.071],[.52,1.565,.055,.050]])panel('108','Blank documentary display '+x,x,y,w,h);
 for(const [x,y,k] of [[-.81,1.56,'green'],[-.81,1.48,'red'],[-.70,1.48,'dark'],[-.62,1.48,'green'],[-.30,1.48,'dark'],[-.19,1.48,'dark'],[.037,1.48,'dark'],[.13,1.48,'dark'],[.375,1.48,'amber'],[.52,1.48,'dark'],[.72,1.48,'red'],[.79,1.48,'green']])button(x,y,k);
 for(const x of [-.48,.65]){box('108','Blank vertical indicator housing '+x,[.025,.089,.011],[x,1.548,.195],'dark',.002);box('108','Unmarked glasslike closed insert '+x,[.012,.068,.004],[x,1.548,.2022],'brushed',.002)}
 disk('109','Seated round blank gauge housing',[.766,1.578,.198],.051,.018,'dark');
 disk('109','Round blank face rim',[.766,1.578,.212],.044,.012,'metal');
 disk('109','Unmarked passive instrument face',[.766,1.578,.219],.037,.004,'panel');
 // An inferred inspection-only upper hinged shield. Pivot along actual seated cylindrical axis.
 // Clear panel is formed as two sloped segments, joined by thin rails. No real operating angle.
 const pivot=new T.Group();pivot.name='Clear shield assembly visual hinge';groups.get('110').add(pivot);pivot.position.set(0,1.407,.211);
 const rimW=1.716,segments=[[[0,-.036,.018],[0,-.105,.092]],[[0,-.105,.092],[0,-.397,.202]]];
 for(let k=0;k<segments.length;k++){
  const [a,b]=segments[k],av=V(a),bv=V(b),dv=bv.clone().sub(av),p=av.clone().add(bv).multiplyScalar(.5);
  const m=box('110','Clear shield panel segment '+k,[rimW-.024,dv.length()+.005,.006],p.toArray(),'glass',.001,pivot);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dv.clone().normalize());
  for(const s of [-1,1])rod('110','Shield seated side rail '+k+' '+s,[s*(rimW/2-.006),a[1],a[2]],[s*(rimW/2-.006),b[1],b[2]],.008,'metal',pivot,12);
 }
 for(const [n,y,z]of [['top',-.036,.018],['fold',-.105,.092],['bottom',-.397,.202]])rod('110','Shield '+n+' continuous rim',[-.86,y,z],[.86,y,z],.009,'metal',pivot,16);
 for(const x of [-.22,.22])box('110','Shield grip seated mount '+x,[.031,.026,.029],[x,-.395,.212],'brushed',.004,pivot);
 rod('110','Shield wide dry inspection grip',[-.235,-.395,.236],[.235,-.395,.236],.012,'dark',pivot);
 for(const s of [-1,1]){
  box('111','Fixed hinge support plate '+s,[.083,.036,.055],[s*.79,1.416,.196],'brushed',.004);
  disk('111','Fixed hinge collar '+s,[s*.79,1.407,.211],.015,.035,'metal','x');
  bearing('110','Shield moving annular hinge '+s,[s*.67,0,0],.0092,.015,.034,pivot);
  rod('110','Shield moving attachment arm '+s,[s*.67,-.015,.0075],[s*.67,-.036,.018],.006,'metal',pivot,16);
 }
 rod('111','Seated fixed hinge axis',[-.86,1.407,.211],[.86,1.407,.211],.009,'metal');
 // Inert DI-shaped wand, physically attached to a dry blind pivot on the left deck.
 const wand=new T.Group();wand.name='Dry wand visual swivel';groups.get('112').add(wand);wand.position.set(-.836,.94,-.16);
 disk('112','Wand seat mounting foot',[-.836,.940,-.16],.031,.023,'edge','y');
 const swivelProfile=[[.011,-.0175],[.022,-.0175],[.022,.0175],[.011,.0175],[.011,-.0175]].map(p=>new T.Vector2(...p));
 mesh('112','Fixed annular swivel collar',new T.LatheGeometry(swivelProfile,32),[-.836,.963,-.16],'metal');
 disk('112','Moving blind swivel shaft',[0,.029,0],.0085,.035,'metal','y',wand);
 tube('112','Inert continuous gooseneck silhouette',[[0,.024,0],[0,.112,0],[.017,.185,0],[.073,.224,0],[.123,.205,0],[.148,.167,0]],.009,'metal',wand);
 rod('112','Capped dry wand spout',[.148,.168,0],[.148,.131,0],.014,'cap',wand);
 disk('112','Blind wand tip cap',[.148,.129,0],.013,.009,'dark','y',wand);
 // Side and back service surfaces are sealed and nominal, not invented internals.
 for(const sign of [-1,1]){
  box('113','Lower outer inset side seam '+sign,[.005,.54,.55],[sign*.914,.49,-.06],'edge',.002);
  for(const y of [.25,.73])for(const z of [-.30,.18]){
   const x=sign*.915;
   disk('113','Side seated fastener '+sign+' '+y+' '+z,[x,y,z],.0058,.003,'metal','x');
  }
 }
 box('114','Rear headcase opaque plate',[1.758,.22,.019],[0,1.55,-.288],'shell',.004);
 box('114','Lower rear outer service panel',[1.735,.63,.016],[0,.495,-.438],'panel',.005);
 for(const x of [-.817,.817])for(const y of [.218,.772])disk('114','Rear seated fastener '+x+' '+y,[x,y,-.447],.0058,.003,'metal');
 const pose={shield:false,tray:false,wand:false};
 const apply=(q={})=>{
  pose.shield=q.shield===true;pose.tray=q.tray===true;pose.wand=q.wand===true;
  pivot.rotation.x=pose.shield?-Math.PI*0.31:0;
  trayPivot.rotation.x=pose.tray?Math.PI*.29:0;
  wand.rotation.y=pose.wand?-Math.PI*.23:0;
  scene.updateMatrixWorld(true);return {...pose};
 };
 apply();
 return {scene,owners,glazing,groups,pivot,trayPivot,wand,pose,apply,parts:PARTS};
}
export function visibleSource(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true}
export function frontmost(hits,owners,glazing){const h=hits.find(x=>visibleSource(x.object)&&!glazing.has(x.object));return h&&owners.has(h.object)?{hit:h,owner:owners.get(h.object)}:null}
export function modelBounds(q){q.scene.updateMatrixWorld(true);const b=new T.Box3().setFromObject(q.scene);return {min:b.min.toArray().map(round),max:b.max.toArray().map(round)}}
