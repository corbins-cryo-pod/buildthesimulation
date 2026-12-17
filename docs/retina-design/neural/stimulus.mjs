// Display derivatives only. The numerical solve always uses raw RGB24.
import {fileURLToPath,pathToFileURL} from 'node:url'
import path from 'node:path'
import {existsSync,readFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const here=path.dirname(fileURLToPath(import.meta.url))
const root=path.dirname(here)
const modules=existsSync(path.join(root,'build/array.mjs'))?path.join(root,'build'):path.resolve(root,'../../public/assets/retina-design/v1')
const web=process.argv[2]||path.join(here,'web')
mkdirSync(web,{recursive:true})
const A=await import(pathToFileURL(path.join(modules,'array.mjs')))
const input=readFileSync(path.join(root,'work/approach.rgb'))
const area=A.N*A.N
if (input.length!==75*3*area)throw Error('Expected 75 frames')
function exportImage(pix,input,options,name){
 const args=['-loglevel','error','-threads','1','-f','rawvideo','-pixel_format',pix,'-video_size',A.N+'x'+A.N,'-framerate','25','-i','pipe:0',
             '-filter_threads','1','-vf','tile=15x5','-frames:v','1',...options,'-threads','1','-y',path.join(web,name)]
 execFileSync('ffmpeg',args,{input})
}
const mask=Buffer.alloc(75*area)
for(let f=0;f<75;f++){
 const L=A.luminance(input.subarray(f*3*area,(f+1)*3*area),3)
 for(let k=0;k<area;k++) mask[f*area+k]=L[k]>=1/3 ?255:0
}
exportImage('gray',mask,['-c:v','png','-compression_level','9'],'mask.png')
exportImage('rgb24',input,['-c:v','libwebp','-quality','90'],'approach.webp')
