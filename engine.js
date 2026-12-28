((root)=>{
 'use strict';
 const M=root.Cinematic,TAU=Math.PI*2;
 function create(canvas,starCanvas,options={}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});
  if(!gl)throw Error('这台设备暂不支持 WebGL，请使用支持硬件加速的浏览器。');
  const overlay=starCanvas.getContext('2d');
  let w=innerWidth,h=innerHeight,dpr=1,elapsed=0,last=0,introStart=0,frame=0,ready=false,sky=null,wish=null,wishFrame=null;
  let treeYaw=0,treePitch=0,treeYawTarget=0,treePitchTarget=0;
  let yaw=0,pitch=.12,yawTarget=0,pitchTarget=.12,drag=null,lastTouch=0;
  let snowOn=true,skyBlend=0,lastMeteor=0,meteors=[],meteorCount=0,clickCount=0,running=!options.waitForStart;
  let eye=[0,3.2,16.4],target=[0,.55,0],basis=M.basis(eye,target),offset=0,lens=1.732;
  let seed=1225;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const palettes=[[1,.79,.42],[1,.54,.69],[.37,.83,1],[.70,.48,1],[.28,1,.78],[1,.94,.76],[1,.42,.33]];
  const particleData=[],particleCount=innerWidth<700?28000:42000;
  function add(x,y,z,type=0){
   const a=random()*TAU,r=32+random()*50,lat=random()<.30?(Math.sin(a)*.65+(random()+random()-1)*.18):Math.asin(random()*2.-1.);
   const color=palettes[type===1?Math.floor(random()*palettes.length):random()<.43?0:Math.floor(random()*palettes.length)];
   particleData.push(x,y,z,random()*TAU,random(),random(),type,
    Math.cos(lat)*Math.sin(a)*r,Math.sin(lat)*r,-Math.cos(lat)*Math.cos(a)*r,
    ...color,.55+random()*1.5);
  }
  for(let i=0;i<particleCount;i++){
   add(...root.WinterEntrance.treePoint(random));
  }
  for(let ribbon=0;ribbon<3;ribbon++)for(let i=0;i<1050;i++){
   const t=i/1049;add(...root.WinterEntrance.helix(t,ribbon),1);
  }
  for(let i=0;i<220;i++){const a=random()*TAU;add(Math.cos(a)*.09,-3.25-random()*.55,Math.sin(a)*.09);}
  // Extra stars fill the entire celestial sphere, including behind the visitor.
  for(let i=0;i<(innerWidth<700?16000:28000);i++)add(0,0,0,2);
  const total=particleData.length/14;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  function program(v,f){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}
  const projection=`uniform vec3 uEye,uRight,uUp,uForward;uniform vec2 uResolution;uniform float uOffset,uDpr,uLens;
   vec4 project(vec3 p){vec3 v=p-uEye;float z=dot(v,uForward);return vec4(dot(v,uRight)*uLens/(uResolution.x/uResolution.y)+uOffset*z,dot(v,uUp)*uLens, z*.999-.10,z);}`;
  const panoramaGLSL=`uniform sampler2D uPanorama;uniform float uAlpine;
   vec2 panoramaUV(vec3 d){d=normalize(d);return vec2(fract(atan(d.x,-d.z)/6.2831853+.73077),.5-asin(clamp(d.y,-1.,1.))/3.14159265);}
   float panoramaMask(vec3 d){vec2 uv=panoramaUV(d);vec3 p=texture2D(uPanorama,uv).rgb;float light=dot(p,vec3(.2126,.7152,.0722));if(uAlpine>.5)return texture2D(uPanorama,uv).a;return smoothstep(.28,.60,light)*(1.-smoothstep(.495,.535,uv.y));}`;
  const particleProgram=program(`precision highp float;attribute vec3 aTarget,aSky,aColor;attribute vec4 aSeed;attribute float aSize;
   ${projection} uniform float uTime,uIntro,uSky,uModel,uPitch,uFill,uReduced,uPulse,uWishAge,uWishMorph,uHeartScale,uHeartPulse,uWaveAge;uniform vec3 uStar;
   varying vec3 vColor;varying float vAlpha,vSpark;varying highp vec3 vDirection;
   float ease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
   void main(){float phase=aSeed.x+uIntro*1.85;float radius=.72+aSeed.z*3.8;
    float flow=fract(aSeed.y+uIntro*.22);vec3 vortex=uStar+vec3(cos(phase+flow*6.28)*radius,sin(phase+flow*6.28)*radius,flow*24.-14.);
    float height=clamp((aTarget.y+3.2)/7.9,0.,1.);float ribbon=step(.5,aSeed.w)*(1.-step(1.5,aSeed.w));
    float formed=uReduced>.5?1.:ease((uIntro-6.15-height*3.2-aSeed.y*.3)/2.69);
    formed=mix(formed,uReduced>.5?1.:ease((uIntro-4.8-height*5.5)/.55),ribbon);
    float spread=ease((uIntro-4.8)/1.35),dustRadius=1.0+aSeed.z*4.6;
    vec3 dust=vec3(cos(phase*.45)*dustRadius,-3.55+aSeed.y*.30,sin(phase*.45)*dustRadius);
    vec3 p=mix(mix(vortex,dust,spread),aTarget,formed);float c=cos(uModel),s=sin(uModel);p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);
    c=cos(uPitch);s=sin(uPitch);p=vec3(p.x,p.y*c-p.z*s,p.z*c+p.y*s);
    float theta=aSeed.x,fill=mix(.22+.78*sqrt(aSeed.y),.78+.22*aSeed.y,step(.50,aSeed.z));
    vec3 heart=vec3(3.04*sin(theta)*sin(theta)*sin(theta)*fill,(13.*cos(theta)-5.*cos(2.*theta)-2.*cos(3.*theta)-cos(4.*theta))*.19*fill+.45,cos(aSeed.z*6.283)*sqrt(max(0.,1.-fill*fill))*1.90);
    float heartTurn=.28+sin(min(uWishAge,10.85)*.48)*.075;heart=vec3(heart.x*cos(heartTurn)+heart.z*sin(heartTurn),heart.y,heart.z*cos(heartTurn)-heart.x*sin(heartTurn));float heartLight=.36+.64*smoothstep(-1.5,1.5,heart.z);
    heart.y-=.45;heart*=uHeartScale;heart.y+=.45;float wishFade=1.;
    if(aSeed.z>.75&&uWaveAge>=0.&&uWishAge<10.85){float wave=max(0.,uWaveAge-aSeed.y*.08),progress=clamp(wave/1.1,0.,1.);vec3 direction=normalize(vec3(sin(theta),cos(theta),sin(aSeed.y*6.28)*.65));heart=mix(heart,direction*(2.8+wave*10.)+vec3(0.,.45,0.),ease(progress*2.));wishFade=mix(1.,(1.-ease(progress))*1.65,step(.02,wave));}
    float flight=max(0.,uWishAge-10.85-aSeed.y*.22);if(uWishAge>10.85&&uReduced<.5){vec3 velocity=vec3(sin(aSeed.x*3.7)*.32,-3.-aSeed.y*4.,cos(aSeed.x*2.7)*1.2);heart.x+=heart.x*.22*(1.-exp(-flight*12.));heart+=velocity*flight;heart.y-=1.9*flight*flight;wishFade=1.-ease((uWishAge-13.65)/2.7);}
    vec3 gather=vec3(sin(theta+uWishAge*2.8),cos(theta+uWishAge*2.8),sin(theta*2.))*sin(uWishMorph*3.14159)*.85;
    if(aSeed.w<1.5)p=mix(p,heart+gather,uWishMorph);
    p=mix(p,aSky,uSky*(1.-uWishMorph));if(aSeed.w>1.5)p=aSky;vDirection=normalize(aSky);gl_Position=project(p);float depth=gl_Position.w;
    float cap=mix(20.,6.5,uSky);float pixels=mix(mix(49.,mix(62.,51.,ribbon),formed),78.,uSky);if(aSeed.w>1.5)pixels=mix(98.,78.,uSky);pixels*=min(1.2,uResolution.y/850.);gl_PointSize=clamp(aSize*pixels*uDpr/max(depth,.2),1.0,cap*uDpr);
    float appear=uReduced>.5?1.:ease((uIntro-.85-aSeed.y*.65)/.8);
    float nearFade=smoothstep(.16,1.0,depth);float farFade=1.-smoothstep(100.,150.,depth);
    vAlpha=appear*nearFade*farFade*(.62+.27*sin(uTime*.7+aSeed.x*3.));
    float flightDensity=mix(.06,.72,1.-step(.23,aSeed.y));float bodyAlpha=mix(flightDensity,.25,spread);bodyAlpha=mix(bodyAlpha,.80,formed);bodyAlpha=mix(bodyAlpha,formed*.94,ribbon);
    float leaf=smoothstep(.0,.23,uFill-(aTarget.y+3.5)*.093);
    bodyAlpha*=mix(1.,mix(.091,.56,ribbon),leaf);
    bodyAlpha*=mix(.50,1.,smoothstep(0.,2.2,4.35-aTarget.y));vAlpha*=mix(bodyAlpha,1.,uSky);
    vAlpha*=mix(1.,smoothstep(-3.8,-2.8,aSky.y),uSky);
    vec3 rose=mix(vec3(1.,.47,.68),vec3(.97,.85,1.),aSeed.y);rose=mix(rose,vec3(1.,.84,.56),step(.88,aSeed.z)*.65);
    rose=mix(rose,vec3(.53,.73,1.),(1.-step(.08,aSeed.y))*.40);
    float reveal=uReduced>.5?0.:exp(-pow(abs(uIntro-12.2)/.16,2.));vColor=mix(rose,mix(aColor,vec3(.83,.89,1.),.68),uSky)*(1.+uPulse*.065+reveal*.18*(1.-uSky));vSpark=step(.975,aSeed.z)*(1.-uSky);if(aSeed.w>1.5){float stars=(1.-step(.19,aSeed.y))*.72*(uReduced>.5?1.:ease((uIntro-4.6)/5.));vAlpha=nearFade*farFade*(.48+.32*sin(uTime*.45+aSeed.x*3.))*mix(stars,1.,uSky)*mix(1.,smoothstep(-3.8,-2.8,aSky.y),uSky);vColor=mix(vec3(.73,.83,1.),aColor,.35+uSky*.28);}
    vColor=mix(vColor,mix(vec3(.78,.85,1.),vec3(1.,.92,.80),aSeed.y),uSky*.85);vAlpha*=1.-uSky*.65;if(aSeed.w<1.5){vAlpha*=mix(1.,wishFade*(.85+uHeartPulse*.45),uWishMorph)*(1.-uWishMorph*uSky);vColor=mix(vColor,mix(vec3(1.,.24,.48),vec3(1.,.81,.87),aSeed.y)*heartLight*(1.15+uHeartPulse*.38),uWishMorph*(1.-uSky));}else vAlpha*=1.-uWishMorph*(1.-uSky)*.68;
    if(depth<=.12){gl_Position=vec4(2.,2.,2.,1.);vAlpha=0.;}
   }`, `precision mediump float;varying vec3 vColor;varying float vAlpha,vSpark;varying highp vec3 vDirection;uniform highp float uSky;${panoramaGLSL}
   void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
    vec2 uv=abs(gl_PointCoord-.5)*2.;float rays=exp(-min(uv.x,uv.y)*32.)*exp(-r*3.)*vSpark*.35;
    float glow=exp(-r*r*7.)*.24+exp(-r*r*75.)*.84+rays;float core=exp(-r*r*180.)*.20;
    float moonCut=1.-smoothstep(cos(.027),cos(.023),dot(normalize(vDirection),normalize(vec3(-.036,.50,-.86))));float mask=uSky>.001?panoramaMask(vDirection)*moonCut*mix(.28,.83,smoothstep(.03,.40,vDirection.y)):1.;gl_FragColor=vec4(vColor*glow+vec3(core),vAlpha*mix(1.,mask,uSky));}`);
  const screenProgram=program(`attribute vec2 aPosition;varying vec2 vUv;void main(){vUv=aPosition;gl_Position=vec4(aPosition,.999,1.);}`,
   `precision highp float;varying vec2 vUv;uniform float uTime,uIntro,uSky,uVisible,uOffset,uAspect,uLens,uWishAge,uWishMorph,uHeartPulse,uStarPhoto;uniform vec3 uEye,uRight,uUp,uForward;uniform sampler2D uMoon,uSkyPhoto;${panoramaGLSL}
   float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
   void main(){vec3 ray=normalize(uForward+uRight*(vUv.x-uOffset)*uAspect/uLens+uUp*vUv.y/uLens);
    float az=atan(ray.x,-ray.z),el=asin(ray.y),t=uTime;
    vec3 col=vec3(.003,.005,.013);float neb=noise(ray*4.)*.55+noise(ray*10.)*.27+noise(ray*24.)*.12;
    float night=smoothstep(4.8,11.7,uIntro);
    float galaxy=exp(-pow(abs(el-.07-sin(az*1.6)*.18)/.22,2.));
    vec3 winterNight=vec3(.007,.014,.030)+mix(vec3(.025,.055,.12),vec3(.09,.031,.12),neb)*galaxy*neb*.78;
    vec3 curtains=vec3(0.);
    for(int j=0;j<3;j++){float b=float(j),wave=sin(az*2.3+t*.048+b*1.8),detail=sin(az*6.5-t*.021+b)*.038;
      float ridge=-.045+b*.09+wave*.13+detail,d=el-ridge;
      float edge=exp(-abs(d)*29.)*.75,veil=exp(-pow(abs(d-.075)/.22,2.))*.48;
      float drift=az+sin(el*3.+az*2.+t*.035)*.065;
      float folds=.57+.24*sin(drift*78.+sin(az*9.-t*.075+b)*4.+b*2.)+.14*sin(drift*153.+t*.07+b);
      float sweep=.63+.37*sin(az*1.7+t*.035+b);
      vec3 tint=mix(vec3(.79,.19,.42),vec3(.50,.22,.68),.17+.40*smoothstep(.015,.30,d)+.13*sin(az*1.8+b*1.5+t*.025));
      tint=mix(tint,vec3(.91,.40,.61),.18+.12*sin(az*3.+b));curtains+=tint*(edge+veil)*folds*sweep*.37;
    }
    col=mix(col,winterNight+curtains,night);
    vec3 rel=uEye+ray*dot(-uEye,ray);
    float veil=smoothstep(8.4,12.25,uIntro)*(1.-smoothstep(0.,.55,uWishMorph));
    float dx=length(rel.xz);
    float haloR=.75+3.2*clamp((4.6-rel.y)*.127,0.,1.);
    float aura=exp(-pow(abs(dx/(haloR+1.05)),2.))*exp(-pow(abs((rel.y-.55)/4.45),4.));
    col+=vec3(.26,.092,.147)*aura*veil*(.60+.64*neb);
    vec3 toStar=vec3(0.,4.7,0.)-uEye;
    vec3 backlight=toStar-ray*dot(toStar,ray);
    col+=vec3(1.,.57,.28)*(.18*exp(-dot(backlight,backlight)*.87)+.19*exp(-dot(backlight,backlight)*4.))*veil;
    if(ray.y<-.001){float plane=(-3.76-uEye.y)/ray.y;if(plane>0.){vec3 hit=uEye+ray*plane;float r=length(hit.xz);float ground=(exp(-r*r/.22)*.62+exp(-r*r/2.3)*.13+exp(-r*r/10.)*.035+exp(-pow(abs(r-3.7)/.5,2.))*.041)*smoothstep(4.9,6.4,uIntro);col+=vec3(1.,.42,.66)*ground;float floorGlow=smoothstep(8.45,11.5,uIntro)*(1.-smoothstep(.0,.43,uWishMorph));float edge=exp(-pow(abs(r-3.19)*1.06,2.));col+=(vec3(.28,.12,.20)*edge+vec3(.06,.06,.14)*exp(-.045*r*r))*(.66+.45*noise(hit*2.5))*floorGlow;}}
    vec3 cosmos=vec3(0.);if(uSky>.00001){float milky=exp(-pow(abs(el-sin(az*1.4)*.23)/.18,2.));
    cosmos=vec3(.025,.035,.082)+mix(vec3(.045,.08,.19),vec3(.17,.065,.21),neb)*milky*neb*1.7;
    vec3 aurora=vec3(0.);
    for(int j=0;j<4;j++){float b=float(j);float ridge=.30+b*.12+sin(az*2.6+t*.035+b*1.9)*.10+sin(az*7.7-t*.021+b)*.035;
      float d=el-ridge;float beam=exp(-abs(d)*27.)*.70+exp(-pow(abs(d-.09)/.24,2.))*.32;
      float drift=az+sin(el*3.7+az*2.4+t*.03)*.035;
      float folds=.73+.14*sin(drift*64.+sin(az*11.+t*.055)*4.+b)+.05*sin(drift*129.-t*.04);
      vec3 tint=mix(vec3(.90,.25,.47),vec3(.54,.20,.66),smoothstep(.04,.32,d)*.60);
      tint=mix(tint,vec3(.94,.46,.64),.12+.1*sin(az*3.+b));aurora+=tint*beam*folds*.24;
    }
    vec3 photo=texture2D(uPanorama,panoramaUV(ray)).rgb;float skyMask=panoramaMask(ray);
    vec3 moonlit=pow(photo,vec3(1.18))*vec3(.38,.42,.50)+photo*vec3(.014,.012,.019);
    moonlit*=.91+.14*max(cos(az+.186),0.);
    vec2 starUV=panoramaUV(ray);starUV=vec2(fract(starUV.x+.10),min(.36,starUV.y*.72));vec3 measuredSky=texture2D(uSkyPhoto,starUV).rgb;
    vec3 nightSky=vec3(.003,.007,.016)+aurora*.75+pow(measuredSky,vec3(2.5))*vec3(.12,.145,.19)*uStarPhoto+mix(vec3(.008,.012,.025),vec3(.019,.008,.025),neb)*milky*neb;
    vec3 moonDirection=normalize(vec3(-.036,.50,-.86));float separation=acos(clamp(dot(ray,moonDirection),-1.,1.));
    vec3 moonRight=normalize(cross(moonDirection,vec3(0.,1.,0.))),moonUp=cross(moonRight,moonDirection);float front=max(.001,dot(ray,moonDirection));
    vec2 diskUV=vec2(dot(ray,moonRight),dot(ray,moonUp))/(front*tan(.023));float diskRadius=dot(diskUV,diskUV);
    float disk=1.-smoothstep(.0222,.0238,separation);float halo=exp(-pow(separation/.052,2.))*.075+exp(-pow(separation/.13,2.))*.009;
    nightSky+=vec3(.75,.79,.92)*halo;
    if(diskRadius<1.08){vec3 normal=vec3(diskUV,sqrt(max(0.,1.-diskRadius)));vec2 lunarUV=vec2(.5+atan(normal.x,normal.z)/6.2831853,.5-asin(clamp(normal.y,-1.,1.))/3.14159265);
     vec3 albedo=texture2D(uMoon,lunarUV).rgb;float light=.12+.88*max(dot(normalize(normal),normalize(vec3(-.32,.22,1.))),0.);vec3 lunar=pow(albedo,vec3(.82))*vec3(1.,.965,.91)*light*1.50;nightSky=mix(nightSky,lunar,disk);}
    cosmos=mix(moonlit,nightSky,skyMask);}
    col*=1.-uWishMorph*(1.-uSky)*.65;float heartGlow=exp(-dot(vUv*vec2(uAspect,1.),vUv*vec2(uAspect,1.))*3.5);col+=vec3(.045,.004,.019)*heartGlow*uHeartPulse*uWishMorph*(1.-uSky);
    float bloom=exp(-pow(abs(uWishAge-10.93)/.23,2.))*uWishMorph*(1.-uSky);col+=vec3(.15,.065,.105)*exp(-dot(vUv,vUv)*2.5)*bloom;
    float vignette=1.-.17*dot(vUv,vUv);col=mix(col,cosmos,uSky)*vignette;
    gl_FragColor=vec4(col*uVisible,1.);
   }`);
  const lineProgram=program(`precision highp float;attribute vec3 aPosition,aColor;${projection}varying vec3 vColor;varying highp vec3 vDirection;void main(){gl_Position=project(aPosition);vColor=aColor;vDirection=normalize(aPosition);}`,`precision mediump float;varying vec3 vColor;varying highp vec3 vDirection;uniform float uBlend;${panoramaGLSL}void main(){gl_FragColor=vec4(vColor,mix(1.,panoramaMask(vDirection),uBlend));}`);
  const snowProgram=program(`precision highp float;attribute vec4 aSnow;${projection}uniform float uTime,uAlpha;varying float vAlpha;void main(){float wind=sin(uTime*.16+aSnow.z*.21)*.85+sin(uTime*.44+aSnow.w*56.)*.24;vec3 p=vec3(aSnow.x+uEye.x+wind,mod(aSnow.y-uTime*(.38+aSnow.w*.68)+17.,34.)-17.,aSnow.z+uEye.z);gl_Position=project(p);gl_PointSize=clamp((1.25+aSnow.w*3.35)*uDpr*25./max(gl_Position.w,1.),1.5,7.4*uDpr);vAlpha=uAlpha*(.48+aSnow.w*.52)*smoothstep(-3.8,-3.1,p.y)*smoothstep(.5,1.5,gl_Position.w);if(gl_Position.w<.3){vAlpha=0.;gl_Position=vec4(2.,2.,2.,1.);}}`,`precision mediump float;varying float vAlpha;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float flake=exp(-d*d*7.)*.76+exp(-d*d*2.5)*.25;gl_FragColor=vec4(.82,.89,1.,flake*vAlpha);}`);
  const entranceLineProgram=program(`precision highp float;attribute vec3 aPosition,aColor;${projection}varying vec3 vColor;void main(){gl_Position=project(aPosition);vColor=aColor;}`,`precision mediump float;varying vec3 vColor;uniform float uAlpha;void main(){gl_FragColor=vec4(vColor,uAlpha);}`);
  const entrancePointProgram=program(`precision highp float;attribute vec3 aPosition,aColor;attribute float aSize;${projection}varying vec3 vColor;varying float vAlpha;uniform float uAlpha;void main(){gl_Position=project(aPosition);gl_PointSize=clamp(aSize*46.*uDpr/max(gl_Position.w,.5),1.,26.*uDpr);vColor=aColor;vAlpha=uAlpha*smoothstep(.15,.8,gl_Position.w);}`,`precision mediump float;varying vec3 vColor;varying float vAlpha;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float glow=exp(-r*r*7.)*.4+exp(-r*r*70.);gl_FragColor=vec4(vColor*glow,vAlpha);}`);
  const entranceBuffer=gl.createBuffer();
  const mainBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,mainBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(particleData),gl.STATIC_DRAW);
  const screenBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const snowData=[];for(let i=0;i<(innerWidth<700?2600:3800);i++){const depth=random(),span=depth<.15?13:depth<.45?27:46;snowData.push((random()-.5)*span,(random()-.5)*34,(random()-.5)*span,random());}
  const snowBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,snowBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(snowData),gl.STATIC_DRAW);
  const lineBuffer=gl.createBuffer();
  const panoramaTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,panoramaTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([7,13,29,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  let alpineReady=false,panoramaRequested=false;const panoramaImage=new Image();panoramaImage.decoding='async';panoramaImage.fetchPriority='low';panoramaImage.onload=()=>{const width=panoramaImage.naturalWidth||panoramaImage.width,cap=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),Math.min(w,h)<700?4096:8192);let source=panoramaImage,textureCanvas;if(width>cap){textureCanvas=document.createElement('canvas');textureCanvas.width=cap;textureCanvas.height=Math.round((panoramaImage.naturalHeight||panoramaImage.height)*cap/width);textureCanvas.getContext('2d').drawImage(panoramaImage,0,0,textureCanvas.width,textureCanvas.height);source=textureCanvas;}gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,panoramaTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);canvas.dataset.environment='photographic-snow-park';panoramaImage.onload=null;panoramaImage.onerror=null;panoramaImage.src='';if(textureCanvas){textureCanvas.width=1;textureCanvas.height=1;}};panoramaImage.onerror=()=>{panoramaRequested=false;options.onError?.('冬夜全景还在加载，稍后会为你展开。');};function loadPanorama(){if(!panoramaRequested){panoramaRequested=true;root.WinterEnvironment.load(gl,canvas,panoramaTexture).then(()=>{alpineReady=true;}).catch(()=>{panoramaImage.src='snowy-park-original.jpg';});}}
  const moonTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,moonTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([155,155,155,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.useProgram(screenProgram);gl.uniform1i(gl.getUniformLocation(screenProgram,'uMoon'),1);gl.activeTexture(gl.TEXTURE0);
  let moonRequested=false;function loadMoon(){if(moonRequested)return;moonRequested=true;const image=new Image();image.decoding='async';image.onload=()=>{gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,moonTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.activeTexture(gl.TEXTURE0);canvas.dataset.moon='lro-textured';image.onload=null;image.src='';};image.onerror=()=>{moonRequested=false;};image.src='moon-lro-original.jpg';}
  const skyTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,skyTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.useProgram(screenProgram);gl.uniform1i(gl.getUniformLocation(screenProgram,'uSkyPhoto'),2);gl.activeTexture(gl.TEXTURE0);
  let starsRequested=false,starsReady=false;function loadStars(){if(starsRequested)return;starsRequested=true;root.WinterEnvironment.loadStars(gl,canvas,skyTexture).then(()=>{starsReady=true;}).catch(()=>{starsRequested=false;});}
  const locations=new Map();function loc(p,k){let map=locations.get(p);if(!map){map={};locations.set(p,map);}return map[k]??(map[k]=gl.getUniformLocation(p,k));}
  const f=(p,k,v)=>gl.uniform1f(loc(p,k),v),v3=(p,k,v)=>gl.uniform3fv(loc(p,k),v);
  function attribute(p,name,size,stride,off){const l=gl.getAttribLocation(p,name);if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,gl.FLOAT,false,stride*4,off*4);}
  function resetAttributes(){for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);}
  function common(p){resetAttributes();gl.useProgram(p);f(p,'uAlpine',alpineReady?1:0);v3(p,'uEye',eye);v3(p,'uRight',basis.right);v3(p,'uUp',basis.up);v3(p,'uForward',basis.forward);gl.uniform2f(loc(p,'uResolution'),w,h);f(p,'uOffset',offset);f(p,'uDpr',dpr);f(p,'uLens',lens);}
  let drawFir;
  try { drawFir=root.WinterFir.create({gl,canvas,program,projection,attribute,common,f}); }
  catch(error) { console.warn('Falling back to stardust',error); canvas.dataset.fir='fallback';gl.activeTexture(gl.TEXTURE0); }
  function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,w<700?1.65:1.7);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);starCanvas.width=canvas.width;starCanvas.height=canvas.height;overlay.setTransform(dpr,0,0,dpr,0,0);gl.viewport(0,0,canvas.width,canvas.height);}
  function rayAt(x,y){const sx=(x/w*2-1-offset)*(w/h)/lens,sy=(1-y/h*2)/lens;return M.normalize(basis.forward.map((v,i)=>v+basis.right[i]*sx+basis.up[i]*sy));}
  function meteor(x,y,manual=false){
   const ray=rayAt(x,y),anchor=eye.map((v,i)=>v+ray[i]*38);const right=basis.right,up=basis.up;
   for(let j=0;j<(manual?3:1);j++){
    const spread=j*.45,vector=up.map(v=>v*(-27-j*2));
    const start=anchor.map((v,i)=>v-vector[i]*.3+right[i]*spread+up[i]*spread);
    meteors.push({start,vector,born:elapsed+j*.11,duration:1.6+random()*.6,color:palettes[(manual?2+j:Math.floor(random()*6))%palettes.length]});meteorCount++;
   }
   if(meteors.length>40)meteors.splice(0,meteors.length-40);
   canvas.dataset.meteors=String(meteorCount);if(manual){clickCount++;canvas.dataset.meteorClicks=String(clickCount);}
  }
  function drawMeteors(){const data=[];meteors=meteors.filter(m=>elapsed-m.born<m.duration);for(const m of meteors){const age=(elapsed-m.born)/m.duration;if(age<0)continue;for(let i=0;i<24;i++){const a=age-i*.015,b=a-.015;if(b<0)continue;const bright=Math.sin(age*Math.PI)*Math.pow(1-i/25,2)*skyBlend;for(const k of [a,b]){data.push(...m.start.map((v,j)=>v+m.vector[j]*k),...m.color.map(v=>v*bright*1.6));}}}
   if(!data.length)return;common(lineProgram);f(lineProgram,'uBlend',skyBlend);gl.bindBuffer(gl.ARRAY_BUFFER,lineBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);attribute(lineProgram,'aPosition',3,6,0);attribute(lineProgram,'aColor',3,6,3);gl.drawArrays(gl.LINES,0,data.length/6);
  }
  function drawEntrance(intro,visible){if(skyBlend>.999)return;const effects=root.WinterEntrance.effects(intro,elapsed,treeYaw,treePitch,reduced),alpha=visible*(1-skyBlend);
   if(effects.lines.length){common(entranceLineProgram);f(entranceLineProgram,'uAlpha',alpha);gl.bindBuffer(gl.ARRAY_BUFFER,entranceBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(effects.lines),gl.DYNAMIC_DRAW);attribute(entranceLineProgram,'aPosition',3,6,0);attribute(entranceLineProgram,'aColor',3,6,3);gl.drawArrays(gl.LINES,0,effects.lines.length/6);}
   if(effects.points.length){common(entrancePointProgram);f(entrancePointProgram,'uAlpha',alpha);gl.bindBuffer(gl.ARRAY_BUFFER,entranceBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(effects.points),gl.DYNAMIC_DRAW);attribute(entrancePointProgram,'aPosition',3,7,0);attribute(entrancePointProgram,'aColor',3,7,3);attribute(entrancePointProgram,'aSize',1,7,6);gl.drawArrays(gl.POINTS,0,effects.points.length/7);}
  }
  function drawGuide(star,alpha,intro){overlay.clearRect(0,0,w,h);if(alpha<=0)return;const q=M.project(star,eye,target,w,h,offset,lens);if(q.z<.1)return;const flare=reduced?0:Math.exp(-Math.pow((intro-12.2)/.20,2.)),size=Math.max(9,Math.min(22,155/q.z))*(1+flare*.55);
   overlay.save();overlay.globalAlpha=alpha;overlay.translate(q.x,q.y);const g=overlay.createRadialGradient(0,0,0,0,0,size*5);g.addColorStop(0,'#fff4fbd0');g.addColorStop(.2,'#ff9cc940');g.addColorStop(1,'#ffa1cd00');overlay.fillStyle=g;overlay.fillRect(-size*5,-size*5,size*10,size*10);
   overlay.rotate(reduced?0:elapsed*.045);if(drawFir&&intro>11.5){
     const twinkle=reduced?1:.8+.2*Math.sin(elapsed*1.6),power=M.ease((intro-11.5)/.7)*(twinkle+flare);
     overlay.save();overlay.globalCompositeOperation='lighter';overlay.rotate(reduced?0:-elapsed*.045);
     const glow=overlay.createRadialGradient(0,0,0,0,0,size*6.3);
     glow.addColorStop(0,'#fff3c5');glow.addColorStop(.21,'#ffd39c80');glow.addColorStop(.6,'#ffc57a1c');glow.addColorStop(1,'#ff977000');
     overlay.globalAlpha=Math.min(1,alpha*power*1.35);overlay.fillStyle=glow;
     for(let j=0;j<8;j++){overlay.rotate(Math.PI/4);
      const length=size*(j%2?5.9:3.75),r=size*(j%2?.10:.063);
      overlay.beginPath();overlay.moveTo(0,-r);overlay.quadraticCurveTo(length*.20,-.4,length,0);overlay.quadraticCurveTo(length*.20,.4,0,r);overlay.closePath();overlay.fill();
     }
     overlay.restore();
    }if(drawFir&&intro>11.5)overlay.globalAlpha*=1-.8*M.ease((intro-11.5)/.7);overlay.shadowColor='#ffe4a1';overlay.shadowBlur=17;overlay.fillStyle='#fff2cb';overlay.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?size*.42:size;overlay.lineTo(Math.cos(a)*r,Math.sin(a)*r);}overlay.closePath();overlay.fill();overlay.shadowBlur=0;overlay.globalAlpha=alpha;overlay.strokeStyle='#ffe9ba70';overlay.lineWidth=.65;overlay.beginPath();overlay.moveTo(-size*3,0);overlay.lineTo(size*3,0);overlay.moveTo(0,-size*3);overlay.lineTo(0,size*3);overlay.stroke();overlay.restore();
  }
  function updateSky(dt){
   if(!sky)return;const age=wish&&!sky.returning?(options.getWishTime?.()??(elapsed-wish.start))-root.WinterWish.skyStart:elapsed-sky.start;
   const wanted=sky.returning?0:M.ease(age/(reduced?1.5:5.4));
   skyBlend=sky.returning?sky.returnFrom*(1-M.ease((elapsed-sky.returnStart)/3.4)):wanted;
   if(wish&&!sky.returning&&elapsed-wish.start<16.65){yawTarget=0;pitchTarget=M.mix(-.32,.10,M.ease((elapsed-wish.start-12.5)/4.15));}yaw+=(yawTarget-yaw)*(1-Math.exp(-dt*5));pitch+=(pitchTarget-pitch)*(1-Math.exp(-dt*5));
   if(!drag&&!reduced&&age>0&&(!wish||elapsed-wish.start>19)&&elapsed-lastTouch>4)yawTarget+=dt*.018;
   canvas.dataset.yaw=yaw.toFixed(3);canvas.dataset.pitch=pitch.toFixed(3);
   options.onSkyFrame?.({blend:skyBlend,message:M.ease((age-3.6)/2.6)*(sky.returning?skyBlend:1),ready:age>6.2,returning:sky.returning});
   if(!reduced&&age>.6&&elapsed-lastMeteor>(wish&&elapsed-wish.start<17?.10:.65+Math.sin(elapsed*.7)*.20)){meteor(w*(.15+random()*.85),h*(.05+random()*.65));lastMeteor=elapsed;}
   if(sky.returning&&skyBlend<.0001&&(!wish||elapsed-wish.cancelAt>1.2)){sky=null;wish=null;wishFrame=null;skyBlend=0;meteors=[];canvas.dataset.scene='tree';options.onReturn?.();}
  }
  function render(now){requestAnimationFrame(render);const seconds=Math.max(0,(now-(last||now))/1000),dt=Math.min(seconds,.08);last=now;if(document.hidden)return;if(!running){gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);overlay.clearRect(0,0,w,h);return;}elapsed+=seconds;const intro=options.getIntroTime?options.getIntroTime():elapsed-introStart,shot=M.shot(intro,(w<=700&&h>=w)||(h>w&&w/h<.96),reduced,h<730);updateSky(dt);
   if(wish){const age=wish.cancelAt!==undefined?wish.frozenAge:(options.getWishTime?.()??(elapsed-wish.start));wishFrame=root.WinterWish.state(age,reduced);if(wish.cancelAt!==undefined)wishFrame.morph*=1-M.ease((elapsed-wish.cancelAt)/1.2);canvas.dataset.scene=wishFrame.phase;canvas.dataset.wishAge=age.toFixed(3);options.onWishFrame?.({...wishFrame,returning:!!sky?.returning});if(!wish.musicStarted&&!sky?.returning&&age>=root.WinterWish.musicAt){wish.musicStarted=true;options.onSkyMusic?.();}}
   treeYaw+=(treeYawTarget-treeYaw)*(1-Math.exp(-dt*5));treePitch+=(treePitchTarget-treePitch)*(1-Math.exp(-dt*4));if(!drag&&!reduced&&intro>14)treeYawTarget+=dt*.065;
   const idle=reduced?0:Math.max(0,intro-14);const treeEye=[shot.eye[0]+Math.sin(idle*.11)*.55,shot.eye[1]+Math.sin(idle*.09)*.22,shot.eye[2]+Math.sin(idle*.08)*.55];
   if(h>w)treeEye[2]+=.62*M.ease((intro-6)/5);if(h>w&&w/h<.43)treeEye[2]+=M.ease((intro-5)/4)*Math.max(0.,7.36*h/w-treeEye[2]);
   let wishMix=wishFrame?.morph||0;const wishAge=wishFrame?.age??-1;
   if(wishMix){const distance=Math.max(11,6.6/(w/h)),drop=reduced?0:M.ease((wishAge-10.90)/2.5)*10;const heartEye=[0,.65-drop,distance-(reduced?0:Math.min(wishAge,10)*.045)];for(let i=0;i<3;i++)treeEye[i]=M.mix(treeEye[i],heartEye[i],wishMix);shot.target=M.vector(shot.target,[0,.45-drop*1.4,0],wishMix);}
   const skyEye=[0,0,0],skyDirection=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
   eye=M.vector(treeEye,skyEye,skyBlend);const treeDir=M.normalize(shot.target.map((v,i)=>v-treeEye[i]));const dir=M.normalize(M.vector(treeDir,skyDirection,skyBlend));target=eye.map((v,i)=>v+dir[i]);basis=M.basis(eye,target);offset=shot.offset*(1-skyBlend)*(1-wishMix);lens=M.mix(1.732,1.15,skyBlend);
   const visible=shot.visible;if(!ready&&shot.ui>.99){ready=true;canvas.dataset.entrance='complete';options.onReady?.();}options.onIntroFrame?.(shot.ui);
   gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);resetAttributes();gl.useProgram(screenProgram);gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);attribute(screenProgram,'aPosition',2,2,0);f(screenProgram,'uStarPhoto',starsReady?1:0);f(screenProgram,'uAlpine',alpineReady?1:0);f(screenProgram,'uTime',reduced?0:elapsed);f(screenProgram,'uSky',skyBlend);f(screenProgram,'uIntro',reduced?16:intro);f(screenProgram,'uVisible',visible);f(screenProgram,'uAspect',w/h);f(screenProgram,'uOffset',offset);f(screenProgram,'uLens',lens);v3(screenProgram,'uEye',eye);v3(screenProgram,'uRight',basis.right);v3(screenProgram,'uUp',basis.up);v3(screenProgram,'uForward',basis.forward);f(screenProgram,'uWishAge',wishAge);f(screenProgram,'uWishMorph',wishMix);f(screenProgram,'uHeartPulse',wishFrame?.pulse||0);gl.drawArrays(gl.TRIANGLES,0,3);
   const fill=drawFir?(reduced?1.05:1.05*M.clamp((intro-8.65)/3.55))*(1-M.ease(wishMix*1.8))*(1-skyBlend):0;
   const accent=reduced?0:Math.exp(-Math.pow((intro-12.2)/.22,2))+(options.getPulse?.()||0)*.45;
   if(fill>0)drawFir(fill,treeYaw,treePitch,reduced?0:elapsed,accent);
   gl.enable(gl.BLEND);
   gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);common(particleProgram);gl.bindBuffer(gl.ARRAY_BUFFER,mainBuffer);attribute(particleProgram,'aTarget',3,14,0);attribute(particleProgram,'aSeed',4,14,3);attribute(particleProgram,'aSky',3,14,7);attribute(particleProgram,'aColor',3,14,10);attribute(particleProgram,'aSize',1,14,13);
   f(particleProgram,'uFill',fill);f(particleProgram,'uTime',reduced?0:elapsed);f(particleProgram,'uIntro',intro);f(particleProgram,'uSky',skyBlend);f(particleProgram,'uModel',treeYaw);f(particleProgram,'uPitch',treePitch);f(particleProgram,'uReduced',reduced?1:0);f(particleProgram,'uPulse',reduced?0:(options.getPulse?.()||0));v3(particleProgram,'uStar',shot.star);f(particleProgram,'uWishAge',wishAge);f(particleProgram,'uWishMorph',wishMix);f(particleProgram,'uHeartScale',wishFrame?.scale||1);f(particleProgram,'uHeartPulse',wishFrame?.pulse||0);f(particleProgram,'uWaveAge',wishFrame?.waveAge??-1);gl.drawArrays(gl.POINTS,0,total);
   drawEntrance(intro,visible*(1-wishMix));if(wish){const lines=root.WinterWish.effects(wishAge,reduced);if(lines.length){common(entranceLineProgram);f(entranceLineProgram,'uAlpha',wishMix*(1-skyBlend));gl.bindBuffer(gl.ARRAY_BUFFER,entranceBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(lines),gl.DYNAMIC_DRAW);attribute(entranceLineProgram,'aPosition',3,6,0);attribute(entranceLineProgram,'aColor',3,6,3);gl.drawArrays(gl.LINES,0,lines.length/6);}}if((snowOn||sky)&&(intro>8.8||reduced)){common(snowProgram);gl.bindBuffer(gl.ARRAY_BUFFER,snowBuffer);attribute(snowProgram,'aSnow',4,4,0);f(snowProgram,'uTime',reduced?0:elapsed);f(snowProgram,'uAlpha',visible*(1-wishMix*(1-skyBlend)*.85)*(reduced?1:M.ease((intro-8.8)/3.3)));gl.drawArrays(gl.POINTS,0,snowData.length/4);}
   if(meteors.length)drawMeteors();const guide=[shot.star[0],shot.star[1]*Math.cos(treePitch),shot.star[2]+shot.star[1]*Math.sin(treePitch)];gl.disable(gl.DEPTH_TEST);
   drawGuide(guide,visible*(1-skyBlend)*(1-wishMix)*(drawFir?(1-.48*M.ease((fill-.84)/.205))*(1-M.ease(wishMix*6)):1),intro);
   if(meteors.length)for(const m of meteors){const age=(elapsed-m.born)/m.duration;if(age<0||age>1)continue;const pos=m.start.map((v,i)=>v+m.vector[i]*age),q=M.project(pos,eye,target,w,h,offset);if(q.z<.5||q.x<0||q.x>w||q.y<0||q.y>h)continue;overlay.save();overlay.globalCompositeOperation='lighter';overlay.globalAlpha=Math.sin(age*Math.PI)*(sky?skyBlend:1);const g=overlay.createRadialGradient(q.x,q.y,0,q.x,q.y,12);g.addColorStop(0,'#ffffff');g.addColorStop(.12,'#cceaffd0');g.addColorStop(.4,'#8cbdff45');g.addColorStop(1,'#8cbdff00');overlay.fillStyle=g;overlay.fillRect(q.x-12,q.y-12,24,24);overlay.restore();}
   frame++;
  }
  canvas.addEventListener('pointerdown',e=>{if((wish&&!sky?.returning&&elapsed-wish.start<16.65)||(!ready&&!sky))return;drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};lastTouch=elapsed;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(sky){yawTarget-=dx*.004;pitchTarget=M.clamp((pitchTarget+dy*.003+1.12)/2.5)*2.5-1.12;}else{treeYawTarget+=dx*.007;treePitchTarget=Math.max(-.20,Math.min(.20,treePitchTarget+dy*.002));}drag.x=e.clientX;drag.y=e.clientY;lastTouch=elapsed;});
  canvas.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<9){meteor(e.clientX,e.clientY,true);if(!sky)options.onTreeClick?.(e.clientX,e.clientY);}drag=null;lastTouch=elapsed;});
  canvas.addEventListener('pointercancel',()=>{drag=null;});
  addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{last=0;});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();options.onError?.('画面暂时中断，请刷新页面重新点亮星空。');});
  resize();canvas.dataset.particles=String(total);canvas.dataset.snowflakes=String(snowData.length/4);canvas.dataset.atmosphere='aurora-starlight';canvas.dataset.scene='tree';canvas.dataset.entrance='flying';requestAnimationFrame(render);
  return{start(){running=true;last=0;setTimeout(()=>{loadPanorama();loadMoon();loadStars();},8000);},startSky(){if(sky)return;meteors=[];loadPanorama();loadMoon();loadStars();wish={start:elapsed,musicStarted:false};wishFrame=null;sky={start:elapsed+root.WinterWish.skyStart,returning:false};yaw=yawTarget=0;pitch=pitchTarget=-.32;lastTouch=elapsed;lastMeteor=elapsed;canvas.dataset.scene='gathering';},returnTree(){if(!sky||sky.returning)return;sky.returning=true;if(wish){wish.frozenAge=wishFrame?.age??(elapsed-wish.start);wish.cancelAt=elapsed;}sky.returnStart=elapsed;sky.returnFrom=skyBlend;},replay(){meteors=[];introStart=elapsed;ready=false;treeYaw=treeYawTarget=0;treePitch=treePitchTarget=0;canvas.dataset.entrance='flying';options.onIntroFrame?.(0);},setSnow(v){snowOn=v;},isSky(){return!!sky;}};
 }
 root.WinterEngine={create};
})(window);
