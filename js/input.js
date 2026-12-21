// Keyboard, mouse/touch and the on-screen pad. Positions are converted to the game's 160x240 units.
// AUTO touch: the left/right halves steer, both together brake. PAD: D-pad bottom left, B (brake) and A (gas) bottom right.
import {W,H} from './sim.js';
const keys={},ptr={};let cvEl,pad={l:false,r:false,b:false,a:false};
const units=e=>{const r=cvEl.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
// which pad button a point in game units falls on (the original's layout)
export function padZones(cx,cy){const st={l:false,r:false,b:false,a:false};
 if(cy>=174){if(cx<68){if(cx<34)st.l=true;else st.r=true}
  else if(cx>92){const dx=cx-126,dy=cy-210;if(dx-dy*.45<0)st.b=true;else st.a=true}}
 return st}
export const padState=()=>pad;
export const clearPointers=()=>{for(const k in ptr)delete ptr[k]};
// hooks: {ui, A (actions), state(): current game state}
export function initInput(cv,hooks){cvEl=cv;const {ui,A,state}=hooks;
 addEventListener('pointerdown',e=>{const[cx,cy]=units(e);if(!ui.press(cx,cy,e.pointerId))ptr[e.pointerId]={x:e.clientX,y:e.clientY}});
 addEventListener('pointermove',e=>{if(ptr[e.pointerId]){ptr[e.pointerId].x=e.clientX;ptr[e.pointerId].y=e.clientY}});
 for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{delete ptr[e.pointerId];ui.release(e.pointerId,n==='pointerup')});
 addEventListener('contextmenu',e=>e.preventDefault());
 for(const n of['touchstart','touchmove'])cv.addEventListener(n,e=>e.preventDefault(),{passive:false});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){A.pause();clearPointers()}});
 addEventListener('blur',()=>{A.pause();clearPointers()});
 const K={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowDown:'brake',s:'brake',ArrowUp:'gas',w:'gas'};
 addEventListener('keydown',e=>{const k=K[e.key];if(k){keys[k]=1;if(e.key.startsWith('Arrow'))e.preventDefault()}
  if(e.repeat)return;const s=state();
  if(e.key==='p'||e.key==='Escape'){if(s==='play'){A.pause();clearPointers()}else if(s==='paused')A.resume();else if(s==='menu')A.closeMenu()}
  if(e.key===' '||e.key==='Enter'){e.preventDefault();if(s==='paused')A.resume();else A.cont()}});
 addEventListener('keyup',e=>{const k=K[e.key];if(k)keys[k]=0})}
export function readInput(ctrl){const st={l:!!keys.left,r:!!keys.right,b:!!keys.brake,a:!!keys.gas,both:false},r=cvEl.getBoundingClientRect();
 if(!ctrl){const mid=r.left+r.width/2,v=Object.values(ptr);
  for(const q of v){if(q.x<mid)st.l=true;else st.r=true}
  st.both=v.some(q=>q.x<mid)&&v.some(q=>q.x>=mid)}
 else for(const id in ptr){const z=padZones((ptr[id].x-r.left)/r.width*W,(ptr[id].y-r.top)/r.height*H);st.l=st.l||z.l;st.r=st.r||z.r;st.b=st.b||z.b;st.a=st.a||z.a}
 pad=st;return st}
