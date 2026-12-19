// Keyboard and touch input. Touch: left half steers left, right half steers right, both halves together brake (the original's AUTO scheme).
const keys={},ptr={};let cvEl;
const MAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',ArrowUp:'gas',KeyW:'gas'};
export function initInput(cv,onPress){cvEl=cv;
 addEventListener('keydown',e=>{const k=MAP[e.code];if(k){keys[k]=1;e.preventDefault()}if(k||e.code==='Enter'||e.code==='Space')onPress()});
 addEventListener('keyup',e=>{const k=MAP[e.code];if(k)keys[k]=0});
 cv.addEventListener('pointerdown',e=>{ptr[e.pointerId]={x:e.clientX};cv.setPointerCapture(e.pointerId);onPress();e.preventDefault()});
 cv.addEventListener('pointermove',e=>{if(ptr[e.pointerId])ptr[e.pointerId].x=e.clientX});
 for(const t of['pointerup','pointercancel'])cv.addEventListener(t,e=>{delete ptr[e.pointerId]})}
export function readInput(){const st={l:!!keys.left,r:!!keys.right,b:!!keys.brake,a:!!keys.gas},r=cvEl.getBoundingClientRect(),mid=r.left+r.width/2,v=Object.values(ptr);
 for(const q of v){if(q.x<mid)st.l=true;else st.r=true}
 st.both=v.some(q=>q.x<mid)&&v.some(q=>q.x>=mid);return st}
