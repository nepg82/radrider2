// HUD, menus and result screens. Coordinates use the game's 160x240 logical canvas.
import {W,H,RH,PP} from './sim.js';
const COL={ink:'#e9e7dc',amber:'#e2b93a',dim:'#9aa3ad',line:'rgba(255,255,255,.38)'};
const BODY='"Trebuchet MS","Segoe UI","Helvetica Neue",Arial,sans-serif',HEAD='"Arial Black",Impact,"Helvetica Neue",Arial,sans-serif';
export const BUILD=self.BUILD;
export function createUI(env){
 const {A,veh}=env;let g,S=null,btns=[],holdBtn=null,toast='',toastT=0;
 const showToast=m=>{toast=m;toastT=2.5};
 const T=(s,x,y,c,al='center',px=7,head=false)=>{g.font=(head?'italic 900 ':'bold ')+px+'px '+(head?HEAD:BODY);g.textAlign=al;g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y)};
 const TS=(s,x,y,c,al='center',px=7,head=false)=>{T(s,x+.6,y+.6,'rgba(0,0,0,.65)',al,px,head);T(s,x,y,c,al,px,head)};
 const rr=(x,y,w,h,r,fill,stroke)=>{g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=.6;g.stroke()}};
 const panel=(x,y,w,h)=>{const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'rgba(24,32,58,.94)');gr.addColorStop(1,'rgba(8,12,24,.97)');rr(x,y,w,h,4,gr,COL.line)};
 const btn=(x,y,w,h,label,fn,sel=false,hold=null,ht=.8)=>{btns.push({x,y,w,h,fn,hold,ht});rr(x,y,w,h,3,sel?COL.amber:'rgba(255,255,255,.1)',sel?'rgba(255,240,180,.9)':COL.line);T(label,x+w/2,y+h/2+.3,sel?'#1a1405':COL.ink,'center',7);if(holdBtn&&holdBtn.x===x&&holdBtn.y===y)rr(x+1,y+h-3,Math.max(0,(w-2)*Math.min(1,holdBtn.t/ht)),2,1,COL.amber)};
 const helmet=(x,y)=>{g.fillStyle=COL.ink;g.beginPath();g.arc(x,y,3.2,0,7);g.fill();g.fillStyle='#1b2030';g.fillRect(x-2.6,y-.4,5.2,1.6)};
 const padBtn=(x,y,w,h,on,lbl,sub)=>{rr(x,y,w,h,5,on?'rgba(226,185,58,.55)':'rgba(255,255,255,.14)',on?COL.amber:COL.line);T(lbl,x+w/2,y+(sub?h*.38:h/2),on?'#fff':COL.ink,'center',sub?9:11,true);if(sub)T(sub,x+w/2,y+h*.76,on?'#fff':COL.dim,'center',5)};
 const fmt=x=>{const m=Math.floor(x/60),r=x-m*60;return m+':'+(r<10?'0':'')+r.toFixed(1)};
 function draw(ctx,s){g=ctx;S=s;btns.length=0;const st=s.state,play=st==='play',blink=Math.floor(s.blink*2)%2===0;
  // HUD. The original renderer no longer draws a second HUD underneath this one.
  const infinite=(st==='title'||(st==='menu'&&s.menuFrom==='title'))?s.god:s.rgod;
  g.fillStyle='rgba(8,12,24,.58)';g.fillRect(0,0,W,25);
  if(s.runMode==='tour'&&s.routeCount){
   T('R'+s.routeIndex+'/'+s.routeCount+'  '+fmt(s.rt),4,7.5,COL.ink,'left',7);
  }else if(!infinite){
   T('SC '+String(s.sc).padStart(5,'0'),4,7.5,COL.ink,'left',8);
  }
  if(play){rr(90,2,20,11,3,'rgba(255,255,255,.14)',COL.line);g.fillStyle=COL.ink;g.fillRect(96,4.5,3,6);g.fillRect(101,4.5,3,6)}
  if(infinite){T('∞',W-8,7.5,COL.ink,'center',14,true)}
  else for(let i=0;i<s.lives;i++)helmet(W-8-i*9,7.5);
  T(Math.round(s.speed*.87)+' MPH',W-4,20,COL.ink,'right',6);
  if(s.runMode==='tour'&&s.routeCount){g.fillStyle='rgba(255,255,255,.18)';g.fillRect(4,27,84,2);g.fillStyle=COL.amber;g.fillRect(4,27,84*s.routeProgress,2)}
  if(play&&s.ctrl){const p=env.padState();padBtn(4,194,28,38,p.l,'<');padBtn(34,194,28,38,p.r,'>');padBtn(98,202,26,30,p.b,'B','BRK');padBtn(128,190,26,30,p.a,'A','GAS')}
  if(play){if(s.braking)TS('BRAKE',W/2,H-14,'#ff8a70');else if(s.fol)TS('FOLLOW',W/2,H-14,COL.amber);if(s.runMode==='tour'&&s.rt<2.2){TS('ROUTE '+s.routeIndex+' OF '+s.routeCount,W/2,48,COL.amber,'center',9,true);T(s.routeName,W/2,62,COL.ink,'center',7)}}
  if(st==='cleared'){TS('FINISH!',W/2,46,COL.amber,'center',12,true)}
  if(st==='title'){
   btns.push({x:114,y:1,w:46,h:14,fn(){},hold(){A.toggleGod();showToast(S.god?'CRUISE MODE OFF':'CRUISE MODE ON')},ht:2});
   panel(14,48,W-28,100);TS('RAD RIDER 2',W/2,62,COL.amber,'center',14,true);
   T((s.mode==='tour'?'TOUR - '+s.nRoutes+' ROUTES':'INFINITE')+'  /  '+s.diffName,W/2,82,COL.ink,'center',7);
   T(s.ctrl?'D-PAD STEER':'TAP SIDES TO STEER',W/2,94,COL.dim,'center',6.5);T(s.ctrl?'B BRAKE / A GAS':'BOTH SIDES = BRAKE',W/2,104,COL.dim,'center',6.5);
   if(blink)T('- TAP TO START -',W/2,129,COL.amber,'center',7.5);
   btn(48,154,64,16,'MENU',A.openMenu);
   const V=veh.current();if(V?.set?.off){rr(50,176,60,48,4,'rgba(8,12,24,.7)',COL.line);const im=V.set.off,k=RH*PP*.62/96*1.05;g.save();g.translate(W/2,211);if(V.lean)g.rotate(Math.sin(s.blink*1.6)*.25);g.drawImage(im,-im.ax*k,-im.ay*k,im.w*k,im.h*k);g.restore();T(V.name,W/2,219,COL.ink,'center',6)}
   if(veh.canFlip())btns.push({x:50,y:176,w:60,h:48,fn:A.cont,hold:veh.flip,ht:1});   // tap starts as usual, long press swaps
   if(veh.ids.length>1){btn(22,187,24,18,'<',()=>veh.cycle(-1));btn(114,187,24,18,'>',()=>veh.cycle(1))}
  }else if(st==='over'){
   panel(14,62,W-28,82);TS(s.runMode==='tour'?'TOUR OVER':'GAME OVER',W/2,76,COL.amber,'center',12,true);
   if(s.runMode==='tour'){T('ROUTE '+s.routeIndex+' OF '+s.routeCount,W/2,99,COL.ink);T('TIME '+fmt(s.tourTime+s.rt),W/2,112,COL.dim)}
   else{T('SCORE '+s.sc,W/2,99,COL.ink);T(s.sc>0&&s.sc===s.best?'NEW BEST!':'BEST  '+s.best,W/2,112,s.sc>0&&s.sc===s.best?COL.amber:COL.dim)}
   if(s.overT>.7&&blink)T('- TAP TO CONTINUE -',W/2,130,COL.amber);
  }else if(st==='results'){
   panel(12,54,W-24,112);TS('ROUTE CLEARED!',W/2,67,COL.amber,'center',11,true);
   T('ROUTE '+s.routeIndex+' OF '+s.routeCount,W/2,88,COL.ink);T('TIME  '+fmt(s.rt),W/2,100,COL.dim);T('CRASHES  '+s.crashes,W/2,111,COL.dim);
   T(s.restored?'EXTRA LIFE RESTORED':'LIVES LEFT  '+s.lives,W/2,123,s.restored?COL.amber:COL.ink);
   T('NEXT: '+s.nextRouteName,W/2,139,COL.amber,'center',6.5);
   if(s.overT>.7&&blink)T('- TAP TO CONTINUE -',W/2,154,COL.amber, 'center',6.5);
  }else if(st==='tourdone'){
   panel(12,58,W-24,112);TS('TOUR COMPLETE!',W/2,72,COL.amber,'center',11,true);
   T('TOTAL TIME  '+fmt(s.tourTime),W/2,96,COL.ink);T(s.rgod?'NO RECORD':s.newBest?'NEW TOUR RECORD!':'BEST  '+fmt(s.bestTime),W/2,110,COL.amber);
   T('LIVES LEFT  '+s.lives,W/2,124,COL.dim);
   if(s.overT>.7&&blink)T('- TAP TO CONTINUE -',W/2,150,COL.amber,'center',6.5);
  }else if(st==='paused'){
   panel(22,64,W-44,118);TS('PAUSED',W/2,76,COL.amber,'center',12,true);
   btn(30,96,100,16,'RESUME',A.resume,true);btn(30,116,100,16,'RESTART',A.startGame);btn(30,136,100,16,'MENU',A.openMenu);btn(30,156,100,16,s.quitConfirm?'TAP AGAIN TO QUIT':'QUIT',A.quit,s.quitConfirm);
  }else if(st==='menu'){
   const tour=s.mode==='tour',shift=tour?0:18;
   panel(14,40,W-28,tour?166:148);TS('MENU',W/2,50,COL.amber,'center',11,true);
   if(s.menuFrom==='paused')T('APPLIES NEXT RUN',W/2,61,COL.dim,'center',6);
   btn(26,70,W-52,15,'MODE: '+(tour?'TOUR':'INFINITE'),A.cycleMode);
   if(tour){btn(26,88,24,15,'-',()=>A.chRoutes(-1));btn(52,88,56,15,'ROUTES: '+s.nRoutes,()=>{},true);btn(110,88,24,15,'+',()=>A.chRoutes(1))}
   btn(26,106-shift,W-52,15,'DIFFICULTY: '+s.diffName,A.cycleDiff);
   btn(26,124-shift,W-52,15,'TIME: '+['DAY','NIGHT','CYCLE'][s.tm],A.cycleTm);
   btn(26,142-shift,W-52,15,'CONTROLS: '+(s.ctrl?'PAD':'AUTO'),()=>{A.cycleCtrl();env.clearPointers()});
   btn(26,160-shift,W-52,15,s.confirmReset?'TAP TO CONFIRM':'RESET BEST SCORES',A.resetBest,s.confirmReset);
   btn(20,44,18,15,'<',A.closeMenu,true);
   T('BUILD '+BUILD,W/2,tour?195:177,COL.dim,'center',5.5);
  }
  if(toastT>0){g.font='bold 6px '+BODY;const w=Math.max(g.measureText(toast).width+10,64);rr((W-w)/2,206,w,12,6,'rgba(8,12,24,.9)',COL.line);T(toast,W/2,212.3,COL.ink,'center',6)}
 }
 function press(cx,cy,id){if(!S)return false;if(S.state==='play'){if(cy<26){if(cx>=84&&cx<=116){A.pause();env.clearPointers()}return true}return false}
  const b=btns.find(b=>cx>=b.x&&cx<b.x+b.w&&cy>=b.y&&cy<b.y+b.h);if(b){if(b.hold)holdBtn={x:b.x,y:b.y,id,t:0,fired:false,fn:b.fn,hold:b.hold,ht:b.ht};else b.fn();return true}A.cont();return true}
 function release(id,up){if(holdBtn&&holdBtn.id===id){if(up&&!holdBtn.fired&&holdBtn.t<(holdBtn.ht||.8))holdBtn.fn();holdBtn=null}}
 function tick(dt){if(toastT>0)toastT-=dt;if(holdBtn&&!holdBtn.fired){holdBtn.t+=dt;if(holdBtn.t>=(holdBtn.ht||.8)){holdBtn.fired=true;holdBtn.hold()}}}
 return{draw,press,release,tick,showToast};
}
