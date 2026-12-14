'use strict';

// Ground plan in metres, origin at D15's floor. +X looks out of the loggia.
// A107 fixes the host footprint, not the street width or neighbouring heights.
// Only the geometry across the street shifts when comparing distances.
module.exports = function makeSite() {
  const ground=-12.5, edge=9.7, opposite=edge+32;
  const vertices=[];
  let seed=1505, movable=0;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const chalk=0xe6e5df, stone=0xb7b9b8, slate=0x535961, rim=0x262b32,
        roof=0x45494c, charcoal=0x34383b, brick=0xab9f8b;
  // Material types: plaster, glazing, vegetation, grass, asphalt, brick, paving.
  function tri(a,b,c,color,kind=0) {
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
    const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const length=Math.hypot(nx,ny,nz)||1;
    const r=(color>>16)/255,g=(color>>8&255)/255,bl=(color&255)/255;
    for(const p of [a,b,c])vertices.push(p[0]*100,p[1]*100,p[2]*100,
      nx/length,ny/length,nz/length,r,g,bl,kind,movable);
  }
  function quad(a,b,c,d,col,kind) {
    tri(a,b,c,col,kind);tri(a,c,d,col,kind);
  }
  // An oriented facade: u along the frontage, positive v out towards the street.
  function frame(x,y,dx=1,dy=0) {
    const pt=(u,v,z)=>[x+dx*u-dy*v,y+dy*u+dx*v,z];
    function block(u,v,z,w,d,h,col,kind=0) {
      const a=pt(u,v,z),b=pt(u+w,v,z),c=pt(u+w,v+d,z),e=pt(u,v+d,z);
      const lift=p=>[p[0],p[1],z+h];
      const A=lift(a),B=lift(b),C=lift(c),E=lift(e);
      quad(a,b,B,A,col,kind);quad(b,c,C,B,col,kind);
      quad(c,e,E,C,col,kind);quad(e,a,A,E,col,kind);
      quad(A,B,C,E,col,kind);quad(a,e,c,b,col,kind);
    }
    function face(u,v,z,w,h,col,kind=0) {
      quad(pt(u,v,z),pt(u,v,z+h),pt(u+w,v,z+h),pt(u+w,v,z),col,kind);
    }
    function rail(u,v,z,w,detailed) {
      block(u,v,z+.97,w,.045,.055,rim);
      if(detailed) {
        for(let i=0;i<=w;i+=.145)face(u+i,v+.02,z,.032,1,charcoal);
      } else face(u,v,z,w,.97,slate);
    }
    function bay(u,z,w,h,balcony=false,detail=false) {
      const pane= [0x46525b,0x657077,0x343e45,0x7e868a][Math.floor(random()*4)];
      const trim=detail?0x32353a:slate;
      face(u,.021,z,w,h,trim);
      const clear=w-.18;
      face(u+.09,.035,z+.09,clear,h-.18,pane,1);
      const count=Math.max(2,Math.round(w/1.08));
      for(let j=1;j<count;j++)face(u+.06+clear*j/count,.078,z+.06,.057,h-.12,rim);
      if(detail) {
        // Alternating blinds and panel reveals, without neighbouring interiors.
        if(random()>.23){
          const a=clear*(.11+.35*random()),left=random()>.5?u+.11:u+w-.11-a;
          face(left,.046,z+.1,a,h-.2,0xafaead,1);
          for(let t=.06;t<a;t+=.135)face(left+t,.053,z+.1,.032,h-.2,0x858585,1);
        }
        if(random()>.63)face(u+.09,.061,z+h*.75,clear,h*.25-.08,0x868788);
        face(u+.09,.07,z+h-.225,clear,.135,0x394147,1);
        block(u,.01,z,w,.16,.07,trim);
        block(u,.01,z+h-.06,w,.14,.06,trim);
        for(const a of [u,u+w-.052])block(a,.02,z,.052,.11,h,trim);
        if(balcony) {
          block(u-.08,0,z-.12,w+.16,.91,.16,stone);
          block(u-.08,0,z+h-.03,w+.16,.87,.13,chalk);
          block(u-.08,0,z,.1,.87,h,chalk);
          block(u+w-.02,0,z,.1,.87,h,chalk);
          rail(u,.84,z,w,true);
          if(random()>.53)block(u+.28,.23,z+.03,.8,.29,.34,0x67696b);
        }
      }
    }
    return {block,face,bay,rail};
  }
  const {block}=frame(0,0);
  // A107: D14 on the right when looking out, E22 on the left. Leave the
  // whole D15 opening empty, including the recessed balcony, for the editor.
  function host() {
    const west=-104, south=-11.4, north=7.4;
    block(west,south,ground,113.7,18.8,3.54,brick,5);
    // Continue the recessed loggia stack below D15. The other homes have
    // opaque glazing, even when looking into one of these recesses.
    block(west,south,-8.96,112.3,18.8,8.82,chalk);
    block(edge-1.4,south,-8.96,1.4,11.43,8.82,chalk);
    block(edge-1.4,3.63,-8.96,1.4,3.77,8.82,chalk);
    block(west,south,-.14,113.7,18.8,.015,stone);
    block(west,south,-.125,113.7,11.19,2.73,chalk);
    block(west,-.21,-.125,103.75,7.61,2.73,chalk);
    block(-.25,3.83,-.125,.89,3.57,2.73,chalk);
    block(west,south,2.605,113.7,18.8,.395,chalk);
    block(west+1.4,south+1.5,3,110.8,15.8,2.88,slate);
    block(west-.1,south-.12,5.88,113.9,19.04,.23,rim);
    // u runs to decreasing Y for an east-facing wall.
    const facing=frame(edge,north,0,-1);
    for(let i=0;i<4;i++){
      const z=ground+(i===0?.34:.95+i*2.99);
      for(const [u,w] of [[1.15,2.31],[3.77,3.6],[7.89,4.7],[13.2,4.75]]) {
        if(i>0&&w===3.6) {
          const inset=frame(edge-1.4,north,0,-1);
          inset.bay(u+.22,z-.32,w-.44,2.48,false,true);
          facing.block(u,-1.4,z-.52,w,1.4,.51,chalk);
          facing.rail(u,-.12,z-.16,w,true);
          facing.block(u-.055,0,z-.06,w+.11,.12,.08,rim);
        }else facing.bay(u,z,w,i?2.16:2.7,false,true);
      }
    }
    facing.bay(8.15,.55,4.7,2,false,true);facing.bay(13.45,.55,4.45,2,false,true);
    // Shadow reveals and projecting frames around D15's actual openings.
    for(const [u,w,bottom] of [[1.15,2.31,.53],[3.77,3.6,.33]]){
      for(const a of [u,u+w])facing.block(a-.035,-.08,bottom,.07,.19,2.57-bottom,rim);
      for(const z of [bottom,2.55])facing.block(u,-.08,z,w,.19,.055,rim);
    }
    function bays(f,length,levels) {
      const n=Math.floor(length/5.6),span=length/n;
      for(const z of levels)for(let i=0;i<n;i++)f.bay(i*span+.42,z,span-.84,2.1);
    }
    bays(frame(edge,south,-1,0),113.7,[-12.12,-8.44,-5.45,-2.46,.55]);
    bays(frame(west+18,north),77.7,[-12.12,-8.44,-5.45,-2.46,.55]);
    bays(frame(edge-1.4,north-1.5,0,-1),15.8,[3.32]);
    bays(frame(edge-1.4,south+1.5,-1,0),110.8,[3.32]);
    bays(frame(west,south,0,1),18.8,[-12.12,-8.44,-5.45,-2.46,.55]);
    facing.rail(.2,0,3,18.4,true);
    frame(edge,south,-1,0).rail(.2,0,3,113.3,true);
    for(const x of [west,edge-18.2]){
      block(x,north,ground,18.2,23.95,3.54,brick,5);
      block(x,north,-8.96,18.2,23.95,8.96,chalk);
      block(x+1.55,north,0,15.1,22.4,2.86,slate);
      block(x+.84,north,2.86,16.52,23.2,.19,rim);
      const wing=frame(x+18.2,31.35,0,-1);
      const floors=[-12.14,-8.44,-5.45,-2.46];
      bays(wing,23.9,floors);bays(frame(x,north,0,1),23.9,floors);
      bays(frame(x,31.35),18.2,floors);
      bays(frame(x+16.65,29.8,0,-1),22.4,[.24]);
      bays(frame(x+1.55,north,0,1),22.4,[.24]);
      wing.rail(.1,-.12,0,23.6,true);
      frame(x,31.35).rail(.2,-.12,0,17.8,false);
    }
    for(let i=0;i<5;i++)block(west+8+i*22,south+6,6.11,4,3.2,.87,stone);
  }
  // Six levels with a recessed last floor, stepped between entrances В and Г.
  function mona6(){
    movable=1;
    const x=opposite,y=-11.4;
    for(const [start,count,step] of [[0,7,0],[24.5,9,0],[56,7,-1.7],[80.5,6,-1.7]]){
      const base=ground+step,length=count*3.5;
      const front=frame(x,y+start,0,1);
      front.block(0,-16,ground-2,length,16,5.5+step,charcoal);
      front.block(0,-16,base+3.5,length,16,12,chalk);
      front.block(0,-14.75,base+15.5,length,13.3,2.95,slate);
      front.block(0,-15.15,base+18.45,length,14.18,.19,roof);
      front.block(length*.39,-10.3,base+18.64,4.35,4,1.08,stone);
      front.block(length*.39-.12,-10.4,base+19.7,4.59,4.2,.12,roof);
      for(let i=0;i<count;i++){
        const u=3.5*i,core=i===Math.floor(count/2);
        if(core){
          front.block(u+.12,-.1,base+.1,3.26,.39,18.46,roof);
          front.face(u+.63,.31,base+.08,2.24,2.7,0x202429,1);
          front.block(u+.2,.29,base+2.8,3.1,1.22,.13,rim);
          for(let k=0;k<4;k++)front.face(u+.3+k*.065,.32,base+3.1,.033,15.2,rim);
        }
        else front.bay(u+.22,base+.29,3.06,2.95);
        for(let level=0;level<4;level++){
          const z=base+3.5+level*3;
          if(core) {
            front.face(u+1.05,.31,z+.53,1.4,2.05,rim);
            front.face(u+1.14,.33,z+.61,1.22,1.89,0x384551,1);
            front.face(u+1.72,.35,z+.61,.063,1.89,rim);
            front.block(u+.97,.29,z+.48,1.56,.23,.08,stone);
          }else{
            const recess=i%2===1||i===0;
            front.bay(u+.31,z+(recess?.12:.36),2.88,recess?2.68:2.31,recess,true);
          }
          frame(x+16,y+start+length,0,-1).bay(length-u-3.1,z+.3,2.65,2.32);
        }
        if(!core)frame(x+1.45,y+start,0,1).bay(u+.4,base+15.66,2.7,2.48,false,true);
        if(i%2===0)front.block(u+.73,-5.5,base+18.64,1.1,1.35,.49,0x818589);
      }
      front.rail(.06,-.06,base+15.5,length-.12,true);
      front.block(0,-.05,base+15.26,length,.21,.23,chalk);
    }
    // Return at ул. Васил Стефанов and the oblique far wing.
    function returnWing(f,len,drop) {
      const base=ground+drop;
      f.block(0,-16,ground-2,len,16,5.5+drop,charcoal);
      f.block(0,-16,base+3.5,len,16,12,chalk);
      f.block(1.45,-14.6,base+15.5,len-2.9,13.15,2.95,slate);
      f.block(.92,-15,base+18.45,len-1.84,14,.19,roof);
      const count=Math.floor(len/3.5), w=len/count;
      for(let j=0;j<count;j++) {
        const u=w*j+.35;
        f.bay(u,base+.23,w-.7,2.97);
        for(let k=0;k<4;k++) {
          f.bay(u,base+3.82+k*3,w-.7,2.35);
          f.face(u,-16.05,base+3.82+k*3,w-.7,2.35,slate,1);
        }
      }
      f.rail(.1,-.09,base+15.5,len-.2,false);
    }
    returnWing(frame(x+49,y,-1,0),49,0);
    returnWing(frame(x,90.1,.895,.446),46,-1.7);
    // Garden inside the opposite U, kept with the adjustable building.
    paving(x+16,4.6,32,66,0,0x93aa76,3);
    paving(x+19,4.6,1.65,66,.04,0xcbc8bb);
    paving(x+19,31,29,1.65,.05,0xcbc8bb);
    for(let k=0;k<8;k++){
      tree(x+23,8+k*8,6+random()*2,false);
      tree(x+42,11+k*8,5+random()*3,false);
    }
    movable=0;
  }
  function paving(x,y,w,d,h,col,kind=6) {
    const z=ground+h;
    quad([x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z],col,kind);
  }
  const foliage=[0x658153,0x718758,0x87995d,0x587553,0x738a55];
  // Faceted crowns in several overlapping tufts keep the tree line permeable.
  function tuft(x,y,z,r,h,color) {
    const ring=(dz,offset)=>Array.from({length:7},(_,i)=>{
      const a=i*2*Math.PI/7+offset,q=r*(.72+random()*.38);
      return [x+q*Math.cos(a),y+q*Math.sin(a),z+h*(dz+random()*.24)];
    });
    const low=ring(-.51,0),high=ring(.24,.39);
    for(let i=0;i<7;i++){
      const j=(i+1)%7;
      quad(low[i],low[j],high[j],high[i],color,2);
      tri(low[j],low[i],[x,y,z-h],color,2);
      tri(high[i],high[j],[x,y,z+h],color,2);
    }
  }
  function tree(x,y,height,detailed=true) {
    const r=height*.29;
    block(x-.105,y-.105,ground,.21,.21,height*.76,0x62584c);
    const color=foliage[Math.floor(random()*foliage.length)];
    tuft(x,y,ground+.71*height,r,r*1.12,color);
    if(detailed)for(let k=0;k<6;k++){
      const a=k*1.047;
      tuft(x+r*.68*Math.cos(a),y+r*.68*Math.sin(a),
        ground+height*(.55+random()*.23),r*.57,r*.73,color);
    }
    if(detailed)for(let k=0;k<18;k++){
      const a=k*2.4,t=2*random()-1,s=r*Math.sqrt(1-t*t)*1.02;
      tuft(x+s*Math.cos(a),y+s*Math.sin(a),ground+.685*height+t*r*1.03,
        r*.36,r*.47,random()>.4?color:foliage[Math.floor(random()*5)]);
    }
  }
  function street(){
    const asphalt=0x64686b,curb=0xbebdb5,paint=0xe6e5d9;
    paving(-340,-340,680,680,-.24,0x99a87c,3);
    paving(-118,-16,131.5,50,-.03,curb);
    paving(13.5,-16,47,127,-.06,0x91a46b,3);
    paving(9.7,-16,3.8,127,0,0xcac8c2);
    paving(15.7,-16,15,127,.01,asphalt,4);
    paving(22,-12,2.4,120,.05,curb);
    paving(22.14,-11.86,2.12,119.7,.06,0x8d9f63,3);
    for(const x of [15.52,30.7])paving(x,-16,.18,127,.07,curb);
    for(let y=-9;y<109;y+=6)for(const x of [18.8,27.5])paving(x,y,.115,2.75,.033,paint);
    paving(-93,111,135,8,.01,asphalt,4);
    paving(39,111,2,8,.025,curb);
    paving(-93,119,135,2,.02,curb);
    paving(5,34,4,77,.02,curb);
    paving(-210,-30,428,14,.01,asphalt,4);
    paving(-210,-34,428,4,.02,curb);
    for(let x=-205;x<214;x+=6)if(x<12||x>31)
      for(const y of [-26.5,-23,-19.5])paving(x,y,3,.12,.045,paint);
    for(let k=0;k<14;k++){
      paving(16+k*1.05,-15.65,.53,2.95,.05,paint);
      paving(11.9,-29.85+k,3.2,.52,.05,paint);
    }
    movable=1;
    paving(opposite-4,-16,4,125,.025,curb);
    paving(opposite,-16,50,4.6,.03,curb);
    for(let y=-8;y<90;y+=8){
      tree(opposite-4.95,y,5.3+random()*2);
      for(let k=0;k<12;k++)tuft(opposite-5.25+random()*.43,y+k*.48,ground+.34,.46,.42,foliage[k%3]);
      paving(opposite-5.95,y+5.9,2,1.25,.04,0xcac8c2);
    }
    for(let x=opposite+3;x<opposite+49;x+=7)tree(x,-14.5,5.1+random());
    movable=0;
    for(let y=-8;y<105;y+=7.7) {
      tree(14.55,y,5.8+random()*2.2);
      if(y<55)tree(23.2,y+2,4.5+random()*1.7);
    }
    for(let y=-10;y<100;y+=23){
      block(31.3,y,ground,.12,.12,7,slate);
      block(29.9,y,ground+6.92,1.52,.12,.12,slate);
      block(29.4,y-.1,ground+6.86,.8,.32,.13,charcoal);
    }
    for(let x=-111;x<10;x+=7.8)tree(x,-14,5+random()*1.6);
    for(let x=-130;x<165;x+=6.8)tree(x,-32,6+random()*2,x>-20&&x<100);
    for(const x of [3,38,64,78,101]){
      const y=x===38?-18.7:-25.1;
      block(x,y,ground+.24,4.3,1.83,.77,slate);
      block(x+.84,y+.1,ground+1,2.56,1.63,.47,rim,1);
      block(x+1.15,y+.18,ground+1.46,1.86,1.47,.05,stone);
      for(const a of [.51,3.13])for(const b of [-.08,1.7])block(x+a,y+b,ground+.03,.59,.22,.52,rim);
    }
    for(let i=0;i<14;i++){
      const x=[17.3,20.3,26,29][i%4],y=i*6-10+random()*3;
      const color=[stone,slate,chalk,0x68595a,0x3c4654][i%5];
      block(x-.87,y,ground+.24,1.74,4.2,.74,color);
      block(x-.79,y+.78,ground+.98,1.58,2.56,.52,rim,1);
      block(x-.72,y+1.12,ground+1.49,1.44,1.86,.06,color);
      for(const a of [-.94,.76])for(const b of [.58,3.1])block(x+a,y+b,ground+.03,.18,.54,.51,rim);
    }
  }
  function surroundings() {
    // Internal garden, paths, terraces and hedges in the open side of the U.
    paving(-85.8,7.4,77.3,47,.01,0x9cae70,3);
    paving(-85.8,7.4,77.3,2.5,.04,0xc4c2b9);
    paving(-85.8,20.2,77.3,2.1,.04,0xc4c2b9);
    paving(-48,9.9,2,43,.05,0xc4c2b9);
    for(let i=0;i<10;i++){
      const x=-85+i*7.7;
      block(x,10.3,ground,.65,6,1.07,0x788c55,2);
      block(x,16.3,ground,6.6,.62,1.07,0x758952,2);
      tree(x+1.1,18.3,4+random()*2);
    }
    for(let i=0;i<34;i++)tree(-83+random()*68,24+random()*22,4+random()*7,false);
    // Simplified nearby blocks and more distant city skyline.
    function building(x,y,w,d,h) {
      block(x,y,ground-.3,w,d,h,stone);
      block(x+1.3,y+1.3,ground+h-.3,w-2.6,d-2.6,2.8,slate);
      block(x+1.1,y+1.1,ground+h+2.5,w-2.2,d-2.2,.25,roof);
      const fronts=[[frame(x,y,0,1),d],[frame(x,y+d),w],[frame(x+w,y,-1,0),w],[frame(x+w,y+d,0,-1),d]];
      for(const [f,len] of fronts)for(let k=1;k<h-2;k+=3)
        for(let i=.8;i<len-3;i+=4.5)f.face(i,.075,ground+k,2.72,1.89,slate,1);
    }
    building(-113,53,52,16,24);building(-54,63,18,44,21);
    building(-21,62,25,48,18);building(11,122,53,18,18);
    building(-133,-74,76,21,28);building(111,-10,17,64,18);
    for(let k=0;k<14;k++) {
      const x=-104+k%7*34+random()*8,y=-123+Math.floor(k/7)*49+random()*11;
      if(x>-50||y< -98)building(x,y,10+random()*10,11,5+Math.floor(random()*2)*3);
    }
    for(let i=0;i<220;i++){
      const a=i*2.4,r=160+random()*146;
      block(Math.cos(a)*r,Math.sin(a)*r,ground-.3,10+random()*12,15,8+random()*(Math.sin(a)<-.3?9:20),0xa7adb1);
      if(i<110)tree(-125+random()*235,-38-random()*17,5+random()*8,false);
    }
  }
  host();mona6();street();surroundings();
  return new Float32Array(vertices);
};
