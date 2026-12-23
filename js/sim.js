// Simulation: speed, steering, traffic, collisions, difficulty and the day/night clock.
// Ported from the original game with its logic unchanged; only drawing, menus and input hardware were removed.
import {setTrack,makeSections,curveAt,setCM} from './track.js';
import {CITY,cityAt} from './city.js';
export const W=160,H=240,HZ=100,Z0=40,RH=70,PY=200,PP=(PY-HZ)/(H-HZ),PZ=Z0/PP-Z0;
const DIFF=[
 {n:'EASY',sp:105,gap:1.35,ramp:.35,lives:3,cm:.85,rs:2,lc:0,sig:1,wv:0},
 {n:'NORMAL',sp:120,gap:1,ramp:.5,lives:3,cm:1,rs:1,lc:0,sig:1,wv:0},
 {n:'HARD',sp:135,gap:.75,ramp:.7,lives:3,cm:1.1,rs:0,lc:.6,sig:.9,wv:0},
 {n:'EXPERT',sp:150,gap:.6,ramp:.9,lives:1,cm:1.35,rs:0,lc:1,sig:.7,wv:1}];
// rs = life restore after a route: 2 any finish, 1 clean finish, 0 never
const CRZ={ARM:.25,RANGE:170,GAP:42,KP:.6,DEC:100,TAP:.4,CALM:0}; // cruise: ARM (touch-AUTO only) how close to the lead's speed you must be when releasing the brake, RANGE max engage distance, GAP held distance, KP gap gain, DEC braking rate, TAP double-tap window in seconds, CALM traffic density frozen at the level of this many seconds into a run (0 = starting density, 110 = max)
const ROUTES=[
 {name:'COAST ROAD',len:7000,seed:11,sharp:.7,gap:1.3,spd:-10},
 {name:'COUNTRYSIDE',len:8000,seed:23,sharp:.9,gap:1.15,spd:0},
 {name:'FOOTHILLS',len:9000,seed:37,sharp:1.1,gap:1,spd:5},
 {name:'HIGHLANDS',len:10000,seed:41,sharp:1.25,gap:.9,spd:10},
 {name:'MOUNTAIN PASS',len:11000,seed:59,sharp:1.4,gap:.8,spd:15},
 {name:'CANYON RUN',len:12000,seed:67,sharp:1.5,gap:.72,spd:20},
 {name:'THE GAUNTLET',len:13000,seed:83,sharp:1.6,gap:.65,spd:25}];
let state='title',menuFrom='title',pos=0,px=0,speed=0,cars=[],lives=3,inv=0,t=0,spawnT=1,bg=0,overT=0,blink=0,braking=false,gassing=false,bothT=0,sc=0,
 diff=1,rd=1,mode='inf',runMode='inf',nRoutes=5,routes=[],ri=0,rt=0,crashes=0,clT=0,tourTime=0,quitConfirm=false,his=[0,0,0,0],holdDir=0,holdT=0,lean=0,dk=0,tm=2,rtm=2,ctrl=0,
 god=false,rgod=false,fol=false,gp=false,ap=false,tapT=9,fl=.5,padState={},confirmReset=false,restored=false,newBest=false,bestT=0;
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
try{const d0=localStorage.getItem('rr2-diff');if(d0!==null)diff=Math.min(3,Math.max(0,+d0||0));
 const t0=localStorage.getItem('rr2-tm');if(t0!==null)tm=Math.min(2,Math.max(0,+t0||0));
 const c0=localStorage.getItem('rr2-ctrl');if(c0!==null)ctrl=c0==='1'?1:0;
 if(localStorage.getItem('rr2-mode')==='tour')mode='tour';
 const n0=+localStorage.getItem('rr2-n');if(n0)nRoutes=Math.min(7,Math.max(3,n0));
 for(let i=0;i<4;i++)his[i]=+localStorage.getItem('rr2-hi'+i)||0}catch(e){}
rd=diff;
let readInput=()=>({l:false,r:false,b:false,a:false,both:false});
export const setInputSource=f=>{readInput=f};
// Sideways reach of the player's vehicle for collisions, in road half-widths. Set per vehicle from sprites.json.
let hit=.4;
export const setHitWidth=v=>{hit=v||.4};
export const setTimeMode=m=>{tm=m};   // 0 day, 1 night, 2 cycle
function finishRoute(){
 tourTime+=rt;overT=0;restored=false;const D=DIFF[rd];
 if(ri>=routes.length-1){
  const k='rr2-bt'+rd+'_'+routes.length;let b=0;try{b=+localStorage.getItem(k)||0}catch(e){}
  newBest=!rgod&&(!b||tourTime<b);bestT=newBest?tourTime:b;if(newBest)save(k,tourTime);
  state='tourdone';
 }else{
  if(lives<D.lives&&(D.rs===2||(D.rs===1&&crashes===0))){lives++;restored=true}
  state='results';
 }
}
setTrack();
const ss=u=>u*u*(3-2*u),TCYC=180;
function phaseDk(tt){tt=((tt%TCYC)+TCYC)%TCYC;if(tt<70)return 0;if(tt<95)return ss((tt-70)/25);if(tt<155)return 1;return 1-ss((tt-155)/25)}
function dkTarget(){
 const idle=state==='title'||(state==='menu'&&menuFrom==='title'),m=idle?tm:rtm;
 if(m===0)return 0;if(m===1)return 1;if(idle)return 0;
 if(runMode==='tour'&&routes[ri])return phaseDk(155*(ri+Math.min(1,pos/routes[ri].len))/routes.length);
 return phaseDk(t)}
function reset(){pos=0;px=0;speed=0;cars=[];inv=0;t=0;spawnT=1;bg=0;sc=0;lean=0;holdT=0;holdDir=0;fol=false;gp=false;ap=false;tapT=9;padState={l:false,r:false,b:false,a:false}}
function buildTour(n){const r=[];for(let i=0;i<n;i++){const d=ROUTES[Math.round(i*6/(n-1))];r.push(Object.assign({},d,{sec:makeSections(d.seed,d.sharp,d.len)}))}return r}
function startRoute(){const R=routes[ri];setTrack(R.sec);reset();rt=0;crashes=0;clT=0;state='play'}
function nextRoute(){ri++;startRoute()}
function startGame(){rd=diff;runMode=mode;rtm=tm;rgod=god;setCM(DIFF[rd].cm);lives=DIFF[rd].lives;tourTime=0;ri=0;quitConfirm=false;
 if(runMode==='tour'){routes=buildTour(nRoutes);startRoute()}else{routes=[];setTrack();reset();state='play'}}
function toTitle(){state='title';lean=0;runMode='inf';routes=[];setTrack();sc=0;inv=0;quitConfirm=false}
function update(dt){
 blink+=dt;
 if(state==='over'||state==='results'||state==='tourdone')overT+=dt;
 if(state==='paused'||(state==='menu'&&menuFrom==='paused')||state==='results'||state==='tourdone')return;
 dk+=(dkTarget()-dk)*Math.min(1,dt*3);
 if(state==='cleared'){lean*=.92;clT+=dt;speed=Math.max(0,speed-55*dt);pos+=speed*dt;braking=false;if(clT>2.2)finishRoute();return}
 if(state!=='play'){lean*=.9;pos+=50*dt;speed=50;bg+=dt*2;braking=false;return}
 const D=DIFF[rd],R=runMode==='tour'?routes[ri]:null;
 t+=dt;rt+=dt;inv=Math.max(0,inv-dt);
 const inp=readInput();
 const off=Math.abs(px)>1.05,cap=off?55:R?D.sp+R.spd:D.sp+Math.min(60,t*D.ramp);
 const s0=speed;
 if(!ctrl){
  bothT=inp.both?bothT+dt:0;
  braking=inp.b||bothT>.1;
  gassing=!braking;
  if(braking)speed=Math.max(22,speed-140*dt);
  else speed=speed<cap?Math.min(cap,speed+45*dt):Math.max(cap,speed-150*dt);
 }else{
  bothT=0;
  braking=inp.b;
  gassing=!braking&&inp.a;
  if(braking)speed=Math.max(0,speed-140*dt);
  else if(gassing)speed=speed<cap?Math.min(cap,speed+45*dt):Math.max(cap,speed-150*dt);
  else speed=Math.max(0,speed-20*dt);
 }
 if(rgod||rd<2){ // cruise follow: Easy/Normal always, any difficulty in the egg mode. Double-tap gas (A / Up / W) toggles it; brake, lane change, off-road or a crash cancels it
  const pz=pos+PZ;let ld=null;
  for(const k of cars)if(k.z>pz&&Math.abs(k.lane-px)<Math.max(.5,hit)&&(!ld||k.z<ld.z))ld=k;
  tapT+=dt;let dbl=false;
  if(inp.a&&!ap){dbl=tapT<CRZ.TAP;tapT=dbl?9:0}
  ap=inp.a;
  const lv=ld?(ld.ve||ld.v):0,near=ld&&ld.z-pz<CRZ.RANGE;
  if(braking||off||(fol&&Math.abs(px-fl)>=.5))fol=false; // brake, off-road, or you left the lane you locked in
  else if(dbl){if(fol)fol=false;else if(near){fol=true;fl=px<0?-.5:.5}}
  else if(!ctrl&&!fol&&gassing&&!gp&&near&&s0<=lv*(1+CRZ.ARM)){fol=true;fl=px<0?-.5:.5} // touch AUTO has no gas button: brake, then release, still arms it
  gp=gassing;
  if(fol&&ld){const vt=Math.max(22,Math.min(cap,lv+(ld.z-pz-CRZ.GAP)*CRZ.KP));
   speed=s0<vt?Math.min(vt,s0+45*dt):Math.max(vt,s0-CRZ.DEC*dt)}
  else fol=false}
 const c=curveAt(pos+8);
 const sd=(inp.r?1:0)-(inp.l?1:0);
 if(sd===0){holdT=0;holdDir=0}else if(Math.sign(sd)!==holdDir){holdDir=Math.sign(sd);holdT=0}else holdT+=dt;
 const steerScale=ctrl?Math.min(1,speed/25):1;
 const rate=1.8*(.6+.5*Math.min(1,holdT/.3))*(1+Math.max(0,speed-100)/100)*steerScale;
 px+=sd*rate*dt-c*speed*dt*.004;
 lean+=(sd*(.12+.16*Math.min(1,speed/180))*steerScale-lean)*Math.min(1,dt*12);
 {const pm=cityAt(pos+PZ)?CITY.PXMAX:1.6;px=Math.max(-pm,Math.min(pm,px))}
 pos+=speed*dt;bg+=c*speed*dt*.08;sc=Math.floor(pos/5);
 if(R&&pos>=R.len){state='cleared';clT=0;return}

{const pz=pos+PZ,lm=R?(.5+.5*ri/Math.max(1,routes.length-1)):1,lc=D.lc*lm;
  const busy=(k,tl)=>cars.some(j=>j!==k&&(Math.abs(j.lane-tl)<.55||(j.st===2&&Math.abs(j.to-tl)<.55))&&j.z-k.z>-40&&j.z-k.z<65)||(Math.abs(px-tl)<.65&&Math.abs(k.z-pz)<65);
  const ahead=k=>{let best=null;for(const j of cars){if(j!==k&&Math.abs(j.lane-k.lane)<.45&&j.z>k.z&&(!best||j.z<best.z))best=j}return best};
  for(const k of cars){
   const lead=ahead(k),gap=lead?lead.z-k.z:999;
   let vEff=k.v;
   if(lead&&gap<38)vEff=Math.min(vEff,lead.v*(gap<28?.85:1));
   k.z+=vEff*dt;k.ve=vEff;
   if(lead&&lead.z-k.z<25)k.z=lead.z-25;
   if(k.st===0){
    k.cd-=dt;
    const needPass=lead&&gap<115&&k.v>lead.v+1;
    const wantWeave=lc>0&&k.ty!==2&&k.cd<=0&&D.wv&&Math.random()<dt*.15*lc&&(k.z-pz>170||k.z-pz<-20);
    if(needPass||wantWeave){
     const tl=k.lane<0?.5:-.5;
     if(!busy(k,tl)){k.st=1;k.tm=needPass?Math.min(.45,D.sig):D.sig;k.to=tl;k.dir=tl>k.lane?1:-1}
    }
   }else if(k.st===1){
    k.tm-=dt;
    if(k.tm<=0){
     if(!busy(k,k.to))k.st=2;
     else{k.st=0;k.cd=.4;k.to=0;k.dir=0}
    }
   }else{
    k.lane+=k.dir*dt*1.4;
    if((k.dir>0&&k.lane>=k.to)||(k.dir<0&&k.lane<=k.to)){k.lane=k.to;k.st=0;k.cd=1.5+Math.random()*1.5;k.to=0;k.dir=0}
   }}}

 cars=cars.filter(k=>k.z>pos-30);
 if(inv<=0)for(const k of cars){
  if(Math.abs(k.z-pos-PZ)<3&&Math.abs(k.lane-px)<hit){
   if(!rgod)lives--;crashes++;inv=1.6;speed=20;fol=false;
   if(lives<=0){state='over';overT=0;if(!R&&!rgod&&sc>his[rd]){his[rd]=sc;save('rr2-hi'+rd,sc)}}
   break}}
 spawnT-=dt;
 if(spawnT<=0){
  spawnT=Math.max(.4,(R?1.25:Math.max(.6,1.7-(rgod?CRZ.CALM:t)*.01))*D.gap*(R?R.gap:1)*(.6+Math.random()*.8));
    const ty=Math.floor(Math.random()*3),z=pos+560;
  const lane=Math.random()<(ty===2?.15:.675)?-.5:.5; // left = fast lane, trucks mostly keep right
  if((!R||z<R.len-40)&&!cars.some(k=>Math.abs(k.z-z)<70))
   cars.push({z,lane,ty,st:0,cd:1+Math.random()*2,tm:0,dir:0,to:0,v:ty===2?38+Math.random()*15:lane<0?64+Math.random()*24:45+Math.random()*21})}
}

export {update,startGame};
// ---- menu and flow actions (ported from the original) ----
function pause(){if(state==='play'){state='paused';quitConfirm=false}}
function resume(){if(state==='paused')state='play'}
function openMenu(){menuFrom=state;state='menu';confirmReset=false}
function closeMenu(){state=menuFrom;confirmReset=false}
function cycleMode(){mode=mode==='inf'?'tour':'inf';save('rr2-mode',mode);confirmReset=false}
function chRoutes(d){nRoutes=Math.min(7,Math.max(3,nRoutes+d));save('rr2-n',nRoutes)}
function cycleDiff(){diff=(diff+1)%4;save('rr2-diff',diff);confirmReset=false}
function cycleTm(){tm=(tm+1)%3;save('rr2-tm',tm)}
function cycleCtrl(){ctrl=ctrl?0:1;save('rr2-ctrl',ctrl)}
function quit(){if(!quitConfirm){quitConfirm=true;return}toTitle()}
function resetBest(){if(!confirmReset){confirmReset=true;return}
 his=[0,0,0,0];for(let i=0;i<4;i++){save('rr2-hi'+i,0);for(let n=3;n<=7;n++)save('rr2-bt'+i+'_'+n,0)}confirmReset=false}
function cont(){if(state==='title')startGame();
 else if(state==='over'&&overT>.7)toTitle();
 else if(state==='results'&&overT>.7)nextRoute();
 else if(state==='tourdone'&&overT>.7)toTitle()}
const toggleGod=()=>{god=!god};
export const actions={pause,resume,openMenu,closeMenu,cycleMode,chRoutes,cycleDiff,cycleTm,cycleCtrl,quit,resetBest,cont,startGame,toTitle,toggleGod};
const fmt=x=>{const m=Math.floor(x/60),r=x-m*60;return m+':'+(r<10?'0':'')+r.toFixed(1)};
export const snap=()=>({state,menuFrom,pos,px,speed,cars,lives,inv,t,rt,lean,dk,braking,sc,blink,bg,overT,fol,gassing,ctrl,tm,god,rgod,quitConfirm,confirmReset,mode,nRoutes,runMode,routeIndex:ri+1,routeCount:routes.length,routeName:routes[ri]?.name||'',nextRouteName:routes[ri+1]?.name||'',routeLength:routes[ri]?.len||0,routeProgress:routes[ri]?Math.min(1,pos/routes[ri].len):0,crashes,tourTime,restored,newBest,bestTime:bestT,routeBest:(()=>{try{return +localStorage.getItem('rr2-bt'+diff+'_'+nRoutes)||0}catch(e){return 0}})(),diffName:DIFF[diff].n,best:his[(state==='play'||state==='over')?rd:diff]});
