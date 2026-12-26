// Cutaway of a 2.16 mm segment. Millimetres along x. Only the outer diameter
// follows the reported envelope. Lattice, cell distribution and routing are
// original illustrations based on the Science drawing credited in the sheet.
const tau = Math.PI*2;
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const mix=(a,d,s)=>a.map((v,i)=>v+d[i]*s);
const radial=(x,u,r)=>[x,r*Math.sin(u),r*Math.cos(u)];
const L=1.08, rings=22, cellsAround=8;
export function buildMesh(){
  const parts=[];
  let seed=129;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  function part(name,color,alpha=1){
    const p={name,color,alpha,pos:[],norm:[],ix:[]};
    parts.push(p);return p;
  }
  function sheet(p,n,m,coord,flip=false){
    const base=p.pos.length/3;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const [v,norm]=coord(i/n,j/m);
      p.pos.push(...v);p.norm.push(...norm);
      if(i&&j){
        const a=base+i*(m+1)+j,b=a-1,c=a-m-1,d=c-1;
        // Omit collapsed edges at the pole of a sphere or centre of a disk.
        const distinct=(v,w)=>Math.hypot(...[0,1,2].map(k=>p.pos[3*v+k]-p.pos[3*w+k]))>1e-10;
        if(distinct(d,c))p.ix.push(...(flip?[d,c,a]:[d,a,c]));
        if(distinct(a,b))p.ix.push(...(flip?[d,a,b]:[d,b,a]));
      }
    }
  }
  function tube(p,points,r0,r1=r0,sides=7){
    let normal;
    sheet(p,points.length-1,sides,(t,u)=>{
      const i=Math.round(t*(points.length-1));
      const dir=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));
      const side=unit(cross(dir,normal??(Math.abs(dir[0])<.9?[1,0,0]:[0,1,0])));
      normal=cross(side,dir);
      const n=mix(normal.map(x=>x*Math.cos(tau*u)),side,Math.sin(tau*u));
      return [mix(points[i],n,r0+(r1-r0)*t),n];
    },true);
  }
  function bead(p,c,r,n=8){
    sheet(p,n,2*n,(t,u)=>{
      const v=radial(-Math.cos(Math.PI*t),tau*u,Math.sin(Math.PI*t));
      return [mix(c,v,r),v];
    });
  }
  function disc(p,x,u,r,h){
    const center=radial(x,u,h),normal=radial(0,u,1);
    sheet(p,1,20,(t,a)=>[mix(mix(center,[1,0,0],r*t*Math.cos(a*tau)),radial(0,u+Math.PI/2,1),r*t*Math.sin(a*tau)),normal]);
  }
  const lattice=part('Diamond scaffold',[.77,.72,.58]);
  const tracks=part('Conductive paths',[.23,.32,.32]);
  const gold=part('Trace highlights',[.93,.67,.29]);
  const electrodes=part('Electrodes',[.57,.36,.66]);
  const lights=part('MicroLEDs',[.12,.82,.76]);
  const gel=part('Hydrogel',[.83,.56,.53],.28);
  const somata=part('Graft cells',[.87,.36,.15]);
  const neurites=part('Neurites',[.09,.38,.4]);
  const nuclei=part('Cell nuclei',[.52,.19,.11]);
  const leads=part('Lead stubs',[.19,.25,.26]);
  const da=Math.PI/cellsAround,dx=2*L/rings;
  // Two families of helical strips meet at the nodes of the diamond mesh.
  for(let j=0;j<cellsAround;j++)for(const sign of [-1,1]){
    const angle=t=>j*da*2+sign*t*rings*da;
    for(const side of [-1,1]){
      sheet(lattice,3*rings,3,(t,q)=>{
        const a=angle(t)+(q-.5)*.195;
        return [radial(-L+t*2*L,a,.243+side*.007),radial(0,a,side)];
      },side<0);
      sheet(lattice,3*rings,1,(t,q)=>{
        const a=angle(t)+side*.0975;
        return [radial(-L+t*2*L,a,.236+q*.014),unit(radial(-side*sign,a+Math.PI/2,side))];
      },side>0);
    }
    for(const off of [-.038,0,.038]){
      sheet(off===0?gold:tracks,3*rings,1,(t,q)=>{
        const a=angle(t)+off+(q-.5)*.021;
        return [radial(-L+t*2*L,a,.251),radial(0,a,1)];
      });
    }
  }
  for(let i=0;i<=rings;i++)for(let j=0;j<cellsAround;j++){
    const x=-L+i*dx,u=(2*j+i%2)*da;
    if(i>0 && i<rings && (i+2*j)%3===0){
      disc(tracks,x,u,.030,.253);disc(gold,x,u,.025,.254);
      disc(i%2?electrodes:lights,x,u,.020,.255);
    }
  }
  sheet(gel,1,56,(t,u)=>[radial((2*t-1)*L,u*tau,.234),radial(0,u*tau,1)]);
  for(const sign of [-1,1]){
    sheet(gel,1,48,(t,u)=>[radial(sign*L,u*tau,t*.234),[sign,0,0]],sign>0);
  }
  for(let i=0;i<12;i++){
    const u=i*tau/12;
    tube(leads,Array.from({length:18},(_,k)=>{
      const t=k/17;return radial(L+t*.56,u+.4*t,.235*(1-t*t*(3-2*t))+.033*t);
    }),.009,.008);
  }
  for(let i=0;i<235;i++){
    const x=(random()-.5)*2.07,u=random()*tau,r=.08+random()*.125;
    const p=radial(x,u,r),size=.016+.017*random();
    bead(somata,p,size,5);bead(nuclei,mix(p,radial(0,u,1),size*.62),size*.5,4);
    const end=radial(x+.12*(random()-.5),u+random()-.5,.234);
    tube(neurites,[p,mix(p,sub(end,p),.55),end],.004,.0018,4);
  }
  // Fibres exit through the centres of open diamonds. Distal arbors taper.
  function branch(p,v,n,r,depth){
    const path=[p];
    for(let k=0;k<n;k++){
      v=unit(v.map(d=>d+.62*(random()-.5)));
      p=mix(p,v,.025+random()*.017);path.push(p);
      if(depth && k===Math.floor(n*.56))branch(p,unit(v.map(d=>d+1.7*(random()-.5))),Math.ceil(n*.62),r*.55,depth-1);
    }
    tube(neurites,path,r,.00085,5);
    bead(neurites,p,.0034,3);
  }
  for(let i=0;i<68;i++){
    const row=1+Math.floor(random()*(rings-1)),x=-L+row*dx;
    const u=(2*Math.floor(random()*cellsAround)+(row+1)%2)*da;
    const p=radial(x,u,.216);
    bead(somata,p,.024,5);
    branch(p,unit(radial(random()-.64,u,1)),4+Math.floor(9*random()),.0058,2);
  }
  for(const p of parts){
    p.pos=new Float32Array(p.pos);p.norm=new Float32Array(p.norm);
    p.ix=new Uint32Array(p.ix);
  }
  return parts;
}

// Standalone glTF 2.0 binary. The root changes model mm to glTF metres.
export function exportGLB(parts){
  const doc={asset:{version:'2.0',generator:'Build the Simulation · illustrative Science PD mesh segment'},scene:0,scenes:[{nodes:[0]}],nodes:[{scale:[.001,.001,.001],children:[]}],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[]};
  let bytes=0;const chunks=[];
  function add(array,type,bounds=false){
    const index=chunks.length;
    chunks.push(new Uint8Array(array.buffer,array.byteOffset,array.byteLength));
    doc.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:array.byteLength});
    bytes+=array.byteLength;
    const a={bufferView:index,componentType:type==='VEC3'?5126:5125,count:array.length/(type==='VEC3'?3:1),type};
    if(bounds){
      a.min=[Infinity,Infinity,Infinity];a.max=a.min.map(x=>-x);
      array.forEach((v,i)=>{a.min[i%3]=Math.min(a.min[i%3],v);a.max[i%3]=Math.max(a.max[i%3],v);});
    }
    doc.accessors.push(a);return index;
  }
  parts.forEach(({name,pos,norm,ix,color,alpha},i)=>{
    doc.nodes[0].children.push(i+1);doc.nodes.push({name,mesh:i});
    doc.materials.push({name,doubleSided:true,alphaMode:alpha<1?'BLEND':'OPAQUE',
      pbrMetallicRoughness:{baseColorFactor:[...color.map(v=>v**2.2),alpha],metallicFactor:i<5?.35:0,roughnessFactor:.55}});
    doc.meshes.push({name,primitives:[{attributes:{POSITION:add(pos,'VEC3',true),NORMAL:add(norm,'VEC3')},indices:add(ix,'SCALAR'),material:i}]});
  });
  doc.buffers.push({byteLength:bytes});
  const json=new TextEncoder().encode(JSON.stringify(doc));
  const padded=(json.length+3)&~3;
  const result=new Uint8Array(28+padded+bytes);
  const view=new DataView(result.buffer);
  [0x46546c67,2,result.length,padded,0x4e4f534a].forEach((v,i)=>view.setUint32(i*4,v,true));
  result.fill(32,20,20+padded);result.set(json,20);
  view.setUint32(20+padded,bytes,true);view.setUint32(24+padded,0x004e4942,true);
  let p=28+padded;for(const c of chunks){result.set(c,p);p+=c.length;}
  return result;
}
