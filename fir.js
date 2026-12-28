// Winter Wishes - procedural alpine fir. All units in the original camera's world space.
((root)=>{
 'use strict';
 const PI=Math.PI,T=2*PI,C=Math.cos,S=Math.sin;
 const add=(p,q,s=1)=>[p[0]+q[0]*s,p[1]+q[1]*s,p[2]+q[2]*s];
 const sub=(a,b)=>add(a,b,-1), mul=(a,s)=>a.map(x=>x*s);
 const unit=v=>mul(v,1/(Math.hypot(...v)||1));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const up=[0,1,0],polar=(a,r,y)=>[S(a)*r,y,C(a)*r];
 function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
 // Paint small groups of needles, including both the blue underside and fresh snow on top.
 function needleAtlas(){
  const a=document.createElement('canvas'); a.width=1024;a.height=512;
  const g=a.getContext('2d'),rand=random(3918);
  g.lineCap='round';
  function stroke(x,y,u,v,w,color){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=w;g.stroke();
  }
  for(let n=0;n<8;n++){
    g.save();g.translate(n%4*256,Math.floor(n/4)*256);
    let frost=[.03,.085,.16,.24,.4,.5,.62,.81][n];
    function sprig(x,y,u,v,size,level){
      const X=u-x,Y=v-y,d=Math.hypot(X,Y),dx=X/d,dy=Y/d;
      stroke(x,y,u,v,size*.21,'#4e3b3b');
      for(let pass=0;pass<3;pass++){
       const icy=rand()<frost;
       for(let j=0;j<d*.34;j++){
        const t=j/(d*.34),w=(.55+rand()*.65)*size*(1-.42*t*t),
         side=(j%2<1?1:-1)*(.28+rand()*.7),l=w*(.44+.68*t+.23*rand()),
         x1=x+t*X,y1=y+t*Y,x2=x1+dx*l-dy*w*side,y2=y1+dy*l+dx*w*side;
        const snow=(icy&&pass===2)||rand()<frost*(pass===2?.75:.12);
        const k=(.64+.47*rand())*(.6+.4*t);
        const pal=snow?[233,230,247]:[[11,37,47],[21,87,76],[55,141,109]][pass];
        const rgb=pal.map(c=>Math.floor(c*k));
        stroke(x1,y1,x2,y2,(snow?3.7:1.67)+1.63*rand(),'rgb('+rgb.join(',')+')');
        if(snow&&pass===2&&rand()<.56)stroke(x2,y2,x2+rand()*4,y2-1,2+rand()*6,'#fff2fa');
       }
      }
    }
    stroke(128,250,128,23,7,'#543e3b');
    for(let i=0;i<14;i++){
      const t=i/14,side=i%2?1:-1;
      sprig(128,237-t*155,128+side*(72+rand()*22)*(1-.67*t*t),194-t*155-rand()*12,25-5*t,0);
    }
    sprig(128,221,128,29,24,1);
    g.restore();
  }
  return a;
 }
 function geometry(){
  const rand=random(8081225),leaves=[],metal=[],lamps=[];
  const fine=random(44708);
  const gold=[1,.64,.27],rose=[.98,.28,.42],berry=[.75,.055,.17],pearl=[.98,.86,.76];
  const colorSet=[gold,rose,berry,pearl,[1,.57,.61],[.83,.29,.32],[.96,.75,.48]];
  const lampSet=[[1,.64,.28],[1,.82,.52],[1,.41,.53],[1,.72,.42],[1,.89,.70]];
  let balls=0;
  const lamp=(p,sz,color)=>lamps.push(...p,...color,sz,rand()*T);
  const vert=(p,n,col,kind)=>metal.push(...p,...n,...col,kind);
  function tube(a,b,r0,r1,col,kind=0,count=6){
   const z=unit(sub(b,a)),x=unit(cross(z,Math.abs(z[1])>.9?[1,0,0]:up)),y=cross(x,z);
   const radial=i=>add(mul(x,C(T*i/count)),y,S(T*i/count));
   let nx=radial(0),p=add(a,nx,r0),q=add(b,nx,r1);
   for(let i=1;i<=count;i++){
    const ny=radial(i),u=add(a,ny,r0),v=add(b,ny,r1);
    vert(p,nx,col,kind);vert(u,ny,col,kind);vert(q,nx,col,kind);
    vert(q,nx,col,kind);vert(u,ny,col,kind);vert(v,ny,col,kind);
    nx=ny;p=u;q=v;
   }
  }
  function bead(p,r,col,kind=1,ns=12,nt=8){
    const row=(j)=>Array.from({length:ns+1},(_,i)=>polar(i*T/ns,S(PI*j/nt),C(PI*j/nt)));
    const v=n=>vert(add(p,n,r),n,col,kind);let a=row(0);
    for(let j=0;j<nt;j++){
      const b=row(j+1);
      for(let i=0;i<ns;i++){
        if(j>0){v(a[i]);v(b[i]);v(a[i+1]);}
        if(j+1<nt){v(b[i]);v(b[i+1]);v(a[i+1]);}
      }a=b;
    }
  }
  // Five-point, champagne-cut pendants interspersed among the blown-glass balls.
  function pendant(p,r){
    const a=Math.atan2(p[0],p[2]),N=polar(a,1,0),W=polar(a+PI/2,1,0);
    const edge=i=>add(add(p,W,S(i*PI/5)*r*(i%2?.41:1)),up,C(i*PI/5)*r*(i%2?.41:1));
    for(let j=0;j<10;j++)for(const side of [-1,1]){
      const u=edge(j),v=edge(j+1),b=add(p,N,side*r*.44);
      const n=mul(unit(cross(sub(v,b),sub(u,b))),side);
      for(const x of [u,v,b])vert(x,n,[1,.71,.29],1);
    }
    lamp(add(p,N,r*.46),r*1.87,[1,.77,.36]);
  }
  function bauble(anchor,r,col,kind){
    const center=add(anchor,up,-r-.075);
    if(balls%7===1){pendant(center,r*1.16);}else bead(center,r,col,kind,r>.13?16:10,r>.13?10:7);
    tube(add(center,up,r*.92),add(center,up,r+.048),r*.26,r*.22,gold,1,8);
    tube(add(center,up,r+.042),add(anchor,up,.055),.009,.009,gold,0,4);balls++;
  }
  // Two crossed, tapered fans per shoot. Primary limbs follow a curved, weighted profile.
  function fan(a,b,side,w,id,illum,warm){
   const u0=(id%4+.003)/4,v0=(Math.floor(id/4)+.003)/2,u1=u0+.2485,v1=v0+.497;
   const p=add(a,side,-w),q=add(a,side,w),r=add(b,side,-w*.86),s=add(b,side,w*.86);
   const v=(x,u,y,c)=>leaves.push(...x,u,y,illum*c,warm);
   v(p,u0,v1,.57);v(q,u1,v1,.57);v(s,u1,v0,1);v(p,u0,v1,.57);v(s,u1,v0,1);v(r,u0,v0,1);
  }
  function shoot(a,b,w,illum,ice,warm){
    const d=unit(sub(b,a)),t=unit(cross(d,up)),f=cross(t,d),ang=rand()*.65-.325;
    const u=add(mul(t,C(ang)),f,S(ang)),v=cross(u,d);
    fan(a,b,u,w*.89,ice,illum,warm);fan(a,b,v,w*.64,Math.max(0,ice-2),illum*.9,warm);
    if(illum>.83 && fine()<.88){
      for(const sign of [-1,1]){
        const start=add(a,sub(b,a),.29+fine()*.16);
        const end=add(add(add(b,u,sign*w*(.72+fine()*.35)),v,(fine()-.4)*w*.87),d,-.05+fine()*.15);
        fan(start,end,unit(add(u,d,-.45*sign)),w*.39,Math.min(7,ice+1),illum*.98,warm);
      }
    }
  }
  for(let i=0;i<18;i++)tube([0,-3.8+.47*i,0],[0,-3.8+.47*(i+1),0],.225-.011*i,.214-.011*i,[.31,.16,.10],0,14);
  for(let band=0;band<9;band++){
   const h=band/9,count=18-band,rot=band*2.4,scale=1-.58*h;
   for(let k=0;k<count;k++){
    const a=rot+(k+rand()*.32)*T/count,r=(3.05*(1-h)+.055)*(.89+rand()*.14);
    const y=-3.00+band*.817+(rand()-.5)*.46*scale;
    const R=polar(a,1,0),W=polar(a+PI/2,1,0),sag=(.93+rand()*.29)*scale;
    const sweep=(rand()-.5)*.39*scale;
    const at=t=>add(polar(a,t*r,y+sag*(1-t)-.13*S(t*PI)+.14*scale*t*t*t),W,t*t*sweep);
    const side=.5+(rand()-.5)*.16,phase=rand()*T;
    const count2=5+Math.floor(4*(1-h)),snow=Math.floor(rand()*3);
    let prev=at(0);
    for(let j=0;j<count2;j++){
     const t=(j+1)/count2,p=at(t);
     tube(prev,p,.034*scale*(1-t)+.012,.03*scale*(1-t)+.009,[.18,.12,.12],0,4);
     prev=p;
     for(let i=-1;i<=1;i++){
      const start=at(Math.max(.025,t-(.8+rand()*.6)/count2));
      const lift=i===0?.20+rand()*.25:(rand()-.63)*.40;
      const end=add(add(add(p,R,(.12+rand()*.32)*(1-.56*t)*scale),W,i*(.2+rand()*.38)*(1-.46*t)*scale),up,lift*scale);
      const length=(.25+.12*rand())*scale;
      const heat=Math.max(0,S(phase+t*9))*.63*t;
      shoot(start,end,length,(.47+.56*t)*(.69+rand()*.51),Math.min(7,snow+Math.floor(rand()*3)+(i===0?2:0)),heat);
      if(i!==0&&t>.34){
       const sprout=add(add(end,W,i*.15*scale),up,(rand()-.28)*.35*scale);
       shoot(add(start,sub(end,start),.33),sprout,length*.63,.5+.56*t,Math.floor(rand()*6),heat);
      }
     }
     if(t>.37 && rand()<.77){
       const p1=add(add(p,W,(rand()-.5)*.57*scale),up,rand()*.36*scale);
       lamp(p1,.22+rand()*.30,lampSet[Math.floor(rand()*5)]);
     }
    }
    const tip=at(1);
    shoot(at(.75),add(add(tip,R,.17*scale),up,.18*scale),.22*scale,1.12,4+Math.floor(rand()*4),.2);
    if(band<9&&(k+band)%3!==1){
     const rr=(.102+rand()*.077)*(1-h*.51),idx=(k+band*3+Math.floor(rand()*4))%7;
     bauble(add(at(.985),R,.035),rr,colorSet[idx],idx===3?2:rand()<.28?3:1);
    }
    if(band<7&&k%2===1){
     bauble(add(add(at(.81),up,.23*scale),W,side*.73*scale),(.075+rand()*.05)*scale,rand()<.52?gold:rose,1);
    }
   }
  }
  for(let i=0;i<32;i++){
    const t=i/32,a=2.4*i;
    shoot([0,3.05+t*1.22,0],polar(a,.32*(1-t)+.045,3.41+t*1.14),.15*(1-.62*t),.92,Math.floor(rand()*6),.15);
  }
  // Warm glass bulbs along the original spiral. A second, shorter chain dips between tips.
  for(let i=0;i<230;i++){
   const t=1-Math.sqrt(1-i/230),p=root.WinterEntrance.helix(t,2);
   lamp(p,.29+rand()*.26,lampSet[i%5]);
   if(i%3===0)bead(p,.026,[1,.77,.43],4,6,4);
  }
  for(let b=0;b<8;b++){
    const h=b/9,size=(1-h),count=18-b,steps=count*6;
    let prev=null;
    for(let j=0;j<=steps;j++){
      const a=b*2.4+j*T/steps,arc=Math.sin(PI*(j%6)/6);
      const p=polar(a,2.88*size+.067-.12*arc,-2.73+b*.817-(.13*size+.05)*arc+.07*S(a*3+b));
      if(prev)tube(prev,p,.009,.009,[.91,.52,.24],1,3);
      if(j%2===0)lamp(p,.23+rand()*.16,lampSet[j%5]);
      prev=p;
    }
  }
  // Crown jewel, with a raised front and back and individually lit facets.
  const crown=[0,4.70,0],tip=i=>add(crown,[S(i*PI/5),C(i*PI/5),0],i%2?.174:.404);
  for(let i=0;i<10;i++)for(const sign of [1,-1]){
   const a=tip(i),b=tip(i+1),p=add(crown,[0,0,sign*.192]);
   const n=mul(unit(cross(sub(b,p),sub(a,p))),sign);
   for(const v of [a,b,p])vert(v,n,[1,.76,.28],5);
  }
  lamp(crown,2.5,[1,.59,.23]);
  return {leaves:new Float32Array(leaves),metal:new Float32Array(metal),lamps:new Float32Array(lamps),balls};
 }
 function create({gl,canvas,program,projection,attribute,common,f}){
  const model=geometry();
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,needleAtlas());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
  const base='precision highp float;attribute vec3 aPos;'+projection+`
    uniform float uYaw,uTilt,uCrown,uFill,uTime,uAccent;
    vec3 rot(vec3 p,float yaw){
      float c=cos(yaw),s=sin(yaw);
      p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);
      c=cos(uTilt);s=sin(uTilt);return vec3(p.x,p.y*c-p.z*s,p.z*c+p.y*s);
    }
    float grow(vec3 v){return smoothstep(0.,.23,uFill-(v.y+3.5)*.093);}
    float sideLight(vec3 p){return dot(normalize(p.xz+vec2(.0001)),vec2(-.65,.76));}
  `;
  const dissolve=`
    varying float vGrow;
    float dust(){return fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}
    void cut(){if(vGrow<.999&&vGrow<=dust())discard;}
  `;
  const leafProgram=program(base+`
    attribute vec4 aLeaf; varying vec2 vUv; varying vec3 vLight; varying float vWarm,vGrow;
    void main(){
      vUv=aLeaf.xy;
      vec3 p=rot(aPos,uYaw);float k=sideLight(p);
      vGrow=grow(aPos);vWarm=aLeaf.w+.24*max(0.,aPos.y-2.75);
      vLight=(vec3(.8,.96,1.02)+vec3(.39,.26,.21)*k+vec3(.37,.17,.34)*max(0.,-k))*aLeaf.z;
      gl_Position=project(p);
    }`,`precision highp float;uniform sampler2D uFir; varying vec2 vUv; varying vec3 vLight; varying float vWarm;
     uniform float uAccent;`+dissolve+`
     void main(){
       vec4 tex=texture2D(uFir,vUv,-.58);if(tex.a<.36)discard;cut();
       vec3 c=tex.rgb*vLight;
       c+=vec3(1.,.44,.17)*vWarm*(.18+c.g*.58);
       c+=vec3(.18,.04,.08)*c.g;
       c+=vec3(.85,.45,.20)*(1.-vGrow)*.55;
       gl_FragColor=vec4(c*(1.01+uAccent*.26),1.);
     }`);
  gl.useProgram(leafProgram);gl.uniform1i(gl.getUniformLocation(leafProgram,'uFir'),3);
  const decorProgram=program(base+`
   attribute vec3 aN,aCol;attribute float aKind;
   varying vec3 vN,vV,vColor;varying float vKind,vGrow;
   void main(){
    vec3 p;
    if(aKind>4.5){
     vec3 pivot=vec3(0.,4.70,0.);
     p=rot(aPos-pivot,uCrown)+rot(pivot,uYaw);vN=rot(aN,uCrown);
    }else{p=rot(aPos,uYaw);vN=rot(aN,uYaw);}
    vKind=aKind;vV=uEye-p;vColor=aCol;vGrow=grow(aPos);gl_Position=project(p);
   }`,`precision highp float; varying vec3 vN,vV,vColor; varying float vKind;uniform float uAccent;
   `+dissolve+`
   void main(){
    cut();vec3 n=normalize(vN),v=normalize(vV);
    vec3 r=reflect(-v,n);
    float f=pow(1.-clamp(dot(n,v),0.,1.),3.);
    float key=dot(n,vec3(-.54,.74,.4));
    vec3 c=vColor*(.30+.52*max(key,0.)+.17*n.y);
    if(vKind>.5){
     float lobe=clamp(dot(r,normalize(vec3(-.75,.79,.45))),0.,1.);
     float rim=clamp(dot(r,normalize(vec3(.84,.29,-.25))),0.,1.);
     float band=exp(-pow(abs(r.y+.29+.055*sin(12.*r.x))*6.,2.));
     vec3 glint=vec3(1.,.97,.85)*(pow(lobe,66.)*2.2+pow(lobe,10.)*.25)+vec3(1.,.54,.42)*pow(rim,39.)*2.;
     c+=vColor*(.21+.24*r.y+.25*band)+glint+vec3(1.,.73,.64)*(.45*f+.13*band);
     c+=vec3(.43,.18,.2)*max(0.,-r.y);
     float reflection=.5+.5*cos(r.x*23.+sin(r.z*43.+r.y*6.));
     c+=vec3(.95,.62,.26)*pow(reflection,10.)*band*.64;
     c+=vec3(.42,.27,.21)*pow(max(0.,dot(r,vec3(-.32,-.89,.32))),31.);
     if(vKind>1.5&&vKind<2.5)c=mix(c,vColor*(.86+.18*key),.42);
     if(vKind>2.5&&vKind<3.5&&abs(n.y+.07*sin(atan(n.z,n.x)*6.))<.095)c=mix(c,vec3(1.,.78,.32),.86);
     if(vKind>3.5)c=vec3(1.,.94,.72);
     if(vKind>4.5)c=vec3(1.,.70,.38)*(.93+.55*key)+vec3(.29,.145,.073)+glint*.47;
    }
    gl_FragColor=vec4(c*(1.+uAccent*.15)+vec3(.84,.48,.23)*(1.-vGrow),1.);
   }`);
  const lightProgram=program(base+`
   attribute vec3 aCol;attribute vec2 aInfo;varying vec3 vCol;varying float vSize,vIntensity;
   void main(){
    vec3 p=rot(aPos,uYaw);gl_Position=project(p);
    float k=.86+.14*sin(uTime*1.8+aInfo.y);
    vSize=aInfo.x;
    gl_PointSize=clamp(aInfo.x*uDpr*uResolution.y*uLens*.5/gl_Position.w,3.,134.);
    vIntensity=grow(aPos)*k*(1.+uAccent*.52);vCol=aCol;
   }`,`precision mediump float; varying vec3 vCol;varying float vSize,vIntensity;
   void main(){
     vec2 uv=(gl_PointCoord-.5)*2.;
     float r2=dot(uv,uv); if(r2>1.)discard;
     float halo=.22*exp(-r2*4.)+.58*exp(-r2*24.);
     float core=1.5*exp(-r2*153.);
     if(vSize>1.){halo*=.97;core*=.23;}
     gl_FragColor=vec4(vCol*halo+mix(vCol,vec3(1.),.39)*core,vIntensity);
   }`);
  function stored(data){
   const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b;
  }
  // Different depths for the orbit, branch dust, free sparks, glints and snow reflections.
  const dust=[];
  const seeds=random(1234781);
  for(const [type,n] of [[0,3600],[1,2600],[2,930],[3,108],[4,1450],[5,180]]){
   for(let j=0;j<n;j++){
    dust.push(j/n,seeds(),seeds(),seeds(),seeds(),seeds(),seeds(),type);
   }
  }
  const stars=stored(new Float32Array(dust));
  canvas.dataset.halo=String(dust.length/8);
  const sparkle=program(base+`
   attribute vec4 aScatter,aFlow;
   varying vec3 vLight;varying float vMode,vGain,vTurn;
   void main(){
    float mode=aFlow.w;float t=aScatter.x;float u=aScatter.y;float v=aScatter.z;float s=aScatter.w;
    float jitter=aFlow.x+aFlow.y+u-1.5;
    float phase=6.2831853*s;float age=uTime*(.22+.18*u)+phase;
    float k=.5+.5*sin(age*4.2+cos(uTime*.73+t*6.));
    float life=.28+.72*k*k;
    float H=fract(t+uTime*.012);float theta=6.2831853*v+uTime*.14;
    float radius=(1.-H)*3.05+.25;
    float size=.04+.079*s*s;
    vMode=0.;vTurn=.05+.32*sin(age*.6);
    vLight=mix(vec3(1.,.39,.24),vec3(1.,.87,.54),aFlow.z);
    if(aFlow.z<.24)vLight=vec3(1.,.54,.74);
    if(aFlow.z>.89)vLight=vec3(.72,.82,1.);
    vGain=life*.83;
    float y=0.;
    if(mode<.5){
      H=fract(t+uTime*.017);
      float spread=.09+.45*u*u;
      theta=H*21.99115+.15+spread*(v-.5);
      radius=(1.-H)*3.33+.13+jitter*spread+.14*sin(3.*age+H*24.);
      y=H*7.9-3.2+spread*(aFlow.z-.5)*1.55;
      vGain=life*(.5+.45*v);
      vLight=mix(vLight,vec3(1.,.48,.7),.49);
    }else if(mode<3.5){
      float reach=mode<1.5?.74:mode<2.5?2.1:1.46;
      radius+=.06+reach*pow(u,1.66)+sin(age*1.6)*.1;
      y=-3.24+H*8.33+.15*sin(age);
      if(mode>1.5){
        vGain*=.94;
        size=.06+.13*s*s;
        if(mode>2.5){
         vMode=1.;size=.24+.53*u*u+.27*k*k*k;
         vGain=(.04+1.56*pow(k,5.))*(.66+.4*s);
        }
      }
    }else if(mode<4.5){
      theta=t*6.283185+uTime*.055;
      radius=3.22+jitter*.77+.27*sin(theta*3.+uTime*.31);
      y=-3.59+.30*v*v;size=.043+.095*s*s;vGain=life*.71;
      vLight=mix(vec3(1.,.34,.46),vec3(1.,.73,.41),v);
    }else{
      theta=t*6.283185+uTime*.15;
      y=4.68+jitter*.81;
      radius=.19+v*1.17;size=.055+.103*s;vGain=life*.79;
    }
    vGain*=smoothstep(.0,.085,H)*(1.-smoothstep(.946,1.,H));
    vec3 p=vec3(sin(theta)*radius,y,cos(theta)*radius);
    vec3 w=rot(p,uYaw);
    float edge=abs(dot(normalize(w.xz+vec2(.0001)),normalize(uRight.xz)));
    float across=mode<.5||mode>3.5?1.:mix(.49,1.23,edge*edge);
    vGain*=smoothstep(-.09,.18,uFill-(y+3.5)*.093)*across*min(1.,uFill*4.)*(1.+.38*uAccent);
    gl_Position=project(w);
    gl_PointSize=clamp(size*uDpr*uResolution.y*uLens*.5/gl_Position.w,1.6*uDpr,98.);
   }`,`precision mediump float;
    varying vec3 vLight;varying float vMode,vGain,vTurn;
    void main(){
     vec2 p=(gl_PointCoord-.5)*2.;
     float d=dot(p,p);if(d>1.)discard;
     vec3 c=vLight*(.43*exp(-d*5.2)+1.25*exp(-d*28.));
     if(vMode>.5){
       p=abs(mat2(cos(vTurn),sin(vTurn),-sin(vTurn),cos(vTurn))*p);
       float rays=exp(-min(p.x,p.y)*42.)*max(0.,1.-length(p*vec2(1.19,.86)));
       float halo=.29*exp(-d*6.)+.64*exp(-d*51.);
       float core=1.32*exp(-d*197.);
       c=vLight*(halo+rays*1.35)+vec3(1.,.93,.83)*core;
     }
     gl_FragColor=vec4(c,vGain);
    }`);
  const groups=[[decorProgram,stored(model.metal),10,model.metal.length/10],[leafProgram,stored(model.leaves),7,model.leaves.length/7],[lightProgram,stored(model.lamps),8,model.lamps.length/8]];
  canvas.dataset.fir=[model.balls+' baubles',model.lamps.length/8+' lights',model.leaves.length/42+' needle fans'].join(', ');
  return function draw(fill,yaw,pitch,ambient,accent){
   if(fill<=0)return;
   gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);
   for(const [p,buffer,stride,count] of groups){
     common(p);f(p,'uYaw',yaw);f(p,'uTilt',pitch);f(p,'uCrown',.48*Math.sin(yaw));f(p,'uFill',fill);
     f(p,'uTime',ambient);f(p,'uAccent',accent);
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);attribute(p,'aPos',3,stride,0);
     if(p===leafProgram){attribute(p,'aLeaf',4,stride,3);}
     if(p===decorProgram){
       attribute(p,'aN',3,stride,3);attribute(p,'aCol',3,stride,6);attribute(p,'aKind',1,stride,9);
     }
     if(p===lightProgram){
       gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
       attribute(p,'aCol',3,stride,3);attribute(p,'aInfo',2,stride,6);
       gl.drawArrays(gl.POINTS,0,count);
       common(sparkle);f(sparkle,'uYaw',yaw);f(sparkle,'uTilt',pitch);f(sparkle,'uFill',fill);
       f(sparkle,'uTime',ambient);f(sparkle,'uAccent',accent);
       gl.bindBuffer(gl.ARRAY_BUFFER,stars);attribute(sparkle,'aScatter',4,8,0);attribute(sparkle,'aFlow',4,8,4);
       gl.drawArrays(gl.POINTS,0,dust.length/8);
     }else gl.drawArrays(gl.TRIANGLES,0,count);
   }
  };
 }
 root.WinterFir={create};
})(window);
