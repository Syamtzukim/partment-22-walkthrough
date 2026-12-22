// Static diffuse lighting volume and view-dependent WebGL passes.
function bakeField(compact){
 const densityXZ=compact?10:16;
 const W=18*densityXZ,H=compact?40:52,D=9*densityXZ,bytes=new Uint8Array(W*H*D*4);
 const idx=(i,j,k)=>4*(i+W*(j+H*k));
 for(const [a,b,c,d,e,f] of occluders){
  const i0=max(0,Math.floor(a*densityXZ)),j0=max(0,Math.floor((b+.1)*H/3.2)),k0=max(0,Math.floor(c*densityXZ));
  for(let k=k0;k<min(D,f*densityXZ);k++)for(let j=j0;j<min(H,(e+.1)*H/3.2);j++)for(let i=i0;i<min(W,d*densityXZ);i++)bytes[idx(i,j,k)+3]=255;
 }
 const windows=[[2.97,6,.95,2.33],[6.39,7.53,.916,1.51],[9.38,6.33,.59,1.19],[12.21,7.44,.775,1.33],[15.52,7.53,.985,1.55]];
 for(let k=0;k<D;k++)for(let i=0;i<W;i++){
   const x=(i+.5)/densityXZ,z=(k+.5)/densityXZ;
   let daylight=.064;
   for(const [cx,cz,power,w] of windows){
    if((cx<5)!==(x<4.91))continue;
    const dx=(x-cx)/w,dz=(z-cz)/2.31;
    daylight+=power/(1+1.26*dx*dx+dz*dz);
   }
   for(let j=0;j<H;j++){
    const y=(j+.5)*3.2/H-.1,id=idx(i,j,k);
    bytes[id+1]=min(255,daylight*174*(1-.108*abs(y-1.46)));
    bytes[id+2]=0;
   }
 }
 // Grounding for broad furniture and joinery, independent of screen edges.
 for(const [a,b,c,d] of solids){
  const w=c-a,h=d-b;
  if(w<.08||h<.08)continue;
  const density=w>.7&&h>.7?.61:.29;
  for(let k=max(0,Math.floor((b-.5)*densityXZ));k<min(D,(d+.5)*densityXZ);k++)
   for(let i=max(0,Math.floor((a-.5)*densityXZ));i<min(W,(c+.5)*densityXZ);i++){
    const x=(i+.5)/densityXZ,z=(k+.5)/densityXZ;
    const q=max(a-x,x-c,b-z,z-d);
    const intensity=density*expNeg(max(q+.12,0)*5.8);
    for(let j=0;j<(compact?9:11);j++){
     const ii=idx(i,j,k)+2;
     bytes[ii]=min(236,bytes[ii]+intensity*255*expNeg(max(0,j-2)*.52));
    }
   }
 }
 function expNeg(y){return Math.exp(-y)}
 for(const [x,y,z,energy,r] of lights){
  for(let k=max(0,Math.floor((z-r)*densityXZ));k<min(D,(z+r)*densityXZ);k++)
   for(let i=max(0,Math.floor((x-r)*densityXZ));i<min(W,(x+r)*densityXZ);i++){
    const dist=((i+.5)/densityXZ-x)**2+((k+.5)/densityXZ-z)**2;
    if(dist>r*r)continue;
    for(let j=0;j<H;j++){
      const yy=(j+.5)*3.2/H-.1,dd=dist+(y-yy)**2;
      if(dd>r*r)continue;
      const a=idx(i,j,k);
      bytes[a]=min(255,bytes[a]+98*energy*(1-dd/(r*r))**2/(.122+dd*1.34));
    }
   }
 }
 return {W,H,D,bytes};
}
const cameraAxes=(yaw,pitch)=>{
 const right=[-cos(yaw),0,sin(yaw)],front=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
 return [...right,...cross(right,front),...front];
};
function createRenderer(canvas,atlas,city){
 const compact=matchMedia('(pointer:coarse), (max-width:740px), (max-height:500px)').matches;
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:compact?'default':'high-performance',preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL 2 is unavailable. Open the downloaded HTML in Safari or Chrome with hardware acceleration enabled.');
 const T=gl.TEXTURE_2D,F=gl.FRAMEBUFFER,CU=gl.TEXTURE_CUBE_MAP;
 function program(v,f){
  let p=gl.createProgram();
  for(const [kind,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
    const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p,sh);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);const u={};
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
   const name=gl.getActiveUniform(p,i).name;u[name]=gl.getUniformLocation(p,name);
  }
  Object.entries({finishMap:0,skyline:1,shadowMap:2,volumeTex:3,env:4,reflected:5,source:6,depthMap:7}).forEach(([name,id])=>{
    if(u[name])gl.uniform1i(u[name],id);
  });
  return {p,u};
 }
 const geo=program(meshVS,meshFS),sky=program(fullScreen,skyFS),sun=program(shadowVS,shadowFS),post=program(fullScreen,postFS);
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 function array(target,data){let b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW)}
 array(gl.ARRAY_BUFFER,verts.view());
 const elements=gl.createBuffer();
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,4*(indices.length+clearIndices.length),gl.STATIC_DRAW);
 gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,indices.view());
 gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,4*indices.length,clearIndices.view());
 [3,3,2,3,3].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,56,[0,12,24,32,44][i])});
 const solidCount=indices.length,clearCount=clearIndices.length;
 verts.release();indices.release();clearIndices.release();
 function bind(unit,tx,target=T){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target,tx)}
 function make(unit,target=T,filter=gl.LINEAR,mips=false){
  let t=gl.createTexture();bind(unit,t,target);
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,filter);
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:filter);
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(target===gl.TEXTURE_3D)gl.texParameteri(target,gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE);
  return t;
 }
 [atlas,city].forEach((image,i)=>{
  make(i,T,gl.LINEAR,true);gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(T);
 });
 const field=bakeField(compact||gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)<288);
 make(3,gl.TEXTURE_3D,gl.LINEAR,true);
 gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,field.W,field.H,field.D,0,gl.RGBA,gl.UNSIGNED_BYTE,field.bytes);gl.generateMipmap(gl.TEXTURE_3D);
 function fb(){let f=gl.createFramebuffer();gl.bindFramebuffer(F,f);return f}
 function check(){if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Render target unavailable')}
 function depth(w,h){gl.texImage2D(T,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)}
 function solid(){gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,solidCount,gl.UNSIGNED_INT,0)}
 function quad(){gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3)}
 function renderbuffer(w,h){
  const rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
  gl.framebufferRenderbuffer(F,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
 }
 const sunSize=min(gl.getParameter(gl.MAX_TEXTURE_SIZE),compact?1536:3072);
 const shadowFB=fb(),shadowTex=make(2);depth(sunSize,sunSize);
 gl.texParameteri(T,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
 gl.texParameteri(T,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
 gl.framebufferTexture2D(F,gl.DEPTH_ATTACHMENT,T,shadowTex,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);check();
 gl.viewport(0,0,sunSize,sunSize);gl.enable(gl.DEPTH_TEST);gl.useProgram(sun.p);
 gl.clear(gl.DEPTH_BUFFER_BIT);solid();
 const probeSize=compact?112:192,cubeFB=fb();renderbuffer(probeSize,probeSize);
 function cube(sz,mip){
   const tex=make(4,CU,gl.LINEAR,mip);
   for(let i=0;i<6;i++)gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,gl.RGBA8,sz,sz,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   if(mip)gl.generateMipmap(CU);return tex;
 }
 const env=cube(probeSize,true),dummyCube=cube(1,false);
 const dummy=make(5);gl.texImage2D(T,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 function makeFrame(colorUnit,withDepth){
   const f=fb(),color=make(colorUnit),z=withDepth?make(7,T,gl.NEAREST):null;
   function resize(w,h){
     gl.bindFramebuffer(F,f);bind(colorUnit,color);
     gl.texImage2D(T,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,color,0);
     if(z){bind(7,z);depth(w,h);gl.framebufferTexture2D(F,gl.DEPTH_ATTACHMENT,T,z,0)}
     else renderbuffer(w,h);check();
   }
   return {f,color,z,resize};
 }
 const frame=makeFrame(6,true),mirrorFB=makeFrame(5,false);
 const mirrorSize=compact?384:768;
 mirrorFB.resize(mirrorSize,mirrorSize);
 const zones=[
  [2.58,1.43,3.38,.21,.21,4.875,5.94],[2.44,1.44,7.04,.3,6.15,4.67,8.33],
  [6.63,1.45,5.67,5,4.07,7.91,7.53],[9.21,1.46,5.13,8.02,4.06,10.4,6.33],
  [11.93,1.42,5.65,10.6,4.17,13.7,7.44],[15.22,1.47,5.89,13.9,4.06,17.1,7.53],
  [16,1.5,3.31,15.18,2.27,17.1,3.98],[10.12,1.42,3.38,4.87,2.29,15.1,4.06]
 ];
 let current=-1,lastLight=-1,probe,low,high,lighting;
 function drawScene(w,h,position,axes,lens,pass,clip=[0,0,0,1],useMirror=false){
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  function use({p,u}){
    gl.useProgram(p);gl.uniformMatrix3fv(u.basis,false,axes);gl.uniform2fv(u.lens,lens);gl.uniform1f(u.evening,lighting);
  }
  gl.disable(gl.DEPTH_TEST);use(sky);quad();
  gl.enable(gl.DEPTH_TEST);use(geo);
  const u=geo.u;
  gl.uniform3fv(u.eye,position);gl.uniform2f(u.size,w,h);gl.uniform4fv(u.clipPlane,clip);
  gl.uniform1i(u.pass,pass);gl.uniform1f(u.mirrorOn,useMirror?1:0);
  gl.uniform3fv(u.probe,probe);gl.uniform3fv(u.roomMin,low);gl.uniform3fv(u.roomMax,high);
  solid();gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);gl.drawElements(gl.TRIANGLES,clearCount,gl.UNSIGNED_INT,solidCount*4);
  gl.depthMask(true);gl.disable(gl.BLEND);
 }
 function updateEnv(zone){
  const q=zones[zone];probe=q.slice(0,3);low=[q[3],0,q[4]];high=[q[5],2.8,q[6]];
  bind(4,dummyCube,CU);gl.bindFramebuffer(F,cubeFB);
  const directions=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  directions.forEach((front,i)=>{
   const up=i===2?[0,0,1]:i===3?[0,0,-1]:[0,-1,0];
   const right=cross(front,up);
   gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,env,0);
   drawScene(probeSize,probeSize,probe,[...right,...up,...front],[1,1],1);
  });
  gl.bindFramebuffer(F,null);bind(4,env,CU);gl.generateMipmap(CU);
  current=zone;lastLight=lighting;
 }
 let prevW=0,prevH=0;
 return function render(cam,moving,review=false){
  const {x,y,z,yaw,pitch}=cam;
  if(!canvas.clientHeight||!canvas.clientWidth)return;
  const ratio=canvas.clientWidth/canvas.clientHeight;
  // Spend extra pixels once movement stops. Avoid repeated high-DPI work
  // while walking or dragging and keep mobile allocations modest.
  const cap=compact?(moving?440000:1180000):(moving?1250000:(canvas.clientWidth>1100?4800000:2700000));
  let scale=review?1:min(window.devicePixelRatio||1,sqrt(cap/(canvas.clientWidth*canvas.clientHeight)));
  const w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale);
  if(w!==prevW||h!==prevH){canvas.width=w;canvas.height=h;prevW=w;prevH=h;frame.resize(w,h)}
  lighting=cam.evening;
  const zone=x<4.91?(z>6.05?1:0):z<4.026?(x>15.13?6:7):x<7.97?2:x<10.5?3:x<13.79?4:5;
  if(zone!==current||lighting!==lastLight)updateEnv(zone);
  const axes=cameraAxes(yaw,pitch),f=Math.tan(cam.fov*PI/360);
  const lens=[f*ratio,f],useMirror=zone===3||zone===6;
  if(useMirror){
   const axis=zone===3?0:2,m=zone===3?8.14:3.866;
   const point=[x,y,z],eq=[0,0,0,0];point[axis]=2*m-point[axis];
   eq[axis]=zone===3?1:-1;eq[3]=-eq[axis]*m;
   bind(5,dummy);gl.bindFramebuffer(F,mirrorFB.f);
   drawScene(mirrorSize,mirrorSize,point,axes.map((v,i)=>i%3===axis?-v:v),lens,2,eq);
   bind(5,mirrorFB.color);
  }
  gl.bindFramebuffer(F,frame.f);drawScene(w,h,[x,y,z],axes,lens,0,undefined,useMirror);
  gl.bindFramebuffer(F,null);gl.disable(gl.DEPTH_TEST);gl.useProgram(post.p);
  gl.uniform2f(post.u.size,w,h);gl.uniform2fv(post.u.lens,lens);gl.uniform1i(post.u.samples,compact?(moving?5:14):(moving?10:22));quad();
  const err=gl.getError();if(err)throw Error('WebGL draw failed ('+err+')');
 };
}
