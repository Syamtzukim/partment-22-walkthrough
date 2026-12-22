'use strict';
const $=id=>document.getElementById(id),canvas=$('world');
const phoneMode=()=>matchMedia('(pointer:coarse), (max-width:740px), (max-height:500px)').matches;
function defaultLens(){
 const a=canvas.clientWidth/max(1,canvas.clientHeight);
 if(a<1)return phoneMode()?86:78;
 return phoneMode()?clamp(112/a,54,67):67;
}
const fingers=new Map();
let pinch=null;
const camera={x:0,y:1.54,z:0,pitch:0,yaw:0,fov:67,evening:0};
let render,walking=null,drag=null,startTouch=null,stick=[0,0],last=0,timer=0,motion=0,raf=0,changing=false;
const keys=new Set(),rooms=$('rooms'),help=$('instructions');
$('retry').onclick=()=>location.reload();
function fail(e){
 $('retry').hidden=false;
 $('loading').hidden=false;$('status').textContent=String(e.message||e);
 console.error(e);
}
function mapDraw(el,big=false){
 const ctx=el.getContext('2d'),w=el.width=big?1100:472,h=el.height=w*.5;
 ctx.scale(w/18,w/18);ctx.translate(.3,.3);
 function fill(r,color){
  ctx.fillStyle=color;ctx.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);
 }
 for(const r of surfaces)fill(r,big?'#e5ded4':'#fff4e5a8');
 for(const r of PLAN.walls)fill(r.map(q=>q*PLAN.unit),big?'#615346':'#37291e');
 for(const q of PLAN.windows)fill(q.bounds.map(v=>v*PLAN.unit),big?'#9ca9a2':'#ffedd6');
 if(big)roomMarkers.forEach(([x,z],i)=>{
  ctx.fillStyle='#825c3b';ctx.beginPath();ctx.arc(x,z,.39,0,TAU);ctx.fill();
  ctx.save();ctx.translate(x,z);ctx.scale(.01,.01);ctx.font='600 44px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText(i+1,0,2);ctx.restore();
 });
 if(!big){
  ctx.translate(camera.x,camera.z);ctx.rotate(-camera.yaw);
  ctx.fillStyle='#ffe1a9e0';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-1.28,1.9);ctx.lineTo(1.28,1.9);ctx.fill();
  ctx.fillStyle='#ab6133';ctx.strokeStyle='white';ctx.lineWidth=.128;ctx.beginPath();ctx.arc(0,0,.354,0,TAU);ctx.fill();ctx.stroke();
 }
}
function updateLabel(){
 const name=camera.subject||roomName(camera.x,camera.z);
 if($('place').textContent!==name)$('place').textContent=name;
 mapDraw($('map'));
}
function schedule(moving=true){
 if(moving)motion=performance.now()+161;
 if(!raf&&render)raf=requestAnimationFrame(frame);
}
function cancelWalk(){fingers.clear();pinch=null;startTouch=null;keys.clear();walking=null;stick=[0,0];$('stick').firstChild.style.transform='';drag=null}
function notifyMove(){document.body.classList.remove('ready');$('hint').style.opacity='0'}
function frame(time){
 raf=0;const dt=min(.045,(time-last)/1000);last=time;
 const k=(a,b)=>Number(keys.has(a)||keys.has(b));
 let f=k('w','arrowup')-k('s','arrowdown')-stick[1],s=k('d','arrowright')-k('a','arrowleft')+stick[0];
 camera.yaw+=(k('q')-k('e'))*1.61*dt;
 let walk=0;
 const ox=camera.x,oz=camera.z;
 if(f||s){
  const v=dt*(keys.has('shift')?2.15:1.37)/max(1,hypot(s,f));
  movePlayer(camera,v*(f*sin(camera.yaw)-s*cos(camera.yaw)),v*(f*cos(camera.yaw)+s*sin(camera.yaw)));
 }else if(walking){
   const dx=walking[0]-camera.x,dz=walking[1]-camera.z,d=hypot(dx,dz),v=min(1,dt*1.65/max(.0001,d));
   movePlayer(camera,v*dx,v*dz);
   if(d<.045||hypot(camera.x-ox,camera.z-oz)<.00001)walking=null;
 }
 walk=hypot(camera.x-ox,camera.z-oz);timer+=walk*6;
 if(walk>0)camera.subject=null;
 if(walk>.001)camera.y=1.54+.012*sin(timer);else camera.y=1.54;
 const active=keys.size>0||!!walking||hypot(...stick)>.01;
 if(active)motion=time+161;
 try{render(camera,active||time<motion);updateLabel()}catch(e){fail(e);return}
 if(active)schedule();else if(time<motion){clearTimeout(frame.settle);frame.settle=setTimeout(()=>schedule(false),178)}
}
function position(i){
 const [,x,z,yaw,pitch]=views[i];
 Object.assign(camera,{subject:views[i][0],x,z,yaw,pitch,y:1.54,fov:defaultLens()});
 updateLabel();
}
function jump(i){
 if(changing)return;changing=true;
 if(rooms.open)rooms.close();
 cancelWalk();notifyMove();$('fade').style.opacity='1';
 setTimeout(()=>{position(i);schedule(false);requestAnimationFrame(()=>requestAnimationFrame(()=>{$('fade').style.opacity='0';changing=false}))},165);
}
function pickRoom(){
 cancelWalk();mapDraw($('plan'),true);
 [...$('destinations').children].forEach((button,i)=>button.classList.toggle('current',views[i][0]===$('place').textContent));
 rooms.showModal();
}
views.forEach(([name],i)=>{
 const b=document.createElement('button');b.innerHTML='<b>'+(i+1)+'</b>'+name;b.onclick=()=>jump(i);
 $('destinations').appendChild(b);
});
$('choose').onclick=$('mapButton').onclick=pickRoom;
$('plan').onclick=e=>{
 const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*18-.3,z=(e.clientY-r.top)/r.height*9-.3;
 jump(nearestMarker(x,z));
};
const layoutDialog=$('layoutDialog');
$('seeLayout').onclick=()=>{
 rooms.close();cancelWalk();
 const frame=$('layoutFrame');
 if(!frame.hasAttribute('srcdoc')&&!frame.hasAttribute('src')){
  if(frame.dataset.inline)frame.srcdoc=frame.dataset.inline;
  else frame.src=frame.dataset.file;
 }
 layoutDialog.showModal();
};
layoutDialog.onclose=()=>{canvas.focus();schedule(false)};
$('help').onclick=()=>{cancelWalk();help.showModal()};
document.querySelectorAll('dialog').forEach(el=>{
 el.querySelector('.close').onclick=()=>el.close();
 el.onclick=e=>{const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close()};
});
$('day').onclick=()=>{
 camera.evening=1-camera.evening;
 const b=$('day');b.title=camera.evening?'Switch to daylight':'Switch to dusk';b.setAttribute('aria-label',b.title);
 b.querySelector('svg').innerHTML=camera.evening?'<path d="M19 15A9 9 0 0 1 9 4a8.5 8.5 0 1 0 10 11Z"/>':'<circle cx="12" cy="12" r="4.4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>';
 schedule(false);
};
$('expand').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
 }catch{$('expand').hidden=true}
};
if(!document.fullscreenEnabled)$('expand').hidden=true;
// Physical key positions also work when the keyboard is set to Hebrew.
const keyName=e=>/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase();
window.onkeydown=e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||layoutDialog.open||help.open||rooms.open)return;
 const k=keyName(e);
 if(k==='m')pickRoom();
 if(k==='h')document.body.classList.toggle('hidden');
 if(k==='escape')document.body.classList.remove('hidden');
 if(k==='home')jump(0);
 if(['w','s','a','d','q','e','arrowup','arrowdown','arrowright','arrowleft','shift'].includes(k)){
  e.preventDefault();keys.add(k);walking=null;notifyMove();schedule();
 }
};
window.onkeyup=e=>{keys.delete(keyName(e));schedule()};
window.onblur=cancelWalk;
document.addEventListener('visibilitychange',()=>{
 cancelWalk();
 if(!document.hidden)schedule(false);
});
window.addEventListener('pageshow',()=>schedule(false));

// Keep stick input separate so a second finger can look around while walking.
const fingerDistance=()=>{
 const [a,b]=fingers.values();
 return max(1,hypot(a[0]-b[0],a[1]-b[1]));
};
function startLook(id,x,y,turned){
 drag={id,x,y,yaw:camera.yaw,pitch:camera.pitch,turned};
}
canvas.onpointerdown=e=>{
 if(fingers.size>=2||e.button>0)return;
 canvas.setPointerCapture(e.pointerId);
 fingers.set(e.pointerId,[e.clientX,e.clientY]);
 walking=null;
 if(fingers.size===2){
  pinch={distance:fingerDistance(),fov:camera.fov};drag=null;
 }else startLook(e.pointerId,e.clientX,e.clientY,false);
};
canvas.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return;
 fingers.set(e.pointerId,[e.clientX,e.clientY]);
 if(pinch){
  camera.fov=clamp(pinch.fov*pinch.distance/fingerDistance(),42,94);
  notifyMove();schedule();return;
 }
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.turned&&hypot(dx,dy)<(e.pointerType==='touch'?7:3))return;
 drag.turned=true;
 const speed=phoneMode()?2.15/max(360,min(560,canvas.clientHeight)):2.4/max(470,canvas.clientHeight);
 camera.yaw=drag.yaw+dx*speed;
 camera.pitch=clamp(drag.pitch+dy*speed,-1.38,1.31);
 notifyMove();schedule();
};
function tapFloor(e){
 const r=canvas.getBoundingClientRect();
 const f=Math.tan(camera.fov*PI/360);
 const p=[(2*(e.clientX-r.left)-r.width)*f/r.height,(r.height-2*(e.clientY-r.top))*f/r.height,1];
 const a=cameraAxes(camera.yaw,camera.pitch);
 const dir=rotate(p,[a.slice(0,3),a.slice(3,6),a.slice(6)]);
 if(dir[1]>=-.07)return;
 const t=-camera.y/dir[1];
 walking=[camera.x+t*dir[0],camera.z+t*dir[2]];
 notifyMove();schedule();
 Object.assign($('spot').style,{left:e.clientX+'px',top:e.clientY+'px',opacity:1});
 setTimeout(()=>$('spot').style.opacity=0,345);
}
function endLook(e){
 if(!fingers.delete(e.pointerId))return;
 if(e.type==='pointerup'&&drag&&!drag.turned&&startTouch===null)tapFloor(e);
 drag=null;pinch=null;
 // A lifted pinch must never cause an accidental step.
 for(const [id,[x,y]] of fingers)startLook(id,x,y,true);
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=endLook;
canvas.onwheel=e=>{e.preventDefault();camera.fov=clamp(camera.fov+e.deltaY*.028,44,92);schedule()};
canvas.oncontextmenu=e=>e.preventDefault();
const thumb=$('stick');
thumb.onpointerdown=e=>{
 if(startTouch!==null)return;
 thumb.setPointerCapture(e.pointerId);startTouch=e.pointerId;walking=null;
 notifyMove();thumb.onpointermove(e);
};
thumb.onpointermove=e=>{
 if(e.pointerId!==startTouch)return;
 const r=thumb.getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,y=e.clientY-r.top-r.height*.5;
 const radius=hypot(x,y),speed=clamp((radius-5)/31,0,1)/max(1,radius);
 stick=[x*speed,y*speed];
 thumb.firstChild.style.transform='translate('+stick[0]*36+'px,'+stick[1]*36+'px)';
 schedule();
};
thumb.onpointerup=thumb.onpointercancel=thumb.onlostpointercapture=e=>{
 if(e.pointerId!==startTouch)return;
 startTouch=null;stick=[0,0];thumb.firstChild.style.transform='';schedule();
};
let portrait=canvas.clientWidth<canvas.clientHeight;
function viewportChanged(){
 const next=canvas.clientWidth<canvas.clientHeight;
 if(next!==portrait){portrait=next;cancelWalk();camera.fov=defaultLens()}
 schedule(false);
}
new ResizeObserver(viewportChanged).observe(canvas);
window.onresize=viewportChanged;
window.visualViewport?.addEventListener('resize',viewportChanged);
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault();cancelWalk();render=null;
 if(raf)cancelAnimationFrame(raf);raf=0;
 fail(Error('Graphics paused. Waiting for the browser to restore the scene…'));
});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
async function init(){
 const images=await Promise.all(['assets/finishes.jpg','assets/outlook.jpg'].map(async src=>{const im=new Image();im.src=src;await im.decode();return im}));
 $('status').textContent='Building rooms…';
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 assemble();position(0);render=createRenderer(canvas,...images);render(camera,false);
 $('loading').hidden=true;document.body.classList.add('ready');setTimeout(notifyMove,11000);
}
init().catch(fail);
