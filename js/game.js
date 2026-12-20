// Game renderer: draws the simulation state in the original's 160x240 coordinates, scaled up for a sharp image.
// The road is drawn one scanline at a time from the track's curve data; sprites, beams and lights use the same perspective maths as the original.
import {lg,poly,ell} from './gfx.js';
import {car,truck,pine} from './procedural.js';
import {dither} from './dither.js';
import {curveAt} from './track.js';
import {W,H,HZ,Z0,RH,PY,PP,PZ} from './sim.js';
export const SCALE=4;
// Headlight beam look. Per-vehicle size and strength live in sprites.js (bikes) and procedural.js (cars): hl={hw,len,zf,a}.
export const BEAM={
  alpha:.75,   // overall strength; 1 = old look, lower = more translucent
  fade:1.8,    // fade-out curve along the beam: 1 = straight line, higher = longer, softer tail
  round:.5,    // roundness of the base at the vehicle end: 0 = flat, higher = rounder
  layers:3     // soft side edges: 1 = hard edge, 3-4 = gradual
};
const FOG='#cfd8d4',hz=n=>{n=(n+1013)|0;n=Math.imul(n^(n>>>16),2246822507);n=Math.imul(n^(n>>>13),3266489909);return(n^(n>>>16))>>>0};

export function createGame(cv,opt={}){
const g=cv.getContext('2d',{willReadFrequently:!!opt.dither});cv.width=W*SCALE;cv.height=H*SCALE;
const CX=new Float32Array(H),tmp=document.createElement('canvas'),tg=tmp.getContext('2d');
const TR=[car('#c9473b','#a2322a','#4e1411',false),car('#5389ba','#2f6190','#16314a',false),truck(false)],TREE=pine();
const STARS=Array.from({length:40},(_,i)=>[hz(i*3)%W,hz(i*3+1)%(HZ-10),hz(i*3+2)%628/100]);
let DK=0;

function glow(s,sc,br){const a=br?.5+.5*DK:.7*DK;if(a<=.02)return;g.globalCompositeOperation='lighter';
 for(const l of s.lights){const x=(l[0]-s.ax)*sc,y=(l[1]-s.ay)*sc,r=l[2]*sc*(1.4+DK),rg=g.createRadialGradient(x,y,0,x,y,r);
  rg.addColorStop(0,'rgba(255,70,45,'+a+')');rg.addColorStop(1,'rgba(255,70,45,0)');g.fillStyle=rg;g.fillRect(x-r,y-r,2*r,2*r)}
 g.globalCompositeOperation='source-over'}
function put(s,x,y,sc,fa,rot,br){
 g.save();g.translate(x,y);if(s.bk)ell(g,0,-.5,s.sw*sc,s.sw*.18*sc,'rgba(0,0,0,.4)');if(rot)g.rotate(rot);
 let src=s;
 if(fa>.01||DK>.02){tmp.width=s.width;tmp.height=s.height;tg.globalCompositeOperation='source-over';tg.clearRect(0,0,tmp.width,tmp.height);tg.drawImage(s,0,0);
  tg.globalCompositeOperation='source-atop';
  if(fa>.01){tg.globalAlpha=Math.min(1,fa);tg.fillStyle=FOG;tg.fillRect(0,0,tmp.width,tmp.height)}
  if(DK>.02){tg.globalAlpha=.68*DK;tg.fillStyle='rgb(4,8,26)';tg.fillRect(0,0,tmp.width,tmp.height)}
  tg.globalAlpha=1;src=tmp}
 g.drawImage(src,-s.ax*sc,-s.ay*sc,s.w*sc,s.h*sc);
 if(s.lights.length)glow(s,sc,br);
 g.restore()}
// Headlight beam in road space (same method as the original): off = lateral offset in road half-widths, zr = distance ahead.
// Built from soft layers, a rounded base at the vehicle end and an eased fade, all tuned by BEAM.
function beam(off,zr,h){const k=H-HZ,z0=zr+h.zf,yN=HZ+Z0/(z0+Z0)*k,yF=HZ+Z0/(z0+h.len+Z0)*k;if(yN-yF<1)return;
 const B=BEAM,a=h.a*B.alpha*DK*(1-Math.min(1,zr/450)*.5),n=12,P=[];
 for(let i=0;i<=n;i++){const t=i/n,yy=yF+(yN-yF)*t,p=(yy-HZ)/k;   // t: 0 far end, 1 near end
  P.push([CX[Math.max(HZ+1,Math.min(H-1,Math.round(yy)))]+off*RH*p,yy,h.hw*RH*p*(1+.5*(1-t))])}   // [centre x, y, half-width]
 const hf0=P[n][2],ry=hf0*B.round,yS=yN+ry,gr=g.createLinearGradient(0,yS,0,yF),span=yS-yF;
 for(let j=0;j<=14;j++){const y=yS-span*j/14,al=y>yN?.35+.65*(yS-y)/ry:Math.pow(Math.max(0,Math.min(1,(y-yF)/(yN-yF))),B.fade),v=Math.max(0,a*al);gr.addColorStop(j/14,'rgba(255,238,185,'+(Number.isFinite(v)?v:0).toFixed(4)+')')}
 g.globalCompositeOperation='lighter';g.globalAlpha=2/B.layers;
 for(let l=0;l<B.layers;l++){const f=1-l/B.layers*.6,pts=P.map(q=>[q[0]-q[2]*f,q[1]]);
  for(let m=1;m<=8;m++){const th=Math.PI-Math.PI*m/8;pts.push([P[n][0]+hf0*f*Math.cos(th),yN+ry*f*Math.sin(th)])}   // rounded base
  for(let i=n;i>=0;i--)pts.push([P[i][0]+P[i][2]*f,P[i][1]]);
  poly(g,pts,gr)}
 g.globalAlpha=1;g.globalCompositeOperation='source-over'}
const T=(s,x,y,c,al)=>{g.fillStyle=c;g.textAlign=al||'left';g.fillText(s,x,y)};

// s = snapshot from sim.js; bikeFor(braking,night) returns the player's sprite
function render(s,bikeFor){
 const {pos,px,cars,inv,lean,state,sc,blink,bg,lives,braking}=s;DK=s.dk;
 g.setTransform(SCALE,0,0,SCALE,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 g.save();if(state==='play'&&(inv>1.2||Math.abs(px)>1.05))g.translate(Math.round((Math.random()-.5)*3),0);
 g.fillStyle=lg(g,0,0,0,HZ,[[0,'#6a98c4'],[1,'#d2dad6']]);g.fillRect(0,0,W,HZ);
 if(DK>.05)for(const q of STARS){g.globalAlpha=DK*Math.max(0,.45+.55*Math.sin(blink*2.5+q[2]));g.fillStyle='#fff';g.fillRect(q[0],q[1],1,1)}
 g.globalAlpha=1;
 for(const[col,base,amp,f,ph,sp]of[['#93a8b0',8,6,.021,.7,.5],['#6f8895',16,9,.034,2.1,1]]){g.beginPath();g.moveTo(0,HZ);
  for(let x=0;x<=W;x+=2)g.lineTo(x,HZ-(base+amp*Math.sin((x+bg*sp)*f*2.4+ph)+amp*.5*Math.sin((x+bg*sp)*.13)));g.lineTo(W,HZ);g.fillStyle=col;g.fill()}
 // road, one scanline at a time
 let x=W/2,dx=0;g.fillStyle='#4f6e2f';g.fillRect(0,HZ,W,H-HZ);
 for(let y=H-1;y>HZ;y--){const p=(y-HZ)/(H-HZ),zr=Z0/p-Z0,zw=pos+zr;dx+=curveAt(zw)*.004;x+=dx;
  const cx=x-px*RH*p,rw=RH*p,b=Math.floor(zw/16)&1,ci=Math.round(cx),rr=Math.round(rw),rm=Math.round(rw*1.1),lw=Math.max(1,Math.round(rw*.04));CX[y]=cx;
  g.fillStyle=b?'#78974c':'#6c8b42';g.fillRect(0,y,W,1);
  g.fillStyle=b?'#c9473b':'#e9e7dc';g.fillRect(ci-rm,y,rm*2,1);
  g.fillStyle=b?'#62646a':'#5a5c61';g.fillRect(ci-rr,y,rr*2,1);
  g.fillStyle='#e9e7dc';g.fillRect(ci-Math.round(rw*.92),y,lw,1);g.fillRect(ci+Math.round(rw*.92)-lw,y,lw,1);
  if(b){g.fillStyle='#e2b93a';g.fillRect(Math.round(cx-lw/2),y,lw,1)}}
 g.globalAlpha=.55;g.fillStyle=lg(g,0,HZ-14,0,HZ+16,[[0,'rgba(207,216,212,0)'],[.55,FOG],[1,'rgba(207,216,212,0)']]);g.fillRect(0,HZ-14,W,30);g.globalAlpha=1;
 if(DK>.02){g.globalAlpha=.68*DK;g.fillStyle='rgb(4,8,26)';g.fillRect(0,0,W,H);g.globalAlpha=1}
 // everything standing on the road, far to near
 const L=[];
 for(let i=Math.floor(pos/36);i<=Math.floor((pos+600)/36);i++){const hh=Math.imul(i,2654435761)>>>0;if((hh>>>6)%4===0)continue;
  L.push({z:i*36,k:'s',ty:(hh>>>1)%3,off:((hh&1)?1:-1)*(1.3+((hh>>>3)%5)*.22)})}
 for(const c of cars)if(c.z-pos<600)L.push({z:c.z,k:'c',ty:c.ty,off:c.lane,sg:c.st?c.dir:0});
 L.push({z:pos+PZ,k:'p'});L.sort((a,b)=>b.z-a.z);
 const bl=Math.floor(blink*5)%2;
 for(const o of L){const zr=o.z-pos;if(zr<-8)continue;
  const p=Z0/(zr+Z0),y=HZ+p*(H-HZ),yi=Math.min(H-1,Math.max(HZ+1,Math.round(y))),fa=Math.min(.85,Math.max(0,(zr-60)/520)*.85);
  if(o.k==='p'){if(state!=='over'&&!(inv>0&&Math.floor(inv*10)%2)){const sx=W/2+lean*9,bike=bikeFor(braking,DK>.35);
    if(DK>.05)beam((sx-CX[PY])/(RH*PP),PZ,bike.hl);
    put(bike,Math.round(sx),PY,RH*PP*.62/96,0,lean,braking)}}
  else if(o.k==='c'){const sp=TR[o.ty],w=RH*p*.62,cx=CX[yi]+o.off*RH*p;
   if(DK>.05)beam(o.off,zr,sp.hl);
   put(sp,cx,Math.round(y),w/96,fa,0,false);
   if(o.sg&&bl){const q=Math.max(1.5,w*.12);g.fillStyle='#ffb000';g.fillRect(cx+o.sg*w*.46-q/2,y-sp.h*(w/96)*.5,q,q)}}
  else if(zr>-2)put(TREE,CX[yi]+o.off*RH*p,Math.round(y),RH*p*(o.ty===2?.4:.7)/64,fa,0,false)}
 g.restore();
 // HUD and screens
 g.font='bold 9px "Courier New",monospace';g.textBaseline='top';
 g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,0,W,14);
 T('SC '+String(sc).padStart(5,'0'),4,3,'#e9e7dc');
 for(let i=0;i<lives;i++){g.fillStyle='#e9e7dc';g.beginPath();g.arc(W-8-i*9,7,3,0,7);g.fill()}
 if(state==='title'||state==='over'){g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,70,W,80);g.font='bold 15px "Courier New",monospace';
  T(state==='title'?'RAD RIDER 2':'GAME OVER',W/2,82,'#fff','center');g.font='bold 9px "Courier New",monospace';
  T(state==='over'?'SC '+sc+'   BEST '+Math.max(s.best,sc):'BEST '+s.best,W/2,108,'#e9e7dc','center');
  if(state==='title'||s.overT>1)T('TAP TO '+(state==='title'?'START':'RESTART'),W/2,126,'#e2b93a','center');g.textAlign='left'}
 g.setTransform(1,0,0,1,0,0);
 if(opt.dither)dither(g,cv,2,opt.dither)}
return{render}}