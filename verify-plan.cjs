/* Run with node verify-plan.cjs. No packages required. */
const fs = require('node:fs');
const assert = require('node:assert/strict');
const load = (file, expression) => Function(fs.readFileSync('dist/'+file,'utf8')+'\nreturn '+expression)();
const plan = load('plan.js','PLAN');
const makeScene = load('scene.js','makeScene');
const width=1200, length=width*600;
const cells = new Uint8Array(length);
function stamp([x,z,X,Z], value){
  assert(x<X && z<Z && x>=0 && z>=0 && X<=width && Z<=600);
  for(let j=z;j<Z;j++) cells.fill(value,j*width+x,j*width+X);
}
for (const f of plan.floors)stamp(f.bounds,1);
for (const r of plan.walls)stamp(r,0);
for (const g of plan.windows)if(g.kind!=='slider')stamp(g.bounds,0);
const index=([x,z])=>z*width+x;
const start=index(plan.point(920,121));
assert.equal(cells[start],1);
const stack=[start];
while(stack.length) {
  const i=stack.pop();
  if(cells[i]!==1)continue;
  cells[i]=2;
  stack.push(i-1,i+1,i-width,i+width);
}
assert.equal(plan.ceilingMetres,2.8);
assert.equal(plan.wallHeight*plan.unit,2.8);
const room=id=>plan.rooms.find(r=>r.id===id);
assert(room('kitchen').anchor[1]<room('dining').anchor[1]&&room('dining').anchor[1]<room('living').anchor[1]);
assert.equal(plan.rooms.filter(r=>r.name.includes('bathroom')).length,2);
assert.equal(room('laundry').subtitle,'מסתור כביסה');
assert.equal(room('bedEntry').name,'Bedroom entrance');
for(const r of [...plan.rooms,plan.openPlan]){
  if(r.id==='laundry')continue;
  if(r.anchor)
  assert.equal(cells[index(r.anchor)],2,r.name+' unreachable from entry');
  if(!r.size)continue;
  const [a,b,c,d]=r.bounds, [w,h]=r.size.split(' × ').map(Number);
  assert(Math.abs(w-(c-a)*plan.unit)<.03 && Math.abs(h-(d-b)*plan.unit)<.03,r.name+' scale');
}
assert.equal(cells[index(plan.point(590,580))],0,'laundry recess should be outside');
console.log('11 indoor and balcony zones connected. Drying recess remains exterior. Open-plan order, two bathrooms and 2.80 m height checked.');
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})}, {get(target,key){return target[key]||(()=>{})}});
global.window={devicePixelRatio:2};
const canvas={clientWidth:1360,clientHeight:740,getContext:()=>ctx};
const scene=makeScene(canvas,plan);
let count=0;
for(const angle of [0,15,60,90,125,180,245,270,315,345]){
  for(const pitch of [15,55,89,90])for(const cut of [true,false]){
    const {project,inverse}=scene.draw({angle,pitch,cut,top:pitch===90,zoom:1,dx:0,dy:0});
    for(const room of plan.rooms){
      const p=project(room.anchor);
      assert(p[0]>0&&p[0]<canvas.clientWidth&&p[1]>0&&p[1]<canvas.clientHeight);
      const q=inverse(...p);
      assert(Math.hypot(q[0]-room.anchor[0],q[1]-room.anchor[1])<1e-8);
    }
    count++;
  }
}
console.log(count+' camera and floor hit-test checks passed.');
