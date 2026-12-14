uniform mat4 uLightVP;
uniform vec3 uSun;
uniform sampler2D uShadow;
uniform float uTexel;
uniform float uPixelCm;
float litTap(vec3 p,vec2 offset) {
  vec2 packedZ=texture2D(uShadow,p.xy+offset*uTexel).rg;
  return step(p.z,dot(packedZ,vec2(1.,1./255.)));
}
float filteredTap(vec3 p){
  vec2 a=fract(p.xy/uTexel-.5);
  p.xy-=a*uTexel;
  return mix(mix(litTap(p,vec2(0.,0.)),litTap(p,vec2(1.,0.)),a.x),
    mix(litTap(p,vec2(0.,1.)),litTap(p,vec2(1.,1.)),a.x),a.y);
}
float sunlight(vec3 world,vec3 n) {
  float cosine=dot(n,uSun);
  if(cosine<=0.)return 0.;
  vec3 p=(uLightVP*vec4(world,1.)).xyz*.5+.5;
  float light=cosine*smoothstep(-.02,.16,uSun.z);
  if(uTexel==0.||max(abs(p.x-.5),abs(p.y-.5))>.498)return light;
  p.z-=(.55+uPixelCm*(.7+1.25*(1.-cosine)))/32000.;
  if(uPixelCm>2.)return light*filteredTap(p);
  // A rotated kernel softens the sub-centimetre apartment map. Increase
  // the depth offset on oblique receivers to avoid self-shadow stripes.
  p.z-=uPixelCm*(1.-cosine)/32000.;
  vec3 d=vec3(.87,.41,0.)*uTexel,e=vec3(-d.y,d.x,0.);
  return light*.25*(filteredTap(p+d)+filteredTap(p-d)+filteredTap(p+e)+filteredTap(p-e));
}
vec3 sunColor() {
  return mix(vec3(1.,.61,.28),vec3(1.,.963,.851),smoothstep(.01,.53,uSun.z));
}
