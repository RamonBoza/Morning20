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
  document,window:{MorningMotion:renderer,MorningGif:renderer,scrollTo:noop},
  navigator:{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  Date:{now:()=>now},setInterval:noop,clearInterval:noop,setTimeout:noop,clearTimeout:noop
 });
 vm.runInContext(fs.readFileSync('dist/app.js','utf8'),env);
 return code=>vm.runInContext(code,env);
}
const go="jump(plan.findIndex(s=>s.key==='push'))";
let run=openApp();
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
