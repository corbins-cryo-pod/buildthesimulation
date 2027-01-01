import * as T from 'three';
export const SOURCE=Object.freeze({product:'https://harrickplasma.com/plasma-cleaners/basic-plasma-cleaner/',manual:'https://harrickplasma.com/wp-content/uploads/2025/06/PDC-32G-2-UserManual-2025-v3.pdf',facility:'https://www.ifj.edu.pl/dept/no3/nz34/plasma-cleaner/',facilityPhoto:'https://www.ifj.edu.pl/dept/no3/nz34/wp-content/uploads/2017/02/plasma-300x281.jpg'});
export const PINS=Object.freeze({direct:{url:'/equipment/03-12/pdc32g2-static.glb',bytes:158168,sha:'a7b80441bd926a17621f90b547a838e7181c8ab28bb4fee7c1493d69ed98951d'},history:{url:'/simulations/crystal-palace/working-models/03-12.glb.gz',bytes:62189,sha:'d275531861242b6c38fbe1fbc37bda6469e850946e122e2f95bb70b95c37d4eb',rawBytes:91160,rawSha:'1ca39fc4afd1442254099c803690804fe3cb7e0cba6ce4617877f6ed4aaf2405'}});
export const nominal=Object.freeze({width:.254,height:.2159,depth:.2032,chamberDiameter:.0762,chamberLength:.1651});
export const zero=Object.freeze({door:0});
const radians=d=>d*Math.PI/180, P=[-.104,.135,.112];
export const maxDoor=radians(108);
export const views=Object.freeze({overview:{p:[.37,.29,.49],t:[-.01,.115,.005],span:.338},front:{p:[0,.113,.55],t:[0,.113,0],span:.29},side:{p:[.52,.16,.025],t:[0,.11,0],span:.30},rear:{p:[-.27,.205,-.47],t:[0,.113,-.025],span:.31},chamber:{p:[-.12,.18,.43],t:[-.033,.136,.088],span:.206},door:{p:[.18,.20,.36],t:[-.137,.136,.168],span:.178},controls:{p:[.18,.13,.41],t:[.048,.106,.108],span:.172},service:{p:[-.17,.14,-.41],t:[-.012,.12,-.099],span:.244}});
export function fit(c,k,aspect){const q=views[k];if(!Object.hasOwn(views,k)||!(aspect>0&&Number.isFinite(aspect)))throw Error('Invalid documentary view');const h=q.span*Math.max(1,1/aspect),w=h*aspect;c.position.fromArray(q.p);c.up.set(0,1,0);c.left=-w/2;c.right=w/2;c.top=h/2;c.bottom=-h/2;c.lookAt(...q.t);c.updateProjectionMatrix();c.updateMatrixWorld(true)}
export const descriptions=Object.freeze({shell:'Nominal ivory tabletop metal enclosure, observable exterior; hidden electronics are not reconstructed.',front:'Observed dark front face of the 230 V PDC-32G-2 reference.',feet:'Inferred small cabinet supports, no load or installation claim.',door:'Dry hinged door movement solely for geometric inspection; no vacuum, gas, plasma, RF or interlock state.',hinge:'Representative concentric pin and separated hinge knuckles; exact fabrication dimensions are not published.',chamber:'Nominal Pyrex chamber envelope; visible lip and representative wall/rear transition, no plasma or pressure model.',seal:'Illustrative seated seal based on OEM door photographs, not a material/leak or vacuum certification.',window:'Small observed door viewport and retaining ring, inactive glass.',meter:'Observed external metering valve relief, a passive documentary model; no flow or pressure settings.',valve:'Observed three-way valve handle and external fitting, passive relief only.',rf:'Observed rotary selector face; passive, unpowered, no RF state is represented.',power:'Observed power rocker and dark indicator, passive unpowered relief only.',indicator:'Dark signal lens and bezel; no power or RF output state.',rear:'Observed rear metal panel; local proportions inferred.',fan:'Observed cooling fan and guard; passive geometry with no airflow or rotation.',outlet:'Observed rear chamber outlet and retainer; no attached service or gas path is modeled.',inlet:'Observed rear inlet and fuse relief; inert, disconnected, no electrical operation.',legend:'Observed face wording or documentary identification plaque; typographic recreation, not a calibration label.'});
function color(name,c,m=.1,r=.55,extra={}){const mat=new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,...extra});mat.name=name;return mat}
function group(name,parent,pos=[0,0,0]){const g=new T.Group();g.name=name;g.position.fromArray(pos);parent.add(g);return g}
function circle(path,x,y,r,clockwise=false){path.absarc(x,y,r,0,Math.PI*2,clockwise);return path}
function profile(w,h,cx=0,cy=0){const s=new T.Shape();s.moveTo(cx-w/2,cy-h/2);s.lineTo(cx+w/2,cy-h/2);s.lineTo(cx+w/2,cy+h/2);s.lineTo(cx-w/2,cy+h/2);s.closePath();return s}
function cutCircle(s,x,y,r){s.holes.push(circle(new T.Path(),x,y,r,true))}
function cutRect(s,x,y,w,h){const p=new T.Path();p.moveTo(x-w/2,y-h/2);p.lineTo(x-w/2,y+h/2);p.lineTo(x+w/2,y+h/2);p.lineTo(x+w/2,y-h/2);p.closePath();s.holes.push(p)}
function extrude(s,d){return new T.ExtrudeGeometry(s,{depth:d,curveSegments:48,bevelEnabled:false})}
function annulus(ro,ri,depth,n=64){const p=[],ix=[];for(let k=0;k<4;k++){const r=k%2===0?ro:ri,z=k<2?-depth/2:depth/2;for(let i=0;i<n;i++){const a=2*Math.PI*i/n;p.push(r*Math.cos(a),r*Math.sin(a),z)}}for(let i=0;i<n;i++){const j=(i+1)%n;const a=i,b=j,c=n+i,d=n+j,e=2*n+i,f=2*n+j,g=3*n+i,h=3*n+j;ix.push(a,b,f,a,f,e,d,c,g,d,g,h,b,a,c,b,c,d,e,f,h,e,h,g)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setIndex(ix);q.computeVertexNormals();return q}
function roundedBox(w,h,d,rad=.001){const s=new T.Shape(),x=-w/2,y=-h/2,r=Math.min(rad,w/4,h/4);s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);const q=extrude(s,d);q.translate(0,0,-d/2);return q}
function footGeom(){return new T.CylinderGeometry(.010,.011,.007,28)}
function disk(r,d,n=48){const g=new T.CylinderGeometry(r,r,d,n);g.rotateX(Math.PI/2);return g}
function rodGeom(r,length,n=24){return new T.CylinderGeometry(r,r,length,n)}
function torus(r,t){return new T.TorusGeometry(r,t,12,96)}
export function createPhysical(){
 const root=new T.Group();root.name='Harrick PDC-32G-2 documentary reconstruction';const owners=new Map(),moving=new Map(),labels=[],parts={};
 const mat={ivory:color('Ivory powdercoat','#c7c3ad',.11,.52),edge:color('Enamel shadow','#a9a596',.15,.61),black:color('Charcoal face','#302f2d',.1,.6),door:color('Anodized charcoal plate','#343941',.3,.48),dark:color('Dark elastomer or recess','#202322',.04,.81),metal:color('Satin stainless','#b8b9af',.66,.32),bright:color('Machined edge highlight','#d2d3ca',.68,.28),brass:color('Muted brass ring','#b29763',.67,.33),red:color('Unpowered red rocker','#8c332c',.12,.4),lens:color('Unlit red lens','#512925',.12,.27),glass:color('Unpowered viewport glass','#263941',.22,.17,{transparent:true,opacity:.69,depthWrite:false,side:T.DoubleSide}),pyrex:color('Representative transparent Pyrex','#c3d2d0',.05,.13,{transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide}),fan:color('Passive dark fan blades','#454743',.12,.65),badge:color('Black ID label backing','#252625',.1,.7)};
 function mesh(name,g,p,m,o,parent=root,rot=null,action=null){const q=new T.Mesh(g,m);q.name=name;q.position.fromArray(p);if(rot)q.rotation.set(...rot);q.userData.owner=o;if(action)q.userData.action=action;parent.add(q);owners.set(q,o);return q}
 const B=(n,p,d,m,o,parent=root,r=.001,act=null)=>mesh(n,roundedBox(...d,r),p,m,o,parent,null,act);
 const C=(n,p,r,d,m,o,parent=root,N=48,act=null)=>mesh(n,disk(r,d,N),p,m,o,parent,null,act);
 const A=(n,p,ro,ri,d,m,o,parent=root,N=64,act=null)=>mesh(n,annulus(ro,ri,d,N),p,m,o,parent,null,act);
 const O=(n,p,r,t,m,o,parent=root,act=null)=>mesh(n,torus(r,t),p,m,o,parent,null,act);
 const X=(n,a,b,r,m,o,parent=root,N=24)=>{const v=new T.Vector3(...b).sub(new T.Vector3(...a)),q=mesh(n,rodGeom(r,v.length(),N),a.map((x,i)=>(x+b[i])/2),m,o,parent);q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return q};
 function screw(n,x,y,z,parent=root,side=1,o='front',r=.002){const q=C(n+' head',[x,y,z+side*.001],r,.002,mat.metal,o,parent,18);B(n+' slot',[x,y,z+side*.00205],[r*1.27,.00046,.0001],mat.dark,o,parent,.00012);return q}
 function plaque(n,p,w,h,lines,ink='#e5dfc8',back='#302f2d',parent=root,side=1){const at=[...p];if(side<0&&/caution|identification plate/.test(n)){const z=-.1018;B(n+' seated backing',[p[0],p[1],z],[w,h,.0004],mat.badge,'rear',parent,.001);at[2]=-.10212;for(const sy of [-1,1])B(n+' border horizontal '+sy,[p[0],p[1]+sy*(h/2-.0005),-.10206],[w-.001,.00055,.00012],mat.bright,'rear',parent,.0001);for(const sx of [-1,1])B(n+' border vertical '+sx,[p[0]+sx*(w/2-.0005),p[1],-.10206],[.00055,h-.001,.00012],mat.bright,'rear',parent,.0001)}const q=mesh(n,new T.PlaneGeometry(w,h),at,new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide}), 'legend',parent,side<0?[0,Math.PI,0]:null);q.userData.label={lines,ink,bg:back,transparent:true,w:Math.max(160,Math.round(w*5000)),h:Math.max(60,Math.round(h*5000))};q.userData.decal=true;labels.push({mesh:q,lines,ink,bg:back,width:q.userData.label.w,height:q.userData.label.h});return q}
 // The nominal outer enclosure is true at cabinet surfaces; protruding fittings are separate.
 B('Top ivory folded metal cover',[0,.2129,0],[.254,.006,.2032],mat.ivory,'shell');
 B('Lower ivory structural pan',[0,.0100,0],[.254,.006,.2032],mat.ivory,'shell');
 for(const x of [-.124,.124]){B(`Ivory side skin ${x<0?'left':'right'}`,[x,.11145,0],[.006,.1969,.2032],mat.ivory,'shell',root,.002);B('Upper folded edge '+x,[x*.97,.2075,0],[.006,.0048,.2012],mat.edge,'shell');B('Lower folded edge '+x,[x*.97,.0152,0],[.006,.0044,.2012],mat.edge,'shell')}
 for(const x of [-.099,.099])for(const z of [-.079,.079])mesh(`Grounded rubber foot ${x} ${z}`,footGeom(),[x,.0035,z],mat.dark,'feet');
 const cx=-.026,cy=.138;const front=profile(.242,.196,0,.111);cutCircle(front,cx,cy,.0395);mesh('Front actual through-aperture panel',extrude(front,.004),[0,0,.0946],mat.black,'front');
 const rear=profile(.242,.196,0,.111);cutCircle(rear,.077,.158,.0245);cutCircle(rear,cx,cy,.0085);cutRect(rear,-.079,.035,.044,.025);mesh('Rear actual fan outlet inlet apertures panel',extrude(rear,.004),[0,0,-.1016],mat.black,'rear');
 for(const [x,y]of [[-.093,.201],[.0,.201],[-.112,.026],[.112,.026]]){C(`Observed dark front panel fastener ${x} ${y}`,[x,y,.0996],.0021,.002,mat.dark,'front',root,18);B(`Observed dark front panel fastener slot ${x} ${y}`,[x,y,.10065],[.0025,.00048,.0001],mat.door,'front',root,.0001)}for(const x of [-.112,.112])for(const y of [.025,.196])screw(`Rear panel fastener ${x} ${y}`,x,y,-.1016,root,-1,'rear',.0021);
 const mount=profile(.116,.112,cx,cy);cutCircle(mount,cx,cy,.0388);mesh('Recessed chamber square mounting frame',extrude(mount,.006),[0,0,.0986],mat.door,'chamber');
 for(const dx of [-.050,.050])for(const dy of [-.048,.048])screw(`Chamber frame screw ${dx} ${dy}`,cx+dx,cy+dy,.1046,root,1,'chamber',.0022);
 A('Front chamber seat ring',[cx,cy,.1059],.0413,.0381,.0026,mat.metal,'chamber');
 A('True front Pyrex lip',[cx,cy,.10735],.0381,.0348,.0023,mat.pyrex,'chamber');
 // Actual hollow glass tube, with a representative rear transition and isolated rear external port.
 const zRear=.1085-nominal.chamberLength,zc=(zRear+.1062)/2;
 A('Hollow nominal Pyrex chamber wall',[cx,cy,zc],.0381,.035,(.1062-zRear),mat.pyrex,'chamber',root,96);
 A('Representative rear Pyrex shoulder',[cx,cy,zRear-.0015],.0381,.0044,.003,mat.pyrex,'chamber',root,96);
 A('Representative glass rear outlet neck',[cx,cy,(zRear-.003-.106)/2],.0078,.0044,(zRear+.103),mat.pyrex,'chamber');
 // Actual rear retainer with threaded-looking but disconnected exterior stub.
 A('Rear circular chamber retaining ring',[cx,cy,-.1038],.0205,.0085,.0044,mat.door,'outlet');
 A('Rear outlet stainless collar',[cx,cy,-.108],.0085,.0057,.004,mat.metal,'outlet');
 A('Open passive rear outlet stub',[cx,cy,-.115],.00635,.0044,.010,mat.bright,'outlet');
 A('Rear outlet ferrule end',[cx,cy,-.1205],.0067,.0044,.001,mat.metal,'outlet');
 B('Retainer upper tab',[cx,cy+.022,-.104],[.009,.008,.005],mat.door,'outlet');
 X('Retainer thumbscrew stem',[cx,cy+.026,-.104],[cx,cy+.032,-.104],.0025,mat.metal,'outlet');
 mesh('Retainer thumbscrew head',rodGeom(.004,.004,18),[cx,cy+.034,-.104],mat.dark,'outlet');
 // Door pivot: pin axis and fixed/moving annular bearing members are distinct and seated.
 const hinge=group('Fixed left hinge bracket',root,P),door=group('Moving dry door assembly',root,P);parts.door=door;
 for(const y of [-.045,.045]){B(`Fixed hinge mounting lug ${y}`,[.002,y,-.0082],[.020,.012,.0104],mat.door,'hinge',hinge);mesh(`Fixed concentric hinge knuckle ${y}`,annulus(.0058,.0026,.012,36),[0,y,0],mat.metal,'hinge',hinge,[Math.PI/2,0,0]);}
 for(const y of [-.031,.031]){B(`Moving hinge leaf ${y}`,[.0105,y,.002],[.015,.011,.006],mat.door,'hinge',door,.0005,'door');mesh(`Moving concentric hinge knuckle ${y}`,annulus(.0056,.0026,.010,36),[0,y,0],mat.dark,'hinge',door,[Math.PI/2,0,0],'door')}
 X('Continuous fixed hinge pin',[0,-.051,0],[0,.051,0],.00255,mat.bright,'hinge',hinge);for(const side of [-1,1])mesh(`Inferred seated hinge pin axial retainer ${side}`,rodGeom(.0042,.001,32),[0,side*.0515,0],mat.metal,'hinge',hinge);
 // D-profile door with an actual lower window and a second small fitting hole.
 const dx=cx-P[0],dy=cy-P[1],wx=dx-.002,wy=dy-.018;const shape=new T.Shape();shape.moveTo(.006,dy-.055);shape.lineTo(dx,dy-.055);shape.absarc(dx,dy,.055,-Math.PI/2,Math.PI/2,false);shape.lineTo(.006,dy+.055);shape.closePath();cutCircle(shape,wx,wy,.0152);cutCircle(shape,dx-.029,dy+.009,.003);
 mesh('Moving D-shaped dry door plate with two true openings',extrude(shape,.010),[0,0,-.002],mat.door,'door',door,null,'door');
 // The rear O-ring is represented as a seated annular contact, not a pressure or leak seal.
 O('Door perimeter O-ring',[dx,dy,-.002],.0369,.0015,mat.dark,'seal',door,'door');
 A('Door viewport inner support',[wx,wy,-.0027],.0165,.0152,.0014,mat.dark,'window',door,64,'door');
 C('Unpowered optical disk',[wx,wy,.0091],.0162,.0022,mat.glass,'window',door,64,'door');
 A('Door viewport retaining ring lower seat',[wx,wy,.0091],.0212,.0163,.0022,mat.door,'window',door,64,'door');
 A('Door viewport retaining ring front lip',[wx,wy,.01095],.0212,.0151,.0015,mat.door,'window',door,64,'door');
 O('Viewport silver lip',[wx,wy,.0118],.0155,.00042,mat.bright,'window',door,'door');
 for(let n=0;n<3;n++){const t=Math.PI/2+n*2*Math.PI/3;screw(`Viewport retaining screw ${n+1}`,wx+.0186*Math.cos(t),wy+.0186*Math.sin(t),.0117,door,1,'window',.00165)}
 // External metering / valve components are passive visibly mounted geometry; no flow logic.
 const portX=dx-.029,portY=dy+.009;
 A('Metering port seat',[portX,portY,.0105],.0053,.003,.005,mat.metal,'meter',door);
 C('Metering exterior body base',[portX,portY,.016],.007,.006,mat.metal,'meter',door,12);
 X('Metering cross-body',[portX-.010,portY,.020],[dx+.040,portY,.020],.0048,mat.metal,'meter',door,24);
 X('Metering upper shaft',[portX,portY,.020],[portX,portY+.039,.020],.0042,mat.metal,'meter',door);
 mesh('Metering hex collar true shaft bore',annulus(.0062,.0049,.006,6),[portX,portY+.015,.020],mat.brass,'meter',door,[Math.PI/2,0,0]);
 mesh('Metering knurled grip',annulus(.0051,.00425,.018,32),[portX,portY+.030,.020],mat.bright,'meter',door,[Math.PI/2,0,0]);mesh('Inferred grip lower seat shoulder',annulus(.0052,.0042,.003,32),[portX,portY+.0195,.020],mat.metal,'meter',door,[Math.PI/2,0,0]);mesh('Inferred grip upper seated cap',rodGeom(.0051,.001,32),[portX,portY+.0395,.020],mat.bright,'meter',door);
 for(let i=0;i<28;i++){const t=2*Math.PI*i/28;X(`Metering grip machined ridge ${i}`, [portX+.0050*Math.cos(t),portY+.021,.020+.0050*Math.sin(t)],[portX+.0050*Math.cos(t),portY+.039,.020+.0050*Math.sin(t)],.00044,mat.metal,'meter',door,8)}
 for(const [n,x,r,w]of [['Inlet fitting',portX-.010,.0052,.006],['Union hex left',portX+.016,.0068,.009],['Union cylindrical neck',portX+.027,.0051,.009],['Three-way valve ferrule',dx+.040,.0065,.008]]){mesh(n,annulus(r,.0048,w,n.includes('hex')?6:32),[x,portY,.020],mat.bright,n.includes('Three')?'valve':'meter',door,[0,Math.PI/2,0]);}
 const valveX=dx+.025;C('Three-way valve transverse pivot relief',[valveX,portY,.025],.009,.007,mat.metal,'valve',door);B('Passive vertical three-way valve handle',[valveX,portY,.029],[.014,.050,.009],mat.dark,'valve',door,.004);B('Three-way handle grip channel',[valveX,portY,.034],[.006,.035,.001],mat.door,'valve',door,.001);
 // Unpowered front selector and indicator details, not interactive process controls.
 const rf=[.080,.121];A('RF rotary selector face collar',[...rf,.1006],.019,.014,.004,mat.dark,'rf');C('RF selector knob base',[...rf,.10605],.018,.0069,mat.door,'rf');C('RF passive selector face',[...rf,.111],.0155,.003,mat.black,'rf');B('Physical RF dial grip',[rf[0],rf[1],.115],[.007,.028,.005],mat.dark,'rf',root,.0015).rotation.z=.63;B('RF dial pale pointer relief',[rf[0]-.006,rf[1]+.009,.1177],[.0024,.008,.0004],mat.bright,'rf',root,.0005).rotation.z=.63;
 for(let i=0;i<4;i++){const t=radians(145-35*i);C(`Observed RF position index ${i+1}`,[rf[0]+.025*Math.cos(t),rf[1]+.025*Math.sin(t),.099],.0009,.0008,mat.bright,'rf',root,12)}
 const power=[-.076,.042];const rockerFrame=profile(.022,.027,...power);cutRect(rockerFrame,...power,.015,.021);mesh('Main power rocker true recessed rectangular frame',extrude(rockerFrame,.004),[0,0,.0986],mat.dark,'power');B('Unpowered red main rocker cap',[...power,.1061],[.016,.023,.007],mat.red,'power',root,.002);B('Rocker upper indicator mark',[power[0],power[1]+.006,.1098],[.0012,.004,.0004],mat.bright,'power',root,.0002);O('Rocker lower circle mark',[power[0],power[1]-.006,.1098],.0016,.00032,mat.bright,'power');
 for(const [n,x]of [['Main power',-.044],['RF power',.080]]){A(n+' muted metal bezel',[x,.040,.1013],.007,.0044,.0054,mat.brass,'indicator');C(n+' unlit red optical lens',[x,.040,.105],.0046,.002,mat.lens,'indicator');O(n+' optical retaining edge',[x,.040,.10635],.0043,.00035,mat.dark,'indicator');}
 // Rear fan opening, visible guard with attached ribs and corner fasteners; blades passive.
 const fx=.077,fy=.158;const fan=profile(.060,.060,fx,fy);cutCircle(fan,fx,fy,.0245);mesh('Rear square fan frame with true aperture',extrude(fan,.006),[0,0,-.1076],mat.fan,'fan');
 A('Fan inner opening lining',[fx,fy,-.105],.0245,.023,.006,mat.dark,'fan');C('Fan center hub',[fx,fy,-.101],.008,.007,mat.fan,'fan');C('Inferred passive fan rear motor support',[fx,fy,-.0965],.009,.002,mat.dark,'fan');for(let i=0;i<4;i++){const a=Math.PI*i/2;X(`Inferred fan hub carrier ${i+1}`,[fx+.008*Math.cos(a),fy+.008*Math.sin(a),-.0965],[fx+.027*Math.cos(a),fy+.027*Math.sin(a),-.0965],.0012,mat.dark,'fan',root,12)}
 for(let i=0;i<7;i++){const a=2*Math.PI*i/7;const q=B(`Passive cooling fan blade ${i+1}`,[fx+.015*Math.cos(a),fy+.015*Math.sin(a),-.0988],[.017,.007,.0025],mat.fan,'fan',root,.002);q.rotation.z=a+.36}
 for(const r of [.009,.017,.024])O(`Rear guard ring ${r}`,[fx,fy,-.1083],r,.00105,mat.fan,'fan');
 for(let i=0;i<8;i++){const a=2*Math.PI*i/8;X(`Attached rear fan guard spoke ${i+1}`,[fx+.0075*Math.cos(a),fy+.0075*Math.sin(a),-.1083],[fx+.027*Math.cos(a),fy+.027*Math.sin(a),-.1083],.00105,mat.fan,'fan',root,12)}
 for(const x of [fx-.025,fx+.025])for(const y of [fy-.025,fy+.025])screw(`Rear fan fixed screw ${x} ${y}`,x,y,-.1076,root,-1,'fan',.0021);
 // Dismounted electrical inlet cavity and passive fuse face; no live internal contacts.
 const ix=-.079,iy=.035;const inlet=profile(.047,.030,ix,iy);cutRect(inlet,ix-.010,iy,.017,.020);cutRect(inlet,ix+.011,iy,.019,.021);mesh('Rear IEC inlet and fuse module true openings',extrude(inlet,.005),[0,0,-.1066],mat.dark,'inlet');
 B('Passive fuse drawer blank',[ix-.010,iy,-.109],[.017,.020,.005],mat.ivory,'inlet',root,.001);B('Dark unconnected inlet cavity backing',[ix+.011,iy,-.1009],[.021,.023,.0014],mat.dark,'inlet');
 for(const a of [-1,1])screw('Inlet module mounting screw '+a,ix+a*.023,iy,-.1066,root,-1,'inlet',.0018);
 // OEM wording arranged as documentary plaques. Not the serial number or a calibration.
 plaque('Front model identity',[.085,.190,.09872],.072,.022,['PLASMA CLEANER','PDC-32G-2']);plaque('Front brand identity',[.001,.031,.09872],.072,.022,['HARRICK','PLASMA']);
 plaque('Power and line legends',[-.068,.063,.09872],.035,.012,['POWER']);plaque('Line indicator legend',[-.044,.052,.09872],.022,.009,['LINE']);plaque('RF indicator legend',[.080,.052,.09872],.018,.009,['RF']);plaque('RF level legend',[.080,.088,.09872],.041,.011,['RF LEVEL']);
 for(const [i,t]of ['OFF','LOW','MED','HI'].entries()){const a=radians(145-35*i);plaque(`Source printed selector index ${t}`,[rf[0]+.032*Math.cos(a),rf[1]+.032*Math.sin(a),.09872],.018,.007,[t])}
 plaque('Rear non-operational caution identification',[-.075,.183,-.10172],.071,.035,['CAUTION','COVER / SERVICE','DOCUMENTARY'], '#e8dfca','#282a27',root,-1);plaque('Rear model identification plate',[-.075,.090,-.10172],.071,.065,['HARRICK PLASMA','PDC-32G-2','230 V VARIANT','SERIAL NOT KNOWN'],'#e8dfca','#282a27',root,-1);plaque('Rear outlet legend',[.005,.138,-.10172],.030,.010,['VACUUM'],'#e8dfca','#302f2d',root,-1);plaque('Rear fuse legend',[-.039,.035,-.10172],.014,.022,['FUSE','FUSE'],'#e8dfca','#302f2d',root,-1);
 function apply(q){if(!q||Object.keys(q).length!==1||!Object.hasOwn(q,'door')||!Number.isFinite(q.door)||q.door<0||q.door>maxDoor)throw Error('Invalid dry hinge pose');door.rotation.y=q.door===0?0:-q.door;root.updateMatrixWorld(true)}
 function paint(){for(const l of labels){const c=document.createElement('canvas');c.width=l.width;c.height=l.height;const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.fillStyle=l.ink;g.textAlign='center';g.textBaseline='middle';const sz=Math.floor(c.height/(l.lines.length+1)*.88);g.font=`700 ${sz}px "Twentieth Century"`;l.lines.forEach((line,i)=>g.fillText(line,c.width/2,c.height*(i+1)/(l.lines.length+1),c.width*.94));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;l.mesh.material.map=t;l.mesh.material.needsUpdate=true}}
 apply(zero);return {root,owners,labels,parts,apply,paint,hinge,door};
}
export function pickVisible(ray,root){return ray.intersectObject(root,true).find(h=>{if(!h.object.isMesh||h.object.userData.decal)return false;for(let q=h.object;q;q=q.parent){if(!q.visible)return false;if(q===root)return true}return false})||null}
