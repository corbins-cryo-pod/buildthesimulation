// Physical laboratory inventory tag, separate from original OEM badge.
// Do not erase or impersonate manufacturer markings. The known upper
// front body plane z=26.5mm has a clear region below the original badge.
import {faceLabel} from './label-texture.mjs';
const ACTIVE=new WeakSet();
export function instrumentIdentity(T,enclosure){
 if(ACTIVE.has(enclosure))throw Error('This enclosure already has an inventory tag binding.');
 const label=faceLabel(T,['08-02  K&S 4523D','MANUAL WEDGE BONDER'],{width:512,height:112,base:[217,201,174,255],ink:[32,30,27,255],maxTextWidth:.89,maxTextHeight:.72});
 const backing=new T.Mesh(new T.BoxGeometry(.091,.022,.001),new T.MeshStandardMaterial({color:0x4d4c46,roughness:.9,metalness:.1}));
 backing.name='Laboratory inventory tag · bracket';backing.position.set(-.060,.427,.0271);enclosure.add(backing);
 const face=new T.Mesh(new T.PlaneGeometry(.088,.019),new T.MeshBasicMaterial({map:label.texture,toneMapped:false}));
 face.name='Laboratory inventory tag · 08-02 K&S 4523D';face.position.z=.00063;backing.add(face);
 let disposed=false;ACTIVE.add(enclosure);
 return {backing,face,dispose(){if(disposed)return;disposed=true;backing.removeFromParent();backing.geometry.dispose();backing.material.dispose();face.geometry.dispose();face.material.dispose();label.dispose();ACTIVE.delete(enclosure);}};
}
