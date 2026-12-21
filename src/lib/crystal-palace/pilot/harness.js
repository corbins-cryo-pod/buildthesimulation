// A slack, gravity-loaded patch lead. Two short strain reliefs define its end
// tangents. Pinned endpoints, damped Verlet motion and distance constraints
// are independent of the sampler, so the cord cannot synthesize a signal.
import * as T from 'three';
const V=T.Vector3, segments=36, sides=8;
const point=(obj,z,v)=>obj.localToWorld(v.set(0,0,z));
export function patchLead(root,a,b){
  const shape=new T.BufferGeometry(),positions=new T.Float32BufferAttribute(new Float32Array((segments+1)*sides*3),3);
  positions.setUsage(T.DynamicDrawUsage);
  shape.setAttribute('position',positions);
  const indices=[];
  for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){
    const u=i*sides+j,v=i*sides+(j+1)%sides;
    indices.push(u,v,u+sides,v,v+sides,u+sides);
  }
  shape.setIndex(indices);
  const cord=new T.Mesh(shape,new T.MeshStandardMaterial({color:0x243037,roughness:.54,side:T.DoubleSide}));
  root.add(cord);cord.name='BNC · flexible cable';cord.frustumCulled=false;
  const nodes=Array.from({length:segments+1},()=>new V()),prev=nodes.map(p=>p.clone());
  const p=new V(),q=new V(),d=new V(),tangent=new V(),side=new V(),up=new V(),tmp=new V();
  let ready=false,quiet=0,acc=0;
  return function update(dt,base,active){
    const N=segments;
    point(a,.055,p);point(b,.055,q);
    const jump=p.distanceToSquared(nodes[0])+q.distanceToSquared(nodes[N]);
    if(jump>1e-9)quiet=0;
    if(ready&&!active&&quiet>1.6)return;
    const gap=p.distanceTo(q);
    nodes[0].copy(p);nodes[N].copy(q);
    point(a,.088,nodes[1]);point(b,.088,nodes[N-1]);
    // Most spare length remains on the reel. Let the exposed loop hang
    // just outside the front edge of the table, or pool on the worktop.
    const length=Math.max(.36,gap*1.045+.25)/(N-2);
    if(!ready||jump>.16){
      for(let i=2;i<N-1;i++){
        const u=(i-1)/(N-2);
        const n=nodes[i].lerpVectors(nodes[1],nodes[N-1],u);
        n.y-=.18*Math.sin(Math.PI*u);
        n.addScaledVector(d.set(0,0,1).applyQuaternion(base.quaternion),.14*Math.sin(Math.PI*u));
        prev[i].copy(n);
      }
      ready=true;acc=.12;
    }
    quiet+=dt;acc=Math.min(.15,acc+dt);
    const h=1/90;
    while(acc>=h){
      acc-=h;
      for(let i=2;i<N-1;i++){
        d.subVectors(nodes[i],prev[i]);prev[i].copy(nodes[i]);
        nodes[i].addScaledVector(d,.94);nodes[i].y-=9.81*h*h;
      }
      for(let k=0;k<8;k++){
        for(let i=1;i<N-1;i++){
          const l=nodes[i],r=nodes[i+1];
          d.subVectors(r,l);const len=d.length();
          if(len<1e-7)continue;
          d.multiplyScalar((len-length)/len*(i===1||i===N-2?1:.5));
          if(i>1)l.add(d);if(i<N-2)r.sub(d);
        }
        for(let i=2;i<N-1;i++){
          const n=nodes[i];
          const front=(n.x-base.position.x)*Math.sin(base.rotation.y)+(n.z-base.position.z)*Math.cos(base.rotation.y);
          const low=front<.315?base.position.y+.005:.02;
          if(n.y<low){n.y=low;prev[i].lerp(n,.6);}
        }
      }
    }
    side.set(1,0,0);
    for(let i=0;i<=N;i++){
      tangent.subVectors(nodes[Math.min(N,i+1)],nodes[Math.max(i-1,0)]).normalize();
      if(Math.abs(tangent.dot(side))>.995)side.set(0,0,1);
      up.crossVectors(tangent,side).normalize();
      side.crossVectors(up,tangent).normalize();
      for(let j=0;j<sides;j++){
        const angle=j*2*Math.PI/sides;
        tmp.copy(nodes[i]).addScaledVector(side,.0039*Math.cos(angle)).addScaledVector(up,.0039*Math.sin(angle));
        positions.setXYZ(i*sides+j,tmp.x,tmp.y,tmp.z);
      }
    }
    positions.needsUpdate=true;shape.computeVertexNormals();
  };
}
