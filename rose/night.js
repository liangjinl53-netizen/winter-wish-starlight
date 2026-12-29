window.night=function(T,scene,rand){
const U={impactXZ:{value:new T.Vector4(-.54,.04,1,0)},descent:{value:-1},tick:{value:0},act:{value:0},secret:{value:-1},tex:{value:null},mirror:{value:null},screen:{value:new T.Vector2(1,1)},power:{value:0}};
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
 // Match the angular proportions of the far bank across the panorama.
 float span=3.;
 vec2 uv=vec2(.862+lon*.159155*span,.519+lat*(.83+.47*flight));
 vec4 rock=texture2D(lake,uv);
 if(aft>0.)rock=mix(rock,texture2D(lake,vec2(.862-.5*span+rear*.159155*span,uv.y)),aft);
 float gray=dot(rock.rgb,vec3(.31,.58,.11));
 vec3 hill=mix(vec3(.004,.008,.025),vec3(.34,.397,.57),pow(gray,1.35))+vec3(.02,.015,.045);
 hill+=aur*.071+vec3(.057,.026,.038)*exp(-abs(lat)*7.);
 float mask=rock.a*lakeLoaded*(1.-smoothstep(.048,.184,lat)*flight);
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
// The fine part of the mesh follows the point of contact, even after a long swim.
const water=new T.Mesh(new T.PlaneGeometry(400,400,166,166),new T.ShaderMaterial({uniforms:U,transparent:true,
 vertexShader:`uniform float act,descent;uniform vec4 impactXZ;
 varying vec3 wp;varying vec4 waveState;varying vec2 surge;
 void main(){
   vec2 grid=position.xy*vec2(1.,-1.);
   grid*=.035+.965*pow(abs(grid/200.),vec2(6.83));
   float dive=step(0.,descent);
   float age=mix(act-5.53,(descent-2.42)*1.34,dive);
   vec2 axis=impactXZ.zw;
   vec2 p=grid+impactXZ.xy;
   float h=0.;
   waveState=vec4(0.);surge=vec2(0.);
   if(age>-.77&&age<4.71&&dot(grid,grid)<156.){
     float t=max(0.,age),a=dot(grid,axis),b=dot(grid,vec2(-axis.y,axis.x));
     vec2 radii=mix(vec2(1.18,.89),vec2(2.19,1.77),dive);
     vec2 local=vec2(a,b)/radii;
     float r=length(local);
     vec2 dir=local/max(.14,r);
     float lobe=sin(6.1*dir.x+2.4*dir.y+.51*t)+.58*cos(11.1*dir.y-6.4*dir.x)+.41*sin(14.*dir.x+9.*dir.y);
     float side=sin(3.3*a+1.7*b-.8*t)*cos(1.9*a-4.3*b+.61*t);
     float drive=smoothstep(-.17,.14,age)*(1.-smoothstep(.24,3.43,t));
     float travel=1.68*t+.46*(1.-exp(-3.9*t));
     float rd=(r-.67-.098*lobe-.11*side)*radii.y;
     float phase=rd-travel;
     float crest=exp(-phase*phase*(phase>0.?9.1:4.8));
     float ridge=exp(-1.89*abs(phase+.48));
     float rear=smoothstep(.17,.61,t)*exp(-1.72*abs(rd-.69*travel+.12));
     float wind=sin(9.37*a-7.73*b+2.51*t)*cos(12.41*b+4.34*a-1.69*t);
     float churn=.82+.19*lobe+.22*side+.14*wind;
     float pre=smoothstep(-.75,-.07,age)*(1.-smoothstep(.02,.62,t));
     float base=exp(-1.36*r*r);
     h=(.218-.099*dive)*pre*base;
     h+=drive*churn*(.187*crest-.082*ridge+.067*rear*cos(10.2*(rd-.69*travel)));
     h-=drive*(.122+.057*dive)*exp(-.72*r*r);
     h+=drive*(.024*side+.022*wind)*exp(-.86*abs(phase));
     // A narrow breaking lip runs ahead of the slower patches of churn.
     float disturbed=smoothstep(-.04,.19,age)*(1.-smoothstep(.61,4.67,t));
     float wake=disturbed*(1.-smoothstep(-.48,.36,phase))*(1.-smoothstep(.27,2.17,abs(rd-.58*travel)));
     waveState=vec4(phase,drive*churn*(1.-smoothstep(1.53,2.62,abs(phase))),wake,wind);
     surge=grid/max(.2,length(grid));
   }
   wp=vec3(p.x,h,p.y);
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
 fragmentShader:nlib+`uniform vec2 screen;uniform sampler2D mirror;varying vec3 wp;
 varying vec4 waveState;varying vec2 surge;uniform vec4 impactXZ;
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
 vec2 off=vec2(.018*chop,.057*rip+.024*chop+.003*wave+.055*sin(14.*front)*rush)*amp;
 float breach=act-5.53;
 float age=descent>=0.?(descent-2.42)*1.34:breach;
 float fade=smoothstep(-.18,.12,age)*(1.-smoothstep(1.3,4.7,age));
 float foam=0.,face=0.,fleck=0.,swell=0.;
 vec3 brine=vec3(.15,.24,.34);
 if(fade>.0&&(waveState.y>.0||waveState.z>.0)){
   float t=max(0.,age),flow=waveState.y;
   vec2 basin=p-impactXZ.xy;
   float phase=waveState.x;
   float local=flow*exp(-1.57*abs(phase));
   float wake=waveState.z;
   vec2 qf=basin-surge*(.62*t+.26*(1.-exp(-4.2*t)));
   // Stretch the lather downcurrent. Two noise channels shear neighbouring
   // patches at different rates, holding some back in the trough.
   vec4 roll=texture2D(tex,(qf*3.19+vec2(2.7,-.71)*t)/256.)-.5;
   vec2 shear=qf+.133*roll.xy+.077*roll.zw;
   vec4 cloud=texture2D(tex,(shear*9.4-.88*t)/256.)-.5;
   vec4 dots=texture2D(tex,(shear*34.+cloud.xy+1.29*t)/256.)-.5;
   vec2 froth=texture2D(tex,(shear*84.+2.71*dots.xy-.79*t)/256.).rg;
   float g=phase+roll.x*.21+cloud.y*.13+chop*.27;
   float crest=exp(-11.1*g*g);
   float secondary=exp(-7.1*sq(g+.51+.31*t));
   float height=flow*crest;
   float rill=.52*sin(g*13.-t*1.4+roll.w*2.6)+.22*sin(g*27.+cloud.w*2.1);
   float slope=3.56*g*height+rill*(.26*local+.23*wake)+.13*wake*roll.y;
   vec2 N=surge*slope+vec2(dots.y+chop,dots.x+rip)*(.22*local+.21*wake);
   vec3 V=normalize(cameraPosition-wp);
   face=dot(V.xz,N);
   swell=clamp(.63*local+.71*wake,0.,1.);
   vec3 eyeN=mat3(viewMatrix)*vec3(N.x,0.,N.y);
   off+=amp*vec2(.058*eyeN.x+.021*swell*chop,.189*face+.061*wp.y+.064*swell*rip);
   float frothField=.82*roll.z+.79*cloud.x+.46*cloud.z+.73*dots.z+.47*(froth.y-.5);
   float curl=.77*height+.46*secondary*flow+.63*wake+.45*local*smoothstep(-.24,.48,waveState.w);
   float lacuna=smoothstep(.05,.48,frothField+curl*.34-.17);
   float beads=smoothstep(.67,.95,froth.x)*(.42+.58*max(0.,dots.y));
   foam=clamp((lacuna+.12+beads)*curl*fade*1.46,0.,.96);
   // Small pearly foam islands spilling over the advancing edge.
   vec3 spray=texture2D(tex,(basin*157.+cloud.xy*5.4+dots.xy*3.1-t*5.1*surge)/256.).rgb;
   float tuft=smoothstep(.05,.57,dots.y+.79*cloud.y+.92*(froth.x-.36)+.86*(spray.b-.5));
   float tip=flow*exp(-6.3*sq(g-.126))*(.5+.5*smoothstep(-.08,.18,wp.y));
   float fringe=clamp((.25+.83*tuft)*tip*fade,0.,.91);
   foam+=fringe*(1.-foam);
   float wet=.58+.32*cloud.w+.31*dots.x+.53*(froth.y-.5)+.38*face;
   brine=mix(vec3(.117,.193,.318),vec3(.84,.925,.99),clamp(wet,0.,1.));
   brine=mix(brine,vec3(.75,.856,.921)*(.63+.51*spray.g),fringe);
   fleck=smoothstep(.66,.95,cloud.x+froth.x*.52+.34*dots.x+.51*face)*swell*.44;
 }
 vec3 c=texture2D(mirror,clamp(vec2(u.x,1.-u.y)+off,vec2(.001),vec2(.999))).rgb;
 c=c*vec3(.57,.47,.62)+vec3(.009,.009,.024)+(.062*rip+.029*chop);
 c+=mix(vec3(.31,.084,.106),vec3(.08,.11,.28),smoothstep(5.,10.,act))*exp(-r*.53)*(.67+1.45*rip);
 float ring=pow(.5+.5*cos(10.*front+1.8*rip),14.);
 vec3 tidal=mix(vec3(.28,.64,1.),vec3(1.,.52,.57),.5+.5*cos(1.8*r+1.4*rip));
 c+=tidal*(ring+.13)*rush*(.88+.83*rip);
 float wake=pow(.5+.5*cos(r*11.-tick*2.7+1.43*rip),22.)*exp(-r*.78);
 c+=vec3(.91,.43,.275)*wake*(.9+rip)*(.035+.35*smoothstep(2.98,3.47,act)+.58*pulse+.5*power);
 float mist=exp(-sq(.9*p.x)-sq(.46*p.y))*.21;
 c+=mix(vec3(.62,.21,.30),vec3(.28,.52,.94),smoothstep(5.,10.,act))*mist*(1.+power+1.35*chop);
 c+=vec3(.45,.29,.32)*max(0.,chop+1.2*rip-.41)*1.2;
 c*=clamp(1.-.29*swell+.69*face,.41,1.19);
 c+=vec3(.09,.18,.27)*max(0.,face);
 c=mix(c,brine,foam)+vec3(.46,.71,.84)*fleck;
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
