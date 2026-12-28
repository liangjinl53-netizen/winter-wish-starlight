(()=>{
'use strict';
const $=id=>document.getElementById(id),page=document.body, music=$('music'),heart=$('heart'),sound=$('sound'),back=$('back'),cover=$('cover'),progress=$('progress');
let canvas=$('scene'), render;
let state='cover',clock=0,t=-1,h=-1,last=performance.now(),cx=0,cy=0,x=0,y=0,down=null,hold=-1,idx=0,beat=0,muted=false,startClock=0,origin=-1,free=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,beats=[0,.76,1.35,1.82,2.20,2.54],duration=2.98;
const bound=(f,a,b)=>Math.max(a,Math.min(b,f));
function calm(){down=null;hold=-1;idx=0;page.classList.remove('hold');heart.pause();beat=0}
function scene(name){
 state=page.dataset.state=name;
 back.querySelector('span').textContent=h<0?'重播':'返回玫瑰';
 if(name==='cover'||name==='film'||name==='rose')$('final').setAttribute('aria-hidden','true');
 else if(name==='field')$('final').removeAttribute('aria-hidden');
}
function resume(){
 if(muted||t<0||document.hidden)return;
 music.muted=false;let p=music.play();
 if(p)p.catch(()=>{if(!muted&&!document.hidden&&music.paused){free=true;sound.setAttribute('aria-pressed','false')}});
}
music.addEventListener('playing',()=>{sound.classList.toggle('playing',!muted);sound.setAttribute('aria-pressed',String(!muted))});
music.addEventListener('pause',()=>sound.classList.remove('playing'));
function start(){
 calm();x=cx=y=cy=0;h=-1;t=0;startClock=clock;origin=-1;free=muted;scene('film');
 try{music.currentTime=0}catch{}resume()
}
cover.addEventListener('click',start);
sound.addEventListener('click',()=>{
 muted=sound.getAttribute('aria-pressed')==='true';
 sound.setAttribute('aria-pressed',String(!muted));music.muted=heart.muted=muted;
 sound.classList.toggle('playing',!muted&&!music.paused);
 if(muted)heart.pause();else if(music.paused){if(music.error)music.load();if(t>=0&&music.duration>0){try{music.currentTime=t%music.duration}catch{}}resume()}
});
back.addEventListener('click',()=>{
 if(h<0)start();else{calm();h=-1;x=cx=y=cy=0;scene('rose');resume()}
});
function charge(){
 if(state!=='rose'||hold>=0)return;
 hold=clock;idx=0;progress.setAttribute('stroke-dashoffset',1);
 page.classList.add('hold');pulse();
}
function pulse(){
 if(muted)return;heart.muted=false;heart.volume=.84;
 try{heart.currentTime=0;heart.play()?.catch(()=>{})}catch{}
}
function pointer(e){
 if(e.isPrimary===false||state!=='rose'&&state!=='field')return;
 if(e.cancelable)e.preventDefault();
 down={id:e.pointerId,l:e.clientX,r:e.clientY,ox:cx,oy:cy,moved:false};
 try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
 if(state==='rose'&&(e.target!==canvas||e.clientX>innerWidth*.07&&e.clientX<innerWidth*.93&&e.clientY>innerHeight*.18&&e.clientY<innerHeight*.8))charge();
}
function drag(e){
 if(!down||down.id!==e.pointerId)return;
 let dx=e.clientX-down.l,dy=e.clientY-down.r;
 if(!down.moved&&Math.hypot(dx,dy)<13)return;
 if(!down.moved){down.moved=true;hold=-1;page.classList.remove('hold');heart.pause()}
 let field=state==='field';
 cx=bound(down.ox-dx/innerWidth*(field?2.3:1.56),field?-1.04:-.92,field?1.04:.92);
 cy=bound(down.oy+dy/innerHeight*(field?1.82:.84),field?-.45:-.27,field?.45:.27);
}
function release(e){
 if(down&&down.id===e.pointerId){
  if(!down.moved&&e.type==='pointerup'&&render.tap)render.tap(e.clientX,e.clientY,clock);
  calm()
 }
}
function wire(el){
 el.addEventListener('pointerdown',pointer);el.addEventListener('pointermove',drag);
 el.addEventListener('pointercancel',release);el.addEventListener('pointerup',release);el.addEventListener('lostpointercapture',release);
}
wire($('press'));$('press').addEventListener('click',e=>{if(e.detail===0)charge()});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&h>=0)back.click();if(e.code==='Space'&&e.target===page&&!e.repeat){e.preventDefault();if(t<0)start();else charge()}});
window.addEventListener('keyup',e=>{if(e.code==='Space'&&e.target===page)calm()});
window.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{
 last=performance.now();calm();
 if(document.hidden)music.pause();else resume()
});
function lite(){
 const next=document.createElement('canvas');next.id='scene';canvas.replaceWith(next);canvas=next;
 render=createFallback(canvas);page.dataset.mode='canvas';wire(canvas)
}
try{
 render=cinema(canvas);page.dataset.mode='webgl';wire(canvas);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(page.dataset.mode==='webgl')lite()},{once:true});
}catch(e){console.warn('Using Canvas for this display.',e.message);lite()}
function tick(now){
 if(document.hidden){last=now;requestAnimationFrame(tick);return}
 const dt=Math.max(0,(now-last)/1000);last=now;clock+=dt;
 if(t>=0){
  const wall=clock-startClock;
  if(state==='film'){
   const pos=music.currentTime||0;
   if(!free&&pos>.001&&!music.paused&&origin<0){origin=wall-pos;if(origin>1.8)free=true}
   if(!free&&(music.error||wall>1.8&&origin<0||origin>=0&&wall-pos-origin>1.65))free=true;
   if(free)t=Math.max(t+dt,wall-.12);
   else if(origin>=0)t=Math.max(t,pos);
   if(t>=15.65){scene('rose');if(music.paused&&!muted)resume()}
  }else t+=dt;
 }
 let k=0;
 if(hold>=0){
  const u=clock-hold;
  while(idx<beats.length&&beats[idx]<=u){if(idx>0)pulse();idx++}
  k=bound(u/duration,0,1);
  let since=u-beats[Math.max(idx-1,0)];beat=Math.exp(-since*12)+.58*Math.exp(-Math.pow((since-.16)*24,2))+.43*k;
  progress.setAttribute('stroke-dashoffset',String(1-k));
  if(k>=1){h=0;calm();scene('flight');cx=cy=0}
 }else beat*=Math.exp(-dt*6);
 if(h>=0){h+=Math.min(dt,.19);if(h>=10.15&&state!=='field')scene('field')}
 x+=(cx-x)*(1-Math.exp(-5*dt));y+=(cy-y)*(1-Math.exp(-5*dt));
 const ft=reduce?.26:1;
 const flash=(t>=0?.49*Math.exp(-Math.abs(t-10.58)*4.1)+.26*Math.exp(-Math.abs(t-3.06)*6):0)+(h<0?0:.34*Math.exp(-Math.abs(h-.6)*3)+.31*Math.exp(-Math.abs(h-7.65)*1.35))+.18*beat;
 $('light').style.opacity=String(flash*ft);
 const gain=hold<0?.90:.46;
 if(Math.abs(music.volume-gain)>.02)music.volume=bound(music.volume+(gain-music.volume)*Math.min(1,dt*8),0,1);
 try{render(t,h,clock,x,y,beat,reduce)}catch(e){
  if(page.dataset.mode==='webgl'){console.warn('Graphics fallback',e);lite()}else console.error(e)
 }
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick);
})();
