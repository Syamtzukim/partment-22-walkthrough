// Geometry uses metres, Y up. The horizontal axes are the approved plan's X and Z.
const PI=Math.PI,TAU=2*PI,{cos,sin,sqrt,hypot,abs,max,min,pow}=Math;
const plus=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],dot=(a,b)=>a.reduce((r,x,i)=>r+x*b[i],0);
const norm=a=>mul(a,1/(hypot(...a)||1)),clamp=(x,a,b)=>max(a,min(b,x));
let seed=279;
function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const color=s=>[0,2,4].map(k=>parseInt(s.slice(k,k+2),16)/255);
// Material channels: colour multiplier, texture family, roughness, metalness.
const mat=(s,kind=0,r=.65,m=0)=>[...color(s),kind,r,m];
const wall=mat('eae1d5',5),ceil=mat('faf5ed',5),trim=mat('ede6da'),white=mat('fffdf6',0,.24),
  walnut=mat('e2d4d5',1,.4),smoke=mat('a29897',1,.4),oak=mat('ffebce',1,.48),
  marble=mat('fffaf7',2,.23),tile=mat('fffaf4',4,.41),stone=mat('efeae5',7,.45),
  bronze=mat('a77d55',0,.38,.79),brass=mat('d4aa72',0,.24,.86),inox=mat('a5a7a4',0,.21,.87),
  dark=mat('292725',0,.34,.55),black=mat('161515',0,.23,.5),glass=mat('cde6e7',9,.06,.18),
  screen=mat('19191c',0,.16,.55),mirror=mat('ffffff',8,.03,1),light=mat('ffdda0',6),
  cloth=mat('fffcf6',3),biscuit=mat('cfbaa3',3),rust=mat('b95633',3),leather=mat('985533',5,.44),
  graphite=mat('484744',3),carpet=mat('d6c5b2',10),sea=mat('81938f',3);
// Write vertices directly at GPU precision. Avoid a multi-million-item
// JS number array and an extra full-sized Float32 conversion on phones.
class GeometryBuffer {
 constructor(Type,capacity){
  this.data=new Type(capacity);this.length=0;
 }
 push(...values){
  if(this.length+values.length>this.data.length){
   const next=new this.data.constructor(this.data.length*2);
   next.set(this.data);this.data=next;
  }
  this.data.set(values,this.length);this.length+=values.length;
 }
 view(){return this.data.subarray(0,this.length)}
 release(){this.data=null;this.length=0}
}
const verts=new GeometryBuffer(Float32Array,260000*14);
const indices=new GeometryBuffer(Uint32Array,1120000);
const clearIndices=new GeometryBuffer(Uint32Array,48000);
const solids=[],occluders=[],surfaces=[],lights=[];
let origin=[0,0,0],basis=[[1,0,0],[0,1,0],[0,0,1]];
const rotate=(p,b=basis)=>[0,1,2].map(i=>p[0]*b[0][i]+p[1]*b[1][i]+p[2]*b[2][i]);
const world=p=>plus(origin,rotate(p));
function withBasis(p,b,fn){
 const prev=origin,old=basis;
 origin=world(p);basis=b.map(axis=>rotate(axis,old));fn();basis=old;origin=prev;
}
function group(x,y,z,a,fn){withBasis([x,y,z],[[cos(a),0,-sin(a)],[0,1,0],[sin(a),0,cos(a)]],fn)}
function tilt(x,y,z,a,fn){withBasis([x,y,z],[[1,0,0],[0,cos(a),sin(a)],[0,-sin(a),cos(a)]],fn)}
function roll(x,y,z,a,fn){withBasis([x,y,z],[[cos(a),sin(a),0],[-sin(a),cos(a),0],[0,0,1]],fn)}
function block(x,z,w,d,margin=0){
 let c=world([x,0,z]),a=rotate([w/2,0,0]),b=rotate([0,0,d/2]);
 let dx=abs(a[0])+abs(b[0])+margin,dz=abs(a[2])+abs(b[2])+margin;
 solids.push([c[0]-dx,c[2]-dz,c[0]+dx,c[2]+dz]);
}
function volume(x,y,z,w,h,d){
 const p=world([x,y,z]),ext=[0,1,2].map(i=>(abs(basis[0][i]*w)+abs(basis[1][i]*h)+abs(basis[2][i]*d))/2);
 occluders.push([...sub(p,ext),...plus(p,ext)]);
}
function grid(m,u,v,sample){
 const start=verts.length/14,out=m[3]===9||m[3]===12?clearIndices:indices;
 for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
   const [p,n,s,t]=sample(i/u,j/v,i,j);
   verts.push(...world(p),...rotate(n),s,t,...m);
   if(i&&j){const a=start+j*(u+1)+i;out.push(a-u-2,a-u-1,a,a-u-2,a,a-1)}
 }
}
// Round the six face grids against a smaller box, preserving a planar centre.
function box(m,x,y,z,w,h,d,r=0,segments=2){
 const dims=[w,h,d],H=dims.map(q=>q/2);
 r=min(r,...H)*.999;
 if(w*h*d>.003&&m[3]!==9&&m[3]!==12&&m[3]!==6)volume(x,y,z,w,h,d);
 const num=r?segments*2+1:1;
 function coord(i,a){return !r?(i?1:-1)*a:i<=segments?-a+r*i/segments:a-r*(num-i)/segments}
 for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
  const u=axis===0?2:0,v=axis===1?2:1;
  grid(m,num,num,(s,t,i,j)=>{
   const p=[0,0,0];p[axis]=sign*H[axis];p[u]=coord(i,H[u]);p[v]=coord(j,H[v]);
   const n=[0,0,0];n[axis]=sign;
   let normal=n,q=p;
   if(r){const inside=p.map((v,k)=>clamp(v,r-H[k],H[k]-r));normal=norm(sub(p,inside));q=plus(inside,mul(normal,r))}
   const pos=plus([x,y,z],q);
   return [pos,normal,pos[u]+(m[3]===1?z*.39:0),pos[v]];
  });
 }
}
function panel(m,x1,z1,x2,z2,y0=0,y1=PLAN.ceilingMetres){
 box(m,(x1+x2)/2,(y0+y1)/2,(z1+z2)/2,x2-x1,y1-y0,z2-z1);
}
// Profiles are [radius, height]. Smooth normals follow the profile tangent.
function lathe(m,x,y,z,profile,steps=32,ratio=1){
 const last=profile.length-1;
 grid(m,steps,last,(s,t,i,j)=>{
   const [r,h]=profile[j],u=TAU*s,a=profile[max(0,j-1)],b=profile[min(last,j+1)];
   const dr=b[0]-a[0],dh=b[1]-a[1];
   return [[x+r*cos(u),y+h,z+ratio*r*sin(u)],norm([dh*cos(u),-dr,dh*sin(u)/ratio]),(m[3]===2||m[3]===7)?r*cos(u):s*TAU*profile[last>>1][0],(m[3]===2||m[3]===7)?r*sin(u)*ratio:h];
 });
}
function disk(m,x,y,z,r,h,top=r,ratio=1,n=32){
 lathe(m,x,y,z,[[0,0],[r*.999,0],[r,.001],[top,h-.001],[top*.999,h],[0,h]],n,ratio);
}
function rod(m,a,b,r,t=r,steps=10){
 const dir=norm(sub(b,a)),u=norm(cross(dir,abs(dir[1])>.9?[1,0,0]:[0,1,0]));
 withBasis(a,[u,dir,cross(u,dir)],()=>disk(m,0,0,0,r,hypot(...sub(b,a)),t,1,steps));
}
function tube(m,points,r,n=8){
 let side=[0,0,1],frames=points.map((p,i)=>{
  const dir=norm(sub(points[min(i+1,points.length-1)],points[max(i-1,0)]));
  if(abs(dot(side,dir))>.98)side=[1,0,0];
  const up=norm(cross(side,dir));side=cross(dir,up);return [side,up];
 });
 grid(m,n,points.length-1,(s,t,i,j)=>{
   const normal=plus(mul(frames[j][0],cos(s*TAU)),mul(frames[j][1],sin(s*TAU)));
   return [plus(points[j],mul(normal,r)),normal,s,t];
 });
}
function ball(m,x,y,z,rx,ry=rx,rz=rx,n=20){
 grid(m,n,Math.ceil(n*.6),(s,t)=>{
  const a=TAU*s,b=PI*(t-.5),X=cos(b)*cos(a),Y=sin(b),Z=cos(b)*sin(a);
  return [[x+rx*X,y+ry*Y,z+rz*Z],norm([X/rx,Y/ry,Z/rz]),s*rx*TAU,t*ry*PI];
 });
}
function fabric(m,u,v,fn,scaleU,scaleV,invert=1){
 grid(m,u,v,(s,t)=>{
  const ds=sub(fn(s+.001,t),fn(s-.001,t)),dt=sub(fn(s,t+.001),fn(s,t-.001));
  return [fn(s,t),mul(norm(cross(dt,ds)),invert),s*scaleU,t*scaleV];
 });
}
function lamp(x,y,z,intensity=1,radius=1.5){lights.push([...world([x,y,z]),intensity,radius])}
function archBox(r,m=wall,start=0,end=PLAN.ceilingMetres,collide=true){
 const [a,b,c,d]=r.map(v=>v*PLAN.unit);panel(m,a,b,c,d,start,end);if(collide)solids.push([a,b,c,d]);
}
