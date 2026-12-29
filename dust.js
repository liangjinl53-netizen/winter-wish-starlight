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
  bright=sm(3.06,4.54,t)*fade*(1.-sm(.73,.99,s)*.96)*(.77-.58*open);sz=.66+.36*p;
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
   float age=max(.0,t-3.-.43*q);
   r=age*(.51+3.15*p);w=vec3(r*cos(a),age*(1.+y*5.-4.44*age),r*sin(a));
   bright=.345*sm(3.,3.11,t)*(1.-sm(.5,1.45,age))*step(.01,w.y);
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
   bright=.096*sm(.0,.29,along)*(1.-sm(.76,1.,along))*(1.-sm(2.48,3.,t));
   sz=.57+.54*z;
  }
 }else if(j<.798){
  float d=.25+pow(x,.71)*3.85;float an=tick*.28+7.6*d+1.28*v+2.28*pow(y,3.);
  w=vec3(d*cos(an),.026+.24*pow(q,4.)+.032*sin(7.*d+tick*1.4),d*sin(an));
  bright=(.21+power*.24+.46*exp(-abs(t-3.6)))*fade*(1.-sm(.15,1.23,t)+sm(2.66,3.42,t));sz=.73;
 }else if(j<.94){ // warp past the camera with the swarm
  float weight=sm(1.,3.65,h)*(1.-sm(6.08,9.,h));
  float r=.58+6.*y*y;float an=a+h*.44+.084*r;
  w=vec3(r*cos(an),3.2+r*sin(an),4.-67.*fract(p-h*.24));
  bright=weight*(1.-sm(12.,25.,abs(cameraPosition.z-w.z)));sz=1.85;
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
};
