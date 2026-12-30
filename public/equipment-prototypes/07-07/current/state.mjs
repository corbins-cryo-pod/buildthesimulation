// Immutable input-only record for the exact original disconnected geometric badge board.
// All source model and count algorithm bytes are independently verified; no image import,
// physical specimen, actual instrument control, clinical result or calibrated volume.
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const req=(v,m)=>{if(!v)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const SOURCE=freeze({model:"324c4b345ddef98680a934a7406be8793ab072926e717f954bba395fdef5b1cd",solver:"c5591be58e36e1a237c82d7e2e5245c2bf5ad517a857972a45633c7c97609a97",example:"938a200a30ec233a3aedb9c4e22daf0706a0818e62fd34798d2af316d6c4317e",descriptor:"31eb8e336cb6df67bfa7cadfd736dbc6d17b1a5b10a06980c2142e85eab99bab",history:"524b1b2a0e834bf429c62fbe111285935b9ec736a1be4fc6d7ee7ede729b03f5",historyDecoded:"135154eaa94a6f294854b02d4e91473fcaf0900e5847b219949870997df8c49e"});
export const SCHEMA="bts.countess.documentary-badge-journal.v1",ID="07-07.DISCONNECTED.BADGE-BOARD",JOURNAL_MAX=128,RAW_MAX=65536;
export const IDS=freeze(["A","B","C","D"]),CARDS=freeze(["isolated","touching"]);
// The private positions in the exact original source are independently
// witnessed against its public count().image for both cards, pixel by pixel.
export const CENTERS=freeze({isolated:[[8,6],[28,6],[8,19],[29,20]],touching:[[8,6],[13,6],[8,19],[29,20]]});
export const TILE_NAMES=freeze(["Offline_badge_tile_square.001","Offline_badge_tile_square.003","Offline_badge_tile_square","Offline_badge_tile_square.002"]);
export const COLORS=freeze([[38,35,30],[215,185,130],[108,166,157],[169,144,201],[211,136,115]]);
export const terminal=s=>!!s&&CARDS.includes(s.card)&&Number.isSafeInteger(s.revision)&&s.revision>=0&&s.revision<=JOURNAL_MAX;
export function centerPose(card,index){req(CARDS.includes(card)&&Number.isInteger(index)&&index>=0&&index<4,"Invalid geometric tile identity");const [x,y]=CENTERS[card][index];return [.254+(x+2.5-24)*.003,.0618,.045+(y+2.5-16)*.003]}
function witness(M,state){
 const q=M.count(state),r=M.report(state),pix=new Uint8Array(48*32);req(q.image instanceof Uint8Array&&q.labels instanceof Uint8Array&&q.image.length===1536&&q.labels.length===1536,"Original badge raster differs");
 const groups=CENTERS[state.card].map(([x,y],i)=>{for(let dy=0;dy<5;dy++)for(let dx=0;dx<5;dx++)pix[(y+dy)*48+x+dx]=1;
 const group=q.labels[(y+2)*48+x+2];req(group>0&&group<=4&&Array.from({length:25},(_,k)=>q.labels[(y+Math.floor(k/5))*48+x+k%5]).every(v=>v===group),"Original fixed badge label differs");return {id:IDS[i],sourceNode:TILE_NAMES[i],group,pixels:25,centerM:centerPose(state.card,i)}});
 req(pix.every((v,i)=>v===q.image[i]),"Original fixed badge positions disagree with raster");
 const expected=state.card==="isolated"?[25,25,25,25]:[50,25,25];req(eq(q.areas,expected)&&eq(r.groupPixels,expected)&&r.foregroundPixels===100&&r.authoredSquares===4&&r.connectedGroups===expected.length&&r.deviceConnection===false,"Original badge group witness differs");
 return {r,groups,image:q.image,labels:q.labels};
}
export function makeStation(M,reference,descriptor){
 req(M.width===48&&M.height===32&&eq(M.initial(),{card:"isolated",revision:0})&&eq(Object.keys(M.picks),["Offline_count_plate"])&&descriptor.deviceActions===0&&descriptor.offlineCardOnly===true&&eq(descriptor.modelCabinetM,[.24384,.23876,.171]),"Original board source or descriptor differs");
 const i=M.initial(),t=M.reduce(i,"next");witness(M,i);req(eq(witness(M,t).r,reference)&&t.card==="touching"&&t.revision===1,"Original archived witness differs");
 const make=()=>freeze({schema:SCHEMA,id:ID,source:SOURCE,state:M.initial(),journal:[]});
 function append(e,type,p=null){req(terminal(e.state)&&e.journal.length<JOURNAL_MAX,"Journal capacity or checkpoint invalid; explicit new input review available");
 req(type==="next"&&p===null||type==="card"&&CARDS.includes(p),"Only two fixed geometric cards are available");const next=M.reduce(e.state,type,p);
 req(next!==e.state&&next.revision===e.state.revision+1&&terminal(next),"Card unchanged");witness(M,next);
 return freeze({...e,state:next,journal:[...e.journal,{seq:e.journal.length+1,type,p}]})}
 function parse(raw){req(typeof raw==="string"&&raw.length<=RAW_MAX,"Bounded canonical input required");const x=JSON.parse(raw);req(x&&x.schema===SCHEMA&&x.id===ID&&Array.isArray(x.journal)&&x.journal.length<=JOURNAL_MAX,"Unknown portable badge session");let e=make();for(const j of x.journal){req(j&&j.seq===e.journal.length+1,"Invalid journal sequence");e=append(e,j.type,j.p)}req(JSON.stringify(e)===raw,"Exact canonical journal or source identity differs");return e}
 function derive(e){const x=witness(M,e.state);return freeze({schema:"bts.countess.offline-geometric-review-diagnostic.v1",source:SOURCE,reviewRevision:e.state.revision,card:e.state.card,originalReport:x.r,tiles:x.groups,coverage:{occupiedPixels:100,totalPixels:1536},unit:"raster pixels",flags:{actualInstrumentOperation:false,biologicalSpecimen:false,clinicalMeasurement:false,volumeCalibration:false,viability:false,cellCounting:false,realImageAcquisition:false,physicalClearance:false}})}
 function pattern(e){const q=witness(M,e.state);return {image:q.image.slice(),labels:q.labels.slice()}}
 return Object.freeze({make,append,parse,derive,pattern,canAct(e,t,p=null){try{append(e,t,p);return true}catch{return false}}})
}
