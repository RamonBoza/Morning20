// Run with node test/levels.cjs. Compare drawing commands, including timing.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = file => fs.readFileSync('dist/'+file,'utf8');
let frame, trace;
const ctx = new Proxy({}, {get: (_,name) => (...args) => {
  for(const n of args) if(typeof n==='number') assert(Number.isFinite(n));
  trace.push([name,...args]);
  return {addColorStop(){}};
}});
function element(){
  return {append(...children){this.children=children},setAttribute(){},getContext:()=>ctx};
}
const env = vm.createContext({
  window:{matchMedia:()=>({matches:false})},document:{createElement:element},
  Image:class {},requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame(){}
});
vm.runInContext(read('motion.js'),env);
const moves=vm.runInContext(read('app.js').split('const mobility=')[0]+';moves',env);
let count=0;
for(const style of ['real','2d','3d','anatomy']){
  for(const [key,move] of Object.entries(moves)){
    if(!move.levels)continue;
    const seen=new Set();
    for(const [i,name] of move.levels.entries()){
      const el=element();
      trace=[];
      env.window.MorningMotion.mount(el,key,i+1,move.crop,style,name);
      const [,speed,pause]=el.children[1].children;
      const sample=ms=>{trace=[];frame(ms);return require('node:crypto').createHash('sha256').update(JSON.stringify(trace)).digest('hex')};
      const start=sample(0);
      const sequence=Array.from({length:90},(_,j)=>sample(100*(j+1)));
      assert(sequence.some(f=>f!==start),name);
      assert(!seen.has(sequence.join()),key+' '+name);
      seen.add(sequence.join());
      pause.onclick();
      assert.equal(sample(9100),sequence.at(-1));
      pause.onclick();
      speed.onclick();
      assert.equal(speed.textContent,'0,5×');
      sample(9200);
      count++;
    }
  }
}
assert.equal(count,196);
console.log(count+' variants passed');
