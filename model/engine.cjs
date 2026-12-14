'use strict';
const fs = require('node:fs');
const path = require('node:path');

module.exports = function adaptEngine(source) {
  function swap(before,after) {
    if(!source.includes(before))throw new Error('Unexpected editor revision: '+before.slice(0,90));
    source=source.replace(before,()=>after);
  }
  source=source.replaceAll('apt103a_editor_v1','mona_d15_layout_v1');
  source=source.replaceAll('Apartment_103A_changes.json','MONA_D15_changes.json');
  swap("apartment:'103A'","apartment:'Д15 · МОНА 5'");
  swap("fixed:o.name==='structure'", "fold:o.fold, walkLeaf:o.walkLeaf, initialOpen:o.initialOpen, fixed:o.name==='structure'||!!o.isFixed");
  swap("hidden:!!(ob.variant&&!ob.variant.default),label:ob.name","hidden:!!(ob.variant&&!ob.variant.default),po:ob.initialOpen?Object.fromEntries(ob.parts.map((_,n)=>[n,1])):{},label:ob.name");
  swap("open:false})","open:!!x.open,po:x.po&&typeof x.po==='object'?x.po:{}})");
  // Keep the placement, copies and main door state of renamed units.
  swap("const byName={};OB.forEach",`for(const o of D.objects)if(o.previousName){
    for(const x of s.inst)if(x?.name===o.previousName){
      x.name=o.name;
      if(x.label===o.previousName)x.label=o.name;
    }
  }
  const byName={};OB.forEach`);
  swap("out.sort((a,b)=>a.ob-b.ob||(a.label>b.label?1:-1));INST=out", "const originals=OB.map((o,j)=>out.find(s=>s.ob===j&&s.label===o.name)||baseState(o,j));INST=originals.concat(out.filter(s=>s.label!==OB[s.ob].name))");
  swap("function save(){try","function save(){syncFoldControl();try");
  // Earlier kitchen drafts allowed the dining set to be hidden or moved. Reset
  // only those six original pieces once, then preserve subsequent user edits.
  swap("// structure walls (2D segments)",`try {
  const key='mona_d15_dining_between_peninsula_v1';
  if(localStorage.getItem(key)!=='1') {
    const dining=new Set(['Трапезна маса за четирима','Трапезен стол 1',
      'Трапезен стол 2','Трапезен стол 3','Трапезен стол 4',
      'Купа на трапезната маса']);
    for(const s of INST) {
      const ob=OB[s.ob];
      if(dining.has(ob.name)&&s.label===ob.name)
        Object.assign(s,baseState(ob,s.ob),{hidden:false,po:{},open:false});
    }
    save();
    localStorage.setItem(key,'1');
  }
} catch(e) {}
// structure walls (2D segments)`);
  swap("if(g>=0){const p0=ob.parts[g];",`if(g>=0 && ob.fold){
    const pose=panelPose(ob,ob.parts[g].foldIndex,partVal(i,0));
    gl.uniform3fv(pg.u.uPv,pose.pivot);gl.uniform3f(pg.u.uAx,0,0,1);
    gl.uniform1f(pg.u.uAn,pose.angle);gl.uniform3fv(pg.u.uSl,pose.shift);return;
  }
  if(g>=0){const p0=ob.parts[g];`);
  swap("function togglePart(i,g){const s=INST[i]", "function togglePart(i,g){if(OB[INST[i].ob].fold){toggleDivider();return}pushUndo();const s=INST[i]");
  swap("if(p.type==='hinge'){const a=p.angle*Math.PI/180*e,k=p.axis",`if(ob.fold){
    const pose=panelPose(ob,p.foldIndex,partVal(i,0)),c=Math.cos(pose.angle),sn=Math.sin(pose.angle);
    const x=v[0]-(!isN?pose.pivot[0]:0),y=v[1]-(!isN?pose.pivot[1]:0);
    v=[c*x-sn*y+(isN?0:pose.pivot[0]+pose.shift[0]),sn*x+c*y+(isN?0:pose.pivot[1]+pose.shift[1]),v[2]];
  }else if(p.type==='hinge'){const a=p.angle*Math.PI/180*e,k=p.axis`);
  swap("setAllParts(sel,!anyOpen);fillProps()", "pushUndo();setAllParts(sel,!anyOpen);fillProps()");
  swap("const any=INST.some(s=>s.po&&Object.values(s.po).some(v=>v));INST.forEach((s,i)=>{if(OB[s.ob].parts.length)setAllParts(i,!any)})",
    "const cabinets=INST.map((s,i)=>({s,i,o:OB[s.ob]})).filter(({s,o})=>!s.hidden&&!o.fixed&&!o.walkLeaf&&o.parts.length);const any=cabinets.some(({s})=>s.po&&Object.values(s.po).some(Boolean));pushUndo();cabinets.forEach(({i})=>setAllParts(i,!any))");
  swap("ob.fixed?1:(G.part+1)/255","ob.fixed&&!ob.parts.length?1:(G.part+1)/255");
  swap("select(drag.hit);","select(mode==='view'||(drag.hit>=0&&OB[INST[drag.hit].ob].fixed)?-1:drag.hit);");
  swap("$('mCut').style.display=m==='orbit'?'':'none';","");
  swap("$('mCut').onclick=()=>{cut=cut?0:120;$('mCut').classList.toggle('on',!!cut);dirty=true};","");
  swap("placeWalker();setMode('walk')","cam.ez=160;if(mode!=='view'||outlook.orbit||!walkable(cam.ex,cam.ey,usedWalls()))startWalk();setMode('walk')");
  swap("cam.ex+=Math.cos(cam.wy)*k;cam.ey+=Math.sin(cam.wy)*k","walkBy(Math.cos(cam.wy)*k,Math.sin(cam.wy)*k)");
  swap("const sp=170*dt;cam.ex+=(Math.cos(cam.wy)*f+Math.sin(cam.wy)*s)*sp;cam.ey+=(Math.sin(cam.wy)*f-Math.cos(cam.wy)*s)*sp;dirty=true", "const sp=170*dt/Math.hypot(f,s);walkBy((Math.cos(cam.wy)*f+Math.sin(cam.wy)*s)*sp,(Math.sin(cam.wy)*f-Math.cos(cam.wy)*s)*sp)");
  swap("keys[e.key.toLowerCase()]=1;", "if(!e.ctrlKey&&!e.metaKey&&!e.altKey)keys[movementKey(e)]=1;");
  swap("keys[e.key.toLowerCase()]=0","keys[movementKey(e)]=0");
  swap("  if(mode==='walk'){let f=0,s=0;".trimStart(),"if(mode==='orbit')panFromKeyboard(dt);\n if(mode==='walk'){let f=0,s=0;");
  swap("const segs=WALLSEG.slice();","const segs=usedWalls();const wallCount=segs.length;");
  swap("si<WALLSEG.length","si<wallCount");
  swap("let L=0;for(const [p,q] of WALLSEG)", "let L=0;for(const [p,q] of usedWalls())");
  swap("const WALLSEG=[];(()=>{", "const WALLSEG=D.walkWalls||[];(()=>{if(WALLSEG.length)return;");
  swap("X:[-50,900],Y:[-50,1300],Z:[0,260]","X:[-50,1020],Y:[-50,780],Z:[0,D.H]");
  swap("const same=i<OB.length&&","const same=i<OB.length&&JSON.stringify(s.po||{})===JSON.stringify(b.po||{})&&!!s.open===!!b.open&&");
  swap("removed:s.hidden,added_copy:i>=OB.length","removed:s.hidden,added_copy:i>=OB.length,open_parts:ob.parts.map((p,g)=>s.po?.[g]?g:null).filter(g=>g!==null)");
  swap("if(ob.fixed)return;const b=baseState(ob,s.ob)","if(ob.fixed&&!ob.parts.length)return;const b=baseState(ob,s.ob)");
  const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
  const sunShader=read('sunlight.glsl');
  const fsSource=read('interior.glsl').replace('precision highp float;','precision highp float;\n'+sunShader);
  const oldFS=source.slice(source.indexOf('const FS='),source.indexOf('const PVS='));
  swap(oldFS,'const FS='+JSON.stringify(fsSource)+';\n');
  swap("uHideCeil>.5&&m==2","uHideCeil>.5&&(m==2||m==56||m==57)");
  swap("attribute float aPar;", "attribute vec3 aBase;varying vec3 vBase,vAxis,vT;");
  swap("attribute vec3 aO;","");
  swap("varying float vPar;","");
  swap("org=new Float32Array(nT*9),","");
  swap(",pr=new Float32Array(nT*3)","");
  swap("const A=o.anchor,r0=o.rot0*Math.PI/180,c0=Math.cos(r0),s0=Math.sin(r0);","const A=o.anchor;");
  swap("org[b+k*3]=A[0]+c0*x-s0*y;org[b+k*3+1]=A[1]+s0*x+c0*y;org[b+k*3+2]=A[2]+z;","");
  swap("pr[t*3+k]=o.par[t]","");
  swap("vW=w;vO=aO;vN=normalize(n);vM=aM;vPar=aPar;",`vBase=aBase;vAxis=aN;
 vec3 t=abs(aN.z)>.707||abs(aN.y)>=abs(aN.x)?vec3(1.,0.,0.):vec3(0.,1.,0.);
 t=rod(rod(t,uAx,uAn),uAx2,uAn2)*uS;
 vT=normalize(vec3(c*t.x-s*t.y,s*t.x+c*t.y,t.z));
 vW=w;vO=aP;vN=normalize(n);vM=aM;`);
  swap("const OB=D.objects.map",require('./normals.cjs').toString()+"\nconst OB=D.objects.map");
  swap(" const mk=a=>",` if(i>0)soften(o,pos,nor);
 const base=new Float32Array(nT*9);
 for(let j=0;j<nT*3;j++)base.set(COL[mt[j]],j*3);
 const mk=a=>`);
  swap("groups.push({part:g,n:tris.length*3,b:{aP:mk(sub(pos,9)),aO:mk(sub(org,9)),aN:mk(sub(nor,9)),aM:mk(sub(mt,3)),aPar:mk(sub(pr,3))}})",
    "const opaque=tris.some(t=>![44,55,64,68].includes(o.mat[t])),clear=tris.some(t=>[44,55,64,68].includes(o.mat[t]));groups.push({part:g,opaque,clear,n:tris.length*3,b:{aP:mk(sub(pos,9)),aBase:mk(sub(base,9)),aN:mk(sub(nor,9)),aM:mk(sub(mt,3))}})");
  swap("return{name:o.name,room:o.room,anchor:A","return{reflector:o.reflector,lights:o.lights,name:o.name,room:o.room,anchor:A");
  swap("const colArr=new Float32Array(48*3);COL.forEach((c,i)=>colArr.set(c,i*3));","");
  swap("gl.uniform3fv(P.u.uCol,colArr);","");
  swap("const P=prog(VS,FS),PK=prog(PVS,PFS),PL=prog(LVS,LFS);",`const P=prog(VS,FS),PK=prog(PVS,PFS),PL=prog(LVS,LFS);
const tileTextures=D.tileSources.map((uri,index)=>{
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array(index?[168,126,92]:[217,204,180]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const img=new Image();img.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);dirty=true};img.src=uri;return tex;
});`);
  swap("gl.useProgram(P.p);gl.uniformMatrix4fv",`gl.useProgram(P.p);
  tileTextures.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});
  gl.uniform1i(P.u.uCream,0);gl.uniform1i(P.u.uWalnut,1);gl.activeTexture(gl.TEXTURE0);
  gl.uniformMatrix4fv`);
  swap("function eyeDir(){if(mode==='orbit')", "function eyeDir(){if(mode==='view'&&outlook.orbit)return outlook.outsideCamera();if(mode==='orbit')");
  source=source.replaceAll("mode==='walk'?75*Math.PI/180:cam.fov","viewFov()");
  swap("mode==='walk'?8:Math.max(10,cam.dist*0.04),mode==='walk'?4000:8000",
    "mode==='orbit'?Math.max(10,cam.dist*0.04):mode==='view'&&outlook.orbit?35:6,mode==='orbit'?8000:55000");
  swap("gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);",`gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const poses=lighting.prepare();
 if(mode!=='orbit'){
   if(!renderExterior)renderExterior=createExterior();
   renderExterior(poses);
   if(mode==='view')outlook.updatePlan();
 }else{
   gl.uniform3fv(P.u.uSun,outlook.sun.vector);
   gl.uniform1f(P.u.uTexel,0);
 }`);
  swap("gl.uniform1f(P.u.uH,D.H);","gl.uniform1f(P.u.uOutside,mode==='view'?2:mode==='walk'?1:0);lighting.reflection();gl.depthFunc(gl.LEQUAL);");
  swap("gl.disable(gl.BLEND);gl.depthMask(true);","gl.disable(gl.BLEND);gl.depthMask(true);gl.depthFunc(gl.LESS);");
  swap("ob.groups.forEach(G=>{bindObj(P,G,true);","ob.groups.forEach(G=>{if(pass?!G.clear:!G.opaque)return;bindObj(P,G,true);");
  swap("function draw(){const dpr=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,H=cv.clientHeight;",
    `let preview=false;
function draw(){const W=cv.clientWidth,H=cv.clientHeight;
 const dpr=Math.min(devicePixelRatio||1,preview ? .70 : 2,(preview?960:2400)/Math.max(1,W,H));`);
  swap("if(stepAnim(dt))dirty=true;if(dirty){dirty=false;draw()}",
    `const animating=stepAnim(dt);
 const moving=!!(animating||drag?.moved||(mode!=='view'&&(keys.w||keys.a||keys.s||keys.d||keys.arrowup||keys.arrowdown||keys.arrowleft||keys.arrowright)));
 if(animating||moving!==preview)dirty=true;
 preview=moving;
 if(dirty){dirty=false;draw()}`);
  swap("showIds?labelItems()", "showIds&&mode!=='view'?labelItems()");
  swap("to move it';dirty=true}", "to move it';outlook.sync(m);dirty=true}");
  swap("const hit=pick(px,py);","const hit=mode==='view'&&outlook.place!=='fridge'?-1:pick(px,py);");
  swap("else if(mode==='orbit'){if(drag.btn","else if(mode==='view'&&outlook.orbit)outlook.turn(dx,dy);\n else if(mode==='orbit'){if(drag.btn");
  swap("e.preventDefault();if(mode==='orbit'){cam.dist","e.preventDefault();if(mode==='view')return outlook.zoom(e.deltaY);if(mode==='orbit'){cam.dist");
  const navigation=['const orientation=('+require('./orientation.cjs').toString()+')();',
    require('./site.cjs').toString(),require('./daylight.cjs').toString(),
    'const sunlightGLSL='+JSON.stringify(sunShader)+';',require('./surfaces.cjs').toString(),
    'const occlusionGLSL='+JSON.stringify(read('occlusion.glsl'))+';',read('interior.js'),
    read('exterior.js'),read('outlook.js'),read('navigation.js')].join('\n');
  swap("setMode('orbit');buildVariants();",navigation+"\nsetMode('orbit');buildVariants();outlook.openLink();");
  return source;
};
