'use strict';

function geometry(scene) {
  const boxes = new WeakMap();
  function item(name, room, anchor, size, rotation = 0) {
    const object = {name, room, anchor, size, rot0: rotation, pos: [], mat: [], par: [], pt: [], parts: []};
    scene.objects.push(object);
    boxes.set(object, []);
    return object;
  }
  function tri(object, a, b, c, material, part = -1, parameter = 0) {
    object.pos.push(...a, ...b, ...c);
    object.mat.push(material);
    object.par.push(parameter);
    object.pt.push(part);
  }
  function box(object, centre, size, material, part = -1) {
    const points = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]
      .map(corner => corner.map((s, i) => centre[i] + s * size[i] / 2));
    for (const [a,b,c,d] of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]) {
      tri(object, points[a], points[b], points[c], material, part);
      tri(object, points[a], points[c], points[d], material, part);
    }
    boxes.get(object)?.push({centre, size});
  }
  // Keep the cabinet's nominal size and the same hinge, cut a small real
  // chamfer into each edge to catch a highlight when seen at a grazing angle.
  function bevel(o,centre,size,finish,g=-1,radius=.19){
    const r=Math.min(radius,...size.map(x=>.35*x));
    const point=(signs,axis)=>centre.map((v,k)=>v+signs[k]*(size[k]*.5-(axis===k?0:r)));
    function face(points,reverse){
      if(reverse)points.reverse();
      for(let j=2;j<points.length;j++)tri(o,points[0],points[j-1],points[j],finish,g);
    }
    for(let i=0;i<3;i++){
      const j=(i+1)%3,k=(i+2)%3;
      function signs(a,b,c){const s=[];s[i]=a;s[j]=b;s[k]=c;return s;}
      for(const a of [-1,1]){
        face([[1,1],[-1,1],[-1,-1],[1,-1]].map(([b,c])=>point(signs(a,b,c),i)),a<0);
        for(const b of [-1,1]){
          const p=signs(a,b,-1),q=signs(a,b,1);
          face([point(p,i),point(p,j),point(q,j),point(q,i)],a*b<0);
        }
      }
    }
    for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1])
      face([0,1,2].map(axis=>point([a,b,c],axis)),a*b*c<0);
    boxes.get(o)?.push({centre,size});
  }
  function tube(o,path,radius,finish,g=-1,segments=8,closed=false){
    const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
    const unit=v=>v.map(t=>t/Math.hypot(...v));
    const at=i=>path[closed?(i+path.length)%path.length:Math.max(0,Math.min(path.length-1,i))];
    let up;
    const rings=path.map((p,j)=>{
      const tangent=unit(at(j+1).map((v,k)=>v-at(j-1)[k]));
      if(!up)up=Math.abs(tangent[2])>.94?[0,1,0]:[0,0,1];
      const side=unit(cross(up,tangent));
      up=cross(tangent,side);
      return Array.from({length:segments},(_,i)=>{
        const a=i*2*Math.PI/segments;
        return p.map((v,k)=>v+radius*(side[k]*Math.cos(a)+up[k]*Math.sin(a)));
      });
    });
    if(closed)rings.push(rings[0]);
    for(let i=1;i<rings.length;i++)for(let j=0;j<segments;j++){
      const a=rings[i-1],b=rings[i],k=(j+1)%segments;
      tri(o,a[j],a[k],b[k],finish,g);tri(o,a[j],b[k],b[j],finish,g);
    }
    if(!closed)for(let j=2;j<segments;j++){
      const a=rings[0],b=rings[rings.length-1];
      tri(o,a[0],a[j],a[j-1],finish,g);tri(o,b[0],b[j-1],b[j],finish,g);
    }
  }
  function cylinder(object, centre, rx, ry, height, material, part = -1, segments = 32) {
    const [x,y,z] = centre, bottom = z - height/2, top = z + height/2;
    for (let i = 0; i < segments; i++) {
      const point = (n,h) => [x+rx*Math.cos(n*2*Math.PI/segments),y+ry*Math.sin(n*2*Math.PI/segments),h];
      const a=point(i,bottom), b=point(i+1,bottom), c=point(i+1,top), d=point(i,top);
      tri(object,a,b,c,material,part); tri(object,a,c,d,material,part);
      tri(object,[x,y,top],d,c,material,part); tri(object,[x,y,bottom],b,a,material,part);
    }
    boxes.get(object)?.push({centre, size:[2*rx,2*ry,height]});
  }
  function part(object, definition) {
    return object.parts.push(definition)-1;
  }
  function rounded(width,depth,radius) {
    return [[1,1],[-1,1],[-1,-1],[1,-1]].flatMap(([x,y],corner)=>
      Array.from({length:9},(_,i)=>{
        const a=(corner+i/8)*Math.PI/2;
        return [x*(width/2-radius)+radius*Math.cos(a),y*(depth/2-radius)+radius*Math.sin(a)];
      }));
  }
  function loft(object,rings,material) {
    const count=rings[0].length, first=rings[0], last=rings[rings.length-1];
    for(let j=0;j<count;j++) {
      const next=(j+1)%count;
      for(let i=1;i<rings.length;i++) {
        const a=rings[i-1], b=rings[i];
        tri(object,a[j],a[next],b[next],material);
        tri(object,a[j],b[next],b[j],material);
      }
    }
    for(let j=1;j<count-1;j++) {
      tri(object,first[0],first[j+1],first[j],material);
      tri(object,last[0],last[j],last[j+1],material);
    }
  }
  // The editor tests occupied vertical intervals inside each footprint cell.
  function complete() {
    for (const o of scene.objects) {
      if (o.grid || o.name==='structure' || o.isFixed) continue;
      const [w,d,h] = o.size, nx=Math.max(1,Math.ceil(w/12)), ny=Math.max(1,Math.ceil(d/12));
      const lo=[], hi=[], solids=boxes.get(o)||[];
      for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) {
        const x=(i+.5)*w/nx-w/2, y=(j+.5)*d/ny-d/2;
        const hits=solids.filter(({centre:c,size:s})=>Math.abs(c[0]-x)<=(s[0]+w/nx)/2 && Math.abs(c[1]-y)<=(s[1]+d/ny)/2);
        lo.push(hits.length?Math.min(...hits.map(b=>b.centre[2]-b.size[2]/2)):solids.length?-1:0);
        hi.push(hits.length?Math.max(...hits.map(b=>b.centre[2]+b.size[2]/2)):solids.length?-1:h);
      }
      o.grid={nx,ny,lo,hi};
    }
  }
  return {item,box,bevel,tube,tri,cylinder,part,rounded,loft,complete};
}
module.exports = geometry;
