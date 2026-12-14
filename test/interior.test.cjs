'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const surfaces=require('../model/surfaces.cjs');
const soften=require('../model/normals.cjs');
const geometry=require('../model/geometry.cjs');
const html=fs.readFileSync(path.join(__dirname,'../docs/index.html'),'utf8');
const scene=JSON.parse(html.match(/^const D=(.+);/m)[1]);

test('material fields are repeatable and retain distinct height variation',()=>{
  const a=surfaces();
  assert.equal(a.length,512*512*4);
  assert.deepEqual(a,surfaces());
  for(let k=0;k<4;k++){
    let min=255,max=0;
    for(let i=k;i<a.length;i+=4){min=Math.min(min,a[i]);max=Math.max(max,a[i]);}
    assert.ok(max-min>120);
  }
});
test('a bevel preserves the nominal cabinet bounds, collision and part id',()=>{
  const data={objects:[]},kit=geometry(data);
  const o=kit.item('door','kitchen',[0,0,0],[40,2,60]);
  kit.bevel(o,[0,0,30],o.size,7,kit.part(o,{type:'hinge'}));
  kit.complete();
  assert.ok(o.pt.every(id=>id===0));
  assert.equal(o.mat.length,44);
  assert.ok(o.grid.hi.every(z=>z===60));
  for(let i=0;i<3;i++){
    const coords=o.pos.filter((_,k)=>k%3===i);
    assert.equal(Math.max(...coords)-Math.min(...coords),o.size[i]);
  }
});
test('smooth normals stay on their side of a crease, part or material',()=>{
  const pos=new Float32Array(5*9),nor=new Float32Array(pos.length);
  const faces=[[1,0,0],[.8,.6,0],[0,1,0],[.9,0,.43589],[.9,0,.43589]];
  faces.forEach((v,i)=>{
    pos.set([0,0,0,1,0,0,0,1,0],i*9);
    for(let k=0;k<3;k++)nor.set(v,i*9+3*k);
  });
  soften({mat:[7,7,7,6,7],pt:[0,0,0,0,1]},pos,nor);
  assert.ok(nor[1]>.2&&nor[1]<.5);
  assert.equal(nor[2],0);
  assert.equal(nor[18],0);
  assert.equal(nor[19],1);
  assert.ok(nor.every(Number.isFinite));
});
test('the default apartment fits the emitter budget and reflects its actual panes',()=>{
  const fixtures=scene.objects.flatMap(o=>o.lights||[]);
  const limit=Number(html.match(/uniform vec4 uStart\[(\d+)\]/)[1]);
  assert.ok(fixtures.length>0&&fixtures.length<=limit);
  for(const [a,b,r,p] of fixtures){
    assert.ok(a.length===3&&b.length===3&&[...a,...b,r,p].every(Number.isFinite));
    assert.ok(r>0&&p!==0);
  }
  const reflectors=scene.objects.filter(o=>o.reflector);
  assert.equal(reflectors.length,4);
  for(const o of reflectors){
    const visible=o.mat.some((m,t)=>[scene.mats.tv,scene.mats.mirror].includes(m)&&
      [1,4,7].every(k=>Math.abs(o.pos[t*9+k]-o.reflector.y)<.01));
    assert.ok(visible,o.name);
  }
});
test('interior views, lights and articulated furniture are included in the offline build',()=>{
  for(const id of ['bed','kitchen','fridge','salon','bath','hall','desk']){
    assert.ok(html.includes('data-place="'+id+'"'));
  }
  assert.ok(html.includes('id="roomLights"'));
  for(const name of ['Самостоятелен остров · втори кухненски ред','Хладилник с фризер · 60 см модул','Сгъваема стъклена преграда']){
    const o=scene.objects.find(o=>o.name===name);
    assert.ok(o.parts.length&&o.parts.every((_,i)=>o.pt.includes(i)),name);
  }
});

test('warm taupe fronts and fridge bay match the left run without overlaying the worktop',()=>{
  const {kitchenWarmTaupe}=scene.mats;
  assert.deepEqual(scene.cols[kitchenWarmTaupe].map(c=>Math.round(c*255)),[158,139,125]);
  const find=name=>scene.objects.find(o=>o.name.startsWith(name));
  const fridge=find('Хладилник с фризер');
  for(const o of [fridge,find('Колона с фурна'),find('Самостоятелен остров'),find('Горни шкафове · лява')])
    assert.ok(o.mat.includes(kitchenWarmTaupe),o.name);
  assert.equal(fridge.rot0,-90);
  assert.equal(fridge.anchor[1],450);
  const end=fridge.anchor[1]+fridge.size[0]/2;
  for(const o of [find('Непрекъснат светъл плот'),find('Светъл кухненски гръб · лява'),find('Шкаф под мивката'),find('Горни шкафове · лява')]){
    const length=o.size[o.rot0===-90?0:1];
    assert.equal(o.anchor[1]-length/2,end,o.name);
  }
});

test('the hall-side hinge clears the island throughout the fridge swing',()=>{
  const fridge=scene.objects.find(o=>o.name.startsWith('Хладилник с фризер'));
  const island=scene.objects.find(o=>o.name.startsWith('Самостоятелен остров'));
  const {part,pivot}=fridge.walkLeaf, door=fridge.parts[part];
  assert.deepEqual(pivot,door.pivot.slice(0,2));
  assert.equal(door.angle,-90);
  assert.ok(pivot[0]>0);
  assert.equal(island.rot0,90);
  // The full swept disk includes the handle, inner liner and all door bins.
  const hx=fridge.anchor[0]+pivot[1],hy=fridge.anchor[1]-pivot[0];
  let radius=0;
  for(let n=0;n<fridge.pos.length;n+=3){
    if(fridge.pt[Math.floor(n/9)]!==part)continue;
    radius=Math.max(radius,Math.hypot(fridge.pos[n]-pivot[0],fridge.pos[n+1]-pivot[1]));
  }
  assert.ok(radius>=door.w);
  const gap=(x,y)=>Math.hypot(x-hx,y-hy)-radius;
  assert.ok(gap(island.anchor[0]-island.size[1]/2,island.anchor[1]-island.size[0]/2)>40);
  for(const p of island.parts.filter(p=>p.type==='slide')){
    const frontX=island.anchor[0]-p.c[1]-p.vec[1]-1;
    const nearY=island.anchor[1]+p.c[0]-p.w/2;
    assert.ok(gap(frontX,nearY)>0,p.kind);
  }
});

test('the two chilled sections, freezer and overhead cupboard open independently',()=>{
  const fridge=scene.objects.find(o=>o.name.startsWith('Хладилник с фризер'));
  const [main,fresh,freezer,upper]=fridge.parts;
  assert.equal(fridge.walkLeaf.part,0);
  assert.deepEqual(fridge.parts.map(p=>p.type),['hinge','slide','slide','hinge']);
  assert.deepEqual(upper.axis,[1,0,0]);
  assert.deepEqual(main.axis,[0,0,1]);
  const fronts=[freezer,fresh,main,upper];
  for(const [i,p] of fronts.entries()){
    assert.equal(p.parent,undefined);
    assert.ok(p.c[2]-p.h/2>0 && p.c[2]+p.h/2<=fridge.size[2]);
    if(i>0){
      const prev=fronts[i-1];
      const gap=p.c[2]-p.h/2-(prev.c[2]+prev.h/2);
      assert.ok(gap>0&&gap<1.1,p.kind);
    }
  }
  const island=scene.objects.find(o=>o.name.startsWith('Самостоятелен остров'));
  const islandEdge=island.anchor[0]-island.size[1]/2;
  for(const p of [fresh,freezer]){
    assert.ok(p.walkBarrier && p.vec[1]>=40);
    const group=fridge.parts.indexOf(p);
    let far=-Infinity;
    for(let n=0;n<fridge.pt.length;n++){
      if(fridge.pt[n]!==group)continue;
      for(let k=1;k<9;k+=3)far=Math.max(far,fridge.pos[n*9+k]);
    }
    assert.ok(Number.isFinite(far));
    const open=fridge.anchor[0]+far+p.vec[1];
    assert.ok(islandEdge-open>48);
    assert.ok(islandEdge-open>Math.max(...island.parts.filter(d=>d.type==='slide').map(d=>d.vec[1])));
  }
});
