// Run from the repository root. Uses the same renderer and data as the lab.
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const fs=require('fs'),{spawn}=require('child_process'),{once}=require('events');
const [output,fonts]=process.argv.slice(2);
const fontDir=fonts||'/usr/share/fonts/truetype/artifacts';
for(const [file,alias] of [['dm-sans/DMSans_400Regular.ttf','Lab'],['dm-sans/DMSans_700Bold.ttf','Bold'],['dm-mono/DMMono_400Regular.ttf','Mono']])GlobalFonts.registerFromPath(fontDir+'/'+file,alias);
const W=1440,H=1080,fps=24,cv=createCanvas(W,H),c=cv.getContext('2d');
const panel=createCanvas(1320,704),p=panel.getContext('2d');
const base='public/models/cortex/validation/',dir=base+'culture/excitability/';
const json=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const study=json(dir+'results.json');
const mint='#80efd2',yellow='#ffd082',ink='#f7f2e5',gray='#b2cbd2',orange='#ff9982';
function text(s,x,y,size,color,font='Lab',align='left'){
  c.fillStyle=color;c.font=size+'px '+font;c.textAlign=align;
  const w=c.measureText(s).width;
  if((align==='left'&&w+x>W-30)||(align==='right'&&x-w<30))throw Error(s+' overflow '+w);
  c.fillText(s,x,y);
}
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
const chapters=[
  [58,9,'Can the model sustain firing?','The cell fired 12 times. The fitted cable fired 13 times.','Its first spike arrived 45 ms early. Only two spikes aligned within 5 ms.'],
  [54,7,'Two spikes, both late','This second 120 pA trial was set aside during fitting.','The fitted model started 53 ms late and missed the second spike by 9 ms.'],
  [14,5,'The silent pulse','The original cable fired on a pulse that left the cell silent.','The fitted cable stayed quiet through the full scoring window.'],
  [12,5,'A stronger pulse','The cell and fitted cable both fired near 2.7 ms.','The original model fired at 1.08 ms. All three responses count as one spike.'],
  [0,7,'Counts improved. Timing still matters.']
];
(async()=>{
const {plot,unroll,windowFor}=await import('../../../'+dir+'plot.js');
const preview=output.endsWith('.png');
const encoder=preview?null:spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r',String(fps),'-i','-','-an','-vcodec','libx264','-threads','5','-pix_fmt','yuv420p','-crf','17','-preset','veryfast','-movflags','+faststart',output],{stdio:['pipe','inherit','inherit']});
for(const [i,[id,seconds,headline,line1,line2]] of chapters.entries()){
 const row=study.sweeps.find(r=>r.sweep===id);
 const waves=id&&unroll(row,json(base+'sweep-'+id+'.json'),json(dir+'wave-'+id+'.json'));
 const [a,b]=id?windowFor(row,'step'):[0,1];
 const frames=seconds*fps;
 for(let n=0;n<frames;n++){
  const progress=preview ? .82 :Math.min(1,Math.max(0,(n-8)/(frames-38)));
  box(0,0,W,H,'#07151b');box(0,0,W,6,mint);
  text('CRYSTAL PALACE    /    CELL VALIDATION     06 R',56,50,22,mint,'Mono');
  text(id?'TEST SWEEP '+id+'    /    0'+(i+1)+' OF 04':'WITHIN-CELL TEST',W-56,50,22,gray,'Mono','right');
  text(headline,54,122,56,ink,'Bold');
  if(id){
    plot(p,1320,704,row,waves,study.chosen,a+(b-a)*progress,'step',true);
    c.drawImage(panel,60,151);
    text(line1,57,919,34,ink,'Bold');text(line2,57,969,31,gray);
  }else{
    text('Four reserved sweeps from a single human neuron',58,192,32,gray);
    const cols=[86,708,1020,1320];
    box(56,237,1328,379,'#0d242c');
    for(const [j,r] of [['CABLE','EXACT COUNTS','COUNT MAE','±5 ms HITS'],['Original','1 of 4','3.75','1 of 15'],['Adaptation only','2 of 4','0.75','2 of 15'],['Fitted cable','3 of 4','0.25','3 of 15']].entries()){
      if(j)box(86,242+j*90,1268,1,'#365460');
      for(const [k,s] of r.entries())text(s,cols[k],300+j*90,j?37:23,[gray,orange,'#99ceff',yellow][j],j?'Bold':'Mono',k?'right':'left');
    }
    text('Mean absolute error (MAE) is measured in spikes per sweep.',58,671,28,gray);
    text('Only 3 of 15 recorded spikes had a prediction within 5 ms.',56,763,38,ink,'Bold');
    text('A close count can hide a large error in when a neuron fires.',58,820,32,mint);
    text('This test used current injected at one cell body.',58,910,30,gray);
    text('It cannot establish electrode selectivity in a network.',58,955,30,gray);
  }
  text('ALLEN CELL 571654895   /   SOMATIC CURRENT CLAMP',58,1040,21,gray,'Mono');
  text('BUILD THE SIMULATION',W-58,1040,21,mint,'Mono','right');
  if(preview){fs.writeFileSync(output.replace('.png','-'+i+'.png'),cv.toBuffer('image/png'));break}
  if(!encoder.stdin.write(cv.data()))await once(encoder.stdin,'drain');
 }
}
if(encoder){encoder.stdin.end();const [code]=await once(encoder,'close');if(code)throw Error('encoder exit '+code)}
})().catch(e=>{console.error(e);process.exit(1)});
