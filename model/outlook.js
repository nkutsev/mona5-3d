let renderExterior;
function viewFov() {
  if(mode==='view')return outlook.fov*Math.PI/180;
  return mode==='walk'?75*Math.PI/180:cam.fov;
}
const outlook=(()=>{
  // Fixed viewpoints are separate from the user's saved apartment orbit.
  const positions={
    loggia:[888,171,0,-.202,160,67],
    living:[790,535,-.10,-.112,160,65],
    bedroom:[763,191,.026,-.10,160,67],
    sofa:[674,650,-.445,-.097,116,66],
    salon:[543,415,.81,-.245,134,68],
    kitchen:[470,396,2.56,-.132,153,78],
    fridge:[334,394,2.84,-.077,137,87],
    bed:[782,285,-2.11,-.31,140,68],
    bath:[183,167,-1.37,-.23,148,74],
    desk:[536,173,1.178,-.125,132,68],
    hall:[288,225,2.761,-.08,141,69]
  };
  const presets=document.querySelectorAll('[data-place]');
  const pin=$('sitePin');
  const state={place:'loggia',orbit:null,minutes:660,distance:32,fov:57,sun:daylight(660)};
  // North-up SVG. The origin is the south end of D15's frontage (9.70, 0).
  const mapScale=1.29, originX=145, originY=118;
  $('mapBlocks').setAttribute('transform','rotate('+orientation.tilt+' '+originX+' '+originY+')');
  $('facadeHeading').textContent='Фасада '+orientation.facade+'° · ИЮИ';
  function controls() {
    state.minutes=Number($('viewTime').value);
    state.distance=Number($('viewDistance').value);
    state.sun=daylight(state.minutes);
    const clock=[Math.floor(state.minutes/60),state.minutes%60].map(n=>String(n).padStart(2,'0')).join(':');
    $('timeReadout').value=clock;
    $('viewTime').setAttribute('aria-valuetext',clock+' ч.');
    $('distanceReadout').value='≈ '+state.distance+' м';
    $('viewDistance').setAttribute('aria-valuetext',state.distance+' метра');
    const {azimuth,elevation,vector}=state.sun;
    $('sunReadout').textContent='Слънце '+Math.round(azimuth)+'° · височина '+Math.round(elevation)+'°';
    const offset=Math.round(azimuth-orientation.facade);
    $('sunRelation').textContent=vector[0]<=0?'Слънцето е зад фасадата':
      offset===0?'Слънцето е срещу фасадата':
      Math.abs(offset)+'° '+(offset<0?'вляво':'вдясно')+' от оста на фасадата';
    $('otherWing').setAttribute('transform','translate('+(originX+mapScale*state.distance)+' 0)');
    dirty=true;
  }
  function updatePlan(){
    if(state.place==='aerial'){
      const p=project([967,315,228]);
      pin.hidden=!p||p[0]<25||p[0]>cv.clientWidth-25||p[1]<40||p[1]>cv.clientHeight;
      if(!pin.hidden){
        pin.style.left=p[0]+'px';
        pin.style.top=p[1]+'px';
      }
    }
    const [east,north]=orientation.toMap(...(state.orbit?[0,3.5]:[(cam.ex-970)/100,cam.ey/100]));
    const x=originX+east*mapScale, y=originY-north*mapScale;
    const bearing=orientation.bearing(FWD[0],FWD[1]);
    $('viewHeading').textContent='Поглед '+(Math.round(bearing)%360)+'°';
    const angle=(90-bearing)*Math.PI/180;
    const half=Math.atan(Math.tan(viewFov()/2)*ASP);
    const points=[];
    for(let i=0;i<=24;i++){
      const a=angle-half+i*half/12;
      points.push([x+84*Math.cos(a),y-84*Math.sin(a)].join(' '));
    }
    $('cone').setAttribute('cx',x);
    $('cone').setAttribute('cy',y);
    $('viewCone').setAttribute('d',state.orbit?'':'M'+x+' '+y+' L'+points.join(' ')+'Z');
    $('viewPoint').setAttribute('cx',x);
    $('viewPoint').setAttribute('cy',y);
    $('sunMarker').setAttribute('transform','translate('+x+' '+y+') rotate('+(state.sun.azimuth-90)+')');
  }
  function choose(place){
    state.place=place;
    state.orbit=null;
    state.fov=57;
    if(place==='aerial') {
      const [sx,sy]=orientation.south;
      state.orbit={target:[400,2400,-520],distance:Math.max(17200,22200*cv.clientHeight/cv.clientWidth),yaw:Math.atan2(sy,sx),pitch:1.5};
    }else if(place==='facade'){
      state.orbit={target:[962,355,85],distance:2030,yaw:-.31,pitch:.16};
      state.fov=49;
    }else{
      const [ex,ey,wy,wp,ez,fov]=positions[place];
      Object.assign(cam,{ex,ey,ez,wy,wp});
      state.fov=fov;
    }
    $('eyeHeight').textContent=state.orbit?'':'· поглед от '+(cam.ez/100).toFixed(2).replace('.',',')+' м';
    $('fridgeView').hidden=place!=='kitchen'&&place!=='fridge';
    for(const button of presets)button.setAttribute('aria-pressed',String(button.dataset.place===place));
    select(-1);
    setMode('view');
    dirty=true;
  }
  function outsideCamera(){
    const {target,distance,yaw,pitch}=state.orbit;
    const cp=Math.cos(pitch);
    const d=[cp*Math.cos(yaw),cp*Math.sin(yaw),Math.sin(pitch)];
    return {eye:target.map((v,i)=>v+d[i]*distance),tgt:target};
  }
  function turn(dx,dy){
    const o=state.orbit;
    o.yaw-=dx*.006;
    o.pitch=Math.max(.045,Math.min(1.55,o.pitch+dy*.006));
  }
  function zoom(delta){
    const factor=Math.exp(delta*.00115),o=state.orbit;
    if(o&&state.place==='aerial')o.distance=Math.max(4900,Math.min(36000,o.distance*factor));
    else state.fov=Math.max(24,Math.min(88,state.fov*factor));
    dirty=true;
  }
  function sync(m) {
    drag=null;
    cv.classList.remove('drag','move');
    pin.hidden=true;
    $('outlook').hidden=m!=='view';
    $('mView').classList.toggle('on',m==='view');
    if(m==='view')$('help').textContent=state.place==='fridge'
      ?'Натисни върху отделение за отваряне или затваряне.'
      :'Влачи, за да се огледаш. Приближи с + или с колелцето.';
  }
  cv.addEventListener('lostpointercapture',()=>{
    if(mode==='view'){drag=null;cv.classList.remove('drag');}
  });
  $('viewTime').oninput=$('viewDistance').oninput=controls;
  $('roomLights').oninput=()=>{
    $('lightsReadout').value=$('roomLights').value+'%';
    dirty=true;
  };
  $('mView').onclick=()=>choose(state.place);
  for(const button of presets)button.onclick=()=>choose(button.dataset.place);
  $('restoreView').onclick=()=>{
    $('viewTime').value=660;
    $('viewDistance').value=32;
    $('roomLights').value=75;
    $('roomLights').oninput();
    controls();choose('loggia');
  };
  function openLink(){
    const place=location.hash.slice(1);
    if(place==='view')choose('loggia');
    else if(Object.hasOwn(positions,place))choose(place);
  }
  window.addEventListener('hashchange',openLink);
  controls();
  return Object.assign(state,{sync,turn,zoom,choose,updatePlan,outsideCamera,openLink});
})();
