/* Decode each GIF frame using the browser's static image decoder, then composite
   it on a small canvas. This avoids relying on Safari's animated-image autoplay. */
const WelcomeGif=(()=>{
 const LIMIT=6*1024*1024,MAX_FRAMES=2000,MAX_PIXELS=16*1024*1024;
 const fail=()=>{throw new Error("請選擇有效的 GIF 動畫")};
 const u16=(b,p)=>b[p]|b[p+1]<<8;
 const delay=cs=>cs<2?100:Math.max(20,cs*10);
 function parse(input){
  const b=input instanceof Uint8Array?input:new Uint8Array(input);
  if(b.length<14||b.length>LIMIT||String.fromCharCode(...b.subarray(0,6)).match(/^GIF8[79]a$/)===null)fail();
  const width=u16(b,6),height=u16(b,8);if(!width||!height||width*height>MAX_PIXELS)fail();
  let p=13,global,background=null;
  const take=n=>{if(p+n>b.length)fail();const value=b.subarray(p,p+n);p+=n;return value};
  const byte=()=>take(1)[0];
  const table=packed=>take(3*(2<<(packed&7)));
  const blocks=()=>{while(true){const n=byte();if(!n)return;take(n)}};
  if(b[10]&128){global=table(b[10]);const n=b[11]*3;if(n+2<global.length)background=Array.from(global.subarray(n,n+3))}
  const frames=[];let control={duration:100,disposal:0,transparent:null},ended=false;
  while(p<b.length){
   const type=byte();
   if(type===0x3b){ended=true;break}
   if(type===0x21){
    const label=byte();
    if(label===0xf9){
     if(byte()!==4)fail();
     const data=take(4);if(byte()!==0)fail();
     control={duration:delay(u16(data,1)),disposal:(data[0]>>2)&7,transparent:data[0]&1?data[3]:null};
    }else blocks();
    continue;
   }
   if(type!==0x2c||frames.length>=MAX_FRAMES)fail();
   const desc=take(9),x=u16(desc,0),y=u16(desc,2),w=u16(desc,4),h=u16(desc,6),packed=desc[8];
   if(!w||!h||w*h>MAX_PIXELS||x+w>width||y+h>height)fail();
   const colors=packed&128?table(packed):global;if(!colors)fail();
   const start=p,minCode=byte();if(minCode<2||minCode>8)fail();blocks();
   frames.push({x,y,w,h,interlace:!!(packed&64),colors,data:b.subarray(start,p),...control});
   control={duration:100,disposal:0,transparent:null};
  }
  if(!ended||!frames.length)fail();
  return {width,height,background,frames,duration:frames.reduce((sum,f)=>sum+f.duration,0)};
 }
 function frameBytes(f){
  const n=f.colors.length/3,tableSize=Math.log2(n)-1;
  const le=v=>[v&255,v>>8&255];
  const header=new Uint8Array([71,73,70,56,57,97,...le(f.w),...le(f.h),128|112|tableSize,0,0]);
  const control=new Uint8Array([0x21,0xf9,4,4|(f.transparent===null?0:1),0,0,f.transparent??0,0]);
  const desc=new Uint8Array([0x2c,0,0,0,0,...le(f.w),...le(f.h),f.interlace?64:0]);
  const out=new Uint8Array(header.length+f.colors.length+control.length+desc.length+f.data.length+1);
  let p=0;for(const part of [header,f.colors,control,desc,f.data,new Uint8Array([0x3b])]){out.set(part,p);p+=part.length}
  return out;
 }
 function loadFrame(f){
  return new Promise((resolve,reject)=>{
   const url=URL.createObjectURL(new Blob([frameBytes(f)],{type:"image/gif"})),image=new Image();
   const finish=ok=>{image.onload=image.onerror=null;URL.revokeObjectURL(url);ok?resolve(image):reject(new Error("GIF 畫格無法解碼"))};
   image.onload=()=>finish(true);image.onerror=()=>finish(false);image.src=url;
  });
 }
 function player(gif,canvas,{onFrame=()=>{},onError=()=>{}}={}){
  const scale=Math.min(1,640/Math.max(gif.width,gif.height));
  canvas.width=Math.max(1,Math.round(gif.width*scale));canvas.height=Math.max(1,Math.round(gif.height*scale));
  const ctx=canvas.getContext("2d",{alpha:true});if(!ctx)throw new Error("GIF 播放器無法啟動");
  const sx=canvas.width/gif.width,sy=canvas.height/gif.height;
  let cancelled=false,timer=0,previous=null,saved=null,index=0;
  function clearFrame(f){
   const x=Math.round(f.x*sx),y=Math.round(f.y*sy),w=Math.round((f.x+f.w)*sx)-x,h=Math.round((f.y+f.h)*sy)-y;
   ctx.clearRect(x,y,w,h);
   if(f.transparent===null&&gif.background){ctx.fillStyle="rgb("+gif.background.join(",")+")";ctx.fillRect(x,y,w,h)}
  }
  function reset(){
   ctx.clearRect(0,0,canvas.width,canvas.height);
   if(gif.frames[0].transparent===null&&gif.background){ctx.fillStyle="rgb("+gif.background.join(",")+")";ctx.fillRect(0,0,canvas.width,canvas.height)}
   previous=null;saved=null;
  }
  async function next(){
   try{
    const f=gif.frames[index],image=await loadFrame(f);if(cancelled)return;
    if(index===0)reset();
    else if(previous?.disposal===2)clearFrame(previous);
    else if(previous?.disposal===3&&saved)ctx.putImageData(saved,0,0);
    saved=f.disposal===3?ctx.getImageData(0,0,canvas.width,canvas.height):null;
    const x=Math.round(f.x*sx),y=Math.round(f.y*sy),w=Math.round((f.x+f.w)*sx)-x,h=Math.round((f.y+f.h)*sy)-y;
    ctx.drawImage(image,x,y,w,h);previous=f;
    canvas.dataset.frame=String(index+1);canvas.dataset.frameCount=String(gif.frames.length);onFrame(index,gif);
    if(cancelled)return;
    index=(index+1)%gif.frames.length;timer=setTimeout(next,f.duration);
   }catch(err){if(!cancelled){cancelled=true;onError(err)}}
  }
  next();
  return {stop(){cancelled=true;clearTimeout(timer);saved=null}};
 }
 return {parse,frameBytes,player};
})();
