// Starts the game: loads the player's sprite, wires input, runs the fixed-step loop.
import {createGame} from './game.js';
import {update,snap,press,setInputSource,setTimeMode} from './sim.js';
import {initInput,readInput} from './input.js';
import {loadImg,buildVehicle} from './sprites.js';
import {HEAD_AHEAD} from './procedural.js';
const q=new URLSearchParams(location.search),cv=document.getElementById('c');
// ?bike=chopper picks the bike, ?time=day|night|cycle sets the clock, ?dither=4 turns on the color-depth pass (slower)
const TM={day:0,night:1,cycle:2};if(q.get('time') in TM)setTimeMode(TM[q.get('time')]);
const game=createGame(cv,{dither:+q.get('dither')||0});
async function init(){
 const man=await(await fetch('sprites/sprites.json')).json(),want=q.get('bike')||'chopper3',VEH={};
 for(const[id,cfg]of Object.entries(man.vehicles)){try{VEH[id]=buildVehicle(await loadImg(cfg.file),cfg.k,cfg)}catch(e){}}
 // optional traffic sprite pools: any number of PNGs per kind, one picked at random for each car or truck
 const DEFS={cars:{hl:{hw:.36,len:110,zf:HEAD_AHEAD,a:.4},sw:44},trucks:{hl:{hw:.36,len:100,zf:HEAD_AHEAD,a:.4},sw:44}},pools={cars:[],trucks:[]};
 for(const kind of['cars','trucks'])for(const cfg of(man.traffic&&man.traffic[kind])||[]){try{pools[kind].push(buildVehicle(await loadImg(cfg.file),cfg.k,{...DEFS[kind],...cfg}))}catch(e){}}
 game.setTraffic(pools);
 const v=VEH[want]||VEH.chopper3,bikeFor=(br,night)=>br?v.brake:night?v.tail:v.off;
 setInputSource(readInput);initInput(cv,press);
 let last=performance.now(),acc=0;
 const loop=n=>{acc+=Math.min(.1,(n-last)/1000);last=n;while(acc>=1/60){update(1/60);acc-=1/60}game.render(snap(),bikeFor);requestAnimationFrame(loop)};
 requestAnimationFrame(loop)}
init();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
