'use strict';
const orientation=require('./orientation.cjs')();

// NOAA fractional-year approximation for 20 June (day 171), Sofia, EEST.
module.exports = function daylight(minutes) {
  const rad=Math.PI/180, lat=42.65*rad, lon=23.30;
  const g=2*Math.PI/365*(170+(minutes/60-12)/24);
  const c=Math.cos, s=Math.sin;
  const eot=229.18*(.000075+.001868*c(g)-.032077*s(g)-.014615*c(2*g)-.040849*s(2*g));
  const decl=.006918-.399912*c(g)+.070257*s(g)-.006758*c(2*g)
    +.000907*s(2*g)-.002697*c(3*g)+.00148*s(3*g);
  const hour=(minutes+eot+4*lon-180-720)*rad/4;
  const east=-c(decl)*s(hour), north=c(lat)*s(decl)-s(lat)*c(decl)*c(hour);
  const up=s(lat)*s(decl)+c(lat)*c(decl)*c(hour);
  const azimuth=(Math.atan2(east,north)/rad+360)%360;
  // Direction FROM the scene TO the sun. Both the sky and the depth pass
  // use this same vector. Light rays travel in the opposite direction.
  const [x,y]=orientation.toPlan(east,north);
  return {azimuth,elevation:Math.asin(up)/rad,vector:[x,y,up]};
};
