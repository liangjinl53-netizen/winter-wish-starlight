(()=>{
'use strict';
const $=id=>document.getElementById(id),page=document.body, music=$('music'),heart=$('heart'),sound=$('sound'),back=$('back'),cover=$('cover'),progress=$('progress');
let canvas=$('scene'),render,state='film',clock=0,t=0,h=-1,last=0,cx=0,cy=0,x=0,y=0,down=null;
let lastTouch=0,coast=0,heartAge=-1;
let fall=-1,plungeAt=-1;
const diveTime=2.25;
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
const impactAt=.9636, fullAt=12.2717, flightAt=3.1695, fieldAt=5.8195;
const intro=trackMap([[0,0],[.2902,.92],[impactAt,3],[1.6834,3.78],[2.9954,4.62],
 [4.3073,5.53],[5.6308,7.59],[7.2911,9.07],[8.3476,9.99],[9.5434,10.50],
 [10.449,11.29],[11.2849,12.92],[11.9931,14.31],[fullAt,15.25],[13.4792,16.51],[14.2803,17.32]]);
const flight=time=>Math.max(0,time-flightAt);
const beats=[0,.737,1.3351,1.858,2.29,2.6239];
function shine(v,at,rise,tail){
 let z=v-at;return z<0?Math.exp(-z*z/(rise*rise)):Math.exp(-z/tail)
}
// A playing media stream is the only transport for the directed shots.
// A silent (refused, missing or muted) soundtrack has its own monotonic clock.
// Only an explicit join / replay seeks. Buffering never skips a beat.
let age=0,chargeStart=0,anchor=0,run=0,blocked=false,requested=false;
let movedAt=0,joined=false,pendingSeek=null;
function indicator(){
 const on=!muted&&!blocked;
 sound.classList.toggle('playing',on&&joined&&!music.paused&&music.readyState>=2);
 sound.setAttribute('aria-pressed',String(on));
 sound.setAttribute('aria-label',on?'关闭音乐':'开启音乐');
 sound.toggleAttribute('data-blocked',blocked&&!muted);
}
function seekTo(el,when){
 pendingSeek=null;
 if(el.readyState===0){if(when>0)pendingSeek=when;return}
 const at=Number.isFinite(el.duration)&&el.duration>0?when%el.duration:when;
 if(Math.abs(el.currentTime-at)>.012)try{el.currentTime=at}catch{}
}
function stopAudio(){
 stopCall();stopSongCall();++run;requested=false;joined=false;pendingSeek=null;music.pause();indicator()
}
function silent(){
 blocked=true;stopAudio();anchor=performance.now();indicator()
}
function elapsed(){
 const now=performance.now(),dt=Math.max(0,(now-anchor)*.001);
 anchor=now;
 const directed=state==='film';
 if(muted||blocked||!directed){
   age+=dt;
   return age
 }
 const p=music.currentTime;
 if(!music.paused&&!music.seeking&&pendingSeek===null&&music.readyState>=2&&p>age){
   age=p;movedAt=now;
   if(!joined){joined=true;indicator()}
 }else if(now-movedAt>6000){
   // A dead connection cannot trap the visitor in the first shot.
   silent();
 }
 return age
}
function play(){
 if(!started||muted||document.hidden||requested)return;
 if(age<8.31)prepareFx();
 const id=++run,el=music;
 if(el.error)el.load();
 el.muted=false;
 requested=true;blocked=false;joined=false;anchor=movedAt=performance.now();
 seekTo(el,age);
 const failed=()=>{if(id===run)silent()};
 try{
  const promise=el.play();
  if(promise)promise.then(()=>{if(id===run){requested=false;indicator()}},failed);
  else requested=false
 }catch{failed()}
 indicator()
}
function startTrack(){
 stopAudio();
 age=0;chargeStart=0;anchor=movedAt=performance.now();
 music.volume=.9;
 page.dataset.track=music.id;play();indicator()
}
function reschedule(){
 if(hold&&joined&&!scheduled&&idx>0&&idx<beats.length&&buffer&&ctx?.state==='running')pulse(idx)
}
{
 const el=music;
 el.addEventListener('loadedmetadata',()=>{
  if(pendingSeek!==null)seekTo(el,pendingSeek)
 });
 el.addEventListener('playing',()=>{
  if(muted||blocked||document.hidden){el.pause();return}
  if(el.paused||el.seeking)return;
  requested=false;joined=true;
  if(hold)reschedule();
  indicator();
 });
 el.addEventListener('waiting',()=>{
  if(el.readyState>=3)return;
  joined=false;if(hold)stopPulses();indicator()
 });
 el.addEventListener('pause',()=>{indicator()});
 el.addEventListener('error',()=>{if(!muted&&el.error)silent()});
}
function unlock(e){
 if(muted||document.hidden||e.target?.closest?.('#sound,#back'))return;
 prepareFx();
 if(!started){start();return}
 if(blocked||music.paused){
  elapsed();
  if(requested&&music.paused)stopAudio();
  play()
 }else if(requested&&!joined&&e.isTrusted){
  // Some mobile engines leave the initial play promise pending until a gesture.
  try{music.play()?.catch(()=>{})}catch{}
 }
}
for(const event of ['pointerdown','touchend','click','keydown','WeixinJSBridgeReady'])
 document.addEventListener(event,unlock,{passive:true,capture:true});
sound.addEventListener('click',()=>{
 elapsed();
 muted=!muted&&!blocked;blocked=false;
 for(const el of [music,heart])el.muted=muted;
 if(muted){stopAudio();stopPulses()}else play();
 indicator();
});
// Schedule the two-part heart transients on the audio thread
// so a slow graphics frame cannot delay all the following impacts.
let ctx,buffer,pulses=[],scheduled=false,fxData;
// The song is the transport. Schedule a separate four-second sound at the breach.
const call=$('call'),roam=$('roam'),farewell=$('farewell'),breach=4.3073;
let plummet=null,solo=null,callNode=null,callIndex=0,nextCall=3.16,callStart=-99,callSpan=0;
// A dry call at the crest, then longer intervals between the calls.
// Use the same scene clock for both graphics paths. Never restart the song.
const calls=[
 {rate:.96,level:.69,gap:15.62},
 {rate:.86,level:.62,gap:17.44},
 {rate:1.026,level:.58,gap:13.88},
 {rate:.91,level:.67,gap:18.74}
];
function stopSongCall(){
 const old=callNode;callNode=null;callStart=-99;
 if(!old)return;
 if(old===roam||old===farewell){old.pause();return}
 try{old.stop()}catch{}
 old.disconnect()
}
function swimVoice(){
 const finale=state==='fall';
 if(finale&&fall>.65&&nextCall===0)nextCall=Infinity;
 if((state!=='field'&&!finale)||muted||blocked||!joined||music.paused||music.seeking||music.readyState<2){
   if(callNode)stopSongCall();
   return 0
 }
 if(h>=nextCall){
   const {rate,level,gap}=finale?{rate:1,level:.91,gap:Infinity}:calls[callIndex++%calls.length];
   stopSongCall();callStart=h;callSpan=finale?6.44:4/rate;
   const sample=finale?plummet:solo;
   nextCall=h+gap;
   if(sample&&ctx?.state==='running'){
     const src=ctx.createBufferSource(),g=ctx.createGain();
     src.buffer=sample;src.playbackRate.value=rate;
     const at=ctx.currentTime;
     g.gain.setValueAtTime(0,at);
     g.gain.linearRampToValueAtTime(level,at+.19);
     g.gain.setValueAtTime(level,at+callSpan*.59);
     g.gain.linearRampToValueAtTime(0,at+callSpan);
     src.connect(g);g.connect(ctx.destination);
     src.onended=()=>{src.disconnect();g.disconnect();if(callNode===src)callNode=null};
     callNode=src;src.start()
   }else{
     const el=finale?farewell:roam;callNode=el;
     try{
       el.muted=false;el.volume=level;el.currentTime=0;
       el.preservesPitch=false;el.playbackRate=rate;
       el.play()?.catch(()=>{if(callNode===el)stopSongCall()})
     }catch{stopSongCall()}
   }
 }
 if((callNode===roam||callNode===farewell)&&callNode.ended)callNode=null;
 const since=h-callStart;
 return callNode?bound((since+.09)/.23,0,1)*bound((callSpan*.89-since)/1.22,0,1):0
}
let voice=null,cry=null,voiceAt=0,callDenied=false;
function stopCall(){
 if(!voice)return;
 if(voice===call)call.pause();
 else {try{voice.stop()}catch{} voice.disconnect()}
 voice=null
}
for(const ev of ['pause','seeking','waiting','stalled'])music.addEventListener(ev,()=>{
 if(ev!=='stalled'||music.readyState<3)stopCall()
});
function syncCall(pos){
 if(muted||blocked||!joined||music.paused||music.seeking||music.readyState<2||pos<breach-.85||pos>=breach+4){
  stopCall();return
 }
 const offset=music.currentTime-breach;
 if(voice===call){
  if(!call.seeking&&call.readyState>=2&&offset>=0&&Math.abs(call.currentTime-offset)>.14)
   try{call.currentTime=offset}catch{}
  return
 }
 if(voice){
  if(ctx.state==='running'&&Math.abs(ctx.currentTime-voiceAt-offset)<.12)return;
  stopCall()
 }
 if(cry&&ctx?.state==='running'){
  if(offset>=cry.duration-.012)return;
  const node=ctx.createBufferSource(),gain=ctx.createGain();
  node.buffer=cry;gain.gain.value=1;
  node.connect(gain);gain.connect(ctx.destination);
  node.onended=()=>{node.disconnect();gain.disconnect()};
  voiceAt=ctx.currentTime-offset;
  node.start(Math.max(ctx.currentTime,voiceAt),Math.max(offset,0));
  voice=node
 }else if(!callDenied&&offset>=0&&offset<3.94){
  // An in-app browser may allow HTML media before it enables Web Audio.
  voice=call;call.volume=1;call.muted=false;
  try{
   call.currentTime=offset;
   call.play()?.catch(()=>{if(voice===call){voice=null;callDenied=true}})
  }catch{voice=null;callDenied=true}
 }
}
function primePulses(){
 if(fxData)return;
 if(heart.src.startsWith("file:")){fxData=Promise.resolve(null);return}
 fxData=fetch(heart.src).then(r=>r.arrayBuffer()).catch(()=>null)
}
function prepareFx(){
 callDenied=false;
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   if(!call.src.startsWith('file:'))fetch(call.src).then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes,b=>cry=b,()=>{})).catch(()=>{});
   if(!farewell.src.startsWith('file:'))fetch(farewell.src).then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes,b=>plummet=b,()=>{})).catch(()=>{});
   if(!roam.src.startsWith('file:'))fetch(roam.src).then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes,b=>solo=b,()=>{})).catch(()=>{});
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
  const origin=ctx.currentTime-Math.max(0,age-chargeStart);
  for(let j=i;j<beats.length;j++){
   const node=ctx.createBufferSource(),vol=ctx.createGain();
   node.buffer=buffer;vol.gain.value=.94+.012*j;node.connect(vol);vol.connect(ctx.destination);
   node.start(Math.max(ctx.currentTime,origin+beats[j]));pulses.push(node);
  }
 }else{
  heart.volume=1;heart.muted=false;
  try{heart.currentTime=0;heart.play()?.catch(()=>{})}catch{}
 }
}
function scene(name){
 state=page.dataset.state=name;
 if(name!=='field'){stopSongCall();nextCall=name==='fall'?0:3.16;callIndex=0}
 if(name!=='fall')fall=-1;
 coast=0;
 if(name==='field'){lastTouch=clock;down=null}
 back.querySelector('span').textContent=h<0?'重播':'返回玫瑰';
 $('final').setAttribute('aria-hidden',String(name!=='field'));
 cover.hidden=name!=='film';
}
function cancelDive(){
 plungeAt=-1;page.classList.remove('plunge');
}
function beginDive(){
 if(state!=='field'||plungeAt>=0)return;
 plungeAt=performance.now();coast=0;lastTouch=clock;
 progress.setAttribute('stroke-dashoffset','1')
}
function calm(){
 cancelDive();
 down=null;idx=0;page.classList.remove('hold');stopPulses();beat=0;
 hold=false;
}
function start(){
 calm();started=true;x=cx=y=cy=0;h=-1;t=0;last=performance.now();
 scene('film');cover.style.opacity='1';startTrack()
}
back.addEventListener('click',()=>{
 if(h<0)start();else{calm();h=-1;x=cx=y=cy=0;scene('rose')}
});
function charge(){
 if(state!=='rose'||hold)return;
 if(!muted)prepareFx();
 chargeStart=elapsed();hold=true;idx=0;
 progress.setAttribute('stroke-dashoffset',1);page.classList.add('hold');
}
function pointer(e){
 if(e.isPrimary===false||state!=='rose'&&state!=='field'&&state!=='fall')return;
 if(e.cancelable)e.preventDefault();
 if(state==='field'||state==='fall'){cx=x;cy=y;coast=0;lastTouch=clock}
 down={ix:e.clientX,stamp:performance.now(),id:e.pointerId,l:e.clientX,r:e.clientY,ox:cx,oy:cy,moved:false};
 try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
 if(state==='field'){
   const u=e.clientX/innerWidth,v=e.clientY/innerHeight;
   const hit=render.hit?render.hit(u,v):Math.hypot((u-.5)/.45,(v-.5)/.31)<1;
   if(hit)beginDive()
 }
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
 if(!down.moved){const p=down;p.moved=true;cancelDive();if(hold){calm();down=p}}
 let field=state==='field'||state==='fall';
 if(field){
   const now=performance.now(),v=(down.ix-e.clientX)/innerWidth*(innerWidth/innerHeight<.88?2.28:2.96)*1000/Math.max(12,now-down.stamp);
   coast=.57*coast+.43*bound(v,-1.7,1.7);down.stamp=now;down.ix=e.clientX
 }
 cx=field?down.ox-dx/innerWidth*(innerWidth/innerHeight<.88?2.28:2.96):bound(down.ox-dx/innerWidth*1.56,-.92,.92);
 cy=bound(down.oy+dy/innerHeight*(field?.89:.84),field?-.35:-.27,field?.35:.27);
}
function release(e){
 if(down&&down.id===e.pointerId){
  if(state==='field'||state==='fall'){
   lastTouch=clock;
   if(!down.moved||performance.now()-down.stamp>96||e.type!=='pointerup'||reduce)coast=0;
  }
  if(!down.moved&&e.type==='pointerup'&&render.tap)render.tap(e.clientX,e.clientY,clock);
  calm()
 }
}
function wire(el){
 el.addEventListener('pointerdown',pointer);el.addEventListener('pointermove',drag);
 el.addEventListener('pointercancel',release);el.addEventListener('pointerup',release);el.addEventListener('lostpointercapture',release);
}
wire($('press'));$('press').addEventListener('click',e=>{if(e.detail===0)charge()});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&h>=0)back.click();if(e.code==='Space'&&e.target===page&&!e.repeat){e.preventDefault();if(state==='field')beginDive();else charge()}});
window.addEventListener('keyup',e=>{if(e.code==='Space'&&e.target===page)calm()});
window.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{
 last=anchor=movedAt=performance.now();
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
 try{render(t,h,clock,x,y,beat,reduce,heartAge,fall)}catch(e){
  if(page.dataset.mode==='webgl'){console.warn('Graphics fallback',e);lite();render(t,h,clock,x,y,beat,reduce,heartAge,fall)}else console.error(e)
 }
}
function tick(){
 requestAnimationFrame(tick);
 if(document.hidden)return;
 if(!started)start();
 const now=performance.now(),dt=Math.max(0,(now-last)/1000);last=now;clock+=dt;
 if(down&&!down.moved&&!hold&&down.intent<=now)charge();
 // The opening is locked to the song. From the bouquet on, each hold
 // has its own clock so neither returning nor looping can reset the other.
 const absolute=elapsed();
 const pos=hold||h>=0?Math.max(0,absolute-chargeStart):absolute;
 let flash=0;heartAge=-1;
 if(state==='film'){
  syncCall(pos);
  t=intro(pos);
  cover.style.opacity=String(1-bound((pos-.68)/.95,0,1));
  flash=.22*shine(pos,impactAt,.048,.21)+.13*shine(pos,2.9954,.086,.24)+.255*shine(pos,4.3073,.08,.3)+.165*shine(pos,8.3476,.1,.22)
      +.19*shine(pos,9.5434,.095,.21)+.16*shine(pos,10.449,.065,.24)+.47*shine(pos,fullAt,.065,.32)+.125*shine(pos,13.4792,.11,.4);
  if(!prepared&&pos>4&&(pos>10||muted||blocked||music.buffered.length&&music.buffered.end(0)>16)){prepared=true;primePulses()}
  if(pos>=14.2803)scene('rose')
 }else t+=dt;
 if(hold){
  let k=bound(pos/flightAt,0,1);
  if(idx<beats.length&&beats[idx]<=pos){
   while(idx+1<beats.length&&beats[idx+1]<=pos)idx++;
   pulse(idx++);
  }
  const since=idx?pos-beats[idx-1]:100;
  if(idx)heartAge=since;
  beat=1.14*Math.exp(-since*11)+.66*Math.exp(-Math.pow((since-.16)*24,2))+.43*k;
  progress.setAttribute('stroke-dashoffset',String(1-k));
  flash=.12*shine(pos,.3019,.05,.19)+.14*shine(pos,1.3351,.065,.16)+.16*shine(pos,2.6239,.07,.18);
  if(pos>=flightAt){hold=false;calm();h=0;scene('flight');cx=cy=0}
 }else beat*=Math.exp(-dt*6);
 if(h>=0){
  h=flight(pos);
  flash=.16*shine(pos,flightAt,.07,.35)+.13*shine(pos,5.538,.13,.51);
  if(pos>=fieldAt&&state==='flight')scene('field')
 }
 if(state==='fall'){
   fall+=dt;
   flash=.14*shine(fall,3.85,.33,.91)+.17*shine(fall,7.51,.61,1.07)
 }
 if(state==='field'&&plungeAt>=0){
   const f=(now-plungeAt)*.001;
   if(f>.14)page.classList.add('plunge');
   progress.setAttribute('stroke-dashoffset',String(1-bound(f/diveTime,0,1)));
   if(f>=diveTime){
     cancelDive();down=null;lastTouch=clock;coast=0;fall=0;scene('fall')
   }
 }
 if((state==='field'||state==='fall')&&!down&&plungeAt<0&&!reduce){
   const step=Math.min(dt,.1),u=bound((clock-lastTouch-2.2)/1.45,0,1),auto=u*u*(3-2*u);
   cx+=step*coast;
   // Keep the chosen view for a moment. Ease back by the shortest arc,
   // so orbiting several times never triggers a reverse spin.
   const offset=Math.atan2(Math.sin(cx),Math.cos(cx));
   const easeBack=1-Math.exp(-step*auto*.94);
   cx-=bound(offset*easeBack,-step*.56,step*.56);
   cy*=1-easeBack;
   coast*=Math.exp(-step*5.4)
 }
 const follow=1-Math.exp(-(state==='field'||state==='fall'?11:5)*dt);
 x+=(cx-x)*follow;y+=(cy-y)*follow;
 $('light').style.opacity=String((flash+.18*beat)*(reduce?.26:1));
 // A slow release makes space for the whale and the two transients in each beat.
 const duck=state==='film'&&voice?bound((pos-breach+.23)/.21,0,1)*bound((breach+4-pos)/.65,0,1):0;
 const swimLevel=swimVoice();
 const gain=hold?.32:.9-.56*duck-.45*swimLevel;
 if(Math.abs(music.volume-gain)>.02)music.volume=bound(music.volume+(gain-music.volume)*Math.min(1,dt*8),0,1);
 draw();
}
// Pay the first shader compile cost before the media clock starts.
draw();
function enter(){
 if(!started&&!document.hidden)start();
 requestAnimationFrame(tick);
}
if(render.firstFrame)render.firstFrame(enter);else enter();
})();
