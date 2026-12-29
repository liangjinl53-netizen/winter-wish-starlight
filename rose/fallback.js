// Canvas rendering for WebViews with acceleration disabled.
window.createFallback = function (canvas) {
  const context = canvas.getContext("2d", {alpha:false,willReadFrequently:true});
  let flowerFace, c=context, W=0,H=0,S=0,R=0,hz=0,sky,water,layer,flowers,night,seed;
  const pi=Math.PI, tau=2*pi, C=Math.cos, N=Math.sin;
  function rand(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
  function s(a,b,t){const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
  function cache(w,h,fn){
    const img=document.createElement("canvas"), prev=c;
    img.width=Math.ceil(w); img.height=Math.ceil(h);
    c=img.getContext("2d",{willReadFrequently:true});fn(); c=prev;return img;
  }
  function paint(g,...colors){colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g}
  function line(x,y,u,v,...colors){return paint(c.createLinearGradient(x,y,u,v),...colors)}
  function disc(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  function haze(x,y,rx,ry,color,opacity=1){
    c.save(); c.globalAlpha*=opacity;c.translate(x,y);c.scale(rx,ry);
    disc(0,0,1,paint(c.createRadialGradient(0,0,0,0,0,1),color,color+"65",color+"19",color+"00")); c.restore()
  }
  function ray(x,y,r,color,opacity){
    if(r<=0||opacity<=0) return;
    c.save(); c.globalAlpha*=Math.min(1,opacity);c.translate(x,y);c.scale(r,r);
    disc(0,0,1,paint(c.createRadialGradient(0,0,0,0,0,1),"#fff9e7",color+"90",color+"22",color+"00"));
    c.fillStyle="#fffbdf";c.scale(.68,.76);c.beginPath();c.moveTo(-1,0);
    for(let i=0;i<4;i++){c.bezierCurveTo(-.071,0,-.02,0,0,-1);c.rotate(pi/2.0)}c.fill();c.restore()
  }
  function stroke(color,width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  function path(d){c.fillStyle=d;c.fill()}
  function clouds(){
    // Layered noise along an oblique galactic arm with a dark dust lane.
    const a=new Float32Array(256*256);
    for(let i=0;i<a.length;i++)a[i]=rand();
    function f(x,y){let m=Math.floor(x),n=Math.floor(y),u=x-m,v=y-n;
      u=u*u*(3-2*u);v=v*v*(3-2*v);
      m=(m+n*256)&65535;
      return (a[m]*(1-u)+a[m+1&65535]*u)*(1-v)+(a[m+256&65535]*(1-u)+a[m+257&65535]*u)*v}
    function n(x,y){let z=0,k=.54;for(let i=0;i<6;i++){z+=f(x,y)*k;x=x*2.2+1;y=y*2.2+11;k*=.48}return z}
    const scale=Math.min(1,682/Math.max(W,H));
    const w=Math.ceil(W*scale),h=Math.ceil(H*scale);
    const nebula=cache(w,h,()=>{
      const pixels=c.createImageData(w,h),a=pixels.data;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const u=(x-w*.5)/h,v=y/h,b=n(u*6+2,v*6),q=n(u*9+20,v*9-4),r=n(u*3-3*q,v*3+b),
        d=v-.40+u*.47+.24*(b-.5)+.12*(r-.5),
        fold=Math.exp(-42*d*d)*(b+.35*r)*Math.pow(.59+q,3.8),
        lane=.92*Math.exp(-1740*(d+.079*(r-.3))**2),
        m=fold*(1-lane),p=Math.exp(-5*(u-.15)**2-10*(v-.57)**2),
        g=Math.max(0,b*q-.20)*.8,violet=.5+.5*N(6*u+4*q);
        const j=(x+y*w)*4;
        a[j]=5+45*p*q+27*g+m*(39+42*violet);
        a[j+1]=5+11*p+13*g+m*(20+12*violet);
        a[j+2]=21+28*r+27*p+68*g+m*(107-49*violet);a[j+3]=255
      }
      c.putImageData(pixels,0,0)
    });
    c.drawImage(nebula,0,0,W,H);
    c.globalCompositeOperation="lighter";
    for(let i=0;i<4200;i++){
      const x=rand()*W,y=i<2100?rand()*H:H*(.40+(rand()+rand()+rand()-1.5)*.19)-(x-W*.5)*.47;
      if(y<0||y>H)continue;
      c.globalAlpha=.09+rand()**3*.75;
      disc(x,y,(.25+.85*rand()**4)*S/650,i%3?"#ffe2b3":"#d5dcff");
    }
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
  }
  function resize(){
    // Constrain allocations across the sky, water and bouquet compositing surfaces.
    const ratio=Math.min(window.devicePixelRatio||1,3,Math.sqrt(2130000/(innerHeight*innerWidth)));
    const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
    if(W===w&&H===h)return;
    canvas.width=W=w;canvas.height=H=h;
    S=Math.min(W,H);R=Math.min(W*.36,H*.251); hz=H*.733;
    seed=7281963;
    sky=cache(W,H,clouds);
    night=cache(W,H,()=>{
      c.drawImage(sky,0,0);
      haze(W/2,hz,W,H*.32,"#f6889d",.38);
      for(let j=0;j<4;j++){
        c.beginPath(); c.moveTo(-2,hz+2);
        let b=0;
        for(let x=0;x<=W+2;x+=2){
          let v=x/W-.5;b=b*.86+(rand()-.5)*.014;
          const y=(1.4*Math.abs(v)+.12)*(.077*(4-j)+.04*N(v*28+j)+.012*N(v*78-j)+b);
          c.lineTo(x,hz-Math.max(0,y)*.57*S)
        }
        c.lineTo(W+2,hz+2);path(["#22122c55","#1d0f288e","#150c218f","#0e081fc4"][j]);
      }
    });
    water=cache(W,H-hz,()=>{
      c.fillStyle=line(0,0,0,H-hz,"#411b40","#23102d","#110b22","#060618");c.fillRect(0,0,W,H);
      c.globalAlpha=.26;c.save();c.scale(1,-1);c.drawImage(sky,0,-hz);c.restore();
      for(let i=0;i<2700;i++){
        const x=rand()*W,y=rand()**2*(H-hz),l=(S*.03+y*.37)*rand(),k=rand();
        c.fillStyle=i%2?"#ff99a9":"#100a23";
        c.globalAlpha=.025+k**6*.16;
        c.fillRect(x-l,y,l,.5+y*.005)
      }
      c.globalAlpha=1; haze(.5*W,0,.67*W,.038*S,"#ff9399",.3)
    });
    layer=cache(W,H,()=>{});
    flowers=flowerFace=ridge=curtain=null;
  }



  // Each ring of stellar filaments is baked separately. Their arcs uncoil
  // at different speeds, with live sparkles projected back onto the filaments.
  function petalPath(k,u,z){
    const t=(u-.5)*2,arc=(1.13+.12*N(k*7))*t+.2;
    let r=.982-.292*t*t+.07*t+.043*N(k+6*u)+.019*C(12*u+k*3)+.012*C(u*21);
    r*=1-.58*z; return [N(arc+.4*z)*r,-C(arc+.4*z)*r]
  }
  function fiber(k,z){
    c.beginPath();
    for(let i=0;i<=40;i++){
      const xy=petalPath(k,i/40,z);
      if(i)c.lineTo(...xy);else c.moveTo(...xy)
    }
  }
  function filament(k,size,spikes){
    c.save();
    const delta=.039*rand();
    fiber(k,.015);
    c.quadraticCurveTo(.07,-.24,-.66,-.31);
    path(paint(c.createRadialGradient(0,0,.22,0,0,1.07),"#0b153380","#101a40c9","#14376a9c","#336ebe69","#8aaaff00"));
    c.globalCompositeOperation="lighter";
    for(let i=0;i<26;i++){
      const z=(i/26)**2;
      fiber(k,z+delta*N(i*.86));
      stroke(i%3?"#286fff1b":"#4784ff2a",.001+.004*rand())
    }
    fiber(k,0);
    for(let j=0;j<12;j++)stroke("#448aff0a",.23*(.08+(.92*(j/11)**2)));stroke("#4e94ff22",.028);
    stroke(line(-.72,0,.82,0,"#5e91fe14","#a4d7ffb2","#7289ff65","#ffd7efaf","#6e91ff00"),.0055);
    for(let i=0;i<size*1270;i++){
      const u=rand(),z=rand()**2.6+rand()**8*.13-.035;
      const [x,y]=petalPath(k,u,z);
      const kx=x+(rand()-.5)*.029, ky=y+(rand()-.5)*.032,q=rand(),
        r=(.001+.005*q**4)/Math.sqrt(size);
      const ramp=(1-.55*z)*(.47+.56*N(u*pi));
      c.globalAlpha=.95*ramp;
      if(q>.998){
        spikes.push([kx,ky]);ray(kx,ky,.049,"#93d3ff",ramp)
      }else disc(kx,ky,r,q>.938?"#ecfaff":size<.5?(q>.60?"#ffd3f0":"#ff84b1"):q>.844?"#ffd7f2":q>.60?"#7ec9ff":"#5585f3")
    }
    c.restore()
  }
  function makeConstellation(){
    seed=92928;
    const result=[];
    const count=[6,5,4,4,3,3,2],radii=[1,.807,.623,.432,.29,.175,.091];
    for(let j=0;j<count.length;j++){
      const n=count[j],r=radii[j],stars=[],p=Math.max(48,Math.ceil(Math.min(465,R*1.4)*r));
      const img=cache(2*p,2*p,()=>{
        c.translate(p,p);c.scale(p/1.3,p/1.3);
        for(let i=0;i<n;i++){
          const a=tau*i/n+j*2.433+rand()*.27,
            scale=(1.045+rand()*.046)*(1-i*.137/n),pt=[];
          c.save();c.rotate(a);c.scale(scale,scale);
          filament(i+7*j,r,pt);c.restore();
          for(const [x,y] of pt)stars.push([(x*C(a)-y*N(a))*scale,(y*C(a)+x*N(a))*scale])
        }
      });
      result.push({r,img,stars})
    }
    return result
  }
  function bloom(open,clock,detail){
    if(!flowerFace) flowerFace=makeConstellation();
    c.save();
    haze(0,0,1.25,1.1,"#10051e",.87);
    haze(0,0,1.07,.95,"#1d4a98",.56);
    for(let i=0;i<flowerFace.length;i++){
      const {r,img,stars}=flowerFace[i];
      c.save();c.rotate((1-s(.04*i,.72+.045*i,open))*(1+i*.13)+.028*N(clock*.8+i));
      let p=r*(.62+.38*s(.02*i,.52+.06*i,open));
      c.scale(p*(1+.016*C(i+clock*.71)),p);
      c.drawImage(img,-1.3,-1.3,2.6,2.6);
      if(detail){
        c.globalCompositeOperation="lighter";
        for(let j=0;j<stars.length;j++){
          const [x,y]=stars[j],k=(.48+.51*N(j*8.31+3*clock+i))**3;
          ray(x,y,.092*k/Math.sqrt(r),"#deefff",k)
        }
      }
      c.restore();
    }
    c.globalCompositeOperation="lighter";
    if(detail){
      seed=228;
      for(let i=0;i<296;i++){
        const q=rand()*tau+clock*.087,r=Math.pow(rand(),.51)*1.203;
        const x=r*C(q),y=r*N(q),k=Math.pow(.49+.46*C(clock*2.8+7*q+i),2);
        c.save();c.globalAlpha*=k;
        if(i%11===0) ray(x,y,.029,"#d2edff",.89);
        else disc(x,y,.0012+.0039*rand(),i%3?"#cbeaff":"#ffb2d3");
        c.restore()
      }
    }
    haze(0,0,.097,.086,"#ffa8cb",.73);
    ray(-.021,-.007,.059,"#ffdcf2",.63+.3*C(clock*4));
    c.restore()
  }
  let leafGlow;
  function leaf(x,y,r,angle){
    if(!leafGlow)leafGlow=cache(326,210,()=>{
      seed=3182;
      c.translate(19,105);c.scale(290,290);
      c.globalCompositeOperation="lighter";
      for(let i=0;i<=14;i++){
        const j=i/14-.5;
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.41,j-.11,1,0);
        stroke(i%7?"#6486da3f":"#a0ceff8a",.003);
        if(!(i%7)) stroke("#4b81fc2a",.046);
      }
      for(let i=0;i<720;i++){
        const u=rand(),v=rand()-.5,amp=rand(),dx=u-.18*(1-u)*u;
        const y=2*u*(1-u)*(v-.11),b=rand();
        disc(dx+.008*rand(),y,.001+.006*b**4,b>.94?"#e8f5ff":v>.03?"#5c91d2":"#99b0e9");
        if(amp>.998)ray(dx,y,.078,"#b4e7ff",.84)
      }
    });
    c.save(); c.translate(x,y); c.rotate(angle);c.globalCompositeOperation="lighter";
    c.drawImage(leafGlow,-.066*r,-.362*r,1.124*r,.724*r);c.restore()
  }

  // Sample only once. The source texture is a density and colour map, never a display layer.
  let lunar=null,probing=false;
  function makeLunar(){
    if(probing||!macro.naturalWidth)return;
    probing=true;
    const side=600,rows=Math.round(side*macro.naturalHeight/macro.naturalWidth);
    let map;
    try{
      const source=cache(side,rows,()=>c.drawImage(macro,0,0,side,rows));
      map=source.getContext("2d").getImageData(0,0,side,rows).data
    }catch(e){return} // Opaque file origins may block pixel reads. Use the procedural star rose.
    let key=4812769;
    const rnd=()=>((key=(Math.imul(key,1664525)+1013904223)>>>0)/4294967296);
    const active=[], layers=[],pad=20,cols=side+2*pad,ht=rows+2*pad,lum=new Float32Array(side*rows);
    for(let i=0;i<lum.length;i++){
      const j=4*i;
      lum[i]=(.29*map[j]+.49*map[j+1]+.22*map[j+2])*map[j+3]/65025
    }
    // Reuse a small collection of radial kernels for a luminous haze, sharp grains, and dew.
    function kernel(size,fall){
      const stamp=[];
      for(let dy=-size;dy<=size;dy++)for(let dx=-size;dx<=size;dx++){
        const q=(dx*dx+dy*dy)/(size*size);
        if(q<1)stamp.push([(dx+dy*cols)*4,Math.exp(-fall*q)])
      }
      return stamp
    }
    const core=kernel(2,4.35),edge=kernel(3,5.7),fog=kernel(8,4.9);
    for(let band=0;band<3;band++){
      const values=new Float32Array(cols*ht*4);
      const count=[16400,77200,78000][band];
      for(let i=0;i<count;i++){
        const x=4+Math.floor((side-8)*rnd()),y=4+Math.floor((rows-8)*rnd()),k=x+y*side,m=k*4;
        if(map[m+3]<86)continue;
        const l=lum[k],red=map[m]/255,blue=map[m+2]/255;
        const local=Math.min(lum[k-3],lum[k+3],lum[k-3*side],lum[k+3*side]);
        const lip=Math.min(1,Math.max(0,l-local)*4.1),blush=s(-.12,.12,red-blue);
        const heat=s(.22,.96,l);
        if(band===2&&rnd()>.03+lip*.76+.28*heat*heat)continue;
        const scatter=(rnd()**8)*(band===0?13:band===1?4:2);
        const j=4*(Math.round(x+pad+scatter*(rnd()-.5))+cols*Math.round(y+pad+scatter*(rnd()-.5)));
        const energy=(.02+.64*heat+.31*Math.sqrt(heat)+.46*lip+.035*blush)*(.48+1.4*rnd()**3);
        const v=band===0?.225*energy:band===1?.74*energy:1.09*energy;
        const cold=.13+.68*heat, hot=.53+.38*heat;
        const r=v*(cold+(1.14-cold)*blush),g=v*(hot-(.065+.16*(1-heat))*blush),b=v*(1.20-.32*blush);
        const stamp=band===0?fog:rnd()<.063?edge:core;
        for(let n=0;n<stamp.length;n++){
          const node=stamp[n],a=j+node[0],gain=node[1];
          values[a]+=r*gain;values[a+1]+=g*gain;values[a+2]+=b*gain
        }
        if(band===2&&rnd()<.051&&energy>.24){
          active.push([(x/side-.5)*2.06,(y-rows*.5)*2.06/side,rnd()*tau,.51+1.4*rnd(),rnd(),blush>.35?1:0])
        }
      }
      layers.push(cache(cols,ht,()=>{
        const img=c.createImageData(cols,ht),p=img.data;
        for(let j=0;j<p.length;j+=4){
          const r=values[j],g=values[j+1],b=values[j+2],m=Math.max(r,g,b);
          if(m<.001)continue;
          const gain=255/m;
          p[j]=r*gain;p[j+1]=g*gain;p[j+2]=b*gain;p[j+3]=255*m
        }
        c.putImageData(img,0,0)
      }))
    }
    const lights=["#a6dfff","#ffbadc"].map(color=>cache(64,64,()=>ray(32,32,31,color,1)));
    const shade=cache(cols,ht,()=>{
      const img=c.createImageData(cols,ht);
      for(let y=0;y<rows;y++)for(let x=0;x<side;x++){
        const j=(x+pad+cols*(y+pad))*4;
        img.data[j]=5;img.data[j+1]=17;img.data[j+2]=48;
        img.data[j+3]=map[4*(x+y*side)+3]*.967
      }
      c.putImageData(img,0,0)
    });
    lunar={layers,active,lights,shade,w:2.06*cols/side,h:2.06*ht/side}
  }
  function showLunar(clock,beat,yaw,pitch,amount){
    const {layers,active,lights,w,h}=lunar;
    c.save(); c.globalAlpha*=amount;
    haze(0,0,1.29,1.07,"#040825",1);haze(0,0,1.14,1.03,"#0c0c31",.86);
    c.globalCompositeOperation="lighter";
    const alpha=c.globalAlpha;
    for(let i=0;i<3;i++){
      const depth=i-1,twist=.002*N(clock*.73+i*1.9);
      const scale=1+twist+depth*.16*(1-amount);
      c.globalAlpha=alpha*[.63,.85,.89][i];
      c.drawImage(layers[i],-.5*w*scale+depth*(yaw*.017+twist),-.5*h*scale+depth*pitch*.027,w*scale,h*scale)
    }
    c.globalAlpha=alpha;
    haze(-.045,-.167,.34,.32,"#ff8fbf",.14+.13*beat);
    for(const [x,y,ph,rate,b,kind] of active){
      const phase=clock*rate+ph,glow=(.5+.5*N(2*phase+3*y))**5;
      if(glow<.03)continue;
      const r=(.012+.069*b**6)*(.5+.5*glow),d=.003+.034*(1-b)**6;
      c.globalAlpha=alpha*glow;
      c.drawImage(lights[kind],x-r+d*C(phase)+yaw*.014,y-r+d*N(phase)+pitch*.016,2*r,2*r)
    }
    c.restore()
  }

  // Bundled stems meet a double loop of stardust, baked once at high resolution.
  let ribbon=null,head=null,nightBud=null;
  function makeBow(){
    seed=38612;
    return cache(544,366,()=>{
      c.translate(272,125); c.scale(440,440); c.lineCap="round";
      const pieces=[
        [[0,0],[-.11,.046],[-.16,.28],[-.39,.336],.052,.2],
        [[0,0],[.134,.055],[.15,.34],[.326,.429],.061,.37],
        [[0,0],[-.176,-.012],[-.42,.133],[-.433,-.077],.051,1.76],
        [[0,0],[.188,-.01],[.346,.096],[.394,-.13],.047,2.08],
        [[0,0],[-.152,-.24],[-.493,-.206],[-.433,-.077],.062,.5],
        [[0,0],[.147,-.26],[.467,-.275],[.394,-.13],.061,.88]];
      for(const [a,b,d,e,w,phase] of pieces){
        function point(t,u){
          const m=1-t,j=3*m*m*t,k=3*m*t*t,l=t*t*t,
            x=b[0]*j+d[0]*k+e[0]*l,y=b[1]*j+d[1]*k+e[1]*l,
            dx=m*m*b[0]+2*m*t*(d[0]-b[0])+t*t*(e[0]-d[0]),
            dy=m*m*b[1]+2*m*t*(d[1]-b[1])+t*t*(e[1]-d[1]),
            width=u*w*(.21+.79*Math.abs(N(t*4.33+phase)))*(.6+.4*s(0,.42,t))/Math.hypot(dx,dy);
          return [x-width*dy,y+width*dx]
        }
        for(let j=-4;j<=4;j++){
          c.beginPath();
          for(let i=0;i<=54;i++)c.lineTo(...point(i/54,j/4));
          stroke(Math.abs(j)===4?"#ffe8be":"#fff2d477",.0024);
          stroke("#ffbe7d0e",.034);
        }
        c.save();c.globalCompositeOperation="lighter";
        for(let j=0;j<730;j++){
          const t=rand(),u=rand()*2-1,[x,y]=point(t,u),
            r=.0009+.0029*rand()**3;
          if(!(j%119))ray(x,y,.03,"#ffbf89",.82);
          else disc(x+.006*(rand()-.5),y+.006*(rand()-.5),r,rand()<.61?"#fff9dc":"#ffb476")
        }
        c.restore()
      }
      haze(0,0,.142,.14,"#ffd8b6",.84);
      for(let j=0;j<260;j++){
        const q=rand()*tau,r=.057*Math.sqrt(rand());
        disc(r*C(q),r*N(q)*.84,.002+.004*rand(),j%3?"#ffe2af":"#fff9e2")
      }
      ray(0,0,.121,"#fff8db",1)
    })
  }

  function bloomSprite(){
    if(lunar&&head)return head;
    if(!lunar&&nightBud)return nightBud;
    const tile=cache(374,374,()=>{
      c.translate(187,187);c.scale(158,158);
      if(lunar){
        const {w,h,layers,shade}=lunar;
        c.drawImage(shade,-w*.5,-h*.5,w,h);
        c.globalCompositeOperation="lighter";
        for(let i=0;i<3;i++){
          c.globalAlpha=[.70,.84,.88][i];
          c.drawImage(layers[i],-.5*w,-.5*h,w,h)
        }
        c.globalAlpha=1;haze(-.045,-.187,.36,.31,"#ffaae0",.24)
      }else bloom(1,0,false)
    });
    if(lunar)head=tile;else nightBud=tile;
    return tile
  }

  // Centred dome with six open companion roses and five smaller blooms in the gaps.
  // Each tuple stores a 3D anchor, size, roll, and foreshortening of the flower bowl.
  const bouquet=[
    [ .00,-.01, .455,.48,.056,1],
    [ .00,-.552,.117,.338, .216,.89],
    [ .532,-.268,.189,.349,.74,.935],
    [ .527,.239,.225,.336,1.14,.93],
    [ .014,.50,.23,.324,-.138,.87],
    [-.53,.243,.181,.35,-.84,.9],
    [-.532,-.239,.19,.34,-.566,.94],
    [-.398,-.586,-.141,.254,-.82,.82],
    [ .409,-.588,-.166,.252,.61,.81],
    [ .792,-.049,-.196,.256,.98,.84],
    [-.781,.006,-.162,.258,-1.26,.84],
    [-.31,.512,-.225,.215,-.1,.85]
  ];
  function drawRose(t,h,clock,yaw,pitch,press){
    const grow=s(6,9.56,t),open=s(9.87,13.5,t),out=s(0,1.95,h),
      beat=press*(.65+.35*N(clock*(7+press*4))),
      base=W*.5, centerY=H*(W/H>.83?.401:.385),
      n=R*(.86+.14*open)*(1+.014*N(.9*clock)+.047*beat),
      x=base+R*(N(clock*.53)*.018+N(yaw)*.092)*grow,
      y=hz+(centerY-hz)*grow+(.01*N(.67*clock)+pitch*.054)*R*grow,
      span=(hz-y)/n,knot=.732*span,
      turn=.174*N(clock*.36)+.7*yaw+.44*(1-open)*N(.99*clock),
      lean=pitch*.55+.058*C(clock*.42),
      spread=(.32+.68*s(8.12,14.98,t))*(1+out*1.4);
    if(!probing&&t>6.7)makeLunar();
    const flowers=bouquet.map(([u,v,z,r,roll,tilt],i)=>{
      const delay=i===0?0:.12+.119*(i%4)+(i>6?.25:0);
      const bloom=s(7.47+delay,9.95+delay,t)*(.51+.49*s(9.88+delay,14.52+delay,t));
      const side=u*C(turn)+z*N(turn),deep=z*C(turn)-u*N(turn),
        depth=deep*C(lean)+v*N(lean),size=4.6/(4.6-depth),
        dx=spread*side*size,dy=(v*C(lean)-deep*N(lean))*size*spread;
      return {i,dx,dy,depth,roll,tilt,bloom,r:r*bloom*size*(i?1.084:1)*(1+.014*N(clock*1.24+i*5.7))}
    }).sort((a,b)=>a.depth-b.depth);
    const temp=c;c=layer.getContext("2d");c.clearRect(0,0,W,H);
    c.save();c.translate(x,y);c.scale(n,n);c.lineCap="round";
    c.globalAlpha=(1-out)*grow;
    const knotX=(base-x)/n*.77;
    // Visible light runs through the twisted stems on its way up from the water.
    seed=72891;
    for(const {i,dx,dy} of flowers){
      const bend=.054*N(i*2.42),foot=(base-x)/n+.142*C(i*1.7)*grow;
      const k=knotX+.043*C(i*2.31);
      c.beginPath();c.moveTo(foot,span-.021*grow*(i%3));
      c.quadraticCurveTo((foot+k)*.5,span*.88,k,knot);
      c.quadraticCurveTo(k+dx*.36+bend,knot*.38,dx,dy);
      stroke("#629cf53d",.026);stroke(i%2?"#baecffa8":"#86bcf5ba",.0057);
      for(let j=0;j<91;j++){
        const q=(rand()+clock*.092)%1,p=1-q,
          cx=q<.25?foot+(k-foot)*q*4:k*(1-(q-.25)/.75)+dx*(q-.25)/.75,
          cy=span*p+dy*q;
        disc(cx+.024*(rand()-.5),cy,.0016+.004*rand()**3,j%4?"#a3dcff":"#fff7de")
      }
    }
    const fan=s(7.19,10.5,t);
    if(fan>0){
      haze(0,0,1.1*spread,.99*spread,"#07162e",.96);haze(0,0,spread,.94*spread,"#0d193e",1);
      // Light-catching foliage radiates from behind the convex flower cluster.
      for(let i=0;i<27;i++){
        const a=tau*i/27+.096*N(17*i)+.14*turn,
          u=.39*spread*C(a),v=.36*spread*N(a),
          len=(.636+.146*N(i*7.66))*fan,
          angle=a+.16*C(i*4.12)+.039*N(.72*clock+i);
        c.save(); c.translate(u,v); c.scale(1,.852);
        leaf(0,0,len,angle);leaf(len*.3*C(angle),len*.3*N(angle),len*.49,angle+.48);leaf(0,0,len*.57,angle+2.35);
        c.restore();
        if(i%3===0){
          for(let j=0;j<11;j++){
            const q=a+.13*N(15*j),r=spread*(.94+.19*C(j*13.83)+.02*N(clock+i));
            ray(C(q)*r,.84*N(q)*r,j%4?.018:.039,"#f3faff",.83)
          }
        }
      }
    }
    if(t>7.47){
      const tile=bloomSprite();
      for(const {i,dx,dy,depth,roll,tilt,r,bloom:opening} of flowers){
        if(r<.003)continue;
        c.save();c.translate(dx,dy);c.rotate(roll+.072*N(.64*clock+i)+.31*turn+(1-opening)*.67);
        const fold=.956+.27*(1-opening);
        c.scale(i===0||i%3===1?r:-r,r*tilt*fold);
        c.globalAlpha*=s(.01,.33,opening)*Math.min(1,.897+depth*.29);
        if(!i){
          if(lunar) c.drawImage(lunar.shade,-lunar.w*.5,-lunar.h*.5,lunar.w,lunar.h);
          const detail=lunar?s(9.9,12.22,t):0;
          if(detail<1){
            c.save(); c.globalAlpha*=1-detail;bloom(open,clock,true);c.restore()
          }
          if(detail>0)showLunar(clock,beat,yaw,pitch,detail)
        }else{
          c.drawImage(tile,-1.1835,-1.1835,2.367,2.367);
          if(lunar){
            c.globalCompositeOperation="lighter";
            const alpha=c.globalAlpha;
            for(let j=0;j<lunar.active.length;j+=7){
              const [gx,gy,ph,rate,b,kind]=lunar.active[j];
              const a=ph+rate*clock+i*1.48,w=(.5+.5*N(a*2.6))**6;
              if(w<.11)continue;
              c.globalAlpha=alpha*w;
              const rr=.025+.09*b**3;
              c.drawImage(lunar.lights[kind],gx-rr+.009*C(a),gy-rr+.008*N(a),2*rr,2*rr)
            }
          }
        }
        c.restore()
      }
    }
    const bow=s(8.42,10.66,t);
    if(bow>0){
      if(!ribbon)ribbon=makeBow();
      c.save(); c.translate(knotX,knot); c.rotate(.033*N(.91*clock)+.081*turn);
      c.scale(bow,bow*Math.min(1,.56*span));c.globalAlpha*=bow;
      c.drawImage(ribbon,-.618,-.284,1.236,.832);
      ray(.01,.01,.111,"#ffd28c",.6+.35*N(clock*3.1));
      for(let i=0;i<11;i++){
        const u=(i/10-.5)*.79;
        ray(u,-.122*N(u*6.25)**2,.052,"#fff6d6",(.5+.5*C(2.04*clock+i))**6)
      }
      c.restore()
    }
    c.restore();c=temp;
    c.save(); c.translate(0,hz); c.scale(1,-.45);
    for(let k=0;k<H-hz;k+=3){
      c.globalAlpha=.30*(1-s(0,H-hz,k));
      const v=k/.45,dx=(N(k*.34-clock*3)+N(.82*k+clock))*(1+k*.12);
      c.drawImage(layer,0,hz-v-7,W,7,dx,-v-7,W,7);
    }
    c.restore(); c.drawImage(layer,0,0);
  }




  const mountain=new Image(),valley=new Image(),macro=new Image();
  macro.onload=()=>window.requestIdleCallback?window.requestIdleCallback(makeLunar,{timeout:2600}):window.setTimeout(makeLunar,100);
  macro.src=(window.ROSE_TEXTURES||{}).luna||"luna.webp";
  valley.src=(window.ROSE_TEXTURES||{}).dusk||"dusk.webp";
  mountain.src=(window.ROSE_TEXTURES||{}).lake||"lake.webp";
  let ridge, aurora, prism, curtain;
  function landscape(t,h,clock,yaw){
    const progress=s(0,3,t);
    hz=H*(.498+.235*progress-.166*progress*(1-s(4.46,7,t)));
    const amplitude=1-s(.42,1.81,h), shift=W*.03*N(yaw);
    c.drawImage(sky,0,0);
    c.fillStyle="#0409245b";c.fillRect(0,0,W,H);
    c.save(); c.globalCompositeOperation="lighter";
    // Narrow strips of a translucent curtain in two slowly drifting folds.
    if(!aurora)aurora=cache(256,132,()=>{
      for(let x=0;x<256;x++){
        const a=x/256,b=32+Math.round(178*a),e=214-132*a;
        const color="rgb("+b+","+Math.round(e)+",244)";
        let g=c.createLinearGradient(0,0,0,132);
        g.addColorStop(0,"#603dcb00");g.addColorStop(.42,"#8050fa27");
        g.addColorStop(.73,"#6654e163");g.addColorStop(.89,color);
        g.addColorStop(.951,"#8d58e431");g.addColorStop(1,"#67daef00");
        c.fillStyle=g;c.fillRect(x,0,1,132)
      }
    });
    seed=77123;
    // Build the soft curtain unskewed, then shear once instead of hundreds of
    // expensive subpixel transforms. Stars, dew, mountains and petals stay at full DPR.
    const spacing=W/402, top=hz-H*.81;
    if(!curtain)curtain=cache(Math.ceil((W+.22*H)/spacing),240,()=>{});
    const beamCtx=curtain.getContext("2d");
    beamCtx.clearRect(0,0,curtain.width,240);beamCtx.globalCompositeOperation="lighter";
    for(let j=0;j<2;j++){
      let beam=.82;
      for(let k=0;k<curtain.width;k++){
        const i=k*spacing-.177*H;
        const x=(i-shift)/W,p=clock*.108+j*2.35+1.78,
          v=x*4+.36*N(6*x+p)+.065*N(16*x-.93*p)-.29*p,
          d=.203+.108*N(v*1.33+p*.21)+.041*C(v*2.31+p*.56)+.089*j,
          b=hz-H*d, ht=H*(.31+.09*N(6*x+p)),u=.5+.46*N(4*x-p-2.25);
        beam=beam*.52+rand()*.48;
        beamCtx.globalAlpha=( .70+.28*N(4*x+p*.7-1.14))*(.44+.55*beam)*(j?.59:1);
        beamCtx.drawImage(aurora,Math.floor(u*255),0,1,132,k,(b-.89*ht-top)*292/H,1,ht*292/H)
      }
    }
    c.setTransform(1,0,-.19,1,-.177*H+.19*(hz-top),top);
    c.drawImage(curtain,0,0,curtain.width*spacing,H*240/292);
    c.restore();
    stars(t,h,clock,yaw);
    if(!ridge&&mountain.naturalWidth){
      ridge=cache(W,H*.5,()=>{
        const w=mountain.naturalWidth,v=mountain.naturalHeight,sourceW=w*Math.min(.399,.372*W/H);
        c.drawImage(mountain,.782*w-sourceW/2,0,sourceW,v*.5,0,0,W,H*.5);
        c.globalCompositeOperation="source-atop";
        c.fillStyle="#07072284";c.fillRect(0,0,W,H);
      })
    }
    if(ridge){c.save();c.globalAlpha=amplitude;c.drawImage(ridge,0,hz-H*.491);c.restore()}
    else {c.save();c.globalAlpha=.42;c.drawImage(night,0,hz-H*.733);c.restore()}
    c.save(); c.translate(0,hz);
    c.drawImage(water,0,0,W,H-hz);
    c.scale(1,-1);c.globalAlpha=.62;
    const copy=layer.getContext("2d"),start=Math.max(0,Math.floor(2*hz-H)-4),span=Math.ceil(hz)-start;
    copy.drawImage(canvas,0,start,W,span,0,start,W,span); c.drawImage(layer,0,start,W,span,0,-span,W,span);
    seed=10424;
    const dy=Math.max(1,Math.floor(S/430));
    for(let k=0;k<H-hz;k+=dy*2){
      const srcY=hz-k-dy;
      if(srcY<=0)continue;
      const dx=(N(k*.136-clock*2)+N(k*.37+clock))*(1+k*.058)*(1+rand());
      c.globalAlpha=.24+rand()*.43;
      c.drawImage(layer,0,srcY,W,dy,dx,-k-dy,W,dy*2)
    }
    c.restore();
    c.save();c.globalAlpha=.27;c.drawImage(water,0,hz,W,H-hz);c.restore();
    haze(W*.51,hz,S*.71,S*.058,"#fd789f",.16);
    if(t<3.1){
      c.save();c.globalCompositeOperation="lighter";seed=2673;
      for(let i=0;i<545;i++){
        const x=rand()*W,q=rand()*tau+clock*.26,
          y=hz+S*(.084*N(q+x/S*3)+.18*(rand()-.51));
        c.globalAlpha=(1-s(.2,3.1,t))*(.32+.31*C(clock+q));
        disc(x,y,S*(.0006+.002*rand()**2),"#ffb77d")
      }
      c.restore()
    }
  }
  // All large gestures use the score time. Only ambient glints run while playback is waiting.
  const tones=["#9ee4ff","#ffafd9","#ffdaa8"];
  let sparks, dew;
  function prepareSpray(){
    if(sparks)return;
    sparks=tones.map(tint=>cache(48,48,()=>ray(24,24,23,tint,1)));
    dew=cache(48,48,()=>{
      haze(24,24,24,24,"#a3daff",.21);
      disc(24,24,14,paint(c.createRadialGradient(26,23,4,24,24,14),"#130f3744","#4088cb52","#b5efffb5"));
      stroke(line(21,10,27,38,"#ffffff","#90bde244","#fff4eb"),1.4);
      c.beginPath();c.ellipse(18,15,4,1.5,-.68,0,tau);path("#ffffff");
      c.beginPath();c.ellipse(28,34,5.3,1.3,-.36,0,tau);path("#ffeeec");
      disc(31,31,2.3,"#fffafa")
    })
  }
  function glint(x,y,r,i){
    if(r>.4)c.drawImage(sparks[i%3],x-r,y-r,2*r,2*r)
  }
  function descent(t,x,y,r,quiet){
    const speed=s(0,2.77,t);
    c.save();c.globalCompositeOperation="lighter";
    haze(x,y,r*2.9,r*2.4,"#82d3ff",.17);
    if(!quiet){
      seed=3786;
      // The near and far planes spread from a vanishing point below the lens.
      for(let i=0;i<124;i++){
        const depth=rand()**2, a=rand()*tau, g=rand(),l=rand(),
          p=(rand()+t*(.21+.19*depth))%1,
          u=(.11+.91*p*p)*(W*.71+S*.12)*C(a),
          v=H*(.58-p*(1.16+.24*depth))+.13*S*N(a),
          gain=s(0,.27,p)*(1-s(.82,1,p))*speed,
          px=x+u,py=y+v;
        if(gain<.025||px<0||px>W||Math.abs(u)+Math.abs(v)<1.3*r||py>hz+.038*S)continue;
        const length=(.005+.125*depth*l)*speed*H,
          trailX=px-u*.15*depth*speed,trailY=py+length,tint=tones[i%3];
        c.globalAlpha=gain*(.31+.68*g);
        c.beginPath();c.moveTo(px,py);c.lineTo(trailX,trailY);
        stroke(line(px,py,trailX,trailY,tint,tint+"00"),(.00075+.0022*depth)*S);
        glint(px,py,S*(.002+.019*depth*g),i)
      }
      c.globalAlpha=speed*.7;
      haze(x,y-H*.055,r*.54,H*.126,"#86cdff",.42);
      for(let i=0;i<54;i++){
        const p=(rand()+t*.55)%1,a=rand()*tau,z=rand(),sway=C(a+p*5)*r*(.37+p*1.81);
        c.globalAlpha=speed*(1-p)*.81;glint(x+sway,y-r*.73-H*.22*p,S*(.004+.015*z*z),i)
      }
    }
    c.globalAlpha=.33+.5*speed;
    haze(x,hz,S*.16,S*.019,"#aacbff",.55);
    haze(x,hz,S*.039,S*.107,"#9cb2ff",.29);
    c.restore()
  }
  function crown(t,quiet){
    const q=(t-3)/1.28;
    if(q<=0||q>=1.0)return;
    // Project the rear and front sheets separately, with a refracted inner lip.
    const life=s(0,.085,q)*(1-s(.67,1,q)),rise=(4*q*(1-q))**.82,
      m=quiet?.72:1, radius=S*(.018+.27*(1-(1-q)**2.1))*m;
    c.save();c.translate(.5*W,hz);
    haze(0,0,radius*1.48,.128*S,"#8ccfff",.21*life);
    for(const back of [true,false]){
      const count=276,lip=[],base=[];
      for(let k=0;k<=count;k++){
        const a=(back?pi:0)+pi*k/count,z=N(a),d=C(a),
          v=.5+.5*C(a*13+.84*N(3*a)+.42*C(5*a)),
          peak=v**4*(.8+.18*C(a*7-.3)+.07*N(11*a)),
          height=m*S*rise*(.081+.018*N(5*a)+.013*C(8*a)+peak*.118+.005*N(a*23+q*2))*(1-.23*z),
          r=radius*(1+.07*N(4*a)+.12*peak),b=r*(.58+.38*q);
        lip.push([r*d,z*r*.22-height]);base.push([b*d,b*z*.205]);
      }
      c.globalAlpha=life*(back?.69:.88);
      c.beginPath();
      for(const p of lip)c.lineTo(...p);
      for(let i=count;i>=0;i--)c.lineTo(...base[i]);
      c.closePath();
      path(line(0,-S*.18*rise,0,S*.037,"#e4faffc2","#6abfff88","#423d9b70","#79deff52"));
      c.globalCompositeOperation="lighter";
      c.beginPath();
      for(let k=0;k<=count;k++){
        const [x,y]=lip[k], [u,v]=base[k], b=.15+.13*N(.193*k+q);
        c.lineTo(x+(u-x)*b,y+(v-y)*b)
      }
      stroke("#bffbff81",.0019*S);
      for(let i=1;i<count;i++){
        const [x,y]=lip[i], [u,v]=base[i];
        if(i%8===0){
          c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u*.75,(y+v)*.5,u,v);
          stroke(i%2?"#b3f3ff46":"#ffbdde32",.0018*S);
        }
        if(y<lip[i-1][1]&&y<lip[i+1][1]){
          const r=.013*S*rise;
          c.drawImage(dew,x-r,y-r,2*r,2*r);glint(x,y,r*1.47,i)
        }
      }
      c.beginPath();for(const p of lip)c.lineTo(...p);
      stroke("#72d9ff49",.006*S);
      stroke(line(-radius,0,radius,0,"#acebff","#fff8f8","#f9bad9"),.0026*S);
      c.globalCompositeOperation="source-over"
    }
    c.restore()
  }
  function spray(t,quiet){
    const u=t-3;
    if(u<0||u>2.08)return;
    c.save();c.globalCompositeOperation="lighter";c.translate(.5*W,hz);
    const flash=s(0,.099,u)*(1-s(.12,.64,u))*(quiet?.25:1);
    haze(0,0,S*.74,S*.022,"#b8e7ff",flash*.72);
    haze(0,0,S*.17,S*.19,"#f6bbdc",flash*.58);
    seed=34362;
    for(let i=0;i<(quiet?97:266);i++){
      // Always advance the seed equally, including invisible beads.
      const a=rand()*tau,z=N(a),f=rand(),g=rand(),b=rand(),v=rand(),
        p=(u-.33*rand())/(.57+1.11*f),size=rand();
      if(p<0||p>1)continue;
      const zScale=1+.36*z,dist=S*(quiet?.69:1)*(.038+p*(.18+.51*g))*zScale,
        x=dist*C(a),floor=.23*dist*z, y=floor-4*p*(1-p)*S*(.066+.259*f+.11*v)*zScale,
        r=S*(.0018+.009*size**4)*zScale;
      c.globalAlpha=s(0,.1,p)*(1-s(.8,1,p))*(.37+.44*b);
      if(size>.61)c.drawImage(dew,x-r,y-r,2*r,2*r);
      else disc(x,y,r*.94,tones[i%3]);
      if(i%5===0||size>.89)glint(x,y,r*(1.5+b*2),i);
      if(i%4===0){
        c.globalAlpha*=.37;glint(x,floor+(floor-y)*.42,r*2.1,i)
      }
    }
    c.restore()
  }
  function liftSpray(t,quiet){
    if(t<=3.32||t>=7.66)return;
    const rise=s(3.32,4.78,t),open=s(4.45,6.55,t),fade=1-s(6.49,7.66,t),
      high=s(4.21,4.62,t)*(1-s(4.62,5.18,t)),m=quiet?.65:1;
    c.save();c.translate(W*.5,hz);c.globalCompositeOperation="lighter";
    seed=8913;
    for(let i=0;i<(quiet?684:1734);i++){
      const j=i%3,l=rand(),f=rand(),b=rand(),q=rand(),k=rand(),
        launch=i<1061||quiet?l*1.62:1.6+l*1.79,
        v=(t-3.32-launch-.17*k)*(.69+.16*f),
        gather=s(5.36-.31*k,6.91-.2*k,t),
        a=tau*j/3+v*6.54*m+.36*l+q**5*1.34,
        shift=(.012+.081*q**4)*R,
        rad=R*(.13+.78*v+.21*N(v*8+.6)+.62*open)*m*(1-.93*gather),
        z=N(a),x=C(a)*rad+(f-.5)*shift*3,
        y=-H*(.42*v-.052*v*v+.07*open)*(1-.83*gather)+.2*rad*z+(b-.5)*shift*3,
        r=S*(.001+.0028*k**3)*(.94+.34*z);
      if(v<=0||v>=1.28)continue;
      c.globalAlpha=fade*(1-.58*gather)*s(0,.12,v)*(1-s(.84,1.28,v))*(.67+.28*l)*(.85+.15*z);
      if(i%5===0)glint(x,y,r*(3+5*b),j);
      else disc(x,y,r,tones[j])
    }
    c.globalAlpha=rise*fade*(1-s(5.47,6.86,t));
    haze(0,-H*.23*rise,R*.48,H*.29*rise,"#6bb3ff",.24);
    haze(0,-H*.327,R*1.2,H*.08,"#ffadcb",.31*high);
    c.restore()
  }
  function drop(t,clock,quiet){
    const k=s(.15,3,t),x=W/2,y=H*(.396+.089*t/3+.195*(t/3)**2);
    const r=Math.min(.087*W,.049*H)*(1-.69*k)*(1+.015*N(clock*2));
    descent(t,x,y,r,quiet);
    if(!prism)prism=cache(256,256,()=>{});
    const p=prism.getContext("2d");
    p.save();p.translate(256,256);p.scale(-1,-1);p.drawImage(canvas,W*.5-S*.42,Math.max(0,hz-H*.405),S*.84,H*.81,0,0,256,256);p.restore();
    c.save();c.translate(x,y);c.scale(r,r*(1+.26*k));c.globalAlpha=1-s(2.94,3.01,t);
    haze(-.25,.22,1.61,1.38,"#be8fcc",.27);
    c.beginPath();c.arc(0,0,1,0,tau);c.clip();c.drawImage(prism,-1,-1,2,2);
    c.globalAlpha*=.74;
    for(let j=2;j<58;j++){
      let dy=(j-30)/28;
      let u=.82*Math.sqrt(1-.71*dy*dy),d=dy*(.74+.24*dy*dy);
      c.drawImage(prism,128*(1-u),128*(1+d),256*u,5,-1,dy,2,.039)
    }
    c.globalCompositeOperation="lighter";
    haze(.3,.57,.76,.37,"#70d4ff",.73);haze(-.49,.56,.47,.35,"#d76dd8",.78);
    disc(0,0,1,paint(c.createRadialGradient(0,-.04,.62,0,0,1),"#ecf7ff00","#e4ceff0a","#90bcfe42","#ffdcf18a"));
    c.beginPath();c.arc(0,0,.986,0,tau);stroke(line(0,-1,0,1,"#fff2fd","#b6daf955","#fffaf4"),.033);
    c.beginPath();c.ellipse(-.51,-.668,.055,.247,.81,0,tau);path("#fffcfae3");
    c.beginPath();c.ellipse(.21,.868,.42,.048,-.27,0,tau);path("#f6efffc8");
    disc(-.709,-.451,.042,"#fffcef");
    seed=53429;
    for(let k=0;k<53;k++)disc(rand()*1.73-.86,.8*rand()+.22,.002+rand()**2*.017,"#fff3d4");
    c.restore()
  }

  function ripple(t,clock){
    c.save();c.globalCompositeOperation="lighter";
    const splash=s(2.8,3.12,t)*(1-s(3.18,5.2,t));
    const lip=t<6.55?line(W*.5-S*.43,0,W*.5+S*.43,0,"#82defd","#eccafa","#fff4dd","#ffabd6","#e9ddff"):"#ffc290";
    haze(.5*W,hz,S*.39,S*.084,"#ffb97e",.14+.5*splash);
    seed=24389;
    for(let j=0;j<13;j++){
      const a=j<6?t-3-j*.293:(clock*.45+j*1.2)%3.9;
      if(a<=0||a>=4.6) continue;
      if(t<6.55)seed=24389+j*7113;
      const bright=(1-s(.1,4.6,a))*(j<6?1:s(4,7,t)*.4),
        r=(1-Math.exp(-a*.57))*S*(j<6?.91:.48);
      c.save();c.globalAlpha*=bright;
      c.beginPath();c.ellipse(.5*W,hz,r,r*.158,0,0,tau);
      stroke(lip,S*.002);stroke("#f7786e2b",S*.012);c.restore();
      for(let k=0;k<36;k++){
        const q=rand()*tau;
        const sp=S*.012*rand();
        if(t<6.55){c.globalAlpha=bright*.83;glint(.5*W+C(q)*r,hz+r*N(q)*.158,sp,k);c.globalAlpha=1}
        else ray(.5*W+C(q)*r,hz+r*N(q)*.158,sp,"#ffba81",bright*.9)
      }
    }
    c.restore()
  }
  function stars(t,h,clock,yaw){
    seed=2216;c.save();c.globalCompositeOperation="lighter";
    for(let i=0;i<207;i++){
      const a=rand()*tau,d=rand(),p=clock*(.37+rand());
      const x=((rand()*W+R*(.18*C(p*.3+a)+.2*yaw))%W+W)%W,
      y=rand()*hz+R*.039*N(p*.4),z=(1+C(3*p+a))*.5;
      if(i%3===0) ray(x,y,S*(.003+.013*d**4),"#ebc1b2",.2+z*.76);
      else{ c.globalAlpha=.4+z*.58;disc(x,y,(.0006+.002*d)*S,i%2?"#fff0e0":"#d6ceff");c.globalAlpha=1 }
    }
    c.restore()
  }
  function orbit(t,h,clock,press,front){
    if(t<3.4||h>1.8)return;
    const form=s(3.4,8.38,t),pulse=s(9.7,10.6,t)*(1-s(10.62,11.26,t)),
      lift=s(5.3,9.55,t),swirl=clock*.32+s(3.4,10,t)*6+press*.79;
    c.save();c.globalCompositeOperation="lighter";
    c.globalAlpha=form*(1-s(0,1.8,h));
    seed=1382;
    for(let i=0;i<1024;i++){
      const v=rand(),a=swirl+v*tau*1.87+rand()*.32,j=rand(),k=rand(),l=rand(),m=rand(),w=rand(),
       width=.03+Math.pow(j,5)*.49,
       r=R*(1.06+.22*N(v*pi)+width*(k-.5)+.15*press)*(1-.46*pulse)*(1+1.3*(1-form));
      if((N(a)>0)!==front)continue;
      const x=.5*W+C(a)*r,y=hz-v*lift*.55*H+N(a)*.147*r+R*(l-.5)*width;
      const opacity=front?.23+.65*s(.53,1,Math.abs(C(a))):.95;
      if(i%16===0) ray(x,y,R*(.014+.042*w),"#accfff",opacity*(.54+.42*N(clock*2.3+i)));
      else{c.save();c.globalAlpha*=opacity*(.35+.63*w);disc(x,y,R*(.0015+.008*m**4),i%3?"#c8e8ff":"#f7c3e5");c.restore()}
    }
    c.restore()
  }
  // Two inclined rings orbit the bloom. Draw their back arcs before the petals.
  function halo(t,h,clock,press,yaw,pitch,front){
    const amount=s(8.8,11.83,t)*(1-s(.0,1.44,h));
    if(amount<=0)return;
    const x=W*.5+R*(.018*N(clock*.53)+.115*N(yaw)),
      y=H*.393+R*(.012*N(clock*.67)+pitch*.08);
    c.save(); c.globalCompositeOperation="lighter";c.translate(x,y);seed=4491;
    for(let i=0;i<618;i++){
      const lane=i%2?1:-1,ph=rand()*tau,drift=rand(),glow=rand(),spark=rand(),
        a=ph+clock*(.33+.061*lane)+.88*press,
        z=N(a),width=.024+.31*drift**4,
        r=R*(1.12+.08*lane+width*C(i)+.09*press)*(.46+.54*s(9.58,12.84,t)),
        tilt=.32*lane+.17*N(clock*.39+lane)+yaw*.21;
      if((z>0)!==front)continue;
      const u=r*C(a),v=r*(z*(.52+.13*lane)+N(i*18)*width+.087*C(a*3+clock*.41)),
        dx=u*C(tilt)-v*N(tilt),dy=v*C(tilt)+u*N(tilt),
        intensity=amount*(.32+.67*glow)*(.18+.8*(.5+.5*C(ph*4+clock*2.26+spark*20))**2)*
          (front?.34+.63*s(.48,1,Math.hypot(u,v)/R):1);
      c.globalAlpha=intensity;
      if(i%16===0)ray(dx,dy,R*(.023+.065*spark),"#bfdbff",.95);
      else disc(dx,dy,R*(.0015+.0044*spark**4),i%6?"#d3eeff":"#ffe3fb")
    }
    c.restore()
  }
  function supernova(t,front){
    if(t<10||t>19.45)return;
    const burst=t>=15.12,a=t-(burst?15.12:10);
    c.save();c.globalCompositeOperation="lighter";seed=2903;
    for(let i=0;i<760;i++){
      const q=rand()*tau,v=(a-rand()*(burst?.185:.95)),depth=rand(),k=rand(),j=rand(),l=rand(),m=rand();
      if((m<.1)!==front||v<0)continue;
      const r=R*((burst?.82:.07)+(1-Math.exp(-v*1.6))*(.89+2.64*depth)),
        x=W*.5+C(q)*r,y=H*.39+N(q)*r+R*.068*v*v,alpha=1-s(.1+j,2.8+k,v);
      if(i%7===0)ray(x,y,R*.085*l,"#d8edff",alpha*.86);
      else{
        c.globalAlpha=alpha*.84;c.beginPath();c.moveTo(x,y);
        c.lineTo(x-(x-W*.5)*.47/(1+v*v*8),y-(y-H*.39)*.47/(1+v*v*8));
        stroke(i%2?"#adddff":"#fbe2ff",R*(.001+.005*l));c.globalAlpha=1
      }
    }
    c.restore()
  }


  function meadow(h,clock,yaw,pitch){
    const useValley=valley.complete&&valley.naturalWidth>0;
    if(!useValley&&!flowers){
      flowers=Array.from({length:4},(_,i)=>cache(184,294,()=>{
        c.translate(92,80);c.scale(73,73);
        c.fillStyle="#e9449a85";c.fillRect(-.012,0,.024,3);
        leaf(.03,.98,.95,-.46);leaf(-.02,1.35,.93,pi+.61);
        c.scale(1,.58+i*.088);c.rotate(i*1.82);
        bloom(.32+i*.3,i,false);
      }));
    }
    c.save();
    const v=s(5.96,8.43,h),reveal=s(6.4,10.86,h),y=H*(.52+.046*pitch),travel=.38*(1-reveal);
    c.globalAlpha=v;
    if(useValley){
      const iw=valley.naturalWidth,ih=valley.naturalHeight;
      const scale=Math.max(W/iw,H/ih)*1.042/(.53+.47*reveal);
      const w=iw*scale,k=ih*scale,dx=(W-w)*(.5+.42*N(yaw+.09*N(clock*.14))),
        dy=(H-k)*(.936-.44*reveal+.36*N(pitch)*reveal);
      c.drawImage(valley,dx,dy,w,k);
      seed=9134;
      c.save(); c.globalCompositeOperation="lighter";
      const sun=dx+w*.5;
      haze(sun,dy+k*.346,w*.113,k*.139,"#ffad58",.2+.042*N(clock*.51));
      for(let i=0;i<82;i++){
        const y=.44+.15*rand(), x=.5+(rand()-.5)*(.02+.74*(y-.44)),a=clock*(1.2+rand())+i*6.87;
        c.globalAlpha=v*reveal*(.53+.46*N(a))**5*.52;
        c.fillStyle="#fff8c9";c.fillRect(dx+w*x,dy+k*y,.0019*w*(1.2+.8*C(a)),Math.max(1,S*.001))
      }
      c.restore();
    }else{
    c.fillStyle=line(0,0,0,H,"#9e6384","#ffb05e","#862d45");c.fillRect(0,0,W,H);disc(.5*W,y-.056*H,.054*S,"#fff0ac");
    haze(.5*W,y,W*.76,H*.44,"#ffa49c",.89);
    haze(.34*W,y,H*.39,H*.28,"#ffd58e",.63);
    for(let i=0;i<4;i++){
      c.beginPath();c.moveTo(0,H);
      for(let x=0;x<=W+4;x+=4){
        c.lineTo(x,y+S*(.026*N(7*x/W+i+yaw)-.01*C(11*x/W+9*i)+.03*i))
      }
      c.lineTo(W,H);path(["#5220397f","#391830ac","#291529","#0e0a1c"][i])
    }
    seed=972;
    for(let i=0;i<42;i++){
      const k=i/41,d=k*k,g=.011+.189*d+.099*d*d*d;
      const size=R*g*(1+.43*d),
        n=Math.min(154,Math.floor(1.77*W/size)),
        m=-yaw*(.12+.39*k)+.91*k;
      for(let j=0;j<n;j++){
        const x=(((j+rand())/n+m+300)%1)*(W+size*3)-1.5*size,
          center=y+(.033+.59*d+travel*(d-.61))*H+
            S*(.035*N(x/W*6+1.1*yaw+i*.09)+.016*C(x/W*11+3*k))+size*(rand()-.5)*1.18-.011*H*rand(),
          wiggle=clock*1.37+3*k+x/W*6, r=size*(.39+rand()*.79),
          index=Math.floor(rand()*flowers.length);
        c.globalAlpha=v*(.41+rand()*.56); c.drawImage(flowers[index],x-r+N(wiggle)*r*.145,center-r*.68+N(wiggle-1)*r*.065,2*r,r*3.18)
      }
      c.globalAlpha=v;if(i===12||i===22||i===34)haze(W*.46,y+H*.033,W*.92,H*(i===12?.18:.27),"#f39490",.43)
    }
    }
    c.globalCompositeOperation="lighter"; 
    for(let i=0;i<91;i++){
      const a=rand()*tau+clock*.49;
      ray(rand()*W+.043*R*N(a),y+rand()*H*.51+.17*R*C(a),R*(.014+.046*rand()**4),"#ffc78c",.55+.4*N(a))
    }
    c.restore()
  }
  function butterfly(x,y,r,a,clock,i){
    c.save();c.translate(x,y);c.rotate(a);
    c.scale(r,r);
    const color=["#ff649a","#ff9163","#ffcc81","#fea6d5"][i%4];
    c.globalCompositeOperation="lighter";haze(0,0,1.83,1.39,color,.57);c.globalCompositeOperation="source-over";
    for(let side=0;side<2;side++){
      c.save();c.scale((side?-1:1)*(.62+.38*N(clock*(10.9+i%5)+i*2.84)),1);
      c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(.17,-.5,.91,-.87,.96,-.75);
      c.bezierCurveTo(.97,-.52,.91,-.11,.58,0);
      c.bezierCurveTo(1,.41,.36,.99,0,.19);
      path(line(.07,.06,.93,-.43,"#42102f",color,"#ffd8bf","#eb6688"));
      stroke("#fff0c5",.042);
      if(r>8){
        c.beginPath();c.moveTo(.06,.04);c.quadraticCurveTo(.5,-.45,.91,-.72);c.moveTo(.05,.04);
        c.quadraticCurveTo(.46,-.28,.87,-.31);
        c.moveTo(.05,.09);c.lineTo(.59,.44);stroke("#8d1e477b",.023);
        disc(.69,-.31,.052,"#fff4d8");disc(.47,.35,.094,"#ffebc8")
      }
      c.restore()
    }
    c.beginPath(); c.ellipse(0,0,.057,.32,0,0,tau);path("#ffdfad"); c.restore()
  }
  function flight(h,clock,yaw,pitch){
    if(h>5.96)meadow(h,clock,yaw,pitch);
    c.save(); c.globalCompositeOperation="lighter";
    const x=W*.5,y=H*(.4+.068*s(.8,5,h)),birth=s(.01,1.39,h),stars=s(1.36,3.45,h)*(1-s(5.96,8.2,h));
    haze(x,y,S*(1+stars),S*.76,"#f666a3",birth*(1-s(6,8,h))*.46);
    if(stars>0){
      seed=8413;
      for(let i=0;i<671;i++){
        const q=rand()*tau+.42*h,r=(.02+((rand()+h*.44)%1)**2)*Math.max(H,W)*.89;
        c.globalAlpha=stars*rand();
        c.beginPath();c.moveTo(x+C(q)*r,y+N(q)*r);c.lineTo(x+C(q+.024)*r*.57,y+N(q+.024)*r*.57);
        stroke(i%3?"#ffb990":"#e496ff",S*(.00072+.0015*rand()))
      }
      c.globalAlpha=stars;ray(x,y,S*.088,"#ffceb7",.59)
    }
    c.restore();
    seed=1283;
    for(let i=0;i<63;i++){
      const phase=rand()*tau,rate=rand(),a=phase+h*.42,
        v=s(.49*rate,1.62+.62*rate,h),into=s(1+rate,4.2+rate,h),settle=s(5+rate,10+rate,h),
        reach=(.49+rand())*(v*(1-into*.59)+.59*settle)+.76*(1-v),
        u=x+(.52*C(a)+.095*N(clock+phase))*reach*(R*2+(W-R*2)*settle),
        z=y+(.42*N(a)+.05*N(clock*1.61+phase))*reach*(R*2+(H-R*2)*settle)+H*.131*settle;
      c.save(); c.globalAlpha=s(.42*rate,.53+.42*rate,h)*(i%3===0?1:1-s(6.28+rate,9.4+rate,h));
      butterfly(u,z,R*(.018+.143*rate**3)*(.8+.65*N(a)**2)*(1-.18*into),.22*N(clock*2+phase)+.52*C(a),clock,i); c.restore()
    }
  }
  return function render(t,h,clock,yaw=0,pitch=0,press=0,quiet=false){
    t=Math.max(0,t);
    resize();
    if(!W||!H)return;
    if(h<3.4){
      landscape(t,h,clock,yaw);
      if(t<7.66){
        prepareSpray();
        // Keep contact and the rings on the water as the camera rises above the shore.
        hz=H*(.498+.182*s(0,3,t)+.053*s(4.25,6.3,t))
      }
      ripple(t,clock);
      if(t<3.01)drop(t,clock,quiet);
      if(t>=3&&t<7.66&&h<0){
        crown(t,quiet);spray(t,quiet);liftSpray(t,quiet)
      }
      if(t>=3.4){
        orbit(t,h,clock,press,false);supernova(t,false);halo(t,h,clock,press,yaw,pitch,false);
        if(t>6&&h<1.95){
          c.save(); c.globalCompositeOperation="lighter";
          haze(W*.5,H*.393,R*1.67,R*1.58,"#568fff",s(7,10,t)*(.21+press*.39));
          c.restore();drawRose(t,h,clock,yaw,pitch,press);
        }
        halo(t,h,clock,press,yaw,pitch,true);orbit(t,h,clock,press,true);supernova(t,true);
        if(t>10&&t<11.3){
          c.save();c.globalCompositeOperation="lighter";
          haze(W*.5,H*.393,R*2.97,R*1.52,"#e7edff",s(10,10.32,t)*(1-s(10.43,11.3,t))); c.restore()
        }
      }
    }
    if(h>=0){
      c.save();c.globalAlpha=s(1.55,3.39,h);c.drawImage(sky,0,0);c.restore();
      flight(h,clock,yaw,pitch)
    }
  }
};



