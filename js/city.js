// City zones and building layout rules, ported unchanged from the original game. Shared by the simulation and the renderer.
export const CITY={WL:1.55,PXMAX:1.35,ZONE:1408,FH:.9,FMIN:3,FMAX:6,BL:44,WP:11,WINZR:200,Z1:120,Z2:320,DEPTH:2.4,LIT:.4,FAR:900};
export const hz=n=>{n=(n+1013)|0;n=Math.imul(n^(n>>>16),2246822507);n=Math.imul(n^(n>>>13),3266489909);return(n^(n>>>16))>>>0};
let tour=null;                                   // tour mode will set this to the current route's city flag
export const setTourCity=v=>{tour=v};
export function cityAt(z){if(tour!==null)return tour;const i=Math.floor(z/CITY.ZONE);return i>0&&((hz(i)>>>13)&1)===1}
// building height in floors: blends toward the average between Z1 and Z2
export function bFl(bi,side,zr){
 const F=CITY.FMIN+(hz(bi*2+side)>>>11)%(CITY.FMAX-CITY.FMIN+1),t=Math.max(0,Math.min(1,(zr-CITY.Z1)/(CITY.Z2-CITY.Z1)));
 return F+((CITY.FMIN+CITY.FMAX)/2-F)*t*t*(3-2*t)}
// alpha of a lit window: each window has its own switch-on moment during dusk (k = stable window id, fd = 1 near .. 0 far, dk = darkness 0..1)
export function litAlpha(k,fd,dk){const r=(hz(k)>>>8)/16777216;if(r>=CITY.LIT*fd)return 0;return Math.max(0,Math.min(1,(dk-r/CITY.LIT*.9)*6))*(.35+.65*fd)}
