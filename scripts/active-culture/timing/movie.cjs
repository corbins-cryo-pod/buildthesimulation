// Render identical geometry and events with the same code as the site.
const fs=require('node:fs'), cp=require('node:child_process'), {once}=require('node:events');
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const base='public/models/cortex/validation/culture/';
const D=JSON.parse(fs.readFileSync(process.argv[4]||base+'timing/A.json'));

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
 const {paint}=await import('../../../'+base+'timing/view.js');
 const {readCulture}=await import('../../../'+base+'timing/model.js');
 readCulture(D);
 const modes=[[0,'fixed_1000_1_100',6],[0,'fixed_1000_4_100',6],[0,'joint_1000_4_100',6],[2,'guard_1000_4_100',5],[0,'guard_1000_4_100',7],[1,'guard_1000_4_100',6],[0,'guard_5000_5_100',6],[0,'offguard_5000_5_100',6],[3,'guard_1000_4_100',7],[3,'guard_5000_5_100',7]];
 if(clip==='preview'){for(const [i,[view,key]]of modes.entries()){if(!D.byKey[key])continue;paint(canvas,D,{view,key,f:1});fs.writeFileSync(out+'/time'+i+'.jpg',canvas.toBuffer('image/jpeg',96))}return}
 const fps=18;
 const proc=cp.spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-c:v','libx264','-threads','2','-vf','scale=864:1080:in_range=full:out_range=tv','-pix_fmt','yuv420p','-preset','fast','-crf','19','-movflags','+faststart',out+'/'+clip+'.mp4'],{stdio:['pipe','inherit','inherit']});
 for(const [view,key,d]of modes)for(let j=0;j<d*fps;j++){
    paint(canvas,D,{view,key,f:Math.min(1,Math.pow(j/(d*fps*.78),1.65))});
    if(!proc.stdin.write(canvas.toBuffer('image/jpeg',96)))await once(proc.stdin,'drain');
 }
 proc.stdin.end();const [code]=await once(proc,'close');if(code!==0)throw Error('FFmpeg failed');
}
render().catch(e=>{console.error(e);process.exitCode=1});
