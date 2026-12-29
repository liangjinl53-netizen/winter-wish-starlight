/* Spatial swarm and petal drift. The rose valley is a separate scenic backdrop. */
window.createMeadow = function createMeadow(scene) {
  const T = THREE, {cos:C,sin:S,PI,max,min,pow,sqrt,abs}=Math, TAU=2*PI;
  let seed=3459;
  function rand() {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const mix=(a,b,t)=>a+(b-a)*t;
  function smooth(a,b,x){let p=max(0,min(1,(x-a)/(b-a)));return p*p*(3-2*p)}
  const garden=new T.Group(), flock=new T.Group(), root=new T.Group();
  root.name='Rose valley';root.add(garden,flock);scene.add(root);root.visible=false;
  const uniforms={timeM:{value:0},arrival:{value:0}};
  function geometry(v,attrs,indices,instances={}) {
    const g=Object.keys(instances).length?new T.InstancedBufferGeometry():new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    for(const [key,[len,a]] of Object.entries(attrs))g.setAttribute(key,new T.Float32BufferAttribute(a,len));
    for(const [key,[len,a]] of Object.entries(instances))g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(a),len));
    if(indices)g.setIndex(indices);
    return g;
  }
  function mesh(parent,g,vs,fs,options={},order=0) {
    const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:vs,fragmentShader:fs,...options}));
    m.frustumCulled=false;m.renderOrder=order;parent.add(m);return m;
  }
  function rect(idx,k,n) {idx.push(k,k+1,k+n+1,k,k+n+1,k+n)}
  const glow={transparent:true,blending:T.AdditiveBlending,depthWrite:false};
  function painted(w,h,fn) {
    const el=document.createElement('canvas');el.width=w;el.height=h;
    fn(el.getContext('2d'));
    return {value:new T.CanvasTexture(el)};
  }
  function bead(c,x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  // The two lobes share a joint. Gilded veins and pearl markings on a translucent membrane.
  uniforms.wingMap=painted(512,768,c=>{
    function lobe(path,veins,r,far,turn) {
      const p=new Path2D(path);
      const grad=c.createRadialGradient(6,388,3,6,388,r);
      [[0,'#ffe9cf'],[.12,'#ffb985'],[.39,'#ff7588'],[.63,'#f54882'],[.81,'#782758'],[.96,'#ff936c'],[1,'#fff3af']].forEach(([k,v])=>grad.addColorStop(k,v));
      c.save();c.fillStyle=grad;c.fill(p);c.clip(p);
      const border=c.createLinearGradient(27,408,...far); border.addColorStop(0,'#fffacb00');border.addColorStop(.77,'#fff9c900');border.addColorStop(1,'#fff6e4bd');
      c.fillStyle=border;c.fill(p);
      c.lineCap='round';
      for(let j=0;j<veins.length-1;j++){
        const [x,y]=veins[j], [a,b]=veins[j+1], mx=(x+a)/2,my=(y+b)/2;
        c.beginPath();c.moveTo(11,388);
        c.bezierCurveTo(x*.54,388+(y-388)*.43+turn,x*.85,388+(y-388)*.83,mx*.83,388+(my-388)*.85);
        c.bezierCurveTo(a*.87,388+(b-388)*.85,a*.56,388+(b-388)*.46+turn,11,388);
        c.fillStyle=j%2?'#ffe1b05e':'#ffb7ce56';c.fill();
        c.beginPath();c.moveTo(7,388);c.quadraticCurveTo(x*.58,388+(y-388)*.35+turn,x,y);
        c.lineWidth=4;c.strokeStyle='#5317427a';c.stroke();
        c.lineWidth=1.8;c.strokeStyle='#ffe5a3bf';c.stroke();
        const px=mx*.9,py=388+(my-388)*.9;
        bead(c,px,py,9,'#44173c9c'); bead(c,px,py,6,'#ffd586');bead(c,px,py,3,'#fffcdc');
        bead(c,.8*px,388+(py-388)*.8,2.4,'#fff7df');
      }
      for(let i=0;i<1300;i++) bead(c,rand()*500,rand()*756,rand()**4*2.5+.4,'#fff4c87a');
      c.restore();c.lineWidth=5;c.strokeStyle='#ffe7b1';c.stroke(p);
    }
    lobe('M 7 393 C 120 374 308 389 353 446 Q 399 478 350 499 Q 381 549 311 548 Q 331 604 277 581 C 248 606 271 696 327 728 C 236 715 244 598 207 610 Q 175 636 149 601 Q 96 610 87 568 Q 30 550 7 393Z',[[381,476],[350,498],[311,548],[277,581],[207,610],[149,601],[87,568],[20,488]],339,[278,594],-8);
    lobe('M 8 392 C 93 188 261 48 485 24 C 460 110 508 115 443 184 Q 485 220 400 255 Q 438 310 345 317 Q 373 370 270 361 Q 213 416 8 392Z',[[485,24],[472,112],[443,184],[400,255],[345,317],[270,361],[203,397]],550,[410,61],-60);
    c.lineCap='round';c.beginPath();c.moveTo(2,302);c.quadraticCurveTo(23,225,106,194);
    c.strokeStyle='#ffdfb8';c.lineWidth=4;c.stroke();bead(c,106,194,5,'#fff1ba');
    c.fillStyle='#7b3a48';c.beginPath();c.ellipse(0,402,11,100,0,0,TAU);c.fill();
    c.strokeStyle='#ffcf80';c.lineWidth=3;c.stroke();bead(c,0,303,15,'#ffce98');
  });
  const N=96, flaps=new Float32Array(N*4), poses=new Float32Array(N*4);
  const wingPos=[],wingIdx=[],wingUv=[];
  for(const side of [-1,1])for(let j=0;j<=6;j++)for(let i=0;i<=9;i++){
    if(i<9&&j<6)rect(wingIdx,wingPos.length/3,10);
    wingPos.push(side*i/9,1.5*(j/6-.5),side);wingUv.push(i/9,j/6);
  }
  const wingGeo=geometry(wingPos,{uv:[2,wingUv]},wingIdx,{insect:[4,flaps],flight:[4,poses]});
  mesh(flock,wingGeo,
  'uniform float timeM; attribute vec4 insect,flight; varying vec2 st; varying vec3 silk; varying float lightness;'+
  'void main(){'+
    'float u=abs(position.x),v=position.y; float phase=flight.x-.64*u+.41*v;'+
    'float a=.4+1.01*sin(phase)+.14*u*u;'+
    'vec3 p=vec3(position.x*cos(a),v*(1.-.17*flight.w)+.07*u*u,(u*sin(a)+.16*v*v));'+
    'p.yz=mat2(cos(flight.y),sin(flight.y),-sin(flight.y),cos(flight.y))*p.yz;'+
    'p.xy=mat2(cos(flight.z),sin(flight.z),-sin(flight.z),cos(flight.z))*p.xy;'+
    'p.xz=mat2(cos(flight.w),sin(flight.w),-sin(flight.w),cos(flight.w))*p.xz;'+
    'vec4 mv=viewMatrix*vec4(insect.xyz,1.); mv.xyz+=p*insect.w;'+
    'gl_Position=projectionMatrix*mv; st=uv; silk=vec3(flight.w,sin(phase),u); lightness=.7+.23*cos(a+v*2.);}',
  'uniform sampler2D wingMap; varying vec2 st; varying vec3 silk; varying float lightness;'+
  'void main(){vec4 c=texture2D(wingMap,st);if(c.a<.025) discard;'+
    'float gilt=smoothstep(-.22,.4,silk.x);'+
    'vec3 color=mix(c.rgb,vec3(c.r,c.g*.59+c.r*.36,c.b*.43),gilt);'+
    'color=mix(color,color.bgr,.18*(1.-gilt)*silk.z);'+
    'color+=vec3(.35,.22,.12)*pow(max(0.,cos(6.*silk.z+silk.y*3.)),8.);'+
    'gl_FragColor=vec4(color*lightness+vec3(.18,.055,.035),c.a*.94);}',{transparent:true,depthWrite:false},9);
  // billowing halos behind the wings
  const haloGeo=geometry([-1,-1,0,1,-1,0,1,1,0,-1,1,0],{},[0,1,2,2,3,0],{insect:[4,flaps]});
  haloGeo.setAttribute('insect',wingGeo.attributes.insect);
  mesh(flock,haloGeo,
    'attribute vec4 insect; varying vec2 st;void main(){ vec4 p=viewMatrix*vec4(insect.xyz,1.);p.xy+=position.xy*insect.w*2.1;st=position.xy;gl_Position=projectionMatrix*p;}',
    'varying vec2 st;void main(){float d=dot(st,st);gl_FragColor=vec4(1.,.31,.16,.226*exp(-d*4.2)+.192*exp(-d*22.));}',glow,8);
  const drift=[];
  for(let i=0;i<N;i++){
    const k=i*2.39996, side=rand(), depth=i?(rand()**.8*14+3):3.9, d=i>12?3+rand()**1.5*23:3+i*.68;
    drift.push([k,side,depth,rand(),i?(i<=12?(.13+rand()*.08):.12+rand()*.13):.32,
      i<=12?d*(rand()-.5)*.52:S(k)*d, i===0?2.14:i<=12?2.25+rand()*.30*d:1.67+rand()**1.42*5.5,i<=12?-52-d:C(k)*d-52]);
  }
  // Place the settled flock in two staggered rings around the final camera.
  // Only the lead group stays by the lake. Rotating away reveals fresh pairs.
  for(let i=7;i<N;i++) {
    const a=i*2.3999632,d=(i%5===0?3.9:7.9)+rand()*9;
    drift[i][5]=S(a)*d;
    drift[i][6]=2.11+d*(-.23+rand()*.51);
    drift[i][7]=-52-C(a)*d;
  }
  function fly(t,camera) {
    const data=wingGeo.attributes.insect.array, movement=wingGeo.attributes.flight.array;
    const cam=camera.position, enter=smooth(6.9,10.55,t), align=smooth(.13,2.8,t), burst=smooth(0,.75,t);
    for(let i=0;i<N;i++){
      const [k,f,d,p,span,x,y,z]=drift[i], j=i*4, h=t*(.57+.73*p)+k;
      const start=max(0,t-p*.96), open=smooth(0,.48,start);
      const r=(.24+1.53*f)*(1+.44*burst), a=k+min(start,3.4)*(.21+p*.47);
      const l=1.15+.62*S(f*TAU), leg=S(h*2.03);
      const dd=d+1.6*S(h*.58)*min(1,i);
      let dx=dd*((i?.41:.095)*S(a+.34*S(h*.37))*(i?(.24+f):1)+.055*S(t*1.33+k));
      let dy=dd*((i?.28:.06)*C(a+.55*S(h*.47))*(.48+f*.56)+.056*S(t*1.4+k*.3));
      let dz=cam.z-dd;
      const dive= i%9===1 ? smooth(2.65+2.4*f,4.6+2.4*f,t):0;
      dx+=.86*S(k)*d*dive;dy+=.34*C(k)*d*dive;dz+=dd*dive*.78;
      const tx=mix(S(a)*r*open,cam.x+dx,align);
      const ty=mix(3+C(a)*r*open,cam.y+dy,align);
      const tz=mix((p-.48)*1.13+(f-.5)*2.8*open,dz,align);
      data[j]=mix(tx,x+(.54+.24*p)*S(h*.53)+.15*C(t*2+k),enter);
      data[j+1]=mix(ty,y+.33*S(h)+.11*C(t*2.32+k),enter);
      data[j+2]=mix(tz,z+.42*C(h*.8),enter);
      if(i===0){
        // Let the lead butterfly bank into the slow camera drift, but stay in the garden as the viewer turns.
        const v=camera.matrixWorld.elements, bank=-(v[8]||0)*(1-smooth(.23,.52,abs(v[8]||0)));
        const d=max(2.6,min(3.5,cam.z-data[j+2]));
        data[j]=mix(data[j],d*bank+.18*C(t*.95)+.07*S(t*2.4),enter);
        data[j+1]+=.29*enter;
      }
      const distance=Math.hypot(cam.x-data[j],cam.y-data[j+1],cam.z-data[j+2]);
      data[j+3]=span*open*mix(1.08,.52+.18*p,enter)*(i===0?mix(1.37,.73,enter):1)*smooth(.53,1.88,distance);
      movement[j]=t*(14+10*p)+k*1.74+.7*S(t*3.1+k);
      movement[j+1]=.18+.43*S(h+.5)+.22*leg;
      movement[j+2]=mix(-S(a)*.82,.52*S(h*.86)+.3*C(k*2),align)+.13*C(t*l*2.6);
      movement[j+3]=.58*S(h*.52)+.29*S(k*16);
    }
    wingGeo.attributes.insect.needsUpdate=wingGeo.attributes.flight.needsUpdate=true;
  }


  const dew=[],stars=[];
  for(let i=0;i<1570;i++){
    const d=2.2+rand()*20.,a=i*2.3999632;
    dew.push(S(a)*d,2.11+(rand()-.65)*d*.78,-52-C(a)*d);
    stars.push(rand()*TAU,rand(),rand())
  }
  const fireflies=new T.Points(geometry(dew,{phase:[3,stars]}),
    new T.ShaderMaterial({uniforms,...glow,
      vertexShader:'uniform float timeM,arrival; attribute vec3 phase; varying vec2 shimmer; void main(){vec3 p=position;float a=timeM*(.34+phase.y)+phase.x;'+
        'p+=vec3(.29*cos(a),.21*sin(a*2.)-6.*(1.-arrival),.14*sin(a));vec4 mv=viewMatrix*vec4(p,1.);'+
        'shimmer=vec2(arrival*(pow(.5+.5*sin(a*3.1),2.)*.91+.08),phase.z);gl_PointSize=clamp((29.+phase.y*156.)/max(1.,-mv.z),3.,64.);gl_Position=projectionMatrix*mv;}',
      fragmentShader:'varying vec2 shimmer;void main(){vec2 u=gl_PointCoord*2.-1.;float d=dot(u,u);float f=.34*exp(-4.*d)+1.17*exp(-66.*d)+.45*max(0.,1.-d)*exp(-77.*abs(u.x*u.y));'+
        'gl_FragColor=vec4(1.,.52+.35*shimmer.y,.32+.24*shimmer.y,shimmer.x*f);}'}));
  fireflies.frustumCulled=false;fireflies.renderOrder=7;garden.add(fireflies);
  // Lingering gold scales around each flying pair of wings.
  const motes=[];
  for(let i=0;i<35;i++)motes.push(rand(),rand(),rand());
  const goldGeo=geometry(motes,{},null,{insect:[4,flaps]});
  goldGeo.setAttribute('insect',wingGeo.attributes.insect);
  const scales=new T.Points(goldGeo,new T.ShaderMaterial({uniforms,...glow,
    vertexShader:'uniform float timeM;attribute vec4 insect; varying float a;void main(){'+
      'vec4 p=viewMatrix*vec4(insect.xyz,1.);float t=fract(position.x+timeM*.9+insect.x*.07);'+
      'float s=position.y*6.283;float w=position.z*1.48;'+
      'p.xy+=insect.w*vec2((.96+t*w)*cos(s),w*.53*sin(s)-t*t*1.2);p.z+=position.y*.2;'+
      'a=smoothstep(7.,9.,timeM)*sin(t*3.14159)*.91*step(.08,insect.w);'+
      'gl_PointSize=clamp((1.4+position.z*10.)*4./max(1.,-p.z),1.,23.);gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying float a;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);gl_FragColor=vec4(1.,.725,.45,(.33*exp(-3.*d)+1.12*exp(-31.*d))*a);}'}));
  scales.frustumCulled=false;scales.renderOrder=10;garden.add(scales);
  // Fallen petals are curved individually and tumble through depth as the swarm slows.
  const flakes=[],angles=[],flowerIndex=[],leafUv=[],verts=[];
  for(let j=0;j<=7;j++)for(let i=0;i<=8;i++){
    let u=i/4-1,v=j/7;
    if(j<7&&i<8)rect(flowerIndex,verts.length/3,9);
    verts.push(u*(.23+.72*S(v*2.07)),1.85*(v-.5)-.39*u*u*v,.45*u*u+.22*S(5.*v));
    leafUv.push(u,v)
  }
  for(let i=0;i<263;i++){flakes.push((i*.381966)%1,rand(),rand(),rand());angles.push(rand(),rand(),rand())}
  mesh(garden,geometry(verts,{uv:[2,leafUv]},flowerIndex,{flake:[4,flakes],spin:[3,angles]}),
    `uniform float timeM,arrival;attribute vec4 flake;attribute vec3 spin;varying vec3 v;
    void main(){float t=timeM;float a=spin.x*6.28+t*(.34+spin.z);
     float s=fract(flake.y+t*(.057+.041*spin.x));
     float d=2.24+12.*flake.z;
     float az=flake.x*6.283185+.051*t+.048*sin(a);
     vec3 drift=vec3(sin(az)*d+sin(a)*.41,2.2+(.57-s)*d*1.3,-52.-cos(az)*d);
     vec3 p=position*(.033+spin.y*.083);
     p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
     float f=a*1.58+flake.w*5.;
     p.xy=mat2(cos(f),-sin(f),sin(f),cos(f))*p.xy;
     gl_Position=projectionMatrix*viewMatrix*vec4(p+drift,1.);
     v=vec3(uv,arrival*smoothstep(0.,.17,s)*(1.-smoothstep(.81,1.,s)));}`,
    `varying vec3 v;void main(){float e=pow(abs(v.x),4.);
     vec3 c=mix(vec3(.25,.014,.058),vec3(.98,.25,.34),v.y*.64+e*.5);
     gl_FragColor=vec4(c,v.z*.74);}`,{transparent:true,depthWrite:false},9);
  // A few close wings lead the spray. Bank the distant group behind the
  // whale and carry their gold motes forward into the falling stars.
  const here=new T.Vector3();
  function escort(t,clock,camera) {
    const data=wingGeo.attributes.insect.array, movement=wingGeo.attributes.flight.array;
    const height=Math.tan(camera.fov*PI/360),wide=camera.aspect;
    const depth=camera.position.length(),pass=smooth(5.47,8.76,t);
    const n=23;
    data.fill(0);
    for(let i=0;i<n;i++){
      const [k,f,d,p]=drift[i],j=i*4,side=i%2===0?1:-1;
      const enter=smooth(5.48+f*.71,6.34+f*.79,t),exit=smooth(10.21+p,11.81+p*.61,t);
      const r=t*(.71+.27*p)+k+f*1.1;
      const bank=(.48+.44*f)*C(.85*r);
      let nx=side*(.21+.74*f+.21*S(r*1.61))+.085*S(3.05*r);
      let ny=-.31+(1.-pass)*(.08+.25*S(k)) + pass*(p*1.34-.24)+.081*C(r*2.6);
      if(i<3){
        nx=side*(.68+.146*S(r*1.5)+.058*C(r*2.97));
        ny=-.34+pass*[.12,.73,1.02][i]+.077*S(r*2.76);
      }
      ny-=exit*(.41+p*.5);
      if(i>2){
        // Leave the rostrum unobstructed on the profile shot.
        const avoid=smooth(.0,.34,nx)*smooth(.0,.18,ny)*(1-smooth(.48,.78,ny));
        ny+=avoid*.26*pass;
      }
      const z=depth*(i<3?.55+i*.10:1.01+.34*S(r*.54));
      const ww=height*z*min(wide,1);
      here.set(nx*height*z*wide,ny*height*z,-z).applyMatrix4(camera.matrixWorld);
      data[j]=here.x;data[j+1]=here.y;data[j+2]=here.z;
      data[j+3]=ww*enter*(1-exit)*(i<3?.122-.024*i:.024+.032*p)*smooth(.01,.39,here.y);
      movement[j]=k+clock*(11+5*f)+.47*S(3.6*r);
      movement[j+1]=.05+.39*C(r*1.85);
      movement[j+2]=bank+.15*C(r*4.6);
      movement[j+3]=.31+.48*S(k+r*.67);
    }
    wingGeo.attributes.insect.needsUpdate=wingGeo.attributes.flight.needsUpdate=true;
  }
  return function update(t,clock,camera,opening) {
    if(t<0&&((opening>5.45&&opening<12.47)||opening<.001)){
      root.visible=true;garden.visible=false;
      uniforms.timeM.value=clock;escort(opening,clock,camera);return;
    }
    root.visible=t>=0;
    if(!root.visible)return;
    garden.visible=t>6.67;
    uniforms.timeM.value=t;
    uniforms.arrival.value=smooth(6.67,9.32,t);
    fly(t,camera);
  };
};
