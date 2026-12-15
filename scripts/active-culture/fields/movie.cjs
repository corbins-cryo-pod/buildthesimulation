// Render identical geometry and events with the same code as the site.
const fs=require('node:fs'), cp=require('node:child_process'), {once}=require('node:events');
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const base='public/models/cortex/validation/culture/';
const D=JSON.parse(fs.readFileSync(base+'fields/results.json'));
const reach=JSON.parse(fs.readFileSync(base+'reach/study.json'));
D.shanks=reach.layout;
for(const [i,c] of D.cultures.entries()){
  const {xyz,omitted}=reach.cultures[i];Object.assign(c,{xyz,omitted});
}
const [out,clip]=process.argv.slice(2);
fs.mkdirSync(out,{recursive:true});
const canvas=createCanvas(1080,1350);
for(const row of fs.readFileSync(base+'replay/fonts.css','utf8').split('\n')){
  const match=row.match(/font-family:(\w+);.*?base64,([a-zA-Z0-9+/=]+)/);
  if(!match)continue;
  const ttf=cp.execFileSync('python',['-c','import sys,io,fontTools.ttLib as f;t=f.TTFont(io.BytesIO(sys.stdin.buffer.read()));t.flavor=None;t.save(sys.stdout.buffer)'],{input:Buffer.from(match[2],'base64')});
  GlobalFonts.register(ttf,match[1]);
}
async function render(){
 const {paint}=await import('../../../'+base+'fields/model.js');
 if(clip==='preview'){
  D.cultures=D.cultures.filter(c=>c.focus);
  for(let i=0;i<D.cultures.length;i++)for(const [m,p]of [[0,0],[0,1],[0,2],[0,3],[1,0],[1,2],[1,3],[1,4],[2,1],[2,4]]){
    if(!m&&!D.cultures[i].designs[['plane','shank','virtual','lattice'][p]])continue;
    if(m===1&&!D.cultures[i].focus||m===2&&(!D.remote||i))continue;
    paint(canvas,D,i,m,p,.96);
    fs.writeFileSync(out+'/x'+i+m+p+'.jpg',canvas.toBuffer('image/jpeg',94));
  }
  return;
 }
 const fps=18;
 const proc=cp.spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-c:v','libx264','-threads','2','-vf','scale=864:1080:in_range=full:out_range=tv','-pix_fmt','yuv420p','-preset','fast','-crf','19','-movflags','+faststart',out+'/'+clip+'.mp4'],{stdio:['pipe','inherit','inherit']});
 const modes=clip==='The-Ideal-Focus'?[[1,0,5],[1,1,5],[1,2,5],[1,3,6],[1,4,6]]:
 [[0,0,5],[0,1,5],[0,2,5],[0,3,5],[2,0,3],[2,1,3],[2,2,3],[2,3,3],[2,4,3],[2,5,3]];
 for(const [m,p,d]of modes)for(let j=0;j<d*fps;j++){
    paint(canvas,D,0,m,p,j/(d*fps-1));
    if(!proc.stdin.write(canvas.toBuffer('image/jpeg',96)))await once(proc.stdin,'drain');
 }
 proc.stdin.end();const [code]=await once(proc,'close');if(code!==0)throw Error('FFmpeg failed');
}
render().catch(e=>{console.error(e);process.exitCode=1});
