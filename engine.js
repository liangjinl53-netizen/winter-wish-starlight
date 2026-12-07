((root)=>{
 'use strict';
 const M=root.Cinematic,TAU=Math.PI*2;
 function create(canvas,starCanvas,options={}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});
  if(!gl)throw Error('这台设备暂不支持 WebGL，请使用支持硬件加速的浏览器。');
  const overlay=starCanvas.getContext('2d');
  let w=innerWidth,h=innerHeight,dpr=1,elapsed=0,last=0,introStart=0,frame=0,ready=false,sky=null;
  let treeYaw=0,treePitch=0,treeYawTarget=0,treePitchTarget=0;
  let yaw=0,pitch=.12,yawTarget=0,pitchTarget=.12,drag=null,lastTouch=0;
  let snowOn=true,skyBlend=0,lastMeteor=0,meteors=[],meteorCount=0,clickCount=0,running=!options.waitForStart;
  let eye=[0,3.2,16.4],target=[0,.55,0],basis=M.basis(eye,target),offset=0,lens=1.732;
  let seed=1225;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const palettes=[[1,.79,.42],[1,.54,.69],[.37,.83,1],[.70,.48,1],[.28,1,.78],[1,.94,.76],[1,.42,.33]];
  const particleData=[],particleCount=innerWidth<700?14500:24500;
  function add(x,y,z,type=0){
   const a=random()*TAU,r=32+random()*50,lat=random()<.65?(Math.sin(a*1.4)*.24+(random()+random()-1)*.23):(random()-.5)*Math.PI;
   const color=palettes[type===1?Math.floor(random()*palettes.length):random()<.43?0:Math.floor(random()*palettes.length)];
   particleData.push(x,y,z,random()*TAU,random(),random(),type,
    Math.cos(lat)*Math.sin(a)*r,Math.sin(lat)*r,-Math.cos(lat)*Math.cos(a)*r,
    ...color,.55+random()*1.5);
  }
  for(let i=0;i<particleCount;i++){
   const t=Math.pow(random(),.80),a=random()*TAU,tier=(t*10)%1;
   const r=(.04+t*3.15)*(.66+.34*Math.pow(tier,.65))*(.35+.65*Math.sqrt(random()));
   add(Math.cos(a)*r,4.35-t*7.6+(random()-.5)*.08,Math.sin(a)*r);
  }
  for(let ribbon=0;ribbon<3;ribbon++)for(let i=0;i<1050;i++){
   const t=i/1049,a=t*TAU*4.5+ribbon*TAU/3,r=.09+t*3.18;
   add(Math.cos(a)*r,4.35-t*7.6,Math.sin(a)*r,1);
  }
  for(let i=0;i<220;i++){const a=random()*TAU;add(Math.cos(a)*.09,-3.25-random()*.55,Math.sin(a)*.09);}
  // Extra stars fill the entire celestial sphere, including behind the visitor.
  for(let i=0;i<(innerWidth<700?16000:28000);i++)add(0,0,0,2);
  const total=particleData.length/14;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  function program(v,f){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}
  const projection=`uniform vec3 uEye,uRight,uUp,uForward;uniform vec2 uResolution;uniform float uOffset,uDpr,uLens;
   vec4 project(vec3 p){vec3 v=p-uEye;float z=dot(v,uForward);return vec4(dot(v,uRight)*uLens/(uResolution.x/uResolution.y)+uOffset*z,dot(v,uUp)*uLens, z*.999-.10,z);}`;
  const panoramaGLSL=`uniform sampler2D uPanorama;
   vec2 panoramaUV(vec3 d){d=normalize(d);return vec2(fract(atan(d.x,-d.z)/6.2831853+.5),.5-asin(clamp(d.y,-1.,1.))/3.14159265);}
   float panoramaMask(vec3 d){vec2 uv=panoramaUV(d);vec3 p=texture2D(uPanorama,uv).rgb;float blue=(p.b-p.r)/(p.r+p.g+p.b+.015);return smoothstep(.19,.31,blue)*(1.-smoothstep(.52,.59,uv.y));}`;
  const particleProgram=program(`precision highp float;attribute vec3 aTarget,aSky,aColor;attribute vec4 aSeed;attribute float aSize;
   ${projection} uniform float uTime,uIntro,uSky,uModel,uPitch,uReduced,uPulse;uniform vec3 uStar;
   varying vec3 vColor;varying float vAlpha;varying highp vec3 vDirection;
   float ease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
   void main(){float phase=aSeed.x+uIntro*1.15;float radius=.65+aSeed.z*5.8;
    float flow=fract(aSeed.y+uIntro*.27);vec3 vortex=uStar+vec3(cos(phase)*radius,sin(phase)*radius,flow*32.-18.);
    float formed=uReduced>.5?1.:ease((uIntro-4.8-aSeed.y*1.2)/5.1);
    vec3 p=mix(vortex,aTarget,formed);float c=cos(uModel),s=sin(uModel);p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);
    c=cos(uPitch);s=sin(uPitch);p=vec3(p.x,p.y*c-p.z*s,p.z*c+p.y*s);
    p=mix(p,aSky,uSky);vDirection=normalize(aSky);gl_Position=project(p);float depth=gl_Position.w;
    float cap=mix(42.,13.,uSky);float pixels=mix(mix(112.,72.,formed),175.,uSky)*min(1.2,uResolution.y/850.);gl_PointSize=clamp(aSize*pixels*uDpr/max(depth,.2),1.2,cap*uDpr);
    float appear=uReduced>.5?1.:ease((uIntro-1.05-aSeed.y*.6)/1.1);
    float nearFade=smoothstep(.16,1.0,depth);float farFade=1.-smoothstep(100.,150.,depth);
    vAlpha=appear*nearFade*farFade*(.68+.25*sin(uTime*.7+aSeed.x*3.));
    vAlpha*=mix(1.,.22+.78*smoothstep(0.,2.,4.35-aTarget.y),formed*(1.-uSky));
    vAlpha*=mix(1.,smoothstep(-3.8,-2.8,aSky.y),uSky);
    vColor=aColor*(1.+min(aSeed.w,1.)*.18)*mix(1.,.90,formed*(1.-uSky))*(1.+uPulse*.09);if(aSeed.w>1.5)vAlpha*=ease(uSky);
    if(depth<=.12||(aSeed.w>1.5&&uSky<.001)){gl_Position=vec4(2.,2.,2.,1.);vAlpha=0.;}
   }`, `precision mediump float;varying vec3 vColor;varying float vAlpha;varying highp vec3 vDirection;uniform highp float uSky;${panoramaGLSL}
   void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
    float glow=exp(-r*r*7.)*.29+exp(-r*r*75.)*.84;float core=exp(-r*r*180.)*.20;
    float mask=uSky>.001?panoramaMask(vDirection):1.;gl_FragColor=vec4(vColor*glow+vec3(core),vAlpha*mix(1.,mask,uSky));}`);
  const screenProgram=program(`attribute vec2 aPosition;varying vec2 vUv;void main(){vUv=aPosition;gl_Position=vec4(aPosition,.999,1.);}`,
   `precision highp float;varying vec2 vUv;uniform float uTime,uSky,uVisible,uOffset,uAspect,uLens;uniform vec3 uEye,uRight,uUp,uForward;${panoramaGLSL}
   float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
   void main(){vec3 ray=normalize(uForward+uRight*(vUv.x-uOffset)*uAspect/uLens+uUp*vUv.y/uLens);
    float az=atan(ray.x,-ray.z),el=asin(ray.y),t=uTime;
    vec3 col=vec3(.012,.021,.051);float neb=noise(ray*4.)*.55+noise(ray*10.)*.27+noise(ray*24.)*.12;
    float milky=exp(-pow((el-sin(az*1.4)*.23)/.18,2.));
    vec3 cosmos=vec3(.025,.035,.082)+mix(vec3(.045,.08,.19),vec3(.17,.065,.21),neb)*milky*neb*1.7;
    vec3 aurora=vec3(0.);
    for(int j=0;j<4;j++){float b=float(j);float ridge=.40+b*.17+sin(az*2.8+t*.065+b*2.)*.16+sin(az*6.-t*.035+b)*.055;
      float d=el-ridge;float beam=exp(-abs(d)*24.)+exp(-pow((d+.11)/.17,2.))*.40;
      float folds=.60+.40*sin(az*95.+sin(az*11.+t*.09)*5.+b);
      vec3 tint=mix(vec3(.08,.85,.62),vec3(.70,.18,.90),.35+.30*sin(az*2.+b*1.9+t*.04));
      tint=mix(tint,vec3(.16,.46,.95),.2+.2*sin(az*3.+b));aurora+=tint*beam*folds*.42;
    }
    vec3 photo=texture2D(uPanorama,panoramaUV(ray)).rgb;float skyMask=panoramaMask(ray);
    cosmos=photo*.96+(aurora*.9+mix(vec3(.015,.025,.065),vec3(.05,.018,.07),neb)*milky*neb)*skyMask;
    float vignette=1.-.17*dot(vUv,vUv);col=mix(col,cosmos,uSky)*vignette;
    gl_FragColor=vec4(col*uVisible,1.);
   }`);
  const lineProgram=program(`precision highp float;attribute vec3 aPosition,aColor;${projection}varying vec3 vColor;varying highp vec3 vDirection;void main(){gl_Position=project(aPosition);vColor=aColor;vDirection=normalize(aPosition);}`,`precision mediump float;varying vec3 vColor;varying highp vec3 vDirection;${panoramaGLSL}void main(){gl_FragColor=vec4(vColor,panoramaMask(vDirection));}`);
  const snowProgram=program(`precision highp float;attribute vec4 aSnow;${projection}uniform float uTime,uAlpha;varying float vAlpha;void main(){vec3 p=vec3(aSnow.x,mod(aSnow.y-uTime*(.12+aSnow.w*.2)+12.,24.)-12.,aSnow.z);gl_Position=project(p);gl_PointSize=clamp((1.+aSnow.w*2.)*uDpr*9./max(gl_Position.w,1.),1.,6.*uDpr);vAlpha=uAlpha*(.1+aSnow.w*.35)*smoothstep(-3.6,-3.1,p.y);if(gl_Position.w<.3)vAlpha=0.;}`,`precision mediump float;varying float vAlpha;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.64,.78,1.,max(0.,1.-d)*vAlpha);}`);
  const mainBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,mainBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(particleData),gl.STATIC_DRAW);
  const screenBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const snowData=[];for(let i=0;i<420;i++)snowData.push((random()-.5)*35,(random()-.5)*24,(random()-.5)*35,random());
  const snowBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,snowBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(snowData),gl.STATIC_DRAW);
  const lineBuffer=gl.createBuffer();
  const panoramaTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,panoramaTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([7,13,29,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  let panoramaRequested=false;const panoramaImage=new Image();panoramaImage.decoding='async';panoramaImage.fetchPriority='low';panoramaImage.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,panoramaTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,panoramaImage);canvas.dataset.environment='photographic-panorama';};panoramaImage.onerror=()=>{panoramaRequested=false;options.onError?.('冬夜全景还在加载，稍后会为你展开。');};function loadPanorama(){if(!panoramaRequested){panoramaRequested=true;panoramaImage.src='winter-panorama.png';}}
  const locations=new Map();function loc(p,k){let map=locations.get(p);if(!map){map={};locations.set(p,map);}return map[k]??(map[k]=gl.getUniformLocation(p,k));}
  const f=(p,k,v)=>gl.uniform1f(loc(p,k),v),v3=(p,k,v)=>gl.uniform3fv(loc(p,k),v);
  function attribute(p,name,size,stride,off){const l=gl.getAttribLocation(p,name);if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,gl.FLOAT,false,stride*4,off*4);}
  function resetAttributes(){for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);}
  function common(p){resetAttributes();gl.useProgram(p);v3(p,'uEye',eye);v3(p,'uRight',basis.right);v3(p,'uUp',basis.up);v3(p,'uForward',basis.forward);gl.uniform2f(loc(p,'uResolution'),w,h);f(p,'uOffset',offset);f(p,'uDpr',dpr);f(p,'uLens',lens);}
  function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,w<700?1.65:1.7);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);starCanvas.width=canvas.width;starCanvas.height=canvas.height;overlay.setTransform(dpr,0,0,dpr,0,0);gl.viewport(0,0,canvas.width,canvas.height);}
  function rayAt(x,y){const sx=(x/w*2-1-offset)*(w/h)/lens,sy=(1-y/h*2)/lens;return M.normalize(basis.forward.map((v,i)=>v+basis.right[i]*sx+basis.up[i]*sy));}
  function meteor(x,y,manual=false){
   const ray=rayAt(x,y),anchor=eye.map((v,i)=>v+ray[i]*38);const right=basis.right,up=basis.up;
   for(let j=0;j<(manual?3:1);j++){
    const spread=j*.45,vector=right.map((v,i)=>-v*(13+j)+up[i]*(-17-j*2));
    const start=anchor.map((v,i)=>v-vector[i]*.3+right[i]*spread+up[i]*spread);
    meteors.push({start,vector,born:elapsed+j*.11,duration:1.6+random()*.6,color:palettes[(manual?2+j:Math.floor(random()*6))%palettes.length]});meteorCount++;
   }
   if(meteors.length>40)meteors.splice(0,meteors.length-40);
   canvas.dataset.meteors=String(meteorCount);if(manual){clickCount++;canvas.dataset.meteorClicks=String(clickCount);}
  }
  function drawMeteors(){const data=[];meteors=meteors.filter(m=>elapsed-m.born<m.duration);for(const m of meteors){const age=(elapsed-m.born)/m.duration;if(age<0)continue;for(let i=0;i<24;i++){const a=age-i*.015,b=a-.015;if(b<0)continue;const bright=Math.sin(age*Math.PI)*Math.pow(1-i/25,2)*skyBlend;for(const k of [a,b]){data.push(...m.start.map((v,j)=>v+m.vector[j]*k),...m.color.map(v=>v*bright*1.6));}}}
   if(!data.length)return;common(lineProgram);gl.bindBuffer(gl.ARRAY_BUFFER,lineBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);attribute(lineProgram,'aPosition',3,6,0);attribute(lineProgram,'aColor',3,6,3);gl.drawArrays(gl.LINES,0,data.length/6);
  }
  function drawGuide(star,alpha){overlay.clearRect(0,0,w,h);if(alpha<=0)return;const q=M.project(star,eye,target,w,h,offset,lens);if(q.z<.1)return;const size=Math.max(9,Math.min(22,155/q.z));
   overlay.save();overlay.globalAlpha=alpha;overlay.translate(q.x,q.y);const g=overlay.createRadialGradient(0,0,0,0,0,size*5);g.addColorStop(0,'#fff3cfb0');g.addColorStop(.2,'#ffca6940');g.addColorStop(1,'#ffca6900');overlay.fillStyle=g;overlay.fillRect(-size*5,-size*5,size*10,size*10);
   overlay.rotate(elapsed*.045);overlay.shadowColor='#ffe4a1';overlay.shadowBlur=17;overlay.fillStyle='#fff2cb';overlay.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?size*.42:size;overlay.lineTo(Math.cos(a)*r,Math.sin(a)*r);}overlay.closePath();overlay.fill();overlay.shadowBlur=0;overlay.strokeStyle='#ffe9ba70';overlay.lineWidth=.65;overlay.beginPath();overlay.moveTo(-size*3,0);overlay.lineTo(size*3,0);overlay.moveTo(0,-size*3);overlay.lineTo(0,size*3);overlay.stroke();overlay.restore();
  }
  function updateSky(dt){
   if(!sky)return;const age=elapsed-sky.start;
   const wanted=sky.returning?0:M.ease(age/(reduced?1.5:5.4));
   skyBlend=sky.returning?sky.returnFrom*(1-M.ease((elapsed-sky.returnStart)/3.4)):wanted;
   yaw+=(yawTarget-yaw)*(1-Math.exp(-dt*5));pitch+=(pitchTarget-pitch)*(1-Math.exp(-dt*5));
   if(!drag&&!reduced&&elapsed-lastTouch>4)yawTarget+=dt*.018;
   canvas.dataset.yaw=yaw.toFixed(3);canvas.dataset.pitch=pitch.toFixed(3);
   options.onSkyFrame?.({blend:skyBlend,message:M.ease((age-3.6)/2.6)*(sky.returning?skyBlend:1),ready:age>6.2,returning:sky.returning});
   if(!reduced&&age>2&&elapsed-lastMeteor>.5+Math.sin(elapsed*.7)*.22){meteor(w*(.15+random()*.85),h*(.05+random()*.65));lastMeteor=elapsed;}
   if(sky.returning&&skyBlend<.0001){sky=null;skyBlend=0;meteors=[];canvas.dataset.scene='tree';options.onReturn?.();}
  }
  function render(now){requestAnimationFrame(render);const dt=Math.min((now-(last||now))/1000,.045);last=now;if(document.hidden)return;if(!running){gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);overlay.clearRect(0,0,w,h);return;}elapsed+=dt;const intro=options.getIntroTime?options.getIntroTime():elapsed-introStart,shot=M.shot(intro,w<700&&h>=w,reduced,h<730);updateSky(dt);
   treeYaw+=(treeYawTarget-treeYaw)*(1-Math.exp(-dt*5));treePitch+=(treePitchTarget-treePitch)*(1-Math.exp(-dt*4));if(!drag&&!reduced&&intro>14)treeYawTarget+=dt*.065;
   const idle=reduced?0:Math.max(0,intro-14);const treeEye=[shot.eye[0]+Math.sin(idle*.11)*.55,shot.eye[1]+Math.sin(idle*.09)*.22,shot.eye[2]+Math.sin(idle*.08)*.55];
   const skyEye=[0,0,0],skyDirection=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
   eye=M.vector(treeEye,skyEye,skyBlend);const treeDir=M.normalize(shot.target.map((v,i)=>v-treeEye[i]));const dir=M.normalize(M.vector(treeDir,skyDirection,skyBlend));target=eye.map((v,i)=>v+dir[i]);basis=M.basis(eye,target);offset=shot.offset*(1-skyBlend);lens=M.mix(1.732,1.15,skyBlend);
   const visible=shot.visible;if(!ready&&shot.ui>.99){ready=true;canvas.dataset.entrance='complete';options.onReady?.();}options.onIntroFrame?.(shot.ui);
   gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);resetAttributes();gl.useProgram(screenProgram);gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);attribute(screenProgram,'aPosition',2,2,0);f(screenProgram,'uTime',reduced?0:elapsed);f(screenProgram,'uSky',skyBlend);f(screenProgram,'uVisible',visible);f(screenProgram,'uAspect',w/h);f(screenProgram,'uOffset',offset);f(screenProgram,'uLens',lens);v3(screenProgram,'uEye',eye);v3(screenProgram,'uRight',basis.right);v3(screenProgram,'uUp',basis.up);v3(screenProgram,'uForward',basis.forward);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.enable(gl.BLEND);
   gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);common(particleProgram);gl.bindBuffer(gl.ARRAY_BUFFER,mainBuffer);attribute(particleProgram,'aTarget',3,14,0);attribute(particleProgram,'aSeed',4,14,3);attribute(particleProgram,'aSky',3,14,7);attribute(particleProgram,'aColor',3,14,10);attribute(particleProgram,'aSize',1,14,13);
   f(particleProgram,'uTime',reduced?0:elapsed);f(particleProgram,'uIntro',intro);f(particleProgram,'uSky',skyBlend);f(particleProgram,'uModel',treeYaw);f(particleProgram,'uPitch',treePitch);f(particleProgram,'uReduced',reduced?1:0);f(particleProgram,'uPulse',reduced?0:(options.getPulse?.()||0));v3(particleProgram,'uStar',shot.star);gl.drawArrays(gl.POINTS,0,total);
   if((snowOn||sky)&&intro>12){common(snowProgram);gl.bindBuffer(gl.ARRAY_BUFFER,snowBuffer);attribute(snowProgram,'aSnow',4,4,0);f(snowProgram,'uTime',reduced?0:elapsed);f(snowProgram,'uAlpha',visible*M.ease((intro-12)/2));gl.drawArrays(gl.POINTS,0,snowData.length/4);}
   if(sky)drawMeteors();const guide=[shot.star[0],shot.star[1]*Math.cos(treePitch),shot.star[2]+shot.star[1]*Math.sin(treePitch)];drawGuide(guide,visible*(1-skyBlend));
   if(sky)for(const m of meteors){const age=(elapsed-m.born)/m.duration;if(age<0||age>1)continue;const pos=m.start.map((v,i)=>v+m.vector[i]*age),q=M.project(pos,eye,target,w,h,offset);if(q.z<.5||q.x<0||q.x>w||q.y<0||q.y>h)continue;overlay.save();overlay.globalCompositeOperation='lighter';overlay.globalAlpha=Math.sin(age*Math.PI)*skyBlend;const g=overlay.createRadialGradient(q.x,q.y,0,q.x,q.y,12);g.addColorStop(0,'#ffffff');g.addColorStop(.12,'#cceaffd0');g.addColorStop(.4,'#8cbdff45');g.addColorStop(1,'#8cbdff00');overlay.fillStyle=g;overlay.fillRect(q.x-12,q.y-12,24,24);overlay.restore();}
   frame++;
  }
  canvas.addEventListener('pointerdown',e=>{if(!ready&&!sky)return;drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};lastTouch=elapsed;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(sky){yawTarget-=dx*.004;pitchTarget=M.clamp((pitchTarget+dy*.003+1.12)/2.5)*2.5-1.12;}else{treeYawTarget+=dx*.007;treePitchTarget=Math.max(-.20,Math.min(.20,treePitchTarget+dy*.002));}drag.x=e.clientX;drag.y=e.clientY;lastTouch=elapsed;});
  canvas.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<9){if(sky)meteor(e.clientX,e.clientY,true);else options.onTreeClick?.(e.clientX,e.clientY);}drag=null;lastTouch=elapsed;});
  canvas.addEventListener('pointercancel',()=>{drag=null;});
  addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{last=0;});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();options.onError?.('画面暂时中断，请刷新页面重新点亮星空。');});
  resize();canvas.dataset.particles=String(total);canvas.dataset.scene='tree';canvas.dataset.entrance='flying';requestAnimationFrame(render);
  return{start(){running=true;last=0;setTimeout(loadPanorama,8000);},startSky(){if(sky)return;loadPanorama();sky={start:elapsed,returning:false};yaw=yawTarget=0;pitch=pitchTarget=.12;lastTouch=elapsed;lastMeteor=elapsed;canvas.dataset.scene='starry-sky';},returnTree(){if(!sky||sky.returning)return;sky.returning=true;sky.returnStart=elapsed;sky.returnFrom=skyBlend;},replay(){introStart=elapsed;ready=false;treeYaw=treeYawTarget=0;treePitch=treePitchTarget=0;canvas.dataset.entrance='flying';options.onIntroFrame?.(0);},setSnow(v){snowOn=v;},isSky(){return!!sky;}};
 }
 root.WinterEngine={create};
})(window);
