precision highp float;
uniform sampler2D uDepth;
uniform vec2 uSize,uLens;

float depthOf(vec2 rg){return dot(rg,vec2(3200.,3200./255.));}
void main(){
  vec2 uv=gl_FragCoord.xy/uSize;
  vec4 centre=texture2D(uDepth,uv);
  float z=depthOf(centre.rg);
  if(z>3199.){gl_FragColor=vec4(centre.rg,1.,1.);return;}
  vec2 normal=centre.ba*2.-1.;
  vec3 n=vec3(normal,sqrt(max(0.,1.-dot(normal,normal))));
  vec2 ray=(uv-.5)*uLens;
  // Interleave the sample sequence across pixels. Distances below are
  // physical centimetres, independent of the camera zoom and screen size.
  float start=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 dir=vec2(cos(start),sin(start));
  vec2 radius=min(vec2(.21),36./(uLens*z));
  float sum=0.;
  for(int i=0;i<24;i++){
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    float t=(float(i)+.7)/24.;
    vec2 delta=floor(dir*(radius*uSize*t*t+1.)+.5)/uSize;
    vec2 p=uv+delta;
    float other=depthOf(texture2D(uDepth,p).rg);
    vec3 d=vec3(delta*uLens*other+ray*(other-z),z-other);
    float len=length(d);
    float facing=max(0.,(dot(n,d)-.065)/(len+.01)-.055);
    if(max(abs(p.x-.5),abs(p.y-.5))<.5)sum+=facing*(1.-smoothstep(4.,48.,len));
  }
  gl_FragColor=vec4(centre.rg,exp(-4.3*sum/24.),1.);
}
