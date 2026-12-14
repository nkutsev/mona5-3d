'use strict';

// Average only within a material, moving part and crease. Angle weighting
// prevents the centre fan of a cap from biasing one side of a turned edge.
module.exports=function soften(o,pos,nor){
  const groups=new Map();
  for(let i=0;i<pos.length;i+=3){
    const t=Math.floor(i/9),base=t*9;
    const key=[o.mat[t],o.pt[t],Math.round(pos[i]*1000),Math.round(pos[i+1]*1000),Math.round(pos[i+2]*1000)].join(',');
    let list=groups.get(key);
    if(!list)groups.set(key,list=[]);
    const j=base+(i+3-base)%9,k=base+(i+6-base)%9;
    const ax=pos[j]-pos[i],ay=pos[j+1]-pos[i+1],az=pos[j+2]-pos[i+2];
    const bx=pos[k]-pos[i],by=pos[k+1]-pos[i+1],bz=pos[k+2]-pos[i+2];
    const len=Math.hypot(ax,ay,az)*Math.hypot(bx,by,bz);
    const angle=Math.acos(Math.max(-1,Math.min(1,(ax*bx+ay*by+az*bz)/(len||1))));
    list.push({i,x:nor[i],y:nor[i+1],z:nor[i+2],angle});
  }
  for(const list of groups.values())for(const p of list){
    let x=0,y=0,z=0;
    // Keep 45 degree chamfers crisp. Blending across the whole panel would
    // give a large flat drawer or island a diagonal ripple.
    const crease=[9,16,37,62,67].includes(o.mat[Math.floor(p.i/9)]) ? .53 : .76;
    for(const q of list)if(p.x*q.x+p.y*q.y+p.z*q.z>crease){
      x+=q.x*q.angle;y+=q.y*q.angle;z+=q.z*q.angle;
    }
    const length=Math.hypot(x,y,z);
    if(length>1e-6){nor[p.i]=x/length;nor[p.i+1]=y/length;nor[p.i+2]=z/length;}
  }
};
