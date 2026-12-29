window.night=function(T,scene,rand){
const U={descent:{value:-1},tick:{value:0},act:{value:0},secret:{value:-1},tex:{value:null},mirror:{value:null},screen:{value:new T.Vector2(1,1)},power:{value:0}};
const loader=new T.TextureLoader();
const textures=window.ROSE_TEXTURES||{};
function tex(key){
 U[key+'Loaded']={value:0};
 let map=loader.load(textures[key]||key+'.webp',()=>{U[key+'Loaded'].value=1});
 map.wrapS=T.RepeatWrapping;
 U[key]={value:map};
}
tex('aurora');tex('sky');tex('lake');U.angle={value:new T.Vector2()};
const data=new Uint8Array(256*256*4);for(let i=0;i<data.length;i++)data[i]=Math.floor(rand()*256);
const noise=new T.DataTexture(data,256,256,T.RGBAFormat);noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true;U.tex.value=noise;
const nlib=`
 uniform float tick,act,secret,power,descent;
 uniform sampler2D tex;
 float noi(vec2 p){return texture2D(tex,p*.00390625).x;}
 float fb(vec2 v){
 mat2 r=mat2(1.70,1.29,-1.29,1.70);
 return .50*noi(v)+.255*noi(r*v)+.137*noi(r*r*v)+.066*noi(r*r*r*v)+.034*noi(r*r*r*r*v)+.014*noi(r*r*r*r*r*v);}
 float sq(float a){return a*a;}
`;
let sky=new T.Mesh(new T.SphereGeometry(110,48,30),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:nlib+`varying vec3 dir;
 uniform sampler2D lake,sky,aurora;
 uniform float auroraLoaded;
 uniform float lakeLoaded,skyLoaded;
 uniform vec2 angle,screen;
 vec3 curtain(float az,float el,float k,float phase){
 float t=tick*.105+phase, w=az*3.1+.31*sin(t*1.17);
 float a=w+.34*sin(w*2.1+t)+.073*sin(7.*w-t*1.4);
 float level=.171+k*.091+.098*sin(a*1.78-t*.94)+.032*cos(a*3.4+t*.58)+.041*sin(a*.51+1.);
 float h=el-level;
 float m=az-.24*h+.032*sin(t*1.4+2.4*w)*h;
 float thread=.31+.53*noi(vec2(m*106.+phase,t*1.62))+.16*noi(vec2(m*437.,t*.5));
 float local=.62+.38*sin(a*2.3-t*.92);
 float body=smoothstep(-.051,.017,h)*exp(-max(0.,h)*(5.3+3.5*local));
 float hem=exp(-abs(h)*40.);
 float air=exp(-abs(h-.068)*6.);
 vec3 edge=mix(vec3(.083,.89,.7),vec3(.66,.26,.72),.57+.42*sin(w*1.27-t+.05+phase*.31));
 vec3 c=mix(edge,vec3(.415,.15,.82),smoothstep(.01,.21,h));
 return (c*(body*.88+hem*.52)+edge*air*.15)*thread*local;
 }
 void main(){
 vec3 D=normalize(dir);vec2 p=vec2(D.x-.51*(D.z+1.),D.y+.21*(D.z+1.));p.x+=sin(tick*.053)*.018;
 float y=D.y;float x=p.x;
 float lon=atan(D.x,-D.z),lat=asin(clamp(y,-1.,1.));
 float scaleX=mix(.702,.43,smoothstep(.54,1.95,screen.x/screen.y));
 float inFrame=.5+lon*scaleX;
 float plate=auroraLoaded*(1.-smoothstep(.43,.5,abs(inFrame-.5)));
 vec2 focus=vec2(inFrame,.177+lat*1.775);

 // The full plate occludes the procedural galaxy on most mobile pixels.
 // Skip its noise octaves and distant peaks there, including in the mirror.
 if(plate>=.9999&&focus.y<=.88){
   vec3 local=texture2D(aurora,focus).rgb;
   if(focus.y>.33){
    float star=max(0.,dot(texture2D(sky,vec2(.482+lon/6.283,.664+lat*.361)).rgb,vec3(.26,.55,.19))-.355);
    vec3 milk=(pow(star,1.84)*2.5+.05*star)*vec3(.68,.76,1.)*skyLoaded;
    local+=smoothstep(.33,.55,focus.y)*(.44*(curtain(lon,lat,0.,.0)+.57*curtain(lon,lat,.87,1.55))+.13*milk);
   }
   gl_FragColor=vec4(local,1.);return;
 }
 float haze=fb(p*3.5+vec2(12.3,10.8));
 float line=p.y-.10-x*.493+.129*sin(x*4.5+2.0)+.17*(haze-.5);
 float cover=1.-smoothstep(-.5,1.2,act);float alt=smoothstep(3.,8.,secret);
 float density=exp(-abs(line)*6.5);
 vec2 q=vec2(x+.14*y,line*1.55);
 float n=fb(q*7.2+vec2(-tick*.009,13.1)+haze*1.18);
 float g=fb(q*19.+.91*n);
 float ridge=pow(.7*n+.3*g,3.)*density;
 float dust=pow(1.-clamp((n-.31)*3.,0.,1.),2.)*density;
 vec3 c=vec3(.014,.012,.053);
 c+=mix(vec3(.02,.018,.099),vec3(.105,.015,.079),haze)*(.92+1.2*haze)*(.56+.69*density);
 c+=mix(vec3(.38,.37,1.),vec3(1.,.247,.433),smoothstep(-.16,.42,p.x+.25-y))*(.09*density+2.57*ridge);
 c+=vec3(.88,.72,.54)*pow(g,4.)*exp(-11.*abs(line))*2.4;
 c*=1.-dust*.44;
 c+=vec3(.65,.18,.27)*exp(-abs(y)*12.)*(.25+haze*.48)*(.56+.44*alt);
 c+=vec3(.85,.37,.26)*exp(-abs(y)*85.)*(.084+.4*haze);
 c+=vec3(.21,.058,.13)*(1.-smoothstep(.0,.48,length(vec2(x,y-.1))))*(.37+alt+.1*power);
 c*=1.-.72*smoothstep(-.1,-.7,y);
 // Blend two longitude charts away from both branch cuts.
 float aft=smoothstep(.06,.69,D.z)*smoothstep(.08,1.25,secret);
 float rear=atan(-D.x,D.z);
 vec2 sUV=vec2(.482+lon/6.283,.664+lat*.361);
 vec3 galaxy=texture2D(sky,sUV).rgb;
 if(aft>0.)galaxy=mix(galaxy,texture2D(sky,vec2(.99+rear/6.283,.68+lat*.417)).rgb,aft);
 float grain=max(0.,dot(galaxy,vec3(.26,.55,.19))-.355);
 vec3 milk=(pow(grain,1.84)*2.5+.05*grain)*vec3(.68,.76,1.)*skyLoaded;
 vec3 aur=curtain(lon,lat,0.,.0)+.57*curtain(lon,lat,.87,1.55);
 if(aft>0.)aur=mix(aur,1.29*curtain(rear,lat,0.,2.28)+.73*curtain(rear,lat,1.4,.23),aft);
 c=c*vec3(.39,.52,.76)+vec3(.002,.008,.026);
 c+=milk*.74+.97*aur*(1.-smoothstep(1.21,1.55,lat));
 c+=vec3(.25,.15,.18)*exp(-abs(lat)*11.);
 float flight=smoothstep(.3,2.3,secret);
 vec2 uv=vec2(.862+lon*.159155,.52+lat*(.83+1.48*flight));
 vec4 rock=texture2D(lake,uv);
 if(aft>0.)rock=mix(rock,texture2D(lake,vec2(.362+rear*.159155,uv.y)),aft);
 float gray=dot(rock.rgb,vec3(.31,.58,.11));
 vec3 hill=mix(vec3(.004,.008,.025),vec3(.34,.397,.57),pow(gray,1.35))+vec3(.02,.015,.045);
 hill+=aur*.071+vec3(.057,.026,.038)*exp(-abs(lat)*7.);
 float mask=rock.a*lakeLoaded;
 c=mix(c,hill,mask*smoothstep(-.055,-.010,lat));
 c=mix(c,vec3(.13,.1,.18),.32*exp(-abs(lat)*23.)*mask);
 float mist=exp(-abs(lat-.014)*13.);
 float glow=.5+.5*cos(3.*D.x+1.41*D.z-.44);
 c+=flight*(mist*(.53+glow*.72)*vec3(.34,.118,.22)+aur*.22);
 c+=flight*vec3(.86,.32,.22)*exp(-abs(lat-.007)*111.)*(.17+.23*glow);
 vec3 alps=texture2D(aurora,focus).rgb;
 alps+=smoothstep(.33,.55,focus.y)*(.44*aur+.13*milk);
 c=mix(c,alps,plate*(1.-smoothstep(.88,.997,focus.y)));
 gl_FragColor=vec4(c,1.);
 }`.replace('smoothstep(-.1,-.7,y)','(1.-smoothstep(-.7,-.1,y))')}));
sky.renderOrder=-20;sky.frustumCulled=false;scene.add(sky);
const stars=[],prop=[];
for(let i=0;i<15200;i++){
  let a=rand()*6.283,b=Math.asin(rand()*2-1);
  if(i<7120){a=(rand()-.5)*2.;b=.10+Math.sin(a)*.493-.129*Math.sin(Math.sin(a)*4.5+2.0)+(rand()+rand()+rand()-1.5)*.26}
  stars.push(Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b));
  prop.push(rand()*6.28,Math.pow(rand(),4),rand())
}
let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(stars,3));g.setAttribute('spark',new T.Float32BufferAttribute(prop,3));
let s=new T.Points(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute vec3 spark;uniform float tick,secret; uniform vec2 screen;varying vec3 hue;varying float glint;
 void main(){
 float lum=spark.y;float phase=spark.x+tick*(.53+spark.z*1.15);
 vec3 q=position;q.y+=.004*sin(tick*.045);q.x+=.009*sin(tick*.06);
 float sh=(.68+.32*sin(phase))*smoothstep(.10,.17,q.y);glint=step(.978,lum);
 hue=mix(vec3(.56,.66,1.),vec3(1.,.765,.551),spark.z)*sh*(.28+lum*.74);
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+q*83.,1.);
 gl_PointSize=clamp((1.48+lum*3.45+glint*sh*19.)*min(screen.y,screen.x*1.65)/850.,1.15,34.);
 }`,fragmentShader:`varying vec3 hue;varying float glint;
 void main(){vec2 f=gl_PointCoord*2.-1.;float d=dot(f,f);vec2 q=abs(f);
 float star=pow(max(0.,1.-max(q.x,q.y)),1.8)*exp(-min(q.x,q.y)*44.);
 float z=mix(exp(-d*3.3),.24*exp(-4.*d)+1.25*exp(-90.*d)+1.2*star,glint);
 gl_FragColor=vec4(hue,z);}`}));
s.frustumCulled=false;s.renderOrder=-10;scene.add(s);
const water=new T.Mesh(new T.PlaneGeometry(400,400,134,134),new T.ShaderMaterial({uniforms:U,transparent:true,
 vertexShader:`uniform float act; varying vec3 wp;
 void main(){
   vec3 pos=position;
   // Reserve vertices for wave crests in the first few metres.
   pos.xy*=.024+.976*pow(abs(pos.xy/200.),vec2(1.21));
   float age=act-5.53;
   float r=length(pos.xy+vec2(.52,.07));
   float swell=smoothstep(-.79,-.018,age)*(1.-smoothstep(0.,.49,age));
   float pike=r-.68-2.41*max(age,0.);
   pos.z+=.176*swell*exp(-1.1*r*r);
   pos.z+=smoothstep(-.11,.089,age)*(1.-smoothstep(.27,2.46,age))*(.129*exp(-3.7*pike*pike)+.039*sin(14.*pike)*exp(-.91*abs(pike)));
   vec4 p=modelMatrix*vec4(pos,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
 }`,
 fragmentShader:nlib+`uniform vec2 screen;uniform sampler2D mirror;varying vec3 wp;
 void main(){
 vec2 p=wp.xz;float r=length(p);float d=distance(wp,cameraPosition);
 float dt=max(0.,act-3.);
 float front=r-dt*3.07;
 float pulse=smoothstep(2.96,3.03,act)*(1.-smoothstep(4.,9.,act));
 vec2 q=p*vec2(1.65,9.);
 float rip=fb(q+vec2(.0,tick*.50))-.5;
 float chop=fb(q*3.4-vec2(.0,tick*.73))-.5;
 float wave=sin(r*16.-tick*2.1);
 float rush=exp(-abs(front)*.84)*pulse;
 vec2 u=gl_FragCoord.xy/screen;
 float amp=1./(.63+.045*d);
 float breach=act-5.53;
 float bow=length(p+vec2(.46,0.))-3.46*max(0.,breach);
 float crash=smoothstep(0.,.10,breach)*(1.-smoothstep(.66,2.87,breach))*exp(-.68*abs(bow));
 vec2 off=vec2(.018*chop,.057*rip+.024*chop+.003*wave+.055*sin(14.*front)*rush)*amp;
 off+=crash*vec2(.016*chop,.04*sin(11.*bow));
 vec3 c=texture2D(mirror,clamp(vec2(u.x,1.-u.y)+off,vec2(.001),vec2(.999))).rgb;
 c=c*vec3(.57,.47,.62)+vec3(.009,.009,.024)+(.062*rip+.029*chop);
 c+=mix(vec3(.31,.084,.106),vec3(.08,.11,.28),smoothstep(5.,10.,act))*exp(-r*.53)*(.67+1.45*rip);
 float ring=pow(.5+.5*cos(10.*front+1.8*rip),14.);
 vec3 tidal=mix(vec3(.28,.64,1.),vec3(1.,.52,.57),.5+.5*cos(1.8*r+1.4*rip));
 c+=tidal*(ring+.13)*rush*(.88+.83*rip);
 c+=mix(vec3(.36,.74,1.),vec3(1.,.46,.29),smoothstep(.2,1.3,breach))*crash*(.2+pow(.5+.5*cos(15.*bow+2.*rip),9.));
 float whitening=smoothstep(.035,.29,breach)*(1.-smoothstep(1.3,3.1,breach));
 float froth=length(p+vec2(.63,-.03))-.69-1.37*max(breach,0.)+.41*rip;
 c+=mix(vec3(.18,.55,.83),vec3(.84,.88,1.),rip+.5)*whitening*(.29+smoothstep(.09,.24,rip+chop))*(exp(-abs(froth)*2.5)+.4*exp(-abs(froth+1.5)*3.6));
 float wake=pow(.5+.5*cos(r*11.-tick*2.7+1.43*rip),22.)*exp(-r*.78);
 c+=vec3(.91,.43,.275)*wake*(.9+rip)*(.035+.35*smoothstep(2.98,3.47,act)+.58*pulse+.5*power);
 float mist=exp(-sq(.9*p.x)-sq(.46*p.y))*.21;
 c+=mix(vec3(.62,.21,.30),vec3(.28,.52,.94),smoothstep(5.,10.,act))*mist*(1.+power+1.35*chop);
 c+=vec3(.45,.29,.32)*max(0.,chop+1.2*rip-.41)*1.2;
 gl_FragColor=vec4(c,1.-smoothstep(2.56,4.25,descent));
 }`}));
water.rotation.x=-Math.PI/2;scene.add(water);
const geo=new T.SphereGeometry(1,64,54),pos=geo.attributes.position;
for(let i=0;i<pos.count;i++){
 let y=pos.getY(i),k=1.-.05*y+.043*y*y;
 pos.setXYZ(i,pos.getX(i)*k,y*1.045+.030*y*y,pos.getZ(i)*k)
}
geo.computeVertexNormals();
const drop=new T.Mesh(geo,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
 vertexShader:`varying vec3 n,w,p;void main(){vec4 a=modelMatrix*vec4(position,1.);p=position;n=normalize(mat3(modelMatrix)*normal);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}`,
 fragmentShader:nlib+`varying vec3 n,w,p;
 uniform sampler2D lake,sky,aurora;uniform float auroraLoaded;
 vec3 surroundings(vec3 dir){
 float a=atan(dir.x,-dir.z),el=asin(clamp(dir.y,-1.,1.));
 float h=abs(el);
 vec2 coord=vec2(.862+a*.159155,.52+h*.83);
 vec4 hill=texture2D(lake,coord);
 vec3 milky=texture2D(sky,vec2(.48+a*.159,.68+.29*h)).rgb;
 vec3 c=vec3(.018,.026,.078)+pow(max(vec3(0.),milky-.29),vec3(1.6))*1.35;
 float ribbon=.23+.093*sin(5.*a+tick*.18)+.045*cos(12.*a+tick*.3);
 c+=mix(vec3(.09,.75,.76),vec3(1.,.26,.64),.5+.5*sin(2.*a+tick*.17))*exp(-6.*abs(h-ribbon))*(.47+.53*noi(vec2(a*86.,tick*.04)));
 c=mix(c,vec3(.023,.019,.042)+hill.rgb*vec3(.19,.19,.27),hill.a);
 c=mix(c,texture2D(aurora,vec2(clamp(.5+.31*a,.015,.985),clamp(.182+.72*h,0.,1.))).rgb,auroraLoaded*.86);
 return c*mix(vec3(1.),vec3(.57,.44,.59),step(0.,-el));
 }
 void main(){
 vec3 v=normalize(cameraPosition-w),N=normalize(n);
 float d=clamp(dot(v,N),0.,1.);
 vec3 R=reflect(-v,N);
 vec3 inside=refract(-v,N,.7502);
 vec3 backN=normalize(N-2.*dot(N,inside)*inside);
 vec3 bent=refract(inside,-backN,1.333);
 float fr=.026+.97*pow(1.-d,4.5);
 vec3 through=surroundings(bent);
 vec3 c=mix(through*1.14,surroundings(R)*1.5,fr);
 float arc=smoothstep(.45,.94,1.-d);
 c+=vec3(.73,.79,.88)*pow(max(0.,dot(R,normalize(vec3(-.47,.65,-.46)))),55.)*1.65;
 c+=vec3(.56,.68,.91)*pow(max(0.,dot(R,normalize(vec3(.62,.55,-.28)))),18.)*.51;
 float caustic=exp(-abs(d-.30)*10.)*pow(max(0.,-N.y+.22*N.x),3.);
 c+=vec3(1.,.68,.41)*caustic*1.27;
 c+=vec3(.78,.71,.92)*arc*(.24+.68*abs(N.y));
 c+=vec3(.18,.34,.48)*max(0.,-p.y)*.44;
 gl_FragColor=vec4(c,.965);}`}));
drop.renderOrder=5;scene.add(drop);
return {U,drop,water,sky,stars:s};
};
