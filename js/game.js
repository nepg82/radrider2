// Game renderer: draws the simulation state in the original's 160x240 coordinates, scaled up for a sharp image.
// The road is drawn one scanline at a time from the track's curve data; sprites, beams and lights use the same perspective maths as the original.
import {lg,poly,ell} from './gfx.js';
import {car,truck,pine,oak,bush} from './procedural.js';
import {dither} from './dither.js';
import {curveAt} from './track.js';
import {W,H,HZ,Z0,RH,PY,PP,PZ} from './sim.js';
import {CITY,hz,cityAt,bFl,litAlpha} from './city.js';
export const SCALE=4;
// Headlight beam look. Per-vehicle size and strength live in sprites.js (bikes) and procedural.js (cars): hl={hw,len,zf,a}.
// Fog: 1 = the original look, 0 = none. This scales every fog effect (ground, hills, horizon haze, distant vehicles and trees).
export const FOG_AMOUNT=.7;
export const BEAM={
  alpha:.75,   // overall strength; 1 = old look, lower = more translucent
  fade:1.8,    // fade-out curve along the beam: 1 = straight line, higher = longer, softer tail
  round:.5,    // roundness of the base at the vehicle end: 0 = flat, higher = rounder
  layers:3     // soft side edges: 1 = hard edge, 3-4 = gradual
};
const FOG='#cfd8d4';

export function createGame(cv,opt={}){
const g=cv.getContext('2d',{willReadFrequently:!!opt.dither});cv.width=W*SCALE;cv.height=H*SCALE;
const CX=new Float32Array(H+2),tmp=document.createElement('canvas'),tg=tmp.getContext('2d');
const asSet=c=>({off:c,tail:c,brake:c}),TREES=[pine(),oak(),bush()],VAR=new WeakMap();
let CARS=[asSet(car('#c9473b','#a2322a','#4e1411',false)),asSet(car('#5389ba','#2f6190','#16314a',false))],TRUCKS=[asSet(truck(false))];
// pools of PNG vehicle sets from sprites.json; an empty pool keeps the code-drawn default. Each car gets a random variant when it first appears.
const setTraffic=p=>{if(p.cars&&p.cars.length)CARS=p.cars;if(p.trucks&&p.trucks.length)TRUCKS=p.trucks};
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


// ---- environment: colours, sky, hills, and the road and ground as smooth polygon bands ----
const FOGC=[207,216,212],NITE=[4,8,26],BZ=16,FARZ=900;
const mixa=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],css=c=>'rgb('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+')',sc3=(c,f)=>[c[0]*f,c[1]*f,c[2]*f];
const shade=c=>mixa(c,NITE,.68*DK),tone=(c,f)=>css(shade(mixa(c,FOGC,f))),c01=v=>Math.max(0,Math.min(1,v));
const GRN=[[104,138,64],[116,150,72],[94,126,58],[124,154,82],[86,118,54],[110,144,68],[100,132,62],[120,148,76]];
const DIRT=[146,128,92],RUMA=[201,71,59],RUMB=[233,231,220],ASPH=[[96,98,104],[90,92,98]],WEAR=[80,82,88],PATCH=[[70,72,78],[110,112,118]],LINE=[233,231,220],DASH=[226,185,58];
const US=[1.32,1.8,2.5,3.6,5.2,8,13,40];   // lateral edges of the meadow patches, in road half-widths
const CLOUDS=[[20,26,1],[80,18,.7],[130,34,1.2],[50,44,.8],[105,50,.6]];
const yOf=zr=>HZ+Z0/(Math.max(zr,1-Z0)+Z0)*(H-HZ);
// x at a (possibly fractional) screen row y, for lateral offset u in road half-widths
function roadX(y,u){const y0=Math.floor(y),f=y-y0;return CX[y0]*(1-f)+CX[y0+1]*f+u*RH*(y-HZ)/(H-HZ)}
function strip(ua,ub,yT,yB){g.beginPath();g.moveTo(roadX(yT,ua),yT);for(let y=Math.floor(yT)+1;y<yB;y++)g.lineTo(roadX(y,ua),y);g.lineTo(roadX(yB,ua),yB);
 g.lineTo(roadX(yB,ub),yB);for(let y=Math.ceil(yB)-1;y>yT;y--)g.lineTo(roadX(y,ub),y);g.lineTo(roadX(yT,ub),yT);g.closePath();g.fill()}
function drawSky(bg,blink){const d=DK;
 g.fillStyle=lg(g,0,0,0,HZ,[[0,css(mixa([80,130,192],[5,9,26],d))],[1,css(mixa([214,224,222],[28,38,70],d))]]);g.fillRect(0,0,W,HZ);
 const gl=4*d*(1-d);   // dusk / dawn glow
 if(gl>.02){g.globalCompositeOperation='lighter';g.fillStyle=lg(g,0,HZ-56,0,HZ,[[0,'rgba(255,120,50,0)'],[1,'rgba(255,120,50,'+(gl*.5).toFixed(3)+')']]);g.fillRect(0,HZ-56,W,56);g.globalCompositeOperation='source-over'}
 if(d>.3)for(const q of STARS){g.globalAlpha=c01((d-.3)/.5)*Math.max(0,.45+.55*Math.sin(blink*2.5+q[2]));g.fillStyle='#fff';g.fillRect(q[0],q[1],1,1)}
 g.globalAlpha=1;
 const wrap=(x,m)=>((x%m)+m)%m,cc=css(mixa([255,255,255],[55,65,100],d));
 g.fillStyle=cc;for(const[cx0,cy,s]of CLOUDS){const x=wrap(cx0-bg*.25*s,W+80)-40;g.globalAlpha=.6*(1-.55*d);
  ell(g,x,cy,16*s,4*s,cc);ell(g,x-9*s,cy+1,10*s,3.4*s,cc);ell(g,x+10*s,cy+1.5,11*s,3.2*s,cc);ell(g,x+2*s,cy-3*s,9*s,3.6*s,cc)}
 g.globalAlpha=1;
 const alt=1-d*1.25,sa=c01((alt+.2)/.6);   // the sun sinks and fades through dusk; dawn runs the same way backwards
 if(sa>.01){const sx=wrap(W*.72-bg*.12,W),sy=HZ+8-(alt+.25)/1.25*(HZ-26),warm=c01(1-alt*1.7),sc=mixa([255,240,185],[255,140,60],warm),gr=34+warm*14,rgb=(sc[0]|0)+','+(sc[1]|0)+','+(sc[2]|0);
  g.globalAlpha=sa;g.globalCompositeOperation='lighter';let rg=g.createRadialGradient(sx,sy,0,sx,sy,gr);rg.addColorStop(0,'rgba('+rgb+',.5)');rg.addColorStop(1,'rgba('+rgb+',0)');
  g.fillStyle=rg;g.fillRect(sx-gr,sy-gr,2*gr,2*gr);g.globalCompositeOperation='source-over';
  rg=g.createRadialGradient(sx,sy,0,sx,sy,7.5);rg.addColorStop(0,'#fffbe8');rg.addColorStop(1,css(sc));ell(g,sx,sy,7.5,7.5,rg);g.globalAlpha=1}
 const am=(d-.3)/.6;
 if(am>0){const mx=wrap(W*.28-bg*.12,W),my=HZ-8-c01(am)*(HZ-40),a=c01(am);
  g.globalCompositeOperation='lighter';let rg=g.createRadialGradient(mx,my,0,mx,my,24);rg.addColorStop(0,'rgba(190,205,235,'+(.25*a).toFixed(3)+')');rg.addColorStop(1,'rgba(190,205,235,0)');g.fillStyle=rg;g.fillRect(mx-24,my-24,48,48);g.globalCompositeOperation='source-over';
  g.globalAlpha=a;rg=g.createRadialGradient(mx-2,my-2,1,mx,my,6.5);rg.addColorStop(0,'#f6f8fc');rg.addColorStop(1,'#bcc6d8');ell(g,mx,my,6.5,6.5,rg);
  ell(g,mx-2,my+1,1.6,1.4,'rgba(110,122,150,.35)');ell(g,mx+2,my-2,1.2,1.1,'rgba(110,122,150,.3)');ell(g,mx+1.5,my+2.5,1.4,1.2,'rgba(110,122,150,.3)');g.globalAlpha=1}}
function drawHills(bg){
 for(const[col,base,amp,f,ph,sp,fk]of[[[150,168,180],12,5,.017,.7,.35,.55],[[118,146,150],20,8,.028,2.1,.6,.32],[[78,112,86],26,6,.043,4,1,.12]]){
  g.beginPath();g.moveTo(0,HZ);for(let x=0;x<=W;x+=2)g.lineTo(x,HZ-(base+amp*Math.sin((x+bg*sp)*f*2.4+ph)+amp*.5*Math.sin((x+bg*sp)*.13)+amp*.25*Math.sin((x+bg*sp)*.37)));g.lineTo(W,HZ);
  g.fillStyle=lg(g,0,HZ-base-amp*1.7,0,HZ,[[0,css(shade(mixa(col,FOGC,fk*FOG_AMOUNT)))],[1,css(shade(mixa(col,FOGC,Math.min(.9,fk+.35)*FOG_AMOUNT)))]]);g.fill()}}
function drawGround(pos){
 const k0=Math.floor(pos/BZ),yFar=Math.round(yOf(FARZ)*SCALE)/SCALE;
 g.fillStyle=tone([108,140,68],.82*FOG_AMOUNT);g.fillRect(0,HZ,W,yFar-HZ+.6);
 g.fillStyle=tone(DIRT,.82*FOG_AMOUNT);strip(-1.32,1.32,HZ,yFar+.6);g.fillStyle=tone([160,100,86],.82*FOG_AMOUNT);strip(-1.1,1.1,HZ,yFar+.6);g.fillStyle=tone(ASPH[0],.82*FOG_AMOUNT);strip(-1,1,HZ,yFar+.6);
 for(let k=Math.floor((pos+FARZ)/BZ);k>=k0;k--){   // far to near; each band overlaps the next by a little so no seams show
  const zn=k*BZ-pos,zf=zn+BZ,sn=v=>Math.round(v*SCALE)/SCALE,yB=sn(Math.min(H,yOf(zn))),yT=sn(Math.max(HZ,yOf(zf))),thick=yB-yT;if(thick<.05)continue;   // band edges snap to whole device pixels, so layers don't blend at the seams
  const b=k&1,zm=(zn+zf)/2,fg=FOG_AMOUNT*Math.min(.88,Math.pow(Math.max(0,zm)/1000,1.15)),h1=hz(k*7+3),yE=yB+.6,gm=b?1.05:.95;
  if(cityAt(k*BZ+BZ/2)){g.fillStyle=tone([92,94,92],fg);g.fillRect(0,yT,W,yE-yT);g.fillStyle=tone(sc3(SIDEW,.96+((h1>>>9)%8)/100),fg);strip(-1.62,1.62,yT,yE);g.fillStyle=tone(CURB,fg);strip(-1.08,1.08,yT,yE)}
  else{
  g.fillStyle=tone(sc3(GRN[h1%8],gm),fg);g.fillRect(0,yT,W,yE-yT);
  if(thick>.9)for(const side of[-1,1])for(let i=0;i<US.length-1;i++){const hh=hz(k*131+i*17+(side>0?5:0)),ua=US[i]*(1+((hh>>>8)%100-50)/450),ub=US[i+1]*(1+((hh>>>16)%100-50)/450);
   g.fillStyle=tone(sc3(GRN[hh%8],gm),fg);if(side>0)strip(ua,ub,yT,yE);else strip(-ub,-ua,yT,yE)}
  //g.fillStyle=tone(sc3(DIRT,.95+((h1>>>9)%10)/100),fg);strip(-1.32,1.32,yT,yE);
  //g.fillStyle=tone(b?RUMA:RUMB,fg);strip(-1.1,1.1,yT,yE)
  }
  g.fillStyle=tone(sc3(ASPH[b],.97+((h1>>>5)%7)/100),fg);strip(-1,1,yT,yE);
  if(false&&thick>1.5&&zm<420){g.fillStyle=tone(WEAR,fg);for(const c of[-.67,-.33,.33,.67])strip(c-.06,c+.06,yT,yE)}
  const hp=hz(k*3+11);if(hp%9===0&&thick>1){g.fillStyle=tone(PATCH[(hp>>>3)&1],fg);if(hp&1)strip(.04,.96,yT,yE);else strip(-.96,-.04,yT,yE)}
  g.fillStyle=tone(LINE,fg);strip(.9,.945,yT,yE);strip(-.945,-.9,yT,yE);
  if(b){g.fillStyle=tone(DASH,fg);strip(-.03,.03,yT,yE)}}}
const FACADES=[[150,84,66],[176,152,112],[140,144,150],[96,116,138],[200,188,160],[112,72,62]],AWN=[[172,64,56],[60,98,142],[72,118,86],[190,152,70]],SIDEW=[150,150,144],CURB=[190,190,184];
function cxAt(y){if(y>=H-1)return CX[H-1]+(y-(H-1))*(CX[H-1]-CX[H-4])/3;const y0=Math.floor(y),f=y-y0;return CX[y0]*(1-f)+CX[y0+1]*f}
// One building on one side of the road: facade, end face, floor lines, cornice, windows (lit at night) and shop awnings, all as perspective quads.
function drawBuilding(bi,side,pos){
 const C=CITY,sg=side?1:-1,z0=bi*C.BL-pos,z1=z0+C.BL;if(z1<-8)return;
 const zn=Math.max(z0,-6),zm=(Math.max(z0,0)+z1)/2,F=bFl(bi,side,zm),col=FACADES[(hz(bi*5+side*3+1)>>>9)%6],fg=FOG_AMOUNT*Math.min(.88,Math.pow(zm/1000,1.15)),
  base=sc3(col,side?1:.86),top=F*C.FH,u=sg*C.WL,ue=sg*(C.WL+C.DEPTH);
 const pt=(zr,uu,hgt)=>{const p=Z0/(zr+Z0),y=HZ+p*(H-HZ);return[cxAt(y)+uu*RH*p,y-hgt*RH*p]};
 const P4=(a,b,c,d)=>{g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath();g.fill()};
 const Q=(zA,zB,uu,h0,h1)=>P4(pt(zA,uu,h0),pt(zB,uu,h0),pt(zB,uu,h1),pt(zA,uu,h1));
 if(z0>-6){
  g.fillStyle=tone(sc3(col,.6),fg);P4(pt(zn,u,0),pt(zn,ue,0),pt(zn,ue,top),pt(zn,u,top)); // road-facing end wall
  // Windows on the end wall use the same square proportions as the side facade.
  const endNear=z0<C.WINZR,endFd=endNear?1:1-.75*(z0-C.WINZR)/(C.FAR-C.WINZR);
  for(let f=0;f<F;f++){
   const h0=(f?f+.28:.1)*C.FH,h1=(f?f+.72:.7)*C.FH,winW=h1-h0;
   for(let wi=0;wi<2;wi++){
    const center=u+(ue-u)*(.32+wi*.36),wa=center-winW/2,wb=center+winW/2;
    if(endNear){g.fillStyle=tone([58,78,98],fg);P4(pt(zn,wa,h0),pt(zn,wb,h0),pt(zn,wb,h1),pt(zn,wa,h1))}
    if(DK>.02){const al=litAlpha(((bi*8+4+wi)*16+f)*2+side,endFd,DK);if(al>0){g.globalAlpha=al;g.fillStyle='rgb(255,212,120)';P4(pt(zn,wa,h0),pt(zn,wb,h0),pt(zn,wb,h1),pt(zn,wa,h1));g.globalAlpha=1}}
   }
  }
 }
 const yT=pt(zn,u,top)[1],yB=pt(zn,u,0)[1];
 g.fillStyle=yT<yB-1?lg(g,0,yT,0,yB,[[0,tone(sc3(base,1.1),fg)],[1,tone(sc3(base,.78),fg)]]):tone(base,fg);Q(zn,z1+.6,u,0,top);
 if(zm<500){g.fillStyle=tone(sc3(base,.62),fg);for(let f=1;f<F;f++)Q(zn,z1,u,f*C.FH-.03,f*C.FH+.03)}
 g.fillStyle=tone(sc3(col,1.18),fg);Q(zn,z1,u,top-.09,top+.02);
 for(let wi=0;wi<4;wi++){const zA=bi*C.BL+(wi+.2)*C.WP-pos,zB=bi*C.BL+(wi+.72)*C.WP-pos;if(zB<-5||zA>C.FAR)continue;
  const zc=(zA+zB)/2,near=zc<C.WINZR,fd=near?1:1-.75*(zc-C.WINZR)/(C.FAR-C.WINZR),za=Math.max(zA,-5);
  for(let f=0;f+1<=F+1e-6;f++){const h0=(f?f+.28:.1)*C.FH,h1=(f?f+.72:.7)*C.FH;
   if(near){g.fillStyle=tone([58,78,98],fg);Q(za,zB,u,h0,h1)}
   if(DK>.02){const al=litAlpha(((bi*8+wi)*16+f)*2+side,fd,DK);if(al>0){g.globalAlpha=al;g.fillStyle='rgb(255,212,120)';Q(za,zB,u,h0,h1);g.globalAlpha=1}}
   if(near&&f===0){g.fillStyle=tone(AWN[(hz(bi*8+wi+side)>>>5)%4],fg);P4(pt(za,u,.92*C.FH),pt(zB,u,.92*C.FH),pt(zB,sg*(C.WL-.13),.78*C.FH),pt(za,sg*(C.WL-.13),.78*C.FH))}}}}
function drawCityFront(pos){
 // Build the distant city entrance from fixed, world-space building fronts.
 // The existing side-facing city canyon is rendered separately by drawBuilding().
 let entry=-1;
 for(let zi=Math.floor(pos/CITY.ZONE)+1;zi<=Math.floor((pos+FARZ)/CITY.ZONE);zi++){
  const z=zi*CITY.ZONE;
  if(cityAt(z+1)&&!cityAt(z-1)){entry=z;break}
 }
 if(entry<0)return;

 const zr=entry-pos,p=Z0/(zr+Z0),y=HZ+p*(H-HZ);
 if(y<=HZ+1||y>=H-1)return;
 const zone=Math.floor(entry/CITY.ZONE),baseY=y,fg=FOG_AMOUNT*Math.min(.88,Math.pow(zr/1000,1.15));
 const pt=(u,h)=>[cxAt(y)+u*RH*p,baseY-h*RH*p];
 const quad=(a,b,c,d)=>{g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath();g.fill()};
 const floorBand=(u0,u1,h,t,col)=>{g.fillStyle=col;quad(pt(u0,h),pt(u1,h),pt(u1,h+t),pt(u0,h+t))};
 const shoulder=1.08,extent=128;

 for(let side=0;side<2;side++){
  const dir=side===0?-1:1;
  let roadEdge=dir*shoulder,index=0;
  while(Math.abs(roadEdge)<extent){
   const key=hz(zone*1009+index*17+side*7919);
   const width=3.1+((key>>>8)%30)/10;
   const outer=roadEdge+dir*width,u0=Math.min(roadEdge,outer),u1=Math.max(roadEdge,outer);
   const floors=CITY.FMIN+(key>>>11)%(CITY.FMAX-CITY.FMIN+1);
   const col=FACADES[(hz(key*5+1)>>>9)%FACADES.length],base=sc3(col,side ? .98 : .86),top=floors*CITY.FH;
   const a=pt(u0,0),b=pt(u1,0),c=pt(u1,top),d=pt(u0,top);
   const leftX=Math.min(a[0],b[0]),rightX=Math.max(a[0],b[0]);
   if(rightX>=-8&&leftX<=W+8&&baseY>HZ){
    // Front-facing facade, with subtle vertical lighting and a raised roof cap.
    g.fillStyle=lg(g,0,d[1],0,baseY,[[0,tone(sc3(base,1.12),fg)],[1,tone(sc3(base,.78),fg)]]);
    quad(a,b,c,d);
    g.fillStyle=tone(sc3(col,1.22),fg);floorBand(u0,u1,top-.055,.055,tone(sc3(col,1.22),fg));

    // Building joints and a narrow shaded return at the outside edge.
    g.fillStyle=tone(sc3(col,.58),fg);
    floorBand(side===0?u0:u1-.035,side===0?u0+.035:u1,0,top,tone(sc3(col,.58),fg));

    // Floor divisions follow the facade plane rather than screen-space scanlines.
    for(let f=1;f<floors;f++)floorBand(u0,u1,f*CITY.FH-.025,.035,tone(sc3(col,.62),fg));

    // Square window bays, matching the proportions of the city-canyon windows.
    const cols=width>4.6?3:2;
    for(let f=0;f<floors;f++)for(let wi=0;wi<cols;wi++){
     const h0=(f?f+.28:.1)*CITY.FH,h1=(f?f+.72:.7)*CITY.FH,winW=h1-h0;
     const center=u0+width*(wi+.5)/cols,wa=center-winW/2,wb=center+winW/2;
     const near=zr<CITY.WINZR;
     if(near){g.fillStyle=tone([58,78,98],fg);quad(pt(wa,h0),pt(wb,h0),pt(wb,h1),pt(wa,h1))}
     if(DK>.02){
      const winId=((zone*97+index*13+side*7919)*16+f*cols+wi),al=litAlpha(winId,Math.max(.08,1-zr/CITY.FAR),DK);
      if(al>0){g.globalAlpha=al;g.fillStyle='rgb(255,212,120)';quad(pt(wa,h0),pt(wb,h0),pt(wb,h1),pt(wa,h1));g.globalAlpha=1}
     }
    }

    // Ground-floor awning band gives the entrance row some street-level detail.
    if(zr<CITY.WINZR){
     const aw=AWN[(hz(key+side*31)>>>5)%AWN.length];
     g.fillStyle=tone(aw,fg);floorBand(u0+width*.08,u1-width*.08,.78*CITY.FH,.12*CITY.FH,tone(aw,fg));
    }
   }
   roadEdge=outer;index++;
  }
 }
}

function drawFinishLine(pos,zFin){
 const rows=3,cols=8,halfLen=9,z0=zFin-halfLen,z1=zFin+halfLen;
 if(z1<0||z0>FARZ)return;
 for(let r=0;r<rows;r++){
  const ra=z0+(z1-z0)*r/rows,rb=z0+(z1-z0)*(r+1)/rows;
  if(rb<1||ra>FARZ)continue;
  const zn=Math.max(ra,1),zf=Math.min(rb,FARZ);
  const yB=Math.min(H,yOf(zn)),yT=Math.max(HZ,yOf(zf));
  if(yB-yT<.05)continue;
  const fg=FOG_AMOUNT*Math.min(.88,Math.pow(Math.max(0,(zn+zf)/2)/1000,1.15));
  for(let c=0;c<cols;c++){
   const ua=-1+2*c/cols,ub=-1+2*(c+1)/cols;
   g.fillStyle=tone((r+c)%2===0?[244,244,240]:[28,28,32],fg);
   strip(ua,ub,yT,yB+.3);
  }
 }
}
function drawFinishGantry(zr){
 if(zr<1||zr>FARZ)return;
 const p=Z0/(zr+Z0),y=HZ+p*(H-HZ),yi=Math.min(H-1,Math.max(HZ+1,Math.round(y)));
 const w=RH*p,cx=CX[yi],fg=FOG_AMOUNT*Math.min(.85,Math.max(0,(zr-60)/520)*.85);
 const postU=1.18,postW=Math.max(1,w*.06),postH=w*1.12;
 const xL=cx-postU*w,xR=cx+postU*w;
 const yTop=y-postH,banH=Math.max(2,w*.26);
 // Vertical support posts
 g.fillStyle=tone([110,114,120],fg);
 g.fillRect(xL-postW/2,yTop,postW,postH);
 g.fillRect(xR-postW/2,yTop,postW,postH);
 g.fillStyle=tone([165,168,174],fg);
 g.fillRect(xL-postW/2,yTop,postW*.35,postH);
 g.fillRect(xR-postW/2,yTop,postW*.35,postH);
 // Full checkered banner (no stripe)
 const bx=xL-postW*.2,bw=(xR-xL)+postW*.4,cols=16,rows=3,cw=bw/cols,rh=banH/rows;
 for(let r=0;r<rows;r++){
  for(let c=0;c<cols;c++){
   g.fillStyle=tone((r+c)%2===0?[244,244,240]:[24,24,28],fg);
   g.fillRect(bx+c*cw,yTop+r*rh,cw+.2,rh+.2);
  }
 }
 // Subtle night spotlights under the banner
 if(DK>.1){
  g.globalCompositeOperation='lighter';
  g.globalAlpha=DK*.65;
  for(const u of[-.6,0,.6]){
   const lx=cx+u*w,ly=yTop+banH,lr=w*.22;
   const rg=g.createRadialGradient(lx,ly,0,lx,ly,lr);
   rg.addColorStop(0,'rgba(255,240,190,.85)');
   rg.addColorStop(1,'rgba(255,240,190,0)');
   g.fillStyle=rg;
   g.fillRect(lx-lr,ly-lr*.4,lr*2,lr*1.4);
  }
  g.globalAlpha=1;
  g.globalCompositeOperation='source-over';
 }
}
function drawHaze(){const f=shade(FOGC),c='rgb('+(f[0]|0)+','+(f[1]|0)+','+(f[2]|0)+')',c0='rgba('+(f[0]|0)+','+(f[1]|0)+','+(f[2]|0)+',0)';
 g.globalAlpha=.6*FOG_AMOUNT;g.fillStyle=lg(g,0,HZ-16,0,HZ+26,[[0,c0],[.45,c],[1,c0]]);g.fillRect(0,HZ-16,W,42);g.globalAlpha=1}
const T=(s,x,y,c,al)=>{g.fillStyle=c;g.textAlign=al||'left';g.fillText(s,x,y)};

// s = snapshot from sim.js; bikeFor(braking,night) returns the player's sprite
function render(s,bikeFor){
 const {pos,px,cars,inv,lean,state,sc,blink,bg,lives,braking}=s;DK=s.dk;
 g.setTransform(SCALE,0,0,SCALE,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 g.fillStyle='#15181a';g.fillRect(0,0,W,H);   // behind the screen shake
 g.save();if(state==='play'&&(inv>1.2||Math.abs(px)>1.05))g.translate(Math.round((Math.random()-.5)*3),0);
 drawSky(bg,blink);drawHills(bg);
 let x=W/2,dx=0;
 for(let y=H-1;y>HZ;y--){const p=(y-HZ)/(H-HZ),zr=Z0/p-Z0;dx+=curveAt(pos+zr)*.004;x+=dx;CX[y]=x-px*RH*p}
 CX[HZ]=CX[HZ+1];CX[H]=2*CX[H-1]-CX[H-2];CX[H+1]=2*CX[H]-CX[H-1];
 drawGround(pos);if(s.runMode==='tour'&&s.routeLength>0)drawFinishLine(pos,s.routeLength);drawCityFront(pos);drawHaze();
 // everything standing on the road, far to near
 const L=[];
 for(let i=Math.floor(pos/36);i<=Math.floor((pos+600)/36);i++){const hh=Math.imul(i,2654435761)>>>0;if((hh>>>6)%4===0||cityAt(i*36))continue;
  L.push({z:i*36,k:'s',ty:(hh>>>1)%3,off:((hh&1)?1:-1)*(1.3+((hh>>>3)%5)*.22)})}
 for(const c of cars)if(c.z-pos<600)L.push({z:c.z,k:'c',ty:c.ty,off:c.lane,sg:c.st?c.dir:0,car:c});
 //for(let i=Math.floor(pos/24);i<=Math.floor((pos+420)/24);i++)if(!cityAt(i*24))L.push({z:i*24,k:'d',off:-1.2},{z:i*24,k:'d',off:1.2});
 for(let bi=Math.floor((pos-12)/CITY.BL);bi<=Math.floor((pos+CITY.FAR)/CITY.BL);bi++)if(cityAt(bi*CITY.BL+CITY.BL/2)){
  L.push({z:(bi+1)*CITY.BL,k:'b',bi,side:0},{z:(bi+1)*CITY.BL,k:'b',bi,side:1},{z:bi*CITY.BL+22,k:'l',off:(bi&1)?-1.14:1.14})}   // a building sorts by its far end
 if(s.runMode==='tour'&&s.routeLength>0)L.push({z:s.routeLength,k:'finish'});
 L.push({z:pos+PZ,k:'p'});L.sort((a,b)=>b.z-a.z);
 const bl=Math.floor(blink*5)%2;
 for(const o of L){const zr=o.z-pos;if(zr<-8)continue;
  const p=Z0/(zr+Z0),y=HZ+p*(H-HZ),yi=Math.min(H-1,Math.max(HZ+1,Math.round(y))),fa=FOG_AMOUNT*Math.min(.85,Math.max(0,(zr-60)/520)*.85);
  if(o.k==='p'){if(state!=='over'&&!(inv>0&&Math.floor(inv*10)%2)){const sx=W/2+lean*9,bike=bikeFor(braking,DK>.35);
    if(DK>.05)beam((sx-CX[PY])/(RH*PP),PZ,bike.hl);
    put(bike,Math.round(sx),PY,RH*PP*.62/96,0,bike.lean?lean:0,braking)}}
  else if(o.k==='c'){let v=VAR.get(o.car);if(v===undefined){v=Math.random();VAR.set(o.car,v)}const pool=o.ty===2?TRUCKS:CARS,set=pool[Math.floor(v*pool.length)],sp=DK>.35?set.tail:set.off,w=RH*p*.62,cx=CX[yi]+o.off*RH*p;
   if(DK>.05)beam(o.off,zr,sp.hl);
   put(sp,cx,Math.round(y),w/96,fa,0,false);
   if(o.sg&&bl){const q=Math.max(1.5,w*.12);g.fillStyle='#ffb000';g.fillRect(cx+o.sg*w*.46-q/2,y-sp.h*(w/96)*.5,q,q)}}
  else if(o.k==='d'){const w=RH*p,x=CX[yi]+o.off*w,h=w*.11,pw=Math.max(.5,w*.014),al=Math.max(0,1-zr/420);
   g.globalAlpha=al;g.fillStyle=css(shade([226,226,216]));g.fillRect(x-pw/2,y-h,pw,h);g.fillStyle=css(shade([205,72,52]));g.fillRect(x-pw/2,y-h,pw,h*.3);
   if(DK>.1){g.globalCompositeOperation='lighter';g.globalAlpha=al*DK*.8;g.fillStyle='rgb(255,140,70)';g.fillRect(x-pw*1.2,y-h-pw*.3,pw*2.4,h*.3+pw*.6);g.globalCompositeOperation='source-over'}
   g.globalAlpha=1}
  else if(o.k==='finish')drawFinishGantry(zr);
  else if(o.k==='b')drawBuilding(o.bi,o.side,pos);
  else if(o.k==='l'){const w=RH*p,x=CX[yi]+o.off*w,hh=w*1.5,pw=Math.max(.6,w*.025),sg=o.off>0?-1:1,al=Math.max(0,1-zr/600),hx=x+sg*w*.2;
   g.globalAlpha=al;g.fillStyle=css(shade([70,74,78]));g.fillRect(x-pw/2,y-hh,pw,hh);g.fillRect(Math.min(x,hx),y-hh,Math.abs(hx-x),pw);
   g.fillStyle=css(shade([230,225,200]));g.fillRect(hx-w*.05,y-hh,w*.1,pw*1.4);
   if(DK>.05){g.globalCompositeOperation='lighter';g.globalAlpha=al*DK;let rg=g.createRadialGradient(hx,y-hh,0,hx,y-hh,w*.5);rg.addColorStop(0,'rgba(255,225,160,.7)');rg.addColorStop(1,'rgba(255,225,160,0)');g.fillStyle=rg;g.fillRect(hx-w*.5,y-hh-w*.5,w,w);
    g.globalAlpha=al*DK*.5;g.save();g.translate(hx,y);g.scale(1,.22);rg=g.createRadialGradient(0,0,0,0,0,w*.7);rg.addColorStop(0,'rgba(255,225,160,.55)');rg.addColorStop(1,'rgba(255,225,160,0)');g.fillStyle=rg;g.fillRect(-w*.7,-w*.7,w*1.4,w*1.4);g.restore();g.globalCompositeOperation='source-over'}
   g.globalAlpha=1}
  else if(zr>-2){const T=TREES[o.ty];put(T,CX[yi]+o.off*RH*p,Math.round(y),RH*p*(o.ty===2?.4:.7)/T.w,fa,0,false)}}
 g.restore();
 // The UI module owns the entire HUD and all screens; avoid drawing a duplicate underneath it.
 if(opt.overlay)opt.overlay(g,s);
 g.setTransform(1,0,0,1,0,0);
 if(opt.dither)dither(g,cv,2,opt.dither)}
return{render,setTraffic}}
