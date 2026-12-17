// Supply extracellular forcing at every node in the independent cable check.
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path')
const F=require('./fields.js'), [dir,source,out]=process.argv.slice(2)
function graph(dir){
  if(fs.existsSync(path.join(dir,'graph.json')))return JSON.parse(fs.readFileSync(path.join(dir,'graph.json')))
  const {graph:g}=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')))
  const parts=Array.from({length:g.chunks},(_,i)=>fs.readFileSync(path.join(dir,g.file+'-'+i+'.bin')))
  return JSON.parse(zlib.gunzipSync(Buffer.concat(parts)))
}
const G=graph(dir),T=JSON.parse(fs.readFileSync(source)),data=[]
const file=path.join(__dirname,'table.bin')
const table=zlib.gunzipSync(fs.existsSync(file)?fs.readFileSync(file):
  Buffer.concat([0,1,2,3,4].map(i=>fs.readFileSync(file+'.'+i))))
F.install(new Uint16Array(table.buffer,table.byteOffset,table.byteLength/2))
for(const options of [{mode:'argus'},{mode:'prima'},{mode:'supra'},{mode:'argus',gap:5,x:265,y:27},
 {mode:'prima',gap:5,x:294,y:4},{mode:'prima',pattern:'cluster'},{mode:'argus',pattern:'cluster'}]){
  const s=F.solve(G,options)
  const width=s.options.width
  const times=[...new Set([.005,.01,.02,.05,.125,.25,.4,.45,width,width+.005,width+.1,width*2,width*2+.05,
     ...s.breakpoints,.8,1.25,2,4,8,12,17,20,40,75,100].filter(x=>x>0))].sort((a,b)=>a-b)
  const items={}
  for(const [i,tree]of Object.entries(T)){
    const voltage=tree.x.map(pt=>s.point(...pt).mv)
    const estimated=times.map(t=>s.cell(Number(i),t).electric)
    items[i]={voltage,estimated,dc:s.base.drive[i]}
  }
  data.push({options:s.options,circuit:s.circuit,times,items})
}
fs.writeFileSync(out,JSON.stringify(data))
