precision highp float;
varying vec3 vW,vO,vN,vBase,vAxis,vT;
varying float vM;
uniform float uPass,uHideCeil,uCut,uSel,uOutside,uLamps;
uniform vec3 uEye;
uniform sampler2D uCream,uWalnut,uContact,uFloor,uFields,uMirror;
uniform vec2 uSize,uAOSize;
uniform float uFloorActive,uBounce,uReflect;
uniform float uPreview;
uniform vec3 uPlane;
uniform vec4 uStart[20],uEnd[20];

float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float sq(float x){return x*x;}
float edge(vec2 p,vec2 span){
  vec2 d=min(p,1.-p)*span;
  return min(d.x,d.y);
}
float ambientContact(vec2 uv,vec3 n,vec3 eye){
  if(uAOSize.x<.5||uBounce>.5)return 1.;
  float z=1./gl_FragCoord.w;
  float sigma=.4+z*.003/max(.14,abs(dot(n,eye)));
  vec2 cell=uv*uAOSize-.5;
  if(uPreview>.5)return texture2D(uContact,uv).b;
  float sum=.18,total=.18;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 k=vec2(float(i),float(j));
    vec3 tap=texture2D(uContact,(floor(cell+.5)+k+.5)/uAOSize).rgb;
    float dz=dot(tap.rg,vec2(3200.,3200./255.))-z;
    vec2 d=floor(cell+.5)+k-cell;
    float w=exp(-.65*dot(d,d)-abs(dz)/sigma);
    sum+=tap.b*w;total+=w;
  }
  return sum/total;
}
float floorContact(vec3 view){
  if(uFloorActive<.5)return 1.;
  vec2 uv=(vW.xy+vec2(32.,152.))/1024.;
  float bias=log2(clamp(uSize.y*max(.1,abs(view.z))*gl_FragCoord.w,.12,12.));
  float a=texture2D(uFloor,uv,bias+1.6).r;
  float b=texture2D(uFloor,uv,bias+3.45).g;
  float c=texture2D(uFloor,uv,bias+5.25).b;
  return 1.-.24*a-.36*b-.29*c;
}
// Reflected angular extent of the windows including their centre mullions.
float windowLight(vec3 r,float rough){
  bool lounge=vW.y>366.;
  float reach=((lounge?954.:815.)-vW.x)/max(.01,r.x);
  vec2 q=vW.yz+r.yz*reach;
  vec2 d=abs(q-(lounge?vec2(509.5,155.):vec2(216.,128.)));
  vec2 gap=(lounge?vec2(112.5,100.):vec2(90.,127.))-d;
  float blur=1.+rough*rough*max(10.,reach)*.76;
  float w=smoothstep(-blur,blur,min(gap.x,gap.y));
  float frame=smoothstep(-blur,blur,d.x-2.);
  return w*frame*smoothstep(0.,.16,r.x)*smoothstep(0.,20.,reach)*smoothstep(330.,605.,vW.x);
}
// A line emitter follows each fixture. Its closest point gives the direction
// of the wash. The radius is limited to the area served by that fixture.
float practicals(vec3 n,vec3 reflection,float gloss){
  float total=0.;
  for(int i=0;i<20;i++){
    vec4 a=uStart[i],b=uEnd[i];
    if(a.w<=0.)continue;
    // Do not spill shower, wardrobe or track light through a partition.
    if((a.y>366.)!=(vW.y>366.))continue;
    if(a.y<366.){
      if((a.x>344.)!=(vW.x>344.))continue;
      if(a.x<=344.&&((a.y<190.)!=(vW.y<190.)))continue;
      if(a.x>344.&&a.y<200.&&vW.y<200.&&((a.x<516.)!=(vW.x<516.)))continue;
    }
    vec3 axis=b.xyz-a.xyz;
    vec3 d=a.xyz-vW+axis*clamp(dot(vW-a.xyz,axis)/max(.01,dot(axis,axis)),0.,1.);
    float dist=length(d);
    if(dist<a.w){
      vec3 l=d/max(.01,dist);
      float falloff=sq(1.-dist/a.w);
      float factor=b.w<0.?smoothstep(-.05,.65,l.z):1.;
      float spec=pow(max(0.,dot(l,reflection)),mix(8.,95.,gloss));
      total+=abs(b.w)*falloff*factor*(.21+.79*max(0.,dot(n,l))+.42*spec*gloss);
    }
  }
  return total*uLamps;
}
vec3 displayColor(vec3 light){
  // Roll off sunlit whites above middle grey; keep shadow hues neutral.
  vec3 hi=max(light-.52,0.);
  return sqrt(clamp(min(light,vec3(.52))+.49*hi/(hi+.49),0.,1.));
}
void main(){
  int m=int(vM+.5);
  bool glass=m==44||m==55||m==64||m==68;
  if(glass!=(uPass>.5))discard;
  if(uHideCeil>.5&&(m==2||m==56||m==57))discard;
  if(uCut>0.&&vW.z>uCut&&m!=3&&m!=4&&m!=15&&m!=12)discard;
  float planeDistance=dot(uPlane,vec3(vW.xy,1.));
  if(uBounce>.5&&planeDistance<.16)discard;
  vec3 view=normalize(uEye-vW),N=normalize(vN);
  if(dot(N,view)<0.)N=-N;
  vec3 c=vBase;
  float day=uOutside>.5?smoothstep(0.,.35,uSun.z):1.;
  vec2 screen=gl_FragCoord.xy/uSize;
  float rim=pow(clamp(1.-dot(view,N),0.,1.),4.);
  vec3 refl=reflect(-view,N);
  if(glass){
    if(m==68){
      if(uOutside>1.5)discard;
      float fold=.5+.5*cos((vO.y+111.)*1.4511);
      float weave=texture2D(uFields,vO.yz/24.).b;
      gl_FragColor=vec4(vec3(.99,.97,.92)*(.73+.20*day+.064*fold),.28+.17*fold+.12*weave);
    }else{
      float w=windowLight(refl,.14);
      vec3 tint=m==44?vec3(.61,.74,.82):m==55?vec3(.29,.215,.17):vec3(.17,.18,.20);
    float opacity=m==44?.045:m==55?.31:.24;
      gl_FragColor=vec4(mix(tint,vec3(.92,.945,.96),.67*rim+.52*w),opacity+.38*rim+.13*w);
    }
    return;
  }
  if(m==30||m==57||m==73){
    gl_FragColor=vec4(mix(vec3(.61,.59,.56),m==73?vec3(1.,.99,.96):vec3(1.,.922,.752),smoothstep(0.,.35,uLamps)),1.);
    return;
  }
  vec3 axis=abs(vAxis);
  bool top=axis.z>.707;
  vec2 p=top?vO.xy:vec2(axis.x>axis.y?vO.y:vO.x,vO.z);
  bool timber=m==3||m==6||m==28||m==34||m==42||m==50||m==51||m==52||m==58||m==61||m==65||m==74;
  bool cloth=m==5||m==9||m==16||m==37||m==62||m==66||m==67;
  bool stone=m==39||m==46||m==47||m==54||m==59||m==60||m==71;
  bool metal=m==17||m==24||m==32||m==35||m==49||m==56;
  bool plaster=m==1||m==2||m==72;
  bool display=m==40||m==45;
  float rough=metal?.31:cloth?.92:stone?.37:timber?.48:plaster?.89:display?.13:.61;
  vec2 uv=p/43.;
  vec4 channel=vec4(0.,1.,0.,0.);
  float bump=plaster?.08:.034;
  if(timber){
    vec2 q=top&&m!=3?p.yx:p;
    float seed=0.;
    if(m==3){
      vec2 span=vec2(17.,162.);
      float lane=floor(q.x/span.x);
      q.y+=40.5*mod(lane,4.);
      vec2 tile=fract(q/span),id=floor(q/span);
      seed=hash(id);
      float e=edge(tile,span);
      float joint=mix(.72,1.,smoothstep(.012,.14,e));
      c=mix(vec3(.665,.504,.37),vec3(.838,.705,.541),seed)*joint;
      q=tile*span;
      vec2 knot=q-vec2(3.+11.*hash(id+2.),23.+119.*hash(id+7.));
      float dist=length(knot*vec2(1.,.48));
      float weight=step(.49,seed);
      q.x+=weight*sign(knot.x)*1.4*exp(-dist*.29)*smoothstep(.0,.8,abs(knot.x));
      c*=1.-weight*(.24*exp(-dist*dist*.7)+.043*cos(dist*7.)*exp(-dist*.5));
      rough=.43+.11*seed;
    }else if(m==42)c=vec3(.61,.416,.26);
    else if(m==61||m==74)seed=hash(vec2(floor((q.x+143.)/47.67),11.));
    uv=q/vec2(44.,174.)+vec2(seed*5.,seed*13.);
    float fibre=texture2D(uFields,uv).r;
    float fine=texture2D(uFields,uv*vec2(2.45,1.42)).r;
    c*=1.+(fibre-.5)*vec3(.48,.57,.65)+(fine-.5)*.24;
    rough+=.115*(.5-fibre);
    channel=vec4(1.,0.,0.,0.);bump=.14;
  }else if(cloth){
    uv=p/(m==66?55.:m==37?39.:25.);
    vec4 thread=texture2D(uFields,uv);
    float slub=texture2D(uFields,p/75.).g;
    c*=1.+(thread.b-.5)*.29+(slub-.5)*(m==66?.2:.105)+.08*(thread.a-.5);
    if(m==16){
      c*=.93+.065*sin(p.x*2.35+.32*sin(p.y*.35))+.038*cos(p.y*3.25);
    }
    if(m==66){
      float hem=min(139.-abs(vO.x),104.-abs(vO.y));
      c*=.98+.023*cos(p.y*3.1)+.02*sin(p.x*1.5+p.y*1.1);
      c*=mix(.78,1.,smoothstep(1.3,1.65,hem));
    }
    if(m==67)c*=.91+.11*thread.g;
    channel=vec4(0.,0.,1.,0.);bump=m==16?.51:.32;
  }else if(stone){
    float cloud=texture2D(uFields,p/124.).g;
    vec4 grit=texture2D(uFields,p/26.);
    c*=.99+(cloud-.5)*.136+(grit.g-.5)*.105+(grit.a-.5)*.045;
    bump=.17;
    if(m==46||m==47){
      vec2 span=m==46?vec2(120.,60.):vec2(100.,32.);
      vec2 t=fract(p/span);
      c*=m==46?texture2D(uCream,vec2(t.x,.254+t.y*.486)).rgb/.81:
                 texture2D(uWalnut,vec2(t.x,.415+t.y*.36)).rgb/.56;
      c*=mix(.77,1.,smoothstep(.04,.21,edge(t,span)));
    }else if(m==59||m==60){
      vec2 span=vec2(m==60?30.:60.);
      vec2 t=fract(p/span),q=t-.5;
      float grout=edge(t,span);
      if(m==60){
        float side=abs(q.x)>abs(q.y)?(q.x>0.?0.:2.):(q.y>0.?1.:3.);
        float rot=mod(side+floor(hash(floor(p/span))*4.),4.)*.785398;
        vec2 dir=vec2(cos(rot),sin(rot));
        float rib=sin(dot(p,dir)*8.)*(1.-smoothstep(75.,255.,length(uEye-vW)));
        c*=.90+.17*hash(floor(p/span)+side)+.078*rib;
        grout=min(grout,abs(abs(q.x)-abs(q.y))*30.);
        N=normalize(N+.125*rib*vT);
      }else c*=1.-.18*smoothstep(.86,1.,grit.a);
      c*=mix(.70,1.,smoothstep(.015,.22,grout));
      rough=.53;
    }else{
      float vein=abs(sin(p.x*.041+p.y*.021+cloud*2.35+.14*grit.g));
      c*=1.-.073*exp(-vein*17.);
      rough=.285+.11*grit.g;
    }
  }else{
    vec4 finish=texture2D(uFields,uv);
    c*=1.+(finish.g-.5)*(plaster?.06:.035);
    if(metal){uv=vec2(p.x/64.,p.y/7.);bump=.073;}
    if(m==18||m==19)c*=.96+.13*finish.g;
  }
  // Height gradients in each object's own tangent frame. The tangent rotates
  // with the hinges and the grain stays attached to the moving surface.
  vec2 h=vec2(1./512.,0.);
  vec2 slope=vec2(0.);
  if(uPreview<.5&&uBounce<.5){
    float centre=dot(texture2D(uFields,uv),channel);
    slope=vec2(dot(texture2D(uFields,uv+h.xy),channel),dot(texture2D(uFields,uv+h.yx),channel))-centre;
  }
  if(timber&&top&&m!=3)slope=slope.yx;
  vec3 n=normalize(N-bump*(slope.x*vT+slope.y*cross(N,vT)));
  vec3 r=reflect(-view,n);
  float nv=max(.001,dot(n,view));
  float contact=ambientContact(screen,N,view);
  if(vW.z<2.1&&N.z>.9)contact*=floorContact(view);
  bool orbit=uOutside<.5;
  float windowX=vW.y>366.?954.:815.;
  vec3 pane=vec3(windowX,vW.y>366.?509.5:216.,164.);
  vec3 ray=pane-vW;
  float nearWindow=1./(1.+dot(ray,ray)/62000.);
  vec3 wi=normalize(ray+vec3(1.,0.,0.));
  float facing=max(0.,dot(n,wi));
  float sky=day*(.16+.84*facing)*nearWindow;
  float sun=0.;
  if(!orbit&&uSun.x>0.&&uSun.z>0.&&uTexel>0.)
    sun=sunlight(vW,N)*smoothstep(0.,.04,uSun.x);
  float gloss=1.-rough;
  float lamps=practicals(n,r,gloss);
  vec3 warm=vec3(1.,.745,.485);
  vec3 indirect=mix(vec3(.091,.10,.123),vec3(.348,.352,.371),day);
  indirect*=.88+.20*n.z+.07*n.x;
  indirect+=vec3(.81,.914,1.)*sky*1.15;
  indirect+=vec3(1.,.795,.54)*(.042+.068*day)*(.95-n.z);
  if(orbit)indirect=vec3(.52+.20*n.z+.175*max(dot(n,normalize(vec3(-.6,.6,.7))),0.));
  if(m==67&&vW.x>930.)indirect+=day*vec3(.18,.16,.13)*abs(n.x);
  vec3 illumination=(indirect+warm*lamps)*contact+sunColor()*sun*2.05;
  float paneReflection=orbit?0.:day*windowLight(r,rough);
  vec3 env=vec3(.18,.196,.223)*(.42+.35*r.z+.45*day)+vec3(.95,.964,1.)*paneReflection*2.;
  float fresnel=.038+.962*pow(1.-nv,5.);
  float shine=fresnel*gloss*gloss;
  vec3 linear=c*c*illumination;
  if(metal){
    float band=pow(abs(sin(r.z*6.+r.y*2.)),7.);
    linear=c*c*(illumination*.46+env*.67+vec3(.16+.48*band)*contact)+env*(.018+shine*.34)*contact;
  }else if(cloth){
    linear+=c*illumination*(.019+.20*pow(1.-nv,3.));
  }else linear+=env*shine*contact;
  // Microfacet sun highlight with a GGX distribution and Schlick masking.
  if(sun>0.&&!cloth){
    float nl=max(.001,dot(n,uSun));
    vec3 halfVector=normalize(view+uSun);
    float a2=sq(rough*rough),k=sq(rough+1.)*.125;
    float dist=a2/(3.141593*sq(1.+(a2-1.)*sq(max(0.,dot(n,halfVector)))));
    float visibility=.25/(mix(nv,1.,k)*mix(nl,1.,k));
    vec3 f0=metal?c*c:vec3(.04);
    linear+=sunColor()*sun*dist*visibility*mix(f0,vec3(1.),pow(1.-max(0.,dot(view,halfVector)),5.));
  }
  vec3 col=displayColor(linear);
  if(display){
    vec3 reflected=vec3(.18,.21,.23)+.12*r.z+vec3(.37,.40,.41)*paneReflection;
    if(uReflect>.5&&abs(planeDistance)<.14)
      reflected=texture2D(uMirror,screen).rgb;
    col=m==45?mix(col,reflected,.91):mix(col,reflected,.135+.38*rim);
  }
  if(uSel>.5)col=mix(col,vec3(1.,.62,.25),.28);
  gl_FragColor=vec4(col,1.);
}
