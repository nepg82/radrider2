// Code-drawn vehicles and trees. Temporary: these get replaced by PNG sprites one at a time.
import {mk,V,Hh,poly,ell,rr} from './gfx.js';

// How far ahead of the car or truck its headlight beam starts, in world units (the player's bike uses zf in sprites.js). Higher = further up the road.
export const HEAD_AHEAD=20;

export function car(c1,c2,c3,br){const c=mk(96,64),g=c.g,t=br?'#ff3326':'#9c1812';
 ell(g,48,60,46,5,'rgba(0,0,0,.4)');
 rr(g,5,46,15,16,4,'#101010');rr(g,76,46,15,16,4,'#101010');
 rr(g,4,26,88,28,7,V(g,26,54,c1,c3));
 poly(g,[[16,28],[80,28],[73,5],[23,5]],V(g,5,28,c1,c2));
 poly(g,[[26,9],[70,9],[75,25],[21,25]],V(g,9,25,'#37485a','#0c1419'));
 poly(g,[[30,10],[40,10],[34,25],[24,25]],'rgba(255,255,255,.14)');
 g.fillStyle='rgba(255,255,255,.25)';g.fillRect(23,5,50,1.5);
 rr(g,3,45,90,9,3,V(g,45,54,'#3d3f43','#16171a'));
 rr(g,6,31,20,8,2,t);rr(g,70,31,20,8,2,t);
 rr(g,37,40,22,8,1,'#e7e3cc');g.fillStyle='#666';g.fillRect(40,43,16,2);
 c.hl={hw:.36,len:110,zf:HEAD_AHEAD,a:.4};c.lights.push([16,35,br?15:8],[80,35,br?15:8]);return c}

export function truck(br){const c=mk(96,88),g=c.g,t=br?'#ff3326':'#9c1812';
 ell(g,48,84,46,5,'rgba(0,0,0,.4)');
 rr(g,6,62,16,24,4,'#101010');rr(g,74,62,16,24,4,'#101010');
 rr(g,4,2,88,62,3,Hh(g,4,92,'#a8aaa2','#e3e3da','#92948c'));
 g.fillStyle='rgba(0,0,0,.13)';for(let x=12;x<92;x+=10)g.fillRect(x,4,1.5,58);
 g.fillStyle='#b8352a';g.fillRect(4,44,88,5);
 g.fillStyle='rgba(0,0,0,.45)';g.fillRect(47,4,2,58);g.fillRect(43,30,2,9);g.fillRect(51,30,2,9);
 g.fillStyle='rgba(255,255,255,.35)';g.fillRect(6,3,84,2);
 rr(g,8,62,80,6,2,'#26282a');rr(g,6,70,84,7,2,V(g,70,77,'#6e7173','#2b2d2f'));
 rr(g,9,55,11,7,2,t);rr(g,76,55,11,7,2,t);
 rr(g,22,66,3,14,1,'#191919');rr(g,71,66,3,14,1,'#191919');
 c.hl={hw:.36,len:100,zf:HEAD_AHEAD,a:.4};c.lights.push([14.5,58.5,br?14:8],[81.5,58.5,br?14:8]);return c}

// ---- roadside trees: more detailed pine, round-canopy tree and bush (drawn in code, with seeded variation) ----
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;
export function pine(){const c=mk(64,96),g=c.g,r=seeded(7);
 ell(g,32,93,17,3.4,'rgba(0,0,0,.35)');
 rr(g,28,74,8,21,2,Hh(g,28,36,'#2b1d13','#664830','#22160e'));
 g.fillStyle='rgba(0,0,0,.28)';for(let y=77;y<93;y+=3.5)g.fillRect(29,y,6,.9);
 for(let k=0;k<5;k++){const y=3+k*13.2,w=8+k*5.6,h=24+k*2,n=7,pts=[[32,y]];
  for(let i=n;i>=0;i--)pts.push([32+w-2*w*i/n,y+h-(i%2?6:0)+(r()-.5)*1.6]);   // jagged branch tips
  poly(g,pts,Hh(g,32-w,32+w,'#79a95a','#3f7535','#163a1b'));
  poly(g,[[32,y+1],[32-w*.5,y+h*.55],[32-w*.8,y+h*.85],[32-w*.3,y+h*.7]],'rgba(200,235,150,.16)');
  g.fillStyle='rgba(0,0,0,.2)';g.fillRect(32-w*.9,y+h-3,w*1.8,2)}
 return c}
function blob(g,x,y,rad,r,a,b,d){const rg=g.createRadialGradient(x-rad*.35,y-rad*.4,rad*.1,x,y,rad);rg.addColorStop(0,a);rg.addColorStop(.6,b);rg.addColorStop(1,d);ell(g,x,y,rad,rad*.92,rg)}
export function oak(){const c=mk(72,90),g=c.g,r=seeded(23);
 ell(g,36,88,24,4,'rgba(0,0,0,.35)');
 rr(g,31,50,10,38,3,Hh(g,31,41,'#2e2016','#6a4b31','#241810'));
 for(const[x,y,q]of[[36,28,22],[22,40,16],[50,40,16],[36,44,19],[26,22,13],[47,24,13]])blob(g,x,y,q,r,'#8fc063','#4f8c3c','#27552a');
 for(let i=0;i<70;i++){const a=r()*6.28,d=Math.sqrt(r())*26,x=36+Math.cos(a)*d,y=32+Math.sin(a)*d*.8;ell(g,x,y,1.4,1,r()<.5?'rgba(210,240,150,.35)':'rgba(10,40,15,.3)')}
 return c}
export function bush(){const c=mk(40,28),g=c.g;
 ell(g,20,26,15,2.6,'rgba(0,0,0,.3)');
 for(const[x,y,q]of[[20,15,11],[10,19,8],[30,19,8]])blob(g,x,y,q,null,'#86b95c','#4a8438','#254f27');
 return c}
