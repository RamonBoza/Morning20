/* Local GIF player with frame decoding, seeking and playback-rate controls. */
(function(){
'use strict';
const styles=[
 {id:'real',name:'Realista',description:'Aspecto de vídeo deportivo',row:0,col:0},
 {id:'3d',name:'Personaje 3D',description:'Entrenador animado con volumen',row:0,col:1},
 {id:'2d',name:'Ilustración 2D',description:'Dibujo deportivo con líneas claras',row:1,col:0},
 {id:'anatomy',name:'Anatómico',description:'Zonas musculares destacadas',row:1,col:1}
];
const keys=['shoulders','cat','hips','ankles','knees','hug','cross','kick','push','squat','dead','bridge','ytw','calves','chest','breathe'];
const available=new Set(['shoulders','ytw','ankles','bridge','breathe']);
const twoRows=new Set(['push']);
const consecutiveStyles=new Set(['hug','dead','squat','kick','cross']);
const stackedStyles=new Set(['chest']);
const croppedStyles=new Set(['cat','knees','calves']);
const standalone2D=new Set(['cat','hips','knees','dead']);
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
function mount(el,key,id,level,crop){
 stop();const token=generation;let style=getStyle(id);const standalone=style.id==='2d'&&standalone2D.has(key);
 if(!standalone&&!available.has(key)&&!consecutiveStyles.has(key)&&!stackedStyles.has(key)&&!(croppedStyles.has(key)&&(key==='knees'||key==='calves'&&style.id!=='3d'||key==='cat'&&['real','3d'].includes(style.id)))&&!(twoRows.has(key)&&['real','2d'].includes(style.id))){window.MorningMotion.mount(el,key,level,crop,style.id,style.name+' · animación ilustrada');return}
 el.innerHTML='';
 const canvas=document.createElement('canvas');canvas.width=352;canvas.height=352;canvas.className='gif-canvas';canvas.setAttribute('aria-hidden','true');
 const controls=document.createElement('div');controls.className='motion-controls gif-controls';
 const tag=document.createElement('span');tag.className='motion-label';const label=(key==='kick'||key==='knees'&&standalone)&&level===1?'Referencia libre · apoyo opcional':level>1?'Nivel 1 · referencia':(key==='dead'||key==='bridge')?'Colócate y mantén':style.name;tag.textContent='Cargando…';
 const speed=document.createElement('button');speed.type='button';speed.className='motion-btn';speed.textContent='1×';speed.setAttribute('aria-label','Cambiar velocidad de demostración');
 const btn=document.createElement('button');btn.type='button';btn.className='motion-btn';btn.textContent='Pausar';btn.setAttribute('aria-label','Pausar demostración');
 const guide=document.createElement('button');guide.type='button';guide.className='motion-btn';guide.textContent='Guía';guide.setAttribute('aria-label','Ver ilustración original');
 controls.append(tag,speed,btn,guide);el.append(canvas,controls);
 const ctx=canvas.getContext('2d');const off=document.createElement('canvas');const octx=off.getContext('2d');
 let rate=1,isPaused=window.matchMedia('(prefers-reduced-motion: reduce)').matches,elapsed=0,last=null,lastFrame=-1,showGuide=false,gif=null;let poster=new Image();poster.src='rutina.png';
 if(isPaused){btn.textContent='Animar';btn.setAttribute('aria-label','Reproducir demostración')}
 ctx.fillStyle='#f0f3ed';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#36544a';ctx.font='16px system-ui';ctx.textAlign='center';ctx.fillText('Cargando demostración…',176,176);
 function drawGuide(){if(!poster.complete||!poster.naturalWidth)return;const [x,y,w,h]=crop,scale=Math.min(320/w,318/h);ctx.fillStyle='#f8f7f2';ctx.fillRect(0,0,352,352);ctx.drawImage(poster,x,y,w,h,(352-w*scale)/2,(352-h*scale)/2,w*scale,h*scale)}
 function step(ts){
  if(generation!==token)return;
  if(last===null)last=ts;if(!isPaused&&!showGuide)elapsed+=Math.min(ts-last,200)*rate;last=ts;
  if(showGuide){drawGuide()}else if(gif){
   let at=(key==='dead'||key==='bridge')?Math.min(elapsed,gif.duration-1):elapsed%gif.duration,idx=0;while(idx<gif.frames.length-1&&at>=gif.frames[idx].delay){at-=gif.frames[idx].delay;idx++}
   if(idx!==lastFrame){lastFrame=idx;octx.putImageData(new ImageData(gif.frames[idx].pixels,gif.width,gif.height),0,0);const split=!standalone&&key!=='shoulders'&&!consecutiveStyles.has(key)&&!stackedStyles.has(key)&&!croppedStyles.has(key),rowsOnly=twoRows.has(key);const w=gif.width/(split&&!rowsOnly?2:1),h=gif.height/(split?2:1);ctx.fillStyle='#f9faf7';ctx.fillRect(0,0,352,352);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';const scale=Math.min(352/w,352/h);ctx.save();if(gif.frames[idx].flip){ctx.translate(352,0);ctx.scale(-1,1)}ctx.drawImage(off,split&&!rowsOnly?style.col*w:0,split?style.row*h:0,w,h,(352-w*scale)/2,(352-h*scale)/2,w*scale,h*scale);ctx.restore()}
  }raf=requestAnimationFrame(step);
 }
 btn.onclick=()=>{isPaused=!isPaused;btn.textContent=isPaused?'Animar':'Pausar';btn.setAttribute('aria-label',isPaused?'Reproducir demostración':'Pausar demostración')};
 speed.onclick=()=>{rate=rate===1?.5:1;speed.textContent=rate===1?'1×':'0,5×'};
 guide.onclick=()=>{showGuide=!showGuide;lastFrame=-1;tag.textContent=showGuide?'Ilustración original':label;guide.textContent=showGuide?'Animar':'Guía';guide.setAttribute('aria-label',showGuide?'Volver a la animación':'Ver ilustración original');speed.disabled=showGuide;btn.disabled=showGuide};
 fetchGif(source(key,id)).then(result=>{if(generation!==token)return;gif=result;if(!standalone){if(key==='breathe'){gif={...gif,frames:gif.frames.map(f=>({...f,delay:f.delay*2})),duration:gif.duration*2}}if(key==='calves'){const sourceW=gif.width,real=style.id==='real',x=real||style.id==='2d'?0:215,W=real?263:style.id==='2d'?215:137,H=real?261:215;const frames=Array.from({length:4},(_,i)=>{const pixels=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++){const f=real?i:y<86?i:i+4,sy=real?y:y<86?266+y:y-86;const start=(sy*sourceW+x)*4;pixels.set(gif.frames[f].pixels.subarray(start,start+W*4),y*W*4)}return{pixels,delay:i===3?2300:650}});gif={...gif,width:W,height:H,frames,duration:frames.reduce((n,f)=>n+f.delay,0)}}else if(key==='knees'){const spec={real:[300,[0,2,0]],'3d':[251,[7,5,7]],'2d':[251,[4,6,4]],anatomy:[202,[11,10,11]]}[style.id],W=gif.width,H=spec[0];const frames=spec[1].map((i,j)=>({pixels:gif.frames[i].pixels.slice(0,W*H*4),delay:j===1?650:400}));gif={...gif,width:W,height:H,frames,duration:frames.reduce((n,f)=>n+f.delay,0)}}else if(croppedStyles.has(key)){const W=gif.width,H=240,offset=style.id==='real'?0:1;const frames=Array.from({length:4},(_,i)=>{const src=gif.frames[2*i+offset],y=i<2?0:60;return{pixels:src.pixels.slice(y*W*4,(y+H)*W*4),delay:550}});gif={...gif,width:W,height:H,frames,duration:2200}}if(key==='bridge'){const frames=gif.frames.slice(0,6);gif={...gif,frames,duration:frames.reduce((n,f)=>n+f.delay,0)}}if(stackedStyles.has(key)){
 const W=gif.width,index=style.row*2+style.col,sourceOffsets=[[[0,0,263]],[[0,267,85],[4,0,174]],[[4,178,174],[8,0,84]],[[8,89,263]]],H=sourceOffsets[index].reduce((n,f)=>n+f[2],0);
 const frames=Array.from({length:4},(_,i)=>{const pixels=new Uint8ClampedArray(W*H*4);let y=0;for(const [base,offset,n] of sourceOffsets[index]){const rows=Math.min(n,H-y);pixels.set(gif.frames[base+i].pixels.subarray(offset*W*4,(offset+rows)*W*4),y*W*4);y+=rows}return{pixels,delay:650}});gif={...gif,width:W,height:H,frames,duration:2600};
 }if(consecutiveStyles.has(key)){const index=style.row*2+style.col;const frames=gif.frames.filter((_,i)=>i%4===index).map(f=>({...f,delay:650}));if(key==='cross')frames.push(frames[1]);gif={...gif,frames,duration:frames.reduce((n,f)=>n+f.delay,0)}}if(['kick','chest','calves','knees'].includes(key)){const frames=[...gif.frames,...gif.frames.map(f=>({...f,flip:true}))];gif={...gif,frames,duration:frames.reduce((n,f)=>n+f.delay,0)}}}off.width=gif.width;off.height=gif.height;tag.textContent=label;raf=requestAnimationFrame(step)}).catch(()=>{if(generation!==token)return;tag.textContent='Esquema de referencia';window.MorningMotion.mount(el,key,level,crop,style.id,style.name+' · esquema de reserva (error de carga)')});
}
window.MorningGif={styles,keys,source,getStyle,mount,stop,decode};
})();
