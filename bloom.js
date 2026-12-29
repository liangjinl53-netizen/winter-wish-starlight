// Each row describes one spiral of overlapping petals from guard petals to the heart.
window.makeRose=function(T,world,rand){
 const V=T.Vector3, PI=Math.PI, TAU=PI*2, sin=Math.sin, cos=Math.cos,pow=Math.pow,
 clamp=x=>Math.max(0,Math.min(1,x)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
 const rose=new T.Group(),flower=new T.Group();
 world.add(rose);rose.add(flower);
 const rings=[
 // petals, rim radius, bowl radius, lip elevation, width in radians, fold
 [6,1.57,0.97,.53,.85,.25],[6,1.33,.96,.81,.84,.22],
 [5,1.045,.80,.99,.98,.16],[5,.794,.68,1.105,1.02,.114],
 [5,.586,.532,1.21,1.01,.078],[4,.391,.415,1.263,1.12,.035],
 [3,.235,.28,1.285,1.36,.022],[3,.135,.143,1.314,1.52,.009],
 [2,.062,.075,1.306,1.9,.005]];
 // Share one continuous spiral between the depth shells and the stardust.
 const pts=[],buds=[],gen=[],fol=[],fv=[],cloud=[],tiny=[],gale=[],gas=[],embers=[],flow=[],tri=[];
 rings.forEach(([count,rad,belly,rim,width,curl],layer)=>{
   let offset=layer*2.82-.49;
   for(let n=0;n<count;n++){
    let theta=offset+TAU*n/count+(rand()-.5)*.14,seed=rand()*6.28,amp=1+rand()*.075,
    kink=rand()*.5-.25, asym=rand()*.13-.05,rel=rad/1.57;
    function shape(u,v,open){
     const tip=sm(.78,1,Math.abs(u))*sm(.75,1,v);
     u*=1-.043*tip;v*=1-.042*tip;
     const U=Math.abs(u),h=v*(1-U*U*U*U*.098),
     wave=sin(4.7*u+seed)*.025+sin(10*u+2*seed)*.013+sin(22*u+seed)*.004,
     spread=pow(h,.56)*(1.42-.42*h),roll=sm(.65,1,v),
     a=theta+u*width*spread+.17*(1-h)+.16*u*u+(.33+layer*.082)*v+.17*sin(v*2.6+seed)*rel,
     edge=pow(U,2.8),fold=pow(v,6)*curl,
     loc=(.2*u+.23*sin(3*u+seed)+.55*edge)*rel,
     R=amp*(2*h*(1-h)*belly*1.54+h*h*(rad-curl)+fold*(1.02+.7*sin(4*u+seed))+(wave*.45+asym*.3)*v*rel
          +(.138*u-.18*edge+.03*sin(7*u+seed))*h*rad + .07*rel*(1-h)),
     H=.013+rim*(1-Math.pow(1-h,1.55))+.14*rel*sin(PI*v)
        +roll*rel*(wave*2.3-.105*edge+.072*cos(u*3.15+seed)+.12*kink-.13*u-.026*Math.exp(-pow((u-kink)*10,2)))-.55*fold+loc*.06*v,
     br= (.06+.53*sin(PI*h*.982)+.065*h)*(.29+.71*pow(rel,.5))*(1-.085*edge+.105*u),
     bh=1.36*h+.065*v*rel-.13*edge*v, cr=br+(R-br)*open;
     return [sin(a)*cr,bh+(H-bh)*open,cos(a)*cr];
    }
    // Nested luminous streamers diffuse light inside the point cloud.
    let index=gas.length/3;
    for(let b=0;b<=12;b++)for(let a=0;a<=21;a++){
      const u=a/10.5-1,v=b/12,k=index+b*22+a;
      gas.push(...shape(u,v,1));embers.push(...shape(u,v,0));flow.push(u,v,layer,seed);
      if(b<12&&a<21)tri.push(k,k+1,k+22,k+1,k+23,k+22)
    }
    const amount=Math.floor(9420*pow(rel,.76)+233);
    for(let i=0;i<amount;i++){
      let mode=rand(),u=rand()*2-1,v=1-.92*pow(rand(),1.18),beam=0;
      if(mode<.075){v=1-.043*pow(rand(),1.65);beam=.8}
      else if(mode<.134){v=.66+Math.floor(rand()*5)*.062+.035*sin(3*u+seed)+.005*rand();beam=.18}
      else if(mode<.156){u=(u>0?1:-1)*(.986+.014*rand());beam=.48}
      else if(mode<.247){u=Math.floor(rand()*13)/6-1+.064*sin(4*v+seed)+.012*rand();beam=.21}
      let A=shape(u,v,1),B=shape(u,v,0),f=rand(),m=rand(),s=rand();
      let scatter=(.003+pow(s,3)*.071+.033*(mode>.9))*(1.-.93*beam)*(.32+.68*rel);
      for(let d=0;d<3;d++){let off=(rand()+rand()+rand()-1.5)*scatter;pts.push(A[d]+off);buds.push(B[d]+off*.65)}
      gen.push(layer+seed*.104,v,beam,f,s,m);
      if((i%3===0&&mode>.2)||i%9===0){
       cloud.push(...A);tiny.push(...B);gale.push(layer+seed*.104,v,beam,f,s,m)
      }
    }
    }
 });
 // A curl field transports loose grains off each petal. The darker gaps between
 // petal layers are left open; the same points travel from bud to full bloom.
 const uni={variant:{value:0},diamScale:{value:.82},mist:{value:world.userData.noise},bloom:{value:1},time:{value:0},fly:{value:0},pulse:{value:0},pixel:{value:1},budSize:{value:1}};
 const petalField=new T.TextureLoader().load((window.ROSE_TEXTURES||{}).luna||'luna.webp',()=>{uni.sampleReady.value=1});
 uni.paletteMap={value:petalField};uni.sampleReady={value:0};
 const bend=`
 vec3 openPetal(vec3 folded, vec3 full,float layer,float seed,float v,float a){
   vec3 q=mix(folded,full,a);
   float breath=sin(time*1.07+seed);
   q.xz*=1.+.024*breath*a+.061*pulse+.128*sin(a*3.14159)*v*v;
   q.y+=.11*v*v*sin(a*3.14159)*cos(seed+v*2.16);
   q.y+=.024*a*sin(q.x*3.+time*1.26+seed)*v*v;
   return q;
 }
 `;
 function makeDust(P,B,G,stem,fog=false){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('bud',new T.Float32BufferAttribute(B,3));
  const buf=new T.InterleavedBuffer(new Float32Array(G),6);
  geo.setAttribute('detail',new T.InterleavedBufferAttribute(buf,3,0));geo.setAttribute('grain',new T.InterleavedBufferAttribute(buf,3,3));
  const mat=new T.ShaderMaterial({uniforms:uni,defines:{GREEN:stem?1:0,FOG:fog?1:0},transparent:true,depthWrite:false,blending:fog?T.NormalBlending:T.AdditiveBlending,
  vertexShader:`
  attribute vec3 bud,detail,grain;
  varying vec3 hue;varying vec2 flux;
  uniform float bloom,time,fly,pulse,pixel,budSize,sampleReady,variant,diamScale;
  uniform sampler2D paletteMap;
  `+bend+`
  void main(){
   float layer=floor(detail.x), id=fract(detail.x)*9.61, v=detail.y,beam=detail.z;
   float f=grain.x,g=grain.y,r=grain.z;
   float phase=f*6.283+variant*1.77+time*(.83+.44*g);
   float tw=.54+.46*pow(.5+.5*cos(2.17*phase+g*18.),2.);
   float dissolve=smoothstep(.002,.98,fly*1.32-r*.32);
   float flash=step(.99924,r);
   float intensity=1.,radius=1.;
   vec3 q;
   #if GREEN == 0
     float delay=.046*layer+.038*sin(id);
     float a=smoothstep(delay,delay+.56,bloom);
     q=openPetal(bud,position,layer,id,v,a);
     float rim=pow(v,14.);
     float loose=pow(g,4.4);
     float outer=1.-smoothstep(1.,5.,layer);
     float mistScale=(.60+.4*outer)*(.33+.67*v)*(.80+.2*sin(time*.96+id));
     vec3 turbulence=sin(10.4*q.zxy+2.3*sin(5.3*q.xyz+time*.56)-time*.89+id);
     vec3 swirl=vec3(turbulence.y-turbulence.z,turbulence.z-turbulence.x,turbulence.x-turbulence.y);
     vec3 randDir=vec3(cos(phase+g),sin(phase*1.76+r),sin(phase*1.7+f));
     float size=.006+.032*loose;
     float plume=loose*(.072+.082*rim);
     #if FOG == 1
       plume+=.009+.13*g*g; size+=.023*g;
     #endif
     q+=mistScale*(swirl*plume+randDir*size)*(1.-beam*.78);
     q.y+=plume*(.54+.46*sin(phase+q.x*2.))*.92;
     float current=.5+.5*cos(7.*q.y+3.4*q.x+id+time*.64+2.*sin(3.8*q.z-time*.55));
     float ed=pow(v,3.)*.48+.32*rim+.14*beam;
     vec2 refUV=vec2(.467,.613)+.29*vec2(q.x,-q.z);
     vec4 dye=texture2D(paletteMap,clamp(refUV,.015,.985));
     float pink=smoothstep(.82+variant*1.40,4.67+variant*1.32,layer+.35*sin(id+q.z*3.));
     vec3 ice=mix(vec3(.118,.36,.85),vec3(.57,.82,1.),.43*current+.35*ed+.22*f);
     vec3 blush=mix(vec3(1.,.19,.415),vec3(1.,.786,.90),.64*ed+.27*current);
     hue=mix(ice,blush,pink);
     hue=mix(hue,dye.rgb*(.75+.42*v),.35*dye.a*sampleReady);
     hue=mix(hue,vec3(.88,.89,1.),.19*pow(f,3.));
     hue=mix(hue,vec3(1.,.91,.79),flash);
     hue=mix(hue,vec3(.84,.91,1.),.32*smoothstep(.28,1.,variant));
     float depth=smoothstep(.13,.83,v);
     intensity=(.123+.155*current+.20*ed+.085*beam)*(.30+.70*depth);
     intensity*=mix(.30,1.,a)*mix(1.,.40,smoothstep(.5,7.5,layer))*(.58+.42*tw);
     intensity*=smoothstep(.02,.95,budSize)*mix(.53,1.,smoothstep(.04,.47,bloom));
     radius=(2.23+1.62*f+.51*loose);
     #if FOG == 1
       hue=mix(vec3(.074,.154,.36),mix(vec3(.34,.66,.93),vec3(1.,.45,.69),pink),.11+.75*v+.13*current);
       hue*=.58+.27*ed+.19*r;
       intensity=(.16+.21*f)*(.72+.28*current)*smoothstep(.36,.81,budSize)*(.46+.54*a);
       radius=4.1+5.7*r;intensity*=.53;
       flash=0.;
     #endif
     float blastAngle=id+6.*r;
     q+=vec3(sin(blastAngle)*.52,.54+.36*sin(r*6.),cos(blastAngle)*.59)*dissolve*dissolve;
     #if FOG == 0
      intensity*=1.24*(1.+.68*pulse)*(1.+.25*rim)*(.57+.49*loose);
     #endif
   #else
     q=position;
     if(detail.x>.5){
       q.y*=.64+.36*bloom;
       q.y-=.55*(1.-bloom)*sin(phase);
     }
     q.x+=.008*sin(phase)+.018*sin(time+q.y)*q.x;
     q.y+=.021*cos(phase*.67+q.x)*g;
     q+=pow(r,5.)*.069*sin(q.zxy*12.+time*1.2+g);
     hue=mix(vec3(.11,.4,.47),vec3(.58,.86,1.),.43*beam+.56*g);
     hue=mix(hue,vec3(.96,.92,1.),flash);
     intensity=(.48+.55*beam)*(.41+.59*tw);
     radius=2.18+1.89*pow(g,2.);
     if(beam>1.5){
       hue=mix(vec3(1.,.68,.56),vec3(.88,.95,1.),.24+.76*g);
       intensity=(.173+.22*(beam-1.7))*(.45+.55*tw);
       radius=3.58+1.49*g;intensity*=1.24;
     }else{intensity*=beam<0.?1.42:.88;radius*=beam<0.?1.37:1.08;}
     if(detail.x>.5){
       float reveal=smoothstep(.045+r*.21,.52+.47*r,bloom);
       intensity*=reveal;flash*=reveal;
     }
     if(beam>1.5){
       float wave=sin(time*1.38-4.4*q.y+2.9*q.x);
       q.x+=.087*wave*max(0.,1.-q.y);q.z+=.074*sin(time+5.*q.y)*max(0.,1.-q.y);
       hue=mix(vec3(.95,.26,.46),vec3(1.,.79,.49),smoothstep(-1.,1.,wave));
       if(beam>3.)hue=vec3(1.,.83,.56);
       intensity*=beam>3.?1.65:.63;
     }
     if(beam>4.){
       float s=sin(1.22*time+4.*q.x+.68*q.y);
       q.x+=.027*s;q.z+=.019*s;
       hue=mix(vec3(.34,.71,1.),vec3(1.,.67,.28),smoothstep(4.7,6.25,beam));
       intensity=.25+.21*tw;
       radius=1.9;
       if(beam>4.9){intensity=.43+.31*tw;radius=2.7+1.85*f;}
       if(beam>6.1){flash=1.;radius=6.5;intensity=.9;}
     }
     q.y+=dissolve*1.15;
     q.x+=.48*dissolve*sin(6.28*f);
   #endif
   vec4 pv=modelViewMatrix*vec4(q,1.);
   gl_Position=projectionMatrix*pv;
   float factor=clamp(7.18/max(1.3,-pv.z),.54,2.9);
   float diam=(radius+flash*(8.+16.*f))*pixel*factor*diamScale;
   gl_PointSize=clamp(diam,1.,56.);
   intensity=mix(intensity,.94*tw,flash)*min(1.,diam*diam);
   flux=vec2(intensity*(1.-dissolve),flash);
  }`,
  fragmentShader:`varying vec3 hue;varying vec2 flux;
    void main(){vec2 d=abs(2.*gl_PointCoord-1.);float r=dot(d,d);
     float b=.115*exp(-3.2*r)+1.29*exp(-10.6*r);
     if(flux.y>.5)b=.18*exp(-4.*r)+1.09*exp(-94.*r)+exp(-min(d.x,d.y)*43.)*pow(1.-max(d.x,d.y),2.2);
     gl_FragColor=vec4(hue,flux.x*b);}`
  });
  const obj=new T.Points(geo,mat);obj.frustumCulled=false;obj.renderOrder=fog?3:4;return obj
 }
 flower.add(makeDust(cloud,tiny,gale,false,true),makeDust(pts,buds,gen,false));
 // A recessed veil casts shadows between the folded point layers.
 const veil=new T.BufferGeometry();
 veil.setAttribute('position',new T.Float32BufferAttribute(gas,3));veil.setAttribute('bud',new T.Float32BufferAttribute(embers,3));
 veil.setAttribute('flow',new T.Float32BufferAttribute(flow,4));veil.setIndex(tri);
 const depthVeil=new T.Mesh(veil,new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true,uniforms:uni,
   vertexShader:`uniform float bloom,time,pulse,offsetZ;
   attribute vec3 bud;attribute vec4 flow;varying vec4 info;
   `+bend+`
   void main(){
    float delay=.046*flow.z+.038*sin(flow.w);
    vec3 q=openPetal(bud,position,flow.z,flow.w,flow.y,smoothstep(delay,delay+.56,bloom));
    vec4 cam=modelViewMatrix*vec4(q,1.);
    cam.z-=offsetZ;
    gl_Position=projectionMatrix*cam;info=flow;
   }`,
   fragmentShader:`uniform float budSize,bloom,fly,time,variant,glitter;uniform sampler2D mist;varying vec4 info;
   void main(){
    float v=info.y;
    float fade=smoothstep(.48,.94,budSize)*(1.-smoothstep(.01,.51,fly));
    float u=info.x,layer=info.z,id=info.w;
    float density=.92*smoothstep(.0,.24,v)*fade;
    if(density<.02)discard;
    float pink=smoothstep(.83+variant*.79,5.69+variant*.82,layer+.39*sin(id));
    float light=.5+.5*cos(2.6*u+id+.52*sin(time*.82+id));
    float vein=u*16.+id+2.2*v+.5*sin(5.*u+3.3*v+id);
    float n=texture2D(mist,vec2(vein*5.4+id,v*74.+id)/256.).r;
    float sheen=.13*n+.037*sin(vein+.07*sin(time))+light*.23;
    float curl=smoothstep(.51,1.,v);
    float rim=exp(-13.*(1.-v));
    float lip=exp(-52.*(1.-v));
    float edge=exp(-17.*(1.-abs(u)))*curl;
    vec3 deep=mix(vec3(.016,.025,.091),vec3(.118,.014,.066),pink);
    vec3 ice=mix(vec3(.14,.418,.86),vec3(.97,.436,.731),pink);
    vec3 pearl=mix(vec3(.62,.863,1.),vec3(1.,.81,.86),pink);
    vec3 shade=deep+(curl*.45+sheen)*ice*(.3+.7*curl);
    shade+=pearl*(.31*rim+.54*lip+.23*edge)*(.53+.61*light);
    // Fine flecks in petal UV space survive when mobile draw ranges shrink.
    vec2 cell=vec2(u*97.,v*143.)*(1.-.106*layer)+id*94.;
    vec3 fleck=texture2D(mist,(cell+.5)/256.).rgb;
    float iceDust=smoothstep(.624,.93,fleck.x)*(.65+.35*sin(time*2.4+6.28*fleck.y));
    float sparkle=(.11+glitter)*iceDust*(.31+.46*curl+1.57*rim);
    shade+=pearl*sparkle;
    gl_FragColor=vec4(shade,density);
   }`
 }));
 depthVeil.renderOrder=2;depthVeil.frustumCulled=false;flower.add(depthVeil);
 // A domed bouquet. Each face has a real direction, a different angle of
 // opening and a slightly different dye. The petals share GPU attributes.
 const up=new V(0,1,0),faces=[
 // x, y, z, size, normal.x/y/z, delay, blush, bloom
 [ .00,3.19,1.035,.508,-.085,.31,1,0,-.28,1],
 [-.75,3.958,.22,.371,-.29,.61,.87,.10,-1.02,1],
 [ .53,4.087,.161,.357,.24,.55,.93,.45,.46,.98],
 [ 1.149,3.255,.327,.366,.58,.27,.86,.29,-.94,1],
 [ .678,2.391,.66,.333,.34,-.045,1,.54,.64,.94],
 [-.508,2.238,.545,.308,-.24,-.028,1,.19,-.62,.98],
 [-1.104,2.97,.374,.329,-.62,.18,.87,.70,.64,.97],
 [-1.393,3.642,-.39,.258,-.69,.43,.68,1.10,.08,.78],
 [-.206,4.525,-.43,.267,.03,.78,.68,.83,-.48,.86],
 [ 1.265,3.891,-.429,.245,.58,.62,.67,1.17,-.76,.8],
 [ 1.412,2.652,-.11,.238,.79,.05,.62,.91,.18,.89],
 [ .118,2.025,-.23,.215,.06,-.07,.97,1.04,-.69,.84],
 [-1.269,2.418,-.08,.24,-.67,.05,.77,1.33,-.89,.86]
 ];
 // Share the same petal vertices at lower mesh density on slow devices.
 const lightVeil=new T.BufferGeometry(),coarse=[];
 for(const name of Object.keys(veil.attributes))lightVeil.setAttribute(name,veil.attributes[name]);
 for(let base=0;base<veil.attributes.position.count;base+=22*13){
  for(let row=0;row<12;row+=3)for(let col=0;col<21;col+=3){
   const i=base+row*22+col;
   if(row===9){
    coarse.push(i,i+3,i+67,i+3,i+68,i+67,i+3,i+69,i+68,i,i+67,i+66);
   }else coarse.push(i,i+3,i+66,i+3,i+69,i+66);
  }
 }
 lightVeil.setIndex(coarse);
 let budget=1;
 const bunch=faces.map((_,i)=>i?flower.clone():flower);
 function thin(g,fraction){
   const sub=new T.BufferGeometry();
   for(const key in g.attributes)sub.setAttribute(key,g.attributes[key]);
   const n=g.getAttribute('position').count,m=Math.floor(n*fraction),ids=new Uint32Array(m);
   // Interleave balanced subsets so every density retains the full petal silhouette.
   let k=0;
   for(let pass=0;pass<64;pass++)for(let i=pass;i<m;i+=64)ids[k++]=Math.floor((i+rand())*n/m);
   sub.setIndex(new T.BufferAttribute(ids,1));return sub
 }
 const flowers=faces.map(([x,y,z,s,nx,ny,nz,delay,dye,op],i)=>{
    const group=bunch[i],grain=i===0?.825:i<7?.787:.745;
    const local={...uni,bloom:{value:0},budSize:{value:0},variant:{value:dye},diamScale:{value:grain},offsetZ:{value:s*.049},glitter:{value:0}};
    for(const obj of group.children){
     if(obj.isPoints)obj.geometry=thin(obj.geometry,Math.min(1,pow(s/(.825*grain),2)));
     const m=obj.material;
     obj.material=new T.ShaderMaterial({uniforms:local,defines:m.defines,side:m.side,transparent:true,depthWrite:m.depthWrite,forceSinglePass:true,blending:m.blending,vertexShader:m.vertexShader,fragmentShader:m.fragmentShader});
    }
    if(i)rose.add(group);
    const axis=new V(nx,ny,nz).normalize(),center=new V(x,y,z).addScaledVector(axis,-.60*s);
    const pose=new T.Quaternion().setFromUnitVectors(up,axis);
    return {group,pose,center,s,delay,local,op}
 });
 const foliage=new T.Group();rose.add(foliage);
 function light(pt,l,late=1){fol.push(pt.x,pt.y,pt.z);fv.push(late,0,l,rand(),rand(),rand())}
 // Individual cut ends and arched stems gathered around the binding.
 const knot=new V(0,1.065,.21);
 flowers.forEach(({center},i)=>{
   let a=i*2.40,r=.027+.082*Math.sqrt(i/12),x=r*cos(a),z=r*sin(a);
   const base=new V(x*2.01-.058,.10+.15*rand(),.18+2.1*z),pin=knot.clone().add(new V(x,0,z));
   const profile=new T.CatmullRomCurve3([base,pin,center.clone().lerp(pin,.49).add(new V(.06*sin(a),.139,-.084)),center]);
   for(let j=0;j<813;j++){
     const p=rand(),u=rand()*TAU,r=.014+.013*pow(rand(),3.);
     light(profile.getPoint(p).add(new V(r*sin(u),0,r*cos(u))),p<.36?-.15:-.31,1)
   }
 });
 function leaf(base,to,w,curl,twist){
   let side=new V(0,0,1).cross(to).normalize().applyAxisAngle(to.clone().normalize(),twist);
   let n=new V().crossVectors(to,side).normalize();
   for(let i=0;i<Math.round(13500*w);i++){
    let u=rand()*2-1,t=rand(),r=rand(),l=pow(sin(PI*t),.88)*(1.15-.32*t);
    if(r<.225)u=Math.sign(u);else if(r<.31)u*=.05;
    let q=base.clone().addScaledVector(to,t).addScaledVector(side,w*l*u)
      .addScaledVector(n,w*l*(.28*Math.abs(u)+.22*sin(7*t)*u)+.016*(rand()-.5));
    q.y+=curl*sin(t*PI);
    light(q,r<.3?.89:.04)
   }
 }

 // A single growing path feeds the first bloom before the branches fan out.
 const axisPath=new T.CatmullRomCurve3([new V(0,0,0),new V(-.02,.86,.03),new V(.075,1.79,.052),new V(0,2.78,0)]);
 for(let i=0;i<2130;i++){
   const u=rand(),a=TAU*rand(),r=.02+.037*rand();
   const p=axisPath.getPoint(u).add(new V(cos(a)*r,0,r*sin(a)));
   light(p,.28,0)
 }
 // The collar sweeps up behind the blooms, with a few shorter leaves in front.
 for(let side of [-1,1])for(let j=0;j<8;j++){
   const q=j/7,stem=knot.clone().add(new V(.051*side,.077*j,.06-j*.065));
   const end=new V(side*(1.02+.85*sin(q*2.09)+.12*rand()),1.69+q*q*1.85+.18*rand(),.91-q*1.49);
   const start=stem.clone().lerp(end,.31+q*.26);
   for(let i=0;i<162;i++)light(stem.clone().lerp(start,rand()),.05);
   leaf(start,end.clone().sub(start),.164+.114*rand(),.14+.128*q,side*(.27+rand()*.9));
 }
 // Curved silk loops, folded, fork-cut streamers and the silver knot.
 const ribbonMaterial=new T.ShaderMaterial({side:T.DoubleSide,uniforms:uni,transparent:true,depthWrite:false,forceSinglePass:true,
   vertexShader:`uniform float time,bloom,fly; varying vec2 silkUV;
   void main(){
     vec3 p=position;silkUV=uv;
     p.x+=.087*sin(time*1.38-4.4*p.y+2.9*p.x)*max(0.,1.-p.y);
     p.z+=.074*sin(time+5.*p.y)*max(0.,1.-p.y);
     p.y*=.64+.36*bloom;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`uniform float time,bloom,fly;varying vec2 silkUV;
   void main(){
     float u=silkUV.x,v=silkUV.y;
     float fold=.5+.5*sin(u*13.-v*.97-.32*sin(time));
     float sheen=pow(.5+.5*cos(12.*u+3.*v+cos(.77*time)),6.);
     float trim=smoothstep(.87,1.,abs(v))+.36*exp(-abs(.71-abs(v))*49.);
     vec3 fabric=mix(vec3(.15,.026,.15),vec3(.82,.197,.421),fold);
     fabric+=vec3(.69,.37,.42)*sheen+vec3(.89,.64,.35)*trim;
     gl_FragColor=vec4(fabric,.86*smoothstep(.68,.98,bloom)*(1.-smoothstep(.0,.65,fly)));
   }`});
 function silk(path,width,n,tail){
   const c=new T.CatmullRomCurve3(path.map(q=>new V(...q)));
   // Satin, with a folded transverse profile between the two bright selvedges.
   const data=[],st=[],idx=[];
   for(let j=0;j<=64;j++)for(let k=0;k<=8;k++){
     const v=k/4-1,u=j/64*(tail?.923+.077*Math.abs(v):1);
     const p=c.getPoint(u),t=c.getTangent(u);
     const side=new V(-t.y,t.x,0).normalize().applyAxisAngle(t,(tail?.87:1.2)*sin(6.28*u+.4));
     p.addScaledVector(side,v*width*(.55+.48*sin(u*2.35)));
     data.push(p.x,p.y,p.z+.018*cos(v*4.)-.019);st.push(u,v);
     if(j<64&&k<8){const a=j*9+k;idx.push(a,a+9,a+1,a+1,a+9,a+10)}
   }
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(data,3));
   geom.setAttribute('uv',new T.Float32BufferAttribute(st,2));geom.setIndex(idx);
   const satin=new T.Mesh(geom,ribbonMaterial);
   satin.frustumCulled=false;satin.renderOrder=3;foliage.add(satin);
   for(let j=0;j<n;j++){
     let u=rand(),r=rand(),v=(r<.19?1:rand())*(rand()<.5?-1:1);
     if(tail)u*=.923+.077*Math.abs(v);
     const p=c.getPoint(u),t=c.getTangent(u);
     const side=new V(-t.y,t.x,0).normalize().applyAxisAngle(t,(tail?.87:1.2)*sin(6.28*u+.4));
     p.addScaledVector(side,v*width*(.55+.48*sin(u*2.35)));
     p.z+=.018*cos(v*4.)+.012*rand();
     light(p,r<.265?3.1:2.05+.35*cos(v*6.+u*3.5))
   }
 }
 for(const s of [-1,1]){
   silk([[0,1.08,.44],[.34*s,1.24+s*.043,.53],[.858*s,1.275+s*.063,.56],[.695*s,.936,.59],[.30*s,1.018,.54],[0,1.08,.45]],.114,3500,false);
   silk([[0,1.06,.41],[.24*s,.875,.6],[.32*s,.57+s*.084,.49],[.70*s,.38+s*.102,.47],[.87*s,.188+s*.068,.54]],.133,2900,true);
 }
 for(let i=0;i<1000;i++){
   let a=rand()*TAU,h=rand()-.5;
   light(new V(.125*cos(a)*(1.+h*h),1.066+.215*h,.49+.108*sin(a)),2.35+.5*sin(a*6.))
 }
 // Fine branching sprays between the roses. Each tiny bloom is five
 // curved clusters of light around a warm seed at the end of a stem.
 const sprigs=[
   [-1.93,3.22,.26],[-1.72,4.08,-.19],[-1.12,4.68,-.18],
   [-.51,4.94,-.45],[.52,4.74,-.33],[1.50,4.387,-.26],
   [1.88,3.57,.10],[1.94,2.78,.29],[1.43,2.03,.48],
   [-1.63,2.15,.36],[-.89,1.89,.68],[.96,1.92,.79],
   [-.82,3.51,1.054],[.72,3.65,1.08],[.128,2.43,1.14]
 ];
 for(const [x,y,z] of sprigs){
   const tip=new V(x,y,z),base=knot.clone().lerp(tip,.69);
   function line(a,b,n){
     for(let i=0;i<n;i++){
       let p=a.clone().lerp(b,rand());p.z+=.008*rand();light(p,4.31)
     }
   }
   line(base,tip,215);
   for(let k=0;k<8;k++){
     const height=.34+.61*rand(),branch=base.clone().lerp(tip,height);
     const bud=branch.clone().add(new V((rand()-.5)*.38,.04+rand()*.19,(rand()-.5)*.28));
     line(branch,bud,54);
     const a=k*2.4,r=.022+.035*rand();
     for(let i=0;i<5;i++){
       const ang=a+i*TAU/5;
       for(let j=0;j<7;j++){
         const p=bud.clone(),d=(.31+.69*rand())*r,phi=ang+.69*(rand()-.5);
         p.x+=d*cos(phi);p.y+=d*.86*sin(phi);p.z+=d*.4;
         light(p,5.1+.85*rand())
       }
     }
     light(bud,k===0||rand()<.08?6.34:6.);
   }
 }
 foliage.add(makeDust(fol,fol,fv,true));
 const stemStart=new V(),startPose=new T.Quaternion();
 // Let reflected points spread into the waves. Cap the main point size
 // independently so budget reductions never turn stardust into fog.
 for(const {group,local} of flowers){
   const full=local.diamScale.value;
   for(const p of group.children)if(p.isPoints){
     p.onBeforeRender=(renderer,scene,camera)=>{
       const lake=camera.position.y<0;
       const fraction=lake?Math.max(.005,budget*.20):budget;
       p.geometry.setDrawRange(0,Math.ceil(p.geometry.index.count*fraction));
       local.diamScale.value=full*(.37+.63*local.budSize.value)*(lake?Math.min(6.,1/Math.sqrt(fraction)):Math.min(1.4,Math.pow(fraction,-.18)));
     }
   }
 }
 return {rose,flower,faces,update(t,h,clock,turn,dip,beat,density,quality=1){
   budget=quality;
   const growth=sm(10.04,11.81,t),bud=sm(10.47,12.26,t),a=sm(11.22,14.18,t),fly=h<0?0:sm(.16,1.61,h);
   rose.visible=growth>0&&fly<1;if(!rose.visible)return;
   const phase=sm(11.35,14.74,t),fan=sm(11.14,14.46,t);
   rose.rotation.y=-.83*(1-fan)+turn*.74+.257*sin((clock-14)*.5)*phase;
   rose.rotation.z=.025*sin(clock*.59)*phase;
   foliage.scale.set(.56+.44*fan,growth,.53+.47*fan);uni.bloom.value=fan;
   foliage.position.z=-.08*(1-fan);
   uni.fly.value=fly;uni.time.value=clock;uni.pulse.value=beat;
   uni.pixel.value=density;uni.budSize.value=bud;
   startPose.setFromAxisAngle(new V(1,0,0),.71+.41*a);
   for(let i=0;i<flowers.length;i++){
     const {group,pose,center,s,delay,local,op}=flowers[i];
     const reach=i?sm(10.92+delay*.92,13.22+delay*1.12,t):fan;
     const scale=i?sm(11.13+delay*.97,13.66+delay*.96,t):bud;
     group.visible=scale>.028;if(!group.visible)continue;
     group.children[2].geometry=budget<.53&&i>0?lightVeil:veil;
     local.bloom.value=i?op*sm(11.66+delay*.93,14.64+delay*.45,t):.204*bud+.796*a;
     local.budSize.value=scale;
     local.glitter.value=1-Math.sqrt(budget);
     stemStart.set(0,(i?2.72:2.76)*growth,i?-.083:0);
     group.position.lerpVectors(stemStart,center,reach);
     const arc=Math.sin(Math.PI*reach);
     group.position.y+=arc*(i?.235:.096);
     group.position.z+=arc*(i?-.24:.42);
     group.position.x+=arc*(i?.136*Math.cos(i*2.39):.23);
     group.quaternion.copy(startPose).slerp(pose,reach);
     group.rotateX(.041*sin(clock*.85+i)+dip*.78);
     group.rotateY(i*2.79+.16*sin(clock*.38+i)+turn*.29);
     group.scale.setScalar((i?s:s+.111*(1-reach))*scale*(1+.012*sin(clock*1.3+i)+beat*.088+.066*arc));
   }
 }};
};
