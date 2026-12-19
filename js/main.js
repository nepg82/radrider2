// Wires the page controls to the scene and loads the vehicle sprites listed in sprites/sprites.json.
import {createScene} from './scene.js';
import {loadImg,buildVehicle} from './sprites.js';
const $=id=>document.getElementById(id);
const scene=createScene($('c')),VEH={},MAN={};let cur='sport';
const status=m=>{$('st').textContent=m};
const bikeFor=(br,night)=>{const s=VEH[cur]||VEH.sport;return br?s.brake:night?s.tail:s.off};
function draw(){if(!VEH.sport)return;
 scene.draw({night:$('night').checked,fog:+$('fog').value,brake:$('brake').checked,lean:+$('lean').value*Math.PI/180,dither:$('dith').checked,bits:+$('bits').value},bikeFor)}
async function init(){
 const man=await(await fetch('sprites/sprites.json')).json();
 for(const[id,cfg]of Object.entries(man.vehicles)){MAN[id]=cfg;try{VEH[id]=buildVehicle(await loadImg(cfg.file),cfg.k)}catch(e){}}
 $('veh').innerHTML=Object.keys(MAN).map(id=>'<option value="'+id+'">'+id+(VEH[id]?'':' (no sprite yet)')+'</option>').join('');
 draw()}
$('veh').addEventListener('change',()=>{cur=$('veh').value;
 status(VEH[cur]?'':'No '+cur+' sprite yet, so the sport bike is showing. Pick '+MAN[cur].file.split('/').pop()+' below.');draw()});
$('files').addEventListener('change',async e=>{const got=[];
 for(const f of e.target.files){const n=f.name.toLowerCase(),id=Object.keys(MAN).find(k=>n.includes(k));if(!id)continue;
  const im=await loadImg(URL.createObjectURL(f));VEH[id]=buildVehicle(im,MAN[id].k);cur=id;
  got.push(id+' '+im.width+'x'+im.height+(im.width===400&&im.height===400?'':' (expected 400x400)')+', '+VEH[id].n+' red light area(s) found')}
 if(!got.length){status('No files matched. Name them like sport-sprite.png or chopper-sprite.png.');return}
 for(const o of $('veh').options)if(VEH[o.value])o.textContent=o.value;
 $('veh').value=cur;status('Loaded: '+got.join('; '));draw()});
['lean','fog','brake','night','dith','bits'].forEach(i=>$(i).addEventListener('input',draw));
init();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
