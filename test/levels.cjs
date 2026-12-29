// Exercise the shipped player using real GIF data and the PNG source rectangles.
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const read=file=>fs.readFileSync('dist/'+file);
let frame,trace,time,missing=[];
class Image{
 set src(file){
  this.file=file;
  if(!fs.existsSync('dist/'+file)){
   missing.push(file);
   queueMicrotask(()=>this.onerror());
   return;
  }
  const bytes=read(file);
  this.naturalWidth=bytes.readUInt32BE(16);
  this.naturalHeight=bytes.readUInt32BE(20);
  queueMicrotask(()=>this.onload?.());
 }
}
function element(){
 const canvas={append(...children){this.children=children},setAttribute(){}};
 const noop=()=>{};
 const ctx={save:noop,restore:noop,fillRect:noop,fillText:noop,clearRect:noop,
  translate:noop,scale:noop,
  putImageData(img){canvas.id=img.pixels},
  drawImage(img,x,y,w,h){
   if(img.file){
    assert(x>=0&&y>=0&&x+w<=img.naturalWidth&&y+h<=img.naturalHeight);
   }
   trace.push([time,img.file||img.id,x,y,w,h]);
  }
 };
 canvas.getContext=()=>ctx;
 return canvas;
}
const env=vm.createContext({
 window:{matchMedia:()=>({matches:false})},document:{createElement:element},
 Image,ImageData:class{constructor(pixels){this.pixels=[];for(let i=0;i<pixels.length;i+=997)this.pixels.push(pixels[i])}},
 fetch:async file=>({ok:true,arrayBuffer:async()=>Uint8Array.from(read(file)).buffer}),
 requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame(){frame=null}
});
vm.runInContext(read('gif-player.js').toString(),env);
const moves=vm.runInContext(read('app.js').toString().split('const mobility=')[0]+';moves',env);
const player=env.window.MorningGif;
async function test(){
 let count=0;
 assert.equal(player.styles.length,1);
 assert.equal(player.getStyle('real').id,'2d');
 for(const {id} of player.styles){
  for(const [key,move] of Object.entries(moves)){
   const seen=new Set();
   for(const [i,name] of (move.levels||[move.name]).entries()){
    const el=element();
    trace=[];
    player.mount(el,key,id,i+1,move.crop,name);
    await new Promise(resolve=>setImmediate(resolve));
    const label=[key,id,name].join(' ');
    if(!frame){console.error('Load failed',label);continue}
    const [,speed,pause]=el.children[1].children;
    for(time=0;time<=12000;time+=100)frame(time);
    assert(trace.length>=2,label);
    const signature=JSON.stringify(trace);
    assert(!seen.has(signature),'Repeated sequence: '+label);
    seen.add(signature);
    const before=trace.length;
    pause.onclick();
    for(let n=0;n<30;n++)frame(time+=100);
    assert.equal(trace.length,before,label);
    speed.onclick();
    assert.equal(speed.textContent,'0,5×');
    pause.onclick();
    if(move.levels)count++;
   }
  }
 }
 assert.deepEqual([...new Set(missing)],[]);
 assert.equal(count,53);
 console.log('53 2D level sequences and 7 other demonstrations passed');
}
test().catch(error=>{console.error(error);process.exitCode=1});
