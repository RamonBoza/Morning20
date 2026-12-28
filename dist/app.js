'use strict';
const $=id=>document.getElementById(id);
const blocks=[
 {name:'Movilidad',color:'#9b8afb',minutes:3},
 {name:'Activación',color:'#f59e56',minutes:5},
 {name:'Calistenia',color:'#b8f269',minutes:10},
 {name:'Vuelta a la calma',color:'#4cc9b0',minutes:2}
];
const moves={
 shoulders:{name:'Hombros',crop:[56,182,175,177],tip:'Haz círculos amplios y suaves con los hombros, en ambos sentidos.'},
 cat:{name:'Gato-vaca',crop:[305,185,173,170],tip:'A cuatro apoyos, alterna redondear y extender suavemente la espalda.'},
 hips:{name:'Cadera',crop:[547,185,179,172],tip:'Realiza círculos de cadera lentos, sin forzar el recorrido.'},
 ankles:{name:'Tobillos',crop:[764,183,236,174],tip:'Con apoyo estable, alterna subir y bajar los talones con control.'},
 knees:{name:'Rodillas alternas',crop:[36,465,120,190],tip:'Eleva una rodilla y luego la otra; mantén el tronco erguido.',levels:['Apoyo','Libre','Altura','Pausa']},
 hug:{name:'Sentadilla con abrazo',crop:[269,466,136,188],tip:'Cruza los brazos, baja con control y vuelve a ponerte de pie.',levels:['Parcial','Normal','Recorrido','Lenta']},
 cross:{name:'Rodilla al codo contrario',crop:[528,465,131,189],tip:'Eleva la rodilla hacia el codo contrario alternando lados, sin tirar del cuello.',levels:['Corto','Completo','Control','Pausa']},
 kick:{name:'Pie a mano contraria',crop:[789,465,130,190],tip:'Eleva el pie hacia la mano contraria, alterna lados y evita forzar la altura.',levels:['Apoyo','Libre','Amplitud','Equilibrio']},
 push:{name:'Flexiones',crop:[210,770,344,77],tip:'Cuerpo alineado, baja de forma controlada y empuja sin llegar al fallo.',levels:['Convencional','Diamante','Pies elevados','Archer','Un brazo asistida','Un brazo']},
 squat:{name:'Sentadillas',crop:[213,854,346,94],tip:'Mantén una postura estable y baja solo hasta donde puedas controlar el movimiento.',levels:['Libre','Split asistida','Split squat','Una pierna a silla','Pistol asistida','Pistol']},
 dead:{name:'Dead bug',crop:[261,955,248,83],tip:'Boca arriba: abdomen activo y zona lumbar estable; respira con calma.',levels:['Estático','Toque talón','Solo brazos','Palanca corta','Extensión pierna','Completo','Palanca larga','Resistencia']},
 bridge:{name:'Puente de glúteos',crop:[251,1049,258,84],tip:'Eleva la pelvis apretando los glúteos, sin arquear excesivamente la espalda.',levels:['Estático','Bilateral','Pausa','Asimétrico','Marcha alterna','Una pierna flexionada','Una pierna extendida','Hip thrust unilateral']},
 ytw:{name:'Y-T-W',crop:[215,1142,349,94],tip:'Forma una Y, una T y una W con los brazos, sin encoger los hombros.',levels:['De pie','Torso inclinado','Boca abajo','Isométrico','Resistencia ligera']},
 calves:{name:'Gemelos',crop:[146,1309,158,143],tip:'Apóyate en la pared y alterna estirar cada gemelo, sin rebotes.'},
 chest:{name:'Pecho',crop:[490,1307,166,146],tip:'Con apoyo en pared, abre el pecho suavemente; alterna los dos lados.'},
 breathe:{name:'Respiración',crop:[866,1308,141,146],tip:'Respira de forma tranquila y natural mientras relajas los hombros.'}
};
const mobility=[['shoulders',30],['cat',45],['hips',45],['ankles',60]];
const activation=['knees','hug','cross','kick','knees'];
const strength=['push','squat','dead','bridge','ytw'];
const cool=[['calves',40],['chest',40],['breathe',40]];
let plan=[];let sessionGroups=[[],[],[],[]];
function add(key,secs,block,rest=0,round=0){
 const start=plan.length;plan.push({key,secs,block,round,rest:false});
 if(rest)plan.push({key,secs:rest,block,round,rest:true});
 sessionGroups[block].push({key,secs,rest,start,end:plan.length-1,round});
}
mobility.forEach(([k,s])=>add(k,s,0));
activation.forEach(k=>add(k,40,1,20));
for(let r=1;r<=2;r++)strength.forEach(k=>add(k,30,2,30,r));
cool.forEach(([k,s])=>add(k,s,3));
const totalDuration=plan.reduce((a,s)=>a+s.secs,0);
const prefix=plan.map((_,i)=>plan.slice(0,i).reduce((a,s)=>a+s.secs,0));
const levelKeys=Object.keys(moves).filter(k=>moves[k].levels);
function readLevels(key,fallback){
 let values;
 try{values=JSON.parse(localStorage.getItem(key))}catch{}
 return Object.fromEntries(levelKeys.map(k=>{
  const n=values?.[k];
  return [k,Number.isInteger(n)&&n>=1&&n<=moves[k].levels.length?n:fallback];
 }));
}
const preferences=readLevels('morning20-levels',1);
const completedLevels=readLevels('morning20-completed',null);
const levelChoices={...preferences};
let mode='normal',previewSeen=false;
const sessionLevels={...preferences};
const done=new Set();
function setMode(next){
 mode=next;
 for(const k of levelKeys){
  sessionLevels[k]=levelChoices[k]=mode==='easy'?1:Math.min(moves[k].levels.length,preferences[k]+Number(mode==='hard'));
 }
 $('modeName').textContent={easy:'Nivel inicial',normal:'Tu nivel actual',hard:'Un nivel más'}[mode];
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 renderStep();
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(mode!==b.dataset.mode)setMode(b.dataset.mode)});
let sound=true,visualStyle='real';
try{visualStyle=window.MorningGif.getStyle(localStorage.getItem('morning20-style')).id}catch{}
try{sound=localStorage.getItem('morning20-sound')!=='false'}catch{}
function persistLevels(){
 try{
  localStorage.setItem('morning20-levels',JSON.stringify(preferences));
  localStorage.setItem('morning20-completed',JSON.stringify(completedLevels));
 }catch{toast('No se pudo guardar en este navegador. El cambio solo durará esta sesión.')}
}
function finishInterval({key,rest}){
 if(rest)return;
 done.add(index);
 if(!moves[key].levels)return;
 completedLevels[key]=sessionLevels[key]=preferences[key]=levelChoices[key];
 persistLevels();
}
function changeLevel(delta){
 const {key,rest}=plan[index];
 if(finished||rest||!moves[key].levels)return;
 if(running&&Date.now()>=endTime){tick();return}
 const n=delta===0?completedLevels[key]:levelChoices[key]+delta;
 if(!n||n<1||n>moves[key].levels.length)return;
 levelChoices[key]=n;
 renderStep();
}
$('levelDown').onclick=()=>changeLevel(-1);
$('levelUp').onclick=()=>changeLevel(1);
$('lastLevel').onclick=()=>changeLevel(0);
let index=0,remaining=plan[0].secs*1000,running=false,started=false,finished=false,endTime=0,ticker=null,audio=null,wakeLock=null;
let lastSecond=null;
function fmt(s){s=Math.max(0,Math.ceil(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function nameOf(step){return step.rest?'Descanso':moves[step.key].name}
function save(k,v){try{localStorage.setItem(k,v)}catch{}}
function cue(freq=620,duration=.13){if(!sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.09,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch{}}
async function requestWake(){try{if('wakeLock'in navigator&&!wakeLock&&running){wakeLock=await navigator.wakeLock.request('screen');wakeLock.addEventListener('release',()=>wakeLock=null)}}catch{}}
function releaseWake(){wakeLock?.release().catch(()=>{});wakeLock=null}
function toast(msg){$('toast').textContent=msg;$('toast').classList.remove('hidden');clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').classList.add('hidden'),2500)}
function renderList(){
 $('milestones').innerHTML=blocks.map((b,i)=>'<div style="background:'+b.color+'" title="'+b.name+'"></div>').join('');
 $('routine').innerHTML=sessionGroups.map((rows,i)=>'<div class="group"><div class="group-title"><span class="dot" style="--c:'+blocks[i].color+'"></span>'+blocks[i].name+'<small>'+blocks[i].minutes+' min</small></div>'+rows.map((r,j)=>'<button class="row" data-start="'+r.start+'" data-end="'+r.end+'"><span class="number">'+(j+1)+'</span><span class="itemname">'+moves[r.key].name+(r.round?' · V'+r.round:'')+'</span><span class="stars" data-stars="'+r.key+'"></span><span class="dur">'+r.secs+' s'+(r.rest?' + '+r.rest:'')+'</span></button>').join('')+'</div>').join('');
 document.querySelectorAll('[data-start]').forEach(el=>el.onclick=()=>{jump(Number(el.dataset.start));if(window.matchMedia?.('(max-width:760px)').matches)trainer.scrollIntoView({block:'start'})});
}
function drawFigure(move,rest){
 const el=$('figure'); window.MorningMotion.stop();window.MorningGif.stop();
 el.classList.toggle('rest',rest||finished);el.classList.toggle('motion',!rest&&!finished);
 if(rest||finished){el.textContent=finished?'✓':'Ⅱ';el.setAttribute('aria-label',finished?'Rutina terminada':'Descanso');el.setAttribute('role','img');return}
 el.removeAttribute('role');el.setAttribute('aria-label','Demostración de '+move.name);
 const key=plan[index].key;
 if(move.levels){
  const level=levelChoices[key];
  el.setAttribute('aria-label',move.name+' · '+move.levels[level-1]);
  window.MorningMotion.mount(el,key,level,move.crop,visualStyle,'Nivel '+level+' · '+move.levels[level-1]);
 }else window.MorningGif.mount(el,key,visualStyle,1,move.crop);
}
function renderStep(){
 const s=plan[index],m=moves[s.key],b=blocks[s.block];
 document.documentElement.style.setProperty('--active',finished?'#b8f269':s.rest?'#ffd18b':b.color);
 $('trainer').classList.toggle('resting',s.rest&&!finished);
 $('trainer').classList.toggle('complete',finished);
 $('thumb').hidden=finished||index!==0;
 $('cover').hidden=previewSeen||started||finished||index!==0||visualStyle!=='real';
 document.querySelectorAll('[data-stars]').forEach(el=>{
  const k=el.dataset.stars,n=levelChoices[k];
  if(!n){el.hidden=true;return}
  el.innerHTML='★'.repeat(n)+'<span>'+'☆'.repeat(moves[k].levels.length-n)+'</span>';
  el.setAttribute('aria-label','Nivel '+n+' de '+moves[k].levels.length);
 });
 $('status').textContent=finished?'COMPLETADO':s.rest?'DESCANSO':b.name.toUpperCase();
 $('counter').textContent=finished?'20 minutos':s.round?'Vuelta '+s.round+' de 2':'Bloque '+(s.block+1)+' de 4';
 $('name').textContent=finished?'¡Rutina terminada!':nameOf(s);
 const adjustable=!finished&&!s.rest&&!!m.levels;
 const current=levelChoices[s.key],last=completedLevels[s.key];
 $('levelDown').hidden=$('levelUp').hidden=!adjustable;
 $('levelDown').disabled=current===1;
 $('levelUp').disabled=current===m.levels?.length;
 $('lastLevel').hidden=!adjustable||!last||last===current;
 $('lastLevel').textContent=last?'Volver al último completado · Nivel '+last:'';
 $('variant').textContent=finished?'Buen trabajo.':s.rest?'Recupera el aliento':m.levels?'Nivel '+levelChoices[s.key]+' · '+m.levels[levelChoices[s.key]-1]:'';
 $('figure').style.width='';drawFigure(m,s.rest);
 $('instruction').textContent=finished?done.size+' de '+plan.filter(p=>!p.rest).length+' intervalos de ejercicio completados. Puedes repetir la rutina.':s.rest?'Respira y prepárate para '+(moves[plan[index+1]?.key]?.name||'continuar')+'.':m.tip;
 const nx=plan[index+1];$('nextName').textContent=finished?'Sesión completada':nx?(nx.rest?'Descanso':moves[nx.key].name):'Fin de la sesión';
 $('nextTime').textContent=nx&&!finished?nx.secs+' s':'✓';
 document.querySelectorAll('.row').forEach(el=>{el.classList.toggle('active',!finished&&index>=+el.dataset.start&&index<=+el.dataset.end);el.classList.toggle('done',finished||index>+el.dataset.end)});
 Array.from($('milestones').children).forEach((el,i)=>{el.classList.toggle('current',!finished&&i===s.block);el.classList.toggle('past',finished||i<s.block)});
 $('prev').disabled=index===0&&!finished;$('next').disabled=finished;
 renderTime();
}
function renderTime(){
 const s=plan[index];const left=finished?0:Math.max(0,remaining/1000);let rem=finished?0:totalDuration-prefix[index]-s.secs+left;
 $('time').textContent=fmt(left);$('total').textContent=fmt(rem);$('ring').style.setProperty('--pct',(finished?100:left/s.secs*100)+'%');
 const pct=100*(totalDuration-rem)/totalDuration;$('bar').style.width=pct+'%';$('progress').setAttribute('aria-valuenow',Math.round(pct));$('timerLabel').textContent=finished?'FINALIZADO':running?(s.rest?'DESCANSO':'EN MARCHA'):started?'PAUSADO':'PREPARADO';
 $('play').textContent=finished?'Repetir rutina':running?'Pausar':started?'Continuar':'Empezar';$('sound').textContent=sound?'♪ Sonido activo':'♪ Sonido apagado';$('sound').setAttribute('aria-pressed',String(sound));
}
function stop(){running=false;clearInterval(ticker);ticker=null;releaseWake()}
function complete(){stop();finished=true;remaining=0;cue(880,.4);renderStep()}
function tick(){
 if(!running)return;
 let now=Date.now();
 if(now>=endTime){
  while(now>=endTime){
   finishInterval(plan[index]);
   if(index===plan.length-1){complete();return}
   index++;endTime+=plan[index].secs*1000;
  }
  remaining=endTime-now;lastSecond=null;cue(plan[index].rest?440:760,.22);renderStep();
 }else remaining=endTime-now;
 const second=Math.ceil(remaining/1000);
 if(second<=3&&second>0&&second!==lastSecond)cue(540,.07);
 lastSecond=second;renderTime();
}
function play(){
 if(finished){reset()}
 if(running){tick();if(!finished){stop();renderTime()}return}
 $('cover').hidden=true;started=true;running=true;endTime=Date.now()+remaining;lastSecond=null;cue(760,.18);requestWake();ticker=setInterval(tick,100);renderTime();
}
function jump(i){if(i<0||i>=plan.length)return;Object.assign(levelChoices,sessionLevels);finished=false;index=i;remaining=plan[i].secs*1000;lastSecond=null;if(running){endTime=Date.now()+remaining;cue(760,.15)}renderStep()}
function reset(){stop();previewSeen=false;done.clear();Object.assign(levelChoices,preferences);started=false;finished=false;index=0;remaining=plan[0].secs*1000;endTime=0;lastSecond=null;setMode('normal');window.scrollTo({top:0,behavior:'instant'})}
$('play').onclick=play;$('prev').onclick=()=>jump(finished?plan.length-1:index-1);$('next').onclick=()=>index<plan.length-1?jump(index+1):complete();$('reset').onclick=()=>{reset();toast('Rutina reiniciada · 20:00')};
$('sound').onclick=()=>{sound=!sound;save('morning20-sound',String(sound));if(sound)cue();renderTime()};
$('screen').onclick=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen()}else if(document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen()}else toast('Mantén abierta esta página durante la rutina.')}catch{toast('Pantalla completa no disponible en este dispositivo.')}};
$('levels').onclick=()=>{if(running)play();$('levelList').innerHTML=Object.keys(levelChoices).map(k=>'<div class="level-row"><label for="lv-'+k+'">'+moves[k].name+'</label><select id="lv-'+k+'" data-key="'+k+'">'+moves[k].levels.map((v,i)=>'<option value="'+(i+1)+'" '+(levelChoices[k]===i+1?'selected':'')+'>'+(i+1)+' · '+v+'</option>').join('')+'</select></div>').join('');document.querySelectorAll('[data-key]').forEach(el=>el.onchange=()=>{sessionLevels[el.dataset.key]=preferences[el.dataset.key]=levelChoices[el.dataset.key]=Number(el.value);persistLevels();renderStep()});$('levelDialog').showModal()};
function renderStyles(){
 $('styleList').innerHTML=window.MorningGif.styles.map(s=>'<button class="style-card" data-style="'+s.id+'" aria-pressed="'+(s.id===visualStyle)+'"><img loading="lazy" src="'+window.MorningGif.source('shoulders',s.id)+'" alt=""><strong>'+s.name+'</strong><span>'+s.description+'</span>'+(s.id===visualStyle?'<span class="selected-style">✓ Seleccionado</span>':'')+'</button>').join('');
 $('styleBtn').title='Estilo actual: '+window.MorningGif.getStyle(visualStyle).name;
 document.querySelectorAll('[data-style]').forEach(el=>el.onclick=()=>{
  visualStyle=el.dataset.style;save('morning20-style',visualStyle);
  renderStyles();renderStep();$('styleDialog').close();toast('Estilo: '+window.MorningGif.getStyle(visualStyle).name)
 });
}
$('styleBtn').onclick=()=>{if(running)play();renderStyles();$('styleDialog').showModal()};
$('posterBtn').onclick=()=>{if(running)play();$('posterDialog').showModal()};
document.querySelectorAll('[data-close]').forEach(el=>el.onclick=()=>$(el.dataset.close).close());
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();requestWake()}});

renderList();renderStyles();renderStep();
$('cover').onclick=()=>{previewSeen=true;$('cover').hidden=true};
