'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const daylight=require('../model/daylight.cjs');
const makeSite=require('../model/site.cjs');
const orientation=require('../model/orientation.cjs')();

test('A107 north and the north-up satellite map agree at the D15 wing',()=>{
  const [nx,ny]=orientation.toPlan(0,1);
  assert.ok(Math.abs(nx/ny+55/84)<.02);
  assert.ok(Math.abs(orientation.bearing(nx,ny))<.001);
  assert.equal(orientation.bearing(...orientation.south),180);
  const [east,north]=orientation.toMap(1,0);
  assert.ok(east>0 && north<0 && east>Math.abs(north));
  // On the supplied map the right edge runs up and right by roughly
  // 39 pixels east and 62 north. Its outward normal points down and right.
  const normalBearing=90+Math.atan2(39,62)*180/Math.PI;
  assert.ok(Math.abs(orientation.bearing(1,0)-normalBearing)<2);
  assert.equal(orientation.bearing(1,0),orientation.facade);
});

test('20 June, 11:00 EEST, sun high and left of the loggia normal',()=>{
  const {azimuth,elevation,vector:[x,y,z]}=daylight(660);
  assert.ok(Math.abs(azimuth-110)<1);
  assert.ok(Math.abs(elevation-54)<1);
  assert.ok(x>0 && y>0 && z>0);
  assert.ok(Math.abs(Math.atan2(y,x)*180/Math.PI-13)<1);
  assert.ok(daylight(17*60).vector[0]<0);
});

test('sun vectors stay normalized over the whole slider range',()=>{
  for(let minutes=360;minutes<=1260;minutes+=10){
    const {vector,azimuth,elevation}=daylight(minutes);
    assert.ok(Math.abs(Math.hypot(...vector)-1)<1e-8);
    assert.ok(Math.abs(orientation.bearing(vector[0],vector[1])-azimuth)<1e-8);
    assert.ok(azimuth>=0 && azimuth<360);
    assert.ok(elevation>0 && elevation<71);
  }
});

test('sun crosses the facade axis before noon and moves behind it in the afternoon',()=>{
  const [x,y,z]=daylight(660).vector;
  // Ground shadow of a 1 m vertical at 11:00 points west-northwest.
  const [east,north]=orientation.toMap(-x/z,-y/z);
  assert.ok(east<-.65 && north>.20);
  assert.ok(daylight(8*60).vector[1]>0);
  assert.ok(daylight(12*60).vector[1]<0);
  assert.ok(daylight(14*60).vector[0]>0);
  assert.ok(daylight(14*60+30).vector[0]<0);
  for(let m=15*60;m<=21*60;m+=10)assert.ok(daylight(m).vector[0]<0);
});

test('site is a valid triangle buffer and the opposite frontage shifts as a unit',()=>{
  const vertices=makeSite();
  assert.ok(vertices.length>0 && vertices.length%33===0 && vertices.every(Number.isFinite));
  let facade=Infinity,anchor=false;
  for(let i=0;i<vertices.length;i+=33){
    const [x,y,z,nx,ny,nz,,,,kind,movable]=vertices.subarray(i,i+11);
    assert.ok(Math.abs(Math.hypot(nx,ny,nz)-1)<1e-5);
    assert.ok(movable===0||movable===1);
    assert.ok(vertices[i+21]===movable && vertices[i+32]===movable);
    if(movable && kind===0 && nx<-.99 && y>=-1150 && y<4000 && z>=-910)
      facade=Math.min(facade,x);
    if(!movable && x===970 && z>260 && y===740)anchor=true;
    if(!movable && z>0 && z<260 && y>0 && y<360)
      assert.ok(x<0 || x>950,'site must not occupy the loggia or apartment');
  }
  assert.ok(anchor);
  // Balcony slabs project about 90 cm beyond the 32 m nominal facade line.
  assert.ok(facade>=4070 && facade<=4090);
});
