// Ordered dither + reduced color depth over the finished frame (the N64-style look). Runs per game pixel, not per device pixel.
export function dither(g,cv,cell,bits){const w=cv.width,h=cv.height,id=g.getImageData(0,0,w,h),d=id.data,B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],q=255/((1<<bits)-1);
 for(let y=0;y<h;y++){const ry=((y/cell)|0)&3;for(let x=0;x<w;x++){const i=(y*w+x)*4,t=B[ry*4+(((x/cell)|0)&3)]/16-.47;
  d[i]=Math.round(d[i]/q+t)*q;d[i+1]=Math.round(d[i+1]/q+t)*q;d[i+2]=Math.round(d[i+2]/q+t)*q}}
 g.putImageData(id,0,0)}
