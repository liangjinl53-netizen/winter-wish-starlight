(()=>{
'use strict';
const $=id=>document.getElementById(id),page=document.body, music=$('music'),encore=$('encore'),heart=$('heart'),sound=$('sound'),back=$('back'),cover=$('cover'),progress=$('progress');
let canvas=$('scene'),render,state='film',clock=0,t=0,h=-1,last=0,cx=0,cy=0,x=0,y=0,down=null;
let hold=false,idx=0,beat=0,muted=false,started=false,prepared=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const bound=(f,a,b)=>Math.max(a,Math.min(b,f));
// Media time in seconds -> original camera, petal and shader keyframes.
// A monotone cubic tangent keeps the camera continuous at each transient.
function trackMap(points){
 const end=points.length-1;
 const speed=points.slice(1).map(([at,v],i)=>(v-points[i][1])/(at-points[i][0]));
 const slopes=points.map((_,i)=>{
  if(i===0)return speed[0];if(i===end)return 1;
  return 2*speed[i-1]*speed[i]/(speed[i-1]+speed[i]);
 });
 return time=>{
  if(time>=points[end][0])return points[end][1]+time-points[end][0];
  let i=0;while(points[i+1][0]<time)i++;
  const [a,y]=points[i],[b,z]=points[i+1],width=b-a,u=bound((time-a)/width,0,1);
  return y+(z-y)*u*u*(3-2*u)+u*(1-u)*width*((1-u)*slopes[i]-u*slopes[i+1]);
 };
}
const impactAt=.9636, fullAt=12.2717, flightAt=3.1695, fieldAt=13.038;
const intro=trackMap([[0,0],[.2902,.92],[impactAt,3],[1.6834,3.78],[2.9954,4.62],
 [4.3073,5.53],[5.6308,7.59],[7.2911,9.07],[8.3476,9.99],[9.5434,10.50],
 [10.449,11.29],[11.2849,12.92],[11.9931,14.31],[fullAt,15.25],[13.4792,16.51],[14.2803,17.32]]);
const flight=trackMap([[flightAt,0],[4.2609,1.31],[5.538,2.32],[6.1533,3.11],
 [8.4753,5.36],[9.021,5.9],[10.1123,7.63],[11.459,8.45],[fieldAt,10.15]]);
const beats=[0,.737,1.3351,1.858,2.29,2.6239];
function shine(v,at,rise,tail){
 let z=v-at;return z<0?Math.exp(-z*z/(rise*rise)):Math.exp(-z/tail)
}
// The media clock leads when available. A denied play or a network stall
// must never park the camera. Late audio joins the elapsed scene.
let active=music,age=0,savedIntro=0,anchor=0,run=0,blocked=false,requested=false;
let reading=-1,movedAt=0,correctedAt=-Infinity;
function indicator(){
 const on=!muted&&!blocked;
 sound.classList.toggle('playing',on&&!active.paused&&active.readyState>=2);
 sound.setAttribute('aria-pressed',String(on));
 sound.setAttribute('aria-label',on?'关闭音乐':'开启音乐');
 sound.toggleAttribute('data-blocked',blocked&&!muted);
}
function seekTo(el,when){
 const at=Number.isFinite(el.duration)&&el.duration>0?when%el.duration:when;
 if(Math.abs(el.currentTime-at)>.018)try{el.currentTime=at}catch{}
}
function elapsed(){
 const now=performance.now(),dt=Math.max(0,(now-anchor)*.001);
 anchor=now;
 const p=active.currentTime,span=active===music?14.2803:fieldAt;
 if(p!==reading){reading=p;movedAt=now}
 const audioReady=!muted&&!active.paused&&!active.seeking&&!active.error&&active.readyState>=2;
 if(age<span&&audioReady&&now-movedAt<170&&p>.001){
   if(p+.125<age&&now-correctedAt>1250){
    correctedAt=now;seekTo(active,age);
   }else if(p+.125>=age){
    age=Math.max(age,p);return age;
   }
 }
 age+=dt;return age;
}
function play(){
 if(!started||muted||document.hidden||requested||!active.paused&&!active.error)return;
 const id=++run,el=active;
 if(el.error)el.load();
 el.muted=false;
 seekTo(el,age);
 requested=true;
 const failed=()=>{if(id===run){requested=false;blocked=true;indicator()}};
 try{
  const promise=el.play();
  if(promise)promise.then(()=>{if(id===run){requested=false;blocked=false;indicator()}},failed);
  else requested=false
 }catch{failed()}
}
function stopAudio(){
 ++run;requested=false;active.pause();indicator()
}
function select(el,pos){
 stopAudio();
 // Park the second track at the cut while the user views the bouquet.
 if(active===encore&&el===music&&encore.readyState>=1)try{encore.currentTime=0}catch{}
 active=el;age=pos;anchor=performance.now();
 reading=-1;movedAt=anchor;correctedAt=-Infinity;
 seekTo(el,pos);el.volume=el===encore?.49:.9;
 page.dataset.track=el.id;play();indicator()
}
for(const el of [music,encore]){
 el.addEventListener('playing',()=>{
  if(el!==active||muted||document.hidden){el.pause();return}
  blocked=false;requested=false;
  if(age<(el===music?14.2803:fieldAt)&&age>el.currentTime+.125&&performance.now()-correctedAt>1250){
   correctedAt=performance.now();seekTo(el,age)
  }
  indicator();
 });
 el.addEventListener('pause',()=>{if(el===active)indicator()});
 el.addEventListener('error',()=>{if(el===active){requested=false;blocked=true;indicator()}});
}
function unlock(e){
 if(muted||!started||document.hidden)return;
 if(e.target?.closest?.('#sound,#back'))return;
 if(active.paused){elapsed();play()}
}
for(const event of ['pointerdown','touchend','click','keydown','WeixinJSBridgeReady'])
 document.addEventListener(event,unlock,{passive:true,capture:true});
sound.addEventListener('click',()=>{
 muted=!muted&&!blocked;
 for(const el of [music,encore,heart])el.muted=muted;
 if(muted){stopAudio();stopPulses()}else play();
 indicator();
});
// Use the small, original heart effect. Schedule beats on the audio thread
// so a slow graphics frame cannot delay all the following impacts.
let ctx,buffer,pulses=[],scheduled=false,fxData;
function primePulses(){
 if(fxData)return;
 if(heart.src.startsWith("file:")){fxData=Promise.resolve(null);return}
 fxData=fetch(heart.src).then(r=>r.arrayBuffer()).catch(()=>null)
}
function prepareFx(){
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   primePulses();
   fxData.then(bytes=>{if(bytes)ctx.decodeAudioData(bytes,b=>buffer=b,()=>{})});
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
 }catch{}
}
function stopPulses(){
 heart.pause();scheduled=false;
 for(const node of pulses)try{node.stop()}catch{}
 pulses.length=0;
}
function pulse(i){
 if(muted||scheduled)return;
 if(buffer&&ctx?.state==='running'){
  scheduled=true;
  const origin=ctx.currentTime-age;
  for(let j=i;j<beats.length;j++){
   const node=ctx.createBufferSource(),vol=ctx.createGain();
   node.buffer=buffer;vol.gain.value=.92;node.connect(vol);vol.connect(ctx.destination);
   node.start(Math.max(ctx.currentTime,origin+beats[j]));pulses.push(node);
  }
 }else{
  heart.volume=.9;heart.muted=false;
  try{heart.currentTime=0;heart.play()?.catch(()=>{})}catch{}
 }
}
function scene(name){
 state=page.dataset.state=name;
 back.querySelector('span').textContent=h<0?'重播':'返回玫瑰';
 $('final').setAttribute('aria-hidden',String(name!=='field'));
 cover.hidden=name!=='film';
}
function calm(){
 down=null;idx=0;page.classList.remove('hold');stopPulses();beat=0;
 if(hold){hold=false;select(music,savedIntro)}
}
function start(){
 calm();started=true;x=cx=y=cy=0;h=-1;t=0;last=performance.now();
 scene('film');cover.style.opacity='1';select(music,0)
}
back.addEventListener('click',()=>{
 if(h<0)start();else{calm();h=-1;x=cx=y=cy=0;scene('rose');select(music,savedIntro)}
});
function charge(){
 if(state!=='rose'||hold)return;
 if(!muted)prepareFx();
 hold=true;idx=1;savedIntro=elapsed();
 progress.setAttribute('stroke-dashoffset',1);page.classList.add('hold');
 select(encore,0);pulse(0)
}
function pointer(e){
 if(e.isPrimary===false||state!=='rose'&&state!=='field')return;
 if(e.cancelable)e.preventDefault();
 down={id:e.pointerId,l:e.clientX,r:e.clientY,ox:cx,oy:cy,moved:false};
 try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
 if(state==='rose'){
  if(!muted)prepareFx();
  if(e.currentTarget!==canvas)charge();
  else if(e.clientX>innerWidth*.07&&e.clientX<innerWidth*.93&&e.clientY>innerHeight*.18&&e.clientY<innerHeight*.8)
    down.intent=performance.now()+140;
 }
}
function drag(e){
 if(!down||down.id!==e.pointerId)return;
 let dx=e.clientX-down.l,dy=e.clientY-down.r;
 if(!down.moved&&Math.hypot(dx,dy)<13)return;
 if(!down.moved){const p=down;p.moved=true;if(hold){calm();down=p}}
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
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&h>=0)back.click();if(e.code==='Space'&&e.target===page&&!e.repeat){e.preventDefault();charge()}});
window.addEventListener('keyup',e=>{if(e.code==='Space'&&e.target===page)calm()});
window.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{
 last=anchor=performance.now();
 if(document.hidden){calm();stopAudio()}else play()
});
function lite(){
 const next=document.createElement('canvas');next.id='scene';next.setAttribute('aria-label',canvas.getAttribute('aria-label'));canvas.replaceWith(next);canvas=next;
 render=createFallback(canvas);page.dataset.mode='canvas';wire(canvas)
}
try{
 render=cinema(canvas);page.dataset.mode='webgl';wire(canvas);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(page.dataset.mode==='webgl')lite()},{once:true});
}catch(e){console.warn('Using Canvas for this display.',e.message);lite()}
function draw(){
 try{render(t,h,clock,x,y,beat,reduce)}catch(e){
  if(page.dataset.mode==='webgl'){console.warn('Graphics fallback',e);lite();render(t,h,clock,x,y,beat,reduce)}else console.error(e)
 }
}
function tick(){
 requestAnimationFrame(tick);
 if(document.hidden)return;
 if(!started)start();
 const now=performance.now(),dt=Math.max(0,(now-last)/1000);last=now;clock+=dt;
 if(down&&!down.moved&&!hold&&down.intent<=now)charge();
 const pos=elapsed();
 let flash=0;
 if(state==='film'){
  t=intro(pos);
  cover.style.opacity=String(1-bound((pos-.68)/.95,0,1));
  flash=.22*shine(pos,impactAt,.048,.21)+.13*shine(pos,2.9954,.086,.24)+.1*shine(pos,4.3073,.08,.3)+.11*shine(pos,8.3476,.1,.22)
      +.19*shine(pos,9.5434,.095,.21)+.16*shine(pos,10.449,.065,.24)+.47*shine(pos,fullAt,.065,.32)+.125*shine(pos,13.4792,.11,.4);
  if(!prepared&&pos>3.52){prepared=true;encore.preload='auto';encore.load();primePulses()}
  if(pos>=14.2803)scene('rose')
 }else t+=dt;
 if(hold){
  let k=bound(pos/flightAt,0,1);
  if(idx<beats.length&&beats[idx]<=pos){
   while(idx+1<beats.length&&beats[idx+1]<=pos)idx++;
   pulse(idx++);
  }
  const since=pos-beats[idx-1];
  beat=Math.exp(-since*12)+.58*Math.exp(-Math.pow((since-.16)*24,2))+.43*k;
  progress.setAttribute('stroke-dashoffset',String(1-k));
  flash=.12*shine(pos,.3019,.05,.19)+.14*shine(pos,1.3351,.065,.16)+.16*shine(pos,2.6239,.07,.18);
  if(pos>=flightAt){hold=false;calm();h=0;scene('flight');cx=cy=0}
 }else beat*=Math.exp(-dt*6);
 if(h>=0){
  h=flight(pos);
  flash=.36*shine(pos,flightAt,.05,.43)+.115*shine(pos,6.1533,.12,.36)+.28*shine(pos,10.1123,.46,.76);
  if(pos>=fieldAt&&state!=='field')scene('field')
 }
 x+=(cx-x)*(1-Math.exp(-5*dt));y+=(cy-y)*(1-Math.exp(-5*dt));
 $('light').style.opacity=String((flash+.18*beat)*(reduce?.26:1));
 const gain=hold?.49:.9;
 if(Math.abs(active.volume-gain)>.02)active.volume=bound(active.volume+(gain-active.volume)*Math.min(1,dt*8),0,1);
 draw();
}
// Pay the first shader compile cost before the media clock starts.
draw();
requestAnimationFrame(tick);
})();
