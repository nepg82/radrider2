// Starts the game: loads the player's sprite, wires input, runs the fixed-step loop.
import {createGame} from './game.js';
import {update,snap,press,setInputSource,setTimeMode} from './sim.js';
import {initInput,readInput} from './input.js';
import {loadImg,buildVehicle} from './sprites.js';
const q=new URLSearchParams(location.search),cv=document.getElementById('c');
// ?bike=chopper picks the bike, ?time=day|night|cycle sets the clock, ?dither=4 turns on the color-depth pass (slower)
const TM={day:0,night:1,cycle:2};if(q.get('time') in TM)setTimeMode(TM[q.get('time')]);
const game=createGame(cv,{dither:+q.get('dither')||0});
async function init(){
 const man=await(await fetch('sprites/sprites.json')).json(),want=q.get('bike')||'sport',VEH={};
 for(const[id,cfg]of Object.entries(man.vehicles)){try{VEH[id]=buildVehicle(await loadImg(cfg.file),cfg.k)}catch(e){}}
 const v=VEH[want]||VEH.sport,bikeFor=(br,night)=>br?v.brake:night?v.tail:v.off;
 setInputSource(readInput);initInput(cv,press);
 let last=performance.now(),acc=0;
 const loop=n=>{acc+=Math.min(.1,(n-last)/1000);last=n;while(acc>=1/60){update(1/60);acc-=1/60}game.render(snap(),bikeFor);requestAnimationFrame(loop)};
 requestAnimationFrame(loop)}
init();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
