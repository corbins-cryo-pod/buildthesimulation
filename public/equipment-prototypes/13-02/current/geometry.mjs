import {voxel,SIZE} from './state.mjs';
// Shared surface geometry: one quad per exposed voxel face, including material boundaries only if exposed.
export function surface(cuts){
 const groups=Array.from({length:4},()=>({vertices:[],normals:[]}));
 const faces=[
 [[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],
 [[-1,0,0],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]]],
 [[0,1,0],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]],
 [[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],
 [[0,0,1],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]]],
 [[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]
 ];
 // grid(x,y,z) -> Three(x,z,-y), right-handed.
 for(let z=0;z<SIZE[2];z++)for(let y=0;y<SIZE[1];y++)for(let x=0;x<SIZE[0];x++){
 const m=voxel(x,y,z,cuts);if(!m)continue;const g=groups[m];
 for(const [n,c] of faces){if(voxel(x+n[0],y+n[1],z+n[2],cuts))continue;
 for(const i of [0,1,2,0,2,3]){const v=c[i];g.vertices.push((x+v[0]-30)*2e-6,(z+v[2])*2e-6,-(y+v[1]-20)*2e-6);g.normals.push(n[0],n[2],-n[1])}
 }
 }
 return groups;
}
