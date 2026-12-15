// npm install @napi-rs/canvas, pip install fonttools, and use FFmpeg on PATH.
const fs=require('node:fs'), cp=require('node:child_process'), {once}=require('node:events');
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const base='public/models/cortex/validation/culture/';
const D=JSON.parse(fs.readFileSync(base+'reach/study.json'));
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
 const {draw}=await import('../../../'+base+'reach/model.js');
 if(clip==='preview'){
  for(let i=0;i<3;i++)for(const [m,p]of [[0,2],[1,0],[2,0],[2,1],[3,0],[3,1]]){
    draw(canvas,D,i,m,p,.96);
    fs.writeFileSync(out+'/v'+i+m+p+'.jpg',canvas.toBuffer('image/jpeg',94));
  }
  return;
 }
 const fps=18;
 const proc=cp.spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-c:v','libx264','-threads','3','-pix_fmt','yuv420p','-preset','fast','-crf','17','-movflags','+faststart',out+'/'+clip+'.mp4'],{stdio:['pipe','inherit','inherit']});
 const modes=clip==='Neuron-Reach'?[[0,0,4],[0,1,4],[0,2,4],[1,0,7],[1,1,7]]:[[2,0,7],[2,1,7],[3,0,7],[3,1,6]];
 for(const [m,p,d] of modes){
  for(let j=0;j<d*fps;j++){
    draw(canvas,D,0,m,p,j/(d*fps-1));
    if(!proc.stdin.write(canvas.toBuffer('image/jpeg',96)))await once(proc.stdin,'drain');
  }
 }
 proc.stdin.end();
 const [code]=await once(proc,'close');if(code!==0)throw Error('FFmpeg failed');
}
render().catch(e=>{console.error(e);process.exitCode=1});
