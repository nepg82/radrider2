// Code-drawn vehicles and trees. Temporary: these get replaced by PNG sprites one at a time.
import {mk,V,Hh,poly,ell,rr} from './gfx.js';

// How far ahead of the car or truck its headlight beam starts, in world units (the player's bike uses zf in sprites.js). Higher = further up the road.
const HEAD_AHEAD=20;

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

export function pine(){const c=mk(64,96),g=c.g;
 ell(g,32,93,18,3.5,'rgba(0,0,0,.35)');
 rr(g,28,74,8,20,2,Hh(g,28,36,'#2e1f14','#5a3d26','#24170f'));
 for(let k=0;k<4;k++){const y=6+k*17,w=14+k*7;
  poly(g,[[32,y],[32+w,y+30],[32-w,y+30]],Hh(g,32-w,32+w,'#5f8f47','#36662f','#14301a'));
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(32-w+2,y+27,2*w-4,3)}
 return c}