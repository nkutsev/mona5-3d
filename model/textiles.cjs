'use strict';

// Two cloth skins joined by a welt. u and v span [-1,1]. Shapes are in cm
// in the furniture's local frame, so the cover follows all editor transforms.
module.exports=function textiles({tri,tube}){
  function sheet(o,finish,nx,ny,sample,trim){
    const layers=[1,-1].map(side=>Array.from({length:ny+1},(_,j)=>
      Array.from({length:nx+1},(_,i)=>sample(2*i/nx-1,2*j/ny-1,side))));
    function quad(a,b,c,d){tri(o,a,b,c,finish);tri(o,a,c,d,finish);}
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const [a,b]=layers;
      quad(a[j][i],a[j][i+1],a[j+1][i+1],a[j+1][i]);
      quad(b[j][i],b[j+1][i],b[j+1][i+1],b[j][i+1]);
    }
    const rings=layers.map(a=>[...a[0].slice(0,nx),...a.slice(0,ny).map(row=>row[nx]),
      ...a[ny].slice(1).reverse(),...a.slice(1).reverse().map(row=>row[0])]);
    const [a,b]=rings;
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      quad(a[i],b[i],b[j],a[j]);
    }
    if(trim!=null)tube(o,a.map((p,i)=>p.map((x,k)=>(x+b[i][k])/2)),.21,trim,-1,6,true);
  }
  function pillow(o,[x,y,z],[w,d,h],finish,tilt,twist){
    const c=Math.cos(tilt),s=Math.sin(tilt),ct=Math.cos(twist),st=Math.sin(twist);
    sheet(o,finish,18,14,(u,v,side)=>{
      const pinch=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),.49);
      const ripples=.56*Math.sin(16*u+5*v)+.28*Math.sin(23*v-9*u);
      const a=u*w*.5*(1-.055*v*v);
      const b=v*d*.5*(1-.056*u*u);
      const thickness=.11+pinch*(h*.49+ripples*(1-pinch));
      const f=side*thickness+.58*Math.sin(u*3+v*1.4);
      const xx=a*ct-b*st,yy=a*st+b*ct;
      return [x+xx,y+c*yy-s*f,z+s*yy+c*f];
    },finish);
  }
  function bedding(o,m,scale){
    const fold=(x,y)=>.46*Math.sin(x*.32+.9*Math.sin(y*.072))+.27*Math.sin(y*.263+x*.15)+
      .85*Math.sin(y*.086+x*.13)+.32*Math.cos(.54*x-.082*y);
    for(const side of [-1,1]){
      const mid=side*44*scale;
      sheet(o,m.bedroomFabric,24,34,(u,v,face)=>{
        const x=mid+u*43.8*scale*(1-.056*Math.pow(v,12));
        const y=24+v*79.7*(1-.024*Math.pow(u,12))+Math.sin(x*.11);
        const t=Math.max(0,(1-u*u)*(1-v*v));
        const turn=Math.exp(-((v+.84)**2)*220);
        const down=62.65+.35*Math.sin(x*.21);
        const up=63.05+4.8*Math.pow(t,.29)+2.4*turn+fold(x,y)*(.4+.56*t);
        return [x,y,face>0?Math.max(down+.22,up):down];
      },m.linen);
      pillow(o,[mid,-67,69.2],[68,39,16],m.linen,-.17,side*.039);
      pillow(o,[mid,-78,81.4],[64,41,17],m.livingDrape,1.96,-side*.035);
    }
    // A folded wool runner follows the two duvets including the central dip.
    sheet(o,m.cushion,56,16,(u,v,side)=>{
      const x=79.6*u,y=68+v*22+1.6*Math.sin(x*.067)+.025*x;
      const hem=Math.exp(-((Math.abs(v)-.87)**2)*160);
      const seam=1.1*Math.exp(-((x/6)**2));
      const z=69.7+.66*fold(x,y)+.32*Math.sin(y*.85+u*2)+.55*hem-seam-4.1*Math.pow(u,12);
      return [x,y,z+(side===1?.4:-2.2)];
    },m.cushion);
  }
  return {pillow,bedding};
};
