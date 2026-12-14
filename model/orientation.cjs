'use strict';

// North in A107 points up and left (about 55 units left per 84 up).
// On the north-up site map the long side on Васил Стефанов runs down
// to the right. D15's outward normal (+X) is parallel to that street.
module.exports = function siteOrientation() {
  const rad=Math.PI/180, tilt=33;
  const c=Math.cos(tilt*rad),s=Math.sin(tilt*rad);
  const toPlan=(east,north)=>[c*east-s*north,s*east+c*north];
  const toMap=(x,y)=>[c*x+s*y,-s*x+c*y];
  function bearing(x,y) {
    const [east,north]=toMap(x,y);
    return (Math.atan2(east,north)/rad+360)%360;
  }
  return {tilt,facade:90+tilt,toPlan,toMap,bearing, south:toPlan(0,-1)};
};
