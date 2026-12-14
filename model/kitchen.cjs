'use strict';

module.exports = function kitchen(scene,kit,place,sources) {
  const {item,box,bevel,tube,cylinder,part,tri}=kit;
  const m=scene.mats, room='Кухня и трапезария';
  const taupe=m.kitchenWarmTaupe, ivory=m.kitchenIvory, edge=m.charcoalEdge, stone=m.kitchenStone;
  const westX=124.5, northY=687.5, depth=65;
  const baseSource=sources.get('Base cabinets + worktop (right wall)');

  function bounds(o,x1,y1,z1,x2,y2,z2,finish,g=-1) {
    box(o,[(x1+x2)/2,(y1+y2)/2,(z1+z2)/2],[x2-x1,y2-y1,z2-z1],finish,g);
  }
  function base(name,x,y,width,angle) {
    const o=item(name,room,[x,y,0],[width,depth,92],angle);
    box(o,[0,-2.6,4.8],[width-.4,59,9.6],edge);
    box(o,[0,-30.6,49],[width,2.1,78],taupe);
    for(const side of [-1,1])box(o,[side*(width/2-1),0,49],[2,62,78],taupe);
    return o;
  }
  function westBase(name,south,north) {
    return base(name,westX,(south+north)/2,north-south,-90);
  }
  function sideDoor(o,{x=0,y=31,z,w,h,side,finish,kind,id,handleZ=z,span=h>180?21:Math.min((h-3)/2,7.5)}) {
    // The hinge follows the outer edge so the leaf clears the neighbouring front.
    const pivot=[x+side*w/2,y+.95,0];
    const g=part(o,{type:'hinge',pivot,axis:[0,0,1],angle:-side*90,
      kind,id,w,h,c:[x,y,z],n:[0,1,0]});
    bevel(o,[x,y,z],[w,1.9,h],finish,g);
    const handle=x-side*(w/2-4);
    for(const end of [-1,1])box(o,[handle,y+1.55,handleZ+end*(span-1.1)],[.85,1.35,.95],edge,g);
    bevel(o,[handle,y+2.35,handleZ],[.92,.88,2*span],edge,g,.13);
    return g;
  }
  function bar(o,g,x,y,z,width) {
    for(const s of [-1,1])box(o,[x+s*(width/2-1.5),y+1.65,z],[.85,1.4,.85],edge,g);
    bevel(o,[x,y+2.7,z],[width,.95,1.1],edge,g,.15);
  }
  function liftDoor(o,x,y,top,width,kind='Повдигаща врата'){
    const z=top-19.7;
    const g=part(o,{type:'hinge',pivot:[x,y+.95,top-.7],axis:[1,0,0],angle:85,
      kind,id:'F1',w:width,h:38,c:[x,y,z],n:[0,1,0]});
    bevel(o,[x,y,z],[width,1.9,38],taupe,g);
    bar(o,g,x,y,z-16,Math.min(width-4,24));
  }
  function copySlide(source,index,o,point,vector,w,kind,parent,reflect=false) {
    const p=source.parts[index];
    const g=part(o,{type:'slide',vec:vector(p.vec),c:point(p.c),n:[0,1,0],
      w,h:p.h,kind,id:p.id,...(parent===undefined?{}:{parent,follow:false})});
    source.pt.forEach((owner,i)=>{
      if(owner!==index)return;
      const vertex=k=>point(source.pos.slice(i*9+k,i*9+k+3));
      const finish=source.mat[i];
      const material=finish===m.kwood||finish===m.taupe?taupe:finish===m.groove?edge:finish;
      tri(o,vertex(0),vertex(reflect?6:3),vertex(reflect?3:6),material,g,source.par[i]);
    });
    return g;
  }
  function baseSlide(o,index,x,w,kind,parent) {
    const p=baseSource.parts[index], scale=w/p.w;
    const point=([u,v,z])=>[x-(v-p.c[1])*scale,31+(p.c[0]-u)-(parent===undefined?0:2.55),z];
    return copySlide(baseSource,index,o,point,([u,v,z])=>[-v*scale,-u,z],w,kind,parent,true);
  }
  function upperRun(name,x,y,width,angle,count) {
    const upper=item(name,room,[x,y,150],[width,39,100],angle);
    const span=width/count;
    box(upper,[0,-15.9,50],[width,2.2,100],taupe);
    for(const z of [1,32,61,99])box(upper,[0,0,z],[width,32,2],z===1?ivory:taupe);
    for(let i=0;i<=count;i++) {
      const divider=-width/2+i*span;
      box(upper,[Math.max(-width/2+1,Math.min(width/2-1,divider)),0,50],[2,32,100],taupe);
    }
    for(let i=0;i<count;i++) {
      const cx=(i+.5)*span-width/2, faceWidth=span-.5;
      sideDoor(upper,{x:cx,y:17.15,z:31,w:faceWidth,h:59,side:i%2===0?-1:1,
        finish:ivory,kind:'Врата на горен шкаф',id:'W1'});
      liftDoor(upper,cx,17.15,100,faceWidth);
    }
    box(upper,[0,12,-.1],[width-3,1,.6],m.led);
    upper.lights=[[[-width/2+2,12,-1],[width/2-2,12,-1],112,-3.65]];
  }

  // Reserve the corner footprint shown on the architectural plan.
  const shaft=item('Инсталационна шахта · кухня',room,[125,687.5,0],[70,65,scene.H]);
  shaft.isFixed=true;
  box(shaft,[0,0,scene.H/2],shaft.size,m.wall);
  scene.walkWalls.push([[90,655],[160,655]],[[160,655],[160,720]]);

  // A107 / Д15: one 60 cm bay beyond the hall line at Y=360.
  // The extended entry wall in this layout reaches Y=382.
  const fridgeY=450, fridgeW=60;
  const workStart=fridgeY+fridgeW/2, workEnd=655;
  const workY=(workStart+workEnd)/2, workLength=workEnd-workStart;
  function tallCabinet(name,from,to) {
    const w=to-from;
    const o=item(name,room,[westX,(from+to)/2,0],[w,depth,250],-90);
    box(o,[0,-30.5,125],[w,4,250],taupe);
    for(const s of [-1,1])box(o,[s*(w/2-1),.75,125],[2,58.5,250],taupe);
    for(const z of [6,248])box(o,[0,0,z],[w-4,60,4],taupe);
    box(o,[0,27,3],[w-4,2,6],edge);
    return o;
  }
  // Match the top band of the wall units. The cupboard is separate
  // from the appliance, even when the entire 60 cm column is moved.
  function overhead(o,kind) {
    box(o,[0,0,211],[o.size[0]-4,59.8,2],taupe);
    liftDoor(o,0,31,250,o.size[0]-.9,kind);
  }
  const pantry=tallCabinet('Висок шкаф до антрето',385,fridgeY-fridgeW/2);
  for(const z of [40,74,108,142,176])
    box(pantry,[0,-1,z],[pantry.size[0]-4,55,1.8],ivory);
  sideDoor(pantry,{z:108.5,w:pantry.size[0]-.9,h:204,side:1,handleZ:125,span:17,
    finish:taupe,kind:'Врата на висок шкаф',id:'КВ1'});
  overhead(pantry,'Горен шкаф до антрето');

  const fridge=tallCabinet('Хладилник с фризер · 60 см модул',fridgeY-fridgeW/2,workStart);
  fridge.previousName='Хладилник с една врата · 60 см модул';
  const frontW=fridgeW-.9;
  // Insulated box, dividers, dark gaskets and a recessed grille below.
  box(fridge,[0,-26.7,110],[55,2.2,200],m.white);
  for(const x of [-26.5,26.5])box(fridge,[x,1.8,110],[2.6,54.8,200],m.white);
  for(const z of [10,64.3,92,209]){
    box(fridge,[0,1.8,z],[50.4,54.8,2],m.white);
    box(fridge,[0,29.5,z],[56,.75,1.9],edge);
  }
  box(fridge,[0,29,7.5],[56,1,4],edge);
  for(const z of [6.5,7.5,8.5])box(fridge,[0,29.6,z],[52,.3,.28],m.metal);

  // The main door keeps the hall-side hinge. Set the shelves back so
  // the bottle racks can swing into their own recess when it closes.
  const fridgeDoor=sideDoor(fridge,{z:151.45,w:frontW,h:118.1,side:1,handleZ:125,span:17,
    finish:taupe,kind:'Хладилно отделение',id:'Х1'});
  const door=fridge.parts[fridgeDoor];
  fridge.walkLeaf={pivot:door.pivot.slice(0,2),end:[-door.w/2,door.pivot[1]],part:fridgeDoor};
  box(fridge,[0,29.1,150.5],[54,1.9,114],m.white,fridgeDoor);
  for(const z of [115,138,161,184]){
    box(fridge,[0,-4,z],[50.4,42,.7],m.glass);
    bevel(fridge,[0,17,z],[50.4,1.2,1.4],m.steel);
    for(const x of [-24.45,24.45])box(fridge,[x,-4,z-.8],[1.5,41,1],m.white);
  }
  bevel(fridge,[0,2,207.5],[36,4,1],m.workLed);
  for(let i=-5;i<=5;i++)box(fridge,[i*1.6,-25.5,196],[.6,.35,5],m.steel);
  for(const z of [99,138,169]){
    bevel(fridge,[0,24,z],[46,8.3,1.4],m.white,fridgeDoor);
    for(const x of [-22.5,22.5])box(fridge,[x,24,z+4],[1,8.3,8],m.white,fridgeDoor);
    box(fridge,[0,20,z+4],[45,.5,7],m.glass,fridgeDoor);
    bevel(fridge,[0,20,z+7.5],[46,.9,1],m.steel,fridgeDoor);
  }

  // Pull the two lower sections out independently. Each carries its own
  // rails, open basket and front. The shorter rear tray leaves access below.
  function coldDrawer(id,kind,bottom,top,extension) {
    const z=(bottom+top)/2,h=top-bottom-.8;
    const g=part(fridge,{type:'slide',walkBarrier:true,vec:[0,extension,0],c:[0,31,z],n:[0,1,0],
      w:frontW,h,kind,id});
    bevel(fridge,[0,31,z],[frontW,1.9,h],taupe,g);
    bar(fridge,g,0,31,top-5,34);
    bevel(fridge,[0,29,z],[54,2.1,h-3],m.white,g);
    for(const x of [-24.5,24.5])box(fridge,[x,3,bottom+5],[1.3,47,2.5],m.steel,g);
    return g;
  }
  function basket(g,z,back,front,height) {
    const depth=front-back,y=(front+back)/2;
    bevel(fridge,[0,y,z],[47.6,depth,1.5],m.white,g);
    for(const x of [-23.3,23.3]){
      box(fridge,[x,y,z+height/2],[1,depth,height],m.white,g);
      bevel(fridge,[x,y,z+height],[1.4,depth,1],m.steel,g);
    }
    for(const v of [back+.5,front-.5])
      box(fridge,[0,v,z+height/2],[45.6,1,height],m.white,g);
  }
  const fresh=coldDrawer('Х2','Чекмедже за свежи продукти',64.3,92,42);
  basket(fresh,68,-20,28,18);
  box(fridge,[0,4,76],[.8,46,16],m.glass,fresh);
  const freezer=coldDrawer('ФЗ1','Фризер с две кошници',9.5,64.3,46);
  basket(freezer,14,-20,28,26);
  basket(freezer,43,-20,5,16);
  overhead(fridge,'Шкаф над хладилника');

  const sinkBase=westBase('Шкаф под мивката · лява линия',workStart,552);
  const sinkWidth=sinkBase.size[0]-.5;
  baseSlide(sinkBase,7,0,sinkWidth,'Чекмедже под мивката');
  baseSlide(sinkBase,6,0,sinkWidth,'U-образно чекмедже под мивката');
  baseSlide(sinkBase,5,0,sinkWidth,'Поставка за гъби');
  const bottle=westBase('Тесен шкаф за бутилки · лява линия',552,574);
  baseSlide(bottle,3,0,21.5,'Изтеглящ се шкаф за бутилки');
  const hobBase=westBase('Долни шкафове · лява линия',574,638);
  for(let i=0;i<3;i++)baseSlide(hobBase,i,0,63.5,'Чекмедже под котлоните');
  const filler=westBase('Краен шкаф · лява линия',638,655);
  sideDoor(filler,{z:49,w:16.4,h:77,side:1,finish:taupe,kind:'Врата на тесен шкаф',id:'КВ2'});
  box(filler,[0,0,49],[13,58,1.8],ivory);

  const westTop=item('Непрекъснат светъл плот · лява линия',room,[westX,workY,88],[depth,workLength,4]);
  // The cutout follows the sink, independently of the new worktop centre.
  const sinkY=522, cutStart=sinkY-workY-26.2, cutEnd=sinkY-workY+26.2;
  bounds(westTop,-32.5,-workLength/2,0,32.5,cutStart,4,stone);
  bounds(westTop,-32.5,cutEnd,0,32.5,workLength/2,4,stone);
  bounds(westTop,-32.5,cutStart,0,-17.2,cutEnd,4,stone);
  bounds(westTop,17.2,cutStart,0,32.5,cutEnd,4,stone);
  const sink=item('Черна мивка · лява линия',room,[westX,sinkY,75],[38,56,17.2]);
  for(const side of [-1,1]) {
    box(sink,[side*18.15,0,16.8],[1.7,56,.6],edge);
    box(sink,[0,side*27.15,16.8],[34.6,1.7,.6],edge);
  }
  const bottom=[[-13,-21,1],[13,-21,1],[13,21,1],[-13,21,1]];
  const rim=[[-17.3,-26.3,16.8],[17.3,-26.3,16.8],[17.3,26.3,16.8],[-17.3,26.3,16.8]];
  for(let i=0;i<4;i++) {
    const j=(i+1)%4;
    tri(sink,rim[i],rim[j],bottom[j],edge);
    tri(sink,rim[i],bottom[j],bottom[i],edge);
  }
  tri(sink,bottom[0],bottom[1],bottom[2],edge);
  tri(sink,bottom[0],bottom[2],bottom[3],edge);
  cylinder(sink,[-5,0,1.13],2.15,2.15,.22,m.steel,-1,20);
  cylinder(sink,[-5,0,1.29],1.74,1.74,.12,edge,-1,24);
  cylinder(sink,[-5,0,1.38],1.4,1.4,.10,m.steel,-1,24);
  const tap=item('Смесител · лява линия',room,[111.5,sinkY,92],[26,4,33],180);
  cylinder(tap,[11,0,.52],2,2,1.04,m.metal);
  cylinder(tap,[11,0,6.1],1.87,1.87,11.4,edge);
  cylinder(tap,[11,0,11.65],1.93,1.93,.36,m.steel);
  const arch=Array.from({length:23},(_,i)=>[11*Math.cos(Math.PI*i/22),0,20.8+11*Math.sin(Math.PI*i/22)]);
  tube(tap,[[11,0,11.6],...arch,[-11,0,18.4]],1.15,edge,-1,20);
  cylinder(tap,[-11,0,17.8],1.28,1.28,2.1,m.metal);
  cylinder(tap,[-11,0,16.75],1.02,1.02,.16,m.steel);
  bevel(tap,[8.1,0,10.3],[6,1.3,1.15],edge);
  bevel(tap,[5.55,0,13.2],[1,1.3,6.5],edge);
  place('Hob','Индукционен плот · лява линия',room,[115.5,602,92],0,[1,44/52,1]);
  place('Extractor hood','Аспиратор',room,[101.5,602,147],0,[1,44/52,1]);
  const westBack=item('Светъл кухненски гръб · лява линия',room,[93.5,workY,92],[3,workLength,58]);
  box(westBack,[0,0,29],westBack.size,ivory);
  upperRun('Горни шкафове · лява линия',109,workY,workLength,-90,3);

  const landing=base('Долен шкаф до шахтата · северен ред',180,northY,40,180);
  box(landing,[0,0,49],[36,59,1.8],ivory);
  sideDoor(landing,{z:49,w:39.4,h:77,side:-1,finish:taupe,kind:'Врата на долен шкаф',id:'КВ3'});
  const dishes=base('Чекмеджета за съдове · северен ред',230,northY,60,180);
  baseSlide(dishes,8,0,59.5,'Чекмедже за чинии');
  const utensils=baseSlide(dishes,9,0,59.5,'Чекмедже за тигани');
  baseSlide(dishes,10,0,51,'Вътрешно чекмедже за прибори',utensils);
  const prepTop=item('Работен плот до фурната · северен ред',room,[210,northY,88],[100,depth,4]);
  bevel(prepTop,[0,0,2],prepTop.size,stone,-1,.27);
  const landingBack=item('Светъл кухненски гръб · северен ред',room,[210,718.5,92],[100,3,58]);
  box(landingBack,[0,0,29],landingBack.size,ivory);
  upperRun('Горни шкафове · северен ред',210,703,100,180,2);

  const oven=item('Колона с фурна и рафтове',room,[290,northY,0],[60,65,250],180);
  box(oven,[0,-31.2,125],[60,2.6,250],taupe);
  for(const x of [-29,29])box(oven,[x,0,125],[2,65,250],taupe);
  for(const z of [5,138.3,248.8])box(oven,[0,0,z],[56,62,2.4],taupe);
  for(const z of [164,192,219])box(oven,[0,0,z],[56,58,1.8],ivory);
  const ovenSource=sources.get('Oven tower');
  const ovenPoint=([x,y,z])=>[x,y+1.7,z];
  const identity=v=>v;
  const pot=copySlide(ovenSource,0,oven,ovenPoint,identity,60,'Долно чекмедже');
  copySlide(ovenSource,1,oven,ovenPoint,identity,52,'Вътрешен органайзер',pot);
  sideDoor(oven,{z:193.8,w:59.4,h:109.3,side:1,finish:taupe,kind:'Врата към рафтовете',id:'ФШ1'});
  box(oven,[0,31.1,69.2],[59.4,1.9,17.5],taupe);
  box(oven,[0,0,79.2],[55,61,2],edge);
  box(oven,[0,-26,107],[53,2,55.5],edge);
  for(const z of [97,116])box(oven,[0,1,z],[52,48,.65],m.steel);
  box(oven,[0,31.2,133.1],[55,2,9],edge);
  box(oven,[0,32.45,132.6],[13,.34,2.65],m.tv);
  for(const x of [-22,22])box(oven,[x,32.5,132.9],[4,.8,4],m.steel);
  const ovenDoor=part(oven,{type:'hinge',pivot:[0,31,79.6],axis:[1,0,0],angle:-86,
    id:'Ф1',kind:'Врата на фурната',w:55,h:48,c:[0,31,103.6],n:[0,1,0]});
  box(oven,[0,31,103.6],[55,2,48],edge,ovenDoor);
  box(oven,[0,32.08,103.25],[46,.22,34],m.tv,ovenDoor);
  for(const x of [-21,21])box(oven,[x,33.2,122.3],[1.8,2.4,1.4],m.steel,ovenDoor);
  bevel(oven,[0,34.45,122.3],[47,1.4,1.45],m.steel,ovenDoor);
  for(let i=0;i<13;i++)box(oven,[(i-6)*3.9,32.2,81.7],[3.25,.25,.42],m.black,ovenDoor);
  for(const x of [-4,-2,2,4])box(oven,[x,32.65,132.6],[.6,.15,.25],m.led);


  const island=item('Самостоятелен остров · втори кухненски ред',room,[287.5,502.5,0],[135,65,92],90);
  box(island,[0,-2,4.8],[129,59,9.6],edge);
  box(island,[0,-29.8,48.8],[129,2.8,78.4],edge);
  for(const x of [-21.4,21.4])box(island,[x,0,48.8],[2,62,78.4],taupe);
  baseSlide(island,8,-42.8,42.2,'Чекмедже за чинии');
  const pans=baseSlide(island,9,-42.8,42.2,'Чекмедже за тигани');
  baseSlide(island,10,-42.8,35.2,'Вътрешно чекмедже за прибори',pans);
  for(const [x,side] of [[0,-1],[42.8,1]]) {
    box(island,[x,0,49],[40,56,1.8],ivory);
    sideDoor(island,{x,z:49,w:42.2,h:77,side,finish:taupe,kind:'Врата на острова',id:'ОС1'});
  }
  bevel(island,[0,0,90],[135,65,4],stone,-1,.27);
  for(const x of [-66,66])bevel(island,[x,0,44],[3,65,88],stone);
  for(let i=0;i<38;i++)bevel(island,[(i-18.5)*3.35,-31.25,48.4],[1.7,1.1,77],taupe,-1,.14);
  box(island,[0,-31.2,87.45],[128,1.1,.6],m.led);
  island.lights=[[[-64,-32,87.4],[64,-32,87.4],53,-2.1]];

  require('./dining.cjs')(scene,kit,room,[411,562]);
  for(const [i,x] of [201,384].entries()) {
    const track=item('Осветителна шина · кухня '+(i+1),room,[x,555,256],[3,238,3]);
    track.lights=[[[0,-89,-2],[0,89,-2],335,-1.23]];
    box(track,[0,0,2],[2.5,238,2],m.track);
    for(const y of [-86,0,86])box(track,[0,y,.8],[1.7,22,1.2],m.trackLight);
  }
};
