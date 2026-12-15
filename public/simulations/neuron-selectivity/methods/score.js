export function score(csv){
 const lines=csv.trim().split(/\r?\n/);
 if(lines.shift().trim()!=='command,A,B,extra'||!lines.length)throw Error('Use the example header and at least one trial.');
 const rows=['00','10','01','11'].map(c=>({c,n:0,a:0,b:0,x:0,j:0,e:0}));
 lines.forEach((line,i)=>{
  const s=line.trim();
  if(!/^[01]{2},[01],[01],[01]$/.test(s))throw Error('Check row '+(i+2)+'. Use two command bits and three binary values.');
  const [c,a,b,x]=s.split(','),r=rows.find(v=>v.c===c);
  r.n++;r.a+=+a;r.b+=+b;r.x+=+x;r.j+=a*b;r.e+=Number(a+b===c&&x==='0');
 });
 return rows.map(({c,n,a,b,x,j,e})=>n?[c,n,a/n,b/n,x/n,e/n,(j*n-a*b)/(n*n)]:[c,0,null,null,null,null,null]);
}