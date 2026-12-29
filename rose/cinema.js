window.cinema=function(canvas){
 const T=THREE,V=T.Vector3,PI=Math.PI,{sin,cos,max,min,exp,abs,pow}=Math,clamp=x=>min(max(x,0),1),mix=(a,b,t)=>a+(b-a)*t,
 sm=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)};
 let seed=39836210;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.04,155),mirror=camera.clone();
 const env=night(T,scene,rand),U=env.U,rt=new T.WebGLRenderTarget(320,440,{depthBuffer:true,stencilBuffer:false});
 U.mirror.value=rt.texture;
 scene.userData.noise=U.tex.value;
 const rose=makeRose(T,scene,rand);
 const hemi=new T.HemisphereLight(0xfff2ce,0xe1cfff,1.8),light=new T.DirectionalLight(0xffdbbc,2.1);
 light.position.set(-1.5,3,2);scene.add(light,hemi);
 dust(T,scene,U,rand);
 const meadow=createMeadow(scene);
 const target=new V(),dv=new V(),down=new V(0,0,0);
 let width=0,height=0,sw=0,sh=0,dpr=0,scale=1,frames=[],prev=0,budget=1;
 function size(){
   width=innerWidth;height=innerHeight;
   dpr=min(devicePixelRatio||1,2.4,Math.sqrt(1890000/(width*height)))*scale;
   sw=Math.floor(width*dpr);sh=Math.floor(height*dpr);
   renderer.setSize(sw,sh,false);rt.setSize(Math.floor(sw*.45),Math.floor(sh*.45));
   camera.aspect=width/height; mirror.aspect=camera.aspect;
 }
 function render(t,h,clock,yaw,dip,beat,quiet=false){
   if(width!==innerWidth||height!==innerHeight)size();
   const aspect=width/height,portrait=aspect<.88,
   impact=sm(2.78,3.8,t),reveal=sm(5.85,9.63,t),pull=1-pow(1-sm(10.45,14.66,t),2.2),
   slow=quiet?.17:1,flow=sm(13.,16.,t),life=sin(clock*.37)*flow,drift=sin(clock*.23)*.108*slow;
   let fov=portrait?54:43, ratio=Math.tan(fov*PI/360),
       dist=max(2.95/(ratio*aspect),3.45/ratio);
   if(portrait)dist=max(2.24/(ratio*aspect),3.24/ratio);
   const center=2.02,coverD=.794/(ratio*min(.33,aspect*.581));
   // The camera follows only part of the fall, leaving the impact in view.
   const fall=clamp(t/3),dropY=center*(1-.22*fall-.78*fall*fall);
   const dropSize=mix(.239,.098,sm(.05,2.91,t))*(1-sm(2.925,3.045,t));
   env.drop.visible=dropSize>.0001;env.drop.scale.set(dropSize,dropSize*(1+.106*sm(1.,2.5,t)+.016*sin(clock*3.9)),dropSize);env.drop.position.set(0,dropY,0);
   U.tear.value.copy(env.drop.position);U.act.value=t;U.secret.value=h;U.tick.value=clock;U.power.value=beat;
   rose.update(t,h,clock,yaw*.48+life*.29,dip,beat,min(sh,sw*1.49)/820,budget);
   let a=.036*sin(PI*fall)-.095*sm(1.,3.,t);
   a+=sm(2.94,9.93,t)*2.0*PI+.095*reveal;
   if(t>10.)a=drift*flow-yaw*.41+sin((t-10.)*1.14)*.115*(1-flow);
   if(quiet)a=0;
   let zoom=coverD*(1-.35*sm(0.,1.56,t));
   zoom=mix(zoom,3.1,sm(1.54,3.02,t));
   zoom=mix(zoom,5.43,sm(3.,5.47,t));
   zoom=mix(zoom,2.76,sm(5.87,9.67,t));
   zoom+=.41*sm(9.6,10.33,t);
   let heroDist=dist*(1+.024*life-.045*beat);
   zoom=mix(zoom,heroDist,pull);
   zoom*=1+.027*slow*sm(13.64,14.92,t)*(1-sm(14.92,15.28,t))-.031*slow*sm(15.0,15.31,t)*(1-sm(15.31,16.44,t));
   let look=mix(dropY-.49+.96*fall,.56,sm(2.69,3.04,t));
   look=mix(look,.52,sm(3.04,5.59,t));look=mix(look,3.12,sm(5.57,9.55,t));
   look=mix(look,portrait?2.42:2.46,pull);
   let lift=mix(dropY-.09+1.32*fall,1.85,sm(1.3,3.,t));lift=mix(lift,2.74,sm(3.25,5.2,t));lift=mix(lift,3.57,sm(5.48,9.73,t));
   lift=mix(lift,3.005+.142*life,pull);
   if(h>=0){
    const open=sm(0.,2.,h),ahead=sm(1.65,9.63,h);
    look=mix(look,3.41,open);lift=mix(lift,3.5,open);a*=1.-open;
    zoom=mix(zoom,5.,open);fov=mix(fov,portrait?60:51,open);
    if(h>1.65){
     let z=mix(zoom,-52.,ahead);
     fov=mix(fov,portrait?55:45,sm(6.4,10.41,h));
     let y=3.5-.32*sm(2.,7.72,h)-1.08*sm(7.6,10.6,h);
     U.angle.value.set((yaw+drift)*.9,dip*2.1);
     let x=sin(PI*ahead*3.)*.48*slow; y+=sin(PI*ahead*4.)*.19*slow+.065*sin(clock*.52);
     let gaze=sm(7.6,10.6,h),turn=(yaw+drift)*gaze;
     camera.position.set(x+sin(a)*zoom,y,z);
     target.set(x+8*sin(turn),y+.17*gaze+dip*5.*gaze,z-8*cos(turn));
    }
   }
   if(h<=1.65){camera.position.set(zoom*sin(a),lift,zoom*cos(a));target.set(0,look,0);}
   camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(target);camera.updateMatrixWorld();
   meadow(h,clock,camera);
   env.water.visible=false;
   const pix=rose.flower.children[0].material.uniforms.pixel; const native=pix.value;
   if(h<2.50){
    mirror.fov=fov;mirror.updateProjectionMatrix();
    mirror.position.copy(camera.position);mirror.position.y*=-1;mirror.lookAt(target.x,-target.y,target.z);
    // The tight bud close-up has no reflection above the bottom of the frame.
    const visible=rose.rose.visible;
    if(t>7.75&&t<11.75)rose.rose.visible=false;
    pix.value*=.455;U.screen.value.set(rt.width,rt.height);renderer.setRenderTarget(rt);renderer.render(scene,mirror);renderer.setRenderTarget(null);
    rose.rose.visible=visible;
    env.water.visible=true;
   }
   pix.value=native;U.screen.value.set(sw,sh);
   renderer.render(scene,camera);
   const now=performance.now();
   // React before the bloom. Ignore isolated stalls and background-tab time.
   if(prev&&now-prev<1100)frames.push(now-prev);
   if(frames.length>=9){
     frames.sort((a,b)=>a-b);
     const ms=frames[4];
     if(ms>38&&t<15.18){
       const limit=ms>100?.09375:ms>62?.1875:.4375;
       const wanted=t<7.5?limit:Math.min(limit,budget*(ms>75?.5:.75));
       budget=Math.min(budget,Math.max(.078125,Math.round(wanted*64)/64));
       const target=ms>64?.7:.86;
       if(scale>target){scale=target;size()}
     }
     frames.length=0;
   }
   prev=now;
 }
 render.tap=(x,y,t)=>{
   dv.set(x/width*2-1,1-y/height*2,.25).unproject(camera).sub(camera.position).normalize();
   U.wish.value.copy(camera.position).addScaledVector(dv,4.7);U.wtime.value=t;
 };
 return render
};
