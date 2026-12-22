// Reusable joinery, textiles and accessories. Local +Z points into the room.
function wardrobe(x,z,w,d,n,angle){
 group(x,0,z,angle,()=>{
   box(smoke,w/2,1.38,d*.47,w,2.76,d*.93);block(w/2,d/2,w,d);
   for(let i=0;i<n;i++){
    const s=w/n;
    box(i%4<2?walnut:mat('c7b8a6',5),s*(i+.5),1.41,d-.015,s-.005,2.72,.03,.004);
    const tx=s*(i+.5)+(i%2?-1:1)*(s*.5-.055);
    box(bronze,tx,1.1,d+.019,.011,.69,.035,.004);
   }
 });
}
function art(x,y,z,w,h,angle,style=0){
 group(x,y,z,angle,()=>{
  box(smoke,0,0,0,w,h,.036,.005);
  box(trim,0,0,.02,w-.03,h-.03,.008);
  box(mat('ffffff',13+style),0,0,.026,w-.08,h-.08,.006);
 });
}
function books(x,y,z,n=3,angle=0){
 const covers=[smoke,trim,mat('7f7463'),mat('a88062')];
 for(let i=0;i<n;i++){
   group(x,y+.037*i,z,angle+.17*rand(),()=>{
    const w=.245+rand()*.069;
    box(trim,0,.018,0,w,.031,.18,.004);
    box(covers[i%4],0,.035,0,w+.005,.004,.188);
    box(covers[i%4],0,.017,.091,w+.005,.035,.007,.003);
    box(brass,0,.018,.095,.086,.003,.001);
   });
 }
}
function pot(x,y,z,s,m=stone){
 lathe(m,x,y,z,[[0,0],[.6,.005],[.72,.06],[.96,.66],[1,.96],[.92,1.29],[.59,1.69],[.57,1.86],[.51,1.86],[.48,1.74],[.48,1.23],[0,1.2]].map(([r,h])=>[r*s,h*s]),36);
}
function plant(x,y,z,size,tall=false,red=false){
 const bark=mat('65412c'),leafs=(red?['813628','ae4e2c','6c2d21','c27c40']:['40512a','68713c','819051','586335']).map(c=>mat(c));
 const base=size*(tall?.33:.29),trunk=[x,y+base,z];
 if(tall){
  disk(stone,x,y,z,.113*size,base,.154*size);
  disk(smoke,x,y+base,z,.142*size,.007);
 }else pot(x,y,z,.104*size,red?mat('6b3c28',5):stone);
 if(tall)rod(bark,trunk,[x+.028,y+size*.77,z],size*.013,size*.006);
 for(let b=0;b<(tall?25:12);b++){
  const a=b*2.4+rand(),dist=(.07+.19*rand())*size,high=size*(.61+.41*rand());
  const o=tall?[x+.02,y+high*.64,z]:[x,y+.183*size,z],end=[x+cos(a)*dist,y+high,z+sin(a)*dist];
  const mid=plus(mul(plus(o,end),.5),[cos(a)*size*.055,0,sin(a)*size*.055]);
  rod(bark,o,mid,size*.004,size*.003,5);rod(bark,mid,end,size*.003,size*.0011,5);
  for(let j=0;j<(tall?17:10);j++){
    const t=rand(),p=plus(mid,mul(sub(end,mid),t)),A=a+j*2.4,L=size*(.043+.069*rand()),rise=rand()-.26;
    const off=mul([cos(A),rise,sin(A)],L),span=mul([-sin(A),0,cos(A)],L*(red?.34:.22));
    fabric(leafs[(rand()*4)|0],2,4,(u,v)=>plus(plus(p,mul(off,v)),plus(mul(span,(u*2-1)*sin(v*PI)),[0,L*(.19*sin(v*PI)-.10*abs(u-.5)),0])),.04,.12);
  }
 }
}
function rug(x,z,w,d,tone=carpet){
 box(tone,x,.009,z,w,.018,d,.008);
 for(let s of [-1,1]){
  box(biscuit,x+s*(w/2-.026),.018,z,.005,.001,d-.04);
  box(biscuit,x,.018,z+s*(d/2-.026),w-.04,.001,.005);
 }
}
// Two slightly crumpled, domed surfaces meet at an inset welt.
function cushion(m,x,y,z,w,h,thick,lean=0,turn=0,twist=0){
 group(x,y,z,turn,()=>tilt(0,0,0,lean,()=>roll(0,0,0,twist,()=>{
  function shape(u,v,s){
   const a=2*u-1,b=2*v-1,f=max(0,(1-a*a)*(1-b*b));
   let pleats=.011*(sin(a*21+b*1.8)*pow(abs(b),6)+sin(b*17-a*2)*pow(abs(a),6));
   return [w*.5*a*(1-.058*b*b),h*.5*b*(1-.063*a*a),s*(.003+thick*.5*pow(f,.45))+pleats];
  }
  for(let s of [-1,1])fabric(m,20,18,(u,v)=>shape(u,v,s),w,h,-s);
  const path=[];for(let i=0;i<=48;i++){const t=i/12;path.push(shape(clamp(min(t,3-t),0,1),clamp(min(t-1,4-t),0,1),0))}
  tube(m,path,.004,5);
 })));
}
function chair(x,y,z,a,seat=leather){
 group(x,y,z,a,()=>{
  for(let i of [-1,1])for(let j of [-1,1]){
   rod(smoke,[i*.215,.014,j*.208],[i*.176,.438,j*.161],.014,.027);
   disk(bronze,i*.215,0,j*.208,.015,.03);
  }
  box(smoke,0,.421,0,.47,.048,.45,.022);
  box(seat,0,.47,.012,.49,.097,.465,.045,4);
  // Curved upholstered shell with a rolled perimeter.
  const back=(u,v,r)=>{
   const a=(u-.5)*2.48;
   return [sin(a)*(.255+r),.486+v*(.351-.075*pow(abs(u*2-1),4)),.015-cos(a)*(.235+r)-.045*v];
  };
  for(let s of [-1,1])fabric(seat,22,5,(u,v)=>back(u,v,.02*s),.59,.34,-s);
  for(let j of [0,1]){
    tube(seat,Array.from({length:23},(_,i)=>back(i/22,j,0)),.0205);
    for(let t of [0,1])ball(seat,...back(j,t,0),.0208,.0208,.0208,10);
    tube(seat,Array.from({length:7},(_,i)=>back(j,i/6,0)),.0205);
  }
  block(0,0,.44,.43);
 });
}
function pendant(x,y,z,w){
 for(let s of [-1,1])rod(dark,[x+s*w*.32,2.797,z],[x+s*w*.32,y,z],.004);
 box(bronze,x,2.782,z,w*.73,.035,.088,.007);
 box(bronze,x,y,z,w,.066,.059,.012);box(light,x,y-.033,z,w-.02,.006,.049,.002);
 lamp(x,y-.08,z,.76,1.57);
}
function lampTable(x,y,z){
 lathe(bronze,x,y,z,[[0,0],[.091,0],[.093,.012],[.041,.126],[.029,.212],[.028,.25],[0,.25]]);
 lathe(brass,x,y,z,[[0,.25],[.157,.25],[.163,.257],[.147,.315],[.106,.35],[.047,.376],[0,.379]]);
 disk(light,x,y+.245,z,.143,.009);
 lamp(x,y+.228,z,.34,.85);
}
function lounge(){
 rug(2.28,4.51,2.89,2.34);
 // Sofa runs down the west wall and faces the media wall.
 group(.80,0,4.457,PI/2,()=>{
   block(0,0,2.48,.964);
   box(smoke,0,.087,0,2.25,.152,.808,.042);
   box(biscuit,0,.205,0,2.48,.25,.964,.102,4);
   box(cloth,0,.531,-.363,2.46,.71,.26,.108,4);
   for(let i of [-1,1]){
     box(cloth,i*1.129,.44,.03,.235,.537,.915,.101,5);
     box(cloth,i*.501,.388,.119,.994,.20,.828,.078,5);
     tilt(i*.503,.703,-.167,-.143,()=>box(cloth,0,0,0,.992,.592,.246,.104,5));
   }
   cushion(rust,-.756,.675,.079,.47,.48,.188,-.28,.32,-.15);
   cushion(biscuit,-.424,.625,.175,.39,.37,.179,-.32,.13,.26);
   cushion(mat('a48b72',3),.715,.68,.089,.5,.48,.206,-.26,-.34,.13);
   fabric(mat('ba9d83',3),24,36,(u,v)=>{
     const a=(u-.5)*.49+.55,t=v*1.57,b=.009*cos(u*28+v*3)+.007*sin(u*48);
     return [a+.016*sin(5*v),t<.44?.516+b+.37*pow(1-t/.44,2):t<.96?.516+b:.516-.41*min(1,(t-.96)/.45)+b,t<.96?t-.376:.584+.057*sin((t-.96)*4)+b];
   },.5,1.57);
   for(let j=0;j<37;j++){
    const s=j/36,t=s*.49+.305;
    rod(biscuit,[t,.109,.62],[t+.005*sin(j),.059+.015*cos(22*s),.633],.0035,.0025,5);
   }
 });
 art(.239,1.624,4.48,1.42,.873,PI/2,0);
 // Brushed bronze drum table with an inset rim, books and sculpted bowl.
 lathe(bronze,2.28,.02,4.52,[[0,0],[.435,0],[.44,.025],[.49,.04],[.496,.05],[.496,.318],[.489,.332],[.474,.333],[.47,.32],[0,.32]],64);
 disk(mat('8d6950',0,.35,.64),2.28,.341,4.52,.473,.009);
 block(2.28,4.52,.82,.82);
 books(2.21,.351,4.363,2,.18);
 lathe(smoke,2.32,.35,4.705,[[0,0],[.064,0],[.118,.044],[.136,.079],[.128,.079],[.089,.039],[0,.022]]);
 // Media joinery and bronze shadow gap lighting.
 box(smoke,4.835,1.4,4.966,.079,2.798,1.91);
 for(let j=0;j<55;j++)box(walnut,4.767,1.4,4.037+j*.0345,.052,2.797,.024,.004,1);
 box(light,4.72,2.759,4.967,.012,.021,1.88);
 for(let z of [4.29,4.98,5.67])lamp(4.652,2.655,z,.27,1.02);
 box(smoke,4.592,.383,4.96,.365,.266,1.85,.014);block(4.592,4.96,.368,1.85);
 for(let j=0;j<3;j++)box(walnut,4.399,.383,4.346+.614*j,.028,.251,.609,.007);
 box(light,4.584,.239,4.96,.027,.009,1.75);lamp(4.59,.17,4.93,.14,.81);
 box(black,4.69,1.351,4.994,.072,.831,1.472,.023,3);
 box(screen,4.652,1.351,4.994,.009,.80,1.445,.004);
 box(dark,4.5,.55,4.984,.073,.06,.823,.023);
 lampTable(4.565,.517,4.261);pot(4.536,.517,5.642,.088,smoke);
 // Dining on the kitchen side of the circulation route.
 group(2.025,0,2.427,0,()=>{
  lathe(smoke,0,0,0,[[0,0],[.331,.002],[.351,.038],[.246,.627],[.289,.697],[0,.7]],48,.72);
  disk(bronze,0,.025,0,.355,.025,.35,.73);
  lathe(marble,0,0,0,[[0,.699],[.776,.699],[.801,.717],[.804,.736],[.797,.749],[.784,.75],[0,.75]],72,.542);
  block(0,0,1.52,.79);
  for(let i of [-1,1])for(let j of [-1,1])chair(i*.353,0,j*.583,j>0?PI+i*.076:-i*.076);
  plant(-.19,.751,0,.627,false,true);
  lathe(bronze,.128,.75,-.108,[[0,0],[.074,0],[.126,.047],[.129,.064],[.124,.066],[.095,.035],[0,.018]]);
  for(const [x,y,z] of [[.076,.815,-.106],[.148,.811,-.148],[.165,.822,-.072]])ball(mat('776d2b',5,.32),x,y,z,.043,.04,.043);
  books(.349,.752,.032,1,-.12);pendant(0,1.698,0,1.27);
 });
}
