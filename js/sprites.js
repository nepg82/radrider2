// Sprite loading: one PNG per vehicle on a fixed canvas (400x400, tire contact point at (200,388)).
// Magenta background is keyed out, see-through spots inside the silhouette are filled, and every cluster of pure red (#FF0000) pixels
// becomes a light: dimmed when off, as drawn for the tail light, brightened for brakes, with bloom centred on those pixels.
export const loadImg=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=u});
export function prep(img){const w=img.width,h=img.height,n=w*h,c=document.createElement('canvas');c.width=w;c.height=h;
 const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);const id=x.getImageData(0,0,w,h),d=id.data;
 for(let i=0;i<n;i++){const o=i*4,m=Math.min(d[o],d[o+2])-d[o+1];
  if(m>40){d[o+3]=m>150?0:Math.min(d[o+3],255*(150-m)/110);d[o]=Math.min(d[o],d[o+1]+20);d[o+2]=Math.min(d[o+2],d[o+1]+20)}}
 const A=new Uint8Array(n),O=new Uint8Array(n),core=new Uint8Array(n),st=[];
 for(let i=0;i<n;i++)A[i]=d[i*4+3];
 for(let q=0;q<w;q++)st.push(q,(h-1)*w+q);for(let q=0;q<h;q++)st.push(q*w,q*w+w-1);
 while(st.length){const i=st.pop();if(O[i]||A[i]>20)continue;O[i]=1;const q=i%w;if(q>0)st.push(i-1);if(q<w-1)st.push(i+1);if(i>=w)st.push(i-w);if(i<n-w)st.push(i+w)}
 for(let y=2;y<h-2;y++)for(let q=2;q<w-2;q++){let ok=1;for(let dy=-2;dy<=2&&ok;dy++)for(let dx=-2;dx<=2;dx++)if(O[(y+dy)*w+q+dx]){ok=0;break}core[y*w+q]=ok}
 for(let y=0;y<h;y++)for(let q=0;q<w;q++){const i=y*w+q,o=i*4;if(!core[i])continue;
  if(A[i]<230){let R=0,G=0,B=0,k=0;
   for(let rad=6;rad<=18&&!k;rad+=12)for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){const xx=q+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const j=yy*w+xx;if(A[j]>=230){R+=d[j*4];G+=d[j*4+1];B+=d[j*4+2];k++}}
   if(k){d[o]=R/k;d[o+1]=G/k;d[o+2]=B/k}}
  d[o+3]=255}
 x.putImageData(id,0,0);return{c,d,w,h}}
// Lamp colour is #FF0000, with a little slack for export rounding. Other reds are left as ordinary artwork.
const isLamp=(d,o)=>d[o+3]>200&&d[o]>=245&&d[o+1]<=12&&d[o+2]<=12;
export function lights(d,w,h){const n=w*h,M=new Uint8Array(n),seen=new Uint8Array(n),out=[];
 for(let i=0;i<n;i++){M[i]=isLamp(d,i*4)?1:0}
 for(let s=0;s<n;s++){if(!M[s]||seen[s])continue;let sx=0,sy=0,c=0;const st=[s];seen[s]=1;
  while(st.length){const i=st.pop(),x=i%w,y=(i/w)|0;sx+=x;sy+=y;c++;
   for(const j of[x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1])if(j>=0&&M[j]&&!seen[j]){seen[j]=1;st.push(j)}}
  if(c>=8)out.push([sx/c,sy/c,Math.sqrt(c/Math.PI)*1.2,c])}
 return out.sort((a,b)=>b[3]-a[3]).slice(0,8)}
export function tint(P,mode){const{d,w,h}=P,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),id=x.createImageData(w,h),o=id.data;
 for(let i=0;i<w*h*4;i+=4){const m=isLamp(d,i)?1:0,f=mode<0?-.55*m:.45*m;
  for(let q=0;q<3;q++)o[i+q]=f<0?d[i+q]*(1+f):d[i+q]+(255-d[i+q])*f;o[i+3]=d[i+3]}
 x.putImageData(id,0,0);return c}
export function buildVehicle(img,k0=.23,opt={}){const P=prep(img),w=P.w,h=P.h,k=k0*400/w,L=lights(P.d,w,h),out={n:L.length};
 for(const[key,m,mode]of[['off',0,-1],['tail',1.8,0],['brake',3,1]]){const c=mode?tint(P,mode):P.c;c.w=w*k;c.h=h*k;c.ax=w/2*k;c.ay=h*.97*k;c.bk=1;c.hl=opt.hl||{hw:.2,len:80,zf:18,a:.45};c.sw=opt.sw??17*k0/.23;c.lean=opt.lean!==false;c.lights=m?L.map(l=>[l[0]*k,l[1]*k,l[2]*k*m]):[];out[key]=c}
 return out}
