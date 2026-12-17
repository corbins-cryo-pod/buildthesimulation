/* Left-eye orientation and section geometry in mm. See research/globe.md.
 * This is an anatomical context layer. No cell locations or tissue boundaries
 * from this illustration should enter a stimulation or measurement calculation.
 */
globalThis.eyeContext = function eyeContext(THREE, radiusMm = 11.459) {
  const T = THREE, V = T.Vector3, Color = T.Color;
  const {sin, cos, sqrt, PI, pow, exp, abs, max, min} = Math;
  const TAU = PI * 2, DEG = PI / 180, R = Number(radiusMm);
  if (!Number.isFinite(R) || R < 10 || R > 13) throw Error('Pass retinal radius in millimeters.');
  const group = new T.Group();
  group.name = 'Left eye • regional reference, cutaway in mm';
  const cap = 102 * DEG, start = PI / 2, stop = start + PI;
  const point = (r, a, z) => new V(r * cos(a), r * sin(a), z);
  const polar = (r, t, a) => point(r * sin(t), a, r * cos(t));
  const lerp = (p, q, t) => p + t * (q - p);
  const sat = x => min(1, max(0, x));
  const ramp = (low, high, x) => {const f=sat((x-low)/(high-low));return f*f*(3-2*f);};
  const bell = (x, c, w) => exp(-((x-c)*(x-c))/(w*w));
  // Local seed keeps the illustrative pattern fixed, without changing anyone else's RNG.
  let randomSeed = 0x3f522011;
  const rand = () => ((randomSeed=Math.imul(randomSeed,1664525)+1013904223>>>0)/4294967296);
  const colors = new Map();
  function tone(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c,new Color(c));
    return colors.get(c);
  }
  const tint = (c,v) => tone(c).clone().multiplyScalar(v);
  const mix = (a,b,f,v=1) => tone(a).clone().lerp(tone(b),sat(f)).multiplyScalar(v);
  function surface(name, spec=0x181413, gloss=23, opts={}) {
    const pos=[], rgb=[], index=[];
    const draw=(n,m,sample) => {
      const base=pos.length/3;
      for (let i=0;i<=n;i++) {
        for (let j=0;j<=m;j++) {
          const [p,c]=sample(i/n,j/m,i,j), q=tone(c);
          pos.push(p.x,p.y,p.z);
          rgb.push(q.r,q.g,q.b);
          if (i&&j) {
            const k=base+i*(m+1)+j;
            index.push(k-m-2,k-1,k,k-m-2,k,k-m-1);
          }
        }
      }
    };
    // Tube with a transported frame. Used for cut-edge fibers and fine vessels.
    draw.tube=(n,m,path,width,color) => {
      let u;
      const p=Array.from({length:n+1},(_,i)=>path(i/n)),frames=p.map((v,i)=>{
        const d=p[min(i+1,n)].clone().sub(p[max(0,i-1)]).normalize();
        if (!u) u=abs(d.y)<.92 ? new V(0,1,0) : new V(1,0,0);
        u=u.clone().addScaledVector(d,-u.dot(d)).normalize();
        return [u,u.clone().cross(d)];
      });
      draw(n,m,(s,t,i)=>{
        const w=typeof width==='function'?width(s):width;
        return [p[i].clone().addScaledVector(frames[i][0],w*cos(TAU*t)).addScaledVector(frames[i][1],w*sin(TAU*t)),
                typeof color==='function'?color(s):color];
      });
    };
    draw.finish=()=>{
      if(!index.length) return;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setIndex(index);
      g.computeVertexNormals();
      const mat=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:spec,shininess:gloss,...opts});
      mat.name = name;
      const o=new T.Mesh(g,mat);
      o.name=name;
      if(mat.transparent) o.renderOrder=6;
      group.add(o);
      return o;
    };
    return draw;
  }
  function sheet(name, opts={}) {
    // Tinted glints increase toward the silhouette without requiring a texture or cubemap.
    const s=surface(name,0x759898,146,{transparent:true,opacity:.15,depthWrite:false,...opts});
    const finish=s.finish;
    s.finish=()=>{
      const o=finish(), mat=o.material;
      mat.forceSinglePass=true;
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          float edgeT = pow(max(0.0,1.0-abs(dot(normal,normalize(vViewPosition)))), 2.8);
          diffuseColor.a = min(0.86, diffuseColor.a + 0.61*edgeT + 1.8*length(reflectedLight.directSpecular));
          outgoingLight += edgeT * vec3(0.42,0.60,0.67);
          #include <opaque_fragment>
        `);
      };
      return o;
    };
    return s;
  }
  // The posterior cap follows the selected map. All thickness functions and off-axis
  // interpolations are illustrative. Anterior surfaces are joined at a common limbus.
  const limbus = 5.90, radiusC = 7.69, cornealT = .544;
  const zLimbus=-sqrt((R+.697)**2-limbus**2);
  const sag=(r,rad)=>rad-sqrt(max(0,rad*rad-r*r));
  const apex=zLimbus-sag(limbus,radiusC);
  const cornea=(r,layer)=>apex+lerp(sag(r,radiusC),cornealT+sag(r,7.11),layer);
  const end=Math.atan2(limbus,zLimbus);
  const delta=.045;
  function shell(t,layer) {
    const f=ramp(PI/2,end,t);
    const ch=.15+.128*max(0,cos(t))**2;
    const sc=.491+.505*max(0,cos(t))**2+.011*f;
    return R+delta+(layer>=1?ch:0)+(layer>=2?sc:0);
  }
  const shellPt=(t,a,layer,shift=0)=>polar(shell(t,layer)+shift,t,a);
  {
    const outside=surface('Sclera • fibrous coat',0x2f2a27,42);
    const inside=surface('Pigmented backing • outside mapped tissue',0x0e0908,20);
    const cut=surface('Scleral and choroidal section margins',0x2c1e13,27);
    const veins=surface('Surface vasculature • illustrative branches',0x161110,16);
    // Inner margin of the drawing is deeper than the map, to keep the data legible.
    function coat(t,a,side) {
      const p=shellPt(t,a,side);
      const fiber=(.5*sin(138*t+2.9*sin(11*a+1.2*sin(12*t)))+.5*sin(197*t+1.2*cos(33*a)))*ramp(.03,.20,t);
      const stain=(sin(5*a+6.3*t)*cos(7*t-3*a)+.44*sin(17*a-7*t)*cos(15*t))*ramp(.015,.19,t);
      const sheathProximity=bell(p.distanceTo(new V(-4.32,0,11.8)),3.17,1.03);
      const socket=.92-.28*sheathProximity-.28*bell(t,end-.03,.16)+.11*bell(t,1.62,.44);
      const c=side===2 ? mix(0xb7a299,0xe4e0dc,.76-.22*cos(t)+.11*stain,(1+.027*fiber+.046*stain)*socket)
                        :mix(0x441e1e,0x884835,.42+.12*stain,.94+.085*fiber+.09*stain);
      return [p,c];
    }
    for (const [p,q,ta,tb,na,nt] of [[-start,stop,0,cap,144,42],[start,stop,cap,end,72,27]]) {
      outside(nt,na,(u,v)=>coat(lerp(ta,tb,u),lerp(p,q,v),2));
      inside(nt,na,(u,v)=>coat(lerp(ta,tb,u),lerp(p,q,v),0));
    }
    function section(n,path) {
      for(let layer=0;layer<2;layer++){
        cut(n,layer?6:5,(u,f)=>{
          const [t,a]=path(u);
          const p=shellPt(t,a,layer).lerp(shellPt(t,a,layer+1),f);
          const grains=.28*sin(56*f+18*u)+.5*sin(183*u+48*f)+.35*sin(291*u-5*f);
          const c=layer?mix(0xd3ac88,0xffefd1,f**.53,1+.056*grains)
                     :mix(0x531b17,0xd4704b,bell(f,.58,.28),1+.17*grains);
          return [p,c];
        });
      }
      // Fine lines delineate the bright sclera, choroid and inner pigmented limit.
      for(const [layer,w,c] of [[0,.020,0x281417],[1,.017,0xefe0bd],[2,.012,0xfff4dc]]){
        cut.tube(Math.ceil(n/2),5,u=>{const [t,a]=path(u);return shellPt(t,a,layer)},w,c);
      }
    }
    section(158,u=>[cap,lerp(-start,start,u)]);
    for(const a of [start,stop]) section(70,u=>[lerp(cap,end,u),a]);
    // A few branching superficial episcleral vessels. This pattern never crosses the retina.
    function branch(t,a,dt,da,w,d) {
      const phase=rand()*TAU, w0=rand(), a0=rand();
      function loc(s) {
        return [t+dt*s+.013*sin(PI*s)*sin(6*s+phase),
                a+da*s+(.008+w0*.010)*sin(PI*s)*sin((6+a0*5)*s+phase)];
      }
      const color=rand()<.28?0x9e6972:0xb47263;
      veins.tube(11,4,s=>{
        let [tt,aa]=loc(s);
        return shellPt(min(end-.008,tt),max(start+.013,min(stop-.013,aa)),2,-w*.12);
      },s=>w*(1-s*(d ? .55:.99))*(d===2 ? .26+.74*ramp(0,.24,s):1),s=>mix(color,0xd7ab99,s*.50+(d===2 ? .71*(1-ramp(0,.26,s)):0)));
      if (d>0) {
        for(const dir of [-1,1]) {
          const k=.47+.4*rand(),[tt,aa]=loc(k);
          const remaining=end-.013-tt;
          if(remaining>.027 && aa>start+.04 && aa<stop-.04){
            branch(tt,aa,min(remaining,dt*(.42+.33*rand())),da*.38+dir*(.047+rand()*.115),w*.56,d-1);
          }
        }
      }
    }
    for(let i=0;i<19;i++) {
      const t=lerp(1.72,2.26,rand()),a=start+(.3+i+rand()*.5)*PI/19;
      branch(t,a,(end-t)*(.52+.46*rand()),(rand()-.5)*.42,.022+.022*rand(),2);
    }
    const shellMesh = outside.finish();
    // Fine collagen texture is fixed in object space across orbit and zoom.
    shellMesh.material.onBeforeCompile = shader=>{
      shader.vertexShader='varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;');
      shader.fragmentShader='varying vec3 localP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 u = localP;
        vec3 a = sin(u.xyz*3.6 + sin(u.zxy*2.1));
        vec3 b = cos(u.yzx*11.2 + 1.6*sin(u.zxy*5.7 + a*2.0));
        float strands = dot(sin(vec3(49., 70., 45.) * u.zxy + a*1.3 + b*2.), b);
        float grain = fract(sin(dot(u,vec3(417.3, 157.1, 392.6)))*1789.32);
        diffuseColor.rgb *= 1.0 + .026*strands + .035*dot(a,b) + .062*(grain-.5);
        diffuseColor.gb *= 1.0 - .047*max(0.0, a.y+.3*b.x);
      `);
    };
    inside.finish();cut.finish();veins.finish();
  }

  // Limbus, corneal dome and the section through the clear anterior chamber.
  {
    const limb=surface('Limbus • corneoscleral junction',0x242626,38);
    const cor=sheet('Cornea • anterior and posterior surfaces',{opacity:.095});
    const edge=surface('Corneal section • central thickness 0.544 mm',0x49666f,56);
    for (let i=0;i<2;i++) cor(28,80,(u,v)=>{
      const r=limbus*u, a=start+PI*v;
      return [point(r,a,cornea(r,i)),mix(0x80c6dc,0xb9eafa,.1+.65*u*u)];
    });
    for(const a of [start,stop]) {
      edge(54,8,(s,t)=>{
        const r=s*limbus;
        return [point(r,a,cornea(r,t)),mix(0x63a0b0,0xcbecef,.55+.35*cos(PI*t)+.095*cos(34*t))];
      });
      edge.tube(42,6,t=>point(limbus*t,a,cornea(limbus*t,0)-.007),.016,0xdcfcf9);
      edge.tube(42,6,t=>point(limbus*t,a,cornea(limbus*t,1)),.013,0x87cbd2);
    }
    limb(8,84,(u,v)=>{
      const t=lerp(end-.034,end,u), a=start+PI*v;
      return [shellPt(t,a,2,.010),mix(0xe7ded1,0x4a5350,u**1.2)];
    });
    limb(5,84,(u,v)=>{
      const a=start+PI*v;
      return [point(limbus,a,cornea(limbus,u)),mix(0x404744,0x482720,u)];
    });
    for(let i=0;i<3;i++){
      const r=limbus-.03-i*.063;
      limb.tube(82,4,s=>point(r,start+PI*s,cornea(r,0)+.01),.034,i===0?0x3f4541:0x292825);
    }
    limb.finish();edge.finish();cor.finish().renderOrder=9;
  }

  // An asymmetric aspheric lens. Radius at each pole, full width and thickness
  // are constrained simultaneously; edge shape is an interpolation.
  const lensR=9.209/2, lensT=4.178, lensA=1.72;
  const lensFront=apex+3.644, lensEq=lensFront+lensA;
  function lensZ(r,side) {
    const h=side===1?lensT-lensA:lensA, pole=side===1?4.981:10.499;
    const q=sqrt(max(0,1-(r/lensR)**2));
    const b=(lensR*lensR/pole-h)/2;
    return lensEq+side*q*(h-b*(1-q*q));
  }
  {
    const core=surface('Crystalline lens • cortical layers and nucleus',0x554c3b,51);
    const capsule=sheet('Lens capsule',{opacity:.22});
    // The pupil looks dark in external illumination. Visually attenuate the
    // luminous density map behind the aperture, keeping this half-lens clear at the rim.
    const extinction=surface('Pupillary shading • optical illustration',0x121c1f,42);
    const boundary=surface('Lens equator and lamellar contours',0x5c655d,76);
    for(const side of [-1,1]){
      capsule(24,76,(s,t)=>{
        const r=lensR*sin(s*PI/2), a=start+PI*t;
        return [point(r,a,lensZ(r,side)),mix(0xffdea3,0xb1e2de,s)];
      });
      // Section follows the actual aspheric profile, with illustrative growth bands.
      core(72,45,(s,t)=>{
        const r=lensR*sin(PI*(s-.5)), z=lensZ(r,side);
        const ring=.035*sin(t*112+.4*cos(16*s))+.014*cos(t*122+2*sin(15*s));
        const c=mix(0xdba560,0xeddcba,ramp(.05,.75,t),.85+.19*(1-abs(s-.5)) +ring);
        c.lerp(tone(0x8bb9bc),ramp(.73,1,t)*.82);
        return [new V(0,t*r,lerp(lensEq,z,t)),c];
      });
      for(const f of [.5,.69,.79,.86,.93,.965,1]){
        boundary.tube(54,4,t=>{
          const r=lensR*sin(PI*(t-.5));
          return new V(.003,r*f,lerp(lensEq,lensZ(r,side),f));
        },f===1 ? .024:.009,f===1?0xcff4f4:f>.78?0xffefca:0xd1ac7b);
      }
    }
    extinction(12,56,(s,t)=>{
      const r=s*2.88, a=start+PI*t;
      return [point(r,a,lensZ(r,-1)-.009),mix(0x04090c,0x202e2c,s**2)];
    });
    extinction.finish();
    boundary.tube(94,5,t=>point(lensR,start+PI*t,lensEq),.018,0xe3e2c7);
    core.finish();boundary.finish();capsule.finish().renderOrder=7;
  }
  // The anterior stroma, pigment margin and crypts are distinct from the
  // opaque posterior iris pigment. Texture and hue illustrate one iris.
  const pupil=1.95, irisR=5.86;
  function irisFace(u,a,back=0) {
    const r=lerp(pupil,irisR,u);
    const crypt=bell(u,.36+.042*sin(15*a)+.016*cos(41*a),.045);
    const ripple=sin(103*a+4*sin(7*a)+.9*sin(8*u+20*a))*.57+sin(54*a+3*u)*.43;
    const z=lensFront-.205+.479*pow(u,1.43)-.066*crypt+.035*ripple*sin(PI*u);
    const h=.279+.053*crypt+.033*cos(PI*u)-.038*ripple;
    return point(r,a,z+h*back);
  }
  {
    const iris=surface('Iris • stroma, collarette and pigment epithelium',0x1d2219,27);
    const striae=surface('Iris radial fibers and pupillary ruff',0x17241d,38);
    iris(31,284,(u,v)=>{
      const a=start+v*PI, p=irisFace(u,a);
      const phase=16*a+.85*sin(32*a+4.7*u)+sin(13*a+2*u);
      const spoke=cos(91*a+phase)+.5*sin(241*a+.54*phase)+.4*sin(41*a-2.3*u);
      const crypt=bell(u,.35+.038*sin(15*a),.11)*pow(.5+.5*cos(36*a+phase),1.7);
      const fold=cos(65*u+2*sin(3*a))*ramp(.6,.97,u);
      const bronze=bell(u,.16+.056*cos(56*a),.155);
      const c=mix(0x315654,0x95ba9d,.48+.22*spoke-.36*crypt);
      c.lerp(tone(0xd4a461),bronze*.57).lerp(tone(0x132227),ramp(.79,1,u)*.92);
      c.multiplyScalar(.83+.13*spoke+.21*fold);
      return [p,c];
    });
    iris(7,78,(u,v)=>[irisFace(u,start+v*PI,1),mix(0x261316,0x351e19,u)]);
    for(const a of [start,stop]) {
      iris(56,8,(u,v)=>[irisFace(u,a,v),mix(0x80a999,0x2b1816,ramp(.26,.95,v))]);
    }
    iris(110,7,(v,t)=>[irisFace(0,start+v*PI,t),0x2a170f]);
    striae.tube(112,6,t=>irisFace(0,start+PI*t),.042,0x32241d);
    for(let i=0;i<214;i++) {
      const a0=start+.006+rand()*(PI-.012), lo=.01+rand()*.32, hi=.54+.43*rand();
      const freq=6+rand()*7, width=.007+.012*rand();
      const c=[0x91b59f,0xc5b779,0x416f6f,0x25413e,0xd7bd80][i%5];
      striae.tube(9,3,s=>{
        const u=lerp(lo,hi,s),a=max(start+.004,min(stop-.004,a0+.012*sin(freq*u+30*a0)));
        return irisFace(u,a).add(new V(0,0,-.005));
      },s=>width*(.24+.76*sin(s*PI)),c);
    }
    iris.finish();striae.finish();
  }
  {
    const body=surface('Ciliary muscle and pars plana',0x21140e,23);
    const folds=surface('Ciliary processes • paired major and minor folds',0x31231d,28);
    const cords=surface('Zonules • anterior, equatorial and posterior bundles',0x343830,34);
    // Body segment around the posterior chamber, from the iris root to the ora.
    const cpR=(t)=>5.72+1.92*t+.99*t*t;
    const cpZ=(t)=>lensEq-1.26+1.74*t+.26*t*t;
    const cp=(t,a)=>point(cpR(t),a,cpZ(t));
    // Blend the peripheral ciliary body back into the pigmented coat.
    function muscle(t,a) {
      if (t<=.72) return cp(t/.72,a);
      const f=(t-.72)/.28;
      return cp(1,a).lerp(shellPt(118*DEG,a,0,-.04),f);
    }
    body(25,80,(t,u)=>{
      const a=start+PI*u;
      return [muscle(t,a),mix(0x451b19,0x85503d,ramp(.23,.99,t),.92+.1*sin(74*a))];
    });
    const outer=(t,a)=>shellPt(lerp(end,118*DEG,t),a,0);
    for(const a of [start,stop]){
      body(40,10,(t,v)=>{
        const p=muscle(t,a).lerp(outer(t,a),v);
        const m=sin(86*v+4*sin(t*4))+.5*sin(94*t+80*v);
        return [p,mix(0x642720,0xc76e4c,bell(v,.56,.34),.95+.066*m)];
      });
      for(let l=0;l<10;l++) {
        const v=.05+l*.091;
        body.tube(26,3,t=>{
          const p=muscle(t,a).lerp(outer(t,a),v+.024*sin(t*4+l));
          p.x+=.006;
          return p;
        },s=>.012*sin(s*PI),l%2?0xe1a074:0x79352a);
      }
    }
    // The corneoscleral transition is exposed in the section plane.
    // A shallow oblique bevel spans the two analytic surfaces at the limbus.
    for (const a of [start,stop]){
      body(11,7,(s,t)=>{
        const t0=end-.018*(1-s);
        const p0=shellPt(t0,a,2),p1=point(limbus-.51*s,a,cornea(limbus-.51*s,t));
        const p=p0.lerp(shellPt(t0,a,0),t).lerp(p1,s);
        p.x=.025;
        return [p,mix(0xe0c4a7,mix(0x63a0b0,0xcbecef,.55+.35*cos(PI*t)),s)];
      });
    }
    body(5,72,(v,u)=>{
      const a=start+u*PI;
      return [muscle(0,a).lerp(outer(0,a),v),mix(0x563222,0x382421,v)];
    });
    // 36 major and 36 minor folds in the remaining half of a 72-pair annulus.
    const pitch=TAU/72;
    // Find a point on either lens face by meridional arc length from
    // the equator rather than by its projected axial separation.
    function attachment(distance,a) {
      const side=distance<0?-1:1;
      let p=point(lensR,a,lensEq), soFar=0;
      for(let i=1;i<=120;i++) {
        const r=lensR*cos(i*.0075),q=point(r,a,lensZ(r,side)),ds=p.distanceTo(q);
        if(soFar+ds>=abs(distance)) {
          const u=(i-1+(abs(distance)-soFar)/ds)*.0075, radius=lensR*cos(u);
          return point(radius,a,lensZ(radius,side));
        }
        soFar+=ds;
        p=q;
      }
      return p;
    }
    for(let i=0;i<3;i++) {
      const t=.77+.052*i;
      cords.tube(152,3,s=>{
        const p=muscle(t+.003*sin(42*PI*s),start+PI*s);
        p.z+=.043;
        return p;
      },.008,0xc8a16f);
    }
    for(let k=0;k<36;k++) {
      const anchor=start+(k+.25)*pitch;
      for(let j=0;j<2;j++) {
        const a=anchor+j*.5*pitch, height=(j ? .25:.58)*(.87+.18*rand());
        const t0=j ? .275:.114, t1=j ? .50:.585;
        folds(11,8,(u,v)=>{
          const t=lerp(t0,t1,u);
          const phi=a+pitch*((v-.5)*(j ? .34:.48)+.028*sin(5*u+k));
          const amp=sin(PI*v)**.72*sin(PI*u)**.68;
          const lift=height*amp;
          const p=point(cpR(t)-lift*.68,phi,cpZ(t)+lift*.77);
          return [p,mix(0x43191b,j?0x96614a:0xcb8157,amp,.92+.099*sin(58*u))];
        });
      }
      // Ten schematic primary strands per major process. The equatorial
      // tenth alternates between two groups of 4 and 5 terminal attachments.
      for(let j=0;j<10;j++){
        const eq=j===0, front=j<=4+(k%2);
        const t0=eq ? .656 : front ? .244+.13*rand() : .46+.11*rand();
        const a=anchor+pitch*(.225+.078*rand());
        const x=eq ? .68*(rand()-.5) : front ? -.60-.60*rand() : .60+.70*rand();
        const a1=a+.024*(rand()-.5);
        const target=attachment(x,a1);
        const source=cp(t0,a);
        cords.tube(5,3,s=>{
          const p=source.clone().lerp(target,s);
          p.z+=.059*sin(s*PI);
          return p;
        },s=>(.008+.003*sin(j+3))*(1-.23*s),mix(0x9a805a,0xffedc1,.4+rand()*.55));
      }
      for(let j=0;j<2;j++) {
        const angle=anchor+pitch*(.23+.07*j);
        cords.tube(10,3,s=>{
          const p=muscle(.40+s*.57,angle+.019*sin(PI*s));
          p.z+=.053*sin(PI*s);
          return p;
        },.007,0xad9375);
      }
    }
    body.finish();folds.finish();cords.finish();
  }

  // The optic nerve leaves the globe behind the disc. A sector of the
  // sheath opens near the stump to expose the nerve and its central vessels.
  {
    const d=new V(-sin(20*DEG),0,cos(20*DEG));
    const h=new V(cos(20*DEG),0,sin(20*DEG));
    const origin=d.clone().multiplyScalar(shell(20*DEG,2));
    const nerve=surface('Retrobulbar optic nerve and meningeal section',0x251d14,27);
    const fibers=surface('Optic nerve • fascicle and sheath detail',0x1c1811,28);
    const coreS=x=>1.37+(1.155-1.37)*(x-3)/5;
    const outerS=x=>x>=3 ? 2.565+(2.18-2.565)*(x-3)/5 : 2.565+.52*pow((3-x)/3,2);
    function frame(x) {
      const c=origin.clone().addScaledVector(d,x).addScaledVector(h,-.013*x*x);
      c.y+=.37*sin(.49*x)-.131*x;
      const w=d.clone().addScaledVector(h,-.026*x);w.y+=.37*.49*cos(.49*x)-.131;w.normalize();
      const u=h.clone().addScaledVector(w,-w.dot(h)).normalize();
      return [c,u,w.cross(u)];
    }
    function np(x,r,a) {
      const [c,u,v]=frame(x);
      return c.addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a));
    }
    const splitX=3.6, edge1=1.21, edge2=5.68, sheathT=.29;
    nerve(16,64,(s,t)=>[np(lerp(-.2,8,s),coreS(lerp(-.2,8,s)),TAU*t),mix(0x91633d,0xe9c692,(.39+.16*cos(51*t*TAU))*(.24+.76*s))]);
    function coat(x,a,inner) {
      const p=np(x,outerS(x)-(inner?sheathT:0),a);
      const c=inner?0x724b42:0xe0c5ac;
      return [p,tint(c,1+.047*sin(81*a+4.6*sin(1.4*x))+.039*sin(32*x+8*a)-.25*bell(x,.04,.45))];
    }
    for(let layer=0;layer<2;layer++) {
      nerve(10,60,(s,t)=>coat(lerp(-.65,splitX,s),TAU*t,layer));
      nerve(12,54,(s,t)=>coat(lerp(splitX,8,s),lerp(edge1,edge2,t),layer));
    }
    const rim=(x,a,t)=>[np(x,outerS(x)-sheathT*t,a),mix(0xffddad,0xb88467,t)];
    for(const a of [edge1,edge2]) nerve(12,4,(s,t)=>rim(lerp(splitX,8,s),a,t));
    nerve(26,4,(s,t)=>rim(splitX,lerp(edge2,edge1+TAU,s),t));
    nerve(54,4,(s,t)=>rim(8,lerp(edge1,edge2,s),t));
    nerve(7,80,(s,t)=>[np(8,s*coreS(8),TAU*t),mix(0x8b5545,0xc48f63,s)]);
    for(let j=0;j<82;j++) {
      const a=(j+.19*rand())*TAU/82;
      fibers.tube(12,4,s=>{
        const x=lerp(-.25,8,s);
        return np(x,coreS(x)+.002,a+.042*sin(1.3*x+.12*j));
      },.013,j%3===0?0xba885e:0xf2cf94);
    }
    for(let i=0;i<76;i++) {
      const a=TAU*i/76, x1=(a<edge1||a>edge2)?splitX:8;
      fibers.tube(14,3,s=>{
        const x=lerp(-.44,x1,s);
        return np(x,outerS(x),a+.012*sin(1.8*x+2*a));
      },.007+rand()*.009,i%3===0?0xbc9476:0xf4d9bb);
    }
    // Posterior ciliary vessels enter near the ON sheath. Illustrative layout.
    const atSclera=p=>{
      const angle=Math.acos(p.z/p.length());
      return p.normalize().multiplyScalar(shell(angle,2)-.10);
    };
    for(let i=0;i<10;i++) {
      const a=(i+.1+.55*rand())*TAU/10;
      const rx=1.92+rand()*1.55, ry=3.28+rand()*1.02;
      const w=.033+.037*rand();
      const run=s=>{
        const x=lerp(rx,-.84,s);
        const p=np(x,lerp(outerS(x)-.055,ry,ramp(.40,1,s))+.132*sin(s*PI),a+.14*sin(5*s+i*.98));
        return p.lerp(atSclera(p.clone()),ramp(.64,1,s));
      };
      fibers.tube(17,5,run,s=>w*(.64+.43*sin(PI*s)),s=>mix(0x8c4842,0xae5a4b,s));
      for(let j=0;j<2;j++) {
        const target=atSclera(np(-1.18,ry+rand()*1.90,a+(j?-.27:.27)));
        const fork=run(.46+rand()*.19);
        const mid=fork.clone().lerp(target,.65).addScaledVector(d,.25);
        const path=new T.QuadraticBezierCurve3(fork,mid,target);
        fibers.tube(13,4,s=>path.getPoint(s),s=>w*(.65-.34*s),j?0xb25745:0x94372c);
      }
    }
    // A sectional view of the central artery and vein, surrounded by fascicles.
    function endDisk(x,y,r,c) {
      const [p,u,v]=frame(8.003);
      fibers(2,11,(s,t)=>[p.clone().addScaledVector(u,x+r*s*cos(TAU*t)).addScaledVector(v,y+r*s*sin(TAU*t)),tint(c,1-.20*s*s)]);
    }
    for(let i=0;i<106;i++) {
      const a=i*2.39996323, r=sqrt(.08+1.02*i/106);
      endDisk(r*cos(a),r*sin(a),.068+.024*rand(),mix(0xecbe79,0xffe7bb,rand()));
    }
    endDisk(-.093,0,.074,0xac3223);
    endDisk(.107,.02,.092,0x713241);
    nerve.finish();fibers.finish();
  }
  group.userData = {
    units:'mm',kind:'anatomical illustration',laterality:'L',retinaRadiusMm:R,visibleCapDeg:102,
    cutaway:'Removed temporal half anterior to the mapped posterior cap',
    axialApexToMapMm:R-apex,corneaApex:[0,0,apex],lensEquator:[0,0,lensEq],discDirection:[-sin(20*DEG),0,cos(20*DEG)],
    visibleCiliaryProcessPairs:36,visiblePrimaryZonuleStrands:360,
    lensDiameterMm:lensR*2,lensThicknessMm:lensT,cornealThicknessMm:cornealT,
    sourceNote:'Sources, cohorts and illustrative assumptions in research/globe.md'
  };
  return group;
};
