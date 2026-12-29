// Soft studio reflection and contact-grounding lighting for the
// standalone viewer's existing WebGL renderer. This is presentation,
// not measured optical illumination or a second machine/renderer.
export function studioReflection(T,renderer){
 const room=new T.Scene();room.background=new T.Color(0x777974);
 const panels=[];
 const add=(position,width,height,color)=>{
  const material=new T.MeshBasicMaterial({color:new T.Color(...color),side:T.DoubleSide,toneMapped:false});
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),material);mesh.position.set(...position);mesh.lookAt(0,0,0);room.add(mesh);panels.push(mesh);
 };
 // Broad key, soft fill, and neutral ceiling/rim cards give the authored
 // metal and porcelain materials specular structure instead of flat white.
 add([-2,2.6,2.4],2.8,2.0,[2.8,2.65,2.4]);
 add([2.1,1.25,1.6],1.7,2.5,[1.1,1.2,1.24]);
 add([.35,2.8,-1.8],2.2,1.5,[1.45,1.45,1.5]);
 add([0,-2,0],3.8,3.8,[.20,.19,.17]);
 let pmrem;
 try{pmrem=new T.PMREMGenerator(renderer);return pmrem.fromScene(room,.045,.1,16,{size:128});}
 finally{pmrem?.dispose();for(const mesh of panels){mesh.geometry.dispose();mesh.material.dispose();}}
}
