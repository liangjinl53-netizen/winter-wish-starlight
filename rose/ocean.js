// The dive shares the same scene, camera, and waterline as the whale.
window.makeOcean=function(T,scene,U){
 const group=new T.Group();group.name='鲸落';group.visible=false;scene.add(group);
 const PI=Math.PI,TAU=2*PI,{sin,cos,pow}=Math;
 let seed=5270;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const V=T.Vector3;
 const uni={...U,age:{value:0}};
 function mesh(geometry,vert,frag,order=0,opts={}){
   const obj=new T.Mesh(geometry,new T.ShaderMaterial({uniforms:uni,vertexShader:vert,fragmentShader:frag,
      side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,...opts}));
   obj.frustumCulled=false;obj.renderOrder=order;group.add(obj);return obj;
 }
 const lib=`
  uniform float age;uniform sampler2D tex;
  float n(vec2 p){return texture2D(tex,p*.00390625).g;}
  float f(vec2 p){return .61*n(p)+.28*n(2.21*p.yx+21.6)+.11*n(5.23*p+63.7);}
  float sq(float x){return x*x;}
  vec3 rays(vec3 ray){
    vec3 sun=normalize(vec3(-.22,.78,-.32));
    float v=clamp(ray.y*.77+.38,0.,1.);
    float light=pow(max(0.,dot(ray,sun)),3.);
    vec2 caustic=ray.xz/max(.28,1.4+ray.y);
    float a=atan(caustic.x+.16,caustic.y+.21);
    float k=sin(a+.04*age)*.89+cos(2.*a+.048*age)*.22;
    float shafts=pow(f(vec2(22.*k,.49*age)),2.)+.42*pow(n(vec2(85.*k,.68*age)),3.);
    vec3 c=mix(vec3(.002,.012,.058),vec3(.006,.22,.39),v*v);
    c+=vec3(.0,.49,.57)*(.42+.73*light)*shafts*pow(v,.79);
    c+=light*vec3(.18,.51,.52);
    float spread=ray.x-.42*ray.z+.21*ray.y;
    float fan=spread/max(.38,1.4-ray.y);
    float shaft=pow(f(vec2(29.*fan+.6*sin(.37*age),.147*age)),2.);
    c+=vec3(.024,.48,.62)*pow(max(0.,1.-abs(ray.y-.53)*.6),3.)*(shaft+.094)*(.89+.21*cos(7.*fan));
    c+=vec3(.032,.21,.37)*pow(max(0.,ray.y+.19),1.36);
    c+=vec3(.06,.038,.17)*f(ray.xz*3.+age*.09)*max(.0,1.-v);
    float glaze=abs(f(caustic*38.+age*.33)-f(caustic*32.-age*.43));
    c+=vec3(.19,.35,.45)*pow(v,5.)*exp(-12.*glaze);
    return c;
  }
 `;
 mesh(new T.SphereGeometry(100,44,32),`
   varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,lib+`
   varying vec3 ray;
   void main(){
     vec3 d=normalize(ray);
     float wave=.065*sin(10.*d.x+.95*age)+.13*(f(d.xz*12.+age)-.5);
     float crest=1.88*(age-3.59)-d.y+wave;
     float wet=smoothstep(-.4,.41,crest);
     vec3 c=rays(d)+vec3(.25,.88,1.)*exp(-8.*abs(crest))*(.74+.68*f(d.xz*55.-age));
     gl_FragColor=vec4(c,wet);
   }`,-5,{side:T.BackSide,depthTest:false});
 const sand=mesh(new T.PlaneGeometry(78,78,100,100),`
   varying vec3 local;
   void main(){
    local=vec3(position.x,-.095,position.y);
    local.y+=.064*sin(1.35*position.y+.56*position.x)*cos(.55*position.x);
    local.y+=smoothstep(4.,14.,length(position.xy))*(.6+.7*sin(position.x*.64)*cos(position.y*.73));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
   }`,lib+`
   varying vec3 local;
   void main(){
    vec2 p=local.xz;
    float r=length(p),t=age*.52;
    vec2 q=p*.84+.72*sin(1.23*p.yx+vec2(t,-.74*t));
    float grain=n(p*56.),salt=f(p*3.);
    float foam=abs(f(q*2.72+t*.28)-f(q*2.2-t*.37));
    float rays=.16+.79*f(q*.82+.06*t);
    vec3 c=vec3(.004,.055,.13)+vec3(.022,.139,.172)*(grain+.72*salt)*rays;
    c+=vec3(.059,.36,.34)*exp(-21.*foam)*rays;
    float growth=age-5.92;
    float front=r-1.76*growth;
    c+=vec3(.16,.76,.71)*exp(-2.4*front*front)*exp(-r*.24)*(.4+.6*grain)*smoothstep(0.,1.,growth);
    c+=vec3(.62,.22,.2)*smoothstep(0.,2.,growth)*exp(-.29*r)*salt;
    c+=vec3(.24,.51,.59)*smoothstep(.81,.98,grain)*rays;
    float mist=smoothstep(5.7,20.,r);
    gl_FragColor=vec4(mix(c,vec3(.004,.085,.18),mist),smoothstep(3.55,4.51,age)*(1.-smoothstep(21.,32.,r)));
   }`,-2,{depthWrite:true});
 const reef=makeReef(T,group);
 function inst(g,seeds){
   const geo=new T.InstancedBufferGeometry();geo.index=g.index;geo.attributes={...g.attributes};
   geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));
   geo.instanceCount=seeds.length/4;return geo
 }
 const jellies=[0,.5,.42,.96, .17,.14,.84,.61, .47,.31,.15,.76, .73,.28,.66,.68];
 for(let i=0;i<45;i++)jellies.push(rand(),rand(),rand(),rand()*.69+.09);
 const jelly=`
   uniform float age;attribute vec4 seed;varying vec4 tint;varying vec2 st;
   float t;float push;
   vec3 place(vec3 p){
    float k=seed.w;
    float a=6.283*seed.x+t*(.12+.08*seed.z);
    float drift=1.48+8.62*seed.y;
    float u=age-6.25-2.72*seed.x-1.27*seed.z;
    float open=smoothstep(0.,1.82,u);
    float y=.07+(.97+5.67*seed.z+.36*sin(1.7*a)+.085*sin(1.98*t+42.*k))*smoothstep(.0,3.38,u);
    vec3 home=vec3(drift*sin(a),y,-drift*cos(a));
    vec3 c=mix(vec3(.18,1.,.97),vec3(1.,.39,.74),smoothstep(.14,.86,seed.z));
    if(seed.w>.88)c=vec3(1.,.66,.36);
    tint=vec4(c,open*(1.-smoothstep(10.,28.,length(cameraPosition-(modelMatrix*vec4(home,1.)).xyz))));
    p.xy=mat2(cos(.26*sin(a)),sin(.26*sin(a)),-sin(.26*sin(a)),cos(.26*sin(a)))*p.xy;
    return home+p*(.17+.69*k)*open;
   }`;
 mesh(inst(new T.PlaneGeometry(1,1,44,18),jellies),jelly+`
  varying float band;
  void main(){
   t=max(0.,age-6.);st=uv;
   float a=6.2831853*uv.x,theta=uv.y*1.83;
   push=sin(2.13*t+seed.x*25.6);
   band=cos(12.*a+.61*sin(theta*3.));
   float radius=sin(theta)*(.576+.06*push*uv.y+.025*band*uv.y);
   vec3 p=vec3(radius*cos(a),.50*cos(theta)*(1.-.12*push)+.031*band*uv.y,radius*sin(a));
   gl_Position=projectionMatrix*modelViewMatrix*vec4(place(p),1.);
  }`,`
  varying vec4 tint;varying vec2 st;varying float band;
  void main(){
    float trim=exp(-39.*(1.-st.y));
    float ridge=pow(.5+.5*band,8.);
    vec3 c=tint.rgb*(.66+.47*ridge)+vec3(.39,.6,.7)*(trim+.29*ridge);
    float lace=.246+.44*trim+.16*ridge+.31*pow(1.-st.y,3.);
    lace+=.071*pow(.5+.5*cos(151.*st.x+2.1*st.y),6.);
    c+=vec3(.35,.21,.36)*exp(-13.*abs(st.y-.75));
    gl_FragColor=vec4(c,lace*tint.w);
  }`,6,{blending:T.AdditiveBlending});
 const tendrils=[],corduv=[],cordIdx=[];
 for(let j=0;j<22;j++)for(let i=0;i<=19;i++){
   const a=tendrils.length/3;
   for(let side of [-1,1]){tendrils.push(j*2.39996,i/19,side);corduv.push(j/22,i/19)}
   if(i<19)cordIdx.push(a,a+1,a+2,a+2,a+1,a+3)
 }
 let cord=new T.BufferGeometry();
 cord.setAttribute('position',new T.Float32BufferAttribute(tendrils,3));cord.setIndex(cordIdx);
 mesh(inst(cord,jellies),jelly+`
   void main(){
    t=max(0.,age-6.);float a=position.x,u=position.y;
    float thin=step(10.,a);
    float length=mix(1.1,1.93,thin)+.49*sin(4.6*a);
    float r=mix(.13,.47,thin)*(1.-u*.51);
    float curl=4.*u+a+t*1.6;
    vec3 p=vec3(r*cos(a)+.073*sin(curl*2.),-.04-u*length,r*sin(a)+.061*cos(curl));
    p.x+=u*.31*sin(t+.65*seed.x+u*2.);
    p.z+=u*.22*sin(t*.83+u*4.);
    st=vec2(thin,u);
    vec4 view=modelViewMatrix*vec4(place(p),1.);
    view.x+=position.z*(1.-u*.91)*mix(.034+.015*sin(17.*u),.012,thin)*tint.w;
    gl_Position=projectionMatrix*view;
   }`,`
   varying vec4 tint;varying vec2 st;
   void main(){gl_FragColor=vec4(tint.rgb,tint.w*(.53-.33*st.y));}
   `,6,{blending:T.AdditiveBlending});
 // Different silhouettes from a shared loft. The caudal fin flexes with
 // the passing wave while the head stays on the tangent to the flight path.
 const body=[],marks=[],index=[];
 function patch(n,m,section,shape){
   const base=body.length/3;
   for(let j=0;j<=n;j++)for(let k=0;k<=m;k++){
     const u=j/n,v=k/m,a=body.length/3;
     body.push(...shape(u,v));marks.push(u,v,section);
     if(j<n&&k<m)index.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)
   }
 }
 patch(17,10,0,(u,v)=>{
   let r=pow(Math.max(0,sin(PI*pow(u,.77))),.79)*(.97-.45*u)+.054;
   return [.56-u,r*cos(v*TAU),r*sin(v*TAU)*.19]
 });
 patch(6,10,1,(u,v)=>{
   const w=v*2-1;
   return [-.346-.31*u-.18*u*w*w,w*(.063+.44*pow(u,.87)),.019*sin(6.*u+v)]
 });
 for(let sign of [1,-1]){
   patch(6,5,2,(u,v)=>[.153-.41*u-.31*v,sign*(.46-.33*u+.61*v*pow(sin(u*PI),.67)),0]);
   patch(4,4,3,(u,v)=>[.22-.33*v-.11*u,-.1-.22*v+.16*u,sign*(.106+.18*v*sin(u*PI))])
 }
 const hull=new T.BufferGeometry();hull.setAttribute('position',new T.Float32BufferAttribute(body,3));hull.setAttribute('part',new T.Float32BufferAttribute(marks,3));hull.setIndex(index);
 const school=[];
 for(let i=0;i<274;i++)school.push(i%9,rand(),rand(),rand());
 const fish=mesh(inst(hull,school),`
   uniform float age;
   attribute vec3 part;attribute vec4 seed;
   varying vec4 mat;varying vec4 attr;varying float flank;
   vec3 route(float t,float k,float b){
    float time=.31*t+3.7*k;
    float sz=1.62+mod(k*5.61,6.85);
    float v=t*(.265+.049*sin(k*7.)+.042*seed.w)*sign(cos(1.8*k));
    float angle=k*2.4+v+.62*sin(time*.61)+.46*sin(1.4*seed.z+time)+b*(.66+.11*cos(.52*t));
    float r=sz+1.01*sin(1.3*time+2.62*seed.w)+.49*cos(.88*t+b)+1.32*seed.z;
    float y=2.34+1.21*sin(1.4*k+.31*t)+.64*cos(time*1.43)+1.33*(seed.z-.5)+.38*cos(t*.74+seed.y*14.);
    float scatter=sin(.25*t+k)*sin(.51*t+.16*k)+.3;
    vec3 bank=vec3(.91*cos(time*.83)+.76*r*sin(angle),max(.45,y),r*cos(angle));
    bank+=scatter*vec3(.52*sin(seed.w*78.+.77*t),.39*sin(14.3*seed.w+.56*t),.64*cos(seed.z*35.+.26*t));
    return bank;
   }
   void main(){
     float k=seed.x,id=mod(k,4.),b=(seed.y-.5)*2.13;
     float start=age-6.06-.26*k-1.53*seed.z;
     float t=max(0.,start);
     vec3 center=route(t,k,b);
     vec3 front=normalize(route(t+.04,k,b)-center+vec3(.0001));
     vec3 side=normalize(cross(front,vec3(0.,1.,0.)));
     vec3 up=normalize(cross(side,front));
     float tilt=.29*sin(t*1.73+seed.w*15.2);
     vec3 p=position;
     float tall=id<.5?.14:id<1.5?.34:id<2.5?.255:.223;
     float size=id<.5?.228:id<1.5?.375:id<2.5?.346:.39;
     if(part.z>1.5&&part.z<2.5&&id>2.5){
       p.x-=part.y*part.y*.38;p.y*=1.15+.55*part.y;
       p.z+=.16*part.y*sin(7.*part.x+4.7*t+seed.y);
     }
     if(part.z>.5&&part.z<1.5&&id>2.5){
       p.x-=part.x*(.16+.29*abs(part.y-.5));
       p.y*=1.36+.27*cos(3.3*t+2.85*part.x);
       p.z+=.14*part.x*sin(4.31*t+part.y*9.);
     }
     if(part.z>.5&&part.z<1.5&&id>1.5&&id<2.5)p.x-=.23*part.x;
     p.y*=tall;
     if(part.z>.5&&part.z<1.5)p.y*=1.91;
     if(part.z>2.5)p.z+=.097*sin(11.*t+seed.w*27.)*part.y;
     p.z*=id<.5?.54:.83;
     p.z+=.11*pow(max(0.,.54-p.x),1.53)*sin(p.x*5.47+t*(8.+3.*seed.y)+seed.z*47.);
     vec3 q=p.x*front+p.y*(up+tilt*side)+p.z*(side-tilt*up);
     float life=smoothstep(0.,1.63,start);
     vec3 org=vec3(5.*(seed.y-.5),.26+.31*seed.z,(seed.w-.5)*2.);
     vec4 eye=modelViewMatrix*vec4(mix(org,center,life)+q*size*(.63+.87*seed.w)*life,1.);
     gl_Position=projectionMatrix*eye;
     mat=vec4(part,id);
     flank=sin(part.y*6.2832);
     attr=vec4(seed.y,seed.z,life*(1.-smoothstep(13.,26.,-eye.z))*smoothstep(1.92,3.93,-eye.z),.5+.5*sin(3.3*t+23.*seed.w+2.2*part.x));
   }`,`
    varying vec4 mat;varying vec4 attr;varying float flank;
    void main(){
     float u=mat.x,v=mat.y*6.2832,id=mat.w;
     float h=cos(v);
     float body=step(mat.z,.5);
     vec3 c=mix(vec3(.17,.68,1.),vec3(.74,.96,1.),attr.x);
     if(id>.5)c=mix(vec3(.96,.23,.09),vec3(1.,.72,.29),attr.x);
     if(id>1.5)c=mix(vec3(.12,.32,.87),vec3(.16,.95,.93),attr.y);
     if(id>2.5)c=mix(vec3(.86,.14,.44),vec3(1.,.68,.76),attr.x);
     if(body>.5){
       float line=pow(.5+.5*cos(22.*u+.72*h),5.);
       if(id>.5&&id<1.5)c=mix(c,vec3(.99,.95,.74),smoothstep(.3,.68,line));
       if(id>1.5&&id<2.5)c*=.49+.51*smoothstep(.19,.6,line);
       if(id>1.5&&id<2.5&&attr.x>.58){
         c=mix(vec3(.98,.72,.13),vec3(.024,.046,.14),smoothstep(.45,.55,.5+.5*cos(u*13.+.38*h)));
         c+=vec3(.95,.86,.75)*exp(-abs(u-.48+.04*h)*24.);
       }
       c*=.48+.38*abs(flank)+.24*h;
       c+=vec3(.37,.61,.81)*exp(-abs(h-.03)*8.)*(.19+.71*attr.w);
       float scales=.5+.5*cos(119.*u+2.6*cos(v*12.));
       c+=.14*scales*(.5+.5*cos(22.*v))*(.68+.32*attr.w);
       if(id>2.5)c=mix(c,vec3(.21,.39,.98),smoothstep(.28,1.,u)*.71);
       c+=.174*pow(max(0.,abs(flank)),5.)*attr.w;
       float eye=length(vec2((u-.154)*2.78,h-.16));
       c=mix(vec3(.014,.035,.09),c,smoothstep(.117,.161,eye));
       c+=.51*exp(-abs(eye-.175)*32.)+.88*exp(-58.*abs(eye-.054))*step(.19,h);
     }else{
       if(id>2.5)c=mix(vec3(.42,.27,.92),vec3(.98,.35,.58),.56+.44*cos(4.9*u));
       c+=.18*pow(.5+.5*cos(v*11.),6.);
       c+=.18*attr.w;
     }
     if(attr.z<.025)discard;
     float fog=smoothstep(6.,22.,gl_FragCoord.w>0.?1./gl_FragCoord.w:22.);
     gl_FragColor=vec4(mix(c,vec3(.025,.34,.54),fog*.84),attr.z*(.76+.24*body));
    }`,5,{depthWrite:true});
 // A second, finer layer of swaying anemones for the shallows.
 const grass=[],grassColor=[];
 for(let j=0;j<790;j++){
   const a=TAU*rand(),r=2.4+13.*rand(),x=cos(a)*r,z=sin(a)*r;
   const ink=rand(),scale=.12+.56*rand()**2;
   for(let k=0;k<10;k++){
     const theta=k*2.39996,wide=.14+.33*rand(),h=scale*(.52+.69*rand());
     for(let n=0;n<5;n++){
       const u=n*.25;
       grass.push(x+cos(theta)*wide*(.24+.89*u),-.085+u*h,z+sin(theta)*wide*(.24+.89*u));
       grassColor.push(ink,u,rand());
     }
   }
 }
 const field=new T.BufferGeometry();field.setAttribute('position',new T.Float32BufferAttribute(grass,3));field.setAttribute('bud',new T.Float32BufferAttribute(grassColor,3));
 const grassLights=new T.Points(field,new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    uniform float age;uniform vec2 screen;attribute vec3 bud;varying vec4 ink;
    void main(){
      float u=bud.y;
      vec3 p=position;
      float growth=smoothstep(6.96,8.89,age-length(position.xz)*.27);
      p.y*=growth;p.x+=u*u*.12*cos(p.x*.75+p.z+age);
      vec4 eye=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*eye;
      float mist=smoothstep(.9,3.,-eye.z)*(1.-smoothstep(11.,22.,-eye.z));
      gl_PointSize=clamp(screen.y*(.108-.058*u+.031*bud.z)/max(.6,-eye.z),1.,55.);
      vec3 c=mix(vec3(.026,.33,.39),mix(vec3(.12,.84,1.),vec3(1.,.23,.41),smoothstep(.37,.83,bud.x)),u*u);
      ink=vec4(c,mist*growth*(.47+.23*sin(14.*bud.z+2.*age)+.22*u));
    }`,
   fragmentShader:`varying vec4 ink;void main(){vec2 st=gl_PointCoord*2.-1.;float d=dot(st,st);gl_FragColor=vec4(ink.rgb,ink.a*(.49*exp(-3.5*d)+.85*exp(-15.*d)));}`}));
 grassLights.renderOrder=8;grassLights.frustumCulled=false;group.add(grassLights);
 const bits=[],flecks=[];
 for(let j=0;j<6750;j++){bits.push(rand(),rand(),rand());flecks.push(rand(),rand(),rand())}
 const dots=new T.BufferGeometry();
 dots.setAttribute('position',new T.Float32BufferAttribute(bits,3));dots.setAttribute('dust',new T.Float32BufferAttribute(flecks,3));
 const bubbles=new T.Points(dots,new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
     uniform float age;uniform vec2 screen;
     attribute vec3 dust;varying vec4 c;varying float kind;
     void main(){
       kind=step(.86,dust.y);
       float phase=position.x*6.283;
       float drift=fract(position.y+age*(.013+.031*dust.x+.136*kind));
       float radius=1.+15.*position.z;
       float arc=phase+age*.014+.055*sin(1.64*age+14.*position.y);
       vec3 p=vec3(radius*cos(arc),-.33+8.33*drift,radius*sin(arc));
       vec4 v=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*v;
       gl_PointSize=clamp((.016+.013*dust.x+kind*dust.z*.106)*screen.y/max(.53,-v.z),1.,47.);
       c=vec4(mix(vec3(.25,.85,1.),vec3(1.,.73,.4),dust.y*(1.-kind)),(.27+.34*sin(3.88*phase-2.4*age))*smoothstep(2.72,4.41,age)*smoothstep(.0,.12,drift)*(1.-smoothstep(.79,.99,drift))*smoothstep(.6,1.78,-v.z));
     }`,
   fragmentShader:`varying vec4 c;varying float kind;
    void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);float pearl=exp(-13.*abs(d-.59))*(.61-.45*p.y)+exp(-37.*dot(p+.44,p+.44));gl_FragColor=vec4(c.rgb,max(0.,c.w)*mix(exp(-4.6*d),pearl,kind));}`}));
 bubbles.frustumCulled=false;bubbles.renderOrder=9;group.add(bubbles);
 return (v,fall,clock,budget,screenHeight)=>{
   group.visible=fall>1.8&&!!v;
   if(!group.visible)return;
   group.position.set(v.x,0,v.z);group.rotation.y=-v.heading;
   uni.age.value=fall;
   sand.visible=fall>3.55;
   grassLights.visible=fall>7.5;
   fish.geometry.instanceCount=budget<.23?145:budget<.49?211:274;
   reef(fall,clock,budget,screenHeight);
 }
};
