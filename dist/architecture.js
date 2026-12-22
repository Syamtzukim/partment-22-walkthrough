// The shell, window openings and lintels come from the approved Phase 1 trace.
function shell(){
 const H=PLAN.ceilingMetres,rect=PLAN.rect;
 for(const f of PLAN.floors){
  const r=f.bounds.map(v=>v*PLAN.unit);
  if(f.kind==='wet'){
    panel(mat('f4eee7',4,.34),...r,0,.002);
    continue;
  }
  const balcony=f.kind==='terrace';
  surfaces.push(r);panel(balcony?stone:tile,...r,-.14,0);
  if(!balcony)panel(ceil,...r,H,H+.12);
 }
 for(const r of PLAN.walls){
  archBox(r);
  const [x,z,X,Z]=r.map(v=>v*PLAN.unit);
  box(mat('cfc3b4'),(x+X)/2,.039,(z+Z)/2,X-x+.015,.078,Z-z+.015,.003,1);
 }
 // The front door stays closed. The five inside doors are held open.
 const lintels=[[888,952,115,129],[683,736,380,386],[567,619,380,386],[435,490,380,393],[363,370,323,374],[193,200,329,375]];
 lintels.forEach((q,i)=>{
  const r=rect(...q);archBox(r,wall,2.1,H,false);
  let [x,z,X,Z]=r.map(v=>v*PLAN.unit),parallel=X-x>Z-z;
  let w=max(X-x,Z-z),d=min(X-x,Z-z);
  group((x+X)/2,0,(z+Z)/2,parallel?0:PI/2,()=>{
    for(let s of [-1,1])box(smoke,s*(w/2-.003),1.05,0,.035,2.1,d+.025,.003);
    box(smoke,0,2.09,0,w+.03,.04,d+.025,.003);
    if(!i){
      box(walnut,0,1.045,0,w,2.09,.066,.005);block(0,0,w,.08);
      rod(brass,[-.32,.83,.072],[-.32,1.43,.072],.014);
      for(let y of [.86,1.4])rod(brass,[-.32,y,.03],[-.32,y,.074],.009);
      box(dark,.335,1.51,.036,.027,.027,.018,.006);
    }
  });
  if(!i)return;
  const {hinge,open}=PLAN.doors[i],p=hinge.map(v=>v*PLAN.unit),vec=sub(open,hinge);
  const angle=Math.atan2(-vec[1],vec[0]);
  group(p[0],0,p[1],angle,()=>{
    const s=[0,-1,-1,1,-1,-1][i];
    const leaf=i===3?trim:mat('dbd1c5',5);
    box(leaf,w/2,1.046,s*.026,w-.026,2.065,.043,.005);
    block(w/2,s*.026,w-.026,.043);
    for(const j of [-1,1]){
     const t=s*.026+j*.025;
     rod(bronze,[w-.107,1.025,t],[w-.107,1.025,t+j*.052],.013);
     rod(bronze,[w-.107,1.025,t+j*.052],[w-.217,1.025,t+j*.052],.012);
    }
  });
 });
 PLAN.windows.forEach(({kind,bounds})=>{
  let [x,z,X,Z]=bounds.map(v=>v*PLAN.unit),cx=(x+X)/2,cz=(z+Z)/2,w=X-x;
  if(kind==='screen'){
   for(let i=0;i<=28;i++)box(dark,x+w*i/28,1.4,cz,.018,H,.073);
   return;
  }
  const sliding=kind==='slider',sill=sliding?0:kind==='bath'?1.23:.9,high=sliding?2.25:2.13;
  if(sill){
   archBox(bounds,wall,0,sill);box(marble,cx,sill,cz,w,.035,Z-z+.07,.005);
  }
  archBox(bounds,wall,high,H,false);
  const h=high-sill,mid=(high+sill)/2;
  for(let y of [sill+.015,high-.018])box(dark,cx,y,cz,w,.034,.073,.004);
  const count=sliding?3:kind==='protected'?1:2;
  for(let i=0;i<=count;i++){
   if(sliding&&i===2)continue;
   box(dark,x+w*i/count,mid,cz,.037,h,.058,.003);
  }
  if(sliding){
   // Open centre panel and stack it on the left to permit passage.
   for(let i of [0,2]){
    const px=x+w*(i+.5)/count;
    box(glass,px,mid,cz,w/3,h,.007);
    block(px,cz,w/3,.045);
   }
   box(dark,x+w*2/3,mid,cz,.035,h,.055,.004);
   rod(bronze,[x+w/3-.042,.83,cz-.045],[x+w/3-.042,1.17,cz-.045],.013);
  }else box(glass,cx,mid,cz,w,h,.009);
  if(kind!=='bath'){
    drape(x-.14,z-.10,sliding?.53:.32);
    drape(X-.23,z-.10,sliding?.44:.35);
    box(trim,cx,2.76,z-.105,w+.58,.07,.17,.01);
  }
 });
 for(const r of PLAN.dryingLines)archBox(r,inox,1.52,1.533,false);
 for(const r of PLAN.rails){
  const [x,z,X,Z]=r.map(v=>v*PLAN.unit);
  box(glass,(x+X)/2,.55,(z+Z)/2,X-x,1.1,Z-z);
  box(dark,(x+X)/2,1.105,(z+Z)/2,X-x,.027,Z-z,.006);
  box(dark,(x+X)/2,.035,(z+Z)/2,X-x,.07,Z-z);
  solids.push([x,z,X,Z]);
 }
 // Close out the narrow balcony edge beside the return.
 block(.15,6.14,.35,.25);
 // Recessed ceiling fixtures.
 for(const [x,z] of [[1.15,1.16],[2.55,1.16],[3.9,1.16],[4.12,3.38],[4.12,4.94],[1.2,3.56],[1.2,5.06],[6.6,3.42],[8.9,3.42],[11.38,3.12],[13.99,3.23],[6.43,5.45],[8.69,5],[9.79,5.7],[12,5.46],[14.45,5.08],[14.45,6.5],[16,3.15]]){
   disk(dark,x,2.786,z,.055,.014);disk(light,x,2.784,z,.038,.005);
   lamp(x,2.67,z,.44,2.55);
 }
 // Recessed ceiling downlights and wall controls in the hall.
 for(const [x,z] of [[7,3.965],[8.68,3.965],[11.7,3.965],[4.65,.225],[14.92,3.964]]){
  box(trim,x,1.13,z,.102,.088,.016,.005);box(white,x,1.13,z-.011,.075,.061,.012,.004);
 }
}
function drape(x,z,w){
 const sheer=mat('f7efe1',12,.83);
 for(let j=0;j<2;j++)fabric(sheer,52,15,(s,t)=>{
   const a=TAU*(5.5*s+.03*sin(8*t+6*s)+.35*j);
   return [x+s*w+.037*(s-.5)*(1-t),.024+2.72*t+.012*cos(a)*(1-t),z-.062*j+.044*cos(a)+.012*sin(13*s+t*6)];
 },w,2.72,-1);
}
function corridor(){
 // Wardrobe on the back wall by the bedroom entrance.
 wardrobe(12.74,2.27,2.27,.55,4,0);
 art(10.87,1.56,2.28,1.39,.89,0,2);
 art(7.6,1.57,2.887,.96,.81,0,0);
 for(let x of [6.6,8.9,11.38]){
  box(light,x,2.73,x>10?2.30:2.9,1.5,.012,.012);
 }
}
