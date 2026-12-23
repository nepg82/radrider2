// Rad Rider 2 renderer: draws the whole frame onto one canvas.
// The logical frame is 360x540 (the same 2:3 shape as the original's 160x240); S is the pixel scale.
import {lg,V,poly,ell} from './gfx.js';
import {car,truck,pine} from './procedural.js';
import {dither} from './dither.js';
export const S=2,VW=360,VH=540,HZN=190;
const FOG='#cfd8d4';

export function createScene(cv){
const g=cv.getContext('2d',{willReadFrequently:true});cv.width=VW*S;cv.height=VH*S;
let cache=null,ck='';
function sprites(br){const k=''+br;if(k!==ck){ck=k;cache={c1:car('#c9473b','#a2322a','#4e1411',br),c2:car('#5389ba','#2f6190','#16314a',br),truck:truck(br),pine:pine()}}return cache}

const tmp=document.createElement('canvas'),tg=tmp.getContext('2d');
let NIGHT=false;
function glow(s,sc,br){const a=NIGHT?(br?1:.7):(br?.5:0);if(a<=0)return;g.globalCompositeOperation='lighter';
 for(const l of s.lights){const x=(l[0]-s.ax)*sc,y=(l[1]-s.ay)*sc,r=l[2]*sc*(NIGHT?2.4:1.4),rg=g.createRadialGradient(x,y,0,x,y,r);
  rg.addColorStop(0,'rgba(255,70,45,'+a+')');rg.addColorStop(1,'rgba(255,70,45,0)');g.fillStyle=rg;g.fillRect(x-r,y-r,2*r,2*r)}
 g.globalCompositeOperation='source-over'}
function put(s,x,y,sc,fa,rot,br,al=1,sh=1){
 if(NIGHT&&s.hl&&sh)beam(s.hl,x,y);
 g.save();g.translate(x,y);if(s.bk&&sh)ell(g,0,-1,s.sw*sc,s.sw*.18*sc,'rgba(0,0,0,.4)');if(rot)g.rotate(rot);g.globalAlpha=al;
 let src=s;
 if(fa>.01||NIGHT){tmp.width=s.width;tmp.height=s.height;tg.globalCompositeOperation='source-over';tg.clearRect(0,0,tmp.width,tmp.height);tg.drawImage(s,0,0);
  tg.globalCompositeOperation='source-atop';
  if(fa>.01){tg.globalAlpha=Math.min(1,fa);tg.fillStyle=FOG;tg.fillRect(0,0,tmp.width,tmp.height)}
  if(NIGHT){tg.globalAlpha=.68;tg.fillStyle='rgb(4,8,26)';tg.fillRect(0,0,tmp.width,tmp.height)}
  tg.globalAlpha=1;src=tmp}
 g.drawImage(src,-s.ax*sc,-s.ay*sc,s.w*sc,s.h*sc);
 if(s.lights.length&&al>=1)glow(s,sc,br);
 g.restore()}

const RH=210,Z0=40,hw=y=>RH*(y-HZN)/(VH-HZN);
// Headlight beam, ported from the original game: built in road space and drawn per scanline band, so it converges with the road.
// off = lateral offset in road half-widths, z = distance in world units (p = Z0/(z+Z0) is the perspective factor).
function beam(h,x,y){const k=VH-HZN,p0=(y-HZN)/k,zr=Z0/p0-Z0,z0=zr+h.zf,yN=HZN+Z0/(z0+Z0)*k,yF=HZN+Z0/(z0+h.len+Z0)*k,off=(x-180)/(RH*p0);
 if(yN-yF<2)return;
 const a=h.a*(1-Math.min(1,zr/450)*.5),n=12,L=[],R=[],Lc=[],Rc=[];
 for(let i=0;i<=n;i++){const t=i/n,yy=yF+(yN-yF)*t,p=(yy-HZN)/k,c=180+off*RH*p,hf=h.hw*RH*p*(1+.5*(1-t));   // t: 0 far end, 1 near end; far end spreads 1.5x
  L.push([c-hf,yy]);R.push([c+hf,yy]);Lc.push([c-hf*.5,yy]);Rc.push([c+hf*.5,yy])}
 const gr=g.createLinearGradient(0,yN,0,yF);gr.addColorStop(0,'rgba(255,238,185,'+a+')');gr.addColorStop(1,'rgba(255,238,185,0)');
 g.globalCompositeOperation='lighter';poly(g,L.concat(R.reverse()),gr);poly(g,Lc.concat(Rc.reverse()),gr);g.globalCompositeOperation='source-over'}
function strip(o,wf,col){const y0=HZN,y1=VH;
 const f=y=>[180+o*hw(y),wf*(y-HZN)/350+.35];
 const a=f(y0),b=f(y1);
 poly(g,[[a[0]-a[1],y0],[a[0]+a[1],y0],[b[0]+b[1],y1],[b[0]-b[1],y1]],col)}

// st = {night, fog, brake, lean (radians), dither, bits}; bikeFor(brake,night) returns the player's sprite
function draw(st,bikeFor){
 const night=st.night,F=st.fog,br=st.brake,lean=st.lean,SP=sprites(br);
 NIGHT=night;g.setTransform(S,0,0,S,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;
 g.fillStyle=V(g,0,HZN,'#6a98c4','#d2dad6');g.fillRect(0,0,VW,HZN);
 [['#93a8b0',18,.021,.7],['#6f8895',30,.034,2.1]].forEach(l=>{g.beginPath();g.moveTo(0,HZN);for(let x=0;x<=VW;x+=6)g.lineTo(x,HZN-l[1]*(.55+.45*Math.sin(x*l[2]+l[3])+.2*Math.sin(x*.09+l[3])));g.lineTo(VW,HZN);g.fillStyle=l[0];g.fill()});
 g.fillStyle=V(g,HZN,VH,'#78974c','#3a5829');g.fillRect(0,HZN,VW,VH-HZN);
 poly(g,[[180-hw(HZN),HZN],[180+hw(HZN),HZN],[180+hw(VH),VH],[180-hw(VH),VH]],V(g,HZN,VH,'#62646a','#2c2d31'));
 strip(-.94,3.2,'#e9e7dc');strip(.94,3.2,'#e9e7dc');
 for(let i=0;i<16;i+=1){const u0=i/16,u1=(i+.5)/16,y0=HZN+350*u0*u0,y1=HZ(u1),w0=.4+u0*u0*5,w1=.4+u1*u1*5;
  poly(g,[[180-w0,y0],[180+w0,y0],[180+w1,y1],[180-w1,y1]],'#e2b93a')}
 function HZ(u){return HZN+350*u*u}
 g.globalAlpha=F;g.fillStyle=lg(g,0,HZN-45,0,HZN+40,[[0,'rgba(207,216,212,0)'],[.55,FOG],[1,'rgba(207,216,212,0)']]);g.fillRect(0,HZN-45,VW,85);g.globalAlpha=1;
 if(night){g.fillStyle='rgba(4,8,26,.68)';g.fillRect(0,0,VW,VH)}   // darkens the backdrop; each sprite darkens itself so lights can sit in depth order
 const K=1.7,O=[];
 [[-1.55,214],[1.5,222],[-1.5,258],[1.45,280],[-1.45,330],[1.35,398]].forEach(a=>O.push({s:SP.pine,o:a[0],y:a[1],m:2.2}));
 O.push({s:SP.truck,o:.5,y:304,m:1},{s:SP.c2,o:-.5,y:262,m:1},{s:SP.c1,o:-.5,y:388,m:1},{s:bikeFor(br,night),o:.45,y:238,m:1},{s:SP.c1,o:.52,y:218,m:1});
 O.sort((a,b)=>a.y-b.y);
 for(const q of O){const sc=K*q.m*(q.y-HZN)/350;put(q.s,180+q.o*hw(q.y),q.y,sc,F*Math.max(0,Math.min(1,1-sc/q.m/1.15)),0,br)}
 put(bikeFor(br,night),180+lean*20,528,K*(528-HZN)/350,0,bikeFor(br,night).lean===false?0:lean,br);
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';
 if(st.dither)dither(g,cv,S,st.bits)}

return{draw}}
