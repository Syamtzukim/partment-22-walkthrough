const fs=require('node:fs'),assert=require('node:assert/strict');
const source=['plan','mesh','architecture','objects','rooms','navigation'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n');
const {roomMarkers,nearestMarker,movePlayer,views,verts,indices,clearIndices,canStand,solids,PLAN}=Function(source+';assemble();return {roomMarkers,nearestMarker,movePlayer,views,verts,indices,clearIndices,canStand,solids,PLAN}')();
assert(verts.view().every(Number.isFinite));
assert.equal(verts.length%14,0);
for(const indexes of [indices,clearIndices])assert(indexes.view().every(i=>i>=0&&i<verts.length/14));
console.log(verts.length/14,'vertices,',(indices.length+clearIndices.length)/3,'triangles');
const pitch=.04,W=450,H=225;
const key=(x,z)=>Math.round(z/pitch)*W+Math.round(x/pitch);
const q=[key(views[0][1],views[0][2])],seen=new Set(),visited=new Set();
while(q.length){
 let i=q.pop();if(visited.has(i))continue;visited.add(i);
 const x=(i%W)*pitch,z=Math.floor(i/W)*pitch;
 if(!canStand(x,z))continue;seen.add(i);
 q.push(i-1,i+1,i-W,i+W);
}
for(const [name,x,z] of views){
 console.log(name,canStand(x,z),seen.has(key(x,z)));
 if(!canStand(x,z)||!seen.has(key(x,z)))process.exitCode=1;
}
assert(!canStand(9,7.1));assert(!canStand(15.76,5.93));assert(!canStand(.72,4.314));
assert.equal(PLAN.ceilingMetres,2.8);

assert.equal(roomMarkers.length,views.length);
roomMarkers.forEach(([x,z],i)=>{
 assert.equal(nearestMarker(x,z),i);
 for(const [a,b] of roomMarkers.slice(i+1))assert(Math.hypot(x-a,z-b)>.8);
});
// A single large step cannot tunnel through the front door or furniture.
const player={x:views[0][1],z:views[0][2]};
movePlayer(player,0,-1.5);
assert(player.z>.15);
const check={x:3.55,z:2.43};
assert(canStand(check.x,check.z));
movePlayer(check,-3,0);
assert(check.x>2.78);
console.log('Room markers and continuous collision checks passed.');
