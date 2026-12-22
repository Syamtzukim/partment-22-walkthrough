// Destinations are reviewed standing positions, in metres and radians.
const views=[
 ['Entrance',3.83,.985,-.452,-.166],
 ['Living room',3.965,3.498,-1.036,-.166],
 ['Dining area',3.748,3.728,-2.405,-.214],
 ['Kitchen',3.434,2.774,-2.387,-.17],
 ['Balcony',1.535,6.65,.677,-.223],
 ['Hall',5.46,3.441,1.534,-.127],
 ['Bedroom',7.31,4.599,-.446,-.225],
 ['Main bathroom',9.326,4.215,-.516,-.368],
 ['Protected room',11.347,4.693,.393,-.241],
 ['Primary bedroom',14.397,4.697,.81,-.241],
 ['Private bathroom',15.442,3.529,1.776,-.258]
];
// The numbered map locates subjects. Standing positions may look into them
// from across the open room, so they are kept independent of these labels.
const roomMarkers = ['entry','living','dining','kitchen','balcony','hall',
 'bed','bath','safe','primary','privateBath'].map(id=>{
  if(id==='entry')return [3.98,.94];
  return PLAN.rooms.find(room=>room.id===id).anchor.map(n=>n*PLAN.unit);
});
function nearestMarker(x,z){
 let nearest=0,d=Infinity;
 roomMarkers.forEach(([a,b],i)=>{
  const dist=hypot(x-a,z-b);
  if(dist<d){d=dist;nearest=i}
 });
 return nearest;
}
const playerRadius=.172;
function canStand(x,z,r=playerRadius){
 if(!surfaces.some(([a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d))return false;
 for(let i=0;i<solids.length;i++){
  const [a,b,c,d]=solids[i];
  if(x<a-r||x>c+r||z<b-r||z>d+r)continue;
  if((x-clamp(x,a,c))**2+(z-clamp(z,b,d))**2<r*r)return false;
 }
 return true;
}
function movePlayer(cam,dx,dz){
 const steps=max(1,Math.ceil(hypot(dx,dz)/.036));
 for(let i=0;i<steps;i++){
  if(canStand(cam.x+dx/steps,cam.z))cam.x+=dx/steps;
  if(canStand(cam.x,cam.z+dz/steps))cam.z+=dz/steps;
 }
}
function roomName(x,z){
 if(x<4.915){
  if(z>6.02)return 'Balcony';
  if(z>3.165)return 'Living room';
  if(z>1.67)return 'Dining area';
  return x>3.62?'Entrance':'Kitchen';
 }
 if(z<4.04)return x>15.135?'Private bathroom':x>12.59?'Bedroom entrance':'Hall';
 return x<7.965?'Bedroom':x<10.514?'Main bathroom':x<13.806?'Protected room':'Primary bedroom';
}
function assemble(){
 shell();corridor();kitchen();lounge();bedrooms();bathRooms();balcony();
 // Exclude exterior edges, balcony planters and small immovable objects.
 block(4.311,7.965,.4,.4);block(.711,8.001,.25,.25);block(1.56,8.128,1.033,.186);
 block(.497,6.113,1.624,.07);
}
