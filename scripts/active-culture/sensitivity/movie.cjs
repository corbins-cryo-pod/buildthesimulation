// Render identical geometry and events with the same code as the site.
const fs=require('node:fs'), cp=require('node:child_process'), {once}=require('node:events');
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const base='public/models/cortex/validation/culture/';
const D=JSON.parse(fs.readFileSync(process.argv[4]||base+'sensitivity/results.json'));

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
 const {paint}=await import('../../../'+base+'sensitivity/view.js');
 const cells=[[1,9,'base'],[0,12,'base'],[0,10,'off'],[0,10,'mixed'],[1,9,'mixed']];
 const study=[[3,9],[2,8],[4,9],[5,9],[6,8],[7,8],[8,9],[9,8]];
 const modes=clip==='Fifth-Group'?cells:study;
 if(clip==='preview'){
   for(const [mode,d,example]of [...cells,...study]){
    paint(canvas,D,{mode,example,f:mode===0?.39:mode===1?.81:1});
    fs.writeFileSync(out+'/sensitivity'+mode+(example||'')+'.jpg',canvas.toBuffer('image/jpeg',96));
   }
   return;
 }
 const fps=15;
 const proc=cp.spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-c:v','libx264','-threads','2','-vf','scale=864:1080:in_range=full:out_range=tv','-pix_fmt','yuv420p','-preset','fast','-crf','19','-movflags','+faststart',out+'/'+clip+'.mp4'],{stdio:['pipe','inherit','inherit']});
 for(const [mode,d,example]of modes)for(let j=0;j<d*fps;j++){
    paint(canvas,D,{mode,example,f:Math.min(1,j/(d*fps*.80))});
    if(!proc.stdin.write(canvas.toBuffer('image/jpeg',96)))await once(proc.stdin,'drain');
 }
 proc.stdin.end();const [code]=await once(proc,'close');if(code!==0)throw Error('FFmpeg failed');
}
render().catch(e=>{console.error(e);process.exitCode=1});
