'use strict';

// Seamless height fields. All channels can be mip-filtered independently, so a
// wool loop or a timber pore gradually disappears as the camera moves away.
module.exports=function surfaces(size=512){
  const pixels=new Uint8Array(size*size*4);
  let seed=127;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const grid=Float32Array.from({length:size*size},()=>random()-.5);
  function noise(x,y,w,h){
    const i=Math.floor(x*w),j=Math.floor(y*h);
    let u=x*w-i,v=y*h-j;u*=u*(3-2*u);v*=v*(3-2*v);
    const a=i&(w-1),b=(i+1)&(w-1),c=(j&(h-1))*size,d=((j+1)&(h-1))*size;
    return (grid[c+a]*(1-u)+grid[c+b]*u)*(1-v)+(grid[d+a]*(1-u)+grid[d+b]*u)*v;
  }
  const tone=x=>Math.round(255*Math.min(1,Math.max(0,x)));
  for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++,k+=4){
    const u=i/size,v=j/size;
    const fine=grid[j*size+i];
    const bend=noise(u,v,4,4)*.042+noise(u,v,8,8)*.012+noise(u,v,64,16)*.002;
    const x=u+bend;
    const rings=2*Math.PI*(x*26+noise(u,v,8,4)*1.3);
    const pore=Math.max(0,noise(x,v,256,64)-.2);
    pixels[k]=tone(.54+.35*noise(x,v,16,4)+.27*noise(x,v,64,8)+.22*noise(x,v,256,16)
      +.052*Math.sin(rings)-.105*Math.pow(.5+.5*Math.cos(rings*2),6)-.48*pore+.069*fine);
    pixels[k+1]=tone(.5+.38*noise(u,v,8,8)+.26*noise(u,v,32,32)+.28*noise(u,v,128,128)+.30*fine);
    const a=Math.cos((u*128+noise(u,v,32,32)*.18)*Math.PI);
    const b=Math.cos((v*128+noise(v,u,32,32)*.18)*Math.PI);
    pixels[k+2]=tone(.49+.28*a*b+.085*(a*a+b*b-1)+.26*fine+.22*noise(u,v,64,64));
    pixels[k+3]=tone(.5+fine);
  }
  return pixels;
};
