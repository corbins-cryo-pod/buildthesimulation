// QA-only independent projection of exact source/prior/refined geometry and
// actual retained Chrome camera matrices. No browser, fake PNG or physical metrology.
import fs from "node:fs";
import zlib from "node:zlib";
import crypto from "node:crypto";
import path from "node:path";
import {T,makeGeometry,POSES} from "../../../public/equipment-prototypes/02-03/current/rig.mjs";
import {makeExterior} from "../../../public/equipment-prototypes/02-03/current/exterior.mjs";
import {SOURCE} from "../../../public/equipment-prototypes/02-03/current/state.mjs";
const arg=k=>{let i=process.argv.indexOf(k);return i<0?null:process.argv[i+1]},out=arg("--out"),actualFile=arg("--actual");
if(!out)throw Error("--out required");
const modes=["source","prior","refined"],broad=["front","rear","side","broad","broadWhole","leftQuarter","auxiliaries"],
 macros=["cabinet","panel","service","rearService","workstation","chiller","console"];
const sourceFile="public/equipment/02-03/mla150.gltf",installedFile="public/simulations/crystal-palace/working-models/02-03.glb.gz";
const hash=b=>crypto.createHash("sha256").update(b).digest("hex"),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const source=fs.readFileSync(sourceFile),stored=fs.readFileSync(installedFile),installed=zlib.gunzipSync(stored);
if(hash(source)!==SOURCE.model||hash(stored)!==SOURCE.installed||hash(installed)!==SOURCE.decoded)throw Error("Exact donor pin mismatch");
const errors=[],planned=[],actual=[];
const require=(yes,msg)=>{if(!yes)errors.push(msg)};
const eq=(a,b,t=1e-12)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=t);
function geometry(mode,saved){
 const g=makeGeometry(ab(source),ab(installed)),{root,n}=g;
 // Reconstruct only the exact shared tray and prior presentation mesh
 // footprints already present in approved rig.mjs. No texture or invented part.
 const plane=(name,w,h,pos)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial());o.name=name;o.position.fromArray(pos);root.add(o);return o};
 const tray=new T.Group();tray.name="authored_transfer_tray";tray.position.set(.84,.954,.28);root.add(tray);
 const trayBase=new T.Mesh(new T.BoxGeometry(.075,.006,.052),new T.MeshBasicMaterial());trayBase.position.y=.003;tray.add(trayBase);
 const overlays=[plane("authored_prior_nameplate",.72,.112,[-.08,1.77,.651]),plane("authored_job_screen",.56,.28,[1.08,1.5,-.063]),plane("authored_lower_screen",.56,.28,[1.08,1.17,-.063])];
 root.updateMatrixWorld(true);
 for(const [name,dy] of [["emergency_button",.064],["emergency_button",0],["light_button",0],["window_button",0]]){
  const anchor=n(name).getWorldPosition(new T.Vector3()).add(new T.Vector3(.143,dy,.022));
  overlays.push(plane("authored_teaching_label_"+name,.158,.0355,anchor.toArray()));
 }
 const exterior=makeExterior(T,g,{priorOnly:overlays,shared:[tray]});
 n("loading_window").position.y=saved.window?-.72:0;n("stage").position.z=.075+(saved.window ? .12 : 0);
 n("small_coupon_adjustment_aid").visible=saved.aid;
 const coupon=n("coupon");(saved.custody==="rack"?tray:n("stage")).add(coupon);coupon.position.fromArray(saved.custody==="rack"?[0,.006,0]:[0,1.141,0]);
 exterior.setLight(!!saved.light);exterior.setMode(mode);root.updateMatrixWorld(true);
 return {root,coupon,exterior};
}
const initial={window:false,custody:"rack",aid:false,light:false};
function expectedCamera(view){
 const p=POSES[view];if(!p)throw Error("Unknown view "+view);
 const c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width*3/8,-p.width*3/8,.005,30);
 c.position.fromArray(p.position);c.lookAt(...p.target);c.updateProjectionMatrix();c.updateMatrixWorld(true);
 return {position:p.position,target:p.target,zoom:1,left:c.left,right:c.right,top:c.top,bottom:c.bottom,projection:c.projectionMatrix.toArray(),worldInverse:c.matrixWorldInverse.toArray()};
}
function project(g,c){
 const transform=new T.Matrix4().fromArray(c.projection).multiply(new T.Matrix4().fromArray(c.worldInverse));
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let count=0;const v=new T.Vector3();
 g.root.traverse(o=>{if(!o.isMesh)return;for(let p=o;p;p=p.parent)if(!p.visible)return;const a=o.geometry.attributes.position;count+=a.count;
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyMatrix4(transform);for(let k=0;k<3;k++){const q=v.getComponent(k);min[k]=Math.min(min[k],q);max[k]=Math.max(max[k],q)}}});
 return {min,max,vertexCount:count,clipsXY:min[0]<-1-1e-8||min[1]<-1-1e-8||max[0]>1+1e-8||max[1]>1+1e-8,depthInRange:min[2]>=-1-1e-8&&max[2]<=1+1e-8};
}
for(const mode of modes){const g=geometry(mode,initial);for(const view of broad){const c=expectedCamera(view),p=project(g,c);planned.push({mode,view,width:POSES[view].width,body:g.coupon.getWorldPosition(new T.Vector3()).toArray(),ndc:p});
 require(p.depthInRange&&!p.clipsXY,"Planned full-model clipping "+mode+"/"+view);}}
const plannedBroad=planned.filter(x=>x.view==="broad"),plannedWhole=planned.filter(x=>x.view==="broadWhole");
require(POSES.broad.width===3.3&&POSES.broadWhole.width===3.55&&eq(POSES.broad.position,POSES.broadWhole.position,0)&&eq(POSES.broad.target,POSES.broadWhole.target,0),"Common whole supplemental view changed");
require(plannedBroad.every(x=>x.ndc.min[1]<-.99)&&plannedWhole.every(x=>x.ndc.min[1]>-.94),"Expected original near-bottom frame and supplementary margin");
if(actualFile){
 let e;try{e=JSON.parse(fs.readFileSync(actualFile,"utf8"));}catch(err){errors.push("Cannot read actual JSON: "+err.message)}
 if(e){
  const expectedFiles=new Map();for(const m of modes){
   for(const v of broad)expectedFiles.set(m+"-metric-"+v+".png",{mode:m,view:v});
   for(const v of macros)expectedFiles.set(m+"-macro-"+v+".png",{mode:m,view:v});
   for(const [suffix,view] of [["stage-open","stage"],["coupon-with-aid","coupon"],["coupon-held","coupon"],["dark-whole","broadWhole"]])expectedFiles.set(m+"-"+suffix+".png",{mode:m,view});
  }
  expectedFiles.set("refined-console-prediction.png",{mode:"refined",view:"console"});
  const map=new Map((e.captures??[]).map(c=>[c.file,c]));
  require(e.pass===true,"Actual exterior harness not fully passed");
  require(!e.pageErrors?.length&&!e.consoleErrors?.length,"Actual page/console errors");
  require(e.captures?.length===59&&map.size===59,"Expected 55 metric and 4 distinct narrow actual PNG");
  require(e.cameraComparisons?.length===36&&e.cameraComparisons.every(x=>Object.values(x.residuals).every(v=>v<=1e-12)),"Exact 36 independent pair camera receipts");
  require(e.renderer?.version?.includes("WebGL 2")&&!!e.renderer?.renderer&&!!e.renderer?.vendor,"Observed renderer fields absent");
  let body=null;
  const rect={left:0,top:0,right:1600,bottom:1200,width:1600,height:1200,docLeft:0,docTop:0,docRight:1600,docBottom:1200};
  function validLayout(d){return !!d&&Object.entries(rect).every(([k,v])=>d.canvas?.[k]===v)&&eq(d.client??[],[1600,1200],0)&&eq(d.backing??[],[1600,1200],0)&&JSON.stringify(d.computed)===JSON.stringify(["1600px","1200px"])&&d.dpr===1&&eq(d.scroll??[],[0,0],0)&&d.hits?.length===9&&d.hits.every(x=>x.owned&&x.id==="instrument")&&d.adjacent?.length>=10&&d.adjacent.every(x=>!x.overlap);}
  for(const [name,expectedFile] of expectedFiles){
   const c=map.get(name);if(!c){errors.push("Missing actual metric capture "+name);continue}
   try{
    const v=c.camera.view;require(v===expectedFile.view&&c.mode===expectedFile.mode,"Capture identity mismatch "+name);
    const expected=expectedCamera(v),g=geometry(c.mode,c.raw===null?initial:JSON.parse(c.raw).state),p=project(g,c.camera),pExpected=project(g,expected);
    const whole=broad.includes(v),srcBody=g.coupon.getWorldPosition(new T.Vector3()).toArray();
    body??=c.body;
    require(c.body===body&&eq(c.bodyPosition,srcBody),"Same body/canonical pose mismatch "+name);
    require(c.width===1600&&c.height===1200&&validLayout(c.layoutBefore)&&validLayout(c.layoutAfter)&&eq(c.camera.drawingBuffer,[1600,1200],0),"Integral owned actual canvas mismatch "+name);
    require(eq(c.camera.position,expected.position)&&eq(c.camera.target,expected.target)&&eq(c.camera.projection,expected.projection,1e-11)&&eq(c.camera.worldInverse,expected.worldInverse,1e-11)&&c.camera.zoom===1,"Actual intended camera matrix mismatch "+name);
    require(eq([c.camera.left,c.camera.right,c.camera.top,c.camera.bottom],[expected.left,expected.right,expected.top,expected.bottom],1e-11),"Actual common orthographic span mismatch "+name);
    require(eq(p.min,pExpected.min,1e-10)&&eq(p.max,pExpected.max,1e-10) ,"Actual vs planned geometry projection mismatch "+name);
    // Macro cameras deliberately inspect a bounded surface: the surrounding
    // full instrument can be outside the frame/near plane. Full broad poses
    // alone have the mandatory complete-body XY and depth-range constraint.
    if(whole)require(!p.clipsXY&&p.depthInRange,"Actual full instrument clipped "+name);
    require(c.camera.sceneBackground===(name.includes("dark-whole")?"262725":"e7e0d4"),"Actual scene theme mismatch "+name);
    const image=fs.readFileSync(path.join(path.dirname(fs.realpathSync(actualFile)),name));
    require(hash(image)===c.sha256,"Actual image bytes hash mismatch "+name);
    const labels=c.labels??[];
    if(c.mode==="refined"&&name.includes("-macro-")){
     const expectedLegend={cabinet:["HEIDELBERG INSTRUMENTS","MLA 150"],panel:["EMO","LIGHT","WINDOW"],service:["TEMP","RESET"],chiller:["CHILLER"]}[v]??[];
     for(const legend of expectedLegend){const x=labels.filter(o=>o.legend===legend);require(x.length===1&&x[0].inside&&x[0].inkHeightPx>=14,"Projected actual legend unreadable "+name+"/"+legend);}
    }
    if(c.mode!=="source"&&v==="panel"){
     const teaching=labels.filter(x=>x.name.startsWith("authored_teaching_label_"));
     require(teaching.length===4&&teaching.every(x=>x.inside&&x.inkHeightPx>=14),"Teaching projected ink unreadable "+name);
    }
    actual.push({name,mode:c.mode,view:v,wholeModel:whole,actualCamera:c.camera,actualNdc:p,plannedNdc:pExpected,body:c.body,bodyPosition:c.bodyPosition,sha256:c.sha256,labels});
   }catch(err){errors.push(name+": "+err.message)}
  }
  for(const name of ["narrow-source.png","narrow-prior.png","narrow-refined.png","narrow-recovered.png"])require(map.has(name),"Missing actual narrow capture "+name);
  require(actual.length===55,"Expected 55 metric captures");
  for(const row of e.inputs??[]){
   if(row.kind==="canvas")require(row.owner?.inside&&row.owner?.canvas&&row.events?.length===2&&row.events[0].type==="pointerdown"&&row.events[1].type==="pointerup"&&row.events.every(x=>x.trusted&&x.target&&x.primary&&x.pointerType==="mouse"),"Unproven actual canvas input "+row.name);
   else if(row.kind==="button")require(row.events?.length===1&&row.events[0].trusted&&row.events[0].target,"Unproven actual native button "+row.selector);
   else require(false,"Unknown input witness kind");
  }
  const canvas=(e.inputs??[]).filter(x=>x.kind==="canvas");require(canvas.length===18,"Expected 18 real source/static canvas clicks");
  for(const name of ["source model inspection-only physical hit","real same-body motion in progress","same physical source coupon mounted","exact ideal default commanded raster; same material R0","same source coupon returned using visible off-center face","real native dark theme from restored normal layout","exact metric fixture removed, normal layout restored","narrow real touch same-body full handling"])
   require(e.actions?.some(x=>x.step===name),"Missing actual interaction "+name);
  for(const name of ["fascia","rear","operatorTrim","temperature","workstation","chiller"])
   require(e.actions?.some(x=>x.step==="refined static first-hit refusal "+name),"Missing static first hit "+name);
 }
}
const result={source:{modelSha256:hash(source),compressedSha256:hash(stored),decodedSha256:hash(installed)},coordinate:"original local meters, Y up; common horizontal 3.30m and 3.55m same overview pose",planned,actual,errors,pass:errors.length===0};
fs.writeFileSync(out,JSON.stringify(result,null,2)+"\n");console.log(JSON.stringify({pass:result.pass,planned:planned.length,actual:actual.length,originalOverview:plannedBroad.map(x=>x.ndc),wholeOverview:plannedWhole.map(x=>x.ndc),errors}));
if(!result.pass)process.exitCode=1;
