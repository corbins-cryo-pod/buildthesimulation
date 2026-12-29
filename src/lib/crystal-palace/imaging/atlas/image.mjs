import {surfaceBuffer,stageCenter} from './geometry.mjs';
import {s,n,lut,porous,bell,box,mix} from './texture.mjs';

// Material profiles follow the reference exposure. Spatial frequencies are per µm.
// The input is the nearest physical face. The profiles never determine visibility.
export function renderAtlas(spec,p){
  const {sqrt,abs,max,min,floor,cos,sin,PI,round}=Math;
  const [cx,cy,cz]=stageCenter(p);
  const {w,h,span,sem=false,model=false,focus=0,na=.6,gain=1}=p;
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>12582912||!(span>0&&na>0))throw Error('Bad field');
  const {hit,depth,items,cam,rear,backZ}=surfaceBuffer(spec,p);
  const px=span/w,st=sin(p.tilt*PI/180),ct=max(.16,abs(cam[8])),det=p.detector===-1?-1:1;
  const fine=1-s(.015,.095,px),micro=1-s(.10,.35,px),aa=max(.014,.57*px/ct);
  const airy=.218*(p.wavelengthNm??550)*.001/na,offAxis=1/(1+6*st*st);
  const buf=new Float32Array(w*h*4),data=new Uint8ClampedArray(w*h*4);
  // One-sided gradients on silhouettes, symmetric gradients within a surface.
  function slope(k,l,r){
    const a=hit[l]===hit[k],b=hit[r]===hit[k];
    return a&&b?(depth[r]-depth[l])/(2*px):a?(depth[k]-depth[l])/px:b?(depth[r]-depth[k])/px:0;
  }
  const plane=spec.mergeCoplanar;
  function boundary(a,b,k){
    if(b===a)return false;
    if(!plane||b<0)return true;
    return items[(b/3)|0].faces[b%3]!==items[(a/3)|0].faces[a%3];
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i,q=4*k,code=hit[k],u=(i+.5-w/2)*px,v=(j+.5-h/2)*px;
    const z=code<0?-spec.dimensions.thickness-8:depth[k];
    const x=cx+cam[0]*u+cam[3]*v+cam[6]*z,y=cy+cam[1]*u+cam[4]*v+cam[7]*z;
    let r,g,bl;
    if(code<0){
      if(model){const t=1-.12*(u*u+v*v)/(span*span);r=t*214;g=t*211;bl=t*201}
      else{
        const m=8*n(x*.009,y*.009)+3.5*n(x*.023+36,y*.023)+1.7*n(x*.099,y*.099);
        if(sem)r=g=bl=57+m*.43;
        else{const stage=62+m+6*n(x*.25,y*.25)+10*n(.91*x,1.03*y)+7*n(2.3*x,2.3*y);
          r=stage*1.02;g=stage*.975;bl=stage+4}
      }
    }else{
      const item=items[(code/3)|0],mat=item.faces[code%3],o=mat.optical,shape=item.part.shape,film=item.part.surface;
      const L=i?k-1:k,R=i<w-1?k+1:k,U=j?k-w:k,D=j<h-1?k+w:k;
      const dx=slope(k,L,R),dy=slope(k,U,D),norm=1/sqrt(1+dx*dx+dy*dy);
      let rim=(boundary(code,hit[L])||boundary(code,hit[R])||boundary(code,hit[U])||boundary(code,hit[D]))?1:0;
      if(rim&&item.part.continuous){
        const same=t=>hit[t]===code||(hit[t]>=0&&items[Math.floor(hit[t]/3)].part===item.part&&abs(depth[k]-depth[t])<=px/ct+.001);
        if(same(L)&&same(R)&&same(U)&&same(D))rim=0;
      }
      if(spec.hasWindow){
      const edge=k2=>{const h2=hit[k2];return h2!==code&&(h2<0||!o.transmission||items[(h2/3)|0].faces[h2%3].id!==mat.id||abs(depth[k2]-z)>px*2)};
      rim=(edge(L)||edge(R)||edge(U)||edge(D))?1:0;
      }
      const side=(dx*det*.84+dy*.42)*norm;
      const light=max(0,norm*(.74+.52*dx+.41*dy));
      const a=x-item.at[0],b=y-item.at[1],c=cz+cam[2]*u+cam[5]*v+cam[8]*z-item.at[2],rot=item.rot;
      const X=rot[0]*a+rot[3]*b+rot[6]*c,Y=rot[1]*a+rot[4]*b+rot[7]*c,Z=rot[2]*a+rot[5]*b+rot[8]*c;
      const body=3.3*n(x*.031,y*.029)+2.3*n(x*.097+3.9,y*.109)+1.5*n(x*.39,y*.38);
      const rough=1.7*n(2.1*x,2.1*y)+2.1*n(6.41*x,6.8*y);
      if(model||o.profile==='plain'){
        const shine=powHighlight(dx,dy,norm,o.roughness);
        const grey=mat.sem.yield;
        const power=(model?201:215)*(.35+.8*light),specular=(.23+o.metal)*shine*96;
        r=o.rgb[0]*power+specular;g=o.rgb[1]*power+specular;bl=o.rgb[2]*power+specular;
        if(!model){
          if(sem)r=g=bl=grey+rough+body+29*(1-norm);
          else{
            r+=body;g+=body;bl+=body;
            // Optional thin transparent layer, weak first-order interference.
            // Only optical rays see buried material. No patterns added to SEM.
            if(o.filmUm&&o.index){
              const path=4*PI*o.filmUm*sqrt(o.index**2-1+norm*norm);
              r+=9*cos(path/.630);g+=9*cos(path/.550);bl+=9*cos(path/.455);
            }
          }
        }
      }else if(o.profile==='porous'&&o.grainUm>0){
        // Optional SEM-only statistical finish. Object space, fixed physical scale.
        const frequency=1/(18.6*o.grainUm),detail=1-s(.28,1.2,px/o.grainUm);
        if(sem)r=g=bl=mat.sem.yield+body+rough+18*st+(detail>0?porous(X*frequency+(item.obj.grainSeed??item.index)*.73,Y*frequency,detail):0);
        else{
          const diffuse=body+rough+6*n(X*3,Y*3);
          r=o.rgb[0]*210+diffuse;g=o.rgb[1]*210+diffuse;bl=o.rgb[2]*210+diffuse;
        }
      }else if(o.profile==='etched'){
        const d=shape.height-Z,f=d/shape.height,taper=s(-2,2,film.taper-Y);
        const line=.13*n(Y*1.1,52)+.05*n(Y*4.6,d*.5);
        const score=(8*n(Y*2.1,.085*d)+10*n(Y*5.3,d*.069)+5*n(9.3*Y,.31*d))*(.45+.55*s(4,13,d));
        const val=(sem?mat.sem.yield:67)+17*f-11*taper+6*n(Y*.045,d*.25)+score+(2.5*sin(20.3*d+n(Y*.45,4)*1.3)+3*n(3*Y,d*6))*micro
          +23*bell((d-6.1-line)/max(.14,px))+4*n(Y*.28,.3*d)+10*s(6.1+line,6.45+line,d)
          +34*bell((d-1.15)/max(.43,px))+35*bell(d/1.56)+30*bell((Z-.3)/max(.19,px))+17*bell((Y-film.taper+.2)/1.1)+27*bell(Y/1.6);
        if(sem)r=g=bl=val;else{r=val*.88;g=val*.82;bl=val*1.02}
      }else if(o.profile==='thinFilm'){
        // Short-range collection loss beside raised features. Apply it only
        // to the receiving film, with the relief read from the same depth pass.
        // Compensate for the base plane's projected slope.
        let deficit=0;
        if(px<.72){
          const reach=min(48,Math.ceil(1.15/px));
          const sx=-cam[2]/cam[8],sy=-cam[5]/cam[8];
          for(let step=1;step<=reach;step=step<4?step+1:Math.ceil(step*1.4)){
            const distance=step*px;
            let rise=0;
            if(i>=step)rise=max(rise,depth[k-step]-z+sx*distance);
            if(i+step<w)rise=max(rise,depth[k+step]-z-sx*distance);
            if(j>=step)rise=max(rise,depth[k-w*step]-z+sy*distance);
            if(j+step<h)rise=max(rise,depth[k+w*step]-z-sy*distance);
            if(rise>.055){deficit=s(.055,.17,rise)*bell((distance-.13)/.36);break}
          }
        }
        const edge=film.edge*min(1,Y/film.taper)-abs(X);
        const bevel=bell(edge/(.32+aa)),crest=bell(edge/(1.6+aa)),line=bell((edge-1.1)/(.16+aa));
        const first=film.first-film.row/2,limit=first+film.row*film.rows;
        const gx=abs(X-round(X/film.col)*film.col),gy=abs(Y-first-round((Y-first)/film.row)*film.row);
        const grid=s(first-1.2,first,Y)*s(limit+1,limit,Y)*s(film.edge-2.6,film.edge-3,abs(X))*
          (.74*bell(gx/(.25+aa))+.78*bell(gy/(.34+aa))+.22*bell((gy-.92)/(.12+aa)));
        const speck=n(X*1.6,Y*1.6)*.55+n(X*4,Y*4)*.35+n(X*.32,Y*.32)*.22;
        const fleck=45*s(.79,1.06,speck)+34*s(.87,1.06,-speck);
        if(sem)r=g=bl=mat.sem.yield+74*st+body+rough+det*st*13*X/film.edge+40*bevel-8*crest-11*line-6*grid-fleck-40*deficit;
        else{
          const phase=1.5*body/9+.45*sin(Y*.045)+.32*n(X*.18,Y*.18)+st*2+.02*X;
          const lamp=207+26*offAxis+body+rough-102*grid-81*bevel+16*crest-43*line-fleck-76*deficit;
          r=lamp+12*cos(phase+.16);g=lamp-5+15*sin(phase+.4)-34*grid;bl=lamp+19*cos(phase+1.2)+6+8*grid;
        }
      }else if(shape.type==='grooved'){
        const half=shape.size/2,outline=box(X,Y,half,half,shape.radius),ext=(shape.grooves-1)/2;
        const local=X-shape.spacing*max(-ext,min(ext,round(X/shape.spacing+ext)-ext));
        const irregular=(n(y*5,x*2)*.016+n(y*20,x*6)*.012)*micro;
        const d=box(local,Y,shape.slotWidth/2,shape.slotLength/2,.10)+irregular;
        const slot=s(.04+aa,-.04-aa,d),lip=bell((d-.093)/(.065+aa)),direction=det*(local>0?1:-1);
        const border=s(.51,.07,-outline);
        if(sem){
          const gran=fine>0?porous(x,y,fine):0;
          const paint=mat.sem.yield+22*st+body+(1-.3*slot)*(gran+5*n(4*x,4*y)+3*n(x,y))
            -slot*(123+8*direction)-20*bell(d/(.29+aa))+(52+direction*21)*lip;
          r=g=bl=mix(paint,219+13*n(x*3,y*3)+17*bell((outline+.14)/.08),border)+7*bell((outline+.14)/(.1+aa));
        }else{
          const texture=4*body+rough+13*n(x*3.9,y*4.1)+7*n(x*7.9,y*7.9);
          const pad=46+7*n(x*.069,y*.09)+.42*texture+20*lip-31*slot+58*border;
          r=pad+11+22*border;g=pad+1-7*border;bl=pad-4+26*border;
        }
      }else if(film?.type==='banded'){
        const path=abs(Y-164-5.7*round((Y-164)/5.7)),rib=bell(path/(.41+aa));
        if(sem)r=g=bl=mat.sem.yield-47+74*st+body+rough+4.2*n(x*2.9,y*3.3)-2.6*rib+(fine>0?porous(x,y,fine)*.82:0);
        else{const lamp=187+26*offAxis+body+rough;r=lamp-rib*98;g=lamp-rib*116-9;bl=lamp-rib*58+8}
      }else{
        if(sem)r=g=bl=mat.sem.yield+44*st+body;else{r=166+body;g=144+body;bl=180+body}
      }
      if(!model&&sem){
        // Detector on the left or right. Approximate line of sight from the
        // front depth surface at successively coarser intervals.
        let shadow=0;
        for(let t=1;t<=min(w,512);t*=2){
          const jx=i-t*det;
          if(jx<0||jx>=w)break;
          if(depth[k-t*det]-z>t*px*1.2){shadow=1;break}
        }
        const oriented=side+det*st*.84;
        const contrast=o.profile==='plain'?46:shape.type==='grooved'?10:6;
        r=g=bl=(r+oriented*contrast+rim*(shape.type==='grooved'?8:26))*(1-shadow*(o.profile==='plain'?.4:.12));
      }else if(rear&&rear[k]>=0&&o.transmission){
        const bg=items[Math.floor(rear[k]/3)].faces[rear[k]%3].optical.rgb;
        r=mix(r,220*bg[0],o.transmission);g=mix(g,220*bg[1],o.transmission);bl=mix(bl,220*bg[2],o.transmission);
      }
    }
    if(model){data[q]=r;data[q+1]=g;data[q+2]=bl;data[q+3]=255;continue}
    const through=spec.hasWindow&&rear&&rear[k]>=0&&code>=0&&items[(code/3)|0].faces[code%3].optical.transmission>.5;
    const dz=(through?backZ[k]:z)-focus,sigma=sem?sqrt(.008*.008+.000005*dz*dz):sqrt(airy*airy+.14*na*na*dz*dz);
    buf[q]=r;buf[q+1]=g;buf[q+2]=bl;buf[q+3]=min(.07*min(w,h),sigma/px);
  }
  if(model)return data;
    // Approximate the depth-dependent point spread function by interpolating
    // binomial-filtered image levels. Blur precedes shot and readout noise.
    const levels=[{pixels:buf,width:w,height:h}];
    let largest=0;
    for(let t=3;t<buf.length;t+=4)largest=max(largest,buf[t]);
    while(largest>.42 && levels.length<10){
      const {pixels:prev,width:pw,height:ph}=levels[levels.length-1];
      const width=(pw+1)>>1,height=(ph+1)>>1;
      const tmp=new Float32Array(width*ph*4),pixels=new Float32Array(width*height*4);
      for(let j=0;j<ph;j++)for(let i=0;i<width;i++){
        const a=(j*pw+i*2)*4,b=(j*width+i)*4;
        const l=i>0?a-4:a,r=2*i+1<pw?a+4:a,rr=2*i+2<pw?a+8:r;
        for(let c=0;c<3;c++)tmp[b+c]=(prev[l+c]+prev[rr+c]+3*(prev[a+c]+prev[r+c]))*.125;
      }
      const stride=width*4;
      for(let j=0;j<height;j++){
        const a=2*j*stride,l=j>0?a-stride:a,r=2*j+1<ph?a+stride:a,rr=2*j+2<ph?a+stride*2:r;
        for(let i=0;i<stride;i++)pixels[j*stride+i]=(tmp[l+i]+tmp[rr+i]+3*(tmp[a+i]+tmp[r+i]))*.125;
      }
      levels.push({pixels,width,height});
      largest/=2;
    }
    function read(i,j,level,c){
      const {pixels,width,height}=levels[level],scale=1/(1<<level);
      const x=max(0,min(width-1,(i+.5)*scale-.5)),y=max(0,min(height-1,(j+.5)*scale-.5));
      const ix=floor(x),iy=floor(y),u=x-ix,v=y-iy;
      const l=(ix+iy*width)*4+c,r=ix<width-1?l+4:l,b=iy<height-1?4*width:0;
      return mix(mix(pixels[l],pixels[r],u),mix(pixels[l+b],pixels[r+b],u),v);
    }
    for(let j=0;j<h;j++){
      const t=(j+.5)/h-.5;
      const line=sem?lut[(j*3857)&1048575]*1.4+n(j*.19,3)*.64:0;
      for(let i=0;i<w;i++){
        const k=(j*w+i)*4,u=(i+.5)/w-.5,dist=u*u+t*t;
        const sigma=buf[k+3],logR=max(0,Math.log2(sigma/.64));
        const l=min(levels.length-1,floor(logR)), m=min(levels.length-1,l+1);
        const f=l===0?s(.23,1.28,sigma):min(1,logR-l);
        const idx=(i+j*3089)&1048575;
        const noise=lut[idx]+lut[(idx+6191)&1048575]+lut[(idx+10103)&1048575];
        if(sem){
          let v=l?read(i,j,l,0):buf[k];
          if(f>0)v=mix(v,read(i,j,m,0),f);
          v=v*gain*(1-.068*dist-.034*t+.025*u);
          v+=line+noise*(2.65+.22*sqrt(max(0,v)))+1.5*lut[(idx-1)&1048575];
          data[k]=data[k+1]=data[k+2]=v;
        }else{
          const rho=p.eye?2*sqrt((u*w)**2+(t*h)**2)/min(w,h):0;
          const lamp=gain*(1-.37*dist-.33*dist*dist-.095*u-.047*t)*(1-.105*rho**4);
          const film=p.eye ? .042*bell((rho-.925)/.017):0;
          for(let c=0;c<3;c++){
            const x=i+(c-1)*u*2.9,y=j+(c-1)*t*2.9;
            const source=read(x,y,l,c);
            let v=mix(source,read(x,y,m,c),min(1,f*(1+.09*(1-c))));
            v*=lamp;
            const raw=v+noise*2.1+lut[(idx+c*9904)&1048575]*1.9;
            if(p.eye){
              const aperture=s(.971+c*.002,.939+c*.002,rho);
              data[k+c]=mix(6+.5*noise,raw+film*180,aperture)+4*bell((rho-.972)/.005);
            }else data[k+c]=raw;
          }
        }
        data[k+3]=255;
      }
    }
    return data;
  }

function powHighlight(x,y,norm,roughness){
  return Math.pow(Math.max(0,norm*(.933+.30*x+.198*y)),8+64*(1-roughness));
}
