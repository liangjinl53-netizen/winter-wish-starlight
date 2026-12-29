window.dust=function(T,scene,U,rand){
 const n=33500,xyz=[],spark=[];
 for(let i=0;i<n;i++){xyz.push(rand(),rand(),rand());spark.push(rand(),rand(),rand());}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('spark',new T.Float32BufferAttribute(spark,3));
 U.tear={value:new T.Vector3()};U.wish={value:new T.Vector3(0,0,-1)};U.wtime={value:-20};
 const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`
 attribute vec3 spark;
 uniform float tick,act,secret,power,wtime;uniform vec2 screen;uniform vec3 tear,wish;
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
  float dh=h<0.?t-mix(10.5,15.11,accent):h-.38;
  float prog=max(0.,dh-(h<0.?mix(.52,.158,accent):.52)*q);float drive=1.-exp(-1.64*prog);
  float speed=(1.+8.*y*y)*drive;
  float height=v*speed+1.62*prog-.74*prog*prog;
  float r=sqrt(1.-v*v)*speed;
  if(h<0.){r+=accent*(1.24+.32*p);height*=mix(1.,.65,accent);}
  w=vec3(r*cos(a),max(.05,3.16+height),r*sin(a));
  bright=(1.-sm(.59,3.47,prog))*sm(0.,.085,prog)*1.08;sz=1.21+.65*q;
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
 }else if(j<.94){ // warp past the camera with the swarm
  float weight=sm(1.,3.65,h)*(1.-sm(6.08,9.,h));
  float r=.58+6.*y*y;float an=a+h*.44+.084*r;
  w=vec3(r*cos(an),3.2+r*sin(an),4.-67.*fract(p-h*.24));
  bright=weight*(1.-sm(12.,25.,abs(cameraPosition.z-w.z)));sz=1.85;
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
