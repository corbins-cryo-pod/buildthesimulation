// Twofold scene contrast, bounded by the projector and constrained to the
// exact pre-blur camera-frame mean. No electrode currents go into this rule.
export function compensate(input){
 let total=0
 for(const x of input)total+=x
 const out=new Float32Array(input.length)
 if(total<=0 || total>=input.length){out.set(input);return out}
 let l=-2,r=1
 const target=total/input.length
 // Clip 2*x+b and adjust b by bisection. Piecewise linear and monotone.
 for(let t=0;t<23;t++){
  const b=.5*(l+r)
  let sum=0
  for(let i=0;i<input.length;i++){
   const x=2*input[i]+b
   sum+=Math.max(0,Math.min(x,1))
  }
  if(sum/input.length<target) l=b
  else r=b
 }
 for(let i=0;i<input.length;i++)out[i]=Math.max(0,Math.min(1,2*input[i]+.5*(l+r)))
 return out
}
