/* Winged escort for the opening breach only. */
window.createMeadow = function createMeadow(scene) {
  const T = THREE, {cos:C,sin:S,PI,max,min,pow,sqrt,abs}=Math, TAU=2*PI;
  let seed=3459;
  function rand() {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const mix=(a,b,t)=>a+(b-a)*t;
  function smooth(a,b,x){let p=max(0,min(1,(x-a)/(b-a)));return p*p*(3-2*p)}
  const flock=new T.Group(), root=new T.Group();
  root.name='Butterflies';root.add(flock);scene.add(root);root.visible=false;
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
  // Keep the centre clear as the wings cross the near and far sides.
  function visit(h,time,clock,camera,quiet){
    const d=wingGeo.attributes.insect,f=wingGeo.attributes.flight;
    const escape=smooth(.0,.96,h), t=clock*(quiet?.32:1);
    const count=10, portrait=camera.aspect<.88;
    const lens=Math.tan(camera.fov*PI/360),view=lens*camera.position.length();
    const frame=portrait?min(2.14,view*camera.aspect):min(3.58,view*camera.aspect);
    for(let i=0;i<count;i++){
      const side=i%2?1:-1,[k,r,a,p]=drift[i],j=i*4;
      const n=t*(.52+.31*r)+k,theta=n+.34*S(n*1.8+p);
      const lift=S(theta),edge=1-.45*max(lift,0)**3;
      const z=.85*C(theta)+.7*S(t*.55+k*.4)+.22;
      const route=(.748+.116*S(n*.42+k)+.051*C(n*3.5))*edge;
      let x=side*(frame*route+.104*S(3*n));
      let y=2.94+lift*(1.84+.47*p)+.136*C(3.07*n);
      if(i<2){ x=side*(1.36+.46*S(n+.79)+.17*C(n*2.7));y=1.73+.54*S(1.74*n)+.24*S(n*2.5); }
      if(i===2||i===3){x=(i===2?1.31:1.06)*S(.76*t+3.81*i);y=4.86+.28*S(n*2.1)+.21*S(.72*t+i);}
      const enter=smooth(14.09+p*1.32,15.43+1.65*p,time);
      x+=side*(escape*2.51+.66*(1-enter)); y+=escape*(1.91+.67*r);
      const width=i<2?.216:i<4?.181:.097+.076*r;
      d.setXYZW(i,x,y,z,enter*(1-escape)*width*(1+.08*C(n)));
      f.setXYZW(i,k+clock*(quiet?5+r:12+5*r)+.81*S(4*n),.23+.35*S(n*1.71),.52*side*C(theta)+.21*S(2.3*n),.16+.51*S(n*.87+2*p))
    }
    d.needsUpdate=f.needsUpdate=true;
    wingGeo.instanceCount=haloGeo.instanceCount=count;
  }
  return function update(t,clock,camera,opening,quiet=false) {
    if(opening>=14.08&&t<.96){
      root.visible=true;uniforms.timeM.value=clock;
      visit(t,opening,clock,camera,quiet);return;
    }
    if(t<0&&((opening>5.45&&opening<12.47)||opening<.001)){
      root.visible=true;
      wingGeo.instanceCount=haloGeo.instanceCount=23;
      uniforms.timeM.value=clock;escort(opening,clock,camera);return;
    }
    root.visible=false;
  };
};
