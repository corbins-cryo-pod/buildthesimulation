// Virtual status summary for the source-documented 20-character × 4-row
// Digital Control LCD. It is not a clone of the manufacturer's firmware.
// Build the physical dot pixels without a DOM or a canvas; the host
// supplies its own Three namespace.
import {searchHeight,panelOf,activeChannel,toolLiftedOf} from './device.mjs';
const GLYPHS=Object.freeze({"0":["01110","10001","10011","10101","11001","10001","01110"],"1":["00100","01100","00100","00100","00100","00100","01110"],"2":["01110","10001","00001","00010","00100","01000","11111"],"3":["11110","00001","00001","01110","00001","00001","11110"],"4":["00010","00110","01010","10010","11111","00010","00010"],"5":["11111","10000","10000","11110","00001","00001","11110"],"6":["01110","10000","10000","11110","10001","10001","01110"],"7":["11111","00001","00010","00100","01000","01000","01000"],"8":["01110","10001","10001","01110","10001","10001","01110"],"9":["01110","10001","10001","01111","00001","00001","01110"],"A":["01110","10001","10001","11111","10001","10001","10001"],"B":["11110","10001","10001","11110","10001","10001","11110"],"C":["01111","10000","10000","10000","10000","10000","01111"],"D":["11110","10001","10001","10001","10001","10001","11110"],"E":["11111","10000","10000","11110","10000","10000","11111"],"F":["11111","10000","10000","11110","10000","10000","10000"],"G":["01111","10000","10000","10111","10001","10001","01111"],"H":["10001","10001","10001","11111","10001","10001","10001"],"I":["11111","00100","00100","00100","00100","00100","11111"],"J":["00111","00010","00010","00010","10010","10010","01100"],"K":["10001","10010","10100","11000","10100","10010","10001"],"L":["10000","10000","10000","10000","10000","10000","11111"],"M":["10001","11011","10101","10101","10001","10001","10001"],"N":["10001","11001","10101","10011","10001","10001","10001"],"O":["01110","10001","10001","10001","10001","10001","01110"],"P":["11110","10001","10001","11110","10000","10000","10000"],"Q":["01110","10001","10001","10001","10101","10010","01101"],"R":["11110","10001","10001","11110","10100","10010","10001"],"S":["01111","10000","10000","01110","00001","00001","11110"],"T":["11111","00100","00100","00100","00100","00100","00100"],"U":["10001","10001","10001","10001","10001","10001","01110"],"V":["10001","10001","10001","10001","10001","01010","00100"],"W":["10001","10001","10001","10101","10101","11011","10001"],"X":["10001","10001","01010","00100","01010","10001","10001"],"Y":["10001","10001","01010","00100","00100","00100","00100"],"Z":["11111","00001","00010","00100","01000","10000","11111"],"-":["00000","00000","00000","11111","00000","00000","00000"]," ":["00000","00000","00000","00000","00000","00000","00000"],"~":["00000","00000","01001","10110","00000","00000","00000"],".":["00000","00000","00000","00000","00000","00110","00110"],"?":["01110","10001","00001","00010","00100","00000","00100"]});
export const LCD_COLUMNS=20,LCD_ROWS=4;
const PITCH_X=6,PITCH_Y=9,PAD=2,RES=4;
const WIDTH=(LCD_COLUMNS*PITCH_X+2*PAD)*RES,HEIGHT=(LCD_ROWS*PITCH_Y+2*PAD)*RES;
const row=text=>String(text).toUpperCase().slice(0,LCD_COLUMNS).padEnd(LCD_COLUMNS,' ');
export function lcdRows(s){
 if(!s.power)return Array.from({length:LCD_ROWS},()=>row(''));
 const panel=panelOf(s),channel='B'+(activeChannel(s)+1),mode=panel.mode==='manual'?'MANUAL Z':'SEMI AUTO';
 const phase={reset:'RESET '+(panel.resetHigh?'HIGH':'LOW'),search1:'SEARCH1',loop:'LOOP',search2:'SEARCH2',manualApproach1:'MANUAL 1',manualApproach2:'MANUAL 2',manualContact1:'TOUCH 1',manualContact2:'TOUCH 2'}[s.phase]??'UNKNOWN';
 const bottom=toolLiftedOf(s)?'TOOL PROTECTED':panel.stitchPending?'STITCH? ENTER OR ESC':panel.stitchCount?'STITCH '+panel.stitchCount+'  NO RUN':phase.padEnd(10,' ')+' R'+String(s.assembly.revision).slice(-8);
 const setting=(name,value)=>name+' '+String(value).padStart(8,' ')+' UM';
 return [row(channel+'  '+mode+'  SIM'),row(setting('SEARCH',searchHeight(s))),
   row(setting('LOOP  ',s.apex)),row(bottom)];
}
export function lcdDisplay(T,parent){
 if(!parent?.isObject3D)throw Error('Missing 4523D Digital Control display.');
 const data=new Uint8Array(WIDTH*HEIGHT*4),texture=new T.DataTexture(data,WIDTH,HEIGHT,T.RGBAFormat);
 texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.NearestFilter;texture.minFilter=T.NearestFilter;
 const material=new T.MeshBasicMaterial({map:texture,toneMapped:false});
 // Existing authored LCD glass is 87×29 mm. The active window is inset
 // 1 mm along each edge and sits in front of the old static model lettering.
 const mesh=new T.Mesh(new T.PlaneGeometry(.085,.027),material);
 mesh.name='20 × 4 virtual LCD active pixels';mesh.position.set(0,-.001,.00785);parent.add(mesh);
 let key='',rows=lcdRows({power:false});
 function paint(s){
  const next=lcdRows(s),k=JSON.stringify([s.power,next]);if(k===key)return;key=k;rows=next;
  const bg=s.power?[151,174,113,255]:[43,54,37,255],fg=[27,46,22,255];
  for(let i=0;i<data.length;i+=4)data.set(bg,i);
  if(s.power)for(let r=0;r<LCD_ROWS;r++)for(let c=0;c<LCD_COLUMNS;c++){
   const bitmap=GLYPHS[rows[r][c]]??GLYPHS['?'];
   for(let y=0;y<7;y++)for(let x=0;x<5;x++)if(bitmap[y][x]==='1'){
    const px=(PAD+c*PITCH_X+x)*RES,py=(PAD+r*PITCH_Y+y)*RES;
    // Physically separated dark liquid-crystal dots, 3×3 inside a 4×4 cell.
    for(let yy=0;yy<3;yy++)for(let xx=0;xx<3;xx++)data.set(fg,4*((HEIGHT-1-(py+yy))*WIDTH+px+xx));
   }
  }
  texture.needsUpdate=true;
 }
 paint({power:false});
 return {mesh,texture,paint,rows:()=>[...rows],dispose(){mesh.removeFromParent();mesh.geometry.dispose();material.dispose();texture.dispose();}};
}

export function buttonLegend(T,lines){
 const cols=6,w=cols*6*3,h=2*8*3,data=new Uint8Array(w*h*4);
 const ink=[235,231,218,255];
 for(let r=0;r<lines.length&&r<2;r++){
  const value=String(lines[r]).toUpperCase().slice(0,cols),x0=Math.floor((w-value.length*18)/2),y0=(lines.length===1?9:1)+r*24;
  for(let c=0;c<value.length;c++){
   const bitmap=GLYPHS[value[c]]??GLYPHS['?'];
   for(let y=0;y<7;y++)for(let x=0;x<5;x++)if(bitmap[y][x]==='1'){
    const px=x0+(c*6+x)*3,py=y0+y*3;
    for(let yy=0;yy<2;yy++)for(let xx=0;xx<2;xx++){const ix=px+xx,iy=py+yy;
     if(ix>=0&&ix<w&&iy>=0&&iy<h)data.set(ink,4*((h-1-iy)*w+ix));}
   }
  }
 }
 const texture=new T.DataTexture(data,w,h,T.RGBAFormat);texture.colorSpace=T.SRGBColorSpace;
 texture.magFilter=T.NearestFilter;texture.minFilter=T.NearestFilter;texture.needsUpdate=true;
 return texture;
}
