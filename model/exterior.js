// This pass is separate from INST so the neighbourhood never participates in
// selection, cabinet animations, collision detection or saved apartment data.
function createExterior() {
  const sky=prog(`
    attribute vec2 aXY;
    varying vec2 vXY;
    void main(){vXY=aXY;gl_Position=vec4(aXY,0.,1.);}
  `,`
    precision highp float;
    varying vec2 vXY;
    uniform vec3 uForward,uRight,uUp,uSun;
    uniform vec2 uSouth;
    float hash(vec2 p){return fract(sin(dot(mod(p,671.),vec2(54.7,103.3)))*14542.31);}
    float noise(vec2 p){
      vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),t.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+1.),t.x),t.y);
    }
    void main(){
      vec3 ray=normalize(uForward+vXY.x*uRight+vXY.y*uUp);
      float sun=max(0.,dot(ray,uSun)),alt=max(.0,ray.z);
      float day=smoothstep(.0,.32,uSun.z);
      vec3 horizon=mix(vec3(.96,.75,.58),vec3(.895,.93,.966),day);
      vec3 blue=mix(vec3(.36,.5,.69),vec3(.25,.55,.88),day);
      vec3 color=mix(horizon,blue,pow(alt,.58));
      vec2 cloud=ray.xy/max(.06,ray.z)*vec2(1.6,3.8);
      float streak=noise(cloud)*.58+noise(cloud*2.7)*.29+noise(cloud*6.)*.13;
      color=mix(color,vec3(1.,.98,.96),smoothstep(.59,.87,streak)*.52*smoothstep(.03,.24,alt));
      color+=vec3(.99,.88,.69)*(.21*pow(sun,12.)+.29*pow(sun,195.)+.8*smoothstep(.99995,.99999,sun));
      // Soft southern ridge for orientation only. This is not a terrain survey.
      float angle=atan(ray.y,ray.x);
      float south=max(0.,dot(ray.xy,uSouth));
      float peak=.028+.122*pow(south,9.);
      float ridge=peak+.009*sin(angle*14.)+.005*sin(angle*31.)+.003*sin(angle*69.);
      vec3 haze=mix(vec3(.55,.62,.68),horizon,.32);
      color=mix(haze,color,smoothstep(ridge-.002,ridge+.001,ray.z));
      if(ray.z<ridge*.71+.008*sin(angle*20.))color=haze-vec3(.08,.069,.056);
      gl_FragColor=vec4(color,1.);
    }
  `);
  const vs=`
    attribute vec3 aP,aN,aC;
    attribute vec2 aInfo;
    uniform mat4 uVP;
    uniform float uShift;
    varying vec3 vWorld,vNormal,vColor;
    varying float vKind;
    void main() {
      vWorld=aP+vec3(uShift*aInfo.y,0.,0.);
      gl_Position=uVP*vec4(vWorld,1.);
      vNormal=aN;vColor=aC;vKind=aInfo.x;
    }`;
  const site=prog(vs,`
    precision highp float;
    varying vec3 vWorld,vNormal,vColor;
    varying float vKind;
    uniform vec3 uEye;
    ${sunlightGLSL}
    float grain(vec2 pos){
      vec3 p=fract(vec3(pos.xyx)*.1031);
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    void main(){
      vec3 n=normalize(vNormal),v=normalize(uEye-vWorld);
      vec3 c=vColor;
      float dist=length(uEye-vWorld)*.01;
      float day=smoothstep(.0,.30,uSun.z);
      float diffuse=sunlight(vWorld,n);
      vec3 ambient=mix(vec3(.38,.425,.515),vec3(.79,.811,.835),day);
      ambient*=.84+.16*n.z;
      vec3 illumination=ambient+sunColor()*diffuse*.61;
      float textureNoise=grain(floor((vWorld.xy+vWorld.z)*.245))-.5;
      int kind=int(vKind+.5);
      if(kind==1){
        float reflection=smoothstep(-.23,.29,reflect(-v,n).z);
        vec3 tint=mix(vec3(.23,.275,.29),vec3(.68,.77,.84),reflection);
        c=mix(c*illumination,tint*(.65+.35*day),.28);
      }else{
        if(kind==2){
          illumination=mix(illumination,ambient+.16*day,.22);
          c*=.98+textureNoise*.22;
        }else if(kind==3||kind==4)c*=1.+textureNoise*(kind==3?.105:.065);
        else if(kind==5){
          float row=floor(vWorld.z/8.);
          vec2 uv=fract(vec2((vWorld.x+vWorld.y)/24.+row*.5,vWorld.z/8.));
          c*=.93+textureNoise*.054+.07*step(.06,min(uv.x,uv.y));
        }else if(kind==6){
          vec2 p=fract(vWorld.xy/80.);
          c*=.94+.06*step(.024,min(p.x,p.y))+.035*textureNoise;
        }else c*=1.+textureNoise*.025;
        c*=illumination;
      }
      float aerial=smoothstep(1000.,6000.,uEye.z);
      float fog=1.-exp(-mix(.0031,.00072,aerial)*max(0.,dist-15.));
      vec3 haze=mix(vec3(.69,.61,.58),vec3(.815,.879,.94),day);
      gl_FragColor=vec4(mix(c,haze,fog),1.);
    }`);
  // WebGL 1 compatible depth packing, no extensions required.
  const depth=prog(vs,`precision highp float;
    void main(){
      float z=gl_FragCoord.z*255.;
      gl_FragColor=vec4(floor(z)/255.,fract(z),0.,1.);
    }`);
  function upload(data) {
    const vbo=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return vbo;
  }
  const screen=upload(new Float32Array([-1,-1,3,-1,-1,3]));
  const geometry=makeSite(),count=geometry.length/11;
  // Include walls, floor, ceiling, window frames and the loggia in the shadow
  // pass only. The existing editor draws them with their original materials.
  const shell=D.objects.find(o=>o.name==='structure'),solid=[];
  shell.mat.forEach((m,i)=>{
    if(m!==MATS.glass)solid.push(...shell.pos.slice(i*9,i*9+9));
  });
  const scene=upload(geometry),structure=upload(new Float32Array(solid));
  // The wide street map samples every 6 cm, wider than a window mullion.
  // A second, tightly framed pass resolves the openings in D15 while still
  // testing the distant buildings along exactly the same sun rays.
  function shadowTarget(resolution) {
    const size=Math.min(resolution,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
    const shadow=gl.createTexture(),fbo=gl.createFramebuffer(),zbuf=gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D,shadow);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST);
    for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER,zbuf);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,zbuf);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadow,0);
    const supported=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,null);
    return {size,shadow,fbo,supported};
  }
  const street=shadowTarget(2048),room=shadowTarget(2048);
  function use(pg,buffer) {
    for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);
    bindObj.pg=null;
    gl.useProgram(pg.p);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  }
  function attribute(loc,n,stride,offset) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,n,gl.FLOAT,false,stride,offset);
  }
  function drawBlocks(pg,matrix) {
    gl.uniformMatrix4fv(pg.u.uVP,false,matrix);
    gl.uniform1f(pg.u.uShift,(outlook.distance-32)*100);
    attribute(pg.a.aP,3,44,0);
    attribute(pg.a.aInfo,2,44,36);
    if(pg===site) {
      attribute(pg.a.aN,3,44,12);
      attribute(pg.a.aC,3,44,24);
    }
    gl.drawArrays(gl.TRIANGLES,0,count);
  }
  function updateShadow(target,sun,center,radius,poses='') {
    const key=outlook.minutes+'/'+outlook.distance+'/'+radius+poses;
    if(target.key===key)return;
    target.key=key;
    const size=target.size;
    const scale=[1/radius,0,0,0,0,1/radius,0,0,0,0,-1/16000,0,0,0,0,1];
    target.matrix=mul(scale,look(center,V(center,sun),[0,0,1]));
    target.pixelCm=2*radius/size;
    if(!target.supported)return;
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.fbo);
    gl.viewport(0,0,size,size);
    gl.clearColor(1,1,1,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DITHER);
    use(depth,scene);
    drawBlocks(depth,target.matrix);
    if(target===room){
      gl.useProgram(lighting.sunDepth.p);
      gl.uniformMatrix4fv(lighting.sunDepth.u.uVP,false,target.matrix);
      drawSolids(lighting.sunDepth);
    }else{
      gl.bindBuffer(gl.ARRAY_BUFFER,structure);
      gl.disableVertexAttribArray(depth.a.aInfo);
      gl.vertexAttrib2f(depth.a.aInfo,0,0);
      attribute(depth.a.aP,3,0,0);
      gl.drawArrays(gl.TRIANGLES,0,solid.length/3);
    }
    gl.enable(gl.DITHER);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,cv.width,cv.height);
  }
  function light(pg,sun,target) {
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D,target.shadow);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform3fv(pg.u.uSun,sun);
    gl.uniformMatrix4fv(pg.u.uLightVP,false,target.matrix);
    gl.uniform1f(pg.u.uTexel,target.supported?1/target.size:0);
    gl.uniform1f(pg.u.uPixelCm,target.pixelCm);
    gl.uniform1i(pg.u.uShadow,2);
  }
  return function renderExterior(poses){
    const sun=outlook.sun.vector;
    if(mode==='view'&&outlook.place==='aerial')updateShadow(street,sun,[0,4000,-400],14500);
    else updateShadow(street,sun,[1850,1200,-400],6500);
    updateShadow(room,sun,[470,360,127],690,poses);
    gl.disable(gl.DEPTH_TEST);
    use(sky,screen);
    const scale=Math.tan(viewFov()/2);
    gl.uniform3fv(sky.u.uForward,FWD);
    gl.uniform3fv(sky.u.uRight,RGT.map(k=>k*scale*ASP));
    gl.uniform3fv(sky.u.uUp,UPV.map(k=>k*scale));
    gl.uniform3fv(sky.u.uSun,sun);
    gl.uniform2fv(sky.u.uSouth,orientation.south);
    attribute(sky.a.aXY,2,0,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
    use(site,scene);
    light(site,sun,street);
    gl.uniform3fv(site.u.uEye,EYE);
    drawBlocks(site,VP);
    gl.useProgram(P.p);
    light(P,sun,room.supported?room:street);
  };
}
