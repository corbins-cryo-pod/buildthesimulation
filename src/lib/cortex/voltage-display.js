import * as THREE from 'three';

// Schematic pipette and electrode guides. Only the tip locations enter
// the model. Neither shaft has volume, impedance or a tissue interaction.
export function makeRecordingGuide(patch) {
  const group = new THREE.Group();
  const axis = new THREE.Vector3(patch ? -1 : 1, patch ? -.55 : .45, -.43).normalize();
  const color = patch ? '#84efca' : '#ffbc70';
  const length = patch ? .24 : .21;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(patch ? .015 : .005, .001, length, 12),
    new THREE.MeshBasicMaterial({color, transparent:true, opacity:patch ? .38 : .7, depthWrite:false}),
  );
  shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
  shaft.position.copy(axis).multiplyScalar(length/2);
  const core = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),axis.clone().multiplyScalar(length)]),
    new THREE.LineBasicMaterial({color}),
  );
  const tip = new THREE.Mesh(new THREE.SphereGeometry(patch ? .002 : .006,12,8),
    new THREE.MeshBasicMaterial({color}));
  group.add(shaft,core,tip);
  group.visible = false;
  return {group,tip,axis,color,anchor:axis.clone().multiplyScalar(length),label:patch?'Patch':'Extracellular'};
}

// The same absolute scale is used for every cell and frame. A small
// point marks each real compartment whose sampled voltage exceeds −25 mV.
const voltageScale = ['#608cff','#35cddd','#ffe794','#ff764d'].map(hex=>new THREE.Color(hex));
export function membraneVoltageColor(mv, target = new THREE.Color()) {
  const v = Math.min(40, Math.max(-100, mv));
  if (v < -65) return target.copy(voltageScale[0]).lerp(voltageScale[1],(v+100)/35);
  if (v < -25) return target.copy(voltageScale[1]).lerp(voltageScale[2],(v+65)/40);
  return target.copy(voltageScale[2]).lerp(voltageScale[3],(v+25)/65);
}

export function makeVoltageMarkers(nodes) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(nodes.length*3),3)
    .setUsage(THREE.DynamicDrawUsage));
  geometry.setDrawRange(0,0);
  const markers = new THREE.Points(geometry,new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`void main(){
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_PointSize=11.;
    }`,
    fragmentShader:`void main(){
      float r=length(gl_PointCoord-.5);
      float alpha=1.-smoothstep(.03,.5,r);
      gl_FragColor=vec4(1.,.62,.14,alpha);
    }`,
  }));
  markers.name='compartment-voltage-markers';
  markers.frustumCulled=false;
  markers.renderOrder=4;
  return markers;
}

export function updateVoltageMarkers(markers, nodes, result, frame, scale=.001) {
  const positions=markers.geometry.attributes.position;
  let count=0;
  if(result) for(let i=0; i<nodes.length; i++) {
    const node=nodes[i];
    if(!node.areaUm2 || !(result.membraneMv[frame*nodes.length+i] > -25)) continue;
    positions.setXYZ(count++,...node.centerUm.map(x=>x*scale));
  }
  markers.geometry.setDrawRange(0,count);
  if(count)positions.needsUpdate=true;
  markers.visible=count>0;
}
