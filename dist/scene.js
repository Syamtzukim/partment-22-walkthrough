/* Orthographic, right-handed plan viewer. Rectangular solids have explicit
   elevations. Sorting by separating planes keeps near surfaces in front at
   every azimuth. No network, framework, GPU or animation loop is needed. */
function makeScene(canvas, plan) {
  const ctx=canvas.getContext('2d'), {walls,floors,windows,doors,rails,unit}=plan;
  const rad=Math.PI/180;
  let W,H,k,ox,oy,C,S,T,U,dpr,mode,cut;
  const rot=([x,z],y=0)=>[C*x-S*z,(S*x+C*z)*T-y*U];
  function project(p,y=0){const [x,z]=rot(p,y); return [ox+k*x,oy+k*z]}
  function inverse(x,y){x=(x-ox)/k; y=(y-oy)/(k*T); return [C*x+S*y,C*y-S*x]}
  const corners=([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]];
  const ring=(r,y)=>corners(r).map(p=>project(p,y));
  function path(points,close=true){
    ctx.moveTo(...points[0]); for(const p of points.slice(1))ctx.lineTo(...p);
    if(close)ctx.closePath();
  }
  function shape(points,fill,stroke,width=1){
    ctx.beginPath(); path(points,!!fill);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  function surface(r,h,color,border=color,width=.42){shape(ring(r,h),color,border,width)}
  function clipSlab(){
    ctx.beginPath(); floors.forEach(f=>path(ring(f.bounds,0))); ctx.clip();
  }
  function ground(selected){
    // Draw the shadow as one continuous outline to avoid seams at returns.
    const slab=floors.filter(f=>f.kind==='base'||f.kind==='terrace');
    ctx.save(); ctx.beginPath(); slab.forEach(f=>path(ring(f.bounds,-11)));
    ctx.shadowOffsetX=3*dpr;ctx.shadowOffsetY=(mode?4:10)*dpr;
    ctx.shadowColor='#1d363b39';ctx.shadowBlur=(mode?12:23)*dpr;
    ctx.fillStyle='#a5aba9';ctx.fill();ctx.shadowBlur=5*dpr;ctx.shadowOffsetY=2*dpr;ctx.fill();ctx.restore();
    if(!mode){
      for (const f of slab) {
        const r=f.bounds,low=ring(r,-11),high=ring(r,0);
        for(let i=0;i<4;i++){const j=(i+1)%4;shape([low[i],low[j],high[j],high[i]],i%2?'#a6afae':'#c4c9c5','#aeb6b4',.5)}
      }
    }
    const tones={base:'#f3eee5',terrace:'#e7d9c1',wet:'#dfeaed'};
    floors.forEach(f=>surface(f.bounds,0,tones[f.kind],tones[f.kind],1.15));
    if(selected){
      if(selected.id==='laundry')shape(ring(selected.bounds,0),'#f3c39c42','#cd663c',1.5);
      else surface(selected.bounds,0,'#f3c39c','#cd663c',1.25);
    }
    ctx.save();clipSlab();
    // A narrow contact shadow clarifies wall positions without material maps.
    if(!mode){
      ctx.save();ctx.beginPath();walls.forEach(r=>path(ring(r,0)));
      ctx.shadowColor='#34343140';ctx.shadowBlur=11*k*dpr;ctx.shadowOffsetY=5*k*dpr;
      ctx.shadowOffsetX=-3*k*dpr;ctx.fillStyle='#8d8b82';ctx.fill();
      ctx.shadowOffsetY=0;ctx.shadowBlur=4*k*dpr;ctx.fill();ctx.restore();
    }
    for(const {hinge:h,closed:c,open:o} of doors){
      const curve=[];
      for(let i=0;i<=24;i++){
        const a=i*Math.PI/48;
        curve.push(project(h.map((v,j)=>v+Math.cos(a)*(c[j]-v)+Math.sin(a)*(o[j]-v)),.2));
      }
      ctx.setLineDash(mode?[]:[3,2]);shape(curve,null,'#87877f',Math.max(.85,k*.9));ctx.setLineDash([]);
      shape([project(h),project(o)],null,'#6b716d',Math.max(1.6,k*2.4));
    }
    ctx.restore();
  }
  const colors={
    plaster:['#424d50','#dddcd4','#c5c9c6'],
    sill:['#eff2ee','#d1d6d3','#bac5c5'],
    metal:['#59777e','#739198','#516b75'],
    glass:['#a4c7cd','#c3dfe3b5','#a9d1d9bc'],
    guard:['#829b9d','#d3e9ee7a','#c0e0e58e'],

  };
  function geometry(){
    const all=[];
    const push=(r,lo,hi,type)=>{if(hi>lo)all.push({r,lo,hi,type})};
    const height=mode?1:cut?72:plan.wallHeight;
    for(const r of walls)push(r,0,height,'plaster');
    // In full-height view lintels complete the door and window openings.
    if(!mode&&!cut){
      for(const r of [[888,952,115,129],[683,736,380,386],[567,619,380,386],[435,490,380,393],[363,370,323,374],[193,200,329,375]])
        push(plan.rect(...r),2.1/unit,height,'plaster');
    }
    function glazing(bounds,kind){
      const [a,b,c,d]=bounds;
      const along=c-a>d-b, length=along?c-a:d-b,thick=along?d-b:c-a;
      const section=(i,j,w=thick,offset=0)=>along?
        [a+i,(b+d-w)/2+offset,a+j,(b+d+w)/2+offset]:
        [(a+c-w)/2+offset,b+i,(a+c+w)/2+offset,b+j];
      const guard=kind==='guard',slide=kind==='slider',screen=kind==='screen';
      const sill=slide||guard||screen?0:kind==='bath'?82:60;
      const head=guard?70:slide?150:142;
      const n=guard?Math.ceil(length/100):slide?3:kind==='protected'?1:2;
      if(mode){
        surface(bounds,0,guard?'#b3c5c3':'#d3e9ed','#56777f',1);
        if(!guard)surface(section(0,length,1.6),0,'#73959b');
        for(let j=1;j<n;j++)surface(section(j*length/n-1,j*length/n+1),0,'#57757d');
        return;
      }
      // In section, retain a small strip of glazing over each sill for clarity.
      const low=cut?Math.min(39,sill):sill,high=cut?Math.min(height,head):head;
      if(low){push(bounds,0,low-3,'sill');push(section(0,length,thick+2),low-3,low,'sill')}
      if(!guard&&!screen)push(bounds,head,height,'plaster');
      if(screen){
        for(let i=0;i<length;i+=8)push(section(i,i+2,3),0,height,'metal');
        push(section(0,length,4),height-2,height,'metal');return;
      }
      const w=guard?2:4;
      push(section(0,length,w),low,low+2,'metal');
      push(section(0,length,w),high-2,high,'metal');
      for(let j=0;j<=n;j++){
        const pos=length*j/n,edge=guard?.8:1.5;
        push(section(Math.max(0,pos-edge),Math.min(length,pos+edge),w),low+2,high-2,'metal');
        if(j<n)push(section(pos+edge,(j+1)*length/n-edge,1),low+2,high-2,guard?'guard':'glass');
      }
    }
    windows.forEach(w=>glazing(w.bounds,w.kind));rails.forEach(r=>glazing(r,'guard'));
    // Schematic clotheslines visible from above and through the external screen.
    for(const r of plan.dryingLines) {
      if(mode) surface(r,0,'#648987');
      else push(r,Math.min(112,height-5),Math.min(113,height-4),'metal');
    }
    return all;
  }
  function paintBox({r,lo,hi,type}){
    const [top,front,end]=colors[type],base=ring(r,lo),cap=ring(r,hi);
    if(!mode){
      for(const i of [C>=0?2:0,S>=0?1:3]){
        const j=(i+1)%4;
        const shade=i%2?end:front;
        const g=ctx.createLinearGradient(...base[i],...cap[i]); g.addColorStop(0,shade);
        g.addColorStop(1,type==='plaster'?(i%2?'#d7dbd9':'#f9f8f3'):shade);
        shape([base[i],base[j],cap[j],cap[i]],g,type==='plaster'?'#60645f24':null,.55);
      }
    }
    surface(r,hi,top,top,type==='plaster'?.62:.35);
  }
  function paintSolids(boxes){
    if(mode){boxes.forEach(paintBox);return}
    const order=boxes.map(()=>[]),seen=new Set();
    // A separating plane determines the order for any pair whose projections
    // overlap. Pairs separated in opposite directions cannot occlude each other.
    const spans=boxes.map(({r:[x,z,X,Z],lo,hi})=>[
      S>=0?x:-X,C>=0?z:-Z,lo,S>=0?X:-x,C>=0?Z:-z,hi]);
    for(let i=0;i<boxes.length;i++)for(let j=0;j<i;j++){
      let a=false,b=false;const p=spans[i],q=spans[j];
      for(let l=0;l<3;l++){if(p[l+3]<=q[l])a=true;if(q[l+3]<=p[l])b=true}
      if(a!==b)order[a?j:i].push(a?i:j);
    }
    function visit(i){if(seen.has(i))return;seen.add(i);order[i].forEach(visit);paintBox(boxes[i])}
    boxes.forEach((_,i)=>visit(i));
  }
  function draw(state){
    W=canvas.clientWidth; H=canvas.clientHeight;dpr=Math.min(2.5,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
      canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    ctx.lineJoin='round';mode=state.top;cut=state.cut;
    const angle=state.angle*rad,pitch=state.pitch*rad;
    C=Math.cos(angle);S=Math.sin(angle);T=Math.sin(pitch);U=Math.cos(pitch);
    const ext=floors.flatMap(f=>corners(f.bounds).flatMap(p=>[rot(p,-11),rot(p,mode?0:cut?72:plan.wallHeight)]));
    const xs=ext.map(p=>p[0]),ys=ext.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const mobile=W<680,side=mobile?14:Math.min(127,W*.072),pad=mobile?84:76;
    k=Math.max(.04,Math.min((W-side*2)/(x1-x0),(H-pad*2)/(y1-y0)))*state.zoom;
    ox=(W-k*(x0+x1))/2+state.dx; oy=(H-k*(y0+y1))/2+state.dy+(mobile?0:4);
    ground(state.selected);paintSolids(geometry());
    return {project,inverse,k};
  }
  return {draw,project,inverse};
}
