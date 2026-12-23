// Starts the game: loads sprites, builds the UI, wires input, runs the fixed-step loop.
import {createGame} from './game.js';
import {update,snap,actions,setInputSource,setTimeMode,setHitWidth} from './sim.js';
import {initInput,readInput,padState,clearPointers} from './input.js';
import {createUI} from './ui.js';
import {loadImg,buildVehicle} from './sprites.js';
import {HEAD_AHEAD} from './procedural.js';
const q=new URLSearchParams(location.search),cv=document.getElementById('c');
// ?bike=chopper picks the bike, ?time=day|night|cycle forces the clock, ?dither=4 turns on the color-depth pass (slower)
const TM={day:0,night:1,cycle:2};if(q.get('time') in TM)setTimeMode(TM[q.get('time')]);
let ui=null;
const game=createGame(cv,{dither:+q.get('dither')||0,overlay:(g,s)=>{if(ui)ui.draw(g,s)}});
async function init(){
 const man=await(await fetch('sprites/sprites.json')).json(),VEH={};
 for(const[id,cfg]of Object.entries(man.vehicles)){try{VEH[id]=buildVehicle(await loadImg(cfg.file),cfg.k,cfg);VEH[id].lean=cfg.lean!==false;VEH[id].hit=cfg.hit;VEH[id].hidden=cfg.hidden;VEH[id].secret=cfg.secret}catch(e){}}
 // optional traffic sprite pools: any number of PNGs per kind, one picked at random for each car or truck
 const DEFS={cars:{hl:{hw:.36,len:110,zf:HEAD_AHEAD,a:.4},sw:44},trucks:{hl:{hw:.36,len:100,zf:HEAD_AHEAD,a:.4},sw:44}},pools={cars:[],trucks:[]};
 for(const kind of['cars','trucks'])for(const cfg of(man.traffic&&man.traffic[kind])||[]){try{pools[kind].push(buildVehicle(await loadImg(cfg.file),cfg.k,{...DEFS[kind],...cfg}))}catch(e){}}
 game.setTraffic(pools);
 // hidden vehicles are left out of the chooser; a long press on the vehicle naming one as its "secret" swaps to it, and back
 const ids=Object.keys(VEH).filter(id=>!VEH[id].hidden);let sel=ids[0];
 try{const sv=localStorage.getItem('rr2-veh');if(sv&&VEH[sv])sel=sv}catch(e){}
 if(q.get('bike')&&VEH[q.get('bike')])sel=q.get('bike');
 setHitWidth(VEH[sel].hit);
 const partner=id=>VEH[id].hidden?ids.find(k=>VEH[k].secret===id):VEH[VEH[id].secret]&&VEH[id].secret;
 const pick=id=>{sel=id;setHitWidth(VEH[sel].hit);try{localStorage.setItem('rr2-veh',sel)}catch(e){}};
 const veh={ids,cycle(d){const at=ids.indexOf(VEH[sel].hidden?partner(sel):sel);pick(ids[(at+d+ids.length)%ids.length])},
  canFlip:()=>!!partner(sel),flip(){const p=partner(sel);if(p)pick(p)},current:()=>({id:sel,name:sel.toUpperCase(),set:VEH[sel],lean:VEH[sel].lean})};
 const bikeFor=(br,night)=>{const v=VEH[sel];return br?v.brake:night?v.tail:v.off};
 ui=createUI({A:actions,veh,clearPointers,padState});
 setInputSource(()=>readInput(snap().ctrl));
 initInput(cv,{ui,A:actions,state:()=>snap().state});
 let last=performance.now(),acc=0;
 const loop=n=>{acc+=Math.min(.1,(n-last)/1000);last=n;while(acc>=1/60){update(1/60);ui.tick(1/60);acc-=1/60}game.render(snap(),bikeFor);requestAnimationFrame(loop)};
 requestAnimationFrame(loop)}
init();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
