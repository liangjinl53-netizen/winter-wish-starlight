(()=>{
 'use strict';
 const canvas=document.querySelector('#scene'),gift=document.querySelector('#sky-gift'),dialog=document.querySelector('#wish-dialog');
 const main=document.querySelector('main'),footer=document.querySelector('footer'),brand=document.querySelector('.brand');
 let engine,snow=true,toastTimer,skyPresented=false;
 function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),4200);}
 function setTreeInert(value){main.inert=value;footer.inert=value;brand.inert=value;}
 const music=new WinterMusic.Soundtrack(document.querySelector('#bgm-intro'),document.querySelector('#bgm-sky'),WinterScore,toast);
 document.querySelector('#dismiss-rotate').addEventListener('click',()=>document.querySelector('#rotate-hint').hidden=true);
 setTreeInert(true);
 try{
  engine=WinterEngine.create(canvas,document.querySelector('#guide-star'),{
   waitForStart:true,getIntroTime:()=>music.time(),getPulse:()=>music.pulse(),getWishTime:()=>music.wishTime(),
   onIntroFrame(value){document.body.style.setProperty('--intro-ui',value.toFixed(3));},
   onWishFrame({age,returning}){if(!returning){music.heartbeat(age);if(age>=WinterWish.burst)music.finishHeartbeat();}},
   onSkyMusic(){music.startWishMusic();},
   onReady(){document.body.classList.remove('entering');document.body.classList.add('entrance-complete');music.prepareSky();if(!engine?.isSky())setTreeInert(false);},
   onSkyFrame({blend,message,ready,returning}){
    gift.style.setProperty('--gift-reveal',message.toFixed(3));document.body.style.setProperty('--tree-reveal',(1-blend).toFixed(3));
    if(ready&&!skyPresented&&!returning){skyPresented=true;gift.classList.add('sky-settled');}
   },
   onReturn(){gift.hidden=true;gift.setAttribute('aria-hidden','true');document.body.classList.remove('sky-active','sky-returning');setTreeInert(false);document.querySelector('#wish').focus({preventScroll:true});},
   onTreeClick(){toast('星星收到啦，愿你天天开心 ✧');},onError:toast
  });
 }catch(e){document.body.classList.remove('entering');document.body.style.setProperty('--intro-ui','1');setTreeInert(false);toast(e.message);return;}
 document.querySelector('#wish').addEventListener('click',()=>dialog.showModal());
 document.querySelector('#close-wish').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 document.querySelector('#wish-input').addEventListener('input',e=>e.target.setCustomValidity(''));
 document.querySelector('#wish-form').addEventListener('submit',e=>{
  e.preventDefault();const input=document.querySelector('#wish-input');if(!input.value.trim()){input.setCustomValidity('写下一个小小的心愿吧');input.reportValidity();return;}
  dialog.close();input.value='';skyPresented=false;gift.hidden=false;gift.setAttribute('aria-hidden','false');gift.classList.remove('sky-settled');gift.style.setProperty('--gift-reveal','0');
  document.body.classList.add('sky-active');setTreeInert(true);document.querySelector('#toast').classList.remove('visible');music.beginWish();engine.startSky();
 });
 function returnTree(){if(!engine.isSky())return;document.body.classList.add('sky-returning');gift.classList.remove('sky-settled');music.switchTo('tree');engine.returnTree();}
 document.querySelector('#return-tree').addEventListener('click',returnTree);document.addEventListener('keydown',e=>{if(e.key==='Escape')returnTree();});
 document.querySelector('#replay').addEventListener('click',async()=>{try{await music.restart();setTreeInert(true);document.body.classList.add('entering');document.body.classList.remove('entrance-complete');engine.replay();document.querySelector('#replay').blur();}catch(e){toast('音乐暂未载入，请稍后重试。');}});
 document.querySelector('#snow').addEventListener('click',e=>{snow=!snow;engine.setSnow(snow);e.currentTarget.setAttribute('aria-pressed',String(snow));e.currentTarget.innerHTML='<span>❄</span> 飘雪'+(snow?'开':'关');});
 document.querySelector('#sound').addEventListener('click',async()=>{try{await music.toggle();music.state();}catch(e){toast('轻触音乐按钮重试播放。');}});
 document.querySelector('#start-journey').addEventListener('click',async()=>{
  const button=document.querySelector('#start-journey');button.disabled=true;button.querySelector('.start-label').textContent='正在点亮…';
  try{const playing=await music.start();engine.start();document.querySelector('#start-cover').hidden=true;music.state();if(!playing)toast('音乐还在加载，星光先为你亮起。');}
  catch(e){button.disabled=false;button.querySelector('.start-label').textContent='轻触，点亮星光';toast('歌曲还在加载，请再轻触一次。');}
 });
})();
