// The whale is a loft along an articulated spine. The skin, its thousands of
// stars, the flukes and the brush of spray share the same world-space pose.
window.starWhale=function(T,scene,U,faces){
 const {sin,cos,sqrt,pow,abs,max,min,PI}=Math,TAU=2*PI;
 let seed=9320641;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function ease(a,b,x){let f=max(0,min(1,(x-a)/(b-a)));return f*f*(3-2*f)}
 const group=new T.Group();group.name='星鲸之约';scene.add(group);
 const uniform={...U,heading:{value:0},bouquet:{value:new T.Matrix4()},whalePose:{value:new T.Vector4()},whaleScale:{value:1},thin:{value:1},quiet:{value:1}};
 // Stations from the tip of the rostrum to the tail stock.
 const sections=[[0,.033,.042,.025],[.009,.091,.122,.023],[.036,.159,.229,.023],[.075,.228,.291,.024],[.145,.321,.36,.032],[.24,.422,.423,.046],[.33,.468,.439,.048],[.42,.462,.415,.047],[.51,.411,.374,.045],[.63,.32,.304,.036],[.72,.234,.224,.017],[.83,.149,.135,-.004],[.93,.096,.084,-.018],[1,.071,.055,-.02]];
 function value(u,k){
   let i=0;while(i<sections.length-2&&u>sections[i+1][0])i++;
   const a=sections[max(0,i-1)],b=sections[i],c=sections[i+1],d=sections[min(sections.length-1,i+2)];
   const dx=c[0]-b[0],w=(u-b[0])/dx;
   const m=dx*(c[k]-a[k])/(c[0]-a[0]),n=dx*(d[k]-b[k])/(d[0]-b[0]);
   return b[k]+(c[k]-b[k])*(3-2*w)*w*w+w*(1-w)*((1-w)*m-w*n)
 }
 const coords=[],tags=[],tri=[],ds=[],dv=[];
 function patch(n,m,kind,model){
  let base=coords.length/3;
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const u=i/n,v=j/m;
    let [x,y,z,sp]=model(u,v);coords.push(x,y,z);tags.push(sp,v,kind,u);
    // Deform tangents along with the surface, so grazing light can move
    // continuously across the body without revealing the triangulation.
    const du=.00064,lt=model(max(0,u-du),v),rt=model(min(1,u+du),v),b=model(u,v-du),e=model(u,v+du);
    for(let k=0;k<4;k++)ds.push((rt[k]-lt[k])/(min(1,u+du)-max(0,u-du)));
    for(let k=0;k<3;k++)dv.push((e[k]-b[k])/(2*du));
    if(i<n&&j<m){let a=base+i*(m+1)+j;tri.push(a,a+m+1,a+1,a+1,a+m+1,a+m+2)}
  }
 }
 function trunk(u,v){
   let a=v*TAU,rt=1.206*value(u,1),rz=1.195*value(u,2),y=cos(a),z=sin(a);
   const chin=ease(.0,.018,u)*(1-ease(.15,.33,u));
   const rise=.016*chin*max(0,cos(24*a+u*60))**8*max(0,cos(199*u))**6;
   return [2.12-4.02*u,value(u,3)+y*(rt+rise)*(1-.16*y*chin),z*(rz+rise),u]
 }
 patch(146,64,0,trunk);
 // Long tapering, scalloped pectoral fins; sweep changes with the roll.
 for(let side of [-1,1]){
  patch(58,16,1,(u,v)=>{
    const theta=TAU*v;
    const width=(.163+.064*sin(u*PI*1.35))*pow(max(.001,1-u**2.75),.66);
    const lead=width*cos(theta)+max(0,cos(theta))*(.013*sin(57*u)+.005*sin(103*u))*sin(PI*u);
    return [.84-1.06*u-.21*u*u+lead,-.064-.67*u+.15*sin(PI*u)+.045*sin(theta)*(1-u)+lead*.27,
     side*(.297+1.27*u-.24*u*u+.087*sin(PI*u)+lead*.42),.324+.032*u]
  });
  // The notch between the lobes is an actual cut in the outline.
  patch(56,16,2,(u,v)=>{
    const a=v*TAU,th=(.054+.044*Math.exp(-10*u))*(1-u**1.56);
    const lead=-1.57-.77*u+.49*u*u-.58*pow(u,3.);
    const trail=-2.167-.16*u-.109*u*u-.081*(1-ease(0,.19,u));
    return [lead+(trail-lead)*(.5-.5*cos(a)),-.034+.106*sin(PI*u)+th*sin(a)+.082*u**3,
     side*(u*.97),.936+.059*(.5-.5*cos(a))+.025*ease(0,.24,u)]
  })
 }
 patch(22,12,3,(u,v)=>[-.544-.28*u+(.269-.264*u)*cos(v*TAU),.24+.21*u-.02*sin(PI*u),.047*sin(v*TAU)*(1-u),.655]);
 for(const side of [1,-1]){
  let p=trunk(.219,side>0?.266:.734);
  patch(18,30,4,(u,v)=>[p[0]+.024*cos(v*TAU)*sin(u*PI),p[1]+.017*cos(u*PI),p[2]+side*(.004+.019*sin(v*TAU)*sin(u*PI)),.219])
 }
 const geo=new T.BufferGeometry();
 const attr=(g,name,a,k)=>g.setAttribute(name,new T.Float32BufferAttribute(a,k));
 attr(geo,'position',coords,3);attr(geo,'code',tags,4);attr(geo,'ds',ds,4);attr(geo,'dv',dv,3);geo.setIndex(tri);
 const common=`
 uniform float descent,secret,heading,act,tick,whaleScale,thin,quiet;
 uniform vec4 whalePose;
 attribute vec4 code;
 vec2 rot(vec2 p,float a){float s=sin(a),c=cos(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
 // A stroke travels down the spine. The flukes pivot at the peduncle,
 // and the two pectorals scull with a phase offset as the whale banks.
 vec3 travel(vec3 p,vec4 tag,float h,vec4 pose,float course){
   float u=tag.x,fin=tag.w;
   float clock=h*mix(.43,1.,quiet);
   float phase=clock*2.18+.21*sin(clock*.84);
   float flex=smoothstep(.27,1.,u),wave=phase-4.64*u;
   if(tag.z>.5&&tag.z<1.5){
     float side=sign(p.z);
     float sweep=clock*1.49-.63*side;
     p.y+=fin*(.36*sin(sweep)-.034);
     p.z+=side*fin*.092*sin(sweep);
     p.x+=fin*.164*cos(sweep+.27);
   }
   float tuck=smoothstep(.46,4.2,descent);
   if(tag.z>.5&&tag.z<1.5){
     p.z*=1.-.63*fin*tuck;p.x-=.63*fin*tuck;p.y+=.29*fin*tuck;
   }
   float stroke=.54*sin(wave)*(1.-.79*tuck);
   float a=phase-4.64;
   if(tag.z>1.5&&tag.z<2.5){
     p.xy=rot(p.xy+vec2(1.82,0.),.37*cos(a-.62))-vec2(1.82,0.);
   }
   p.y+=flex*stroke-.062*sin(phase-1.42)*(.55-u);
   p.x+=.18*flex*flex*abs(sin(wave));
   p.z+=.21*flex*sin(clock*1.29-3.*u);
   float roll=.26+.22*sin(.97*clock-1.14*u)+.29*flex;
   p.yz=rot(p.yz,-roll);
   p.xy=rot(p.xy,pose.w);
   p.xz=rot(p.xz,course);
   return pose.xyz+p*whaleScale;
 }
 vec3 deform(vec3 p,vec4 tag){
   vec3 worldPoint=vec3(0.);
   if(secret>=0.){
     worldPoint=travel(p,tag,secret,whalePose,heading);
   }else{
   float u=tag.x,fin=tag.w;
   float swing=quiet*sin(act*1.55-u*3.21);
   float flex=smoothstep(.34,1.,u);
   if(tag.z>.5&&tag.z<1.5){
     float kick=.28*sin(act*1.37+.52*sign(p.z))-.08;
     p.y+=quiet*fin*kick+(.75-.32*smoothstep(7.69,9.63,act))*fin*step(0.,p.z);
     p.x+=fin*quiet*.14*sin(act*1.61+.5);
   }
   p.y+=flex*(-.32+.38*swing)-1.21*(u-.415)*(u-.415);
   p.z+=.154*flex*quiet*cos(1.37*act-u*3.54);
   float roll=.31+.14*quiet*sin(1.71*act+u*4.)+.44*flex;
   p.yz=rot(p.yz,-roll);
   p.xz=rot(p.xz,.13+.22*quiet*sin((act-6.)*.88));
   p.xy=rot(p.xy,whalePose.w);
   worldPoint=whalePose.xyz+p*whaleScale;
   }
   return worldPoint;
 }
 vec3 swim(vec3 p){return deform(p,code);}
 float cut(float u){return 9.99+.94*(1.-u);}
 `;
 const skin=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:uniform,side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true,extensions:{derivatives:true},
  vertexShader:common+`varying vec3 w,nn;varying vec4 st;
  attribute vec4 ds;attribute vec3 dv;
  void main(){
   st=code;w=swim(position);
   vec3 U=deform(position+.0008*ds.xyz,code+.0008*vec4(ds.w,0.,0.,1.))-w;
   vec3 V=swim(position+.0008*dv)-w;
   nn=normalize(cross(U,V)+vec3(1.e-12));
   gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }`,
  fragmentShader:`
  uniform float act,tick,secret,descent;uniform sampler2D tex,sky;varying vec3 w,nn;varying vec4 st;
  void main(){
   float meniscus=smoothstep(-.068,.028,w.y);
   float viewBelow=smoothstep(3.16,3.84,descent);
   float transmission=mix(meniscus,1.,viewBelow);
   if(transmission<.002)discard;
   float u=st.x,a=st.y*6.283185,kind=st.z;
   float sc=st.w;
   float grain=texture2D(tex,vec2(u*2.6,st.y*2.31+u*.52)).r;
   float tear=smoothstep(9.99,10.57,act-.94*(1.-u)+.19*(grain-.5));
   if(secret>=0.)tear=1.-smoothstep(1.16+.66*u,1.93+.56*u,secret+.24*(grain-.5));
   tear=max(tear,smoothstep(4.96+1.65*u,6.45+1.82*u,descent+.59*grain));
   if(tear>.96)discard;
   vec3 V=normalize(cameraPosition-w),N=normalize(nn);
   if(dot(N,V)<0.)N=-N;
   float edge=pow(max(0.,1.-abs(dot(N,V))),2.29);
   float belly=.5-.5*cos(a);
   float gas=texture2D(tex,vec2(sc*.21+.002*tick,st.y*.11)).r;
   float mask=kind<.5?u:sc;
   vec2 q=vec2(mask*.64+.125,.725+.085*cos(a)+.032*sin(mask*13.+a)+.032*gas);
   float galaxy=max(0.,dot(texture2D(sky,q).rgb,vec3(.26,.55,.19))-.35);
   float folds=texture2D(tex,q*.32).r;
   float tide=.5+.5*sin(17.*mask+3.*sin(a)+gas*3.-act*.47);
   vec3 base=mix(vec3(.006,.028,.116),vec3(.064,.19,.36),.31*gas+.19*tide+.19*grain);
   float lane=cos(a+u*1.74+.31*folds+.11*sin(19.*mask)+.095*gas);
   float fog=exp(-4.7*abs(lane-.38+.13*grain));
   vec3 colors=mix(vec3(.12,.52,1.),vec3(.88,.25,.54),.49+.46*sin(15.*mask+3.*a-.3*tick));
   base+=colors*(.084*folds+fog*(.28*gas+.65*galaxy))+.92*vec3(.53,.89,1.)*pow(galaxy,1.78);
   vec3 rim=mix(vec3(.4,.73,1.),vec3(1.,.82,.95),.33+.32*sin(u*8.+a+act*.74));
   base+=.077*vec3(.47,.34,.77)*tide*tide;
   if(kind<.5){
    float jawShape=cos(a)-.066+.134*sin(15.*u-.25)+.022*sin(42.*u);
    float throat=smoothstep(.012,.28,-jawShape)*(1.-smoothstep(.30,.605,u));
    float pleat=48.*a+8.*u+7.*sin(a)*u+2.7*cos(a)*sin(u*10.);
    float groove=pow(.5+.5*cos(pleat),6.);
    float mouth=(1.-smoothstep(.16,.224,u));
    base+=throat*(vec3(.155,.249,.335)+groove*vec3(.146,.17,.22)+.046*sin(pleat));
    base*=1.-mouth*.84*(1.-smoothstep(.017,.045,abs(jawShape)));
    base+=vec3(.38,.78,.91)*mouth*exp(-abs(jawShape+.052)*63.);
    float eye=length(vec2((u-.219)*5.03,(abs(st.y-.5)-.234)*3.3));
    base*=.11+.89*smoothstep(.025,.062,eye);
    base+=.22*rim*exp(-abs(.038-eye)*190.);
   }else{
    base+=rim*(.012+.16*pow(abs(cos(a)),6.)+.072*sin(sc*3.));
    
   }
   float mist=texture2D(tex,vec2(.17*u+.06*st.y,.055*st.y+.002*act)).r;
   float stardust=pow(.5+.5*cos(11.*a-14.*u+.83*sin(3.*a+mist)+.33*grain),7.);
   float cloud=exp(-11.*abs(cos(a+1.38*u+.065*mist)-.26));
   if(kind<.5){
    base+=mix(vec3(.08,.51,.9),vec3(1.,.37,.49),.5+.5*sin(u*17.+a*4.))*(stardust*grain*.49+cloud*mist*.61);
    base+=rim*.12*exp(-abs(cos(a)+.03)*14.);
   }else if(kind<2.5){
    base+=pow(.5+.5*sin(54.*cos(a)+sc*3.),8.)*(.08+.16*sc)*rim;
   }
   vec3 moon=normalize(vec3(-.49,.64,.43));
   vec3 bounce=normalize(vec3(.32,-.73,-.46));
   vec3 R=reflect(-V,N);
   base*=.77+.35*max(0.,dot(N,moon));
   base+=vec3(.78,.47,.28)*max(0.,dot(N,bounce))*.33;
   base+=vec3(.46,.82,1.)*(.4+.54*grain)*(pow(max(0.,dot(R,moon)),31.)+.23*pow(max(0.,dot(R,moon)),6.));
   base+=rim*(1.05*edge+.59*tear);
   if(kind>.5&&kind<1.5){
    base+=exp(-sc*11.)*(vec3(.071,.12,.16)+.042*rim);
   }
   if(kind>3.5){
    // Onyx cornea with an amber iris, reflected skylight and a catchlight.
    float pupil=1.-smoothstep(.63,.82,abs(dot(N,V)));
    base=vec3(.004,.019,.039)+vec3(1.,.55,.16)*pupil*(1.-edge)*.76;
    base+=vec3(.72,.86,1.)*pow(max(0.,dot(R,moon)),6.)*1.5+vec3(.2,.47,.79)*edge;
   }
   base+=.27*vec3(.97,.5,.76)*exp(-abs(w.y)*4.);
   base=mix(base,base*vec3(.38,.82,.94)+vec3(.01,.09,.15),(1.-meniscus)*(1.-viewBelow));
   gl_FragColor=vec4(base,(.96+.04*edge)*(1.-tear)*transmission);
  }`
 }));
 skin.frustumCulled=false;skin.renderOrder=2;group.add(skin);

 // Sample the actual triangles, stratified by area. Use the same deformation
 // for both passes, so light traces stay attached even to the moving fins.
 const cdf=[];let area=0;
 const point=k=>new T.Vector3().fromArray(coords,tri[k]*3);
 for(let i=0;i<tri.length;i+=3){
   let p=point(i),b=point(i+1).sub(p),c=point(i+2).sub(p);
   area+=b.cross(c).length();cdf.push(area)
 }
 const dots=[],mark=[],noise=[],where=[];
 const lanes=faces.slice().sort((a,b)=>a[0]-b[0]);
 for(let i=0;i<62200;i++){
   let target=random()*area,lo=0,hi=cdf.length-1;
   while(lo<hi){let j=(lo+hi)>>1;if(target>cdf[j])lo=j+1;else hi=j;}
   const a=tri[3*lo],b=tri[3*lo+1],c=tri[3*lo+2],u=sqrt(random()),v=random();
   function at(arr,n,k){return arr[a*n+k]*(1-u)+arr[b*n+k]*(u-u*v)+arr[c*n+k]*v*u}
   let edge=random(),fluff=.006+.15*edge**14;
   for(let k=0;k<3;k++)dots.push(at(coords,3,k)+fluff*(random()-.5));
   for(let k=0;k<4;k++)mark.push(at(tags,4,k));
   let lane=i%13,d=lanes[lane];
   noise.push(random(),random(),edge,random());where.push(d[0],d[1],d[2],lane)
 }
 let spots=new T.BufferGeometry();
 attr(spots,'position',dots,3);attr(spots,'code',mark,4);attr(spots,'grain',noise,4);attr(spots,'goal',where,4);
 const fragment=`
  varying vec3 hue;varying vec2 sparkle;
  void main(){
   vec2 st=abs(gl_PointCoord*2.-1.);
   float d=dot(st,st);
   float z=exp(-4.6*d)+.137*exp(-2.4*d);
   if(sparkle.y>.5)z=1.34*exp(-92.*d)+.21*exp(-5.2*d)+exp(-min(st.x,st.y)*51.)*pow(1.-max(st.x,st.y),2.);
   gl_FragColor=vec4(hue,sparkle.x*z);
  }`;
 const motes=new T.Points(spots,new T.ShaderMaterial({
   uniforms:uniform,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:common+`
   attribute vec4 grain,goal;uniform mat4 bouquet;uniform vec2 screen;varying vec3 hue;varying vec2 sparkle;
   void main(){
     float t=act,phase=grain.x*6.283,amp=grain.y;
     float magic=.5+.5*sin(tick*(1.8+amp*1.7)+phase);
     float u=code.x;
     vec3 w=swim(position);
     float stars=step(.996,grain.w),br=.185+.635*pow(amp,4.);
     float sz=.86+grain.w*1.66+stars*15.;
     hue=mix(vec3(.28,.67,1.),vec3(1.,.88,1.),grain.y);
     hue=mix(hue,vec3(1.,.65,.47),.76*smoothstep(.64,.98,u));
     if(code.z>1.5)hue+=.04;
     if(code.z>.5)br*=.79;
     if(abs(u-.219)<.016&&abs(abs(code.y-.5)-.234)<.022)br*=.12;
     if(grain.z>.977)hue=mix(hue,vec3(1.,.59,.26),.81);
     float streak=pow(.5+.5*cos(28.*code.y+5.*u+4.7*sin(u*4.31)-t*1.2),6.);
     br*=.65+.77*magic+.64*streak;
     if(secret>=0.){
       float transit=smoothstep(.06+.31*amp,1.56+.59*u+.36*grain.z,secret);
       float plume=sin(3.14159*transit);
       float arm=goal.w*2.39996+phase*.116+transit*5.9;
       float r=.068+.41*grain.z;
       vec3 bud=goal.xyz+r*vec3(cos(phase),sin(phase),2.*amp-1.);
       vec3 source=(bouquet*vec4(bud,1.)).xyz;
       vec3 arc=vec3(cos(arm),.53+sin(arm),sin(arm*.97))*(.64+.42*amp);
       w=mix(source,w,transit)+plume*arc;
       vec3 rose=mix(vec3(.3,.61,1.),vec3(1.,.36,.62),.51+.49*cos(2.3*goal.w));
       hue=mix(rose,hue,transit)+plume*vec3(.15,.08,.04);
       br*=smoothstep(.04,.69,secret)*(.23+.71*transit+.48*plume);
       if(descent>=0.){
         float drop=descent-4.73-1.6*u-.67*amp;
         float dissolve=smoothstep(-.42,2.36,drop);
         float spray=sin(dissolve*3.14159);
         float seed=grain.w*6.283+phase;
         vec2 land=rot(vec2(3.91-8.*u+1.32*cos(seed),sin(seed)*1.36),heading);
         vec3 home=vec3(whalePose.x+land.x,.15+.24*amp,whalePose.z+land.y);
         w=mix(w,home,dissolve)+spray*vec3(.65*cos(seed),1.53*amp,.72*sin(seed));
         float up=max(0.,drop-1.86);
         w.y+=up*(.19+1.94*pow(amp,4.));
         w.xz+=up*.32*vec2(sin(seed+.36*up),cos(phase));
         hue=mix(hue,mix(vec3(.12,.94,1.),vec3(1.,.56,.19),grain.x),dissolve);
         br*=(1.+.52*spray)*(1.-smoothstep(1.5,4.68,drop));
       }
       br*=mix(smoothstep(-.06,.03,w.y),1.,smoothstep(3.19,3.84,descent));
       if(stars>.5)br*=2.24;
       vec4 cam=viewMatrix*vec4(w,1.);
       gl_Position=projectionMatrix*cam;
       gl_PointSize=clamp(sz*min(screen.x*1.33,screen.y)/600.*8.9/max(2.,-cam.z)*thin,1.,57.);
       sparkle=vec2(br,stars);
       return;
     }
     float life=t-cut(u)-.41*grain.x;
     float lift=smoothstep(-.23,.55,life);
     float lane=goal.w;
     float rank=(lane-6.)/6.;
     float delay=.16*sin(lane*4.34)+.68*grain.y+.135*grain.z;
     float free=smoothstep(-.07,.93,life);
     float stepper=clamp((t-10.04-delay)/3.14,0.,1.);
     float trail=sin(3.14159*stepper);
     vec3 scatter=vec3(cos(phase),grain.z-.3,sin(phase))*(.18+grain.w*.59);
     float phi=rank*1.45+1.41*stepper;
     float spread=1.28-.58*trail;
     float y=mix(3.95+.68*sin(lane*5.7),.2+.12*sin(lane),trail);
     vec3 rain=vec3(rank*spread+.27*sin(lane*2.72+stepper*3.),max(.21,y),.57*cos(lane*1.3)+.78*sin(phi));
     float rise=smoothstep(.44,.99,stepper);
     rain.y+=rise*.16;
     float arc=phase*.12+stepper*10.+lane*2.4;
     vec3 ribbon=vec3(cos(arc),.6*sin(arc),sin(arc));
     rain=mix(rain,goal.xyz,rise)+ribbon*(.49*trail+.29*rise);
     rain.y+=.82*rise*(1.-rise);
     float wide=.033+.092*grain.z+.28*pow(grain.w,10.);
     rain+=vec3(cos(phase),sin(phase),2.*grain.z-1.)*wide;
     w=mix(w+lift*scatter,rain,free);
     float twirl=sin(3.14159*free);
     w.y+=twirl*(.63+.43*amp);
     w.x+=twirl*(.69*rank+.15*cos(4.*phase));
     float fade=1.-smoothstep(.81,1.,stepper);
     vec3 color=mix(vec3(.28,.68,1.),vec3(1.,.36,.59),.5+.5*cos(2.3*lane));
     if(mod(lane,3.)<.8)color=vec3(1.,.71,.31);
     hue=mix(hue,color,lift);
     br*=1.+.62*twirl-.56*free;
     sz*=1.+.57*free;
     br*=step(.0,w.y)*fade*(1.-.56*smoothstep(.98,1.,grain.z));
     if(stars>.5)br*=1.9;
     vec4 cam=viewMatrix*vec4(w,1.);
     gl_Position=projectionMatrix*cam;
     gl_PointSize=clamp(sz*min(screen.x*1.33,screen.y)/648.*7.8/max(2.,-cam.z)*thin,1.,57.);
     sparkle=vec2(br,stars);
   }`,fragmentShader:fragment
 }));
 motes.frustumCulled=false;motes.renderOrder=6;group.add(motes);
 // Cold spray led by the head; a second warmer burst follows the tail.
 const seeds=[];for(let i=0;i<24700;i++)seeds.push(random(),random(),random());
 let sprays=new T.BufferGeometry();attr(sprays,'position',seeds,3);
 const jets=new T.Points(sprays,new T.ShaderMaterial({
    uniforms:uniform,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
    uniform float act,tick,whaleScale;uniform vec2 screen;
    varying vec3 hue;varying vec2 sparkle;
    void main(){
      float t=act,x=position.x,z=position.z,y=position.y;
      float a=6.283*x;
      float delay=.71*z+2.24*pow(z,3.);
      float age=t-5.5-delay;
      float f=max(age,0.),jet=pow(y,2.);
      float r=.37+.18*z+f*(.32+.88*jet+.26*sin(a*7.));
      float lift=f*(.99+2.09*jet+.61*cos(a*5.)+.62*z-1.81*f);
      vec3 p=whaleScale*vec3(-.21-.29*delay+r*cos(a),lift,.28+r*sin(a));
      float shine=.5+.5*sin(43.*z+tick*3.27);
      float star=step(.992,fract(y*17.));
      float energy=.13*smoothstep(.01,.13,lift)*(.55+.52*shine)*(1.-smoothstep(.52,2.04,f));
      hue=mix(vec3(.36,.68,1.),vec3(1.,.63,.41),z*z);
      if(t<5.53){
        float q=smoothstep(3.88,5.57,t),u=x*5.4-2.7;
        p=vec3(u-2.42*(1.-q),.018+.046*y, (.4+.47*cos(u))*sin(z*6.283)+.31*sin(1.71*u+t*3.9));
        energy=.066*q*(.34+.69*shine)*pow(1.-abs(u)/2.7,.32);
        hue=vec3(.14,.63,1.);
      }
      vec4 cam=viewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*cam;
      gl_PointSize=clamp((1.4+2.1*y+12.*star)*min(screen.x*1.34,screen.y)/720.*7.4/max(1.5,-cam.z),1.,45.);
      sparkle=vec2(energy,star);
    }`,fragmentShader:fragment
 }));
 jets.frustumCulled=false;jets.renderOrder=5;group.add(jets);
 // Bright droplets follow the fluke along three streamlines. Their lower ends
 // flare outward as they descend, then fade into the lake reflection.
 let tail=new T.BufferGeometry(),bits=[],which=[];
 for(let i=0;i<10300;i++){bits.push(random(),random(),random());which.push(.982,i%3,2,0)}
 attr(tail,'position',bits,3);attr(tail,'code',which,4);
 const wake=new T.Points(tail,new T.ShaderMaterial({
  uniforms:uniform,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:common+`
  uniform vec2 screen;varying vec3 hue;varying vec2 sparkle;
  void main(){
   vec3 anchor=swim(vec3(-2.14,.02,0.));
   float u=fract(position.x+.30*act);
   float v=position.y,phase=6.283*position.z;
   float r=pow(1.-u,.93)*(.74+.62*pow(v,4.))+.08;
   float a=code.y*2.094+u*4.5-act*1.36+.55*sin(phase)+2.41*pow(v,3.);
   vec3 base=vec3(-.82*whaleScale,0.,.04);
   vec3 p=mix(base,anchor,u);
   p.xz+=r*vec2(cos(a),sin(a))*whaleScale;
   p.y+=sin(phase)*r*.27;
   float energy=smoothstep(.03,.44,anchor.y)*(1.-smoothstep(9.53,10.62,act))*
       smoothstep(-.015,.12,p.y)*(.34+.49*v)*(.69+.31*sin(phase+tick*3.18));
   hue=mix(vec3(1.,.45,.22),vec3(1.,.82,.71),position.z);
   hue=mix(hue,vec3(.27,.63,1.),.78*smoothstep(.28,.96,u));
   float star=step(.992,v);
   vec4 cam=viewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*cam;
   gl_PointSize=clamp((1.14+2.08*v+16.*star)*min(screen.x*1.34,screen.y)/710.*8./max(1.5,-cam.z),1.,43.);
   sparkle=vec2(energy,star);
  }`,fragmentShader:fragment
 }));
 wake.frustumCulled=false;wake.renderOrder=5;group.add(wake);
 // Two bands of stardust orbit the animated spine. Depth testing hides the
 // far side of each spiral. Off-axis particles disperse into a softer halo.
 const threads=[],seams=[];
 for(let i=0;i<55100;i++){
   threads.push(random(),random(),random());
   seams.push(0,i%5,0,random())
 }
 const veilGeo=new T.BufferGeometry();attr(veilGeo,'position',threads,3);attr(veilGeo,'code',seams,4);
 const mantle=new T.Points(veilGeo,new T.ShaderMaterial({
   uniforms:uniform,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:common+`
   uniform vec2 screen;
   varying vec3 hue;varying vec2 sparkle;
   void main(){
    float t=act,k=code.y,s=code.w;
    float u=fract(position.x-.11*t);
    float phase=position.z*6.283,grain=position.y;
    float f=smoothstep(.0,.12,u)*(1.-smoothstep(.86,1.,u));
    float peel=secret>=0.?0.:smoothstep(9.8,11.26,t+.37*u);
    float twist=u*14.61-1.65*t+.43*sin(5.*u+1.4)+.45;
    float a=twist+k*.165+step(1.5,k)*2.51+step(2.5,k)*(3.8*u-.83*t);
    float locus=pow(grain,4.);
    float core=1.-smoothstep(.23,.40,grain);
    float envelope=.009+.17*grain*grain+.57*locus;
    float theta=a+.061*cos(u*15.+t+k*2.1)+sin(phase)*envelope;
    float r=.32+.49*pow(max(0.,sin(3.14*u)),.6)+.14*sin(u*6.8-1.)+.07*k+.073*cos(18.*u+k+1.4*t);
    r+=envelope*cos(phase)*(.14+grain)+.23*locus+.84*peel;
    float spine=clamp(u*1.28-.087,0.,1.);
    vec3 m=vec3(2.55-5.24*u,r*sin(theta),r*cos(theta));
    vec3 q=deform(m,vec4(spine,0.,0.,0.));
    q.y+=peel*(1.41*grain-.85);
    float glare=pow(.5+.5*sin(phase+tick*(1.6+2.*s)),4.);
    float live=secret>=0.?.83*smoothstep(1.45,2.72,secret):smoothstep(5.47,6.22,t)*(1.-smoothstep(10.18,11.66,t+.41*u));
    live*=1.-smoothstep(.36,5.83,descent);
    float sh=step(.993,s),halo=step(.95,grain);
    float size=(1.47+s*2.35+sh*(12.+18.*glare)+halo*13.+core*.3);
    float eddy=pow(.5+.5*cos(6.283*(u*2.+.46*t-k*.23)),3.);
    float light=live*f*smoothstep(.01,.25,q.y)*(.26+.57*glare+.43*eddy);
    light*=mix(.94,.135,halo)*(1.-.30*grain)*(1.+sh*3.);
    light*=mix(1.,(.51+.6*eddy)*(.79+.32*sin(27.*u+tick*3.)),core);
    light*=.40+.6*smoothstep(.17,.33,u);
    light*=mix(1.,.72,smoothstep(1.1,1.8,screen.x/screen.y));
    hue=mix(vec3(1.,.26,.19),vec3(1.,.81,.43),s);
    if(k>.5)hue=mix(vec3(.29,.56,1.),vec3(.43,1.,1.),s);
    if(k>1.5)hue=mix(vec3(.66,.25,1.),vec3(1.,.69,.86),s);
    if(k>2.5)hue=mix(vec3(.2,.63,1.),vec3(.81,1.,1.),s);
    vec4 cam=viewMatrix*vec4(q,1.);
    gl_Position=projectionMatrix*cam;
    gl_PointSize=clamp(size*min(screen.x*1.36,screen.y)/745.*7.3/max(3.,-cam.z)*thin,1.,62.);
    sparkle=vec2(light,sh);
   }`,fragmentShader:fragment
 }));
 mantle.frustumCulled=false;mantle.renderOrder=7;group.add(mantle);
 // Pearls of spray peel away from each moving pectoral and fluke, then
 // fall under gravity in world space, clear of the rotating animal.
 const drops=[],roots=[],fall=[];
 for(let j=0;j<dots.length/3;j++){
  if(mark[j*4+2]===1||mark[j*4+2]===2){
   if(random()>.50)continue;
   drops.push(dots[j*3],dots[j*3+1],dots[j*3+2]);
   roots.push(mark[j*4],mark[j*4+1],mark[j*4+2],mark[j*4+3]);
   fall.push(random(),random(),random());
  }
 }
 const runGeo=new T.BufferGeometry();
 attr(runGeo,'position',drops,3);attr(runGeo,'code',roots,4);attr(runGeo,'fall',fall,3);
 const runoff=new T.Points(runGeo,new T.ShaderMaterial({
   uniforms:uniform,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:common+`
    uniform vec2 screen;attribute vec3 fall;varying vec3 hue;varying vec2 sparkle;
    void main(){
     vec3 q=swim(position);
     float t=fract(fall.y+act*(.93+fall.z*.53));
     float angle=fall.x*6.283;
     q+=whaleScale*vec3((.24*cos(angle)-.24)*t,-(.97+.75*fall.x)*t*t,.31*t*sin(angle));
     float light=smoothstep(.03,.23,q.y)*(.44+.49*fall.z)*(1.-smoothstep(.12,1.,t))*
       (1.-smoothstep(7.31,10.34,act-.47*fall.x));
     vec4 cam=viewMatrix*vec4(q,1.);
     gl_Position=projectionMatrix*cam;
     gl_PointSize=clamp((1.1+2.6*fall.z)*min(screen.x*1.4,screen.y)/718.*8./max(3.,-cam.z),1.,14.);
     hue=mix(vec3(.39,.64,1.),vec3(1.,.86,.68),fall.x*t);
     sparkle=vec2(light,0.);
    }`,fragmentShader:fragment
 }));
 runoff.frustumCulled=false;runoff.renderOrder=6;group.add(runoff);
 // Reconstruct the recent fluke positions from the same trajectory, so the
 // wake bends through turns even if the frame rate changes or playback resumes.
 const history=Array.from({length:17},()=>new T.Vector4()),courses=new Float32Array(17);
 const traces=new T.BufferGeometry(),tracers=[];
 for(let i=0;i<17600;i++)tracers.push(random(),random(),random());
 attr(traces,'position',tracers,3);
 const current=new T.Points(traces,new T.ShaderMaterial({
   uniforms:{...uniform,history:{value:history},courses:{value:courses}},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:common+`
   uniform vec2 screen;
   uniform vec4 history[17];uniform float courses[17];
   varying vec3 hue;varying vec2 sparkle;
   void main(){
     float age=fract(position.x+secret/2.56);
     float b=position.y,r=position.z;
     float side=sign(b-.5);
     float sampleId=age*16.;
     int j=int(floor(sampleId));
     vec4 pose=mix(history[j],history[j+1],fract(sampleId));
     float course=mix(courses[j],courses[j+1],fract(sampleId));
     float spread=.032+.22*age+.29*r*r;
     float grain=fract(b*18.74+r*12.53);
     float angle=b*76.+r*8.+age*12.52;
     vec3 start=vec3(-2.26-.21*b,.041+.12*age,side*(.72+.21*r));
     vec3 q=travel(start,vec4(1.,0.,2.,1.),secret-2.56*age,pose,course);
     q+=vec3(cos(angle),sin(angle),sin(angle*1.13))*spread*(.47+3.8*age);
     q.y+=.84*age*age;
     float star=step(.987,grain);
     float pulse=.43+.55*pow(.5+.5*cos(angle+2.7*tick),2.);
     float light=smoothstep(2.06,2.75,secret-2.56*age)*(1.-smoothstep(.01,.99,age))*pulse;
     hue=mix(vec3(.18,.66,1.),vec3(1.,.49,.26),smoothstep(.26,.82,b));
     hue=mix(hue,vec3(.98,.88,1.),r*.64);
     vec4 cam=viewMatrix*vec4(q,1.);
     gl_Position=projectionMatrix*cam;
     gl_PointSize=clamp((1.05+grain*1.84+star*17.)*min(screen.x*1.4,screen.y)/710.*10.5/max(2.,-cam.z)*thin,1.,44.);
     sparkle=vec2((.43+1.19*star)*light*(1.-smoothstep(.0,1.15,descent)),star);
   }`,fragmentShader:fragment
 }));
 current.frustumCulled=false;current.renderOrder=5;group.add(current);
 return function update(t,aspect,budget,quiet,v,bouquet,voyage){
   group.visible=!!v||(t>=3.77&&t<15.25)||t<.001;
   if(!group.visible)return;
   const tall=1-ease(.53,1.42,aspect),size=1.46+.36*(1-tall);
   current.visible=!!v&&U.descent.value<1.16;
   if(v){
     uniform.whaleScale.value=v.scale;
     uniform.whalePose.value.set(v.x,v.y,v.z,v.pitch);
     uniform.bouquet.value.copy(bouquet);
     uniform.heading.value=v.heading;
     for(let i=0;i<17;i++){
       const old=voyage(max(0,U.secret.value-i*.16),tall,quiet);
       history[i].set(old.x,old.y,old.z,old.pitch);courses[i]=old.heading;
     }
     skin.visible=U.descent.value<8.5;motes.visible=U.descent.value<11.9;mantle.visible=U.descent.value<5.96;
     runoff.visible=jets.visible=wake.visible=false;
   }else{
   let q=(t-5.53)/4.34;
   // A rising arc ending in a slow roll; the flukes clear the surface last.
   let arc=1-(1-min(1,max(0,q)))**2;
   let pitch=1.14-(.91-.79*tall)*ease(5.53,9.24,t)-.072*tall*ease(9.28,10.64,t)-(.11+.27*tall)*ease(9.1,11.6,t);
   let y=-1.875+(4.17+1.08*tall)*arc-.37*ease(9.43,11.49,t);
   let x=-1.23+(1.27+.13*tall)*arc+.06*ease(7.63,10.85,t);
   uniform.whaleScale.value=size;
   uniform.whalePose.value.set(x*size,y*size,size*(.6*sin(4.64*q)-.02),pitch);
   skin.visible=motes.visible=t>=5.46||t<.001;
   mantle.visible=t<.001||t>=5.46&&t<11.65;runoff.visible=t<.001||t>5.97&&t<10.6;
   jets.visible=t<10.89;wake.visible=t<.001||t>6.75&&t<10.65;
   }
   uniform.quiet.value=quiet?.38:1;
   let f=budget<.15?.53:budget<.48?.76:1;
   uniform.thin.value=1/sqrt(f);
   traces.setDrawRange(0,Math.ceil(f*tracers.length/3));
   veilGeo.setDrawRange(0,Math.ceil(f*threads.length/3));
   spots.setDrawRange(0,Math.ceil(f*dots.length/3));
 };
};
