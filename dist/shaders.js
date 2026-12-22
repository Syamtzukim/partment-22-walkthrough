// WebGL 2. All targets use portable 8-bit colour and depth24 formats.
const fullScreen=`#version 300 es
out vec2 tex;
void main(){
 tex=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(tex*2.-1.,0.,1.);
}`;
const sunlight=`
vec3 sunCoord(vec3 p){
 return vec3((p.x-p.y*.77+2.6)/21.,(p.z-p.y*1.85+5.6)/14.4,1.-(p.y+.3)/3.6);
}`;
const shadowVS=`#version 300 es
layout(location=0)in vec3 P;
`+sunlight+`
void main(){gl_Position=vec4(sunCoord(P)*2.-1.,1.);}
`;
const shadowFS=`#version 300 es
precision highp float;
void main(){}`;
const viewCommon=`
uniform vec3 eye;
uniform mat3 basis;
uniform vec2 lens;
uniform float evening;
uniform vec2 size;
`;
const meshVS=`#version 300 es
precision highp float;
layout(location=0)in vec3 pos;
layout(location=1)in vec3 normal;
layout(location=2)in vec2 uv;
layout(location=3)in vec3 col;
layout(location=4)in vec3 spec;
out vec3 P,N,C,M;
out vec2 U;
`+viewCommon+`
void main(){
 P=pos;N=normal;U=uv;C=col;M=spec;
 vec3 q=(P-eye)*basis;
 gl_Position=vec4(q.xy/lens,1.002502*q.z-.0500626,q.z);
}`;
const skyCode=`
uniform sampler2D skyline;
vec3 outdoors(vec3 v){
 float u=.5-atan(v.x,v.z)/2.27;
 float angle=asin(clamp(v.y,-1.,1.));
 float y=.473-angle/.94;
 if(angle<0.)y=.473+.525*(1.-exp(angle*2.01));
 vec3 c=texture(skyline,vec2(1.-abs(mod(u,2.)-1.),clamp(y,.006,.994))).rgb;
 c=mix(c,vec3(.72,.81,.94),smoothstep(.9,1.25,-y));
 c=mix(c,vec3(.34,.40,.26),smoothstep(.94,1.4,y));
 return mix(min(vec3(1.),c*1.09+.023),c*vec3(.61,.62,.74)+vec3(.044,.036,.041),evening);
}`;
const skyFS=`#version 300 es
precision highp float;
in vec2 tex;
layout(location=0)out vec4 outColor;
`+viewCommon+skyCode+`
void main(){outColor=vec4(outdoors(normalize(basis*vec3((tex*2.-1.)*lens,1.))),1.);}
`;
const meshFS=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
precision highp sampler3D;
in vec3 P,N,C,M;
in vec2 U;
layout(location=0)out vec4 frag;
uniform sampler2D finishMap,reflected;
uniform samplerCube env;
uniform sampler2DShadow shadowMap;
uniform sampler3D volumeTex;
uniform vec3 probe,roomMin,roomMax;
uniform vec4 clipPlane;
uniform int pass;
uniform float mirrorOn;
`+viewCommon+sunlight+skyCode+`
float hash(vec2 p){
 vec3 x=fract(p.xyx*vec3(.1031,.103,.0973));x+=dot(x,x.yzx+33.33);
 return fract((x.x+x.y)*x.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 texel(vec2 q,vec2 offset){
 vec2 p=(.5*abs(fract(q*.5)*2.-1.));
 return textureGrad(finishMap,offset+.006+p*.976,dFdx(q)*.49,dFdy(q)*.49).rgb;
}
float shadow(vec3 p){
 vec3 c=sunCoord(p);
 if(c.x<.002||c.y<.002||c.x>.998||c.y>.998)return 1.;
 float val=0.;
 for(int i=0;i<8;i++){
   float a=2.4*float(i);vec2 d=vec2(cos(a),sin(a))*.00034*sqrt(float(i));
   val+=texture(shadowMap,c+vec3(d,-.0013));
 }
 return val*.125;
}
vec3 vol(vec3 p){return (p+vec3(0.,.1,0.))/vec3(18.,3.2,9.);}
float occlusion(vec3 p,vec3 n,float l,float r){
 return textureLod(volumeTex,vol(p+n*r),l).a;
}
vec3 picture(vec2 v,int k){
 float g=noise(v*250.)*.085+noise(v*63.)*.08;
 vec3 base=vec3(.78,.693,.576);
 if(k==13){
  float d=v.y-.08*sin(v.x*7.)+.075*noise(v*5.)+.033*noise(v*33.);
  if(d<.08)base=vec3(.47,.345,.26);
  if(d<.029)base=vec3(.76,.609,.465);
  if(d<-.04)base=vec3(.531,.37,.254);
  if(d<-.09)base=vec3(.22,.166,.129);
  if(d<-.19)base=vec3(.53,.458,.383);
  if(distance(v,vec2(-.22,.139))<.093)base=vec3(.798,.466,.23);
 }else{
  v.x*=1.1;
  if(k==15){
   float bend=v.x*.54+v.y+.03*noise(v*7.);
   if(bend<.19)base=vec3(.67,.44,.32);
   if(bend<.055)base=vec3(.405,.256,.189);
   if(bend<-.018)base=vec3(.17,.16,.13);
   if(bend<-.085)base=vec3(.64,.56,.48);
   return base+g;
  }
  if(length(v-vec2(-.16,.03))<.238)base=vec3(.33,.36,.30);
  if(v.x>.03&&v.x<.26&&v.y<.16)base=vec3(.55,.279,.164);
  if(abs(length(v-vec2(.021,.096))-.202)<.005)base=vec3(.14,.11,.08);
  if(abs(v.y+.21+sin(v.x*8.)*.027)<.012)base=vec3(.19,.148,.10);
 }
 return base+g;
}
vec3 environment(vec3 p,vec3 r,float rough){
 if(pass==1)return mix(vec3(.29,.245,.19),vec3(.75,.70,.61),r.y*.5+.5);
 vec3 v=max((roomMax-p)/(r+vec3(.00001)),(roomMin-p)/(r+vec3(.00001)));
 float t=min(v.x,min(v.y,v.z));
 vec3 dir=t>0.?p+r*t-probe:r;
 return textureLod(env,dir,clamp(rough*6.,0.,7.)).rgb;
}
void main(){
 if(pass==2&&dot(vec4(P,1.),clipPlane)<.022)discard;
 vec3 v=normalize(eye-P),n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 int k=int(M.x+.5);
 float rough=M.y,metal=M.z;
 if(k==6){frag=vec4(1.,.89,.65,1.);return;}
 if(k==8&&mirrorOn>.5&&pass==0){
   frag=vec4(texture(reflected,gl_FragCoord.xy/size).rgb*vec3(.965,.987,.982),1.);return;
 }
 vec3 c=C;
 vec2 u=U;
 float bump=0.;
 if(k==1){
   vec3 a=texel(u*vec2(.89,.356),vec2(0));
   c*=a*1.06; bump=a.r*.003;
 }else if(k==2){
   vec3 a=texel(u*.42,vec2(.5,0));c*=a;bump=.0008*a.r;
 }else if(k==3||k==10||k==12){
   vec3 a=texel(u*(k==10?1.72:2.98),vec2(0,.5));
   c*=mix(vec3(.94),a*vec3(1.1,1.119,1.154),.78);
   if(k==10){
    float range=length(fwidth(u));
    c*=.95+.05*sin(u.y*224.)*exp(-range*45.);
   }
   bump=a.r*.0025;
 }else if(k==4||k==7||k==5){
   vec2 q=u/(k==4?1.2:1.92);
   vec3 a=texel(q,vec2(.5));
   if(k==5){c*=.934+.085*a.r;bump=.00055*a.r;}
   else {
    c*=mix(vec3(.91,.896,.875),a,.57);
    if(k==4){
     vec2 d=abs(fract(q+.5)-.5),fw=max(fwidth(q),vec2(.00005));
     vec2 seam=1.-smoothstep(vec2(.0004),fw+.0008,d);
     float line=max(seam.x/(1.+fw.x*145.),seam.y/(1.+fw.y*145.));
     c*=1.-.33*line;bump-=line*.0021;
    }
    bump+=a.r*.0015;
   }
 }else if(k>=13)c=picture(u,k);
 if(k==8)rough=.04;
 // Perturb the geometric normal with the measured grain of the finish.
 vec3 dx=dFdx(P),dy=dFdy(P),rx=cross(dy,n),ry=cross(n,dx);
 float det=dot(dx,rx);
 vec3 grad=(rx*dFdx(bump)+ry*dFdy(bump))*sign(det)/max(abs(det),.0000001);
 n=normalize(n-clamp(grad,vec3(-.22),vec3(.22)));
 float nv=abs(dot(n,v));
 vec3 r=reflect(-v,n);
 if(k==9){
   vec3 bounce=environment(P,r,.08);
   frag=vec4(mix(vec3(.68,.76,.76),bounce,.8),.07+.36*pow(1.-nv,3.));return;
 }
 float alpha=k==12?.63:1.;
 // Static volumetric field contains occupancy, warm practicals and indirect sky.
 vec4 fields=textureLod(volumeTex,vol(P+n*.06),.35);
 float ao=clamp(1.-.37*occlusion(P,n,1.28,.115)-.45*occlusion(P,n,2.41,.246)-.34*occlusion(P,n,3.26,.472),.27,1.);
 float sky=fields.g*1.55;
 float outdoor=smoothstep(5.97,6.27,P.z)*(1.-smoothstep(4.67,4.83,P.x));
 sky=mix(sky,1.43,outdoor);
 float warm=fields.r*2.6*(1.-.82*smoothstep(2.53,2.80,P.y));
 float hemi=.91+.09*n.y;
 float diff=.77+.23*n.z;
 vec3 amb=vec3(.335,.307,.289)*hemi+sky*vec3(.84,.877,.929)*diff;
 amb*=mix(1.,.365,evening);
 amb+=vec3(1.,.683,.407)*warm*mix(.85,1.34,evening);
 amb+=vec3(.092,.066,.043)*sky;
 vec3 sun=normalize(vec3(.77,1.,1.85));
 float visibility=shadow(P+n*.009);
 float ndl=max(dot(n,sun),0.)*visibility;
 vec3 direct=vec3(2.35,1.986,1.475)*ndl*(1.-evening);
 vec3 surface=c*c;
 vec3 L=surface*(amb*ao+direct);
 L*=1.-fields.b*.69;
 float fresnel=pow(1.-clamp(nv,0.,1.),5.);
 float specStrength=(.031+.182*fresnel)*(1.-rough*.9);
 if(k==3||k==10)L+=.095*fresnel*c;
 if(metal>.0||rough<.6||k==8||k==9){
  vec3 E=environment(P,r,rough);
  L+=E*E*specStrength*1.52;
  L=mix(L,E*E*(.145+1.19*surface)+L*.267,metal);
  float hl=pow(max(dot(sun,r),.0),mix(190.,13.,rough))*visibility;
  L+=vec3(1.,.823,.63)*hl*(1.-rough)*(.11+metal)*(1.-evening);
 }
 // Soft shoulder for sunlit stone and window trim.
 vec3 result=sqrt(max(vec3(0.),L*1.14/(1.+.49*L)));
 frag=vec4(clamp(result,0.,1.),alpha);
}`;
const postFS=`#version 300 es
precision highp float;
in vec2 tex;
out vec4 result;
uniform sampler2D source,depthMap;
uniform vec2 size,lens;
uniform int samples;
vec3 unproject(vec2 u){
 float d=.0250313/max(.0001,1.0012516-texture(depthMap,u).r);
 return vec3((u*2.-1.)*lens,1.)*d;
}
void main(){
 vec3 p=unproject(tex);
 vec2 pix=1./size;
 vec3 col=texture(source,tex).rgb;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 if(p.z<17.){
  vec3 a=unproject(tex+vec2(pix.x,0))-p,b=p-unproject(tex-vec2(pix.x,0));
  vec3 c=unproject(tex+vec2(0,pix.y))-p,d=p-unproject(tex-vec2(0,pix.y));
  vec3 n=normalize(cross(abs(c.z)<abs(d.z)?c:d,abs(a.z)<abs(b.z)?a:b));
  float occ=0.;
  float angle=grain*6.283;
  for(int i=0;i<24;i++){
   if(i>=samples)break;
   float f=(float(i)+.4)/float(samples);
   vec2 q=tex+vec2(cos(angle),sin(angle))*min(.29/(lens*p.z*2.),pix*89.)*(f*f+.016);
   vec3 v=unproject(q)-p;
   occ+=max(0.,dot(n,v)/max(length(v),.00001)-.091)*max(0.,1.-length(v)*3.23);
   angle+=2.39996;
  }
  col*=1.-min(.48,occ*1.98/float(samples));
 }
 vec3 nearC=(texture(source,tex+vec2(0,pix.y)).rgb+texture(source,tex-vec2(0,pix.y)).rgb+texture(source,tex+vec2(pix.x,0)).rgb+texture(source,tex-vec2(pix.x,0)).rgb)*.25;
 float edge=length(nearC-col);
 col=mix(col,nearC,.26*smoothstep(.11,.33,edge));
 col=(col-.45)*1.076+.45;
 col*=1.-.137*dot(tex-.5,tex-.5);
 result=vec4(col+(grain-.5)*.007,1.);
}`;
