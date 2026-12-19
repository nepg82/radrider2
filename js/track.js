// Track layout and curve lookup, ported unchanged from the original game.
const DEFSEC=[[500,0],[450,.8],[350,0],[500,-1],[300,0],[600,1.2],[400,-.6],[500,0],[450,-1.4],[400,.5]];
let SEC,N,ST,TOT,CM=1;
export const setCM=v=>{CM=v};
export function setTrack(sec){SEC=sec||DEFSEC;N=SEC.length;ST=[];TOT=0;SEC.forEach(q=>{ST.push(TOT);TOT+=q[0]})}
setTrack();
// seeded generator: the same route always has the same curves
export function makeSections(seed,sharp,len){
 let a=seed;const R=()=>{a=(a+0x6D2B79F5)|0;let q=Math.imul(a^(a>>>15),1|a);q=(q+Math.imul(q^(q>>>7),61|q))^q;return((q^(q>>>14))>>>0)/4294967296};
 const out=[[600,0]];let tot=600,sg=R()<.5?-1:1;
 while(tot<len+1200){
  const cl=350+R()*400,cr=sg*sharp*(.4+.6*R());
  out.push([cl,cr]);tot+=cl;
  if(R()<.35){sg=-sg}else{const sl=200+R()*300;out.push([sl,0]);tot+=sl;if(R()<.5)sg=-sg}}
 out.push([1500,0]);return out}
export function curveAt(z){z=((z%TOT)+TOT)%TOT;let i=0;while(i<N-1&&z>=ST[i+1])i++;
 const b=Math.min(1,(z-ST[i])/200),pc=SEC[(i+N-1)%N][1],c=SEC[i][1];return(pc+(c-pc)*b*b*(3-2*b))*CM}
