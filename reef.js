// A garden rooted on the seabed. One indexed surface and one point pass.
// Coordinates are local to the whale's resting place, Y up.
window.makeReef=function(T,group){
 const {PI,sin,cos,sqrt,pow,abs,max,min,hypot}=Math,TAU=2*PI;
 let seed=487909;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const V=[],A=[],B=[],I=[],P=[],PA=[],PB=[];
 const ice=[.17,.79,1.1],rose=[1.16,.18,.49],sea=[.028,.94,.73],sun=[1.21,.62,.18],lilac=[.66,.34,1.15],peach=[1.12,.4,.32];
 let start=0,hue=ice,wind=0;
 function root(x,z,c,w=.05){
   start=5.44+.62*sqrt(x*x+z*z)+.42*rnd();
   start=min(start,9.34+.37*rnd());hue=c;wind=w;
 }
 // Lights are attached to individual buds, or float up from the growing tips.
 function light(x,y,z,size,type=0,brightness=1){
    P.push(x,y,z);
    PA.push(hue[0]*brightness,hue[1]*brightness,hue[2]*brightness,size);
    PB.push(start+max(0,y)*.56,wind,type,rnd()*TAU);
 }
 function vertex(x,y,z,tone,rim,stem=0){
   V.push(x,y,z);A.push(hue[0]*tone,hue[1]*tone,hue[2]*tone,rim);
   B.push(start+max(0,y)*.56,wind,stem)
 }
 // Rings can contract to one point. Reuse vertices between adjacent rings.
 function bridge(a,b,n){
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      I.push(a+j,b+j,a+k,b+j,b+k,a+k)
    }
 }
 function ring(x,y,z,w,n,tone,rim,prev=-1){
    const a=V.length/3;
    for(let j=0;j<n;j++){
       const phi=j*TAU/n;
       vertex(x+w*cos(phi),y,z+w*sin(phi),tone,rim);
    }
    if(prev>=0)bridge(prev,a,n);
    return a
 }
 // Flattened gorgonian sea fan, with an irregular scaffold of branching twigs.
 function fan(x,z,height,dir,c,order=3){
   root(x,z,c,.042);
   const dx=cos(dir),dz=sin(dir),ox=.28*(rnd()-.5),s=.16*rnd();
   function twig(x,y,z,a,len,r,d){
      let end=ring(x,y,z,r,5,.63,.015),b=a;
      for(let i=1;i<=3;i++){
        b+=(rnd()-.47)*.26-.10*b;
        const width=len/3,slant=sin(b)*1.07+ox,drift=s+.31*(rnd()-.5);
        x+=width*(dx*slant-dz*drift);
        y+=width*cos(b);z+=width*(dz*slant+dx*drift);
        end=ring(x,y,z,r*(1-i*(d?.098:.194)),5,.8+.27*i/3,d?.028:.17*i,end);
        if(i===2&&d>0)twig(x,y,z,b+(rnd()>.5?1:-1)*(.65+.45*rnd()),len*(.47+.31*rnd()),r*.52,d-1)
      }
      if(d>0){
        for(const side of [-1,1])twig(x,y,z,b+side*(.24+.50*rnd()),len*(.57+.30*rnd()),r*(.53+.24*rnd()),d-1);
      }else{
        ring(x,y+r*.48,z,.0001,5,1.26,.79,end);
        light(x,y,z,.112+.113*rnd(),0,.84);
        // A comb of tiny corallites clings to each outer branch.
        for(let j=0;j<6;j++){
          const h=j*.14*len,w=(j%2?1:-1)*r*.77;
          light(x-dx*h*sin(b)+dx*w,y-h*cos(b),z-dz*h*sin(b)+dz*w,.04+.18*r,0,.71)
        }
        if(rnd()<.42)light(x,y,z,.04+.116*rnd(),1,.72)
      }
   }
   const origin=ring(x,-.07,z,.087*height,6,.18,0);
   ring(x,.18*height,z,.055*height,6,.54,0,origin);
   for(let j=-1;j<=1;j++)twig(x,.13*height,z,j*(.73+.32*rnd()),height*(.296+.13*rnd()),height*.041,order-1);
   light(x,.27*height,z,height*1.91,2,.18);
 }
 // Trumpet sponges with a luminous lip and recessed shadow well.
 function sponges(x,z,size,c){
   root(x,z,c,.024);
   for(let j=0;j<6;j++){
     const a=j*2.4,r=.21*sqrt(j)*size,h=(.56+.5*rnd())*size,w=(.069+.054*rnd())*size;
     let edge=-1;
     for(const [t,b,k,l] of [[-.1,.63,.32,0],[.48,.79,.66,.02],[.88,.88,.92,.13],[1.,1.19,1.05,.37],[.98,.88,.83,.46],[.88,.69,.19,.03],[.58,.015,.07,0]]){
       const s=r*(.51+.49*t);
       edge=ring(x+s*cos(a),h*t,z+s*sin(a),w*b,9,k,l,edge)
     }
     light(x+r*cos(a),h,z+r*sin(a),w*4.3,2,.24)
   }
 }
 // Broad, concentric fluted porcelain shelves, seen from above and below.
 function plates(x,z,size,c){
   root(x,z,c,.032);
   for(let i=0;i<4;i++){
     const n=24,a=i*2.4,rad=size*(.51-.064*i),u=x+.54*rad*cos(a),v=z+.54*rad*sin(a);
     let prev=-1;
     for(const [k,l,rim] of [[.24,.02,.01],[.74,.26,.15],[1.,.47,.47],[.97,.53,.65],[.45,.34,.16],[.01,.26,0]]){
       const edge=V.length/3;
       for(let j=0;j<n;j++){
         const b=TAU*j/n,d=rad*k*(1+.11*sin(6*b+a)+.057*cos(4*b-a));
         const height=(i*.124+l*.68)*size+d*(.25*cos(b+.65)+.113*sin(7*b+a));
         const px=u+d*cos(b),pz=v+d*sin(b);
         vertex(px,height,pz,.15+.58*k,rim);
         if(k===1.)light(px,height+.021,pz,.069,0,.66)
       }
       if(prev>=0)bridge(prev,edge,n);prev=edge
     }
   }
 }
 // Anemone tips curl in the same current as the seagrass.
 function crown(x,z,size,c,grass=false){
   root(x,z,c,grass?.23:.132);
   const n=grass?11:23;
   for(let j=0;j<n;j++){
     const a=2.399*j,r=sqrt(j/n),len=size*(.72+.44*rnd())*(1-r*.41);
     const w=(.026+.034*rnd())*size;
     let prev=-1;
     for(let k=0;k<=5;k++){
       const f=k/5,d=size*(.08+.52*f*f)*r;
       const px=x+cos(a)*d+f*.13*size*sin(a+f*3.),pz=z+sin(a)*d;
       const py=f*len-.023;
       if(grass){
          const edge=V.length/3,b=a+f*3.7,width=w*(.015+sin(f*PI)*1.41);
          for(const v of [-1,0,1])vertex(px+width*cos(b)*v,py,pz+width*sin(b)*v+width*.64*abs(v),.25+.65*f,v?.06:.14,1);
          if(prev>=0)bridge(prev,edge,3);prev=edge
       }else{
          prev=ring(px,py,pz,w*[.93,.85,.65,.52,.74,.16][k],4,.51+f*.54,.56*f*f*f,prev);
          if(k===5)light(px,py,pz,.15+.135*rnd(),0,1.);
       }
     }
   }
   if(!grass)light(x,size*.65,z,size*1.41,2,.24)
 }
 // The front reef spreads out like the wake of the departing whale.
 for(const side of [-1,1]){
   const s=side;
   fan(2.51*s,-.28,s<0?1.86:1.56,.25*s,s<0?rose:ice,4);
   fan(3.35*s,-.65,s>0?2.09:1.52,-.36*s,s>0?rose:sea,4);
   fan(1.57*s,.29,s>0?1.00:.98,.65*s,s>0?sun:ice);
   fan(1.11*s,-1.13,.94,-.63*s,lilac,2);
   plates(2.82*s,.45,1.14,s<0?lilac:peach);
   plates(.93*s,.62,.58,s<0?rose:sea);
   sponges(2.02*s,.52,.91,s<0?sun:rose);
   sponges(3.87*s,-.1,1.03,s<0?ice:sun);
   crown(1.42*s,1.1,.6,s<0?ice:lilac);
   crown(3.29*s,.92,.9,s<0?rose:ice);
   crown(.49*s,.26,.51,s>0?peach:sun);
   for(let i=0;i<9;i++)crown((.36+.43*i)*s,1.07*sin(4.39*i),.49+.86*rnd(),i%2?ice:sea,true)
 }
 fan(.08,-.15,.795,.05,rose);
 crown(.03,.86,.48,sea);
 for(let i=0;i<14;i++){
   const a=i*2.399,r=3.3+2.7*rnd(),x=r*cos(a),z=r*sin(a),size=.42+.68*rnd();
   const c=[ice,rose,sea,lilac,sun][i%5];
   fan(x,z,1.32*size,a+1.57,c,2);
   plates(x+.26,z-.08,.72*size,i%2?peach:ice);
   crown(x-.36,z+.07,1.26*size,sea,true);
 }
 const uniforms={age:{value:0},time:{value:0},resolution:{value:720}};
 const common=`
  uniform float age,time,resolution;
  attribute vec4 pigment;
  varying vec3 rgb;
  vec3 grow(vec3 p,float when,float flex,float g){
    float y=max(0.,p.y);
    float push=sin(1.42*time+1.77*p.x+.85*p.z-y*2.1);
    p.x+=flex*y*(.73*push+.25*sin(time*.76-3.*p.z));
    p.z+=.39*flex*y*cos(time+p.x+.9*p.y);
    p.y=mix(-.063,p.y,g);
    return p;
  }
 `;
 const meshGeo=new T.BufferGeometry();
 function buffer(g,key,values,n){g.setAttribute(key,new T.Float32BufferAttribute(values,n))}
 buffer(meshGeo,'position',V,3);buffer(meshGeo,'pigment',A,4);buffer(meshGeo,'clockData',B,3);
 meshGeo.setIndex(I);meshGeo.computeVertexNormals();
 const mesh=new T.Mesh(meshGeo,new T.ShaderMaterial({
   side:T.DoubleSide,uniforms,transparent:true,depthWrite:true,forceSinglePass:true,
   vertexShader:common+`
    attribute vec3 clockData;
    varying float frost,depth,fade;varying vec3 nrm,pos,eye;
    void main(){
      fade=smoothstep(0.,1.11,age-clockData.x);
      pos=grow(position,clockData.x,clockData.y,fade);
      vec4 mv=modelViewMatrix*vec4(pos,1.);
      eye=-mv.xyz;
      depth=length(mv.xyz);
      nrm=normalMatrix*normal;
      frost=pigment.w+.18*(1.-fade);
      rgb=pigment.rgb;
      gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`
    uniform float time;varying vec3 rgb,nrm,pos,eye;varying float frost,depth,fade;
    void main(){
      if(fade<.055)discard;
      vec3 n=normalize(nrm+vec3(1.e-6)),v=normalize(eye);
      if(dot(n,v)<0.)n=-n;
      float shade=.40+.34*dot(n,normalize(vec3(-.42,.79,.39)));
      float rim=pow(max(0.,1.-dot(n,v)),2.1);
      float lace=sin(13.*pos.x+10.*pos.y+3.*sin(9.*pos.z-1.3*time)+time*.76);
      float stripe=.5+.5*cos(28.*pos.z+17.*pos.y+2.2*lace);
      float spark=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.35,.8,.41)))),8.);
      vec3 c=rgb*(shade+.09*stripe+.22*frost+.07*lace)
           +(rgb*.88+vec3(.19,.29,.35))*(.32*rim+.16*spark+frost*(.59+.36*stripe));
      float polyps=.5+.5*sin(173.*pos.x+11.*stripe)*sin(134.*pos.y+4.*lace)*sin(81.*pos.z);
      c*=mix(.29,1.,smoothstep(-.06,.41,pos.y))*(.69+.41*polyps);
      c+=rgb*1.48*pow(polyps,12.)+vec3(.025,.093,.139)*(.52+rim);
      c+=vec3(1.,.72,.46)*.42*sin(3.14159*fade);
      c=mix(c,vec3(.022,.141,.28),smoothstep(6.,24.,depth)*.54);
      c=mix(c,vec3(.058,.18,.29)+c*.26,.39);gl_FragColor=vec4(c,1.);
    }`
 }));
 mesh.frustumCulled=false;mesh.renderOrder=1;group.add(mesh);
 const lamps=new T.BufferGeometry();
 buffer(lamps,'position',P,3);buffer(lamps,'pigment',PA,4);buffer(lamps,'clockData',PB,4);
 const gleam=new T.Points(lamps,new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:common+`
      attribute vec4 clockData;
      varying float brightness,type;
      void main(){
        type=clockData.z;
        float k=clockData.w,t=time*(.29+.12*cos(k))+k;
        float g=smoothstep(.41,1.16,age-clockData.x);
        vec3 p=grow(position,clockData.x,clockData.y,smoothstep(0.,1.11,age-clockData.x));
        float flicker=.55+.45*pow(.5+.5*sin(4.1*t),3.);
        brightness=.75*flicker*g;
        if(type==1.){
           float a=fract(t*.39);
           p+=vec3(.36*sin(4.*t),.6+a*(1.5+.96*sin(k)),.19*cos(t*5.))*a;
           brightness*=sin(3.141592*a);
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        mv.z+=type>1.5?.21:.050;
        rgb=pigment.rgb;
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(.75*pigment.a*resolution/max(1.65,-mv.z),1.5,type>1.5?190.:40.);
      }`,
    fragmentShader:`
      varying vec3 rgb;varying float brightness,type;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float r2=dot(uv,uv);
        if(r2>1.)discard;
        float halo=exp(-4.37*r2);
        float core=exp(-27.*r2);
        vec3 c=type>1.5?rgb*halo:rgb*(.54*halo+1.76*core)+vec3(.67,.52,.35)*core;
        gl_FragColor=vec4(c,brightness);
      }`
 }));
 gleam.frustumCulled=false;gleam.renderOrder=8;group.add(gleam);
 mesh.visible=gleam.visible=false;
 return function update(fall,clock,budget,screenHeight){
    mesh.visible=gleam.visible=fall>5.4;
    if(fall<=5.4)return;
    uniforms.age.value=fall;
    uniforms.time.value=clock;
    uniforms.resolution.value=min(screenHeight||800,budget<.35?900:1850)
 }
};
