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
 // Geometry serves only to distribute motes along the spiral.
 const beads=[],pts=[],buds=[],gen=[],fol=[],fv=[],cloud=[],tiny=[],gale=[],gas=[],embers=[],flow=[],tri=[];
 rings.forEach(([count,rad,belly,rim,width,curl],layer)=>{
   let offset=layer*2.82-.49;
   for(let n=0;n<count;n++){
    let theta=offset+TAU*n/count+(rand()-.5)*.14,seed=rand()*6.28,amp=1+rand()*.075,
    kink=rand()*.5-.25, asym=rand()*.13-.05,rel=rad/1.57;
    function shape(u,v,open){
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
    for(let b=0;b<=22;b++)for(let a=0;a<=35;a++){
      const u=a/17.5-1,v=b/22,k=index+b*36+a;
      gas.push(...shape(u,v,1));embers.push(...shape(u,v,0));flow.push(u,v,layer,seed);
      if(b<22&&a<35)tri.push(k,k+1,k+36,k+1,k+37,k+36)
    }
    if(layer<5){
     for(let k=0;k<32;k++){
      let u=(i=>1.74*(i-.5))((sin(871*k+43*seed)+1)*.5),v=.65+.35*pow((cos(11*seed+676*k)+1)*.5,.44);
      let c=new V(...shape(u,v,1)),du=new V(...shape(u+.003,v,1)).sub(c),dv=new V(...shape(u,v+.003,1)).sub(c);
      let normal=du.cross(dv).normalize();
      if(normal.y<0)normal.negate();
      const radius=.0033+.018*pow((sin(k*12.82+seed*9.23)+1)*.5,5);
      beads.push([c.addScaledVector(normal,radius*.35),radius,seed,v]);
     }
    }
    const amount=Math.floor(4650*pow(rel,.76)+233);
    for(let i=0;i<amount;i++){
      let mode=rand(),u=rand()*2-1,v=1-.92*pow(rand(),1.58),beam=0;
      if(mode<.19){v=1-.022*pow(rand(),2.7);beam=1}
      else if(mode<.29){v=.66+Math.floor(rand()*5)*.062+.035*sin(3*u+seed)+.005*rand();beam=.18}
      else if(mode<.36){u=(u>0?1:-1)*(.986+.014*rand());beam=.48}
      else if(mode<.49){u=Math.floor(rand()*13)/6-1+.064*sin(4*v+seed)+.012*rand();beam=.21}
      let A=shape(u,v,1),B=shape(u,v,0),f=rand(),m=rand(),s=rand();
      let scatter=(.001+pow(s,5)*.085+.074*(mode>.91))*(1.-.93*beam)*(.32+.68*rel);
      for(let d=0;d<3;d++){let off=(rand()+rand()+rand()-1.5)*scatter;pts.push(A[d]+off);buds.push(B[d]+off*.65)}
      gen.push(layer+seed*.104,v,beam,f,s,m);
      if((i%3===0&&mode>.2)||i%9===0){
       cloud.push(...A);tiny.push(...B);gale.push(layer+seed*.104,v,beam,f,s,m)
      }
    }
    }
 });
 const uni={silk:{value:0},mist:{value:world.userData.noise},bloom:{value:1},time:{value:0},fly:{value:0},pulse:{value:0},pixel:{value:1},budSize:{value:1}};
 function makeDust(P,B,G,stem,fog=false){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('bud',new T.Float32BufferAttribute(B,3));
  const buf=new T.InterleavedBuffer(new Float32Array(G),6);
  geo.setAttribute('detail',new T.InterleavedBufferAttribute(buf,3,0));geo.setAttribute('grain',new T.InterleavedBufferAttribute(buf,3,3));
  const mat=new T.ShaderMaterial({uniforms:uni,defines:{GREEN:stem?1:0,FOG:fog?1:0},transparent:true,depthWrite:false,blending:fog?T.NormalBlending:T.AdditiveBlending,
  vertexShader:`
  attribute vec3 bud,detail,grain;
  varying vec3 hue;varying vec2 flux;
  uniform float bloom,time,fly,pulse,pixel,budSize,silk;
  void main(){
  float layer=floor(detail.x),id=fract(detail.x)*9.61, v=detail.y,beam=detail.z;
  float f=grain.x,g=grain.y,r=grain.z;
  float phase=f*6.283+2.*time;
  float tw=.54+.46*pow(.5+.5*cos(phase+g*18.),2.);
  float rnd=sin(id+time*.85);
  float dissolve=smoothstep(.002,.98,fly*1.31-r*.3);
  float flash=step(.9967,r);
  float haze=step(.855,f)*(1.-flash);
  float intensity=1.;
  vec3 q;
  #if GREEN == 0
   float delay=.046*layer+.038*sin(id);
   float a=smoothstep(delay,delay+.56,bloom);
   q=mix(bud,position,a);
   q.xz*=1.+.017*sin(time*1.17+id)*a+.041*pulse;
   vec3 scatter=vec3(cos(phase+g),sin(phase*1.76+r),sin(phase*1.7+f));
   q+=scatter*(.002+.035*g*g*g+.012*haze)*(1.-.9*beam);
   q.y+=.016*a*sin(3.*q.x+time*1.25+id)*v*v;
   float magic=smoothstep(.28,1.,v)*(.84+.16*sin(17.*v-1.8*time+q.x*3.6+id));
   float edge=beam*.91+.8*exp(-30.*(1.-v));
   float dist=length(q.xz);
   float inner=.73-.05*layer;
   float cut=smoothstep(.25,.68,q.y+.11)*(1.-.58*smoothstep(.98,1.39,dist));
   float blush=.86*smoothstep(1.,4.7,layer);
   hue=mix(mix(vec3(.14,.43,.99),vec3(.69,.87,1.),magic*.45+.35*g+.16*edge),vec3(1.,.48,.76),blush);
   intensity=(.142+.58*magic+.42*edge)*(.28+.72*clamp(1.7*v-.64,0.,1.))*inner;
   intensity*=.67+.33*smoothstep(.18,.65,q.y);
   intensity*=mix(.19,1.34,a);
   float hot=smoothstep(.32,.99,.5+.5*cos(6.6*q.x+3.1*q.y+time*.74+1.2*id+sin(q.z*8.+time*.45)));
   hue=mix(hue,vec3(.54,.29,1.),hot*.38);
   hue=mix(hue,vec3(1.,.91,.79),max(flash,step(.968,g)*.66));
   intensity*=.69*(1.-.064*layer);
   float blastAngle=id+6.*r;
   q+=vec3(sin(blastAngle)*2.96,3.15+2.4*sin(r*6.),-2.+cos(blastAngle)*3.)*dissolve*dissolve;
   intensity*=1.+.86*pulse;
  #else
   q=position;
   q.x+=.006*sin(phase)+.018*sin(time+q.y)*q.x;
   q.y+=.018*cos(phase*.67+q.x)*g;
   hue=mix(vec3(.10,.36,.57),vec3(.63,.80,.94),.45*beam+.57*grain.y);
   hue=mix(hue,vec3(.96,.92,1.),flash);
   intensity=.21+.68*beam;
   q.y+=dissolve*4.1;
   q.x+=1.86*dissolve*sin(6.28*f);
  #endif
  vec4 pv=modelViewMatrix*vec4(q,1.);
  gl_Position=projectionMatrix*pv;
  float factor=clamp(7.18/max(1.3,-pv.z),.54,2.9);
  float radius=1.67+2.03*pow(g,3.)+haze*(7.+14.*g)+flash*(6.+12.*f);
  gl_PointSize=clamp(radius*pixel*factor,1.,54.);
  float falloff=mix(1.,.158,haze);
  intensity=mix(intensity,.92,flash)*mix(tw,1.,haze)*falloff;
  intensity*=(1.-dissolve);
  #if GREEN == 0
  intensity*=smoothstep(.02,.95,budSize)*mix(.32,1.,smoothstep(.0,.43,bloom));
  #endif
  #if FOG == 1
   // Overlapping billows in the petal spirals, with an ember-coloured current.
   float wisps=.5+.5*cos(17.*q.x+13.*q.y+19.*q.z+id+time*1.43+1.76*cos(q.y*5.+2.*q.x-time*.55));
   float mist=.35+.65*pow(wisps,2.);
   float ed=pow(smoothstep(.45,1.,v),1.4);
   vec3 base=mix(vec3(.008,.027,.102),mix(vec3(.15,.43,.89),vec3(.9,.26,.59),smoothstep(.8,4.,layer)),ed*(.26+.74*mist));
   hue=mix(base,vec3(.37,.13,.68),.46*hot*mist);
   hue+=vec3(.095,.18,.38)*pow(wisps,3.)*ed;
   gl_PointSize=clamp((13.+22.*g)*pixel*factor*(.45+.55*budSize),2.,61.);
   intensity=(.056+.185*f)*smoothstep(.17,.75,v)*(1.-dissolve)*smoothstep(.18,.84,budSize);
   flash=0.;
  #endif
  #if GREEN == 0
   intensity*=mix(1.,mix(.15,.83,flash),silk);
   intensity*=1.-.63*silk*beam;
   if(flash>.5)hue=mix(hue,vec3(.91,.94,1.),silk*.8);
  #endif
  flux=vec2(intensity,flash);
  }`,
  fragmentShader:`varying vec3 hue;varying vec2 flux;
   void main(){vec2 d=abs(2.*gl_PointCoord-1.);float r=dot(d,d);
   float b=exp(-4.24*r);
   if(flux.y>.5)b=.18*exp(-4.*r)+1.09*exp(-94.*r)+exp(-min(d.x,d.y)*43.)*pow(1.-max(d.x,d.y),2.2);
   gl_FragColor=vec4(hue,flux.x*b);}`
  });
  const obj=new T.Points(geo,mat);obj.frustumCulled=false;obj.renderOrder=fog?1:3;return obj
 }
 flower.add(makeDust(cloud,tiny,gale,false,true));
 const nebula=makeDust(pts,buds,gen,false);flower.add(nebula);
 const veil=new T.BufferGeometry();
 veil.setAttribute('position',new T.Float32BufferAttribute(gas,3));veil.setAttribute('bud',new T.Float32BufferAttribute(embers,3));
 veil.setAttribute('flow',new T.Float32BufferAttribute(flow,4));veil.setIndex(tri);
 const filaments=new T.Mesh(veil,new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true,uniforms:uni,
   extensions:{derivatives:true},vertexShader:`uniform float bloom,time,pulse; varying vec3 worldP;
    attribute vec3 bud;attribute vec4 flow;varying vec4 stream;
    void main(){
    float id=flow.w,v=flow.y;
    float delay=.046*flow.z+.038*sin(id);
    float a=smoothstep(delay,delay+.56,bloom);
    vec3 q=mix(bud,position,a);
    q.xz*=1.+.017*sin(time*1.17+id)*a+.041*pulse;
    q.y+=.016*a*sin(3.*q.x+time*1.25+id)*v*v;
    worldP=(modelMatrix*vec4(q,1.)).xyz;vec4 cam=modelViewMatrix*vec4(q,1.);
    gl_Position=projectionMatrix*cam;
    gl_Position.z+=.00052*gl_Position.w*max(.01,1./(-cam.z));
    stream=flow;
    }`,
   fragmentShader:`uniform float time,fly,bloom,budSize,pulse,silk;varying vec3 worldP;
    uniform sampler2D mist;varying vec4 stream;
    float noise(vec2 p){return texture2D(mist,p/256.).r;}
    float fb(vec2 p){mat2 m=mat2(1.68,-1.22,1.22,1.68);return .53*noise(p)+.274*noise(m*p)+.13*noise(m*m*p)+.066*noise(m*m*m*p);}
    void main(){
     float u=stream.x,v=stream.y,l=stream.z,k=stream.w;
     vec2 a=vec2(4.*u+k*11.-.106*time,v*8.+k+.19*time);
     a.y+=.66*sin(1.74*u+k)+.33*noise(a*.6);
     float wind=fb(a);float d=fb(a*1.94+wind*3.);
     float gas=fb(a*vec2(4.,9.)+2.7*d);
     float wave=pow(.5+.5*cos(79.*v+4.*sin(3.*u+k)+7.*wind+1.7*time),5.);
     float lane=pow(max(0.,1.-abs(.51-d)*4.),5.);
     float lip=pow(v,5.);
     float rim=pow(v,32.);
     float light=(.57*gas+.43*wind)*(.19+.81*lip)+.19*wave*lip+.19*lane+.23*rim;
     vec3 c=mix(vec3(.038,.002,.055),vec3(.68,.024,.23),light);
     c+=mix(vec3(.112,.018,.5),vec3(.58,.026,.064),wind)*pow(1.-d,1.6)*.56;
     c+=vec3(.95,.38,.19)*rim*max(0.,.5+.5*cos(3.*u+k+time*.85));
     c+=vec3(.22,.06,.18)*pulse;
     float alpha=(.62+.29*d)*smoothstep(.12,.47,v)*smoothstep(.53,.99,budSize)*(1.-smoothstep(.0,.41,fly))*smoothstep(.10,.74,bloom);
     vec3 view=normalize(cameraPosition-worldP);
     vec3 N=normalize(cross(dFdx(worldP),dFdy(worldP)));
     vec3 L=normalize(vec3(-.51,.78,.19)),back=normalize(vec3(.73,.71,-.51));
     float sky=.5+.5*dot(L,N),side=.5+.5*dot(back,N);
     float fres=pow(1.-clamp(dot(N,view),0.,1.),2.);
     float groove=1.-.61*pow(abs(u),3.);
     float open=pow(smoothstep(.12+.04*l,1.15,v),1.16);
     float key=sky*sky*.85+side*side*.54;
     float bleed=smoothstep(.42,1.,v);
     float fibres=fb(vec2(126.*u+.91*sin(12.*v),15.*v+4.*k))-.5;
     float lobe=pow(.5+.5*sin(4.*u+k),2.);
     float sheen=pow(side,6.)+pow(sky,7.);
     float sat=(.21+.67*key+.11*lobe+.095*fibres)*(.93+.14*d);
     vec3 dark=vec3(.076,.003,.021),deep=vec3(.735,.006,.114);
     vec3 silkRed=mix(dark,deep,min(1.,.094+.95*open))*groove*sat;
     silkRed+=vec3(.137,.006,.021)*bleed*(.35+lobe*.65);
     silkRed+=vec3(.38,.078,.13)*(fres*.86+sheen*.46)*bleed;
     silkRed+=vec3(.87,.36,.327)*pow(v,55.)*(.14+.51*key+.17*wind);
     silkRed+=vec3(.044,.018,.041)*(noise(gl_FragCoord.xy)-.5);
     silkRed+=vec3(.41,.059,.12)*pulse;
     float value=clamp(mix(.54*c.r+.46*light,silkRed.r,silk)+.11*rim,0.,1.);
     c=mix(vec3(.012,.028,.114),mix(vec3(.28,.56,.97),vec3(.98,.41,.68),smoothstep(.7,4.,l)),value);
     c+=vec3(.19,.30,.39)*rim+.11*fres*bleed;
     alpha=mix(alpha,.97,silk);
     if(alpha<.015)discard;
     gl_FragColor=vec4(c,alpha);
    }`
 }));
 filaments.renderOrder=2;filaments.frustumCulled=false;flower.add(filaments);
 const beadsMat=new T.ShaderMaterial({uniforms:uni,
 vertexShader:`uniform float time,silk,pulse; attribute vec2 bead;varying vec3 normalDir,wp;
 void main(){vec3 pt=(instanceMatrix*vec4(position*silk,1.)).xyz;
 pt.xz*=1.+.017*sin(time*1.17+bead.x)+.041*pulse;
 pt.y+=.016*sin(3.*pt.x+time*1.25+bead.x)*bead.y*bead.y;
 normalDir=normalize(mat3(modelMatrix)*normal);wp=(modelMatrix*vec4(pt,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`varying vec3 normalDir,wp;
 void main(){vec3 N=normalize(normalDir);vec3 V=normalize(cameraPosition-wp);vec3 R=reflect(-V,N);
 float fr=pow(1.-abs(dot(N,V)),2.);
 float shine=pow(max(0.,dot(R,normalize(vec3(-.32,.91,.26)))),7.);
 float sparkle=pow(max(0.,dot(R,normalize(vec3(.68,-.31,-.29)))),4.);
 gl_FragColor=vec4(vec3(.16,.29,.57)+vec3(.69,.81,.95)*fr+.85*shine+vec3(.72,.92,1.)*sparkle,1.);}`});
 const bg=new T.SphereGeometry(1,9,6);
 const dots=new T.InstancedMesh(bg,beadsMat,beads.length),meta=[],temp=new T.Object3D();
 beads.forEach(([center,r,seed,v],i)=>{temp.position.copy(center);temp.scale.setScalar(r);temp.updateMatrix();dots.setMatrixAt(i,temp.matrix);meta.push(seed,v)});
 bg.setAttribute('bead',new T.InstancedBufferAttribute(new Float32Array(meta),2));dots.frustumCulled=false;flower.add(dots);
 const filler=new T.Mesh(new T.SphereGeometry(.59,20,12),new T.MeshBasicMaterial({color:0x14294c}));filler.position.y=.492;filler.scale.set(1.02,.68,1.02);flower.add(filler);
 // Microrelief over a cupped bloom. Actual depth and separate glints track the macro texture.
 const macro=new T.Group();rose.add(macro);
 let texTime=Infinity;
 const petalMap=new T.TextureLoader().load((window.ROSE_TEXTURES||{}).luna||'luna.webp',()=>{texTime=performance.now()*.001});
 const mu={...uni,velvet:{value:petalMap},detailMix:{value:0}};
 const surface=`uniform sampler2D velvet;uniform float time,pulse,detailMix;
 varying vec2 coord;varying vec3 ws;varying float wet;
 vec3 petalSurface(vec2 tex){
   vec2 radial=tex-vec2(.467,.613);
   float q=length(radial);float a=atan(radial.y,radial.x);
   float centre=length((tex-.5)*vec2(1.,1.08));
   vec3 dye=texture2D(velvet,tex).rgb;
   float ridge=pow(.5+.5*sin(54.*q-2.2*a+1.42*sin(a*3.)),2.);
   float bulge=sqrt(max(0.,1.-3.55*centre*centre));
   float z=.655*bulge+.041*ridge+.044*dye.r+.042*dye.g
      -.51*radial.y-.255*exp(-q*10.);
   vec3 p=vec3((tex-.5)*vec2(3.15,2.88),z-.37);
   p.xy*=1.-.116*p.z;
   wet=dye.g*.72+dye.r*.12;
   coord=tex;
   vec4 world=modelMatrix*vec4(p,1.);ws=world.xyz;
   return (viewMatrix*world).xyz;
 }`;
 const volume=new T.Mesh(new T.PlaneGeometry(1,1,192,168),new T.ShaderMaterial({uniforms:mu,extensions:{derivatives:true},transparent:true,depthWrite:true,depthFunc:T.AlwaysDepth,side:T.DoubleSide,forceSinglePass:true,
 vertexShader:surface+`void main(){gl_Position=projectionMatrix*vec4(petalSurface(uv),1.);}`,
 fragmentShader:`uniform sampler2D velvet; uniform float time,detailMix,pulse;
 varying vec2 coord; varying vec3 ws; varying float wet;
 void main(){
   vec4 base=texture2D(velvet,coord);
   if(base.a<.058)discard;
   vec3 N=normalize(cross(dFdx(ws),dFdy(ws))),V=normalize(cameraPosition-ws);
   float angle=pow(1.-clamp(dot(V,N),0.,1.),2.);
   vec3 L=normalize(vec3(-.4+.41*sin(time*.6),.52,.72));
   float glint=pow(max(0.,dot(L,reflect(-V,N))),16.);
   float haze=sin(12.*coord.x+time*.86+5.*coord.y)*.5+.5;
   vec3 lit=base.rgb*(.91+.17*haze)+vec3(.14,.17,.21)*pulse*base.r;
   lit+=vec3(.21,.33,.44)*angle*wet+vec3(.77,.85,1.)*glint*wet*.23;
   gl_FragColor=vec4(lit,base.a*detailMix);
 }`}));
 volume.renderOrder=4;volume.frustumCulled=false;macro.add(volume);
 const shower=new T.BufferGeometry();const spray=[];
 for(let j=0;j<11200;j++){spray.push(rand(),rand(),rand())}
 shower.setAttribute('position',new T.Float32BufferAttribute(spray,3));
 const gleam=new T.Points(shower,new T.ShaderMaterial({uniforms:mu,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:surface+`
 uniform float pixel;
 varying float flare,pin;
 void main(){
  vec2 p=position.xy;
  vec3 pos=petalSurface(p);float seed=position.z;
  vec4 pigment=texture2D(velvet,p); float r=pigment.r;
  float lit=.5+.5*sin(2.1*time+seed*1354.+19.*p.x);
  pin=smoothstep(.978,.998,seed)*smoothstep(.34,.88,pigment.g);
  flare=(.084+pow(lit,3.))*(.06*r+.32*pin+.54*pow(pigment.g,4.))*pigment.a*detailMix;
  pos.z+=.055+.118*seed;
  gl_Position=projectionMatrix*vec4(pos,1.);
  gl_PointSize=clamp((1.1+1.8*lit+pin*(8.+25.*lit))*pixel*7.1/(-pos.z),1.,45.);
 }`,
 fragmentShader:`varying float flare,pin;void main(){
  vec2 d=abs(gl_PointCoord*2.-1.);float r=dot(d,d);
  float star=.36*exp(-5.*r)+1.23*exp(-108.*r)+1.49*exp(-min(d.x,d.y)*40.)*pow(1.-max(d.x,d.y),2.1);
  gl_FragColor=vec4(.86,.946,1.,flare*mix(exp(-4.*r),star,pin));
 }`}));
 gleam.renderOrder=6;gleam.frustumCulled=false;macro.add(gleam);
 const foliage=new T.Group();rose.add(foliage);
 const profile=new T.CatmullRomCurve3([new V(0,.0,0),new V(.087,.39,.035),new V(.055,.86,-.027),new V(-.064,1.39,.024),new V(.031,2.15,-.025),new V(0,2.68,.04)]);
 function light(pt,l){fol.push(pt.x,pt.y,pt.z);fv.push(0,0,l,rand(),rand(),rand())}
 for(let i=0;i<2850;i++){
  const a=rand()*TAU,u=rand(),r=.022+.04*pow(rand(),3.);
  light(profile.getPoint(u).add(new V(r*sin(a),0,r*cos(a))),.38)
 }
 function leaf(base,to,w,curl,twist){
   let side=new V(0,0,1).cross(to).normalize().applyAxisAngle(to.clone().normalize(),twist);
   let n=new V().crossVectors(to,side).normalize();
   for(let i=0;i<Math.round(8100*w);i++){
    let u=rand()*2-1,t=rand(),r=rand(),l=pow(sin(PI*t),.88)*(1.15-.32*t);
    if(r<.225)u=Math.sign(u);else if(r<.31)u*=.05;
    let q=base.clone().addScaledVector(to,t).addScaledVector(side,w*l*u)
      .addScaledVector(n,w*l*(.28*Math.abs(u)+.22*sin(7*t)*u)+.016*(rand()-.5));
    q.y+=curl*sin(t*PI);
    light(q,r<.3?.89:.04)
   }
 }
 for(const [loc,x,y,z,len,rot] of [[.276,-1,.53,-.13,1.21,-.67],[.411,.96,.51,.12,1.26,.49],[.59,-.65,.39,-.68,.84,.85],[.19,.61,.47,-.64,.85,1.4]]){
   let a=profile.getPointAt(loc),dir=new V(x,y,z).normalize().multiplyScalar(len),b=a.clone().addScaledVector(dir,.38);b.y-=.08;
   for(let i=0;i<195;i++)light(a.clone().lerp(b,rand()),.5);
   leaf(b,dir.clone().multiplyScalar(.77),.19*len,.145*len,rot);
   let c=a.clone().lerp(b,.72);
   leaf(c,dir.clone().multiplyScalar(.46).add(new V(-.15*x,.32,.09)),.125*len,.079,rot-.44);
   leaf(c,dir.clone().multiplyScalar(.55).add(new V(0,-.31,-.07)),.138*len,.079,rot+.45)
 }
 foliage.add(makeDust(fol,fol,fv,true));
 return {rose,flower,update(t,h,clock,turn,dip,beat,density){
   const growth=sm(5.53,8.68,t),bud=sm(7.59,9.76,t),a=sm(9.99,13.54,t),fly=h<0?0:sm(0,2.35,h);
   rose.visible=growth>0&&fly<1;if(!rose.visible)return;
   const size=(.03+.97*bud)*(.57+.335*sm(10.27,12.91,t)+.067*beat);
   foliage.scale.set(1,growth*1.035,1);foliage.rotation.y=turn;
   flower.position.set(0,2.72*growth,0);flower.rotation.order='YXZ';flower.rotation.y=turn*.59;
   flower.rotation.x=.28+.88*a-.29*sm(12.4,16.34,t)+.03*sin(clock*.78)+dip;flower.rotation.z=-.128+.036*sin(clock*.49)+turn*.27;
   flower.scale.setScalar(size*(1+.011*sin(clock*1.3)));
   flower.visible=bud>0;uni.bloom.value=a;uni.fly.value=fly;uni.time.value=clock;uni.pulse.value=beat;
   uni.silk.value=sm(12.18,16.23,t)*(1.-sm(0,.68,h));dots.visible=uni.silk.value>.01;filler.visible=uni.silk.value>.7;uni.pixel.value=density;uni.budSize.value=bud;
   const detail=sm(13.06,14.95,t)*(1.-sm(.0,.84,h))*sm(0.,.82,performance.now()*.001-texTime);
   mu.detailMix.value=detail;macro.visible=detail>.002;flower.visible=bud>0&&detail<.999;
   if(macro.visible){
     macro.position.set(-.035,2.99+.04*sin(clock*.75),.54);
     macro.rotation.set(-.048+dip*.7+.046*sin(clock*.47),.04+turn*.41,-.029+.03*sin(clock*.36));
     macro.scale.setScalar(1.015+.008*sin(clock*1.15)+beat*.071);
     flower.scale.multiplyScalar(1.-.20*detail);
   }
 }};
};
