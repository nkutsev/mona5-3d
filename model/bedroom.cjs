'use strict';

const arcticMonitor=require('./monitor-arm.cjs');

module.exports = function bedroom(scene, kit, {place, officeChair}) {
  const {item,box,bevel,cylinder,part,tri,rounded,loft,tube}=kit;
  const room='Спалня', m=scene.mats;
  const wood=m.kitchenVeneer, walnut=m.darkWalnut, black=m.charcoalEdge;
  const bedX=664, leftTableX=551, rightTableX=777;
  const closetFront=200, closetWest=350, dividerX=516, dividerDepth=8;

  function quad(o,a,b,c,d,finish,group=-1) {
    tri(o,a,b,c,finish,group);
    tri(o,a,c,d,finish,group);
  }
  function turned(o,profile,finish) {
    loft(o,profile.map(([z,r])=>Array.from({length:48},(_,i)=>{
      const a=i*Math.PI/24;
      return [r*Math.cos(a),r*Math.sin(a),z];
    })),finish);
  }

  const wallWidth=286;
  const wall=item('Орехова стена с LED осветление',room,[bedX,2,0],[wallWidth,5,260]);
  wall.isFixed=true;
  box(wall,[0,-1.1,127],[wallWidth,1.8,254],black);
  const panelWidth=wallWidth/6;
  for(let i=0;i<6;i++) {
    bevel(wall,[(i-2.5)*panelWidth,.2,126.8],[panelWidth-.5,2.4,253.6],m.bedroomVeneer);
  }
  box(wall,[0,.7,255.7],[wallWidth-2,2.4,.8],m.led);
  wall.lights=[[[-141,3.8,255],[141,3.8,255],78,2.65]];
  box(wall,[0,0,258.8],[wallWidth,4,2.4],m.wall);

  function controls(name,x,y,z,rotation,types) {
    const pitch=5.3, width=types.length*pitch+1.4;
    const plate=item(name,room,[x,y,z],[width,1.6,7],rotation);
    plate.isFixed=true;
    box(plate,[0,.5,3.5],[width,1,7],black);
    types.forEach((type,i)=>{
      const offset=(i-(types.length-1)/2)*pitch;
      if(type==='socket') {
        box(plate,[offset,1.1,3.5],[3.9,.35,4.3],m.charcoal);
        for(const dx of [-.8,.8])box(plate,[offset+dx,1.34,3.5],[.58,.25,.76],m.black);
      } else {
        box(plate,[offset,1.1,3.5],[3.9,.35,4.6],m.charcoal);
        box(plate,[offset,1.3,4.1],[.65,.15,.36],m.greige);
      }
    });
  }
  for(const x of [leftTableX,rightTableX]) {
    controls('Контакти и ключове · '+(x===leftTableX?'ляво':'дясно'),x,3.4,59,0,
      ['socket','socket','switch','switch']);
  }
  controls('Ключове при входа · спалня',350,324,102,-90,['switch','switch']);
  controls('Ключ за осветлението · дрешник',dividerX,closetFront,102,0,['switch']);
  controls('Захранване · климатик',528,360,224,180,['socket']);

  // The 160 × 200 mattress keeps the headboard against the south wall.
  const bed=item('Двойно легло с тапицирана табла',room,[bedX,111,0],[163,210,114]);
  const bedWidthScale=160/178;
  function cushion(x,y,profile,color) {
    loft(bed,profile.map(([z,w,d,r])=>rounded(w,d,r).map(([a,b])=>[(x+a)*bedWidthScale,y+b,z])),color);
  }
  cushion(0,3,[[1,169,194,8],[5,171,195,9]],black);
  cushion(0,3,[[4,173,196,9],[8,180,200,12],[31,180,200,12],[35,176,196,10]],m.bedroomFabric);
  cushion(0,5,[[35,174,196,10],[40,178,200,12],[57,178,200,12],[62,174,196,10]],m.linen);
  require('./textiles.cjs')(kit).bedding(bed,m,bedWidthScale);
  tube(bed,rounded(179.7,199.9,12).map(([x,y])=>[x*bedWidthScale,y+3,30]),.26,m.livingDrape,-1,6,true);
  const paddedBack=[[1,168,103,14],[4,180,112,19],[11,181,114,21],[16,171,108,19]];
  loft(bed,paddedBack.map(([depth,w,h,r])=>rounded(w,h,r)
    .map(([x,z])=>[x*bedWidthScale,-106+depth,z+57])),m.bedroomFabric);
  tube(bed,rounded(171,108,19).map(([x,z])=>[x*bedWidthScale,-90,z+57]),.32,m.livingDrape,-1,8,true);
  bed.grid={nx:1,ny:1,lo:[0],hi:[114]};

  for(const [name,x] of [['ляво',leftTableX],['дясно',rightTableX]]) {
    const hasLamp=name==='дясно';
    const table=item('Кръгла нощна масичка · '+name,room,[x,33,0],[38,38,hasLamp?73:46]);
    turned(table,[[0,13.9],[1.4,14.5],[6,13.8],[40,8.8],[43,9.5]],wood);
    turned(table,[[41.8,16.8],[42.5,19],[45,19],[45.8,18.5],[45.5,17.5],[44.2,17.3]],m.walnutTop);
    if(hasLamp) {
      table.lights=[[[0,0,60],[0,0,60],82,-2.25]];
      cylinder(table,[0,0,46.6],7,7,1.8,m.olive);
      cylinder(table,[0,0,54.8],.7,.7,16,m.olive);
      turned(table,[[62,9],[64.5,9.2],[68.1,7.8],[71.4,4.5],[72.6,1.4]],m.olive);
      cylinder(table,[0,0,62.2],7.7,7.7,.5,m.led);
    }
    table.grid={nx:1,ny:1,lo:[0],hi:[46]};
  }
  for(const [i,dx,y,tip] of [[1,-9,33,101],[2,8,40,120]]) {
    const x=leftTableX+dx;
    const pendant=item('Черен пендел · спалня '+i,room,[x,y,tip],[6,6,260-tip]);
    pendant.lights=[[[0,0,0],[0,0,0],123,-1.94]];
    cylinder(pendant,[0,0,258-tip],3,3,4,black);
    cylinder(pendant,[0,0,(255-tip+44)/2],.22,.22,255-tip-44,black,-1,12);
    cylinder(pendant,[0,0,22.2],1.45,1.45,44,black);
    cylinder(pendant,[0,0,.25],1.16,1.16,.5,m.led);
  }
  const rail=item('Линейно осветление · спалня',room,[bedX,203,257],[3,210,3]);
  rail.lights=[[[0,-59,-2],[0,55,-2],305,-.95]];
  box(rail,[0,0,2],[2.5,210,2],m.track);
  for(const y of [-59,55])box(rail,[0,y,.85],[1.8,39,.7],m.trackLight);

  // The outlet faces the closet entrance along the aisle.
  const ac=item('Климатик · спалня',room,[475,351,218],[77,18,27],180);
  loft(ac,[[0,70,14,4],[3,75,17,5],[22,77,18,5],[25,73,16,4]]
    .map(([z,w,d,r])=>rounded(w,d,r).map(([x,y])=>[x,y,z])),m.white);
  box(ac,[0,8.2,5],[69,1,3.6],m.greige);
  box(ac,[0,8.7,4.8],[65,.4,1.15],m.charcoal);
  box(ac,[28,9,13],[1.25,.2,.7],m.led);

  const northWall=360, deskLeft=530, deskWidth=120, deskDepth=48;
  const deskBase=66, deskHeight=13, deskTop=2.9, deskTopZ=deskBase+deskHeight;
  const backGap=1, clampClearance=10;
  const deskY=northWall-backGap-deskDepth/2;
  const deskCase=deskHeight-deskTop;
  const caseDepth=deskDepth-clampClearance, caseY=clampClearance/2;

  const deskShelves=item('Отворени орехови рафтове · спалня',room,[564.5,northWall,0],[65,21,187]);
  deskShelves.isFixed=true;
  for(const top of [144,184])box(deskShelves,[0,-10.5,top-1.4],[65,21,2.8],walnut);
  box(deskShelves,[0,-16,141.05],[62,1.1,.6],m.led);
  deskShelves.lights=[[[-31,-16,140],[31,-16,140],95,-2.1]];
  for(const [x,h,finish] of [[-23,13,m.linen],[-19.4,15,m.kitchenTaupe],[-15.8,11,m.charcoal]]) {
    box(deskShelves,[x,-9.5,144+h/2],[3.25,10,h],finish);
  }
  box(deskShelves,[17,-9,150.5],[13,1.5,13],black);
  box(deskShelves,[17,-9.78,150.5],[10.4,.12,10.4],m.linen);
  box(deskShelves,[-16,-9,192],[18,1.5,16],walnut);
  box(deskShelves,[-16,-9.78,192],[14.7,.12,12.7],m.mediaWall);
  const vase=item('Керамична ваза на рафта · спалня',room,[582,349,184],[9,9,16]);
  turned(vase,[[0,2.7],[2,3.9],[6,4.4],[10.5,3.8],[14.5,1.95],[16,2.15]],m.kitchenTaupe);

  const desk=item('Окачено орехово бюро · спалня',room,[deskLeft+deskWidth/2,deskY,deskBase],
    [deskWidth,deskDepth,deskHeight],180);
  bevel(desk,[0,0,deskHeight-deskTop/2],[deskWidth,deskDepth,deskTop],walnut);
  // Leave a clear strip under the rear edge for the clamp and its screw.
  box(desk,[0,caseY,.4],[deskWidth,caseDepth,.8],m.walnutBack);
  box(desk,[0,caseY-caseDepth/2+1.15,deskCase/2],[116,2.3,deskCase],black);
  for(const x of [-59,59])box(desk,[x,caseY,deskCase/2],[2,caseDepth,deskCase],black);
  for(const x of [-54,54]) {
    box(desk,[x,-12.3,-.65],[4,25.4,1.3],black);
    box(desk,[x,-24.55,-4.05],[4,.9,8.1],black);
  }
  for(const x of [-29.25,29.25]) {
    const w=57.8,h=deskCase-1,faceZ=deskCase/2+.2;
    const drawer=part(desk,{type:'slide',vec:[0,20,0],kind:'Чекмедже на бюрото · спалня',
      id:'БЮ1',w,h,c:[x,23.1,faceZ],n:[0,1,0]});
    bevel(desk,[x,23.05,faceZ],[w,1.8,h],walnut,drawer);
    box(desk,[x,6.3,1.5],[w-4.8,33.6,1.3],m.walnutBack,drawer);
    box(desk,[x,-9.85,4.4],[w-4.8,1.3,7],wood,drawer);
    for(const dx of [-(w-5.8)/2,(w-5.8)/2])box(desk,[x+dx,6.3,4.4],[1.25,32.2,7],wood,drawer);
  }
  controls('Контакти под бюрото · спалня',617,northWall,52,180,['socket','socket']);
  officeChair('Работен стол · спалня',room,[570,293,0],m.bedroomMatte);

  arcticMonitor(scene,kit,{
    name:'Монитор 27″ на стойка Arctic X1-3D · спалня',room,anchor:[570,340,deskTopZ],
    rearEdge:northWall-backGap,thickness:deskTop,width:61,height:35
  });

  const linenWidth=65, linenDepth=38, linenX=deskLeft-linenWidth/2;
  const linens=item('Подов шкаф за бельо · спалня',room,[linenX,northWall-linenDepth/2,0],
    [linenWidth,linenDepth,deskTopZ],180);
  box(linens,[0,0,2.2],[60,33,4.4],black);
  box(linens,[0,0,5],[linenWidth,linenDepth,1.2],m.kitchenTaupe);
  box(linens,[0,0,deskTopZ-1.45],[linenWidth,linenDepth,2.9],walnut);
  const linenCase=deskTopZ-2.9-5.6, linenCaseZ=5.6+linenCase/2;
  box(linens,[0,-18.25,linenCaseZ],[61,1.5,linenCase],m.kitchenTaupe);
  for(const x of [-31.5,31.5])box(linens,[x,0,linenCaseZ],[2,38,linenCase],m.kitchenTaupe);
  const drawerSpacing=linenCase/3;
  for(let i=0;i<3;i++) {
    const z=5.6+(i+.5)*drawerSpacing;
    const drawer=part(linens,{type:'slide',vec:[0,26,0],kind:'Чекмедже за бельо',
      id:'БЛ1',w:60.5,h:drawerSpacing-.5,c:[0,18.25,z],n:[0,1,0]});
    bevel(linens,[0,18,z],[60.5,1.9,drawerSpacing-.5],m.kitchenTaupe,drawer);
    box(linens,[0,19.05,z+7.7],[19,.25,1.2],black,drawer);
    box(linens,[0,1,z-9],[57,31,1.5],wood,drawer);
    box(linens,[0,-14.25,z-2],[57,1.4,14],wood,drawer);
    for(const x of [-28,28])box(linens,[x,1,z-2],[1.4,30,14],wood,drawer);
  }

  const tvPanel=item('Орехова ламперия зад телевизора · спалня',room,[674,359.3,0],[143,1.4,scene.H]);
  tvPanel.isFixed=true;
  box(tvPanel,[0,.525,scene.H/2],[143,.35,scene.H],black);
  for(const x of [-143/3,0,143/3])bevel(tvPanel,[x,-.175,scene.H/2],[143/3-.25,1.05,scene.H],walnut);
  const tvScale=55*2.54/Math.hypot(150.5,85);
  const tv=place('TV','Телевизор · спалня',room,[bedX,355.2,92],0,[tvScale,1,tvScale]);
  tv.reflector={y:-1,side:-1};
  box(tv,[0,1.9,26],[26,2.3,15],black);

  const divider=item('Плътна преграда · дрешник',room,[dividerX,closetFront/2,0],[dividerDepth,closetFront,scene.H]);
  divider.isFixed=true;
  box(divider,[0,0,scene.H/2],[dividerDepth,closetFront,scene.H],black);
  scene.walkWalls.push([[dividerX,0],[dividerX,closetFront]]);

  const closetEast=dividerX-dividerDepth/2, frameWidth=closetEast-closetWest;
  const doorHeight=250, jamb=2.6;
  const front=item('Плъзгаща врата от опушено стъкло · дрешник',room,
    [(closetWest+closetEast)/2,closetFront,0],[frameWidth,10,scene.H]);
  front.isFixed=true;
  front.initialOpen=true;
  const half=frameWidth/2, left=-half+jamb, right=half-jamb, overlap=1.5;
  function glazedPanel(x0,x1,y,group=-1) {
    for(const x of [x0+1.25,x1-1.25])box(front,[x,y,doorHeight/2],[2.5,2.2,doorHeight-3],black,group);
    for(const z of [2.6,doorHeight-2.6])box(front,[(x0+x1)/2,y,z],[x1-x0-5,2.2,2.2],black,group);
    quad(front,[x0+2.5,y,3.7],[x1-2.5,y,3.7],[x1-2.5,y,doorHeight-3.7],
      [x0+2.5,y,doorHeight-3.7],m.dividerSmoke,group);
  }
  glazedPanel(left,overlap,-1.65);
  const travel=left+overlap;
  const glassLeaf=part(front,{type:'slide',vec:[travel,0,0],kind:'Плъзгаща врата · опушено стъкло',
    id:'ДР1',w:right+overlap,h:doorHeight,c:[(right-overlap)/2,1.65,doorHeight/2],n:[0,1,0]});
  glazedPanel(-overlap,right,1.65,glassLeaf);
  front.walkLeaf={pivot:[-overlap,1.65],end:[right,1.65],part:glassLeaf};
  scene.walkWalls.push([[closetWest,closetFront-1.65],[front.anchor[0]+overlap,closetFront-1.65]]);
  for(const x of [left-jamb/2,right+jamb/2])box(front,[x,0,doorHeight/2],[jamb,6,doorHeight],black);
  box(front,[0,0,.55],[frameWidth,6,1.1],black);
  box(front,[0,0,doorHeight+1],[frameWidth,6,3],black);
  box(front,[0,0,(doorHeight+2.5+scene.H)/2],[frameWidth,6,scene.H-doorHeight-2.5],black);
  for(const y of [-.8,4.1])box(front,[right-5,y,103],[2.1,1.6,19],black,glassLeaf);

  const wardrobe=item('Лостове и чекмеджета · дрешник',room,[382,94,0],[184,58,255],-90);
  box(wardrobe,[0,0,4],[184,58,8],black);
  for(const z of [9.3,253.7])box(wardrobe,[0,0,z],[184,58,2.6],wood);
  box(wardrobe,[0,-28,131],[183,2,242],wood);
  for(const x of [-91,-30.3,30.3,91])box(wardrobe,[x,0,131],[2,58,242],wood);
  for(const x of [-60.7,0,60.7]) {
    box(wardrobe,[x,0,210],[58.6,56,2],wood);
    box(wardrobe,[x,2,194],[58.6,2,2],black);
    for(const z of [208.5,252])box(wardrobe,[x,19,z],[56,1.2,.8],m.led);
  }
  for(const x of [-60.7,0]) {
    box(wardrobe,[x,0,68],[58.6,56,2],wood);
    for(const z of [19,37,55]) {
      const g=part(wardrobe,{type:'slide',vec:[0,34,0],kind:'Чекмедже · дрешник',
        w:57,h:16,c:[x,28,z],n:[0,1,0],id:'ДЧ1'});
      box(wardrobe,[x,27.5,z],[57,1.8,16],m.charcoal,g);
      box(wardrobe,[x,28.6,z+7],[52,.8,1.2],black,g);
      box(wardrobe,[x,1,z-6],[53,50,1.5],wood,g);
      box(wardrobe,[x,-23.5,z],[53,1.5,12],wood,g);
      for(const dx of [-26,26])box(wardrobe,[x+dx,1,z],[1.5,50,12],wood,g);
    }
  }

  const shelves=item('Плитки рафтове · дрешник',room,[461.5,18,0],[101,32,255]);
  shelves.lights=[[[-46,12,249],[46,12,249],230,-1.55]];
  box(shelves,[0,0,4],[101,32,8],black);
  box(shelves,[0,-15,131],[101,2,246],wood);
  for(const x of [-49.5,0,49.5])box(shelves,[x,0,131],[2,32,246],wood);
  for(const z of [9.3,48,90,131,173,214,253.7]) {
    box(shelves,[0,0,z],[101,32,2.6],wood);
    if(z>9.3)box(shelves,[0,12,z-1.6],[96,1.1,.55],m.led);
  }
  for(const [index,y] of [64,144].entries()) {
    const light=item('Спот '+(index+1)+' · дрешник',room,[460,y,256],[8,8,4]);
    light.isFixed=true;
    cylinder(light,[0,0,2],4,4,4,m.track);
    cylinder(light,[0,0,.25],2.75,2.75,.5,m.trackLight);
  }
};
