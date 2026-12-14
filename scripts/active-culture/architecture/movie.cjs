// Render identical geometry and events with the same code as the site.
const fs=require('node:fs'), cp=require('node:child_process'), {once}=require('node:events');
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const base='public/models/cortex/validation/culture/';
const D=JSON.parse(fs.readFileSync(process.argv[4]||base+'architecture/study.json'));
const reach=JSON.parse(fs.readFileSync(base+'reach/study.json'));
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
 const {draw}=await import('../../../'+base+'architecture/view.js');
 const {connect}=await import('../../../'+base+'architecture/study.js');
 connect(D,reach);
 const modes=[['plane','layout',4],['shank','layout',4],['hybrid','layout',5],
  ['twin','detail',5],['twin','layout',5],['twin','eight',6],['twin','many',5,0],
  ['twin','many',5,1],['hybrid','many',5,1],['hybrid','many',5,3]];
 if(clip==='preview'){
   for(const [i,[key,view,d,wide]]of modes.entries()){
    draw(canvas,D,{key,view,wide,f:i===3?.48:i===5?.34:.93});
    fs.writeFileSync(out+'/arch'+i+'.jpg',canvas.toBuffer('image/jpeg',96));
   }
   return;
 }
 const fps=18;
 const proc=cp.spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-c:v','libx264','-threads','2','-vf','scale=864:1080:in_range=full:out_range=tv','-pix_fmt','yuv420p','-preset','fast','-crf','19','-movflags','+faststart',out+'/'+clip+'.mp4'],{stdio:['pipe','inherit','inherit']});
 for(const [key,view,d,wide]of modes)for(let j=0;j<d*fps;j++){
    draw(canvas,D,{key,view,wide,f:j/(d*fps-1)});
    if(!proc.stdin.write(canvas.toBuffer('image/jpeg',96)))await once(proc.stdin,'drain');
 }
 proc.stdin.end();const [code]=await once(proc,'close');if(code!==0)throw Error('FFmpeg failed');
}
render().catch(e=>{console.error(e);process.exitCode=1});
