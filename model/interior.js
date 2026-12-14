// All geometry passes use the editor's pose uniforms, including linked drawers
// and folding doors. Only opaque groups need to be submitted to depth passes.
function drawSolids(pg,full=false){
  INST.forEach((s,i)=>{
    if(s.hidden)return;
    const ob=OB[s.ob];
    setT(pg,s);
    for(const g of ob.groups)if(g.opaque){
      bindObj(pg,g,full);
      setPart(pg,ob,i,g.part);
      gl.drawArrays(gl.TRIANGLES,0,g.n);
    }
  });
}
function poseSignature(){
  return JSON.stringify(INST.map((s,i)=>s.hidden?null:
    [s.ob,s.x,s.y,s.z,s.rot,s.sx,s.sy,s.sz,...OB[s.ob].parts.map((_,g)=>partVal(i,g))]));
}
const isClearGLSL=`
  bool transparent(float id){
    int m=int(id+.5);
    return m==44||m==55||m==64||m==68;
  }`;
const packZGLSL=`vec2 packDepth(float z){
  float t=clamp(z,0.,1.)*255.;
  return vec2(floor(t)/255.,fract(t));
}`;
function createLighting(){
  const depth=prog(VS,`precision highp float;
    varying vec3 vN,vW;
    varying float vM;
    uniform vec3 uRight,uUp,uEye;
    uniform float uHideCeil,uCut;
    ${isClearGLSL}
    ${packZGLSL}
    void main(){
      int m=int(vM+.5);
      if(transparent(vM)||(uHideCeil>.5&&(m==2||m==56||m==57))||(uCut>0.&&vW.z>uCut))discard;
      vec3 n=normalize(vN);
      if(dot(n,uEye-vW)<0.)n=-n;
      gl_FragColor=vec4(packDepth(1./(gl_FragCoord.w*3200.)),.5+.5*vec2(dot(n,uRight),dot(n,uUp)));
    }`);
  const ambient=prog(`attribute vec2 aXY;
     void main(){gl_Position=vec4(aXY,0.,1.);}`,occlusionGLSL);
  // From below the floor, store the nearest solid above each point. Mips
  // integrate the footprint over larger areas for objects on legs.
  const floor=prog(PVS,`precision highp float;
    varying float vm,vz;
    ${isClearGLSL}
    void main(){
      if(vz<.08||int(vm+.5)==66||transparent(vm))discard;
      gl_FragColor=vec4(exp(-vz/vec3(7.,32.,95.)),1.);
    }`);
  const sunDepth=prog(PVS,`precision highp float;
    varying float vm;
    ${isClearGLSL}
    ${packZGLSL}
    void main(){
      if(transparent(vm))discard;
      gl_FragColor=vec4(packDepth(gl_FragCoord.z),0.,1.);
    }`);
  const screen=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,screen);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const fields=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,fields);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,surfaces());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const maxSize=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  function target(filter,withDepth=true){
    const tex=gl.createTexture(),fbo=gl.createFramebuffer(),rbo=withDepth&&gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    for(const a of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,filter);
    for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);
    let width,height,ok;
    function begin(w,h){
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      if(width!==w||height!==h){
        width=w;height=h;
        gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
        if(withDepth){
          gl.bindRenderbuffer(gl.RENDERBUFFER,rbo);
          gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rbo);
        }
        ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
      }
      gl.viewport(0,0,w,h);
      if(ok)gl.clear(gl.COLOR_BUFFER_BIT|(withDepth?gl.DEPTH_BUFFER_BIT:0));
      return ok;
    }
    return {begin,tex};
  }
  const viewZ=target(gl.NEAREST),contact=target(gl.NEAREST,false),underside=target(gl.LINEAR),mirror=target(gl.LINEAR);
  const bind=(unit,texture)=>{
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,texture);
  };
  let key,hasFloor=false;
  function fixtures(){
    const starts=new Float32Array(20*4),ends=new Float32Array(20*4);
    let i=0;
    for(const s of INST){
      const lamps=OB[s.ob].lights;
      if(s.hidden||!lamps)continue;
      const angle=s.rot*Math.PI/180,c=Math.cos(angle),sn=Math.sin(angle);
      const world=([x,y,z],w)=>[s.x+c*x*s.sx-sn*y*s.sy,s.y+sn*x*s.sx+c*y*s.sy,s.z+z*s.sz,w];
      for(const [a,b,radius,power] of lamps){
        if(i>=20)break;
        starts.set(world(a,radius),4*i);
        ends.set(world(b,power),4*i++);
      }
    }
    gl.useProgram(P.p);
    gl.uniform4fv(P.u.uStart,starts);
    gl.uniform4fv(P.u.uEnd,ends);
  }
  function prepare(){
    const poses=poseSignature();
    const cutHeight=mode==='orbit'?cut:0;
    gl.disable(gl.DITHER);
    if(key!==poses){
      key=poses;
      fixtures();
      gl.clearColor(0,0,0,1);
      const size=Math.min(maxSize,1024);
      hasFloor=underside.begin(size,size);
      if(hasFloor){
        gl.useProgram(floor.p);
        gl.uniformMatrix4fv(floor.u.uVP,false,[1/512,0,0,0,0,1/512,0,0,0,0,1/140,0,-.9375,-.703125,-.97,1]);
        drawSolids(floor);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        bind(4,underside.tex);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.activeTexture(gl.TEXTURE0);
      }
    }
    const ratio=Math.min(preview ? .62 : .85,Math.min(maxSize,1280)/Math.max(cv.width,cv.height,1));
    const w=Math.max(1,Math.round(cv.width*ratio)),h=Math.max(1,Math.round(cv.height*ratio));
    const inside=mode!=='view'||!outlook.orbit;
    gl.clearColor(1,1,1,1);
    let ao=inside&&viewZ.begin(w,h);
    if(ao){
      gl.useProgram(depth.p);
      gl.uniformMatrix4fv(depth.u.uVP,false,VP);
      gl.uniform3fv(depth.u.uRight,RGT);
      gl.uniform3fv(depth.u.uUp,UPV);
      gl.uniform3fv(depth.u.uEye,EYE);
      gl.uniform1f(depth.u.uHideCeil,mode==='orbit'?1:0);
      gl.uniform1f(depth.u.uCut,cutHeight);
      drawSolids(depth,true);
      ao=contact.begin(w,h);
    }
    if(ao){
      gl.useProgram(ambient.p);
      gl.disable(gl.DEPTH_TEST);
      bind(0,viewZ.tex);
      gl.uniform1i(ambient.u.uDepth,0);
      gl.uniform2f(ambient.u.uSize,w,h);
      const lens=Math.tan(viewFov()/2)*2;
      gl.uniform2f(ambient.u.uLens,lens*ASP,lens);
      for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);
      bindObj.pg=null;
      gl.bindBuffer(gl.ARRAY_BUFFER,screen);
      gl.enableVertexAttribArray(ambient.a.aXY);
      gl.vertexAttribPointer(ambient.a.aXY,2,gl.FLOAT,false,0,0);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.DEPTH_TEST);
    }
    gl.enable(gl.DITHER);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,cv.width,cv.height);
    // Prime the actual multisampled depth buffer with the same vertex shader.
    // This lets the GPU reject hidden walls and the street before shading.
    if(ao){
      gl.colorMask(false,false,false,false);
      gl.useProgram(depth.p);
      drawSolids(depth,true);
      gl.colorMask(true,true,true,true);
    }
    gl.useProgram(P.p);
    gl.uniform2f(P.u.uSize,cv.width,cv.height);
    gl.uniform2f(P.u.uAOSize,ao?w:0,h);
    gl.uniform1f(P.u.uFloorActive,hasFloor?1:0);
    gl.uniform1f(P.u.uPreview,preview?1:0);
    gl.uniform1f(P.u.uLamps,Number($('roomLights').value)/100);
    gl.uniform1i(P.u.uContact,3);
    gl.uniform1i(P.u.uFloor,4);
    gl.uniform1i(P.u.uFields,5);
    gl.uniform1i(P.u.uMirror,6);
    gl.uniform1f(P.u.uBounce,0);
    gl.uniform1f(P.u.uReflect,0);
    bind(3,ao?contact.tex:fields);
    bind(4,hasFloor?underside.tex:fields);
    bind(5,fields);bind(6,fields);
    gl.activeTexture(gl.TEXTURE0);
    return poses;
  }
  // One planar reflection at a time for the closest visible TV or mirror.
  // Reflect the whole view matrix so the screen UVs also work after rotation.
  function reflection(){
    if(mode==='orbit'||(mode==='view'&&outlook.orbit))return;
    let best=null,score=0;
    for(const s of INST){
      const o=OB[s.ob];
      if(s.hidden||!o.reflector)continue;
      const {y,side}=o.reflector,angle=s.rot*Math.PI/180;
      const a=-Math.sin(angle)*side,b=Math.cos(angle)*side;
      const p=[s.x+a*side*y*s.sy,s.y+b*side*y*s.sy,s.z+o.size[2]*s.sz*.5];
      const d=-a*p[0]-b*p[1],offset=a*EYE[0]+b*EYE[1]+d;
      if(offset<1)continue;
      const delta=V(p,EYE),distance=DOT(delta,FWD),r=.5*Math.hypot(o.size[0]*s.sx,o.size[2]*s.sz);
      const halfHeight=distance*Math.tan(viewFov()*.5);
      if(distance<0||Math.abs(DOT(delta,RGT))>halfHeight*ASP+r||Math.abs(DOT(delta,UPV))>halfHeight+r)continue;
      const weight=r/Math.hypot(...delta);
      if(weight>score){
        const x=o.size[0]*s.sx*.5,z=o.size[2]*s.sz*.5;
        const corners=[-x,x].flatMap(dx=>[-z,z].map(dz=>
          project([p[0]+b*dx,p[1]-a*dx,p[2]+dz])));
        best={a,b,d,offset,corners};score=weight;
      }
    }
    if(!best||score<.12)return;
    const {a,b,d,offset,corners}=best;
    const refl=[1-2*a*a,-2*a*b,0,0,-2*a*b,1-2*b*b,0,0,0,0,1,0,-2*a*d,-2*b*d,0,1];
    const scale=Math.min(preview ? .38 : .76,Math.min(maxSize,900)/Math.max(cv.width,cv.height,1));
    gl.clearColor(.79,.85,.91,1);
    // Keep unit zero intact while allocating the target on first use.
    gl.activeTexture(gl.TEXTURE6);
    const w=Math.max(1,Math.round(cv.width*scale)),h=Math.max(1,Math.round(cv.height*scale));
    const ok=mirror.begin(w,h);
    bind(6,fields);
    if(ok){
      if(corners.every(Boolean)){
        const xs=corners.map(p=>p[0]*w/cv.clientWidth),ys=corners.map(p=>h-p[1]*h/cv.clientHeight);
        const left=Math.floor(Math.min(...xs))-2,bottom=Math.floor(Math.min(...ys))-2;
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(left,bottom,Math.ceil(Math.max(...xs))-left+2,Math.ceil(Math.max(...ys))-bottom+2);
      }
      gl.uniform1f(P.u.uBounce,1);
      gl.uniform3f(P.u.uPlane,a,b,d);
      gl.uniformMatrix4fv(P.u.uVP,false,mul(VP,refl));
      gl.uniform3fv(P.u.uEye,[EYE[0]-2*a*offset,EYE[1]-2*b*offset,EYE[2]]);
      gl.uniform1f(P.u.uPass,0);
      gl.uniform1f(P.u.uSel,0);
      drawSolids(P,true);
      gl.disable(gl.SCISSOR_TEST);
      gl.uniform1f(P.u.uBounce,0);
      gl.uniform1f(P.u.uReflect,1);
      gl.uniformMatrix4fv(P.u.uVP,false,VP);
      gl.uniform3fv(P.u.uEye,EYE);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,cv.width,cv.height);
    if(ok)bind(6,mirror.tex);
    gl.activeTexture(gl.TEXTURE0);
  }
  return {prepare,reflection,sunDepth};
}
const lighting=createLighting();
