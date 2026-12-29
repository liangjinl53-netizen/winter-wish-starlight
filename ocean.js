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
  vec3 rays(vec3 d){
    vec3 sun=normalize(vec3(-.39,.63,-.84));
    float facing=max(.0,dot(d,sun));
    float noon=smoothstep(-.18,.82,d.y);
    float h0=smoothstep(-.29,.96,d.y);
    float t=age*.164;
    float rim=pow(1.-max(0.,d.y),4.);
    float elevation=max(.0,d.y+.21);
    // Project the underside of the surface along the viewing ray.
    vec2 p=d.xz/max(.18,d.y+.2);
    vec2 wave=p*vec2(6.,9.);
    wave+=.38*vec2(sin(4.6*p.y+t),cos(6.*p.x-1.31*t));
    float a=f(wave+vec2(t,-1.83*t));
    float b=f(wave*2.92+vec2(-.54*t,1.83*t));
    float sky=.38+.62*a+.21*b;
    float caustic=exp(-13.*abs(a-b+.084));
    float shaft=pow(facing,5.);
    float source=pow(facing,34.)*sky;
    vec3 c=mix(vec3(.0018,.012,.036),vec3(.009,.147,.232),.37+.47*h0);
    c+=vec3(.005,.115,.174)*noon;
    c+=vec3(.017,.22,.30)*shaft*(.45+.53*h0);
    c+=vec3(.09,.37,.39)*source*(.57+.24*caustic);
    c+=vec3(.18,.43,.46)*pow(max(0.,d.y+.026),2.27)*(.14+.56*caustic+.44*pow(b,3.));
    // Refracted light shafts. Luminance varies across the cones, continuously
    // across the 360 degree wrap. Scattering fades into a deep blue penumbra.
    vec3 G=cross(d,sun);
    vec2 Q=vec2(G.y+.16*G.z,G.z-.43*G.x)/max(.27,length(G));
    vec2 s=vec2(Q.x+.45*Q.y,Q.y-.2*Q.x);
    float soft=f(8.*s+vec2(.41*t,-.71*t));
    float rippled=n(37.*s+vec2(-1.36*t,.91*t));
    float thin=n(105.*s+.25*vec2(t,sin(t)));
    float curtain=smoothstep(.24,.85,.68*soft+.222*rippled+.098*thin);
    c+=vec3(.143,.47,.52)*curtain*curtain*(.21+.79*shaft)*(.42+.53*noon);
    c+=vec3(.057,.124,.192)*pow(max(0.,.5+.5*d.x),3.)*(.26+.63*noon)*soft;
    // A second, lower fan of sunlight reaches the rock wall behind the fish.
    vec2 arc=normalize(d.xz+vec2(1.e-6));
    vec2 foot=arc*(1.-.49*d.y)+vec2(-.39,.28)*d.y;
    float gleam=f(foot*7.+vec2(-t*.35,.21*t))*.65+n(foot*47.+.62*t)*.23+.12*n(foot*117.+t);
    float windowLight=smoothstep(.22,.84,gleam)*(.23+.77*max(.0,dot(arc,vec2(-.48,-.877))));
    c+=vec3(.061,.277,.31)*windowLight*(.49+.51*smoothstep(-.39,.32,d.y))*(1.-smoothstep(.39,.91,d.y));
    c+=vec3(.011,.024,.043)*rim;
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
     float wet=smoothstep(-.37,.32,crest);
     vec3 c=rays(d)+vec3(.11,.43,.56)*exp(-7.*abs(crest))*(.74+.68*f(d.xz*55.-age));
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
    // Broad glacial sand bars, finer interference ripples, refracted daylight.
    vec2 p=local.xz;
    float r=length(p),t=age*.28;
    vec2 q=p*vec2(.89,1.17);
    float bank=f(q*.86);
    float grain=n(p*97.),silt=f(p*7.+bank*.91);
    float rake=q.y*1.23-.43*q.x+.24*sin(1.71*q.x+bank)+.65*bank+.085*f(2.61*p);
    float bedForm=smoothstep(.23,.71,bank)*(.54+.79*silt);
    float wash=1.-smoothstep(.59,1.84,fwidth(rake)*14.);
    float sand=pow(.5+.5*cos(22.*rake+.91*silt),1.7);
    float ridges=sin(22.*rake+.91*silt)*(.062+.108*bank)*bedForm*wash;
    vec2 k=q+.27*sin(1.66*q.yx+vec2(t,-.78*t));
    float net=abs(f(k*2.42+t*.23)-f(k*2.18-t*.31));
    float light=.08+1.41*pow(f(vec2(.73*k.x-.312*k.y,.37*k.y)+.074*t),2.);
    float aperture=exp(-.31*sq(k.x-.24*k.y-.61*sin(.54*t)));
    float textureWeight=.362+.56*silt+.21*grain+.127*mix(.44,sand,wash*bedForm)+ridges;
    vec3 c=mix(vec3(.016,.066,.086),vec3(.21,.37,.416),.39+.63*bank);
    c*=textureWeight*(.43+.65*light+.32*aperture);
    c+=vec3(.13,.38,.42)*exp(-25.*net)*light*(.43+.53*silt)*(.36+.73*aperture);
    c+=vec3(.19,.32,.36)*pow(grain,13.)*light*(.23+.68*bank);
    c+=vec3(.086,.093,.115)*smoothstep(.67,.91,silt);
    c*=.76+.24*smoothstep(0.,3.6,r);
    float growth=age-5.92;
    float front=r-1.76*growth;
    c+=vec3(.16,.65,.71)*exp(-2.4*front*front)*exp(-r*.24)*(.4+.6*grain)*smoothstep(0.,1.,growth);
    c+=vec3(.31,.115,.18)*smoothstep(0.,2.,growth)*exp(-.39*r)*bank;
    float mist=smoothstep(3.5,15.,r);
    gl_FragColor=vec4(mix(c,vec3(.012,.119,.174),mist),smoothstep(3.89,5.23,age)*(1.-smoothstep(21.,32.,r)));
   }`,-2,{depthWrite:true,extensions:{derivatives:true}});
 function inst(g,seeds){
   const geo=new T.InstancedBufferGeometry();geo.index=g.index;geo.attributes={...g.attributes};
   geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));
   geo.instanceCount=seeds.length/4;return geo
 }

 const reef=makeReef(T,group);
 // Small groups of shoreline stone, waving eelgrass and nacre.
 const lakeBed=(()=>{
  let seed=2271;
  const R=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const rocks=[],grit=[],leaves=[],stars=[],shells=[],halos=[];
  const TAU=2*Math.PI,{sin,cos,pow}=Math;
  function cluster(x,z,size,angle,k){
   const a=angle+R()*2.8,co=cos(a),si=sin(a);
   const stone=(dx,dz,s,h)=>(s<.18?grit:rocks).push(x+dx*co-dz*si,z+dz*co+dx*si,a+R(),s,h,.54+.37*R(),R(),R());
   stone(0,0,size,.46+.37*R());
   for(let i=0;i<4;i++){
    const dx=(i%2?-1:1)*size*(.48+.7*R()),dz=(R()-.5)*size*1.48;
    stone(dx,dz,(.22+R()*.46)*size,.38+.29*R())
   }
   for(let i=0;i<13;i++){
    const t=R()*TAU,r=size*(1.02+1.58*R());
    stone(r*cos(t),r*sin(t)*.74,.023+size*.165*R()**2,.45+.31*R())
   }
   halos.push(x,z,a,size*1.8,.7,.72,R(),0);
   const tuftX=x+size*.78*co,tuftZ=z+size*.78*si;
   const hue=R();
   for(let i=0;i<11;i++){
    const theta=i*2.399,wide=size*(.12+.35*R()),len=(.48+R())*(.28+size*.93);
    leaves.push(tuftX+wide*cos(theta),tuftZ+wide*sin(theta),theta,len,.013+.039*R(),.14+.55*R(),R(),hue)
   }
   // Leave gaps between outcrops. The shells face open water.
   const sign=R()<.5?1:-1;
   const ex=x-si*size*sign*1.28,ez=z+co*size*sign*1.28;
   if(k%3===0){
     const direction=R(),diameter=R(),fold=R(),tint=R();
     if((k*17)%20<11)shells.push(ex,ez,Math.atan2(ez,ex)+Math.PI*.5+2.62*(direction-.5),.115+.276*diameter,.74+.33*tint,fold,diameter,tint);
   }
   else if(k%3===1)stars.push(ex,ez,R()*TAU,.18+.235*R(),0,0,R(),R());
  }
  for(let j=0;j<142;j++){
   let a=j*2.39996+.27*R(),r=2.25+13*R();
   const s=(.22+.59*R()**1.5)*(.77+.34*R());
   cluster(cos(a)*r,sin(a)*r,s,a,j)
  }
  // Broken shelves, with lower, finer rubble on the side facing the basin.
  const ledges=[];
  for(let j=0;j<22;j++){
    const a=j*2.39996+.42*R(),r=j<7?3.44+1.02*R():10.35+3.05*R();
    const span=(.69+.65*R())*(j<7?.74:1.);
    const x=cos(a)*r,z=sin(a)*r,rot=a+Math.PI*.5+.9*(R()-.5);
    const count=4+Math.floor(4*R());
    for(let i=0;i<count;i++){
      const s=span*(i? .28+.47*R():1),l=span*(R()-.5)*2.84,d=.67*span*R();
      const b=x+sin(a)*l-d*cos(a),c=z-cos(a)*l-d*sin(a);
      (s>.53?ledges:rocks).push(b,c,rot+.38*R(),s,.24+.47*R(),.36+.48*R(),R(),R());
      halos.push(b,c,rot,s*1.84,.7,.71,R(),0);
    }
  }
  for(let j=0;j<ledges.length;j+=8){
    const [x,z,a,s]=ledges.slice(j,j+4);
    for(let k=0;k<13;k++){
      const u=R()*TAU,r=(.97+.74*R())*s,w=.042+R()**2*.129;
      const dx=cos(u)*r,dz=sin(u)*r*.71;
      const bx=x+cos(a)*dx-sin(a)*dz,bz=z+sin(a)*dx+cos(a)*dz;
      grit.push(bx,bz,a+R(),w,.38+.47*R(),.46+.54*R(),R(),R());
      if(k<2){
        const n=5+Math.floor(6*R());
        for(let l=0;l<n;l++){
          const t=2.4*l+.12*R(),f=.04+.16*R();
          leaves.push(bx+f*cos(t),bz+f*sin(t),t,(.19+.53*R())*s,.01+.016*R(),.3+.64*R(),R(),.52*R());
        }
      }
    }
  }
  const uniforms={age:{value:0},clock:{value:0},tex:U.tex};
  const items=[];
  const baseV=`
    attribute vec4 site,look;
    uniform float clock,age;
    varying vec3 P,tone;
    varying vec4 shape;
    varying float fade;
    float sand(vec2 p){
      return -.095+.064*sin(1.35*p.y+.56*p.x)*cos(.55*p.x)
            +smoothstep(4.,14.,length(p))*(.6+.7*sin(p.x*.64)*cos(p.y*.73));
    }
    vec2 spin(vec2 p,float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c)*p;}
    void finish(vec3 p,float alpha){
      P=p;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      float skim=1.-smoothstep(.81,1.69,cameraPosition.y);
      fade=alpha*smoothstep(.9+2.8*skim,2.7+4.2*skim,-mv.z)*(1.-smoothstep(11.,24.,-mv.z));
      fade*=smoothstep(4.45,6.65,age);
    }
  `;
  const baseF=`
    varying vec3 P,tone;varying vec4 shape;varying float fade;
    uniform sampler2D tex;uniform float clock;
    float grain(vec2 p){return texture2D(tex,p*.00390625).g;}
    float caustic(vec3 q){
     vec2 p=q.xz+vec2(.24,.46)*q.y;
     vec2 st=p*2.55+.68*sin(p.yx*3.23+.62*clock);
     float ripple=abs(grain(st+clock*.14)-grain(st.yx+4.9-clock*.22));
     vec2 light=p+vec2(.28,.49)*q.y;
     float beam=grain(light*.69+vec2(.092,.085)*clock);
     float sweep=smoothstep(.29,.84,grain(light*.26-.066*clock)+.22*beam);
     return (.42+.76*sweep+.19*beam)*(.77+.22*beam+.54*exp(-ripple*21.));
    }
    vec3 normalSurface(){
      vec3 n=normalize(cross(dFdx(P),dFdy(P))+vec3(1e-9));
      return n.y<0.?-n:n;
    }
  `;
  function patch(n,m,seed,vert,frag,order,write=true,kind=0){
   const pos=[],indices=[];
   for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const k=i*(m+1)+j;
    pos.push(i/n,j/m,kind);
    if(i*j)indices.push(k-m-2,k-1,k,k-m-2,k,k-m-1)
   }
   const g=new T.InstancedBufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);
   const data=new T.InstancedInterleavedBuffer(new Float32Array(seed),8);
   for(const [name,offset] of [['site',0],['look',4]])g.setAttribute(name,new T.InterleavedBufferAttribute(data,4,offset));
   const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:write,forceSinglePass:true,uniforms,
     vertexShader:baseV+vert,fragmentShader:baseF+frag});
   const obj=new T.Mesh(g,mat);obj.renderOrder=order;obj.frustumCulled=false;obj.visible=false;group.add(obj);
   items.push([obj,seed.length/8,seed===grit||seed===leaves?1:seed===rocks?.45:0]);return mat;
  }
  // Two underwater escarpments with separate light falloff and long drifting shafts.
  patch(612,7,[1,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0],`
    uniform sampler2D tex;
    float bedNoise(vec2 p){return texture2D(tex,p*.00390625).g;}
    void main(){
      float a=position.x*6.2831853,s=position.y,k=site.x;
      vec2 d=vec2(cos(a),sin(a)),st=d*7.4+k*41.75;
      float ledge=bedNoise(st*.48)*.56+bedNoise(st*1.1)*.3+bedNoise(st*2.6)*.14;
      float spurs=.88*bedNoise(st*4.44)+.48*bedNoise(st*8.95)+.22*bedNoise(st*22.13);
      float spire=pow(smoothstep(.2,.81,ledge),1.57);
      float h=(.62+spire*3.76+.77*spurs)*mix(1.,1.69,k);
      float side=.61*bedNoise(st*1.94+s)+.39*bedNoise(st*4.5+s*3.);
      float dist=21.6+11.*k+4.8*side+2.8*s-1.5*(1.-s)*(1.-s);
      vec3 p=vec3(d.x*dist,mix(-.7,(h+.47*side),s),d.y*dist);
      shape=vec4(s,ledge,side,k);
      tone=vec3(.007,.127,.224);
      finish(p,1.);
      fade=smoothstep(3.98,5.85,age)*smoothstep(1.8,5.,-(modelViewMatrix*vec4(p,1.)).z);
    }
  `,`
    void main(){
      vec3 n=normalSurface();
      vec2 uv=P.xz+vec2(.32,.78)*P.y;
      float g=.72*grain(uv*1.84)+.28*grain(uv*8.47);
      float direct=max(.0,dot(n,normalize(vec3(-.3,.81,.55))));
      float shaft=grain(P.xz*.27+.063*clock);
      float haze=shape.w*.48+.24+.19*shaft;
      float mist=1.-smoothstep(.12,.82,shape.x);
      vec3 c=mix(vec3(.003,.022,.057),tone,haze);
      c+=vec3(.016,.074,.093)*direct*g*(.38+shaft)*smoothstep(.14,.98,shape.x);
      c+=vec3(.003,.034,.047)*mist;
      float invZ=gl_FragCoord.w;
      float softness=.82-.38*shape.w;
      float high=smoothstep(.7,1.,shape.x);
      gl_FragColor=vec4(c,fade*softness*(1.-.16*high)*(.75+.25*smoothstep(.016,.05,invZ)));
    }
  `,-3);
  // Distinct strata, sediment and encrustations in local metre units.
  const basaltV=`
    varying vec3 gradient;
    void main(){
      float a=position.x*6.2831853,b=position.y*1.99-.4192,k=look.z*6.28;
      vec2 slant=spin(vec2(cos(a),sin(a)/look.y)*cos(b),site.z);
      gradient=normalize(vec3(slant.x,max(.0,sin(b))/look.x,slant.y));
      float tilt=.24*sin(2.*a+k)+.11*cos(4.*a-1.4*k);
      vec2 radial=vec2(cos(a),sin(a));
      vec2 bevel=sign(radial)*pow(abs(radial),vec2(.52+.41*look.w));
      float rim=pow(max(0.,cos(b)),.64+.26*look.z);
      float r=rim*(1.+.48*tilt+.086*sin(5.*a-.81*k+b*3.2));
      vec2 p=bevel*r;
      float height=sin(b);
      height=sign(height)*pow(abs(height),.58+.38*look.w);
      float stratum=.085*sin(3.3*p.x+6.7*p.y+k)+.038*sin(12.9*p.x-8.7*p.y);
      float y=look.x*(height*(.88+.19*p.y-.19*p.x+tilt*rim)+stratum);
      p+=y*vec2(.41*cos(k),.26*sin(k));
      vec2 xz=site.xy+site.w*spin(p*vec2(1.,look.y),site.z);
      float bottom=mix(sand(site.xy),sand(xz),.74);
      y*=.43+.57*smoothstep(.72,1.58,cameraPosition.y);
      shape=vec4(look.z,y/look.x,look.w,site.w);
      tone=mix(vec3(.079,.168,.197),vec3(.134,.133,.186),look.w);
      finish(vec3(xz.x,bottom+site.w*y,xz.y),1.);
    }
   `;
  const basaltF=`
    varying vec3 gradient;
    void main(){
      vec3 face=normalSurface();
      vec3 n=normalize(mix(face,gradient,.57));
      if(fade<.026)discard;
      vec3 we=pow(abs(gradient),vec3(2.4));we/=max(.01,dot(we,vec3(1.)));
      vec2 uv=vec2(P.x*1.43+.87*P.z+.58*P.y,.75*P.x-.83*P.z+1.27*P.y);
      vec4 coarse=texture2D(tex,P.xy*.023)*we.z+texture2D(tex,P.xz*.023)*we.y+texture2D(tex,P.yz*.023)*we.x;
      vec4 fine=texture2D(tex,uv*.0851);
      vec4 cracks=texture2D(tex,P.xy*.16)*we.z+texture2D(tex,P.xz*.16)*we.y+texture2D(tex,P.yz*.16)*we.x;
      float grains=grain(uv*106.);
      float erosion=.48*coarse.x+.3*coarse.y+.22*fine.z;
      float pit=grain(uv*47.+coarse.xy*1.51);
      float line=P.y+.18*P.z-.096*P.x+.076*erosion+.018*(fine.z-.5);
      float seam=grain(vec2(uv.x*4.2,line*38.));
      float pore=.26*seam+.48*erosion+.26*grains;
      vec3 key=normalize(vec3(-.46,.87,-.27));
      n=normalize(n+.53*(cracks.xyz-.5)+.61*(coarse.zxy-.5)+.31*(fine.zyx-.5));
      float lit=.24+.76*max(0.,dot(n,key));
      float f=caustic(P);
      float ao=.12+.88*smoothstep(-.02,.67,shape.y-.11*pit);
      vec3 c=tone*(.19+1.46*pore)*(.74+.24*pit);
      float moss=smoothstep(.53,.82,erosion+.13*coarse.w)*smoothstep(.21,.69,n.y);
      c+=vec3(.058,.145,.086)*moss;
      c+=vec3(.096,.151,.149)*smoothstep(.64,.85,seam)*grains;
      c+=vec3(.155,.19,.204)*pow(pit,7.);
      c*=.67+.47*cracks.y+.28*cracks.z;
      c*=lit*f*ao;
      c+=vec3(.004,.017,.034)*(.42+.45*ao);
      c+=vec3(.06,.106,.128)*pow(max(0.,n.y),5.)*grains*f*ao;
      float veil=1.-smoothstep(.046,.18,gl_FragCoord.w);
      c=mix(c,vec3(.005,.054,.099),veil*.47);
      gl_FragColor=vec4(c,fade);
    }
   `;
  patch(12,6,rocks,basaltV,basaltF,0);
  patch(24,10,ledges,basaltV,basaltF,0);
  patch(6,3,grit,basaltV,basaltF,0);
  patch(5,5,halos,`
   void main(){
     vec2 uv=position.xy*2.-1.;
     vec2 p=site.xy+site.w*(spin(uv*vec2(1.,look.y),site.z)+vec2(.092,.047));
     shape=vec4(uv,look.zw);tone=vec3(.001,.006,.017);
     finish(vec3(p.x,sand(p)+.03,p.y),.92);
   }
  `,`void main(){gl_FragColor=vec4(tone,fade*(1.-smoothstep(.21,1.,length(shape.xy)+.097*(grain(P.xz*11.)-.5))));}`,-1,false);
  patch(2,9,leaves,`
    void main(){
      float t=position.y,s=position.x*2.-1.,k=look.z*6.28;
      float growth=smoothstep(5.91,8.37,age-.09*length(site.xy)-look.z);
      float u=t*growth*(.48+.52*smoothstep(.72,1.58,cameraPosition.y));
      float phase=clock*.91+.83*site.x+.55*site.y;
      float w=s*look.x*(.72+.38*sin(3.8*t))*(1.-.86*t*t);
      float a=site.z+.56*sin(k+4.3*t+.49*phase);
      vec2 p=site.xy+spin(vec2(look.y*u*u*site.w,w),a)+vec2(.19,.065)*u*u*site.w*sin(phase+1.6*t+.52*k);
      p.x+=.062*site.w*u*sin(7.2*t-phase);
      shape=vec4(s,t,look.zw);
      tone=mix(vec3(.031,.31,.316),vec3(.194,.21,.394),smoothstep(.36,.93,look.w));
      finish(vec3(p.x,sand(site.xy)-.03+site.w*u*(1.-.21*look.y*t),p.y),growth);
    }
   `,`
    void main(){
      float u=shape.y,s=abs(shape.x);
      float g=caustic(P);
      float wave=.58+.19*sin(9.*u-1.38*clock+shape.z*23.)+.11*cos(13.*shape.z);
      vec3 c=mix(vec3(.005,.033,.06),tone,u*.85);
      c+=(.088*smoothstep(.72,1.,s)+.076*exp(-19.*s))*vec3(.49,.85,.95);
      c*=g*(.53+wave)*(.63+.36*grain(P.xz*53.+P.y*11.)+.24*u);
      c+=vec3(.21,.41,.39)*smoothstep(.68,1.,u)*wave*g;
      gl_FragColor=vec4(c,fade*(.88+.08*u));
    }
   `,3,false);
  // Ribs grow outwards from the hinge. The lower valve cradles a pearl.
  const inlay=`
   void main(){
    float u=position.x,t=position.y,kind=position.z;
    vec3 q;
    float rib=0.;
    if(kind<.5){
      float a=u*6.2831853,k=look.z*3.;
      float crest=pow(.5+.5*cos(a*5.+.29*sin(2.*a+k)),3.1);
      float r=t*(.31+.72*crest)*(.92+.11*cos(3.*a+k));
      a+=.21*r*sin(2.*a+k);
      rib=crest;
      q=vec3(r*cos(a),.03+(.33-.23*r)*sqrt(1.-t*t),.93*r*sin(a));
      tone=mix(vec3(.51,.258,.16),vec3(.48,.23,.28),look.w);
    }else if(kind<2.5){
      float a=(u-.5)*(2.17+.65*look.w);
      rib=pow(.5+.5*cos(a*(25.+6.*look.z)),2.);
      float r=t*(1.27+.065*rib+.12*cos(a*2.35)+.093*sin(a*3.+look.w*5.));
      float y=.29*sin(3.14*t)+.062*rib*t+.13*cos(a);
      float op=kind>1.5?.57+.84*look.y+.034*sin(clock*.71+look.x*7.):.04+.087*look.z;
      if(kind<1.5)y=-y;
      q=vec3(r*sin(a)*look.x,.34+sin(op)*r*cos(a)+cos(op)*y,-.7+cos(op)*r*cos(a)-sin(op)*y);
      tone=mix(vec3(.18,.18,.42),mix(vec3(.24,.52,.58),vec3(.66,.35,.59),look.w),t);
    }else{
      float b=3.14159*(t-.5),a=u*6.2831853;
      q=.3*vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b))+vec3(0.,.48,.12);
      rib=pow(max(0.,dot(normalize(q-vec3(0.,.48,.12)),normalize(vec3(-.29,.72,.57)))),13.);
      tone=vec3(.78,.94,1.);
    }
    vec2 xz=site.xy+site.w*spin(q.xz,site.z);
    float y=mix(sand(site.xy),sand(xz),kind<.5?.98:.43)+q.y*site.w;
    shape=vec4(u,t,rib,kind);
    finish(vec3(xz.x,y,xz.y),smoothstep(6.5,8.55,age-look.z));
   }
  `;
  const pearl=`
   void main(){
    vec3 n=normalSurface();
    if(fade<.025)discard;
    float light=.45+.55*max(0.,dot(n,normalize(vec3(-.36,.82,.41))));
    float g=caustic(P),r=shape.z,k=shape.w;
    vec3 c;
    if(k<.5){
      float dust=grain((P.xz+.55*P.y)*133.);
      c=tone*light*g*(.54+.32*r+.62*dust)+vec3(.54,.48,.34)*pow(dust,6.);
      c+=vec3(.66,.43,.34)*(.24+.32*r)*smoothstep(.79,1.,shape.y);
    }else if(k<2.5){
      vec2 xyz=P.xz+P.y*vec2(.29,.92);
      float mottled=.4*grain(xyz*115.)+.6*grain(xyz*28.);
      float band=.5+.5*sin(41.*shape.y-2.1*mottled);
      c=tone*light*g*(.41+.39*r)*(.47+.76*mottled+.19*band);
      c+=vec3(.48,.69,.84)*(.13+.095*r)*smoothstep(.8,1.,shape.y);
      c+=vec3(.32,.65,.85)*pow(1.-abs(n.y),2.)*.17;
      c+=vec3(.58,.67,.72)*pow(mottled,7.)*r;
    }else{
      c=tone*(light*.62+.11)+vec3(1.,.82,.48)*(.14+.87*r);
      c+=vec3(.11,.066,.089)*sin(5.*n.y+clock*1.4);
    }
    gl_FragColor=vec4(c,fade);
   }
  `;
  patch(55,5,stars,inlay,pearl,0,true,0);
  patch(38,6,shells,inlay,pearl,0,true,1);
  patch(38,6,shells,inlay,pearl,0,true,2);
  patch(11,7,shells,inlay,pearl,0,true,3);
  patch(1,1,shells,`
   void main(){
     vec2 xy=position.xy*2.-1.,p=site.xy+.12*site.w*spin(vec2(0.,1.),site.z);
     float blink=.86+.14*sin(clock*1.52+site.x);
     shape=vec4(xy,look.w,blink);tone=vec3(.95,.79,.62);
     finish(vec3(p.x,sand(site.xy)+.48*site.w,p.y),smoothstep(6.5,8.55,age-look.z));
     gl_Position.xy+=xy*vec2(projectionMatrix[0][0],projectionMatrix[1][1])*1.29*site.w;
     gl_Position.z-=.0007;
   }
  `,`void main(){
     vec2 p=abs(shape.xy);
     vec3 light=mix(vec3(.5,.84,1.),tone,shape.z);
     float h=.16*exp(-6.*dot(p,p))+.18*exp(-27.*dot(p,p));
     h+=.076*exp(-75.*min(p.x,p.y)-5.*max(p.x,p.y));
     gl_FragColor=vec4(light,fade*h*shape.w);
   }`,2,false).blending=T.AdditiveBlending;
  return (fall,clock,budget)=>{
    uniforms.age.value=fall;uniforms.clock.value=clock;
    const reduction=budget<.20?.52:budget<.49?.28:0;
    for(const [obj,n,scale] of items){
      obj.visible=fall>4.44;
      obj.geometry.instanceCount=Math.ceil(n*(1.-scale*reduction));
    }
  }
 })();

 {
 // Hand-placed leaders with small drifters grouping in the water behind them.
 // Keep the previous random stream for plankton and the schooling paths.
 for(let i=0;i<180;i++)rand();
 let js=135728;
 const dice=()=>((js=(Math.imul(1664525,js)+1013904223)>>>0)/4294967296);
 // rest x, z, height, diameter
 const jellies=[
   -2.13, .20,3.97,1.31,   1.45,1.17,4.62,1.14,
    2.86,-2.24,3.31,.88,    -.31,-2.59,4.66,.96,
   -3.69,-3.65,5.71,1.21,    .26,3.16,5.49,.92,
    4.11, .49,4.14,.89,   -2.07,3.85,3.36,.66,
   -1.42,-.77,6.97,1.10,   2.41,-.47,6.21,.88
 ];
 for(let j=0;j<10;j++){
   const count=3+(j%3),a=dice()*TAU,r=4.8+4.85*dice(),y=3.17+3.28*dice();
   for(let i=0;i<count;i++){
     const s=.29+.41*dice();
     jellies.push(r*cos(a)+3.2*(dice()-.5),r*sin(a)+3.2*(dice()-.5),y+2.27*(dice()-.5),s)
   }
 }
 const motion=`
   uniform float age;
   uniform vec2 screen;
   attribute vec4 seed;
   varying vec4 tint;
   varying vec2 depthPhase;
   float t,id,phi,beat,rotation,pitch,scale;
   vec3 home;
   vec2 rot(vec2 v,float a){
     return vec2(v.x*cos(a)-v.y*sin(a), v.x*sin(a)+v.y*cos(a));
   }
   void begin(){
     id=seed.w*64.21+seed.x*3.77;
     float start=age-5.89-.29*length(seed.xy)-.55*abs(sin(id));
     t=max(0.,start);
     float lift=smoothstep(.03,3.76+.81*seed.w,t);
     float live=smoothstep(0.,1.93,start);
     phi=t*(2.19+.39*sin(id))+id;
     beat=sin(phi-.26*cos(phi));
     float stream=.204*t+id;
     pitch=.34*sin(stream+.84)+.18*sin(.69*t+id*.23);
     rotation=.21*sin(.82*stream)+.17*cos(.53*t+id);
     vec2 water=seed.xy+vec2(.77*sin(stream)+.24*cos(.37*t+id),.48*cos(.91*stream)+.64*sin(.15*t+id*.76));
     float y=seed.z+.39*sin(.49*t+id)-.078*cos(phi)-.025*cos(2.*phi);
     y-=.371*smoothstep(.87,1.43,screen.x/screen.y)*smoothstep(2.94,4.11,seed.z);
     home=vec3(water.x,.18+y,water.y);
     vec3 spawn=vec3(2.34*sin(id),.37,.86*cos(2.*id));
     home=mix(spawn,home,lift);
     float d=length((modelViewMatrix*vec4(home,1.)).xyz);
     scale=seed.w*live*(.56+.44*lift);
     float color=.5+.5*cos(id*7.29);
     vec3 ink=mix(vec3(.18,.90,1.),vec3(.47,.49,1.),smoothstep(.05,.51,color));
     ink=mix(ink,vec3(1.,.35,.71),smoothstep(.5,.855,color));
     ink=mix(ink,vec3(1.,.68,.38),smoothstep(.935,1.,color));
     float haze=smoothstep(7.,24.,d);
     ink=mix(ink,vec3(.13,.53,.83),.64*haze);
     tint=vec4(ink,live*smoothstep(1.8,3.69,d)*(1.-.87*haze));
     depthPhase=vec2(d,phi);
   }
   vec3 orient(vec3 v){
     v.xz=rot(v.xz,.15*t+.46*id);
     v.xy=rot(v.xy,pitch);
     v.yz=rot(v.yz,rotation);
     return v;
   }
   vec4 view(vec3 v){return modelViewMatrix*vec4(home+orient(v)*scale,1.);}
   vec3 cap(float a,float u){
     float fluting=cos(12.*a+.22*sin(3.*a+phi*.36));
     float theta=u*1.990;
     float wave=sin(phi-.84*u-.28*cos(phi));
     float r=sin(theta)*(.51+.063*wave*u+.009*(fluting+.71*cos(5.*a))*u);
     float edge=u*u*u*u*u;
     float y=.383*cos(theta)*(1.-.16*beat)+.066+edge*(.024*fluting+.009*cos(24.*a+.6));
     r+=edge*(.025-.030*cos(phi)+.014*sin(12.*a));
     return vec3(r*cos(a),y,r*sin(a));
   }
   // Pulled oral ribbons and flexible marginal tentacles lag each contraction.
   vec3 streamer(float a,float v,float thick){
     float curl=v*5.7-.91*t+2.3*a;
     float path=v*mix(1.53+.37*sin(6.*a+.57),.96+.18*cos(3.*a+1.),thick);
     vec3 anchor=mix(cap(a,.982),vec3(.14*cos(a),.163,.14*sin(a)),thick);
     float angle=a+.167*sin(curl)+thick*v*1.75;
     float radial=mix(-.19,.027,thick)*v+.069*sin(curl)*v;
     vec3 p=anchor+vec3(radial*cos(angle),-path*(1.+.046*sin(phi-2.*v)),radial*sin(angle));
     p.xz+=thick*.181*(vec2(cos(angle),sin(angle))-vec2(cos(a),sin(a)));
     p.xz+=.029*v*vec2(cos(3.*curl),sin(2.12*curl));
     p.xz+=v*vec2(.171*sin(1.13*t-4.07*v+id),.213*cos(.89*t-3.3*v+id));
     p.xz+=v*v*vec2(.16*sin(1.19*id),.13*cos(.95*id));
     return p;
   }`;
 // Four folded, hollow, petal-like gonads show through the outer membrane.
 const interior=inst(new T.PlaneGeometry(1,1,56,12),jellies);
 mesh(interior,motion+`
   varying vec2 st;
   void main(){
     begin();st=uv;
     float a=6.2831853*uv.x,h=uv.y*3.14159;
     float flower=.5+.5*cos(a*4.+.23*sin(.45*t));
     float r=(.094+.201*flower)*sin(h);
     vec3 p=vec3(cos(a)*r,.11+.117*cos(h)+.118*flower*sin(h),sin(a)*r);
     p.y+=.026*beat;
     gl_Position=projectionMatrix*view(p);
   }`,`
   varying vec4 tint;varying vec2 st,depthPhase;
   void main(){
     float filigree=pow(.5+.5*cos(st.x*201.062+st.y*1.7),4.);
     float r=.5+.5*cos(st.x*25.13274);
     float p=.54+.46*sin(depthPhase.y-2.15*st.y);
     vec3 c=mix(tint.rgb,vec3(1.,.76,.69),.27+.29*r);
     gl_FragColor=vec4(c*(.57+.31*p+.41*filigree),tint.w*(.26+.35*r+.11*filigree));
   }`,5.61);
 // Each band has a dense core and several faint scalloped edges.
 const strand=[],tri=[];
 for(let i=0;i<19;i++){
   const oral=i<4,n=oral?30:23,m=oral?4:1;
   for(let j=0;j<=n;j++)for(let k=0;k<=m;k++){
     const q=strand.length/3;
     strand.push(oral?-1-i*1.570796:(i-4)*2.39996,j/n,k*2/m-1);
     if(j<n&&k<m)tri.push(q,q+1,q+m+1,q+1,q+m+2,q+m+1)
   }
 }
 const tr=new T.BufferGeometry();
 tr.setAttribute('position',new T.Float32BufferAttribute(strand,3));tr.setIndex(tri);
 mesh(inst(tr,jellies),motion+`
   varying vec4 fiber;
   void main(){
     begin();
     float a=abs(position.x),v=position.y,u=position.z,thick=1.-step(0.,position.x);
     float pleat=sin(v*36.-1.68*t+2.31*a+u*2.);
     vec3 p=streamer(a,v,thick);
     vec4 eye=view(p);
     float width=mix(.0069,.074+.043*pleat+.022*sin(v*21.+a),thick);
     width*=1.-.84*v*v;
     eye.x+=scale*width*u;
     eye.y+=thick*scale*abs(u)*.055*pleat;
     eye.z+=thick*scale*width*sin(7.*v+t+u);
     fiber=vec4(u,v,thick,pleat);
     gl_Position=projectionMatrix*eye;
   }`,`
   varying vec4 tint,fiber;varying vec2 depthPhase;
   void main(){
     float u=fiber.x,v=fiber.y;
     float pulse=pow(.5+.5*cos(14.31*v-depthPhase.y),7.);
     float lobe=exp(-4.2*abs(u))+.68*pow(abs(u),6.);
     float veil=(.36+.36*lobe+.17*fiber.w)*(.74+.26*pulse);
     float thread=mix(.36+.17*pulse,.84*veil,fiber.z);
     float alpha=tint.w*thread*(1.-smoothstep(.13,.995,v));
     vec3 c=mix(tint.rgb,vec3(.83,.93,1.),.18+.34*pulse);
     gl_FragColor=vec4(c*(.78+.33*lobe),alpha);
   }`,5.65,{blending:T.AdditiveBlending});
 // A single translucent membrane. Its fine canals move with the scallops.
 mesh(inst(new T.PlaneGeometry(1,1,72,22),jellies),motion+`
   varying vec2 st;
   varying vec3 nrm,eye;
   void main(){
     begin();st=uv;
     float a=6.2831853*st.x,u=st.y;
     vec3 p=cap(a,u);
     vec3 tangent=vec3(-sin(a),0.,cos(a));
     vec3 normal=normalize(cross(tangent,cap(a,u+.002)-p));
     nrm=normalMatrix*orient(normal);
     vec4 mv=view(p);
     eye=-mv.xyz;
     gl_Position=projectionMatrix*mv;
   }`,`
   uniform sampler2D sky,tex;
   uniform float age;
   varying vec2 st,depthPhase;varying vec3 nrm,eye;varying vec4 tint;
   void main(){
     float a=st.x*6.2831853,u=st.y,phi=depthPhase.y;
     vec3 V=normalize(eye),N=normalize(nrm);
     float side=dot(N,V);
     if(side<0.)N=-N;
     float edge=pow(max(0.,1.-abs(side)),2.2);
     float hem=exp(-63.*(1.-u));
     float mantle=exp(-7.1*abs(u-.841+.026*cos(12.*a)));
     float caustic=.5+.5*sin(8.*a-3.2*u+sin(3.*a+4.*u)-.36*age);
     float flow=fract(st.x+.013*sin(6.*u+.73*phi)+.091);
     vec2 warp=vec2(flow,u);
     float filament=texture2D(tex,warp*vec2(.57,.053)).r;
     float gas=texture2D(tex,vec2(st.x*.13+.00086*age,u*.106+.032*cos(a))).r;
     float n=texture2D(tex,warp*vec2(.765,.543)).r;
     float lane=12.*a+.31*sin(4.*a-2.3*u)+.33*gas;
     float branch=1.7*u*sin(5.*u+4.*a+.25*phi);
     float lines=pow(.5+.5*cos(lane+branch),17.);
     lines+=.57*pow(.5+.5*cos(2.*lane-branch+sin(5.3*u)),25.);
     float cells=pow(max(0.,cos(4.*lane+u*5.9+4.31*filament)),8.);
     vec2 coord=vec2(flow*.64+.125,.725+.084*cos(a)+.026*sin(14.*u+a)+.033*gas);
     float mist=max(0.,dot(texture2D(sky,coord).rgb,vec3(.26,.55,.19))-.31);
     float blush=.48+.31*cos(3.*a+1.6*u+.34*phi);
     vec3 pastel=mix(vec3(.37,.76,1.),vec3(1.,.56,.88),blush);
     vec3 velour=mix(vec3(.019,.033,.133),tint.rgb,.155+.31*gas+.14*caustic);
     vec3 pearl=mix(tint.rgb,vec3(.74,.91,1.),.46);
     vec3 color=velour+pastel*(.29*mist+.13*n+.21*caustic*gas);
     color+=tint.rgb*(.18*filament+.47*lines)*smoothstep(.08,.58,u);
     float spark=smoothstep(.68,.91,n)*(.43+.47*caustic);
     color+=pearl*(.32*spark+.41*mantle+.36*hem+.183*cells*mantle);
     float spec=pow(max(0.,dot(reflect(-V,N),normalize(vec3(-.38,.77,.46)))),18.);
     color+=pearl*(.56*spec+.81*edge+.39*pow(mist,1.5));
     float life=.46+.23*edge+.22*hem+.14*mantle+.105*lines;
     float visible=mix(.56,1.,smoothstep(-.06,.16,side));
     gl_FragColor=vec4(color,tint.w*visible*min(.92,life));
   }`,5.7);
 // Dust from both the bell and the oral arms. Use real 3D positions so
 // individual sparks stay on the membrane as it pulses and turns.
 const dustData=[],grain=[];
 for(let i=0;i<915;i++){
    dustData.push(dice(),dice(),dice());grain.push(dice(),dice(),dice())
 }
 const starGeo=new T.BufferGeometry();
 starGeo.setAttribute('position',new T.Float32BufferAttribute(dustData,3));
 starGeo.setAttribute('grain',new T.Float32BufferAttribute(grain,3));
 const dust=new T.Points(inst(starGeo,jellies),new T.ShaderMaterial({
   uniforms:uni,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:motion+`
    attribute vec3 grain;
    varying vec3 hue;varying vec2 sparkle;
    void main(){
      begin();
      float k=position.x,v=position.y,m=position.z;
      float tw=.5+.5*sin(6.283*grain.x+t*(1.7+grain.y*1.6));
      float star=step(.994,grain.z),light=(.37+.61*tw)*(.31+.48*grain.y);
      float drift=fract(v+.029*t);
      vec3 p;
      if(m<.672){
        float a=k*6.283+.093*sin(.93*t+v*3.7);
        float u=pow(.001+.993*drift,.76);
        if(m<.112)u=1.-.041*v;
        else light*=smoothstep(0.,.07,drift)*(1.-smoothstep(.94,1.,drift));
        p=cap(a,u)*(1.003+.014*grain.x);
      }else if(m<.922){
        float arm=step(.79,m);
        float a=mix(floor(k*15.)*2.39996,1.+floor(k*4.)*1.570796,arm);
        float u=fract(v+t*.127);
        p=streamer(a,u,arm);
        light*=.93*sin(u*3.141593);
      }else{
        float a=6.2831853*k;
        float s=fract(v+.14*t);
        p=cap(a,.979)+vec3(.41*cos(a),-.9,.41*sin(a))*s*grain.y;
        light*=sin(3.14159*s);
      }
      hue=mix(tint.rgb,vec3(.89,.96,1.),grain.y);
      if(grain.y>.944)hue=vec3(1.,.73,.43);
      vec4 mv=view(p);
      gl_Position=projectionMatrix*mv;
      float dia=screen.y*scale*(.012+grain.x*.019+star*.14)/max(1.35,-mv.z);
      gl_PointSize=clamp(dia,1.,42.);
      sparkle=vec2(light*tint.w*min(1.,dia*dia)*(1.+1.15*star),star);
    }`,
   fragmentShader:`
    varying vec3 hue;varying vec2 sparkle;
    void main(){
      vec2 st=abs(gl_PointCoord*2.-1.);
      float d=dot(st,st);
      float h=exp(-4.6*d)+.134*exp(-2.41*d);
      if(sparkle.y>.5)h=1.25*exp(-93.*d)+.16*exp(-5.2*d)+exp(-min(st.x,st.y)*57.)*pow(1.-max(st.x,st.y),2.);
      gl_FragColor=vec4(hue,sparkle.x*h);
    }`
 }));
 dust.frustumCulled=false;dust.renderOrder=6.23;group.add(dust);
 }

 // A school is a travelling ribbon, each swimmer following the previous
 // bend of its streamline. Skin and starlight share one moving spine.
 const swimShoals=(()=>{
   let s=91267;
   const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
   const clamp=x=>Math.max(0,Math.min(1,x)),sm=x=>clamp(x)**2*(3-2*clamp(x));
   const glsl=`
     uniform float age;
     attribute vec4 fishPos,axis,pigment;
     attribute vec3 tag;
     varying vec3 shade,tip,sea;
     varying vec4 mark;
     vec3 localFish(vec3 p){
       float len=.49-p.x;
       float beat=axis.w;
       float roll=pigment.z;
       float h=tag.y;
       float along=tag.x;
       float fin=tag.z;
       float wave=beat-4.67*len;
       float k=smoothstep(.15,1.38,len);
       float swing=.168*sin(wave)*k;
       p.x+=.08*k*k*abs(sin(wave));
       p.z+=swing+.019*sin(beat+.2)*(.33-len);
       if(fin>.5&&fin<4.5){
         float weight=fin<1.5?along:h;
         p.z+=weight*(.036*sin(13.*h+beat-6.6*len)+.064*sin(.71*beat-3.94*len));
         p.y+=weight*.036*sin(.59*beat-5.1*len+7.*h);
         if(fin>2.5)p.z+=h*sign(position.z)*(.07+.08*sin(beat+1.5));
       }
       vec3 f=axis.xyz;
       vec3 r=normalize(cross(f,vec3(0.,1.,0.)));
       vec3 up=cross(r,f);
       return p.x*f+p.y*(up+roll*r)+p.z*(r-roll*up);
     }
     vec4 projectFish(vec3 p){
       vec3 q=fishPos.xyz+localFish(p)*fishPos.w;
       vec4 d=modelViewMatrix*vec4(q,1.);
       sea=q;
       float hue=pigment.x;
       vec3 frost=mix(vec3(.11,.58,.98),vec3(.39,.95,1.),hue*2.);
       shade=hue<.5?frost:mix(vec3(.62,.42,1.),vec3(1.,.56,.29),(hue-.5)*2.);
       tip=mix(vec3(.92,.67,.94),vec3(.52,.91,1.),.5+.46*sin(5.34*hue+.3));
       if(hue>.8)tip=vec3(1.,.87,.61);
       float farFog=smoothstep(5.,23.,-d.z);
       float fade=pigment.w*smoothstep(1.45,3.36,-d.z)*(1.-smoothstep(18.,29.,-d.z));
       mark=vec4(fade,farFog,pigment.y,fishPos.w);
       return d;
     }
   `;
   const skinV=glsl+`
     varying vec3 N,P,st;
     void main(){
       st=tag;
       vec4 d=projectFish(position); P=-d.xyz;
       vec3 f=axis.xyz,r=normalize(cross(f,vec3(0.,1.,0.)));
       vec3 up=cross(r,f);
       N=mat3(modelViewMatrix)*(normal.x*f+normal.y*up+normal.z*r);
       gl_Position=projectionMatrix*d;
     }`;
   const skinF=`
     uniform sampler2D tex,sky;
     uniform float age;
     varying vec3 N,P,st,shade,tip,sea;
     varying vec4 mark;
     void main(){
       if(mark.x<.008)discard;
       float u=st.x,v=st.y,k=st.z;
       vec3 eye=normalize(P);
       vec3 n=normalize(N+vec3(.00001));
       float edge=pow(max(0.,1.-abs(dot(n,eye))),1.81);
       float b=cos(v*6.283185);
       float f=sin(v*6.283185);
       float seed=mark.z;
       float flip=sin(age*1.13+4.*sea.x+seed*17.);
       float salt=texture2D(tex,vec2(2.61*u+.4*v,1.31*v+seed)).r;
       float dust=texture2D(tex,vec2(.23*u+.11*v,.21*v+seed+.006*age)).r;
       float billow=texture2D(tex,vec2(.059*u,.081*v+seed+.004*age)).r;
       float phase=sin(6.7*u+seed*4.-age*1.47);
       float light=.54+.36*phase+.16*flip;
       vec3 pearl=mix(tip,vec3(1.,.96,.94),.42);
       vec3 c;float a;
       if(k<.5){
         if(!gl_FrontFacing)discard;
         vec2 uv=vec2(.14+.68*u,.713+.132*b+.031*cos(u*12.+seed)+.029*dust);
         vec3 gas=texture2D(sky,uv).rgb;
         float milky=dot(gas,vec3(.34,.52,.14));
         float lane=b+.16*sin(6.4*u+seed*3.)+.15*billow-.104;
         float aur=exp(-5.*abs(lane+.129*dust));
         float spiral=cos(v*61.+8.7*u+.7*cos(3.*v+u*4.)+.72*dust);
         float line=pow(max(0.,.5+.5*spiral),7.);
         c=vec3(.008,.035,.09)+gas*.17;
         c+=shade*(.081+.138*dust+.123*billow+.15*max(0.,b)+.126*line*dust);
         c+=mix(shade,tip,.51+.48*phase)*aur*(.064+.28*billow+.81*milky);
         c+=pearl*(.14*pow(salt,5.)+.53*max(0.,milky-.24)+.164*light*line);
         c+=mix(shade,pearl,.48)*(.14+.49*light)*exp(-abs(lane)*34.);
         c+=tip*(.38+.29*light)*pow(abs(b),8.);
         c+=pearl*edge*(.56+.39*light);
         c+=vec3(.25,.46,.6)*max(0.,-b)*(.21+.18*light);
         float lid=u-.264+.056*pow(abs(b-.12),2.);
         c*=1.-.39*exp(-abs(lid)*45.);
         c+=pearl*exp(-abs(lid-.015)*82.)*.41;
         float z=length(vec2((u-.14)*5.07,b-.17));
         c=mix(vec3(.005,.019,.043),c,smoothstep(.083,.146,z));
         c+=vec3(1.,.79,.5)*exp(-49.*abs(z-.139))*.67;
         c+=1.57*exp(-55.*length(vec2((u-.134)*5.07,b-.221)));
         a=.79+.18*edge+.07*light;
       }else{
         float h=k<1.5?u:v;
         float across=k<1.5?v:u;
         float fold=sin(6.*h+4.18*across+age*1.53+seed*4.);
         float lace=pow(.5+.5*cos(109.*across+3.4*fold+1.4*h),5.);
         float strand=pow(.5+.5*cos(37.*across+2.*fold),6.);
         float border=exp(-38.*min(min(across,1.-across),1.-h));
         c=mix(shade,tip,.26+.6*h)*(.46+.17*fold+.4*dust+.28*light);
         c+=pearl*(.36*lace+.18*strand+.33*border+.15*pow(salt,4.));
         a=.23+.2*light+.21*lace+.18*strand+.33*border;
       }
       float path=.5+.5*cos(.6*age+2.1*sea.x-.27*sea.z);
       c*=.84+.16*path;
       c=mix(c,vec3(.012,.134,.246)+c*.24,mark.y*.87);
       gl_FragColor=vec4(c,a*mark.x);
     }`;
   const moteV=glsl+`
     uniform vec2 screen;
     attribute vec3 dust;
     varying vec4 glow;
     void main(){
       vec3 p=position;
       float trail=step(5.,tag.z);
       float fade=fract(dust.y+.68*age);
       p.x-=trail*.47*fade;
       p.yz+=trail*(.08+.86*fade)*vec2(.34*(dust.x-.5),.37*(dust.z-.5));
       vec4 d=projectFish(p);
       float phase=age*2.4+dust.y*21.74+pigment.y*17.5;
       float fl=pow(.5+.5*cos(phase),5.);
       float burst=smoothstep(.966,1.,dust.z);
       float px=screen.y*projectionMatrix[1][1]*mark.w*.5/max(.8,-d.z);
       gl_Position=projectionMatrix*d;
       float major=burst*fl;
       float radius=px*(1.+.61*trail)*(.003+.014*dust.x*dust.x+.043*major);
       gl_PointSize=clamp(.71+radius,1.,22.);
       gl_Position.z-=.000015*gl_Position.w;
       vec3 color=mix(shade,tip,dust.y)+vec3(.42,.42,.36)*dust.x;
       if(dust.y>.86)color=vec3(1.,.78,.52);
       glow=vec4(color,mix(1.,1.-fade,trail)*mark.x*(.14+.53*fl+.55*dust.x+.38*major)*(1.-.83*mark.y)*smoothstep(4.,85.,px));
     }`;
   const moteF=`varying vec4 glow;
     void main(){
       vec2 p=2.*gl_PointCoord-1.;float q=dot(p,p);
       gl_FragColor=vec4(glow.rgb,glow.a*(.35*exp(-4.*q)+1.27*exp(-17.*q)));
     }`;
   const batches=[];
   function spawn(species,schools,quality){
     const coords=[],marks=[],indices=[],motes=[],mc=[],uv=[];
     const hi=quality===2,mid=quality===1;
     const angel=species===1,veil=species===0,ribbon=species===2;
     const height=angel?.307:veil?.157:ribbon?.117:.093;
     function hull(u){
       return pow(Math.max(0,sin(PI*pow(u,.82))),.77)*(.98-.47*u)+.096+.036*sm((u-.86)*9);
     }
     function patch(n,m,id,shape,spark){
       const base=coords.length/3;
       for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
         const u=i/n,v=j/m;
         coords.push(...shape(u,v));marks.push(u,v,id);
         const a=base+i*(m+1)+j;
         if(i<n&&j<m)indices.push(a,a+m+1,a+1,a+1,a+m+1,a+m+2);
       }
       for(let i=0;i<spark;i++){
         let u=rnd(),v=rnd();
         if(id===0&&rnd()<.39)v=(.26+.017*sin(5.*u)+.031*(rnd()-.5)+(rnd()>.5?.5:0));
         if(id===0&&rnd()<.23)v=.01*rnd()+(rnd()>.5?.5:0);
         if(id!==0&&rnd()<.38)v=1.-rnd()*.03;
         const p=shape(u,v);
         if(id===0){p[1]*=1.033;p[2]*=1.06}
         motes.push(...p);mc.push(u,v,id);uv.push(rnd(),rnd(),rnd())
       }
     }
     patch(hi?34:mid?21:12,hi?18:mid?12:8,0,(u,v)=>{
        const a=v*TAU,b=cos(a),r=hull(u);
        return [.49-.88*u,b*height*r*(1.-.07*b)+.02*sin(u*PI*1.18),sin(a)*r*(angel?.088:veil?.11:.071)]
     },hi?1760:mid?181:0);
     patch(hi?17:mid?8:4,hi?28:mid?14:8,1,(u,v)=>{
        const b=v*2-1,y=Math.abs(b);
        const tail=veil?.54:angel?.29:ribbon?.37:.228;
        const reach=tail*(.6+.56*pow(y,1.32)-.07*pow(y,11)+.04*sin(17.*b));
        const spread=(veil?.258:angel?.199:ribbon?.132:.109);
        return [-.348-reach*u, -.009+b*(.018+spread*pow(u,.86))+.038*sin(4.6*u)*u+.028*u*b*sin(4.*b),u*u*.039*sin(7.*b+u*2.)]
     },hi?535:mid?39:0);
     for(let face of [-1,1]){
       patch(hi?19:mid?10:5,hi?10:mid?5:2,2,(u,v)=>{
         let d=.288+.49*u+(face<0?.056:0),r=hull(d);
         let z=pow(Math.max(0,sin(PI*pow(u,.64))),1.29);
         let len=angel?.38:veil?.169:ribbon?.095:.074;
         let span=v*(angel?.386:veil?.36:ribbon?.22:.12)*(.43+.63*z);
         return [.49-.88*d-span,face*(height*r*.86+v*(len*z+.016))+.018*sin(d*PI),.016*v*sin(9.*u)]
       },hi?231:mid?12:0);
       if(hi||mid)patch(hi?10:5,hi?12:5,3,(u,v)=>{
         let taper=sin(PI*u),a=veil?.32:.23;
         return [.26-.13*u-a*v*(.69+.38*taper),-.018+.075*(u-.46)-v*(.052+.061*u),face*(.038+v*(.104+.159*taper))];
       },hi?144:mid?14:0);
       if(hi)patch(4,18,4,(u,v)=>{
         return [.182-.655*v+.041*(u-.5)*(1.-v),-height*.64-(angel?.41:.206)*v-.08*sin(PI*v)+.009*u,face*(.032+.046*v)];
       },56);
     }
     if(hi)for(let i=0,old=s;i<212;i++){
       const a=rnd()>.5?1:-1;
       const r=veil?.23:.188;
       const w=.48+.51*rnd();
       motes.push(-.355-(veil?.45:.228)*w,a*w*r,.0);
       mc.push(0,0,5);uv.push(rnd(),rnd(),rnd());if(i===211)s=old;
     }
     const agents=[];
     // spawn interleaved so budget changes keep every school present
     for(let i=0;i<Math.max(...schools.map(a=>a[0]));i++)for(let j=0;j<schools.length;j++){
       let cfg=schools[j];if(i>=cfg[0])continue;
       let [n,phase,distance,cruise,lift,scale,hue]=cfg;
       let trail=(i+rnd()*.81)/n;
       let bias=(rnd()+rnd()-1);
       agents.push({n,phase,distance,cruise,lift,trail,off:2.*rnd()-1,hue:clamp(hue+.105*(rnd()-.5)),scale:scale*(.82+.335*rnd()),bias,
         id:rnd(),at:hi?7.63+.7*j+i*.31:6.21+1.48*rnd()+.14*j+.89*trail})
     }
     const count=agents.length,props={};
     for(let k of ['fishPos','axis','pigment'])props[k]=new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage);
     function geo(x,m){
        let g=new T.InstancedBufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(x,3));
        g.setAttribute('tag',new T.Float32BufferAttribute(m,3));
        for(let k in props)g.setAttribute(k,props[k]);
        g.instanceCount=count;return g
     }
     const body=geo(coords,marks);body.setIndex(indices);body.computeVertexNormals();
     const animal=mesh(body,skinV,skinF,4,{depthWrite:true});
     let dots;
     if(uv.length){
       dots=geo(motes,mc);dots.setAttribute('dust',new T.Float32BufferAttribute(uv,3));
       const stars=new T.Points(dots,new T.ShaderMaterial({uniforms:uni,vertexShader:moteV,fragmentShader:moteF,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
       stars.frustumCulled=false;stars.renderOrder=5;group.add(stars);
     }
     const v0=new V(),v1=new V(),v2=new V(),point=new V();
     function swim(f,t,p){
       const {phase,trail,off,bias,id,cruise,distance,lift}=f;
       // Each shoal pauses, spreads and reforms on its own current.
       const ph=t*(hi?.56:.42)+phase;
       const tempo=t+.66*sin(.76*t+2.*phase)+.13*sin(.58*t+id*5.);
       const bend=.17*sin(.63*ph+trail*1.38)+.21*cos(.91*ph);
       const a=phase+cruise*tempo+bend-Math.sign(cruise)*trail*(hi?2.92:1.34);
       const spread=hi?1.12:.74+.38*sin(.41*t+phase)+.19*cos(ph+trail*3.);
       const r=distance+1.31*sin(.43*ph+1.43*trail)+spread*(1.59*bias+.73*sin(t*.61+6.3*id));
       const h=lift+.63*sin(1.68*a+phase)+.38*cos(ph*.75-trail)+spread*(off*.72+.31*sin(.85*t+8.*id));
       const sway=.68*cos(.45*ph)+.36*sin(.22*t+5.*id);
       p.set(.91*r*sin(a)+sway,.49+Math.log(1.+Math.exp(4.*(h-.49)))*.25,r*cos(a)+.8*sin(.41*t+phase+trail));
     }
     batches.push((age,budget)=>{
       let limit=hi?count:Math.ceil(count*(budget<.23?.51:budget<.46?.78:1));
       if(age<5.77)limit=0;body.instanceCount=limit;if(dots)dots.instanceCount=limit;
       for(let i=0;i<limit;i++){
         const f=agents[i],q=age-f.at;
         const life=sm(q/(hi?2.36:1.83)),t=age-8.;
         swim(f,t,v0);swim(f,t+.14,v1);swim(f,t-.14,v2);
         v1.sub(v2).normalize();
         v1.y*=.81-.39*sm((Math.abs(v1.y)-.55)*2.3);v1.normalize()
         let r=t*.39+f.phase;
         let roll=.14*sin(r)+.13*sin(1.51*t+f.id*TAU)+.11*v1.y;
         let pulse=t*(hi?3.84:mid?5.47:7.81)+.84*sin(1.22*t+f.id*6.3)+13.*f.id;
         point.set((f.id-.5)*4.,.39+.42*f.trail,1.09*f.bias).lerp(v0,life);
         props.fishPos.setXYZW(i,point.x,point.y,point.z,f.scale*(.18+.82*life));
         props.axis.setXYZW(i,v1.x,v1.y,v1.z,pulse);
         props.pigment.setXYZW(i,f.hue,f.id,roll,life);
       }
       for(let k in props)props[k].needsUpdate=true;
     });
   }
   spawn(0,[[3,-.44,4.15,.198,2.16,1.39,.874],[2,2.31,5.39,-.193,3.9,1.08,.616],[2,1.43,4.41,-.29,1.73,1.14,.08]],2);
   spawn(1,[[4,1.87,3.68,-.259,2.68,.81,.25],[3,-1.87,5.31,.24,1.98,.75,.752]],2);
   spawn(2,[[21,.7,5.96,-.23,2.19,.412,.67],[17,3.1,4.78,.32,3.39,.37,.24],[18,5.22,6.88,.181,2.34,.47,.857]],1);
   spawn(3,[[42,.28,8.62,.195,3.88,.244,.23],[43,-1.8,6.78,-.235,1.67,.26,.49],[41,2.11,8.9,-.191,4.45,.274,.57],[49,5.3,4.81,-.287,2.8,.218,.042],[39,3.66,4.72,.24,1.65,.212,.95]],0);
   return (age,quality)=>{for(let update of batches)update(age,quality)};
 })();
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
      ink=vec4(c,.51*mist*growth*(.47+.23*sin(14.*bud.z+2.*age)+.22*u));
    }`,
   fragmentShader:`varying vec4 ink;void main(){vec2 st=gl_PointCoord*2.-1.;float d=dot(st,st);gl_FragColor=vec4(ink.rgb,ink.a*(.49*exp(-3.5*d)+.85*exp(-15.*d)));}`}));
 grassLights.renderOrder=8;grassLights.frustumCulled=false;group.add(grassLights);
 const bits=[],flecks=[];
 for(let j=0;j<6750;j++){bits.push(rand(),rand(),rand());flecks.push(rand(),rand(),rand())}
 const dots=new T.BufferGeometry();
 dots.setAttribute('position',new T.Float32BufferAttribute(bits,3));dots.setAttribute('dust',new T.Float32BufferAttribute(flecks,3));
 // Entrained air follows the animal below the surface. The broad column
 // travels down at first. Small bubbles peel away and rise at different speeds.
 const plume=(()=>{
   let seed=379151;
   const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   const g=new T.BufferGeometry(),a=[],b=[];
   for(let j=0;j<11700;j++){a.push(r(),r(),r());b.push(r(),r(),r())}
   g.setAttribute('position',new T.Float32BufferAttribute(a,3));
   g.setAttribute('bubble',new T.Float32BufferAttribute(b,3));
   let m=new T.Points(g,new T.ShaderMaterial({
    uniforms:uni,transparent:true,depthWrite:false,
    vertexShader:`
     uniform float age;uniform vec2 screen;
     attribute vec3 bubble;varying vec3 info;
     void main(){
       float delay=position.x*1.43+.13*bubble.z;
       float a=position.y*6.283185;
       float fog=step(.954,bubble.x);
       float q=age-2.88-delay;
       float t=max(0.,q);
       float r=.53+position.z*.59+t*(.27+.63*bubble.z)+.14*sin(a*7.+t*3.);
       float plunge=1.-exp(-1.43*t);
       float y=5.37-3.92*plunge+(.27+bubble.x*.69+position.z*.21)*t*t*.48;
       y+=1.26*(bubble.y-.5)+.4*cos(a*4.+2.14*delay);
       vec3 p=vec3(2.84-3.*delay+.44*plunge+r*cos(a),y,r*sin(a));
       p.z+=.29*sin(p.x*3.+t)+.31*cos(1.84*y+t*.75);
       p.x+=.26*sin(t+p.y*3.1);
       vec4 v=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*v;
       float d=.018+.053*pow(bubble.x,5.)+fog*(.61+.51*position.z);
       gl_PointSize=clamp(screen.y*d/max(.61,-v.z),1.,128.);
       float alpha=smoothstep(.0,.34,t)*(1.-smoothstep(.74,2.43,t))*smoothstep(1.,3.1,-v.z);
       alpha*=smoothstep(3.34,3.88,age)*(1.-smoothstep(5.36,6.74,age));
       info=vec3(alpha,fog,position.z);
     }`,
    fragmentShader:`
     varying vec3 info;
     void main(){
       vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);
       float h=.44*exp(-5.6*d)+.51*exp(-14.*abs(d-.45))*(.88-.54*p.y);
       h+=.79*exp(-28.*dot(p+vec2(.29,.41),p+vec2(.29,.41)));
       if(info.y>.5)h=.066*exp(-4.*d);
       gl_FragColor=vec4(mix(vec3(.24,.64,.78),vec3(.82,.91,1.),info.z),info.x*h);
     }`
   }));
   m.frustumCulled=false;m.renderOrder=8;group.add(m);return m;
 })();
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
   sand.visible=fall>3.89;
   sand.material.depthWrite=fall>4.99;
   plume.visible=fall>3.32&&fall<6.78;
   grassLights.visible=fall>7.5;
   swimShoals(fall,budget);
   reef(fall,clock,budget,screenHeight);lakeBed(fall,clock,budget);
 }
};
