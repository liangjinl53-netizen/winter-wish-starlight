((root)=>{
 'use strict';
 function warp(time,cues){
  if(time<=0)return 0;
  const last=cues.at(-1);if(time>=last.audio)return last.scene+time-last.audio;
  let i=0;while(cues[i+1].audio<time)i++;
  const a=cues[i],b=cues[i+1],width=b.audio-a.audio,slope=(b.scene-a.scene)/width;
  const prior=i?(a.scene-cues[i-1].scene)/(a.audio-cues[i-1].audio):slope;
  const next=i+2<cues.length?(cues[i+2].scene-b.scene)/(cues[i+2].audio-b.audio):slope;
  const m0=2*prior*slope/(prior+slope),m1=2*slope*next/(slope+next),t=(time-a.audio)/width;
  return (2*t*t*t-3*t*t+1)*a.scene+(t*t*t-2*t*t+t)*width*m0+(-2*t*t*t+3*t*t)*b.scene+(t*t*t-t*t)*width*m1;
 }
 function bounded(promise,timeout=4500){return new Promise(resolve=>{const timer=setTimeout(()=>resolve(false),timeout);Promise.resolve(promise).then(()=>{clearTimeout(timer);resolve(true);},()=>{clearTimeout(timer);resolve(false);});});}
 class Soundtrack{
  constructor(tree,sky,score,onError){
   this.tracks={tree,sky};this.score=score;this.onError=onError;this.enabled=true;this.started=false;this.scene='tree';this.generation=0;this.context=null;this.nodes={};this.lockedAt=null;this.visualClock=null;this.lastScene=0;this.stalledAt=null;this.audioUnavailable=false;
   for(const [key,el] of Object.entries(this.tracks)){el.loop=true;el.playsInline=true;el.addEventListener('playing',()=>{if(this.started&&this.scene===key){this.audioUnavailable=false;this.state();}});el.addEventListener('error',()=>{if(this.started&&this.scene===key){this.audioUnavailable=true;this.state();this.onError?.('音乐还未载入，轻触音乐按钮可以重试。');}});}
   document.addEventListener('visibilitychange',()=>{
    if(document.hidden){this.hiddenAt=performance.now();this.wasPlaying=this.started;Object.values(this.tracks).forEach(el=>el.pause());if(this.heartActive||this.wishOrigin!=null)this.context?.suspend().catch(()=>{});}
    else if(this.wasPlaying){const hiddenFor=performance.now()-this.hiddenAt;if(this.lockedAt!==null)this.lockedAt+=hiddenFor;if(this.visualClock)this.visualClock.at+=hiddenFor;this.context?.resume().catch(()=>{});this.tracks[this.scene]?.play().catch(()=>{this.audioUnavailable=true;this.state();});this.wasPlaying=false;}
   });
  }
  unlock(){
   if(this.context)return this.context.resume();
   const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return Promise.resolve();
   try{this.context=new AC();this.master=this.context.createGain();this.master.gain.value=this.enabled?.68:0;this.master.connect(this.context.destination);
    this.heartBus=this.context.createGain();this.heartBus.gain.value=2.4;if(this.context.createDynamicsCompressor){const compressor=this.context.createDynamicsCompressor();compressor.threshold.value=-5;compressor.knee.value=8;compressor.ratio.value=6;compressor.attack.value=.002;compressor.release.value=.10;this.heartBus.connect(compressor);compressor.connect(this.master);}else this.heartBus.connect(this.master);
    for(const [key,audio] of Object.entries(this.tracks)){const gain=this.context.createGain();gain.gain.value=0;this.context.createMediaElementSource(audio).connect(gain);gain.connect(this.master);this.nodes[key]=gain;}
    return this.context.resume();
   }catch(e){this.context=null;this.master=null;return Promise.resolve();}
  }
  level(key,value,duration=0){const node=this.nodes[key];if(node){const at=this.context.currentTime;node.gain.cancelScheduledValues(at);node.gain.setValueAtTime(node.gain.value,at);node.gain.linearRampToValueAtTime(value,at+duration);}else this.tracks[key].volume=value*(this.enabled?.68:0);}
  state(){document.body.dataset.music=this.enabled?(this.audioUnavailable?'waiting':'on'):'off';document.body.dataset.musicScene=this.scene;const retry=this.enabled&&this.audioUnavailable,label=document.querySelector?.('#sound-label'),button=document.querySelector?.('#sound');if(label)label.textContent=this.scene==='heart'?(this.enabled?'心跳开':'声音关'):(retry?'音乐重试':(this.enabled?'音乐开':'音乐关'));if(button){const name=retry?'重试音乐':(this.enabled?'关闭音乐':'开启音乐');button.setAttribute('aria-label',name);button.setAttribute('aria-pressed',String(this.enabled));button.title=name;}}
  rewind(key){const audio=this.tracks[key];audio.pause();if(audio.currentTime>.01||audio.error)audio.load();}
  async start(){
   const resume=this.unlock();this.scene='tree';this.tracks.sky.pause();this.level('tree',0);
   const ok=await bounded(Promise.all([resume,this.tracks.tree.play()]));
   this.started=true;this.lockedAt=null;this.lastScene=0;this.stalledAt=null;this.visualClock=ok?null:{at:performance.now(),scene:0};this.audioUnavailable=!ok;this.level('tree',1,.30);this.state();return ok;
  }
  prepareSky(){if(this.tracks.sky.preload!=='auto'){this.tracks.sky.preload='auto';this.tracks.sky.load();}}
  beginWish(){
   ++this.generation;this.stopHeartbeat();this.wishOrigin=null;this.heartActive=true;this.scene='heart';this.audioUnavailable=false;this.beatIndex=0;this.lastHeartAge=0;this.unlock().catch(()=>{});if(this.master)this.master.gain.setValueAtTime(this.enabled?1:0,this.context.currentTime);
   for(const key of Object.keys(this.tracks)){this.level(key,0);this.tracks[key].pause();}this.state();
   // Schedule both beats of each pulse directly on the audio timeline, independent of GPU speed.
   if(this.context?.state==='running' && root.WinterWish){
    this.wishOrigin=this.context.currentTime;
    this.heartbeat(0,root.WinterWish.burst);
    const cue=()=>{if(!this.heartActive||this.scene!=='heart'||this.wishOrigin==null)return;
      const remaining=root.WinterWish.musicAt-(this.context.currentTime-this.wishOrigin);
      if(remaining>.002||this.context.state==='suspended'||document.hidden)this.cueTimer=setTimeout(cue,Math.max(12,remaining*1000));
      else this.startWishMusic();
    };
    this.cueTimer=setTimeout(cue,root.WinterWish.musicAt*1000);
   }
  }
  wishTime(){return this.wishOrigin==null?null:this.context.currentTime-this.wishOrigin;}
  heartbeat(age,lead=.10){
   if(!this.heartActive||!this.context||this.context.state==='suspended')return;
   const score=root.WinterWish;if(!score)return;
   while(this.beatIndex<score.beats.length&&score.beats[this.beatIndex]<age+lead){const i=this.beatIndex++,beat=score.beats[i];if(beat<age-.16)continue;
    const nodes=score.playBeat(this.context,this.heartBus||this.master||this.context.destination,this.context.currentTime+Math.max(0,beat-age),(score.beats[i+1]??(beat+.36))-beat);this.heartNodes=(this.heartNodes||[]).filter(n=>!n.heartEnded);for(const node of nodes){const ended=node.onended;node.onended=()=>{node.heartEnded=true;ended?.();};this.heartNodes.push(node);}
   }this.lastHeartAge=age;
  }
  stopHeartbeat(){clearTimeout(this.cueTimer);this.cueTimer=null;this.heartActive=false;for(const node of this.heartNodes||[])try{node.stop();}catch(e){}this.heartNodes=[];}
  finishHeartbeat(){if(!this.heartActive)return;this.stopHeartbeat();if(this.master)this.master.gain.setValueAtTime(this.enabled?.68:0,this.context.currentTime);if(this.scene==='sky')this.level('sky',1,.25);this.state();}
  startWishMusic(){
   if(!this.started||this.scene==='sky')return;clearTimeout(this.cueTimer);const token=++this.generation;this.scene='sky';const audio=this.tracks.sky;this.level('tree',0);this.tracks.tree.pause();try{audio.currentTime=0;}catch(e){}this.unlock().catch(()=>{});this.level('sky',this.heartActive?.52:1,.015);this.state();
   audio.play().then(()=>{if(token===this.generation){this.audioUnavailable=false;this.state();}},()=>{if(token===this.generation){this.audioUnavailable=true;this.state();this.onError?.('歌曲还在加载，轻触音乐按钮可重试。');}});
  }
  async switchTo(key,restart=false){
   if(!this.started)return false;
   this.stopHeartbeat();this.wishOrigin=null;
   const token=++this.generation,next=this.tracks[key];this.scene=key;if(this.master)this.master.gain.setValueAtTime(this.enabled?.68:0,this.context.currentTime);const resume=this.unlock();this.level(key,0);if(restart)this.rewind(key);
   const playing=next.play();for(const other of Object.keys(this.tracks))if(other!==key)this.level(other,0,.6);
   const ok=await bounded(Promise.all([resume,playing]));if(token!==this.generation)return false;
   await new Promise(resolve=>setTimeout(resolve,620));if(token!==this.generation)return false;
   for(const [other,audio] of Object.entries(this.tracks))if(other!==key)audio.pause();
   this.audioUnavailable=!ok;this.level(key,1,.85);this.state();if(!ok)this.onError?.('音乐还在途中，星空已经为你亮起。');return ok;
  }
  async restart(){++this.generation;this.level('sky',0);this.rewind('tree');return this.start();}
  async toggle(){
   const retry=this.enabled&&this.audioUnavailable;
   if(!retry)this.enabled=!this.enabled;
   const resume=this.unlock();
   if(this.master){const at=this.context.currentTime;this.master.gain.cancelScheduledValues(at);this.master.gain.setValueAtTime(this.master.gain.value,at);this.master.gain.linearRampToValueAtTime(this.enabled?(this.heartActive?1:.68):0,at+.18);}else for(const [key,audio] of Object.entries(this.tracks))audio.volume=this.enabled&&key===this.scene?.68:0;
   if(this.started&&this.enabled&&this.tracks[this.scene]&&(retry||this.tracks[this.scene].paused)){const ok=await bounded(Promise.all([resume,this.tracks[this.scene].play()]));this.audioUnavailable=!ok;if(!ok)this.onError?.('音乐暂时无法播放，可以稍后再试。');}
   else await bounded(resume);
   this.state();return this.enabled;
  }
  time(){
   if(!this.started)return 0;const now=performance.now();
   if(this.lockedAt!==null)return 16+(now-this.lockedAt)/1000;
   if(!this.visualClock){const audio=this.tracks.tree;if(audio.paused||audio.readyState<2){this.stalledAt??=now;if(now-this.stalledAt>1800)this.visualClock={at:now,scene:this.lastScene};}else this.stalledAt=null;}
   const t=this.visualClock?this.visualClock.scene+(now-this.visualClock.at)/1000:warp(Math.max(0,this.tracks.tree.currentTime-(this.score.startAt||0)),this.score.cues);
   this.lastScene=Math.max(this.lastScene,t);if(this.lastScene>=16){this.lockedAt=now;return 16;}return this.lastScene;
  }
  pulse(){if(!this.started||this.scene!=='tree'||this.visualClock)return 0;const t=this.tracks.tree.currentTime-(this.score.startAt||0);let pulse=0;for(const beat of this.score.beats){const age=t-beat;if(age>=0&&age<.22)pulse=Math.max(pulse,Math.exp(-age*18));}return pulse;}
 }
 const api={warp,bounded,Soundtrack};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WinterMusic=api;
})(typeof window==='undefined'?{}:window);
