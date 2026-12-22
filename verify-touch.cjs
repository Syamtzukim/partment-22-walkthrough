// Exercise the tour input handlers with synthetic pointer data and an inert drawing surface.
const fs=require('node:fs'), assert=require('node:assert/strict');
const src=['plan','mesh','architecture','objects','rooms','navigation','renderer','tour']
 .map(name=>fs.readFileSync('dist/'+name+'.js','utf8')).join('\n').split('init().catch(fail)')[0];
const noop=()=>{}, draw=new Proxy({},{get:()=>noop});
function element(){
 return {
  style:{},appendChild:noop,addEventListener:noop,setPointerCapture:noop,
  firstChild:{style:{}},getContext:()=>draw,clientWidth:393,clientHeight:852,
  getBoundingClientRect:()=>({left:0,top:0,width:393,height:852})
 };
}
const els={};
const document={
 createElement:element,querySelectorAll:()=>[],addEventListener:noop,
 getElementById:key=>els[key]??=element(),body:{classList:{remove:noop}}
};
const api=Function("document","window","matchMedia","ResizeObserver","requestAnimationFrame","setTimeout",src+
 'assemble();position(0);render=()=>{};return {camera,canvas,thumb,frame,viewportChanged,position,walk:()=>walking,stick:()=>stick,canStand}')(
 document,{addEventListener:noop},()=>({matches:true}),class {observe(){}},()=>1,noop);
const {camera,canvas,thumb,frame,viewportChanged,position,walk,stick,canStand}=api;
thumb.getBoundingClientRect=()=>({left:0,top:0,width:112,height:112});
function event(target,type,id,x,y){
 target['on'+type]({pointerType:'touch',type,pointerId:id,clientX:x,clientY:y,button:0});
}
const down=(...p)=>event(p.shift(),'pointerdown',...p);
const move=(...p)=>event(p.shift(),'pointermove',...p);
const up=(...p)=>event(p.shift(),'pointerup',...p);
let t=100;
function step(n){while(n--)frame(t+=16)}
assert.equal(camera.fov,86);
down(thumb,1,56,18);step(55);assert(camera.z>1.75);
assert.equal(els.place.textContent,'Dining area');
down(canvas,2,85,460);
const yaw=camera.yaw, z=camera.z;
move(canvas,2,178,454);step(12);assert(camera.yaw!==yaw&&camera.z>z);
up(canvas,2,178,454);up(thumb,1,56,18);assert.equal(walk(),null);
const stopped=camera.z;step(12);assert.equal(camera.z,stopped);
down(canvas,3,100,700);down(canvas,4,200,700);
move(canvas,4,300,700);assert(camera.fov<55);
up(canvas,3,100,700);up(canvas,4,300,700);assert.equal(walk(),null);
position(0);down(canvas,5,215,636);up(canvas,5,215,636);step(100);
assert(camera.z>1.8&&canStand(camera.x,camera.z));
down(thumb,6,39,24);event(thumb,'lostpointercapture',6,39,24);assert.deepEqual(stick(),[0,0]);
canvas.clientWidth=852;canvas.clientHeight=393;viewportChanged();
assert.equal(camera.fov,54);assert.equal(walk(),null);
console.log('Walk, turn while walking, stop, pinch, tap, interrupted touches and orientation change passed');
