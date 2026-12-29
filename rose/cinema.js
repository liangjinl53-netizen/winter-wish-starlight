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
 const splash=dust(T,scene,U,rand),fx=surgeFX(T,scene,U);
 const meadow=createMeadow(scene),whale=starWhale(T,scene,U,rose.faces);
 // The path and the camera are continuous beyond the end of the audio track.
 function voyage(h,tall,quiet){
   const rate=quiet?.41:1;
   const q=max(0,h-1.)*rate,walk=q+exp(-q)-1,turn=.176*walk;
   const scale=1.76-.20*tall,swim=sm(0,2.57,h);
   const heading=turn+.12*sin(q*.75);
   const pitch=(.24+.54*tall)*(1-sm(2.,6.,q))+.31*sin(.75*q+.41)+.08*sin(1.55*q);
   const x=10.8*sin(turn),z=10.8*(1-cos(turn));
   const y=mix(2.91,4.11+.45*tall,swim)+.93*sin(.75*q-.91)*swim+.58*sin(.34*q)*swim;
   return {x,y,z,heading,pitch,scale,q,swim}
 }
 const sea=makeOcean(T,scene,U);
 const ends=[new V(),new V()],target=new V(),dv=new V(),down=new V(0,0,0);
 let width=0,height=0,sw=0,sh=0,dpr=0,scale=1,frames=[],prev=0,budget=1,mirrorScale=.45,good=0,mirrorFrame=0,lastReflectT=-1,lastReflectH=-1;
 // Preserve the multisampled frame. Only the two scattered light lobes
 // use reduced targets, so eyes, droplets and filaments stay in focus.
 function filmLight(){
   const screenScene=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
   const plane=new T.PlaneGeometry(2,2);
   const half=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),wide=half.clone();
   let frame,fw=0,fh=0;
   const uv0=new T.Vector2(),uni={
     raw:{value:null},small:{value:half.texture},soft:{value:wide.texture},unit:{value:new T.Vector2()},stamp:U.tick,
     colorMix:{value:new T.Vector3()}, noiseTex:U.tex
   };
   function pass(fragmentShader){
      return new T.ShaderMaterial({uniforms:uni,depthTest:false,depthWrite:false,
       vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
       fragmentShader:`varying vec2 v;uniform vec2 unit;uniform sampler2D raw,small,soft,noiseTex;uniform vec3 colorMix;uniform float stamp;\n`+fragmentShader});
   }
   const scatter=pass(`
     vec3 l(vec2 delta){
       vec3 c=texture2D(raw,v+delta*unit).rgb;
       float x=max(c.b*.87,max(c.g,c.r*.91));
       return c*(.12+.88*smoothstep(.35,.95,x));
     }
     void main(){
       vec3 b=l(vec2(0.))*.2;
       b+=.1*(l(vec2(-1.,-1.))+l(vec2(1.,-1.))+l(vec2(1.,1.))+l(vec2(-1.,1.)));
       b+=.1*(l(vec2(-2.7,0.))+l(vec2(2.7,0.))+l(vec2(0.,-2.7))+l(vec2(0.,2.7)));
       gl_FragColor=vec4(b,1.);
     }`);
   const halo=pass(`
     void main(){
       vec3 c=texture2D(small,v).rgb*.2;
       for(int i=0;i<8;i++){
         float a=float(i)*.785398;
         c+=texture2D(small,v+vec2(cos(a),sin(a))*unit*6.).rgb*.10;
       }
       gl_FragColor=vec4(c,1.);
     }`);
   const finish=pass(`
     void main(){
       vec3 c=texture2D(raw,v).rgb;
       vec2 p=v-.5;
       float wet=colorMix.y;
       vec2 r=unit*14.;
       vec3 wide=texture2D(soft,v).rgb*.32;
       wide+=.17*(texture2D(soft,v+vec2(r.x,.0)).rgb+texture2D(soft,v-vec2(r.x,.0)).rgb
          +texture2D(soft,v-vec2(0.,r.y)).rgb+texture2D(soft,v+vec2(0.,r.y)).rgb);
       vec3 nearGlow=texture2D(small,v).rgb;
       vec3 air=.33*nearGlow+.65*wide;
       float lum=dot(c,vec3(.25,.63,.12));
       vec3 base=mix(c,vec3(lum),.075+.069*wet);
       base=(base-.145)*(1.058+.049*wet)+.138;
       base*=mix(vec3(.986,.995,1.01),vec3(.86,1.013,1.025),wet*(1.-smoothstep(.1,.77,lum)));
       base+=vec3(.002,.012,.03)*wet*(1.-lum);
       base+=air*(.39+.32*wet)*(1.-.78*base);
       base*=1.-(.19+.16*wet)*smoothstep(.058,.59,dot(p,p));
       base-=.115*max(base-.79,vec3(.0));
       float grain=fract(52.982*fract(dot(gl_FragCoord.xy+mod(stamp*43.,500.),vec2(.06711056,.00583715))));
       vec3 finalColor=mix(c,base+(.009+.003*wet)*(grain-.5),colorMix.x);
       gl_FragColor=vec4(finalColor,1.);
     }`);
   const quad=new T.Mesh(plane,scatter);quad.frustumCulled=false;screenScene.add(quad);
   let active=true;
   return (mix,wet)=>{
     if(!active||mix<.001)return;
     try{
       if(sw!==fw||sh!==fh){
         fw=sw;fh=sh;
         if(frame)frame.dispose();
         frame=new T.FramebufferTexture(sw,sh);
         frame.minFilter=frame.magFilter=T.LinearFilter;frame.needsUpdate=true;
         uni.raw.value=frame;
         const factor=Math.max(3,Math.ceil(Math.max(sw,sh)/646));
         half.setSize(Math.max(1,Math.floor(sw/factor)),Math.max(1,Math.floor(sh/factor)));
         wide.setSize(Math.max(1,Math.floor(sw/(factor*3))),Math.max(1,Math.floor(sh/(factor*3))));
       }
       const k=Math.min(2.6,Math.max(.84,Math.min(sw,sh)/585));
       uni.unit.value.set(k/sw,k/sh);
       uni.colorMix.value.set(mix,wet,0);
       renderer.copyFramebufferToTexture(uv0,frame);
       for(const [mat,layer] of [[scatter,half],[halo,wide],[finish,null]]){
         quad.material=mat;renderer.setRenderTarget(layer);renderer.render(screenScene,flat)
       }
     }catch(err){renderer.setRenderTarget(null);active=false;console.warn('Optical pass',err)}
   }
 }
 const finishFrame=filmLight();
 function size(){
   width=innerWidth;height=innerHeight;
   dpr=min(devicePixelRatio||1,3,Math.sqrt(3520000/(width*height)))*scale;
   if(devicePixelRatio<=1&&width*height<3500000)dpr=1;
   sw=Math.floor(width*dpr);sh=Math.floor(height*dpr);
   renderer.setSize(sw,sh,false);rt.setSize(Math.floor(sw*mirrorScale),Math.floor(sh*mirrorScale));
   mirrorFrame=0;camera.aspect=width/height; mirror.aspect=camera.aspect;
 }
 function render(t,h,clock,yaw,dip,beat,quiet=false,heartAge=-1,fall=-1){
   if(width!==innerWidth||height!==innerHeight)size();
   const aspect=width/height,portrait=aspect<.88,
   impact=sm(2.78,3.8,t),reveal=sm(5.85,9.63,t),pull=1-pow(1-sm(10.45,14.66,t),2.2),
   slow=quiet?.17:1,flow=sm(13.,16.,t),life=sin(clock*.37)*flow,drift=sin(clock*.23)*.108*slow;
   let fov=portrait?54:43, ratio=Math.tan(fov*PI/360),
       dist=max(2.95/(ratio*aspect),3.45/ratio);
   if(portrait)dist=max(2.24/(ratio*aspect),3.24/ratio);
   const center=2.02,coverD=.794/(ratio*min(.33,aspect*.581));
   // The camera follows only part of the fall, leaving the impact in view.
   const dropPhase=clamp(t/3),dropY=center*(1-.13*dropPhase-.87*dropPhase*dropPhase)+.031*sin(clock*2.2)*(1-dropPhase);
   splash(t);
   const dropSize=mix(.235,.095,sm(.25,2.91,t))*(1-sm(2.925,3.045,t));
   env.drop.visible=dropSize>.0001;env.drop.scale.set(dropSize,dropSize*(1+.275*sm(.85,2.73,t)+.016*sin(clock*3.9)),dropSize);env.drop.position.set(0,dropY,0);
   U.tear.value.copy(env.drop.position);U.act.value=t;U.secret.value=h;U.tick.value=clock;U.power.value=beat;
   // Pre-empt the fan of twelve additional blooms if even the single rose is slow.
   const sample=budget<.35&&t>10.31?max(.029,budget*.54):budget;

   // The stem rises through the dissolving flukes on the same continuous clock.
   rose.update(t,h,clock,yaw*.48+life*.29,dip,beat,min(sh,sw*1.49)/820,sample);
   const seaAge=max(0,fall),waterline=sm(3.06,4.65,seaAge);
   const routeTime=h-seaAge+1.84*(1-exp(-seaAge/1.84));
   const v=h>=0?voyage(routeTime,1-sm(.53,1.42,aspect),quiet):null;
   U.descent.value=fall;
   if(fall>=0&&v){
     const salute=sm(0,1.23,fall)*(1-sm(1.23,3.1,fall));
     v.pitch=mix(v.pitch,-.64,sm(.52,3.39,fall))+.26*salute+.61*sm(3.25,6.68,fall);
     v.y=mix(v.y,.14,sm(.97,3.33,fall))+.47*salute+2.69*sm(3.28,4.57,fall)-1.67*sm(4.57,7.4,fall);
   }
   if(U.impactXZ){
     if(v&&fall>=0){
       const hx=cos(v.heading),hz=sin(v.heading);
       U.impactXZ.value.set(v.x+1.91*hx,v.z+1.91*hz,hx,hz);
     }else U.impactXZ.value.set(-.54,.04,1,0);
   }
   env.sky.visible=env.stars.visible=fall<4.61;
   sea(v,fall,clock,budget,sh);
   fx(t,h,heartAge,budget,quiet,v,fall);
   
   if(v&&h<2.7)rose.rose.updateMatrixWorld();
   whale(t,aspect,budget,quiet,v,rose.rose.matrixWorld,voyage);
   let a=-.085*sin(PI*dropPhase)+.077*sm(1.,3.,t);
   a+=.246*sm(2.95,4.8,t)-.642*sm(4.88,7.38,t)+.319*sm(7.38,9.93,t);
   if(t>10.)a=drift*flow-yaw*.41+sin((t-10.)*1.14)*.115*(1-flow);
   if(quiet)a=0;
   let zoom=coverD*(1-.39*sm(0.,1.75,t));
   zoom=mix(zoom,portrait?2.65:2.28,sm(1.67,3.09,t));
   zoom=mix(zoom,portrait?4.34:3.6,sm(3.08,3.94,t));
   zoom=mix(zoom,5.43,sm(3.94,5.65,t));
   zoom=mix(zoom,2.76,sm(5.87,9.67,t));
   zoom+=.41*sm(9.6,10.33,t);
   let heroDist=dist*(1+.024*life-.072*beat);
   zoom=mix(zoom,heroDist,pull);
   zoom*=1+.027*slow*sm(13.64,14.92,t)*(1-sm(14.92,15.28,t))-.031*slow*sm(15.0,15.31,t)*(1-sm(15.31,16.44,t));
   let look=mix(dropY-.49+.91*dropPhase,.37,sm(2.57,3.07,t));
   look=mix(look,.72,sm(3.05,3.86,t));look=mix(look,.88,sm(3.86,5.57,t));
   look=mix(look,3.12,sm(5.57,9.55,t));
   look=mix(look,portrait?2.42:2.46,pull);
   let lift=mix(dropY-.09+.49*dropPhase,.64,sm(1.21,3.12,t));
   lift=mix(lift,1.18,sm(3.09,4.12,t));lift=mix(lift,2.84,sm(4.12,5.93,t));lift=mix(lift,3.57,sm(5.93,9.73,t));
   lift=mix(lift,3.005+.142*life,pull);
   const track=sm(3.79,5.55,t)*(1-sm(10.92,14.61,t));
   const tall=1-sm(.53,1.42,aspect),whaleSize=1.46+.36*(1-tall);
   const rush=sm(5.59,6.79,t)*(1-sm(7.02,8.32,t));
   const perch=max((2.14-.34*tall)/(ratio*aspect),(1.81+.77*tall)/ratio)*whaleSize;
   const breach=sm(5.39,9.28,t);
   const liftArc=1-pow(1-sm(5.42,9.34,t),2.1);
   a=mix(a,slow*(.18-.34*sm(5.35,9.96,t)),track);
   zoom=mix(zoom,perch*(.475+.221*sm(7.18,8.95,t)+.221*sm(8.97,10.33,t)+.095*sm(10.29,11.18,t)-.147*rush*slow*tall-.032*rush*slow),track);
   // Hold the fullest profile at the summit before the flukes scatter.
   zoom*=1.-(.106-.042*tall)*sm(8.18,9.57,t)*(1-sm(9.72,10.97,t));
   const tableau=sm(8.97,9.71,t)*(1-sm(9.81,10.63,t));
   zoom*=1.+(.035+.099*tall)*tableau;
   const apex=1.78+1.05*tall;
   look=mix(look,whaleSize*mix(.26,apex,liftArc)-(apex*whaleSize-2)*sm(10.,12.7,t),track);
   lift=mix(lift,whaleSize*(.24+.60*breach+.58*sm(10.,12.55,t)),track);
   // Stay under the chin for scale, then ease past the first rose into the fan.
   const crest=sm(5.6,6.91,t)*(1-sm(7.1,9.46,t));
   const eye=sm(5.37,6.47,t)*(1-sm(6.72,7.81,t));
   const close=sm(10.39,12.18,t)*(1-sm(12.28,14.93,t));
   const burst=sm(5.51,5.7,t)*(1-sm(5.7,6.33,t));
   const pass=sm(6.02,6.87,t)*(1-sm(6.93,7.73,t));
   look+=pass*(1.14+.58*tall)+crest*(.85+.08*tall)+.13*burst-.33*eye;
   look-=.10*tableau;
   look=mix(look,2.77+.31*sm(11.76,12.93,t),close);
   lift=mix(lift,2.62,close);
   zoom=mix(zoom,portrait?5.31:4.46,close);
   camera.position.set(zoom*sin(a),lift,zoom*cos(a));
   target.set(-1.09*eye-.23*pass+.16*crest+.20*tall*sm(7.53,8.94,t)*(1-sm(9.26,10.61,t))-.16*sm(8.6,9.49,t)*(1-sm(9.62,10.4,t)),look,0);
   if(v){
     // Gently drift from a broadside to a three-quarter view. Drag offsets the tracking rig.
     const q=v.q, open=v.swim,bank=yaw+(.84*sin(q*.36-.57)+.29*sin(q*.73+.8))*slow;
     const az=bank-v.heading;
     const widthFactor=Math.sqrt(1-.52*sin(bank)**2-.24*sin(v.pitch)**2);
     const sway=1+(.069-.044*tall)*sin(q*.65+.82)-(.067-.042*tall)*sin(q*.3);
     const broadside=(2.78+.14*tall)*widthFactor+.115*abs(sin(2*bank));
     const range=max(broadside/aspect,1.756+.518*abs(sin(v.pitch)))*sway*v.scale/ratio;
     const elev=-.185+.139*sin(.47*q-1.46)*slow-dip;
     const camY=max(.42,v.y+range*sin(elev));
     const plane=Math.sqrt(max(1,range**2-(camY-v.y)**2));
     const lead=-.078+.065*sin(q*.53)+.18*sin(bank);
     camera.position.lerp(dv.set(v.x+plane*sin(az),camY,v.z+plane*cos(az)),open);
     target.lerp(dv.set(v.x+lead*cos(v.heading),v.y-.17,v.z+lead*sin(v.heading)),open);
     if(fall>=0){
       const push=sm(.26,2.38,fall)*(1.-sm(3.06,4.4,fall));
       const sweep=az+.29*push;
       const near=range*(.685-.13*tall);
       camera.position.lerp(dv.set(v.x+near*sin(sweep),.39+.41*sm(2.66,3.52,fall),v.z+near*cos(sweep)),push);
       target.lerp(dv.set(v.x+.31*cos(v.heading),max(1.13,v.y-.21),v.z+.31*sin(v.heading)),push);
       const settle=sm(4.68,10.,fall);
       const driftIn=sm(9.8,17.,seaAge)*(1.-sm(19.,30.,seaAge));
       const range2=mix(range,max(4.18/aspect,3.39)/ratio*(1+.057*sin(seaAge*.38)-.128*driftIn),settle);
       const a2=az+(.086*sin(seaAge*.45)-.042*seaAge)*slow*settle;
       const y2=mix(2.22,2.64+.43*sin(seaAge*.33)-.42*driftIn,settle);
       camera.position.lerp(dv.set(v.x+sin(a2)*range2,max(1.33,y2-sin(dip)*range2+.27*sin(seaAge*.78)),v.z+cos(a2)*range2),waterline);
       target.lerp(dv.set(v.x,mix(2.26,1.94+.13*tall+.13*sin(seaAge*.33),settle),v.z),waterline);
     }
   }
   camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(target);camera.updateMatrixWorld();
   if(v&&fall<0)for(let i=0;i<2;i++){
     const length=(i?1.99:-2.16)*v.scale,local=length*cos(v.pitch);
     ends[i].set(v.x+local*cos(v.heading),v.y+length*sin(v.pitch),v.z+local*sin(v.heading)).project(camera);
   }
   meadow(h,clock,camera,t,quiet);
   env.water.visible=false;
   const pix=rose.flower.children[0].material.uniforms.pixel; const native=pix.value;
   const interval=budget<.18&&t>10?3:budget<.42&&t>7?2:1;
   if(fall<4.25&&(!mirrorFrame||mirrorFrame%interval===0||t<.1||abs(t-lastReflectT)>.52||abs(h-lastReflectH)>.42)){
    lastReflectT=t;lastReflectH=h;
    mirror.fov=fov;mirror.updateProjectionMatrix();
    mirror.position.copy(camera.position);mirror.position.y*=-1;mirror.lookAt(target.x,-target.y,target.z);
    // The tight bud close-up has no reflection above the bottom of the frame.
    const visible=rose.rose.visible;
    if(t>7.75&&t<11.75)rose.rose.visible=false;
    pix.value*=mirrorScale;U.screen.value.set(rt.width,rt.height);renderer.setRenderTarget(rt);renderer.render(scene,mirror);renderer.setRenderTarget(null);
    rose.rose.visible=visible;
    }
   mirrorFrame++;env.water.visible=fall<4.25;
   // At the surface crossing the lake is a translucent veil, no longer a solid occluder.
   env.water.material.depthWrite=fall<3.16;
   pix.value=native;U.screen.value.set(sw,sh);
   renderer.render(scene,camera);
   const optical=(h<0?sm(4.77,5.58,t)*(1.-sm(8.6,10.44,t)):sm(1.91,2.61,fall));
   if(optical>.0)finishFrame(optical,sm(3.1,4.94,fall));
   const now=performance.now();
   // React before the bloom. Ignore isolated stalls and background-tab time.
   if(prev&&now-prev<1100)frames.push(now-prev);
   if(frames.length>=9){
     frames.sort((a,b)=>a-b);
     const ms=frames[4];
     if(ms>39){
       good=0;
       // Give up fine reflection samples first. A phone keeps >2 physical pixels
       // per CSS pixel even under sustained load on a 3x screen.
       const floor=ms>110?.046875:ms>67?.125:.3125;
       const next=ms>68?.32:.37;
       const scaleNext=ms>76?.82:ms>53?.91:1;
       if(t<7.5)budget=min(budget,floor);
       else budget=min(budget,max(.046875,Math.round(min(floor,budget*(ms>68?.67:.84))*64)/64));
       if(mirrorScale>next||scale>scaleNext){
         mirrorScale=min(mirrorScale,next);scale=min(scale,scaleNext);size();
       }
     }else if(ms<28&&++good>=3){
       good=0;
       if(scale<1){scale=min(1,scale+.09);size()}
       else if(t>13&&budget<1)budget=min(1,budget*1.32);
       else if(mirrorScale<.45){mirrorScale=.45;size()}
     }
     frames.length=0;
   }
   prev=now;
 }
 render.hit=(u,v)=>{
   const a=ends[0],b=ends[1],dx=(b.x-a.x)*width*.5,dy=(b.y-a.y)*height*.5;
   const x=(u-.5-.5*a.x)*width,y=(.5-.5*a.y-v)*height;
   const f=clamp((x*dx+y*dy)/max(1,dx*dx+dy*dy));
   return Math.hypot(x-dx*f,y-dy*f)<min(width,height)*(.145+.082*sin(f*PI));
 };
 render.tap=(x,y,t)=>{
   dv.set(x/width*2-1,1-y/height*2,.25).unproject(camera).sub(camera.position).normalize();
   U.wish.value.copy(camera.position).addScaledVector(dv,4.7);U.wtime.value=t;
 };
 // Do not spend the first downbeat compiling and uploading the opening scene.
 render.firstFrame=done=>{
   const gl=renderer.getContext();
   if(!gl.fenceSync){requestAnimationFrame(done);return}
   const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(!fence){requestAnimationFrame(done);return}
   gl.flush();
   const end=performance.now()+1350;
   function ready(){
     if(!gl.isContextLost()&&performance.now()<end&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
       requestAnimationFrame(ready);return
     }
     gl.deleteSync(fence);done()
   }
   requestAnimationFrame(ready)
 };
 return render
};
