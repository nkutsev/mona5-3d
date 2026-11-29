'use strict';

module.exports=function arcticMonitor(scene,{item,box,cylinder,rounded,loft},
  {name,room,anchor,rearEdge,thickness,width,height}) {
  const {charcoalEdge:black,tv}=scene.mats;
  const edge=rearEdge-anchor[1];
  const monitor=item(name,room,anchor,[width,2*(edge+1),50]);
  const mountX=18, mountY=edge-4.7;
  box(monitor,[mountX,mountY,.55],[11.6,10.5,1.1],black);
  box(monitor,[mountX,edge+.45,-4.8],[7.2,.9,9.6],black);
  box(monitor,[mountX,edge-3.7,-9.1],[7.2,9.2,1],black);
  const screwBottom=-9.1, screwTop=-thickness-.56;
  cylinder(monitor,[mountX,edge-5.2,(screwBottom+screwTop)/2],.65,.65,screwTop-screwBottom,black,-1,16);
  cylinder(monitor,[mountX,edge-5.2,-thickness-.28],2.3,2.3,.56,black,-1,24);
  cylinder(monitor,[mountX,mountY,3.55],2.6,2.6,5,black,-1,24);
  function armLink(a,b,width,thickness) {
    const [dx,dy,dz]=b.map((n,i)=>n-a[i]);
    const horizontal=Math.hypot(dx,dy), length=Math.hypot(horizontal,dz);
    const side=[dy/horizontal,-dx/horizontal,0];
    const up=[side[1]*dz/length,-side[0]*dz/length,horizontal/length];
    loft(monitor,[a,b].map(p=>rounded(width,thickness,1.05)
      .map(([x,z])=>p.map((n,i)=>n+x*side[i]+z*up[i]))),black);
  }
  const base=[mountX,mountY,6], elbow=[5,edge-10.6,17.4], wrist=[-2.5,-3.9,30.5];
  armLink(base,elbow,4.9,3.9);
  armLink(elbow,wrist,4.5,3.7);
  for(const [x,y,z] of [elbow,wrist])cylinder(monitor,[x,y,z],2.4,2.4,4.2,black,-1,24);
  box(monitor,[0,-5.1,30.5],[5.4,4.2,4.8],black);
  box(monitor,[0,-7.4,30.5],[11,1.4,11],black);
  box(monitor,[0,-9.25,30.5],[width,2.3,height],black);
  box(monitor,[0,-10.45,30.65],[width-1.3,.15,height-1.35],tv);
};
