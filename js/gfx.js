// Small canvas drawing helpers shared by the sprite code.
export function mk(w,h){const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const x=c.getContext('2d');x.scale(2,2);c.w=w;c.h=h;c.ax=w/2;c.ay=h;c.g=x;c.lights=[];return c}
export function lg(g,x0,y0,x1,y1,s){const k=g.createLinearGradient(x0,y0,x1,y1);s.forEach(a=>k.addColorStop(a[0],a[1]));return k}
export const V=(g,y0,y1,a,b)=>lg(g,0,y0,0,y1,[[0,a],[1,b]]);
export const Hh=(g,x0,x1,a,b,c)=>lg(g,x0,0,x1,0,[[0,a],[.5,b],[1,c]]);
export function poly(g,p,f){g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fillStyle=f;g.fill()}
export function ell(g,x,y,rx,ry,f){g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fillStyle=f;g.fill()}
export function rr(g,x,y,w,h,r,f){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=f;g.fill()}
