const source = (label,url) => ({label,url});
export const record = {
  id:'BTSD-ACAD-0050',kind:'bisc',extra:true,
  name:'BISC · 65,536-site integrated cortex chip',
  scope:'Full published implant envelope and electrode grid. Flat inspection pose; electronics zones are diagrammatic, not a recovered IC layout.',
  documented:'12 × 12 mm device; 256 × 256 TiN electrode faces (14 × 14 µm each); 26.5 µm and 29 µm array pitch; thinned silicon below 25 µm, about 40 µm with metallization and below 50 µm after passivation.',
  assumptions:'48 µm total nominal display thickness. Layer split, block dimensions and geometry registration are illustrative based on Figure 1d; they are not manufacturer drawings.',
  omitted:'Internal layout, signal traces, pads and functions lacking a spatial map, actual conformal curvature and external relay housing.',
  placement:'The recording face interfaces with the pial surface beneath the dura. The illustrated research chip is not a human surgical plan. The skin-side relay station is external.',
  sources:[source('Jung et al. · BISC implant form factor and Figure 1','https://doi.org/10.1038/s41928-025-01509-9'),source('Columbia-hosted primary article · Figure 1d and e','https://sld.cs.columbia.edu/pubs/jung_nature25.pdf')],
  parts:[['die','Thinned silicon','Supports the integrated front-end, controller and wireless functions.'],['metal','Back-end metal stack','Contains CMOS interconnect layers; layer count and individual routes not displayed.'],['surface','Polyimide front passivation','Separates circuitry from tissue except for patterned electrode openings.'],['back','Parylene back passivation','Encapsulation on the reverse face.'],['contacts','65,536 TiN faces','The 256 × 256 physical array is switched to at most 1,024 concurrently acquired channels.'],['controller','Controller zone*','Schematic region based on the article figure, not layout artwork.'],['telemetry','Telemetry zone*','Handles bidirectional communication with the skin-side relay; region only.'],['power','Wireless power zone*','Supports inductive energy coupling; region only, antenna turns not assigned.']],
};
export function make(T) {
  const g = new T.Group();
  g.name=record.name;
  const material=(c,metalness=.22)=>new T.MeshStandardMaterial({color:c,metalness,roughness:.58,side:T.DoubleSide});
  const add=(key,geometry,m,x=0,y=0,z=0)=>{
    const mesh=new T.Mesh(geometry,m);mesh.name=key;mesh.userData.registryPart=key;mesh.position.set(x,y,z);g.add(mesh);return mesh;
  };
  const plate=(key,w,h,t,center,c)=>add(key,new T.BoxGeometry(w,h,t),material(c),0,0,center);
  // 4 + 23 + 17 + 4 µm schematic partition. Total envelope below 50 µm.
  plate('back',12,12,.004,-.022,0x877665);
  plate('die',12,12,.023,-.0085,0x565251);
  plate('metal',12,12,.017,.0115,0x928777);
  plate('surface',12,12,.004,.022,0x6e5843);
  const N=256*256, half=.007;
  const points=new Float32Array(N*12), normals=new Float32Array(N*12), triangles=new Uint32Array(N*6);
  for(let r=0;r<256;r++)for(let c=0;c<256;c++){
    const n=r*256+c, a=n*12, k=n*4, i=n*6;
    // Figure 1d locates the AFE at left; exact die-registered coordinates unavailable.
    const x=-2.05+(c-127.5)*.0265,y=.95+(r-127.5)*.029,z=.02404;
    points.set([x-half,y-half,z,x+half,y-half,z,x+half,y+half,z,x-half,y+half,z],a);
    normals[a+2]=normals[a+5]=normals[a+8]=normals[a+11]=1;
    triangles.set([k,k+1,k+2,k,k+2,k+3],i);
  }
  const m=new T.BufferGeometry();
  m.setAttribute('position',new T.BufferAttribute(points,3));
  m.setAttribute('normal',new T.BufferAttribute(normals,3));
  m.setIndex(new T.BufferAttribute(triangles,1));
  m.computeBoundingBox();
  add('contacts',m,material(0xe0be84,.4));
  const zone=(key,x,y,w,h,color)=>{
    const overlay=material(color); overlay.polygonOffset=true; overlay.polygonOffsetFactor=-2; overlay.polygonOffsetUnits=-4;
    return add(key,new T.PlaneGeometry(w,h),overlay,x,y,.02402);
  };
  zone('controller',3.06,.8,3.9,2.8,0x997754);
  zone('telemetry',3.06,3.8,3.9,2.6,0x8b7a68);
  zone('power',3.06,-3.45,3.9,2.3,0x96714a);
  return g;
}
