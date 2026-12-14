// Render identical geometry and events with the same code as the site.
const fs=require('node:fs'), cp=require('node:child_process'), {once}=require('node:events');
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const base='public/models/cortex/validation/culture/';
const D=JSON.parse(fs.readFileSync(process.argv[4]||base+'order/results.json'));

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
 const {paint}=await import('../../../'+base+'order/view.js');
 const modes=[[0,9],[1,8],[6,9],[2,9],[3,7],[4,8],[7,10],[5,8],[8,10]];
 if(clip==='preview'){
   for(const [mode]of modes){
    if(mode===3&&!D.every(c=>c.cases.last350&&c.cases.last500))continue;
    if(mode===4&&!D.every(c=>c.single.length===10))continue;
    if((mode===5||mode===7)&&!D.every(c=>c.ribbons.length>=9))continue;
    if(mode===8&&!D.some(c=>c.ribbons.length>9))continue;
    paint(canvas,D,{mode,f:1,letter:mode===7?'Culture A':'Pooled'});fs.writeFileSync(out+'/order'+mode+'.jpg',canvas.toBuffer('image/jpeg',96));
   }
   return;
 }
 const fps=15;
 const proc=cp.spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-c:v','libx264','-threads','2','-vf','scale=864:1080:in_range=full:out_range=tv','-pix_fmt','yuv420p','-preset','fast','-crf','19','-movflags','+faststart',out+'/'+clip+'.mp4'],{stdio:['pipe','inherit','inherit']});
 for(const [mode,d]of modes)for(let j=0;j<d*fps;j++){
    paint(canvas,D,{mode,letter:mode===7?'Culture A':'Pooled',f:Math.min(1,j/(d*fps*.80))});
    if(!proc.stdin.write(canvas.toBuffer('image/jpeg',96)))await once(proc.stdin,'drain');
 }
 proc.stdin.end();const [code]=await once(proc,'close');if(code!==0)throw Error('FFmpeg failed');
}
render().catch(e=>{console.error(e);process.exitCode=1});
