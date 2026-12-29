const vm=require('node:vm');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const storage=new Map([['morning20-levels','{"push":2,"dead":99}']]);
let now=0;
const noop=()=>{};
function openApp(){
 const elements={};
 const document={
  getElementById:id=>elements[id]??={
   style:{setProperty:noop},classList:{toggle:noop,remove:noop,add:noop},
   setAttribute:noop,removeAttribute:noop,children:[],showModal:noop
  },
  documentElement:{style:{setProperty:noop}},querySelectorAll:()=>[],addEventListener:noop
 };
 const renderer={mount:noop,stop:noop,styles:[],getStyle:()=>({id:'real'})};
 const env=vm.createContext({
  document,window:{MorningGif:{...renderer,mount:(el,key,style,level)=>{el.demo=[key,level,'gif']}},scrollTo:noop},
  navigator:{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  Date:{now:()=>now},setInterval:noop,clearInterval:noop,setTimeout:noop,clearTimeout:noop
 });
 vm.runInContext(fs.readFileSync('dist/app.js','utf8'),env);
 return code=>vm.runInContext(code,env);
}
const go="jump(plan.findIndex(s=>s.key==='push'))";
let run=openApp();
assert.equal(run('totalDuration'),1200);
assert.equal(run('activation.join()'),'knees,hug,cross,kick,stepjack');
assert.equal(run('plan[12].secs'),40);
assert.equal(run('plan[13].secs'),20);
assert.equal(run('moves.stepjack.levels.length'),4);
assert.equal(run('levelChoices.dead'),1);
assert(run("$('levelUp').hidden"));
run(go);
assert.equal(run('levelChoices.push'),2);
run("$('levelUp').onclick();play()");
now+=12000;
run("tick();$('levelUp').onclick()");
assert.equal(run('remaining'),18000);
now+=18000;
run('tick()');
assert(run("$('levelDown').hidden"));
assert.equal(run('completedLevels.push'),4);
run=openApp();
run(go);
assert.equal(run('levelChoices.push'),4);
run("$('levelDown').onclick()");
assert.equal(run("$('lastLevel').hidden"),false);
run("$('lastLevel').onclick()");
assert.equal(run('levelChoices.push'),4);
run("changeLevel(1);$('next').onclick()");
run(go);
assert.equal(run('levelChoices.push'),4);
run('changeLevel(1);reset()');
assert.equal(run('levelChoices.push'),4);
assert.equal(openApp()('levelChoices.push'),4);
console.log('Level persistence, timer, restore, skip and reset passed');
run=openApp();
run("setMode('hard')");
assert.equal(run('levelChoices.push'),5);
run(go);
assert.equal(run('levelChoices.push'),5);
run("setMode('easy')");
assert.equal(run('levelChoices.push'),1);
assert.equal(openApp()('levelChoices.push'),4);
run("setMode('normal')");
assert.equal(run('levelChoices.push'),4);
run("preferences.push=6;setMode('hard')");
assert.equal(run('levelChoices.push'),6);
run("play()");
now+=30000;
run("tick()");
assert.equal(run("done.size"),1);
assert.equal(openApp()('levelChoices.push'),6);
run("reset()");
assert.equal(run("done.size"),0);
console.log('Session modes, limits and completed intervals passed');
run=openApp();
run(`
 const groups=['hug','push','push'].map(k=>({
  dataset:{stars:k},
  children:moves[k].levels.map((_,i)=>({
   dataset:{level:i+1},setAttribute(name,value){this[name]=value}
  }))
 }));
 document.querySelectorAll=selector=>selector==='[data-stars]'?groups:[];
 renderList();
 groups[0].children[2].onclick();
`);
assert.equal(run('index'),0);
assert.equal(run('levelChoices.hug'),3);
assert.equal(openApp()('levelChoices.hug'),3);
run("jump(plan.findIndex(s=>s.key==='hug'))");
assert.equal(run('levelChoices.hug'),3);
run("groups[2].children[2].onclick()");
run(go);
run("changeLevel(1)");
assert(run("groups.slice(1).every(g=>g.children[3]['aria-pressed']==='true'&&g.children[3].textContent==='★')"));
run("changeLevel(-1)");
assert(run("groups.slice(1).every(g=>g.children[2]['aria-pressed']==='true'&&g.children[3].textContent==='☆')"));
console.log('Star selection, persistence and both rounds passed');
run("jump(plan.findIndex(s=>s.key==='hug'));groups[0].children[1].onclick()");
assert.equal(run("$('figure').demo.join()"),'hug,2,gif');
run("groups[0].children[2].onclick()");
assert.equal(run("$('figure').demo.join()"),'hug,3,gif');
run("$('levelUp').onclick()");
assert.equal(run("$('figure').demo.join()"),'hug,4,gif');
run("$('levelDown').onclick()");
assert.equal(run("$('figure').demo.join()"),'hug,3,gif');
for(const style of ['real','3d','2d','anatomy']){
 storage.set('morning20-style',style);
 run=openApp();
 assert.equal(run('visualStyle'),'2d');
 for(const key of run('levelKeys')){
  run("jump(plan.findIndex(s=>s.key==='"+key+"'))");
  for(let n=1;n<=run("moves['"+key+"'].levels.length");n++){
   run("chooseLevel('"+key+"',"+n+")");
   assert.equal(run("$('figure').demo.slice(0,2).join()"),key+','+n);
   assert.equal(run("$('figure').demo[2]"),'gif');
  }
 }
}
console.log('Automatic demo selection passed');
