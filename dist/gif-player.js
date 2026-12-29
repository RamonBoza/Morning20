/* Local GIF player with frame decoding, seeking and playback-rate controls. */
(function(){
'use strict';
const styles=[{id:'2d',name:'Ilustración 2D',row:1,col:0}];
const keys=['shoulders','cat','hips','ankles','knees','hug','cross','kick','stepjack','push','squat','dead','bridge','ytw','calves','chest','breathe'];
// Each sheet contains two key poses per row, rendered at native resolution.
function sheetFor(key,id){
 if(key==='ankles')return [['real','3d'].includes(id)?'ankle':'ankle2',Number(['3d','anatomy'].includes(id)),1200];
 if(key==='cat'&&id==='anatomy')return ['catcalf',0,2000];
 if(key==='calves'&&id==='3d')return ['catcalf',1,2600];
 if(key==='push'&&['3d','anatomy'].includes(id))return ['push',Number(id==='anatomy'),1250];
 if(key==='hips'&&id!=='2d')return ['hips',['real','3d','anatomy'].indexOf(id),950];
}
async function loadSheet([file,row,delay],key){
 const image=await readImage(file+'-hd');
 const width=image.naturalWidth/2,height=image.naturalHeight/(file==='hips'?3:2);
 const frames=[0,1].map(col=>({col,delay}));
 if(key==='calves')frames[0].delay=850;
 if(key==='hips'||key==='calves')frames.push(...frames.map(f=>({...f,flip:true})));
 return {image,width,height,row,frames,duration:frames.reduce((n,f)=>n+f.delay,0)};
}
// Each level uses a sequence of poses in the selected style (one row per style).
// A pose is either a column or [sheet, column] for sequences crossing sheets.
function sequence(file,poses,tempo=1000,alternate=false){
 const frames=poses.map((pose,i)=>{
  const [name,col]=Array.isArray(pose)?pose:[file,pose];
  return {name,col,delay:Array.isArray(tempo)?tempo[i]:tempo};
 });
 if(alternate)frames.push(...frames.map(f=>({...f,flip:true})));
 return frames;
}
const variants={
 knees:[
  sequence('march',[0,1],850,true),
  sequence('oblique',[0,3],800,true),
  sequence('march',[2,3],900,true),
  sequence('march',[2,3],[850,2200],true)
 ],
 hug:[
  sequence('embrace',[0,1]),
  sequence('embrace',[0,1,2,1],650),
  sequence('embrace',[0,1,2,3,2,1],590),
  sequence('embrace',[0,1,2,3,2,1],1100)
 ],
 cross:[
  sequence('oblique',[0,1],800,true),
  sequence('oblique',[0,1,2,1],520,true),
  sequence('oblique',[0,1,2,1],950,true),
  sequence('oblique',[0,1,2,1],[650,550,2100,550],true)
 ],
 kick:[
  sequence('reach',[0,1],950,true),
  null,
  sequence('reach',[2,3],950,true),
  sequence('reach',[2,3],[900,2200],true)
 ],
 stepjack:[
  sequence('stepjack',[0,1],850,true),
  sequence('stepjack',[0,1,2,1],450,true),
  sequence('stepjack',[0,1,2,3,2,1],350,true),
  sequence('stepjack',[0,1,2,3,2,1],230,true)
 ],
 push:[
  null,
  sequence('press',[0,1]),
  sequence('press',[2,3]),
  sequence('archer',[0,1],1150,true),
  sequence('assisted',[0,1],1250,true),
  sequence('archer',[2,3],1300,true)
 ],
 squat:[
  null,
  sequence('split',[0,1]),
  sequence('split',[2,3]),
  sequence('assisted',[2,3]),
  sequence('pistol',[0,1]),
  sequence('pistol',[2,3])
 ],
 dead:[
  null,
  sequence('deadshort',[0,1]),
  sequence('deadshort',[0,2]),
  sequence('deadshort',[0,3]),
  ...[0,1,2].map(col=>sequence('deadshort',[0,['deadlong',col]],1250)),
  sequence('weighted',[0,1,2,3],1250)
 ],
 bridge:[
  null,null,null,
  sequence('bridgelegs',[0,1]),
  sequence('bridgelegs',[1,3],950),
  sequence('bridgelegs',[2,3]),
  sequence('bridgebench',[0,1]),
  sequence('bridgebench',[2,3])
 ],
 ytw:[
  null,
  sequence('ytwbent',[0,1,2,3],1250),
  sequence('ytwmat',[0,1,2,3],1300),
  sequence('ytwmat',[0,1,2,3],[850,2700,2700,2700]),
  sequence('ytwload',[0,1,2,3],1450)
 ]
};
const images=new Map();
function readImage(name){
 if(!images.has(name)){
  images.set(name,new Promise((resolve,reject)=>{
   const image=new Image();
   image.onload=()=>resolve(image);
   image.onerror=()=>{images.delete(name);reject(new Error(name))};
   image.src='animations/'+name+'.png';
  }));
  if(images.size>5)images.delete(images.keys().next().value);
 }
 return images.get(name);
}
async function loadVariant(spec,style){
 const frames=await Promise.all(spec.map(async f=>({...f,image:await readImage(f.name)})));
 return {atlas:true,row:2*style.row+style.col,frames,duration:frames.reduce((n,f)=>n+f.delay,0)};
}

const twoRows=new Set(['push']);
const consecutiveStyles=new Set(['dead','squat','kick']);
const stackedStyles=new Set(['chest']);
const croppedStyles=new Set(['cat','calves']);
const standalone2D=new Set(['cat','hips','dead']);
const getStyle=id=>styles.find(s=>s.id===id)||styles[0];
function source(key,id){const style=getStyle(id).id;return 'animations/'+(key==='shoulders'?'shoulders-'+style:style==='2d'&&standalone2D.has(key)?key+'-2d':key)+'.gif'}
function decode(buffer){
 const a=new Uint8Array(buffer);let i=0;
 const read=()=>{if(i>=a.length)throw Error('GIF incompleto');return a[i++]};
 const word=()=>read()|read()<<8;
 const bytes=n=>{if(i+n>a.length)throw Error('GIF truncado');let out=a.subarray(i,i+n);i+=n;return out};
 const signature=String.fromCharCode(...bytes(6));if(!/^GIF8[79]a$/.test(signature))throw Error('Formato no compatible');
 const W=word(),H=word(),packed=read(),bgIdx=read();read();
 if(W<1||H<1||W*H>3000000)throw Error('GIF demasiado grande');
 const global=packed&128?bytes(3*(2**((packed&7)+1))):null;
 const initial=[0,0,0,0],screen=new Uint8ClampedArray(W*H*4);
 const frames=[];let gce={delay:100,transparent:-1,dispose:0},previous=null;
 function blocks(){const chunks=[];let total=0,n;while((n=read())!==0){chunks.push(bytes(n));total+=n}const out=new Uint8Array(total);let off=0;for(const c of chunks){out.set(c,off);off+=c.length}return out}
 function lzw(min,data,count){
   const clear=1<<min,end=clear+1;let size=min+1,next=end+1,bit=0,old=-1,first=0;
   const prefix=new Int16Array(4096),suffix=new Uint8Array(4096),stack=new Uint8Array(4097),out=new Uint8Array(count);
   let pos=0;for(let j=0;j<clear;j++)suffix[j]=j;
   function code(){let v=0;for(let j=0;j<size;j++,bit++){if(bit>=data.length*8)return -1;v|=((data[bit>>3]>>(bit&7))&1)<<j}return v}
   while(pos<count){
     let cur=code();if(cur<0||cur===end)break;
     if(cur===clear){size=min+1;next=end+1;old=-1;continue}
     if(old<0){if(cur>=clear)throw Error('LZW inválido');out[pos++]=suffix[cur];first=suffix[cur];old=cur;continue}
     const incoming=cur;let n=0;if(cur===next){stack[n++]=first;cur=old}else if(cur>next)throw Error('Diccionario GIF inválido');
     while(cur>=clear){if(cur>=next||n>=4096)throw Error('Cadena GIF inválida');stack[n++]=suffix[cur];cur=prefix[cur]}
     first=suffix[cur];stack[n++]=first;while(n&&pos<count)out[pos++]=stack[--n];
     if(next<4096){prefix[next]=old;suffix[next]=first;next++;if(next===(1<<size)&&size<12)size++}old=incoming;
   }
   if(pos!==count)throw Error('Fotograma GIF incompleto');return out;
 }
 function clearRect(x,y,w,h){for(let yy=Math.max(0,y);yy<Math.min(H,y+h);yy++)for(let xx=Math.max(0,x);xx<Math.min(W,x+w);xx++){let p=(yy*W+xx)*4;screen.set(initial,p)}}
 while(i<a.length){
  const tag=read();if(tag===0x3b)break;
  if(tag===0x21){const ext=read();if(ext===0xf9){const n=read();if(n!==4)throw Error('Extensión errónea');let flags=read(),delay=word()*10,index=read();read();gce={delay:Math.max(20,delay||100),transparent:flags&1?index:-1,dispose:(flags>>2)&7}}else blocks();continue}
  if(tag!==0x2c)throw Error('Bloque GIF no reconocido');
  if(previous){if(previous.dispose===2)clearRect(previous.x,previous.y,previous.w,previous.h);else if(previous.dispose===3&&previous.saved)screen.set(previous.saved)}
  const x=word(),y=word(),w=word(),h=word(),flags=read();
  if(!w||!h||w*h>3000000)throw Error('Dimensiones incorrectas');
  const pals=flags&128?bytes(3*(2**((flags&7)+1))):global;if(!pals)throw Error('Paleta no disponible');
  let saved=gce.dispose===3?screen.slice():null;const min=read(),data=blocks(),pix=lzw(min,data,w*h);
  const rows=[];if(flags&64){for(const [start,step] of [[0,8],[4,8],[2,4],[1,2]])for(let yy=start;yy<h;yy+=step)rows.push(yy)}else for(let yy=0;yy<h;yy++)rows.push(yy);
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){let idx=pix[yy*w+xx];if(idx===gce.transparent||x+xx>=W||y+rows[yy]>=H)continue;let pi=idx*3,p=((y+rows[yy])*W+x+xx)*4;screen[p]=pals[pi];screen[p+1]=pals[pi+1];screen[p+2]=pals[pi+2];screen[p+3]=255}
  frames.push({pixels:screen.slice(),delay:gce.delay});previous={x,y,w,h,dispose:gce.dispose,saved};gce={delay:100,transparent:-1,dispose:0};
  if(frames.length>150)throw Error('Demasiados fotogramas');
 }
 if(!frames.length)throw Error('Animación vacía');
 return {width:W,height:H,frames,duration:frames.reduce((n,f)=>n+f.delay,0)};
}
const cache=new Map();
async function fetchGif(url){
 if(cache.has(url))return cache.get(url);
 let p=fetch(url).then(r=>{if(!r.ok)throw Error('No se pudo cargar la animación');return r.arrayBuffer()}).then(decode);
 cache.set(url,p);while(cache.size>4)cache.delete(cache.keys().next().value);
 try{return await p}catch(e){cache.delete(url);throw e}
}
let raf=0,generation=0;
function stop(){generation++;cancelAnimationFrame(raf)}
function mount(el,key,id,level,crop,variant){
 stop();const token=generation;const style=getStyle(id);id=style.id;const standalone=standalone2D.has(key);
 const spec=variants[key]?.[level-1];
 const sheet=spec?null:sheetFor(key,id);
 const hold=level===1&&(key==='dead'||key==='bridge');
 el.innerHTML='';
 const canvas=document.createElement('canvas');canvas.width=352;canvas.height=352;canvas.className='gif-canvas';canvas.setAttribute('aria-hidden','true');
 const controls=document.createElement('div');controls.className='motion-controls gif-controls';
 const tag=document.createElement('span');tag.className='motion-label';const label=variant||style.name;tag.textContent='Cargando…';
 const speed=document.createElement('button');speed.type='button';speed.className='motion-btn';speed.textContent='1×';speed.setAttribute('aria-label','Cambiar velocidad de demostración');
 const btn=document.createElement('button');btn.type='button';btn.className='motion-btn';btn.textContent='Pausar';btn.setAttribute('aria-label','Pausar demostración');
 const guide=document.createElement('button');guide.type='button';guide.className='motion-btn';guide.textContent='Guía';guide.setAttribute('aria-label','Ver ilustración original');
 controls.append(tag,speed,btn,guide);el.append(canvas,controls);
 const ctx=canvas.getContext('2d');const off=document.createElement('canvas');const octx=off.getContext('2d');
 let rate=1,isPaused=window.matchMedia('(prefers-reduced-motion: reduce)').matches,elapsed=0,last=null,lastFrame=-1,showGuide=false,gif=null;let poster=new Image();poster.src=key==='stepjack'?'animations/stepjack.png':'rutina.png';
 if(isPaused){btn.textContent='Animar';btn.setAttribute('aria-label','Reproducir demostración')}
 ctx.fillStyle='#f0f3ed';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#36544a';ctx.font='16px system-ui';ctx.textAlign='center';ctx.fillText('Cargando demostración…',176,176);
 function drawGuide(){ctx.save();ctx.scale(canvas.width/352,canvas.height/352);drawPoster();ctx.restore()}
 function drawPoster(){if(!poster.complete||!poster.naturalWidth)return;const [x,y,w,h]=crop||[0,0,poster.naturalWidth,poster.naturalHeight],scale=Math.min(320/w,318/h);ctx.fillStyle='#f8f7f2';ctx.fillRect(0,0,352,352);ctx.drawImage(poster,x,y,w,h,(352-w*scale)/2,(352-h*scale)/2,w*scale,h*scale)}
 function step(ts){
  if(generation!==token)return;
  if(last===null)last=ts;if(!isPaused&&!showGuide)elapsed+=Math.min(ts-last,200)*rate;last=ts;
  if(showGuide){drawGuide()}else if(gif){
   let at=hold?Math.min(elapsed,gif.duration-1):elapsed%gif.duration,idx=0;while(idx<gif.frames.length-1&&at>=gif.frames[idx].delay){at-=gif.frames[idx].delay;idx++}
   if(idx!==lastFrame&&gif.atlas){
    lastFrame=idx;
    const f=gif.frames[idx],image=f.image;
    const compact=f.name==='stepjack';
    const size=compact?2:4;
    const w=image.naturalWidth/size,h=image.naturalHeight/size;
    const col=f.col%size,row=compact?Math.floor(f.col/size):gif.row;
    ctx.save();
    if(f.flip){ctx.translate(canvas.width,0);ctx.scale(-1,1)}
    ctx.drawImage(image,col*w+1,row*h+1,w-2,h-2,0,0,canvas.width,canvas.height);
    ctx.restore();
   }else if(idx!==lastFrame&&gif.image){
    lastFrame=idx;
    const {width:w,height:h,image,row}=gif,f=gif.frames[idx];
    ctx.save();
    if(f.flip){ctx.translate(canvas.width,0);ctx.scale(-1,1)}
    ctx.drawImage(image,f.col*w+2,row*h+2,w-4,h-4,0,0,canvas.width,canvas.height);
    ctx.restore();
   }else if(idx!==lastFrame){lastFrame=idx;octx.putImageData(new ImageData(gif.frames[idx].pixels,gif.width,gif.height),0,0);const split=!standalone&&key!=='shoulders'&&!consecutiveStyles.has(key)&&!stackedStyles.has(key)&&!croppedStyles.has(key),rowsOnly=twoRows.has(key);const w=gif.width/(split&&!rowsOnly?2:1),h=gif.height/(split?2:1);ctx.fillStyle='#f9faf7';ctx.fillRect(0,0,352,352);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';const scale=Math.min(352/w,352/h);ctx.save();if(gif.frames[idx].flip){ctx.translate(352,0);ctx.scale(-1,1)}ctx.drawImage(off,split&&!rowsOnly?style.col*w:0,split?style.row*h:0,w,h,(352-w*scale)/2,(352-h*scale)/2,w*scale,h*scale);ctx.restore()}
  }raf=requestAnimationFrame(step);
 }
 btn.onclick=()=>{isPaused=!isPaused;btn.textContent=isPaused?'Animar':'Pausar';btn.setAttribute('aria-label',isPaused?'Reproducir demostración':'Pausar demostración')};
 speed.onclick=()=>{rate=rate===1?.5:1;speed.textContent=rate===1?'1×':'0,5×'};
 guide.onclick=()=>{showGuide=!showGuide;lastFrame=-1;tag.textContent=showGuide?'Ilustración original':label;guide.textContent=showGuide?'Animar':'Guía';guide.setAttribute('aria-label',showGuide?'Volver a la animación':'Ver ilustración original');speed.disabled=showGuide;btn.disabled=showGuide};
 const request=spec?loadVariant(spec,style):sheet?loadSheet(sheet,key):fetchGif(source(key,id));
 request.then(result=>{if(generation!==token)return;gif=result;
 if(spec){
  canvas.width=canvas.height=Math.round(gif.frames[0].image.naturalWidth/(key==='stepjack'?2:4));
  // Start on the distinguishing pose, including when reduced motion is enabled.
  const peak=key==='stepjack'?Math.min(level,3):key==='hug'?[1,2,3,3][level-1]:key==='cross'&&level>1?2:1;
  elapsed=gif.frames.slice(0,peak).reduce((total,f)=>total+f.delay,0);
 }else if(sheet){
  canvas.width=canvas.height=Math.round(gif.width);
 }else if(!standalone){if(key==='breathe'){gif={...gif,frames:gif.frames.map(f=>({...f,delay:f.delay*2})),duration:gif.duration*2}}if(key==='calves'){const sourceW=gif.width,real=style.id==='real',x=real||style.id==='2d'?0:215,W=real?263:style.id==='2d'?215:137,H=real?261:215;const frames=Array.from({length:4},(_,i)=>{const pixels=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++){const f=real?i:y<86?i:i+4,sy=real?y:y<86?266+y:y-86;const start=(sy*sourceW+x)*4;pixels.set(gif.frames[f].pixels.subarray(start,start+W*4),y*W*4)}return{pixels,delay:i===3?2300:650}});gif={...gif,width:W,height:H,frames,duration:frames.reduce((n,f)=>n+f.delay,0)}}else if(croppedStyles.has(key)){const W=gif.width,H=240,offset=style.id==='real'?0:1;const frames=Array.from({length:4},(_,i)=>{const src=gif.frames[2*i+offset],y=i<2?0:60;return{pixels:src.pixels.slice(y*W*4,(y+H)*W*4),delay:550}});gif={...gif,width:W,height:H,frames,duration:2200}}if(key==='bridge'){const frames=gif.frames.slice(0,6).map(f=>({...f,delay:480}));
 if(!hold){
  if(level===3)frames[5].delay=2200;
  frames.push(...frames.slice(1,-1).reverse());
 }gif={...gif,frames,duration:frames.reduce((n,f)=>n+f.delay,0)}}if(stackedStyles.has(key)){
 const W=gif.width,index=style.row*2+style.col,sourceOffsets=[[[0,0,263]],[[0,267,85],[4,0,174]],[[4,178,174],[8,0,84]],[[8,89,263]]],H=sourceOffsets[index].reduce((n,f)=>n+f[2],0);
 const frames=Array.from({length:4},(_,i)=>{const pixels=new Uint8ClampedArray(W*H*4);let y=0;for(const [base,offset,n] of sourceOffsets[index]){const rows=Math.min(n,H-y);pixels.set(gif.frames[base+i].pixels.subarray(offset*W*4,(offset+rows)*W*4),y*W*4);y+=rows}return{pixels,delay:650}});gif={...gif,width:W,height:H,frames,duration:2600};
 }if(consecutiveStyles.has(key)){const index=style.row*2+style.col;const frames=gif.frames.filter((_,i)=>i%4===index).map(f=>({...f,delay:650}));gif={...gif,frames,duration:frames.reduce((n,f)=>n+f.delay,0)}}if(['kick','chest','calves'].includes(key)){const frames=[...gif.frames,...gif.frames.map(f=>({...f,flip:true}))];gif={...gif,frames,duration:frames.reduce((n,f)=>n+f.delay,0)}}}if(!sheet&&!spec){off.width=gif.width;off.height=gif.height;}tag.textContent=label;raf=requestAnimationFrame(step)}).catch(()=>{if(generation!==token)return;tag.textContent='No se pudo cargar la demostración';
 ctx.clearRect(0,0,canvas.width,canvas.height);
 speed.disabled=true;guide.disabled=true;
 btn.disabled=false;btn.textContent='Reintentar';btn.setAttribute('aria-label','Reintentar carga');
 btn.onclick=()=>mount(el,key,id,level,crop,variant);
 });
}
window.MorningGif={styles,keys,source,getStyle,mount,stop,decode};
})();
