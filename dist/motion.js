/* Original instructional motion diagrams. Coordinates describe visible joints. */
(function(){
'use strict';
const W=360,H=210,ground=190,TAU=2*Math.PI;
const P=(x,y)=>[x,y], mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const pulse=x=>(1-Math.cos(TAU*x))/2;
const hold=x=>x<.2?smooth(x/.2):x<.8?1:smooth((1-x)/.2);
const add=(a,x,y)=>[a[0]+x,a[1]+y];
const color={shirt:'#3e8175',shirtDark:'#255e57',shorts:'#263d49',skin:'#e3ae83',skinFar:'#ba8868',shoe:'#27353e',hair:'#29383e',joint:'#eff7eb'};
function pose(head,sh,hip,arms,legs,opts={}){return {head,sh,hip,arms,legs,...opts}}
function front({head=P(180,32),sh=P(180,55),hip=P(180,111),arms,legs,props=[],hands,feet,shirtScale=1}={}){
 return pose(head,sh,hip,arms||[[P(161,57),P(153,89),P(150,121)],[P(199,57),P(207,89),P(210,121)]],legs||[[P(170,111),P(166,151),P(163,184)],[P(190,111),P(194,151),P(197,184)]],{front:true,props,hands,feet,shirtScale});
}
function side(head,sh,hip,arm,leg,opts={}){
 const offset=(arr,dx,dy)=>arr.map(p=>add(p,dx,dy));
 return pose(head,sh,hip,[opts.farArm||offset(arm,-3,-3),arm],[opts.farLeg||offset(leg,-5,-3),leg],opts);
}
function wall(x=269){return {kind:'wall',x}}
function stool(x=100,y=135,w=50){return {kind:'bench',x,y,w}}
function standingSide(){return side(P(177,32),P(177,56),P(177,111),[P(178,58),P(182,89),P(183,121)],[P(177,111),P(176,150),P(174,184)])}
function squat(a,armsCross=false){
 const ank=P(186,184),shin=36,thigh=42,kneeAngle=.10+.48*a,thighAngle=.08+1.48*a;
 const k=P(ank[0]+shin*Math.sin(kneeAngle),ank[1]-shin*Math.cos(kneeAngle));
 const hip=P(k[0]-thigh*Math.sin(thighAngle),k[1]-thigh*Math.cos(thighAngle));
 const tilt=.06+.44*a,sh=P(hip[0]+53*Math.sin(tilt),hip[1]-53*Math.cos(tilt)),head=add(sh,7*a,-24);
 const arm=armsCross?[sh,add(sh,22,17),add(sh,3,8)]:[sh,add(sh,29,1),add(sh,59,1)];
 return side(head,sh,hip,arm,[hip,k,ank],{farLeg:[add(hip,-5,-2),add(k,-5,-2),P(178,184)],farArm:armsCross?[add(sh,-4,-3),add(sh,14,10),add(sh,-9,4)]:arm.map(p=>add(p,1,-4)),footDir:1,headSide:true});
}
function armsFront(raise,spread=0){return [[P(161,57),P(151-spread,89-raise),P(150-spread,121-raise)],[P(199,57),P(209+spread,89-raise),P(210+spread,121-raise)]]}
function kneeMotion(t,level,type){
 const u=(t*2)%1,leg=Math.floor(t*2)%2,sign=leg===0?-1:1,amp=(level===3?1.12:level===1&&type==='cross'?.73:1);
 const a=(level===4?hold(u):pulse(u))*amp;
 const hp=P(180+sign*3*a,111),left=[P(hp[0]-10,111),P(164,151),P(162,184)],right=[P(hp[0]+10,111),P(196,151),P(198,184)];
 const lifted=leg===0?left:right;
 if(type==='kick'){lifted[1]=mix(lifted[1],P(180+sign*35,128),a);lifted[2]=mix(lifted[2],P(180-sign*2,139),a);}
 else {lifted[1]=mix(lifted[1],P(180+sign*(type==='cross'?3:23),101),a);lifted[2]=mix(lifted[2],P(180+sign*19,143),a);}
 let arms=armsFront(0),props=[];
 if(type==='cross'){
   arms=[[P(161,57),P(140,72),P(158,35)],[P(199,57),P(220,72),P(202,35)]];
   const opp=leg===0?1:0;arms[opp][1]=mix(arms[opp][1],P(180+sign*2,94),a);
 }else if(type==='kick'){
   const opp=leg===0?1:0;arms[opp][1]=mix(arms[opp][1],P(180-sign*11,103),a);arms[opp][2]=mix(arms[opp][2],add(lifted[2],-sign*1,-3),a);
   if(level===1){const sideIdx=leg;arms[sideIdx]=[P(180+sign*19,57),P(180+sign*45,72),P(180+sign*66,88)];props=[wall(180+sign*70)];}
 }else{
   if(level===1){arms=[[P(161,57),P(137,73),P(119,87)],[P(199,57),P(223,73),P(241,87)]];props=[{kind:'rails',x:112},{kind:'rails',x:247}]}
   else arms=[[P(161,57),P(154,75),P(172,88)],[P(199,57),P(206,75),P(188,88)]];
 }
 return front({hip:hp,legs:[left,right],arms,props});
}
function pushup(a,elevated=false){
 const ankle=P(80,elevated?149:182),sh=P(225-9*a,119+47*a),hip=mix(ankle,sh,.54),knee=mix(ankle,hip,.5),head=add(sh,25,-(elevated?3:12-8*a)),wrist=P(225,183);
 const elbow=a<.01?mix(sh,wrist,.5):P(225-34*a,151+8*a);
 return side(head,sh,hip,[sh,elbow,wrist],[hip,knee,ankle],{props:elevated?[stool(48,154,56)]:[],farArm:[add(sh,-4,-4),add(elbow,-5,-3),P(217,183)],farLeg:[add(hip,-4,-3),add(knee,-3,-3),add(ankle,-5,-2)],footDir:1,headSide:true});
}
function bridge(a,level,t){
 const sh=P(110,174),angle=.60*a,hip=P(110+70*Math.cos(angle),174-70*Math.sin(angle)),head=P(84,176),ank=P(254,184),k=P(215+6*a,132-3*a);
 let near=[hip,k,ank],far=[add(hip,0,-3),add(k,-6,-5),P(247,184)];
 if(level===4)far=[hip,P(201,129),P(218,184)];
 if(level===5){
  const raised=t<.5?near:far,amt=pulse(t*2);
  raised[1]=mix(raised[1],add(hip,11,-48),amt);
  raised[2]=mix(raised[2],add(hip,60,-38),amt);
 }
 if(level===6||level===7){
  const d=level===7?P(48,-23):P(14,-48);
  const knee=add(hip,...d);
  near=[hip,knee,add(knee,...(level===7?d:P(46,8)))];
 }
 if(level===8){
  const shoulder=P(107,126),pelvis=P(164+13*a,165-39*a);
  const knee=add(pelvis,16,-47);
  return side(P(84,118),shoulder,pelvis,[shoulder,P(132,137),P(112,114)],
   [pelvis,knee,add(knee,48,8)],{props:[stool(58,137,67)],farLeg:[pelvis,P(225,126),P(227,184)],footDir:1});
 }
 return side(head,sh,hip,[sh,P(140,184),P(170,184)],near,{farLeg:far,farArm:[P(109,171),P(135,180),P(165,180)],footDir:1,headSide:true});
}
function deadbug(t,level){
 const sh=P(104,175),hip=P(177,175),head=P(78,177);
 const a=level===1?hold(t):pulse((t*2)%1),sideSwitch=Math.floor(t*2)%2;
 const arms=[[add(sh,-2,-4),P(102,143),P(102,111)],[sh,P(110,142),P(110,111)]];
 const legs=[[add(hip,0,-4),P(177,125),P(220,125)],[hip,P(185,125),P(227,125)]];
 if(level===1){for(let i=0;i<2;i++){arms[i][1]=mix(P(137,181),arms[i][1],a);arms[i][2]=mix(P(161,184),arms[i][2],a);legs[i][1]=mix(P(215,135),legs[i][1],a);legs[i][2]=mix(P(239,184),legs[i][2],a)}}
 else{
  const leg=legs[sideSwitch],arm=arms[1-sideSwitch];
  if(level!==3){const K=level===2?P(197,135):level===4?P(221,146):P(224,166);const A=level===2?P(223,184):level===4?P(246,167):P(267,level===7?174:162);leg[1]=mix(leg[1],K,a);leg[2]=mix(leg[2],A,a)}
  if(level===3||level===4||level>=6){arm[1]=mix(arm[1],P(78,150),a);arm[2]=mix(arm[2],P(49,169),a)}
 }
 return pose(head,sh,hip,arms,legs,{headSide:true,footDir:1,band:level===8});
}
function cat(a){
 // Fixed hands and knees; thoracic and lumbar curvature change in opposite directions.
 const hip=P(138,115-4*a),sh=P(219,115-5*a),head=P(242-4*a,100+36*a);
 const arm=[sh,P(218,151),P(220,184)],leg=[hip,P(135,184),P(85,184)];
 return side(head,sh,hip,arm,leg,{farArm:[add(sh,-4,-4),P(211,148),P(210,184)],farLeg:[add(hip,-4,-3),P(128,184),P(80,182)],backCurve:23-45*a,footDir:-1,headSide:true,kneeling:true});
}
function calf(t){
 const flip=Math.floor(t*2)%2,a=hold((t*2)%1),hip=P(172+8*a,111),sh=P(178+17*a,56),head=add(sh,4,-24);
 const rear=[hip,P(137,150),P(107,184)],fwd=[hip,P(204+7*a,151),P(215,184)];
 return side(head,sh,hip,[sh,P(226,83),P(261,83)],flip?fwd:rear,{farLeg:flip?rear:fwd,farArm:[add(sh,-2,-3),P(224,78),P(260,78)],props:[wall(270)],footDir:1,headSide:true});
}
function chest(t){
 const a=hold((t*2)%1),sign=Math.floor(t*2)%2===0?1:-1;const arms=armsFront(0),idx=sign===1?1:0;arms[idx]=[P(180+sign*19,57),P(180+sign*50,64),P(180+sign*50,30)];
 let p=front({sh:P(180-sign*8*a,55),head:P(180-sign*8*a,32),arms,props:[wall(180+sign*58)]});return p;
}
function ytw(t){
 const stages=[[[P(161,57),P(141,34),P(121,12)],[P(199,57),P(219,34),P(239,12)]],[[P(161,57),P(130,57),P(99,57)],[P(199,57),P(230,57),P(261,57)]],[[P(161,57),P(136,78),P(129,48)],[P(199,57),P(224,78),P(231,48)]]];
 const index=Math.floor(t*3)%3,k=smooth(Math.max(0,((t*3)%1-.55)/.45));
 return front({arms:stages[index].map((arm,i)=>arm.map((pt,j)=>mix(pt,stages[(index+1)%3][i][j],k)))});
}
const periods={shoulders:3,cat:5,hips:4,ankles:3,knees:4,hug:4,cross:4,kick:4,push:4,squat:4,dead:7,bridge:7,ytw:8,calves:10,chest:10,breathe:7};
// Frontal projection makes hand spacing and lateral weight transfer visible.
function press(a,level,t){
 if(level===1||level===3)return pushup(a,level===3);
 const archer=level===4, diamond=level===2;
 const shift=archer?32*(pulse(t*2))*(t<.5?-1:1):0;
 if(archer)a=pulse(t*2);
 const sh=P(180+shift,120+42*a),hip=P(180+shift*.5,92+20*a);
 const arms=[],legs=[];
 for(const d of [-1,1]){
  const start=add(sh,d*18,0),hand=P(180+d*(diamond?5:archer?55:19),184);
  const elbow=add(start,d*(diamond?4+20*a:9+22*a),31-16*a);
  if(level===6&&d<0)arms.push([start,add(start,-16,-23),hip]);
  else if(level===5&&d<0)arms.push([start,P(132,127+26*a),P(113,153)]);
  else arms.push([start,archer&&shift*d<0?mix(start,hand,.5):elbow,hand]);
  legs.push([add(hip,d*8,0),P(180+d*16,70+10*a),P(180+d*24,47)]);
 }
 return pose(add(sh,0,-18),sh,hip,arms,legs,{front:true,props:level===5?[stool(94,157,36)]:[]});
}
function singleSquat(a,level){
 if(level===1)return squat(a);
 const split=level<=3,assisted=level===2||level===5;
 const p=squat(a*(split?.98:level===4?.91:1.28));
 const {hip,sh}=p;
 const rear=add(hip,-4,-2);
 p.legs[0]=split?[rear,P(145-5*a,145+31*a),P(111,182)]:
  [rear,add(rear,40,-3-8*a),add(rear,76,-6-16*a)];
 if(split){
  p.legs[1][2]=P(204,184);
  p.legs[1][1]=P(193+16*a,150);
 }
 if(level===4)p.props=[stool(124,155,53)];
 if(assisted){
  p.props=[wall(239)];
  p.arms=[-3,1].map(d=>[add(sh,d,0),P(202+d,88+16*a),P(234,92+d)]);
 }
 return p;
}
function raises(t,level){
 const phase=level===4?(Math.floor(t*3)+smooth(((t*3)%1-.72)/.28))/3:t;
 const p=ytw(phase);
 if(level===2){
  p.sh=P(204,68);p.head=P(214,46);
  p.arms=p.arms.map(arm=>arm.map(([x,y])=>P(x+24+(57-y)*.34,68+(y-57)*.8)));
 }
 if(level>=3){
  // Overhead view of the prone position.
  p.prone=true;
  p.legs.forEach(leg=>{leg[2][0]=180+(leg[2][0]-180)*.48});
  if(level===5)p.weights=true;
 }
 return p;
}
function getPose(key,level,t){
 const a=pulse(t);
 switch(key){
  case 'shoulders': {const dx=5*Math.sin(TAU*t),dy=5*Math.cos(TAU*t);const sh=P(180+dx,55+dy);return front({sh,arms:[[add(sh,-19,2),P(153+dx*.7,89+dy),P(150,121+dy)],[add(sh,19,2),P(207+dx*.7,89+dy),P(210,121+dy)]]})}
  case 'cat':return cat(a);
  case 'hips':{const dx=12*Math.sin(TAU*t),dy=3*Math.cos(TAU*t),hp=P(180+dx,111+dy);return front({hip:hp,arms:[[P(161,57),P(147,88),add(hp,-15,-5)],[P(199,57),P(213,88),add(hp,15,-5)]],legs:[[add(hp,-10,0),P(153,151),P(148,184)],[add(hp,10,0),P(207,151),P(212,184)]]})}
  case 'ankles':{const up=12*a;return side(P(163,32-up),P(163,56-up),P(163,111-up),[P(163,56-up),P(203,78),P(234,78)],[P(163,111-up),P(163,151-up*.5),P(163,184-up)],{farLeg:[P(158,111-up),P(158,151-up*.5),P(158,184-up)],props:[{kind:'rail',x:239}],footDir:1,tiptoe:up,headSide:true})}
  case 'knees':return kneeMotion(t,level,'knees');
  case 'hug':return squat(a*(level===1?.55:level===3?1.07:1),true);
  case 'cross':return kneeMotion(t,level,'cross');
  case 'kick':return kneeMotion(t,level,'kick');
  case 'push':return press(a,level,t);
  case 'squat':return singleSquat(a,level);
  case 'dead':return deadbug(t,level);
  case 'bridge':return bridge(level===5?1:level===1||level===3?hold(t):a,level,t);
  case 'ytw':return raises(t,level);
  case 'calves':return calf(t);
  case 'chest':return chest(t);
  case 'breathe':return front({arms:[[P(161,57),P(148,88),P(177,72)],[P(199,57),P(210,100),P(180,111)]],shirtScale:1+a*.09});
  default:return standingSide();
 }
}
function draw(ctx,p,key,t,style="3d"){
 const flat=style==="2d",anatomy=style==="anatomy",real=style==="real";
 ctx.clearRect(0,0,W,H);
 const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,flat?'#fff9e9':real?'#e7e0d6':anatomy?'#f2f4f6':'#f9faf7');bg.addColorStop(.8,flat?'#fff9e9':real?'#d8cfc0':anatomy?'#e2e8ed':'#e9eee9');bg.addColorStop(1,flat?'#f2e7cb':real?'#bdb3a3':anatomy?'#d3dbe4':'#e2e8e2');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const groundY=190;
 const line=(a,b,w,stroke)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineWidth=w;ctx.lineCap='round';ctx.strokeStyle=stroke;ctx.stroke()};
 const ellipse=(a,rx,ry,fill,rot=0)=>{ctx.beginPath();ctx.ellipse(a[0],a[1],rx,ry,rot,0,TAU);ctx.fillStyle=fill;ctx.fill()};
 const unit=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/d,(b[1]-a[1])/d]};
 const normal=(a,b)=>{const u=unit(a,b);return [-u[1],u[0]]};
 const plus=(p,n,s)=>add(p,n[0]*s,n[1]*s);
 const floorExercise=!p.prone&&['push','dead','bridge','cat'].includes(key);
 if(p.prone){
  ctx.fillStyle='#bad6cd';ctx.beginPath();ctx.roundRect(122,3,116,204,12);ctx.fill();
 }
 if(floorExercise){ctx.fillStyle='#b8cfc1';ctx.beginPath();ctx.roundRect(34,184,292,10,5);ctx.fill();ctx.fillStyle='#b0c5ba';ctx.fillRect(42,191,276,2)}
 const shadow=ctx.createRadialGradient(180,groundY,2,180,groundY,110);shadow.addColorStop(0,'rgba(40,70,65,.18)');shadow.addColorStop(1,'rgba(40,70,65,0)');ellipse(P(180,groundY+2),110,floorExercise?7:5,shadow);
 (p.props||[]).forEach(o=>{
   if(o.kind==='wall'){const g=ctx.createLinearGradient(o.x-7,0,o.x+8,0);g.addColorStop(0,'#a8b8b2');g.addColorStop(1,'#dbe4de');ctx.fillStyle=g;ctx.fillRect(o.x-5,24,10,166);line(P(o.x-5,24),P(o.x-5,189),1,'#90a69a')}
   else if(o.kind==='bench'){ctx.fillStyle='#718a83';ctx.fillRect(o.x+4,o.y+5,7,groundY-o.y-5);ctx.fillRect(o.x+o.w-11,o.y+5,7,groundY-o.y-5);ctx.fillStyle='#435d56';ctx.beginPath();ctx.roundRect(o.x,o.y,o.w,7,3);ctx.fill()}
   else {ctx.fillStyle='#8caaa0';ctx.fillRect(o.x-3,76,6,114);ctx.fillStyle='#537a6d';ctx.beginPath();ctx.roundRect(o.x-10,74,20,7,3);ctx.fill()}
 });
 // Each segment has a tapered silhouette and cross-sectional lighting, instead of stick-like strokes.
 const skin={light:'#f1c8a9',mid:'#dba47e',dark:'#a76d4b',edge:'#8d593e'};
 const farSkin={light:'#ccad95',mid:'#b78d72',dark:'#88674f',edge:'#785740'};
 const top=anatomy?{light:'#b8c2c8',mid:'#707c88',dark:'#49545e',edge:'#303c46'}:real?{light:'#496c69',mid:'#284b4b',dark:'#132d2e',edge:'#162e2e'}:{light:'#5d9b91',mid:'#377e73',dark:'#235b53',edge:'#1e4b46'};
 const farTop=anatomy?{light:'#8b98a4',mid:'#606c77',dark:'#424e59',edge:'#303b45'}:{light:'#557f75',mid:'#3e6e64',dark:'#2b4d46',edge:'#29423f'};
 const pants={light:'#526576',mid:'#344b5a',dark:'#233442',edge:'#1a2c39'};
 const farPants={light:'#526275',mid:'#3a4755',dark:'#26323b',edge:'#202c34'};
 const muscle={light:'#ffab87',mid:'#e26342',dark:'#a93b32',edge:'#913b30'};
 const lower=['squat','hug','knees','kick','calves','ankles','bridge','hips','cross'].includes(key),upper=['shoulders','push','ytw','chest','cat'].includes(key),core=['dead','breathe','cross','cat','bridge'].includes(key);
 function grad(a,b,r,pal){if(flat)return pal.mid;const n=normal(a,b),m=mix(a,b,.5);const g=ctx.createLinearGradient(...plus(m,n,-r),...plus(m,n,r));g.addColorStop(0,pal.dark);g.addColorStop(.35,pal.mid);g.addColorStop(.66,pal.light);g.addColorStop(1,pal.mid);return g}
 function capsule(a,b,r1,r2,pal,outline=.6){
   if(Math.hypot(b[0]-a[0],b[1]-a[1])<.1){ellipse(a,r1,r1,pal.mid);return}
   const n=normal(a,b),u=unit(a,b),a1=plus(a,n,r1),b1=plus(b,n,r2),a2=plus(a,n,-r1),b2=plus(b,n,-r2);
   ctx.beginPath();ctx.moveTo(...a1);ctx.lineTo(...b1);ctx.quadraticCurveTo(...plus(b,u,r2*1.35),...b2);ctx.lineTo(...a2);ctx.quadraticCurveTo(...plus(a,u,-r1*1.35),...a1);ctx.closePath();
   ctx.fillStyle=grad(a,b,Math.max(r1,r2),pal);ctx.fill();ctx.strokeStyle=pal.edge;ctx.lineWidth=flat?1.1:(pal===skin||pal===farSkin)?Math.min(outline,.20):outline;ctx.stroke();
 }
 function joint(a,r,pal){if(flat){ellipse(a,r,r,pal.mid);return}const g=ctx.createRadialGradient(a[0]-r*.3,a[1]-r*.45,0,a[0],a[1],r);g.addColorStop(0,pal.light);g.addColorStop(.85,pal.mid);g.addColorStop(1,pal.mid);ellipse(a,r,r,g)}
 function shoe(ankle,i,dir){
   const far=i===0;let toe=add(ankle,dir*16,3),heel=add(ankle,-dir*6,3),footAngle=0;
   if(p.tiptoe){toe=P(ankle[0]+14,184);heel=add(ankle,-3,1)}
   if(p.kneeling){toe=add(ankle,-12,1);heel=add(ankle,4,0)}
   if(key==='push'){toe=add(ankle,-3,3);heel=add(ankle,7,-4)}
   const u=unit(heel,toe),n=normal(heel,toe);const base=plus(heel,n,2.4),end=plus(toe,n,2.4);
   capsule(heel,toe,4.4,4.2,far?farPants:pants,.45);line(base,end,1.8,'#d5e0dc');
   if(key!=='push'){line(mix(heel,toe,.35),mix(heel,toe,.65),.9,'#94aba9')}
 }
 function leg(arr,i){
   const [hp,k,ank]=arr,far=i===0,pal=far?farSkin:skin,short=far?farPants:pants;
   const hem=mix(hp,k,.57);
   capsule(hp,hem,10,8,anatomy&&lower&&key!=='ankles'&&key!=='calves'?muscle:short);capsule(hem,k,6.9,6.6,pal);joint(k,6.4,pal);
   capsule(k,ank,6.5,4.6,anatomy&&['ankles','calves'].includes(key)?muscle:pal);joint(ank,4.6,pal);shoe(ank,i,p.footDir||((i===0&&p.front)?-1:1));
 }
 function arm(arr,i){
   const [sh,el,wr]=arr,far=i===0,pal=far?farSkin:skin,cloth=far?farTop:top;
   const sleeve=mix(sh,el,.33);capsule(sh,sleeve,7.8,6.4,anatomy&&upper?muscle:cloth);
   capsule(sleeve,el,5.8,4.8,anatomy&&key==='push'?muscle:pal);joint(el,4.8,pal);capsule(el,wr,4.8,3.8,pal);
   const u=unit(el,wr);let handEnd=plus(wr,u,5);
   if(key==='push'||key==='cat'){handEnd=add(wr,6,1)}
   capsule(wr,handEnd,3.8,3.1,pal,.4);
 }
 function torso(){
   const sh=p.sh,hip=p.hip,n=normal(sh,hip),u=unit(sh,hip),sw=(p.front?19:13)*(p.shirtScale||1),hw=p.front?12:10;
   if(p.backCurve!==undefined){
     const cx=(sh[0]+hip[0])/2,cy=(sh[1]+hip[1])/2+p.backCurve;
     ctx.beginPath();ctx.moveTo(...hip);ctx.quadraticCurveTo(cx,cy,...sh);ctx.lineCap='round';ctx.lineWidth=24;ctx.strokeStyle=top.dark;ctx.stroke();ctx.lineWidth=22;ctx.strokeStyle=grad(sh,hip,12,top);ctx.stroke();return;
   }
   const a=plus(sh,n,sw),b=plus(sh,n,-sw),c=plus(hip,n,-hw),d=plus(hip,n,hw),waist=mix(sh,hip,.70);
   ctx.beginPath();ctx.moveTo(...a);ctx.quadraticCurveTo(...plus(sh,u,-4),...b);ctx.quadraticCurveTo(...plus(waist,n,-hw*.9),...c);ctx.quadraticCurveTo(...plus(hip,u,3),...d);ctx.quadraticCurveTo(...plus(waist,n,hw*.9),...a);ctx.closePath();ctx.fillStyle=grad(sh,hip,sw,top);ctx.fill();ctx.strokeStyle=top.edge;ctx.lineWidth=.65;ctx.stroke();
   line(plus(hip,n,-hw*.8),plus(hip,n,hw*.8),3,pants.dark);
   if(p.front)line(add(sh,-9,4),add(sh,9,4),1.2,'#83b5a9');if(anatomy&&core)capsule(mix(sh,hip,.43),mix(sh,hip,.82),7,6,muscle,.4);if(anatomy&&['push','chest'].includes(key))capsule(mix(sh,hip,.13),mix(sh,hip,.38),10,8,muscle,.4);
 }
 if(p.band){
  for(const arm of p.arms)line(P(14,150),arm[2],3,'#b85032');
  ellipse(P(14,150),5,5,'#455761');
 }
 leg(p.legs[0],0);arm(p.arms[0],0);
 torso();
 // Waist/seat bridges both thighs with no visible disconnected joints.
 const hp=p.hip,nh=normal(p.sh,hp);capsule(plus(hp,nh,-7),plus(hp,nh,7),7,7,pants,.4);
 leg(p.legs[1],1);arm(p.arms[1],1);
 // Neutral, stylised human head with neck and subtle dimensional lighting.
 const head=p.head,sh=p.sh,hu=unit(sh,head),neck=plus(head,hu,-10);capsule(sh,neck,6,5.3,skin,.3);
 ctx.save();ctx.translate(...head);
 const a=Math.atan2(hu[1],hu[0])+Math.PI/2;ctx.rotate(a);
 const face=ctx.createLinearGradient(-11,-9,11,8);face.addColorStop(0,'#f6d2b5');face.addColorStop(.5,'#e6b28d');face.addColorStop(1,'#b17a56');
 ctx.beginPath();ctx.ellipse(0,0,10.4,13.2,0,0,TAU);ctx.fillStyle=flat?'#e6b28d':face;ctx.fill();ctx.lineWidth=flat?1.1:.8;ctx.strokeStyle='#a46f50';ctx.stroke();
 ctx.beginPath();ctx.moveTo(-10,-2);ctx.bezierCurveTo(-13,-16,11,-17,10,-3);ctx.lineTo(7,-7);ctx.quadraticCurveTo(-3,-8,-8,-5);ctx.closePath();ctx.fillStyle='#30413e';ctx.fill();
 if(p.front){ellipse(P(-3,-.4),.9,.9,'#5a4438');ellipse(P(3,-.4),.9,.9,'#5a4438');line(P(-2,6),P(2,6),.65,'#996b50')}
 else{ellipse(P(7,0),1.05,1,'#5a4438');ellipse(P(-5,1),2,3,'#d09a75')}
 if(p.prone)ellipse(P(0,0),11,14,'#413932');
 ctx.restore();
 if(p.weights)for(const arm of p.arms){
  const hand=arm[2];
  line(add(hand,-7,0),add(hand,7,0),4,'#334453');
  for(const d of [-7,7])line(add(hand,d,-5),add(hand,d,5),5,'#bb5737');
 }
 if(key==='breathe'){const a=pulse(t);ctx.strokeStyle='rgba(64,142,116,.45)';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(180,78,26+a*8,21+a*8,0,0,TAU);ctx.stroke()}
 // Show the movement direction if it is otherwise difficult to see.
 function arrow(a,b){line(a,b,2,'#c67b3a');const v=unit(a,b),n=normal(a,b);line(b,add(b,-v[0]*6+n[0]*3,-v[1]*6+n[1]*3),2,'#c67b3a');line(b,add(b,-v[0]*6-n[0]*3,-v[1]*6-n[1]*3),2,'#c67b3a')}
 if(key==='shoulders'){const a=t*TAU;const cx=143,cy=59;arrow(P(cx+10*Math.cos(a-.5),cy+12*Math.sin(a-.5)),P(cx+10*Math.cos(a),cy+12*Math.sin(a)));const bx=217;arrow(P(bx-10*Math.cos(a-.5),cy+12*Math.sin(a-.5)),P(bx-10*Math.cos(a),cy+12*Math.sin(a)))}
 if(key==='hips'){const a=t*TAU;const cx=225,cy=113;arrow(P(cx+10*Math.cos(a-.6),cy+7*Math.sin(a-.6)),P(cx+10*Math.cos(a),cy+7*Math.sin(a)))}
}
let raf=0;
function mount(el,key,level,crop,style='3d',styleLabel=''){
 cancelAnimationFrame(raf);el.innerHTML='';
 const canvas=document.createElement('canvas');canvas.width=W*2;canvas.height=H*2;canvas.className='motion-canvas';canvas.setAttribute('aria-hidden','true');
 const controls=document.createElement('div');controls.className='motion-controls';
 const tag=document.createElement('span');tag.className='motion-label';tag.textContent=styleLabel||'Demostración animada';
 const btn=document.createElement('button');btn.type='button';btn.className='motion-btn';btn.textContent='Pausar';btn.setAttribute('aria-label','Pausar demostración');
 const speed=document.createElement('button');speed.type='button';speed.className='motion-btn';speed.textContent='1×';speed.setAttribute('aria-label','Cambiar velocidad de demostración');
 const photo=document.createElement('button');photo.type='button';photo.className='motion-btn';photo.textContent='Guía';photo.setAttribute('aria-label','Ver ilustración original');controls.append(tag,speed,btn,photo);el.append(canvas,controls);
 const ctx=canvas.getContext('2d');ctx.scale(2,2);let showPhoto=false;const ref=new Image();ref.src='rutina.png';
 let elapsed=0,last=null,isPaused=window.matchMedia('(prefers-reduced-motion: reduce)').matches,rate=1,actual=level;
 const period=((key==='hug'&&level===4)||(key==='cross'&&level===3)?6:key==='push'&&level===4?8:periods[key]||4); const staticHold=(key==='bridge'||key==='dead')&&actual===1;
 function step(ts){if(last===null)last=ts;if(!isPaused)elapsed+=Math.min(ts-last,100)*rate;last=ts;const t=isPaused&&elapsed===0?(staticHold?.5:.25):staticHold?Math.min(elapsed/1000/period,.5):(elapsed/1000/period)%1;if(showPhoto&&ref.complete&&ref.naturalWidth&&crop){ctx.fillStyle='#f9faf7';ctx.fillRect(0,0,W,H);const [x,y,w,h]=crop,scale=Math.min((W-32)/w,(H-24)/h);ctx.drawImage(ref,x,y,w,h,(W-w*scale)/2,(H-h*scale)/2,w*scale,h*scale)}else draw(ctx,getPose(key,actual,t),key,t,style);raf=requestAnimationFrame(step)}
 btn.onclick=()=>{isPaused=!isPaused;btn.textContent=isPaused?'Animar':'Pausar';btn.setAttribute('aria-label',isPaused?'Reproducir demostración':'Pausar demostración')};
 speed.onclick=()=>{rate=rate===1?.5:1;speed.textContent=rate===1?'1×':'0,5×'};photo.onclick=()=>{showPhoto=!showPhoto;photo.textContent=showPhoto?'Animar':'Guía';photo.setAttribute('aria-label',showPhoto?'Volver a la animación':'Ver ilustración original');speed.disabled=showPhoto;btn.disabled=showPhoto;tag.textContent=showPhoto?'Guía general':styleLabel||'Demostración animada'};
 if(isPaused){btn.textContent='Animar';btn.setAttribute('aria-label','Reproducir demostración')}
 raf=requestAnimationFrame(step);
}
window.MorningMotion={mount,stop(){cancelAnimationFrame(raf)}};
})();
