window.dust=function(T,scene,U,rand){
 const n=33500,xyz=[],spark=[];
 for(let i=0;i<n;i++){xyz.push(rand(),rand(),rand());spark.push(rand(),rand(),rand());}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('spark',new T.Float32BufferAttribute(spark,3));
 U.tear={value:new T.Vector3()};U.wish={value:new T.Vector3(0,0,-1)};U.wtime={value:-20};
 const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`
 attribute vec3 spark;
 uniform float tick,act,secret,power,wtime,descent;uniform vec2 screen;uniform vec3 tear,wish;
 varying vec3 col;varying float alpha;varying float sharp;
 const float TAU=6.283185;
 float sm(float a,float b,float t){return smoothstep(a,b,t);}
 float bell(float u){return 4.*u*(1.-u);}
 void main(){
 float x=position.x,y=position.y,z=position.z,p=spark.x,q=spark.y,j=spark.z;
 float t=act,h=secret;float fade=1.-sm(.1,2.1,h);
 float a=TAU*x, v=p*2.-1., b=tick*(.72+q*.81);
 vec3 w;float bright=.6,sz=1.,tw=.48+.52*pow(.5+.5*sin(2.*b+a),2.);
 float star=step(.937,q);
 col=mix(vec3(1.,.26,.245),vec3(1.,.79,.49),y);
 if(y<.21)col=mix(vec3(.96,.27,.49),vec3(.97,.54,.92),p);
 float cold=sm(4.7,8.6,t)*(1.-sm(.1,1.5,h));
 vec3 frost=mix(vec3(.32,.66,1.),vec3(.94,.96,1.),y);
 if(y<.23)frost=mix(vec3(.64,.49,1.),vec3(1.,.59,.81),p);
 if(y>.88)frost=vec3(1.,.82,.61);
 col=mix(col,frost,cold);
 if(j<.238){ // dual ribbons climbing the stem, unfurling past the petals
  float s=fract(x+tick*.035+.16*sm(5.5,9.5,t));
  float ang=TAU*(2.16*s+.082*tick+.018*v+.67)+(j<.042?.15:0.);
  float wid=.026+.25*pow(z,4.)+.045*sin(s*16.);
  float r=.74+1.32*sm(.23,.66,s)-1.98*sm(.68,1.,s)+wid*v;
  float g=sm(4.,9.45,t);float open=sm(10.15,12.32,t);r*=.46+.54*open;
  float ht=4.91*s+wid*(y-.5);
  w=vec3(sin(ang)*r,ht,cos(ang)*r);
  float swirl=a+tick*1.14;float orbit=3.+5.*pow(y,1.7);
  w=mix(vec3(cos(swirl)*orbit,.1+pow(q,4.)*2.,sin(swirl)*orbit),w,sm(3.85,6.47+s*3.31,t));
  bright=sm(3.38,4.85,t)*.66*fade*(1.-sm(.73,.99,s)*.96)*(.77-.58*open);sz=.66+.36*p;
  bright*=1.-.34*sm(.35,.55,s)*(1.-sm(.83,.93,s));
 }else if(j<.472){ // pressure release, warm sparks and droplets
  // A first spray follows the bud, then a second halo at full bloom.
  float accent=step(.315,j);
  float dh=h<0.?t-mix(10.5,15.11,accent):h-.24;
  float prog=max(0.,dh-(h<0.?mix(.52,.158,accent):.52)*q);float drive=1.-exp(-1.64*prog);
  float speed=(1.+8.*y*y)*drive;
  float height=v*speed+1.62*prog-.74*prog*prog;
  float r=sqrt(1.-v*v)*speed;
  if(h<0.){r+=accent*(1.24+.32*p);height*=mix(1.,.65,accent);}
  w=vec3(r*cos(a),max(.05,3.16+height),r*sin(a));
  bright=(1.-sm(.59,3.47,prog))*sm(0.,.085,prog)*(h<0.?1.08:.78);sz=1.21+.65*q;
  if(t<9.58){
   float age=max(0.,t-2.97-.21*q);
   float vel=1.18+2.82*y+.64*sin(7.*a);
   r=.041+age*(.62+2.12*p);
   w=vec3(r*cos(a),age*(vel-3.31*age),r*sin(a));
   bright=.28*sm(.0,.185,age)*(1.-sm(.63,1.61,age))*sm(.01,.17,w.y);
   col=mix(vec3(.39,.76,1.),vec3(1.,.64,.77),.5+.5*cos(3.*a));
   if(z>.8)col=vec3(1.,.88,.65);
   sz=.61+.58*p;star=step(.973,q);
  }
 }else if(j<.69){ // crystal halo and stars falling through the foreground
  float s=fract(x+tick*.055);float spin=a+tick*.095;
  float r=1.72+pow(q,2.)*4.85;
  w=vec3(r*cos(spin),6.3*fract(y-tick*(.019+.022*q))+.05,r*sin(spin));
  if(j<.618){
   // Two fine, tilted tidal streams. Their back halves pass behind the flower depth buffer.
   float lane=step(.544,j);
   float theta=a+tick*(.35+.089*lane)+3.1*lane+.26*sin(tick*.19);
   float glow=.5+.5*cos(2.*theta-tick*1.23+lane*3.3);
   float fluff=.018+.21*pow(z,3.)+.26*step(.89,y);
   float bulge=sin(theta*2.+tick*.34)*.07+.042*sin(4.*theta-tick*.8);
   float d=(1.91+.08*lane+bulge+fluff*v+.12*power)*(.46+.54*sm(9.9,13.42,t));
   float sx=d*cos(theta),szd=d*sin(theta);
   float roll=mix(.38,-.28,lane)+.094*sin(.41*tick+lane*2.);
   float sy=mix(-.56,.85,lane)*szd+roll*sx+.073*sin(theta*3.+lane+.23*tick);
   w=vec3(sx,2.91+sy+fluff*(p+y-1.)+.16*lane,.61+.91*szd);
   float crest=pow(glow,5.);
   float beam=pow(.5+.5*sin(3.*theta-2.7*tick+lane),15.);
   bright=(.32+.52*crest+.44*beam)*(.85+.34*q)*sm(8.35,12.76,t);
   bright*=1.-mix(.27,.51,lane)*sm(.55,1.18,szd)*(1.-sm(.5,1.35,abs(sx)));
   star=step(.971,q);
   if(star>.5){bright*=1.6;col=mix(col,vec3(.98,.91,.89),.42);}
   else if(y>.49)col=mix(vec3(.49,.79,1.),vec3(1.,.55,.76),lane*.64);
  }else bright*=.56;
  bright*=fade;
  sz=mix(.69+.78*z,1.01+.92*z,star);
  if(t<3.){
   float f=sm(0.,2.7,t);float along=fract(y+.46*tick);float turn=a+tick*.84+1.3*along;
   float dist=.65+.34*along+2.5*pow(q,4.);
   w=tear+vec3(dist*cos(turn),-.91+along*1.98+f*(.98+4.*along),dist*sin(turn));
   bright=.16*sm(.0,.29,along)*(1.-sm(.76,1.,along))*(1.-sm(2.48,3.,t));
   sz=.57+.54*z;
  }
 }else if(j<.798){
  float d=.25+pow(x,.71)*3.85;float an=tick*.28+7.6*d+1.28*v+2.28*pow(y,3.);
  w=vec3(d*cos(an),.026+.24*pow(q,4.)+.032*sin(7.*d+tick*1.4),d*sin(an));
  bright=(.21+power*.24+.46*exp(-abs(t-3.6)))*fade*(1.-sm(.15,1.23,t)+sm(2.66,3.42,t));sz=.73;
  }else if(j<.94 && t<6.1){
  float lane=floor(q*3.);
  float noise=.04+.37*pow(y,5.);
  float u=fract(x-.16*t-.04*tick);
  float ang=lane*2.094+3.15*u+t*1.21+tick*.39;
  float r=.14+.85*u*u+.20*(1.-sm(.1,2.8,t))+noise*v;
  w=tear+vec3(cos(ang)*r,u*1.81-.11+noise*(2.*z-1.),sin(ang)*r);
  bright=(1.-sm(2.68,3.11,t))*(.23+.37*sm(.25,2.,t))*(1.-sm(.6,1.,u));
  if(t>3.1){
   float k=clamp((t-3.26-.088*lane)/2.67,0.,1.);
   u=fract(x+.38*k);float arc=sin(3.14159*u);
   ang=lane*2.094+1.9+5.91*k+u*(1.45+3.95*k)+.56*sin(4.*u+lane);
   r=(.11+.33*u+1.11*arc)*(.26+1.02*sin(3.14159*k))+noise*v;
   float lift=arc*(.39+.46*k)+.074*sin(3.*ang)*arc;
   w=vec3(cos(ang)*r,(.09+2.61*k)*u+lift+noise*(2.*z-1.)+.03,sin(ang)*r);
   bright=.62*(1.-sm(4.01,5.14,t))*sm(.0,.18,k)*(1.-sm(.69,1.,k))*bell(u);
  }
  col=mix(mix(vec3(.39,.75,1.),vec3(1.,.49,.69),step(.5,lane)),vec3(1.,.84,.64),step(1.5,lane));
  sz=.49+.61*z;star=step(.982,y);if(star>.5)bright*=1.72;
 }else if(j<.94){ // Tiny drifting embers at different depths around the whale.
  float r=4.+17.*z;
  float an=a+.025*tick+.13*sin(1.6*x+tick*.38);
  w=cameraPosition+vec3(r*cos(an),r*(y-.34)+.78*sin(tick*.37+q*9.),r*sin(an));
  bright=.66*sm(.65,2.6,h)*(.58+.42*sin(8.*p+tick*(.79+x)))*sm(.13,1.6,w.y);
  col=mix(vec3(.23,.62,1.),vec3(1.,.57,.29),p);
  sz=.35+.62*x;star=step(.979,q);
  }else if(j<.978&&t>3.2){
  // The last bright bead is drawn into the axis of the opening bud.
  float now=sm(3.8,8.32,t);
  float tail=x*x*.36;
  float u=max(0.,now-tail);
  float spin=u*12.6-.94;
  float radius=.52*sin(3.14159*u)*(.85+.29*sin(6.*u));
  float width=.006+tail*(.24+.69*p*p);
  w=vec3(cos(spin)*radius,.08+2.71*u,sin(spin)*radius)+vec3(v,z-.5,y-.5)*width;
  col=mix(vec3(1.,.71,.39),vec3(.26,.68,1.),sm(.0,.16,tail));
  bright=.53*sm(3.79,4.56,t)*(1.-sm(7.88,8.41,t))*(1.-sm(.07,.36,tail));
  sz=.43+.29*z;star=step(.981,q);
  if(x<.003){star=1.;sz=2.81;bright*=2.1;}
 }else if(j<.978){
  float f=fract(x+tick*.035);float swirl=2.46+TAU*f+.39*tick;
  float dist=.90+.23*v+.024*sin(a*8.+tick);
  w=tear+vec3(cos(swirl)*dist,-.31+.35*cos(swirl+.34)+.12*sin(swirl*2.)+.1*v,sin(swirl)*dist);
  bright=.3*(1.-sm(.01,.89,t));sz=.66;
 }else{
  float f=max(0.,tick-wtime-.12*z);
  float r=(1.-exp(-4.*f))*(.14+1.37*y);
  w=wish+vec3(r*cos(a),r*sin(a)-.82*f*f,r*v);
  bright=sm(0.,.08,f)*(1.-sm(.26,1.44,f));sz=1.43;
 }
 if(j>=.472&&j<.618&&q>.996) {sz*=1.65;bright*=1.34;}
 if(t>4.01&&t<14.8){
   if(j<.238||j>=.94&&j<.978)bright*=1.-sm(4.01,5.14,t)+sm(12.36,14.8,t);
   if(j>=.472&&j<.618)bright*=sm(12.49,14.8,t);
   if(j>.238&&j<.472&&t>9.5)bright*=sm(12.22,14.5,t);
 }
 if(j<.978)bright*=1.-sm(2.46,4.44,descent);
  if(bright<.006){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;alpha=0.;return;}
 vec4 view=viewMatrix*vec4(w,1.);
 gl_Position=projectionMatrix*view;
 float fac=min(screen.y,screen.x*1.56)/820.;
 gl_PointSize=clamp((2.35+z*3.82+star*17.)*sz*fac*6.95/max(1.,-view.z),1.0,80.);
 sharp=star;alpha=bright*tw*sm(.42,1.36,-view.z);
 }`,
 fragmentShader:`
 varying vec3 col;varying float alpha;varying float sharp;
 void main(){
 vec2 p=abs(gl_PointCoord*2.-1.);float r=dot(p,p);
 float k=exp(-5.*r)+.18*exp(-2.*r);
 if(sharp>.5)k=.31*exp(-5.*r)+1.12*exp(-81.*r)+1.78*exp(-min(p.x,p.y)*40.)*pow(1.-max(p.x,p.y),2.);
 gl_FragColor=vec4(col,k*alpha);
 }`});
 let cloud=new T.Points(geo,mat);cloud.renderOrder=8;cloud.frustumCulled=false;scene.add(cloud);

 // A flared, scalloped lamella with a falling lip. Both the live camera and
 // its reflection see the same mesh and the same droplet trajectories.
 const veil=new T.Mesh(new T.PlaneGeometry(1,1,544,20),new T.ShaderMaterial({
  uniforms:U,side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float act;
   varying vec3 pos;
   varying vec4 uvw;
   void main(){
    float age=clamp((act-2.981)/1.45,0.,1.);
    float a=uv.x*6.2831853, f=uv.y;
    float bias=.5+.29*cos(a*5.+1.6)+.21*sin(a*8.);
    float teeth=.5+.5*sin(17.*a+.48*sin(7.*a)+1.1*sin(4.*a));
    float tine=pow(teeth,2.8)*(.29+.85*bias);
    float phase=age*(1.12-.23*bias);
    float loft=sin(3.14159*pow(min(1.,phase),.71));
    float r=.025+1.01*pow(age,.75)+(.14*f*f+.115*pow(f,5.)+.119*tine*f*f*f)*loft;
    r+=loft*(.016*sin(a*13.+f*6.-9.*age)+.019*sin(a*6.+f*3.+age*6.));
    float lip=(.312+.11*bias+.058*cos(9.*a)+.044*sin(4.*a)+.62*tine);
    float y=.008+loft*(f*(lip-.49*tine)+.49*pow(f,3.)*tine);
    y+=.022*loft*f*sin(26.*a-6.*f+age*6.);
    pos=vec3(cos(a)*r,y,sin(a)*r);
    uvw=vec4(a,f,age,tine);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }`,
  fragmentShader:`
   varying vec3 pos;
   varying vec4 uvw;
   void main(){
    float a=uvw.x,f=uvw.y,t=uvw.z;
    float opacity=smoothstep(.0,.061,t)*(1.-smoothstep(.69,.988,t));
    float stria=sin(a*76.+4.*sin(13.*a+f*2.)-3.*f+7.*t);
    vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
    vec3 view=normalize(cameraPosition-pos);
    float glancing=1.-abs(dot(n,view));
    vec3 ray=reflect(-view,n);
    float gleam=pow(max(0.,1.-abs(ray.y-.13+.06*stria)),14.);
    float caustic=pow(.5+.5*sin(26.*f+1.9*stria-9.*t+ray.x*4.),7.);
    float edge=exp(-abs(1.-f)*64.);
    float glint=1.3*pow(glancing,3.)+.58*gleam+.12*caustic+1.6*edge;
    float shade=.5+.5*sin(3.*a+ray.y*1.7+sin(5.*a));
    vec3 prism=mix(vec3(.26,.69,1.),vec3(1.,.48,.74),shade);
    vec3 color=vec3(.042,.09,.22)+prism*(.19+.39*f+.052*stria)+vec3(.56,.21,.14)*(1.-f)*(1.-f);
    color+=mix(prism,vec3(.95,.97,1.),.62)*glint;
    gl_FragColor=vec4(color,opacity*(.25+.47*glint+.10*f));
   }`,extensions:{derivatives:true}
 }));
 veil.renderOrder=3;veil.frustumCulled=false;scene.add(veil);
 // Tapered filaments trail the falling star, then follow three turning
 // swells of the spray skywards, around a common rising axis.
 const sails=new T.Group();
 for(let lane=0;lane<3;lane++){
  const mat=new T.ShaderMaterial({
   uniforms:{...U,lane:{value:lane}},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    uniform float act,tick,lane;uniform vec3 tear;
    varying vec3 dye;varying vec3 rib;
    void main(){
     float t=act, u=uv.x, v=uv.y*2.-1.;
     float spin=t*1.21+tick*.39;
     
     float d=u*1.81;
     float a=lane*2.094+3.15*u+spin;
     float r=.14+.85*u*u+.20*(1.-smoothstep(.1,2.8,t));
     float opacity=(1.-smoothstep(2.68,3.11,t))*(.4+.6*smoothstep(.25,2.,t));
     vec3 p=tear+vec3(cos(a)*(r+.041*v),d-.11+v*.051,sin(a)*(r+.041*v));
     if(t>3.1){
       float k=clamp((t-3.26-.088*lane)/2.67,0.,1.);
       float h=(.09+2.61*k)*u;
       float arc=sin(3.14159*u);
       a=lane*2.094+1.9+5.91*k+u*(1.45+3.95*k)+.56*sin(4.*u+lane);
       r=(.11+.33*u+1.11*arc)*(.26+1.02*sin(3.14159*k))+.066*v;
       float lift=arc*(.39+.46*k)+.074*sin(3.*a)*arc;
       p=vec3(cos(a)*r,h+lift+.08*v+.03,sin(a)*r);
       opacity=.8*(1.-smoothstep(4.01,5.14,t))*smoothstep(.0,.18,k)*(1.-smoothstep(.69,1.,k));
     }
     rib=vec3(v,u,opacity);
     dye=mix(mix(vec3(.41,.79,1.),vec3(1.,.48,.76),step(.5,lane)),vec3(1.,.82,.48),step(1.5,lane));
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    varying vec3 dye;varying vec3 rib;
    void main(){
     float v=rib.x,u=rib.y;
     float k=.64*exp(-abs(v)*25.)+.11*exp(-abs(v)*3.)+.16*exp(-abs(v-.42)*38.);
     gl_FragColor=vec4(dye,k*rib.z*pow(max(.0,4.*u*(1.-u)),.64));
    }`
  });
  const turn=new T.Mesh(new T.PlaneGeometry(1,1,112,2),mat);
  turn.frustumCulled=false;turn.renderOrder=4;sails.add(turn)
 }
 scene.add(sails);

 const waterSeed=[];
 for(let j=0;j<17;j++) {
   let at=(j+.25)*Math.PI*2;
   let a=at/17;
   for(let n=0;n<10;n++)a=(at-.48*Math.sin(7*a)-1.1*Math.sin(4*a))/17;
   for(let b=0;b<6;b++)waterSeed.push(a,b?(.05+.92*(.5+.5*Math.sin((j+1)*4.91+b*21.63))):0,.5+.5*Math.cos(j*14+b*12));
 }
 const beads=new T.BufferGeometry();
 beads.setAttribute('position',new T.Float32BufferAttribute(waterSeed,3));
 const droplets=new T.Points(beads,new T.ShaderMaterial({
  uniforms:U,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float act; uniform vec2 screen;
   varying float alpha;varying vec3 tone;
   void main(){
    float a=position.x,b=position.y,j=position.z;
    float age=clamp((act-2.981)/1.45,0.,1.);
    float bias=.5+.29*cos(a*5.+1.6)+.21*sin(a*8.);
    float tine=.29+.85*bias;
    float loft=sin(3.14159*pow(min(1.,age*(1.12-.23*bias)),.71));
    float r=.025+1.01*pow(age,.75)+(.255+.119*tine)*loft;
    r+=loft*(.016*sin(a*13.+6.-9.*age)+.019*sin(a*6.+3.+age*6.));
    float lift=.312+.11*bias+.058*cos(9.*a)+.044*sin(4.*a)+.62*tine;
    float y=.008+loft*(lift+.022*sin(26.*a-6.+age*6.));
    float dt=max(0.,age-.093-.054*j);
    y+=loft*b*dt*(4.+3.14*j-7.4*dt);
    r+=b*dt*(1.5+.72*j);
    a+=b*dt*(j-.5)*1.17;
    vec4 v=viewMatrix*vec4(r*cos(a),y,r*sin(a),1.);
    gl_Position=projectionMatrix*v;
    float rad=mix(1.,.64,step(.001,b))*(1.-.56*b)*(.022+.027*j)*(.53+.47*loft);
    gl_PointSize=clamp(rad*screen.y/max(.2,-v.z),1.,50.);
    alpha=smoothstep(.048+.15*b,.18+.15*b,age)*(1.-smoothstep(.54,.98,age))*smoothstep(.01,.17,y);
    tone=mix(vec3(.32,.67,1.),vec3(1.,.53,.74),.5+.5*sin(a*3.));
   }`,
  fragmentShader:`
   varying float alpha;varying vec3 tone;
   void main(){
    vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);
    float spec=exp(-18.*dot(q+vec2(.33,.44),q+vec2(.33,.44)));
    vec3 c=tone*(.57+.5*q.y+.55*d)+vec3(.66,.85,1.)*(.63*exp(-abs(d-.75)*8.)+spec*1.55);
    gl_FragColor=vec4(c,alpha*(1.-smoothstep(.71,1.,d)));
   }`
 }));
 droplets.frustumCulled=false;droplets.renderOrder=9;scene.add(droplets);
 return t=>{droplets.visible=veil.visible=t<4.44;sails.visible=t<5.98};
};

// Splash crown in lake coordinates. Each curtain follows the trailing point
// of entry. Its lip is advected outwards and breaks up into ballistic foam.
window.surgeFX=function(T,scene,U){
 const root=new T.Group();scene.add(root);
 const local={...U,act:{value:0},ageBeat:{value:-1},intensity:{value:1},stride:{value:1}};
 let seed=8485924;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const add=(g,vert,frag,order,particles=false,emissive=false)=>{
   const mat=new T.ShaderMaterial({uniforms:local,transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:emissive?T.AdditiveBlending:T.NormalBlending,vertexShader:vert,fragmentShader:frag});
   mat.forceSinglePass=true;
   const m=particles?new T.Points(g,mat):new T.Mesh(g,mat);
   m.renderOrder=order;m.frustumCulled=false;root.add(m);return m
 };
 function seeds(n){
  const g=new T.BufferGeometry(),a=new Float32Array(n*3),b=new Float32Array(n*3);
  for(let i=0;i<n*3;i++){a[i]=rnd();b[i]=rnd()}
  g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('j',new T.BufferAttribute(b,3));return g
 }
 const shared=`
 uniform float act,tick,intensity,stride,ageBeat;
 uniform vec2 screen;
 float teeth(float a,float f){
   return .51+.24*sin(6.*a+f)+.15*sin(17.*a+f*3.)+.105*cos(37.*a-f*4.)
          +.067*cos(93.*a+f)+.042*sin(164.*a+f*5.);
 }
 float curtain(float a,float t,float id){
   float side=.36+.64*abs(cos(a));
   float impulse=(2.77+1.64*teeth(a,id+1.2*t)+.44*sin(4.*a))*side;
   return max(0.,t*(impulse-3.68*t))*(1.-.135*id);
 }
 `;
 // Separate launch bands travel down the spine. Every strip and every
 // droplet samples the same launch field. The peaks fall under gravity.
 const hydro=shared+`
  uniform float descent;
  float plunge(){return step(0.,descent);}
  float since(float a,float id){
    return act-5.53-id*(.39+.19*plunge())-.043*sin(6.*a+id)-.018*sin(17.*a-id);
  }
  vec4 jet(float a,float id){
    float m=a+id*1.84;
    float b=.5+.5*sin(4.*m+.84*cos(9.*m));
    float n=.47+.18*sin(5.*m)+.154*sin(12.*m-1.)+.11*cos(m*23.)+.074*sin(m*42.)+.04*cos(m*89.);
    float side=abs(cos(a));
    float front=smoothstep(.56,.99,sin(a));
    float power=(.455+.54*side+.14*b-.092*front)*(1.-.095*id);
    float up=power*(2.65+2.61*n+1.04*b+.45*plunge());
    float outflow=.84+.84*n+.43*side+.37*cos(9.*m+.4);
    return vec4(up,outflow,.46+.12*id+.32*n,n);
  }
  vec3 center(float id){
    return vec3(-.51-id*(.19+.31*plunge()),0.,.07+.085*id);
  }
  vec3 shoot(float a,float id,float r,float y){
    return center(id)+vec3(r*cos(a),y,.9*r*sin(a));
  }
 `;
 const sheet=new T.PlaneGeometry(1,1,420,22);
 const walls=[];
 for(let id=0;id<3;id++){
   const wall=add(sheet,hydro+`
    varying vec4 film;
    varying vec3 w;
    void main(){
      float id=${id}.0;
      float a=6.283185*uv.x+id*.75;
      float u=uv.y,t=max(0.,since(a,id));
      vec4 J=jet(a,id);
      float grad=.17+.83*u;
      float v=t*(.42+.58*grad);
      float roll=smoothstep(.12,.74,t);
      float flap=sin(17.*a+4.*u+id+sin(a*32.))*.058+.031*cos(51.*a-2.*u+id);
      float lip=smoothstep(.68,1.,u);
      float r=J.z+.09*t+J.y*v*(.39+.53*u*u)+.15*roll*lip+flap*(.51+u);
      float h=max(0.,u*(v*(J.x*(.81+.19*grad)-4.14*v))+.06*u);
      h*=1.-.37*lip*roll;
      h+=u*flap*min(1.,3.5*t); h*=.81;
      vec3 p=shoot(a+.022*sin(9.*a+id)*u,id,r,h-.036);
      w=(modelMatrix*vec4(p,1.)).xyz;
      float open=smoothstep(.0,.096,t)*(1.-smoothstep(.36,1.03,t))*smoothstep(.21,1.01,distance(w,cameraPosition));
      film=vec4(a,u,open*smoothstep(.006,.14,h),t);
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`,`
     uniform float intensity;uniform sampler2D tex;
     varying vec4 film;varying vec3 w;
     void main(){
       float a=film.x,u=film.y,t=film.w;
       vec2 p=vec2(14.7*a+1.46*sin(12.*a)+2.*u,u*4.4-2.1*t);
       vec2 shift=texture2D(tex,p*.0022).rg-.5;
       p+=shift*1.81;
       float cloud=texture2D(tex,p/256.).g;
       float layer=texture2D(tex,p*.0123).b;
       float grit=texture2D(tex,p*.041).r;
       float fine=texture2D(tex,p*.156).g;
       float noise=.38*cloud+.30*layer+.21*grit+.11*fine;
       float neck=smoothstep(.47,.9,u);
       float threshold=.168+.205*u+.214*neck+.168*t;
       float lace=smoothstep(threshold-.046,threshold+.09,noise)*(1.-smoothstep(.83,1.,u));
       float granular=smoothstep(.31,.68,noise+.07*neck+.14*layer-.12*shift.y);
       vec3 N=normalize(cross(dFdx(w),dFdy(w))+vec3(1.e-8));
       N=normalize(N+.27*vec3(grit-.5,fine-.5,layer-.5));
       vec3 eye=normalize(cameraPosition-w);
       float rim=pow(1.-min(1.,abs(dot(N,eye))),2.);
       float sheen=pow(max(0.,1.-abs(reflect(-eye,N).y-.22)),9.);
       float light=.16+.45*u+.19*cos(a-1.)+.28*cloud;
       vec3 body=mix(vec3(.032,.087,.154),vec3(.27,.49,.65),light);
       body+=vec3(.65,.81,.91)*(.47*rim+sheen*.6);
       vec3 crest=mix(vec3(.25,.34,.47),vec3(.86,.924,1.),light*.75+grit*.35);
       crest+=vec3(.11,.049,.047)*smoothstep(-.65,.53,cos(a));
       vec3 c=mix(body,crest,.2+.7*granular);
       c+=vec3(.93,.95,1.)*.46*smoothstep(.65,.92,layer*.22+fine*.78)*(.4+.6*neck);
       gl_FragColor=vec4(c,film.z*lace*(.56+.35*granular)*intensity);
     }`,8+id);
   wall.material.extensions.derivatives=true;
   walls.push(wall)
 }
 const spray=add(seeds(23500),hydro+`
   attribute vec3 j;
   varying vec4 color;
   varying vec3 stretch;
   void main(){
     float id=floor(position.z*3.);
     float a=6.283185*position.x;
     float seed=position.y;
     float spume=step(.91,seed);
     float flock=floor(a*12.)/12.+.043;
     a=mix(a,flock,.25+.54*j.x);
     vec4 J=jet(a,id);
     float t=max(0.,since(a,id)-.03-.21*pow(j.x,2.));
     float wind=.12*cos(a*17.)+.19*(j.x-.5);
     float speed=J.y*(.64+.92*j.y)+.61*spume;
     float vy=J.x*(.55+.66*seed)+.85*(j.z-.37)+.48*spume;
     float drag=t/(1.+.36*t);
     float r=J.z+speed*drag+.22*(j.y-.5);
     float y=t*(vy-4.05*t)+.086*j.x;
     vec3 p=shoot(a+wind*t,id,r,y);
     vec3 vel=vec3(cos(a)*speed,vy-8.1*t,.9*sin(a)*speed);
     vec4 view=modelViewMatrix*vec4(p,1.);
     vec3 mot=mat3(modelViewMatrix)*vel;
     vec2 dir=vec2(mot.x,-mot.y)+vec2(view.x,-view.y)*(mot.z/max(.22,-view.z));
     float depth=max(.44,-view.z);
     float diam=.004+.027*pow(j.z,3.)+.005*(1.-seed);
     float scale=screen.y*stride/depth;
     float thick=diam*scale;
     float span=min(.016*length(dir),.051)*scale*.48;
     gl_PointSize=clamp(thick+span,1.,42.);
     gl_Position=projectionMatrix*view;
     stretch=vec3(normalize(dir+vec2(.0002)),clamp((thick+.7)/(thick+span+.5),.19,1.));
     vec3 c=mix(vec3(.39,.59,.75),vec3(.92,.956,1.),j.y);
     c+=vec3(.19,.122,.093)*(.5+.5*cos(a-.1))*j.z;
     float mask=smoothstep(.0,.083,t)*smoothstep(.016,.133,y)*(1.-smoothstep(1.07,1.84,t))*smoothstep(.65,1.52,depth);
     color=vec4(c,intensity*mask*(.44+.46*j.x)*clamp(thick+.31,.25,1.));
   }`,`
    varying vec3 stretch;varying vec4 color;
    void main(){
      vec2 p=2.*gl_PointCoord-1.;
      vec2 q=vec2(dot(p,stretch.xy),dot(p,vec2(stretch.y,-stretch.x))/stretch.z);
      float d=dot(q,q);
      float sheen=exp(-15.*dot(q+vec2(.24,.18),q+vec2(.24,.18)));
      gl_FragColor=vec4(color.rgb*(.87-.15*p.y+.49*sheen),color.w*(1.-smoothstep(.19,1.,d)));
    }`,13,true);
 const foam=add(seeds(9600),hydro+`
    attribute vec3 j; varying vec4 shade;
    void main(){
      float id=floor(position.z*3.);
      float a=6.283185*position.x;
      float t=max(0.,since(a,id)-.052*j.z);
      vec4 J=jet(a,id);
      float u=position.y;
      float v=t*(.64+.36*u);
      float height=max(0.,v*(J.x*(.76+.19*u)-4.11*v));
      float r=J.z+v*(.44+.68*u)*J.y+.18*t+.29*(j.y-.5);
      float y=height*(.23+.68*u)+.119+.052*J.w;
      vec3 p=shoot(a,id,r,y);
      p+=(j-.5)*(.17+.56*t);
      vec4 c=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*c;
      gl_PointSize=clamp((.019+.162*j.z*j.z+.034*t)*screen.y*stride/max(.75,-c.z),1.36,44.);
      float life=smoothstep(.0,.094,t)*(1.-smoothstep(.36,1.39,t))*smoothstep(.004,.087,p.y)*smoothstep(.71,1.94,-c.z);
      vec3 cool=mix(vec3(.26,.39,.51),vec3(.875,.94,1.),.38*j.x+.205*u+.21*J.w+.23*min(height,1.));
      shade=vec4(cool,intensity*life*(.77-.47*j.z));
    }`,`
      varying vec4 shade;void main(){
       vec2 q=gl_PointCoord*2.-1.;
       gl_FragColor=vec4(shade.rgb,shade.a*exp(-3.8*dot(q,q)));
      }`,11,true);
 // Low, wind-sheared aerosol lingers after the heavier water comes down.
 const beforeMist=seed;const vapor=add(seeds(570),hydro+`
   attribute vec3 j;
   varying vec4 lift;
   void main(){
     float id=floor(position.z*3.);
     float a=6.283185*position.x;
     vec4 J=jet(a,id);
     float t=max(0.,since(a,id)-.12*j.x);
     float s=position.y;
     float y=.016+max(.0,t*(.68*J.x*s+.51-1.47*t))+.21*j.z;
     float r=J.z+t*J.y*(.41+.61*j.y);
     vec3 p=shoot(a,id,r,y);
     p.x+=.18*t*t;
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*v;
     float size=min(.77,.074+.36*j.z+.192*t);
     gl_PointSize=clamp(size*screen.y*stride/max(.8,-v.z),2.,114.);
     float life=smoothstep(.08,.38,t)*(1.-smoothstep(.52,2.07,t));
     lift=vec4(intensity*life*smoothstep(.13,.27,y)*smoothstep(1.26,2.67,-v.z),j.x,t,J.w);
   }`,`
   varying vec4 lift;
   uniform sampler2D tex;
   void main(){
      vec2 px=gl_PointCoord*2.-1.;
      vec2 at=px*.013+vec2(lift.y,lift.z*.005);
      float k=.62*texture2D(tex,at).r+.38*texture2D(tex,at*3.8).b;
      vec3 col=mix(vec3(.49,.61,.77),vec3(.79,.89,.98),k);
      gl_FragColor=vec4(col,.29*lift.x*exp(-3.1*dot(px,px))*smoothstep(.15,.67,k));
   }`,12,true);
 seed=beforeMist;
 // The breach wave travels across the lake. Later waves open from the core
 // of the bouquet in camera-facing planes and respond to each audio transient.
 const rings=add(seeds(11400),shared+`
 attribute vec3 j;
 varying vec4 color;
 void main(){
   float x=position.x,k=floor(2.99*position.y);
   float a=6.283185*x;
   bool heart=ageBeat>=0.;
   bool water=act<9.8;
   float age=heart?ageBeat:(water?act-5.51:act-14.82);
   float u=max(0.,age-(.054*k+.038*j.x)*(heart?.66:1.));
   float spread=1.-exp(-(heart?5.3:1.51)*u);
   float haze=.026+.51*pow(j.z,5.);
   float r=(heart?.79:1.)+spread*(heart?3.22:5.61)+.12*k;
   r+=.055*sin(6.*a+age)+haze*(j.y-.5)+.16*u*sin(12.*a-k);
   vec3 p=vec3(cos(a)*r,3.04+r*sin(a),.14+k*.21+.27*r*cos(2.*a+k)+.4*haze);
   if(water){
     r=.57+u*(2.27+.46*k)+haze+.08*cos(9.*a);
     p=vec3(-.49+cos(a)*r,.136+.10*sin(5.*a+k)+haze*(.6+.54*j.x),sin(a)*r);
   }
   float alpha=smoothstep(0.,.079,u)*(1.-smoothstep(.16,heart?.59:1.33,u))*(.23+.55*j.x);
   vec4 eye=viewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*eye;
   gl_PointSize=clamp(screen.y*(.012+.023*position.z+.13*step(.974,j.z))/max(1.,-eye.z),1.,41.);
   vec3 ice=mix(vec3(.31,.69,1.),vec3(.98,.65,.92),position.z);
   vec3 gold=mix(vec3(1.,.29,.39),vec3(1.,.88,.56),j.z);
   color=vec4(water||k>1.5?ice:gold,alpha*intensity*(1.-.45*j.z)*smoothstep(.5,2.,-eye.z));
 }`,`
 varying vec4 color;
 void main(){
   vec2 q=gl_PointCoord*2.-1.;
   gl_FragColor=vec4(color.rgb,exp(-6.6*dot(q,q))*color.a);
 }`,13,true,true);
 // Continuous helical streams feed the underside of the bud. Flow follows
 // the moving central flower while the outside spirals open into branches.
 const fountains=add(seeds(14500),shared+`
 attribute vec3 j;varying vec4 color;
 void main(){
   float lane=floor(position.y*5.);
   float u=fract(position.x-.34*position.z+.49*act);
   float fan=smoothstep(11.64,13.77,act);
   float t=smoothstep(10.4,11.87,act);
   float y=.07+u*t*(2.65+.24*fan);
   float m=sin(u*3.1415926);
   float theta=u*8.4+lane*1.2566-act*2.52+(.21+.21*fan)*sin(u*10.+lane+tick);
   float spray=.016+.21*pow(j.z,3.)+.086*fan;
   float r=.025+.38*pow(1.-u,5.)+m*(.27+.095*lane)+u*(.048+fan*.94);
   r+=spray*(j.x-.5);
   vec3 p=vec3(r*cos(theta)-.16*u*(1.-fan),y,r*sin(theta)+.48*u*u);
   p+=spray*(j-.5);
   vec4 eye=viewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*eye;
   float flare=step(.991,j.x);
   gl_PointSize=clamp(screen.y*(.012+.018*position.z+.093*flare)/max(.9,-eye.z)*stride,1.,32.);
   vec3 tint=mix(vec3(.20,.66,1.),vec3(1.,.58,.29),step(2.5,lane));
   tint=mix(tint,vec3(1.,.34,.77),u*u);
   color=vec4(tint,(.20+.61*j.y+.38*flare)*intensity*smoothstep(10.53,11.48,act)*
      (1.-smoothstep(12.18,13.78,act))*(1.-smoothstep(.79,1.,u)*.62));
 }`,`
 varying vec4 color;
 void main(){
   vec2 q=gl_PointCoord*2.-1.;
   gl_FragColor=vec4(color.rgb,color.a*exp(-8.8*dot(q,q)));
 }`,5,true,true);
 // Curled rose petals travel up with the spiral and float out through it.
 const pg=new T.InstancedBufferGeometry(),leaf=new T.PlaneGeometry(2,2,7,6);
 pg.setIndex(leaf.index);pg.setAttribute('position',leaf.attributes.position);
 const wind=new Float32Array(186*4);
 for(let i=0;i<wind.length;i++)wind[i]=rnd();
 pg.setAttribute('wind',new T.InstancedBufferAttribute(wind,4));pg.instanceCount=wind.length/4;
 const petals=add(pg,shared+`
 attribute vec4 wind;varying vec4 lut;varying vec2 face;
 vec2 turn(vec2 p,float a){float s=sin(a),c=cos(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
 void main(){
   float z=wind.z;
   float u=act-10.24-wind.x*1.32;
   float open=smoothstep(.02,1.44,u);
   float snap=max(.0,act-14.73-.51*wind.y);
   float outwards=1.-exp(-1.71*snap);
   float a=wind.y*6.28318-.82*tick+.8*open;
   float r=.33+open*(.8+1.64*z)+outwards*(.22+2.77*wind.x);
   float y=3.14+(wind.w-.55)*4.72-.27*u+.69*sin(2.*a)+outwards*(2.98*wind.y+.37)-.121*snap*snap;
   vec3 center=vec3(r*cos(a),max(.03,y),r*sin(a));
   vec3 p=position;face=p.xy;
   p.x*=.63*sqrt(max(.025,1.-.865*p.y*p.y))*(1.+.39*p.y);
   p.z+=.58*p.x*p.x-.21*p.y*p.y-.23*p.y+.15*p.x;
   p.y+=.125*abs(p.x)+.053*sin(4.*p.x+wind.z*3.);
   p.xz=turn(p.xz,tick*(1.6+wind.z)+wind.w*17.);
   p.xy=turn(p.xy,wind.w*5.+tick*(.91+.44*z));
   p.yz=turn(p.yz,a*2.1);
   float size=(.024+.069*z*z)*open*(1.+.32*outwards);
   vec4 eye=viewMatrix*vec4(center+p*size,1.);
   gl_Position=projectionMatrix*eye;
   lut=vec4(wind.x,p.z+.45,wind.y,smoothstep(.42,1.64,-eye.z)*smoothstep(.18,.89,u)*
       (1.-smoothstep(2.,5.7,snap))*smoothstep(.05,.72,y));
 }`,`
 varying vec4 lut;varying vec2 face;
 void main(){
   float rim=smoothstep(.78,1.,max(abs(face.x),abs(face.y)));
   vec3 shade=mix(vec3(.49,.044,.17),vec3(1.,.52,.61),lut.x);
   if(lut.x<.26)shade=vec3(.34,.59,.94);
   vec3 col=shade*(.65+.52*lut.y+.21*face.y)+rim*.32*vec3(1.,.79,.72);
   gl_FragColor=vec4(col,lut.w*.91);
 }`,12);
 return function update(t,h,age,quality,quiet,v,fall){
  const landing=fall>=2.42&&fall<4.33&&v;
  local.act.value=landing?5.52+(fall-2.42)*1.34:t;
  if(landing){
    root.rotation.y=-v.heading;
    root.scale.set(2.19,.87,1.77);
    root.position.set(v.x+1.91*Math.cos(v.heading),0,v.z+1.91*Math.sin(v.heading));
  }else{root.position.set(0,0,0);root.scale.setScalar(1);root.rotation.y=0}
  local.ageBeat.value=age;local.intensity.value=(quiet?.62:1)*(landing?1.-Math.min(1,Math.max(0,(fall-3.41)/.54)):1.);
  const full=t<.001,wet=!!landing||t>=5.505&&t<9.52;
  for(const m of walls)m.visible=wet||full;
  vapor.visible=foam.visible=spray.visible=wet||full;
  fountains.visible=full||h<0&&t>10.51&&t<13.8;
  rings.visible=full||h<0&&(age>=0||t>14.82&&t<16.43);
  petals.visible=full||h<0&&t>10.24&&t<21.02;
  const q=quality<.27?.56:quality<.69?.82:1;
  local.stride.value=Math.min(1.38,1/Math.sqrt(q));
  spray.geometry.setDrawRange(0,Math.floor(q*23500));
  foam.geometry.setDrawRange(0,Math.floor(q*9600));
  fountains.geometry.setDrawRange(0,Math.floor(q*14500));
  rings.geometry.setDrawRange(0,Math.floor(q*11400));
 }
};
