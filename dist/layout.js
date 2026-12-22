'use strict';
const $=id=>document.getElementById(id);
const icons={
 cube:'M12 2 21 7v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10',
 plan:'M3 3h18v18H3z M3 12h5m4 0h9M12 3v9m3 4v5',
 notes:'M5 3h14v18H5z M9 8h6m-6 4h6m-6 4h3',
 tag:'M3 3h9l9 9-9 9-9-9z M8 7a1 1 0 1 0 .01 0',
 measure:'M2 15 15 2l7 7-13 13z M6 11l3 3m1-7 2 2m2-6 3 3',
 cut:'M2 8l10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5',
 plus:'M4 12h16 M12 4v16',minus:'M4 12h16',close:'M5 5l14 14 M19 5 5 19',
 fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 drag:'M2 12h20m-4-4 4 4-4 4M6 8l-4 4 4 4m6-14v20m-4-4 4 4 4-4M8 6l4-4 4 4',
 mouse:'M5 10a7 7 0 1 1 14 0v4a7 7 0 1 1-14 0z M12 7v4'
};
function icon(el){
  el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.75"><path d="'+icons[el.dataset.icon]+'"/></svg>');
}
document.querySelectorAll('[data-icon]').forEach(icon);
const canvas=$('scene'),scene=makeScene(canvas,PLAN),dialog=document.querySelector('dialog');
$('ceiling').textContent=PLAN.ceilingMetres.toFixed(2)+' m ceiling';
$('sharedSize').textContent=PLAN.openPlan.size+' m';
const state={top:false,cut:true,labels:true,dimensions:true,zoom:1,angle:-15,pitch:55,dx:0,dy:0,selected:null};
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
const portrait=()=>canvas.clientWidth<canvas.clientHeight*.86;
let frame=0,previousOrientation=portrait();
function update(){if(!frame)frame=requestAnimationFrame(render)}
function reset(top=state.top){
  Object.assign(state,{top,zoom:1,dx:0,dy:0,angle:portrait()?(top?-90:-75):(top?0:-15),pitch:top?90:55});
  $('dragHelp').textContent=top?'Drag to pan':'Drag to orbit';icon($('dragHelp'));
  document.querySelectorAll('.orbitOnly').forEach(el=>el.hidden=top);
  update();
}
function mark(id,v){$(id).setAttribute('aria-pressed',String(v))}
function select(room){
  state.selected=room;
  $('detail').hidden=!room;document.querySelector('.help').hidden=!!room;
  if(room){
    $('detail').querySelector('strong').textContent=room.name+(room.size?' · ≈ '+room.size+' m':'');
    $('detail').querySelector('p').textContent=room.info+(room.shared?' The three areas together measure approximately '+room.shared.size+' m.':'');
  }
  update();
}
const labels=PLAN.rooms.map(room=>{
  const b=document.createElement('button');
  b.className='room '+room.id+(room.size||room.shared||room.subtitle?'':' minor');
  b.textContent=room.name;
  const small=document.createElement('small');small.textContent=room.subtitle||(room.size?room.size+' m':'');
  if(room.subtitle){small.lang='he';small.dir='rtl'}b.appendChild(small);
  b.onclick=()=>{if(!moved)select(state.selected===room?null:room)};
  $('labels').appendChild(b);
  const row=document.createElement('button');row.textContent=room.name;
  const dim=document.createElement('span');dim.textContent=room.size?room.size+' m':room.subtitle||(room.shared?'Open plan':'See notes');row.appendChild(dim);
  row.onclick=()=>{dialog.close();reset(true);select(room)};
  $('schedule').appendChild(row);
  return {room,b,small};
});
function render(){
  frame=0;const {project,k}=scene.draw(state);
  mark('top',state.top);mark('orbit',!state.top);mark('labelsBtn',state.labels);
  mark('dimensions',state.dimensions);mark('cut',state.cut&&!state.top);
  $('cut').disabled=state.top;
  $('plus').disabled=state.zoom>=6;$('minus').disabled=state.zoom<=.55;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const compact=w<740;
  const occupied=[];
  const [ex,ey]=project(PLAN.point(920,115),state.top?0:state.cut?72:PLAN.wallHeight);
  const alpha=state.angle*Math.PI/180;
  const vx=Math.sin(alpha),vy=-Math.cos(alpha)*Math.sin(state.pitch*Math.PI/180);
  const dir=Math.atan2(vy,vx)+Math.PI/2;
  const marker=$('entry');
  marker.hidden=!state.labels||(!state.top&&vy>-.18&&!portrait())||(!state.top&&portrait()&&vx>0);
  marker.style.left=ex+vx*30/Math.hypot(vx,vy)+'px';
  marker.style.top=ey+vy*30/Math.hypot(vx,vy)+'px';
  marker.style.transform='translate(-50%,-50%) rotate('+dir+'rad)';
  marker.firstElementChild.style.transform='rotate(0)';
  if(state.top&&portrait())marker.style.transform='translate(-50%,-50%) rotate(-90deg)';
  const ordered=labels.slice().sort((a,b)=>Number(b.room===state.selected)-Number(a.room===state.selected));
  for(const {room,b,small} of ordered){
    const [x,y]=project(room.anchor,state.top?0:state.cut?37:PLAN.wallHeight/2);
    b.hidden=(!state.labels&&(!state.dimensions||!room.size))||x<0||x>w||y<0||y>h;
    if(b.hidden)continue;
    const name=state.labels?room.name:'';
    if(b.firstChild.nodeValue!==name)b.firstChild.nodeValue=name;
    small.hidden=room.subtitle?!state.labels:!state.dimensions||!room.size;
    b.classList.toggle('active',room===state.selected);
    b.style.left=x+'px';b.style.top=y+'px';
    b.style.fontSize=clamp(k*15,compact?10.5:12,room.size||room.shared?15:14)+'px';
    b.classList.toggle('narrow',k<.96||portrait());
    const l=b.offsetWidth/2,t=b.offsetHeight/2;
    // Cull only collisions while orbiting. Notes always include every room.
    if(occupied.some(q=>Math.abs(x-q.x)<l+q.l+3&&Math.abs(y-q.y)<t+q.t+3)){b.hidden=true;continue}
    occupied.push({x,y,l,t});
  }
  const pixels=k/PLAN.unit;
  const m=[.1,.2,.5,1,2,3,5,10,20].filter(v=>pixels*v<=(compact?90:142)).pop()||.1;
  $('distance').textContent=m+' m';document.querySelector('.scale i').style.width=(pixels*m)+'px';
}
function zoom(factor,x=canvas.clientWidth/2,y=canvas.clientHeight/2){
  const old=state.zoom;state.zoom=clamp(old*factor,.55,6);
  const ratio=state.zoom/old;
  state.dx+=(1-ratio)*(x-canvas.clientWidth/2-state.dx);
  state.dy+=(1-ratio)*(y-canvas.clientHeight/2-state.dy);
  update();
}
function orbit(dx,dy){
  state.angle+=dx*.32;state.pitch=clamp(state.pitch+dy*.28,15,89);update();
}
$('orbit').onclick=()=>reset(false);$('top').onclick=()=>reset(true);
$('cut').onclick=()=>{state.cut=!state.cut;update()};
$('dimensions').onclick=()=>{state.dimensions=!state.dimensions;update()};
$('labelsBtn').onclick=()=>{state.labels=!state.labels;update()};
$('notes').onclick=()=>{dialog.showModal();dialog.scrollTop=0};
$('close').onclick=()=>dialog.close();dialog.onclick=e=>{if(e.clientX<dialog.getBoundingClientRect().left)dialog.close()};
$('clear').onclick=()=>select(null);
$('plus').onclick=()=>zoom(1.23);$('minus').onclick=()=>zoom(1/1.23);
$('fit').onclick=()=>{reset();select(null)};
const stage=document.querySelector('main'),pointers=new Map();
let moved=false,pan=false,start;
const onDrawing=e=>e.target===canvas||e.target.closest('.room');
stage.addEventListener('contextmenu',e=>{if(onDrawing(e))e.preventDefault()});
stage.addEventListener('wheel',e=>{
  if(!onDrawing(e))return;e.preventDefault();const r=canvas.getBoundingClientRect();
  zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:1),-160,160)*.002),e.clientX-r.left,e.clientY-r.top);
},{passive:false});
stage.onpointerdown=e=>{
  if(!onDrawing(e))return;
  if(!pointers.size){moved=false;pan=e.shiftKey||e.button!==0||state.top;start=[e.clientX,e.clientY]}
  pointers.set(e.pointerId,[e.clientX,e.clientY]);(e.target.closest('.room')||canvas).setPointerCapture(e.pointerId);
};
stage.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  const dx=e.clientX-prev[0],dy=e.clientY-prev[1];
  if(!moved&&pointers.size===1&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)<3)return;
  moved=true;
  if(pointers.size===2){
    const other=[...pointers.values()].find(p=>p!==prev);
    const dist=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);
    const r=canvas.getBoundingClientRect();
    zoom(dist([e.clientX,e.clientY])/Math.max(1,dist(prev)),(other[0]+prev[0])/2-r.left,(other[1]+prev[1])/2-r.top);
    state.dx+=dx/2;state.dy+=dy/2;
  }else if(pan||e.shiftKey){state.dx+=dx;state.dy+=dy}
  else orbit(dx,dy);
  pointers.set(e.pointerId,[e.clientX,e.clientY]);update();
};
stage.onpointerup=e=>{
  if(!pointers.delete(e.pointerId))return;
  if(!moved&&e.target===canvas){
    const r=canvas.getBoundingClientRect(),[x,z]=scene.inverse(e.clientX-r.left,e.clientY-r.top);
    const room=PLAN.rooms.slice().reverse().find(({bounds:[a,b,c,d]})=>x>a&&x<c&&z>b&&z<d);
    select(room===state.selected?null:room||null);
  }
};
stage.onlostpointercapture=stage.onpointercancel=e=>pointers.delete(e.pointerId);
window.onkeydown=e=>{
  if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return;
  const d={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,24],ArrowDown:[0,-24]}[e.key];
  if(d){
    if(state.top||e.shiftKey){state.dx+=d[0];state.dy-=d[1];update()}else orbit(...d);
  }else if(e.key==='+'||e.key==='=')zoom(1.2);
  else if(e.key==='-')zoom(1/1.2);
  else if(e.key==='0')reset();
  else if(e.key==='Escape')select(null);
  else {moved=false;return}
  e.preventDefault();
};
new ResizeObserver(()=>{if(previousOrientation!==portrait()){previousOrientation=portrait();reset()}else update()}).observe(canvas);
reset();
