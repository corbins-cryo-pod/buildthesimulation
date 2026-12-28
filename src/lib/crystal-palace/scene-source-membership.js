// Exact own-data current Three membership only. This helper cannot brand a
// source, renderable, geometry, placement, hand or operational authority.
import {Scene} from 'three';
export const sourceOwn=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o??{},k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
export function sourceChildren(parent){
 try{
  const a=sourceOwn(parent,'children'),n=sourceOwn(a,'length');
  if(!Array.isArray(a)||Object.getPrototypeOf(a)!==Array.prototype||!Number.isSafeInteger(n)||n<0||Reflect.ownKeys(a).length!==n+1)return null;
  const seen=new Set(),result=[];for(let i=0;i<n;i++){const child=sourceOwn(a,String(i));if(!child||typeof child!=='object'||seen.has(child)||sourceOwn(child,'parent')!==parent)return null;seen.add(child);result.push(child);}
  return result;
 }catch{return null;}
}
export function sourceDirectChild(parent,child){return sourceOwn(child,'parent')===parent&&sourceChildren(parent)?.includes(child)===true;}
export function sourceSceneChildren(scene){return Object.getPrototypeOf(scene??{})===Scene.prototype&&sourceOwn(scene,'parent')===null?sourceChildren(scene):null;}
export function sourceSceneRoot(scene,root){return sourceSceneChildren(scene)?.includes(root)===true&&typeof sourceOwn(root,'visible')==='boolean';}
export function sourcePathToRoot(node,root){
 try{
  const path=[],seen=new Set();for(let p=node;p;p=sourceOwn(p,'parent')){
   if(seen.has(p)||typeof sourceOwn(p,'visible')!=='boolean')return null;seen.add(p);path.push(p);if(p===root)return path;
   const parent=sourceOwn(p,'parent');if(!parent||!sourceDirectChild(parent,p))return null;
  }
  return null;
 }catch{return null;}
}
export function sourceOwnVisible(root){const value=sourceOwn(root,'visible');return typeof value==='boolean'?value:null;}
