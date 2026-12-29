// Canvas rendering for WebViews with acceleration disabled.
window.createFallback = function (canvas) {
  const context = canvas.getContext("2d", {alpha:false,willReadFrequently:true});
  let flowerFace, c=context, W=0,H=0,S=0,R=0,hz=0,sky,water,layer,night,seed;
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
    flowerFace=ridge=curtain=null;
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

  // Centred dome with six open companion roses and six smaller blooms in the gaps.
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
    [-.31,.512,-.225,.215,-.1,.85],
    [ .31,.512,-.225,.215, .1,.85]
  ];
  // Hinged petal cups. The back row loosens first. The near lip then folds
  // down to reveal the same stardust core through the whole opening.
  function unfold(f,front,id){
    for(let row=1;row>=0;row--){
      const count=5+row;
      for(let j=0;j<count;j++){
        const a=tau*j/count+row*2.39+id*1.71,z=N(a);
        if((z>0)!==front)continue;
        const p=s(.03+row*.07+.076*(z+1),.74+.107*row+.064*z,f);
        c.save();
        c.globalAlpha*=(1-s(.64+.12*row,1,f))*(front?.91:.78);
        c.translate(C(a)*(.17+.44*p+.07*row),.456+.066*row+(.59+.24*row)*p*z-.38*p);
        c.rotate(C(a)*(.34+p*1.01)+.13*N(a*4));
        c.scale(.35+.133*p+.04*row,(.94+.15*row)*(1-p*.6)*(front?1-.47*p:1));
        c.beginPath();c.moveTo(0,.18);
        c.bezierCurveTo(-.6,.11,-1.21,-.76,-.68,-.97);
        c.bezierCurveTo(-.27,-1.19,.07,-.993,.51,-1.035);
        c.bezierCurveTo(1.28,-.97,.78,-.08,0,.18);
        path(line(-.49,-1.12,.27,.14,row?"#bcf4ff":"#ffd2e9",row?"#4272b9":"#9e5998","#12346a","#0f123a"));
        stroke("#a7dcffc9",.012);
        c.beginPath();c.moveTo(-.68,-.97);c.bezierCurveTo(-.27,-1.19,.07,-.993,.51,-1.035);
        stroke("#f4f7ff",.019);
        c.save();c.globalCompositeOperation="lighter";
        for(let k=0;k<46;k++){
          const v=.65*N(43*k+a),u=-.95+.77*C(37*k)**4;
          disc(v,u,.011+.026*N(a+k)**6,k%3?"#d9efffbe":"#ffdeb2a7");
          if(k%13===0)c.drawImage(sparks[k%3],v-.116,u-.116,.232,.232)
        }
        c.restore()
        c.restore()
      }
    }
  }
  function drawRose(t,h,clock,yaw,pitch,press){
    const grow=s(6,8.92,t),open=s(7.02,13.5,t),out=s(0,1.95,h),
      beat=press*(.65+.35*N(clock*(7+press*4))),
      base=W*.5, centerY=H*(W/H>.83?.401:.385),
      n=R*(.86+.14*open)*(1+.014*N(.9*clock)+.047*beat),
      x=base+R*(N(clock*.53)*.018+N(yaw)*.092)*grow,
      y=hz+(centerY-hz)*grow+(.01*N(.67*clock)+pitch*.054)*R*grow,
      span=(hz-y)/n,knot=.732*span,
      turn=.174*N(clock*.36)+.7*yaw+.44*(1-open)*N(.99*clock),
      lean=pitch*.55+.058*C(clock*.42),
      spread=(.23+.77*s(8.22,14.36,t))*(1+out*1.4);
    if(!probing&&t>6)makeLunar();
    if(t<15.25&&!sparks)prepareSpray();
    const flowers=bouquet.map(([u,v,z,r,roll,tilt],i)=>{
      // Grow a single cup before the surrounding six, then fill in the back row.
      const start=i===0?6.16:8.08+(i%3)*.41+(i>6?1.45:.11)+(i*3%7)*.126;
      const flare=i===0?s(7.44,13.31,t):s(start+.65,Math.min(15.23,start+4.65),t);
      const bloom=s(start,start+(i?2.31:2.94),t)*(.62+.38*flare);
      const side=u*C(turn)+z*N(turn),deep=z*C(turn)-u*N(turn),
        depth=deep*C(lean)+v*N(lean),size=4.6/(4.6-depth),
        dx=spread*side*size,dy=(v*C(lean)-deep*N(lean))*size*spread;
      return {i,dx,dy,depth,roll,tilt,bloom,flare,r:r*bloom*size*(i?1.084:1)*(1+.014*N(clock*1.24+i*5.7))}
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
    const fan=s(8.44,12.54,t);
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
    if(t>6.16){
      const tile=bloomSprite();
      for(const {i,dx,dy,depth,roll,tilt,r,bloom:opening,flare} of flowers){
        if(r<.003)continue;
        c.save();c.translate(dx,dy);c.rotate(roll+.072*N(.64*clock+i)+.31*turn+(1-flare)*.27);
        const fold=.956+.16*(1-flare);
        c.scale(i===0||i%3===1?r:-r,r*tilt*fold);
        c.globalAlpha*=s(.01,.33,opening)*Math.min(1,.897+depth*.29);
        if(flare<1)unfold(flare,false,i);
        c.save();
        c.scale(.43+.57*flare,.67+.33*flare);
        if(!i){
          if(lunar){
            c.drawImage(lunar.shade,-lunar.w*.5,-lunar.h*.5,lunar.w,lunar.h);
            showLunar(clock,beat,yaw,pitch,1)
          }else bloom(open,clock,true)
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
        c.restore();
        if(flare<1)unfold(flare,true,i);
        c.restore()
      }
    }
    const bow=s(10.56,13.9,t);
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




  const mountain=new Image(),valley=roseValley(),macro=new Image();
  macro.onload=()=>window.requestIdleCallback?window.requestIdleCallback(makeLunar,{timeout:2600}):window.setTimeout(makeLunar,100);
  macro.src=(window.ROSE_TEXTURES||{}).luna||"luna.webp";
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
  // The score controls the dive, the breach and the breakup. Body points are in
  // whale space, from the fluke at -415 to the nose at 498, before the camera roll.
  let plankton;
  function makePlankton(){
    if(plankton)return;
    prepareSpray();
    plankton=cache(1220,840,()=>{
      seed=7147851;
      c.globalCompositeOperation="lighter";
      for(let i=0;i<13550;i++){
        const x=1220*rand(),y=840*rand(),d=rand()**6;
        c.globalAlpha=.28+.72*rand();
        disc(x,y,.39+1.58*d,i%9?"#d6eaff":"#ffd0e4");
        if(i%44===0)glint(x,y,3+13*d,i)
      }
    })
  }
  // Bake the star dust before contact when the phone has a spare frame.
  if(window.requestIdleCallback)window.requestIdleCallback(makePlankton,{timeout:1800});
  function pose(t,quiet){
    // Start almost under the rostrum. Follow the shoulder past the lens, then
    // release the tracking point while pulling far enough back to see both flukes.
    const u=Math.max(0,t-5.53),wide=s(.76,1.52,W/H),sail=s(5.53,9.89,t),arch=s(8.36,11.56,t),
      rise=1-(1-Math.min(1,u/1.96))**2.07,
      pass=1-s(6.68,8.16,t),close=pass*(quiet?.22:1),
      a=-.878+.223*rise+.18*sail+.088*arch+wide*(.208+.122*pass)-.247*(1-wide)*(1-pass),
      lens=1+.32*wide*(1-pass),
      far=Math.min(.987*W,H*(.974+.081*wide)),near=Math.min(W*3.83,H*4.69),
      trackSpan=far+(near-far)*close,
      span=trackSpan*(1+.25*close*s(5.55,6.28,t)),
      eye=.49-.401*rise,follow=eye*pass,
      trackX=.5*W+trackSpan*lens*(-follow*C(a)+.04*sail+.013*arch-.052*(1-rise)),
      apex=Math.max(H*(.418-.058*sail+.028*arch-.056*wide)+far*.016*N(u*1.89),
                    .044*H+far*(.512*-N(a)+.061)),
      trackY=(hz+.029*trackSpan)*(1-rise)+apex*rise-follow*N(a)*trackSpan,
      // Project the eye before the push-in. Keep it on a short, gentle
      // screen-space arc before the camera releases the tracking point.
      ex=lens*(.204*C(a)+.014*N(a)),ey=.204*N(a)-.014*C(a),
      lock=s(5.88,6.42,t)*(1-s(6.96,7.91,t))*(quiet?0:1),
      pan=s(6.1,7.22,t),
      x=trackX+ex*(trackSpan-span)+lock*(W*(.426+.122*pan)-trackX-ex*trackSpan),
      y=trackY+ey*(trackSpan-span)+lock*(H*(.529-.097*pan)-trackY-ey*trackSpan);
    return {x,y,a,span,lens,u,wave:(quiet?.29:1)*N(u*3.02),beat:quiet?.27:1,close}
  }
  let seaMist;
  function leviathanMist(t,quiet){
    if(t<5.53||t>9.8)return;
    const u=t-5.53,fog=s(0,.17,u)*(1-s(1.19,4.27,u))*(quiet?.32:1),
      retreat=1-s(6.68,8.16,t),swash=.688+.38*retreat;
    if(fog<.001)return;
    if(!seaMist)seaMist=["#78ddff","#ff9f8e","#ffc5ad"].map(col=>cache(96,96,()=>haze(48,48,47,47,col,1)));
    c.save();c.globalCompositeOperation="lighter";
    c.translate(.5*W-.023*S,hz);
    const sweep=Math.min(.66*W,S*(.95+.31*retreat));
    seed=117747;
    // Water sheets form two turbulent fans with different depth and velocity.
    for(let i=0;i<(quiet?190:1544);i++){
      const side=i%2?1:-1,delay=rand(),far=rand(),speed=rand(),k=rand(),l=rand(),d=rand(),v=rand(),
        p=(u-delay*.89)/(.81+2.51*k),j=side===1?(d>.33?0:2):(d>.26?1:0);
      if(p<=0||p>=1)continue;
      const x=(p*(.13+.71*far)+(.25*far+.24*(l-.5))*(.48+swash))*side*sweep,
        y=((d-.47)*.092-4*p*(1-p)*(.054+.393*speed**2+.12*v)*swash)*H,
        gain=fog*s(0,.19,p)*(1-s(.47,1,p))*(.57+.43*v);
      if(Math.abs(x)>W*.63)continue;
      if(i%5===0){
        const r=S*(.035+.105*l)*swash;
        c.globalAlpha=.126*gain;
        c.drawImage(seaMist[j],x-r,y-r*.69,2*r,r*1.38)
      }
      c.globalAlpha=gain;
      if(i%4===0)glint(x,y,S*(.004+.026*speed**5),j);
      else disc(x,y,S*(.00059+.00253*l**3),j===0?"#a9eaff":"#ffbb9f")
    }
        // A warm counterlight catches the fine windblown spray at the waterline.
    seed=79432;
    for(let i=0;i<(quiet?84:403);i++){
      const drift=rand(),side=i%2?1:-1,spread=rand(),k=rand(),h=rand(),p=(u-.46*drift)/(.86+1.89*h),
        x=side*sweep*(.09+.38*spread+p*(.24+.57*drift))-.083*S,
        y=-S*(.038+.07*spread+.148*k)*4*p*(1-p)+.07*S*(h-.5);
      if(p<0||p>=1||Math.abs(x)>W*.55)continue;
      c.globalAlpha=fog*s(0,.06,p)*(1-s(.49,1,p))*(.48+.48*k);
      if(i%8===0)glint(x,y,S*(.006+.027*spread**2),side>0?0:2);
      else disc(x,y,S*(.0011+.0026*h**2),side>0?"#b0e5ff":"#ffc58a")
    }
    c.globalAlpha=fog;
    haze(-.131*S,-.031*S,.394*S,.126*S,"#ffad87",.42);
    haze(.17*S,-.038*S,.456*S,.114*S,"#82d7ff",.37);
    haze(0,.017*S,.663*S,.022*S,"#efe0be",.47);
    c.restore()
  }

  function limb(t,wing,dim){
    // Long pectorals have an independently hinged wrist and scalloped leading edge.
    c.save();c.translate(136,wing*78);
    c.rotate(wing*(wing<0?.073+.129*N(t.u*2.57+.89)*t.beat:-.021+.107*N(t.u*2.35-.1)*t.beat));
    c.scale(1,wing*(1+.086*t.wave));
    const tip=(wing<0?-348:-243)+31*t.wave;
    function edge(p,f){
      const w=(21*(1-p)+35*N(pi*p)**.86)*(1+.031*N(79*p+N(18*p)*2)*f+.017*C(95*p)),
        x=tip*p+(wing<0?-19:46)*N(pi*p)+f*w,
        y=(wing<0?203:237)*p-28*N(p*tau)*.18+f*w*(.25+.73*p)+22*N(pi*p)*t.wave;
      return [x,y]
    }
    const outline=new Path2D();
    for(let k=0;k<=82;k++)outline.lineTo(...edge(k/82,1));
    for(let k=82;k>=0;k--)outline.lineTo(...edge(k/82,-1));
    c.globalAlpha*=dim;
    c.fillStyle=line(-21,-21,-121,254,"#284779bc","#5587c6c9","#7598da94","#bcdbffb9");
    c.fill(outline);
    c.save();c.clip(outline);c.globalCompositeOperation="lighter";
    c.globalAlpha*=.93;c.drawImage(plankton,wing<0?-420:-716,-188);
    haze(-103,124,91,50,"#76caff",.21);
    for(let j=0;j<13;j++){
      c.beginPath();
      for(let k=0;k<=36;k++)c.lineTo(...edge(k/36,.198*j-1.28+.09*N(.25*k+j)));
      stroke(j%2?"#8dbfff34":"#ded9ff40",.8)
    }
    c.restore();c.globalCompositeOperation="lighter";c.strokeStyle="#7cbfff42";c.lineWidth=6;c.stroke(outline);
    c.strokeStyle="#c8eeffc4";c.lineWidth=1.17;c.stroke(outline);
    for(let i=0;i<85;i++){
      const p=(i/85+.07*t.u)%1,[x,y]=edge(p,i%2?1:-1);
      disc(x,y,.81+1.1*C(i)**6,"#ffe8e5");
      if(i%9===0)glint(x,y,7+10*N(t.u*2+i)**2,i)
    }
    c.restore()
  }
  function flukes(t,x,y,slope){
    c.save();c.translate(x,y);c.rotate(slope+.085*t.wave);c.scale(1,.89+.11*C(t.u*3.04));
    for(const f of [-1,1]){
      c.save();c.scale(1,f*(f===1?.85:1));
      const outline=new Path2D();
      outline.moveTo(12,-7);outline.bezierCurveTo(40,34,-23,87,-84,129);
      outline.bezierCurveTo(-115,151,-142,158,-161,162);
      outline.bezierCurveTo(-119,125,-116,82,-101,42);
      outline.bezierCurveTo(-94,25,-83,6,-63,0);
      outline.lineTo(-32,-4);
      c.fillStyle=line(-20,3,-116,166,"#244881ed","#5e8fc3b9","#a1cef59f");
      c.fill(outline);c.save();c.clip(outline);c.globalCompositeOperation="lighter";
      c.drawImage(plankton,-747,-484);
      haze(-86,79,57,86,f<0?"#86cdfb":"#ffb2a0",.25);
      for(let i=0;i<49;i++){
        const p=(.0147*i+.128*t.u)%1;
        disc(-18-112*p+17*C(i*3.68),19+p*112,1.14+1.28*N(i*59)**4,i%3?"#c9eeffb6":"#ffe0dbbd")
      }
      for(let j=0;j<15;j++){
        c.beginPath();c.moveTo(11,-7+j);
        c.bezierCurveTo(-.4-6*j,45,-50-4.9*j,124,-161,162);
        stroke("#c4e0ff4e",.87)
      }
      c.restore();c.globalCompositeOperation="lighter";
      c.strokeStyle="#74b2ff44";c.lineWidth=5;c.stroke(outline);
      c.strokeStyle="#cef4ffba";c.lineWidth=1.37;c.stroke(outline);
      for(let i=1;i<32;i++){
        const k=i/32;
        glint(14-175*k,14+145*k+17*N(k*pi),3.2+6*N(18*k+t.u*3)**4,i)
      }
      c.restore()
    }
    c.restore()
  }
  // Catmull-Rom contour samples retain the wide, blunt rostrum and narrow caudal peduncle.
  const hull=[[-415,18],[-359,21],[-277,35],[-165,67],[-76,90],[45,105],
    [122,113],[194,111],[260,98],[341,83],[416,69],[463,54],[490,32],[497,15],[498,0]];
  // Project three moving helices around the flexing spine. A near arc crosses the
  // silhouette, while the far half is occluded by the body and its paired fins.
  let vapour;
  function whaleAura(q,front){
    const strength=s(.19,.91,q.u)*(1-s(4.54,5.56,q.u));
    if(strength<=0)return;
    if(!vapour)vapour=["#59caff","#ff9070"].map(tint=>cache(80,80,()=>haze(40,40,39,39,tint,.98)));
    const phase=q.u*q.beat,steps=122,zoom=1-.38*q.close;
    c.save();c.globalCompositeOperation="lighter";
    for(let strand=0;strand<3;strand++){
      const ice=strand!==1,tint=ice?"#a5edff":"#ffbb94",strong=ice?"#75dfff":"#ff937a",
        pts=[],fan=strand===2?1.88:ice?1.36:1.54;
      for(let i=0;i<=steps;i++){
        const u=i/steps,core=-555+1018*u,k=1-s(-415,78,core),
          spine=12-23*C(core*.005)+k*(43+64*q.beat*N(2.98*q.u+.005*Math.max(-415,core))-32*s(1.86,2.64,q.u))+.012*core,
          theta=u*tau*fan+phase*1.18+strand*2.21+.29*N(6*u-phase*.66),
          radius=(84+106*s(-416,42,core)-92*s(274,478,core)+18*N(9*u+phase))* (strand===2?1.28:ice?.98:1.075),
          depth=N(theta),x=core+.128*depth*radius,y=spine+C(theta)*radius,
          edge=s(0,.145,u)*(1-s(.82,1,u)),pulse=.68+.32*(.5+.5*C(23*u+phase*3.72+strand))**3,
          eye=s(40,87,Math.hypot(x-204,y+14)),
          cross=s(.39,.89,Math.abs(C(theta))),dimmer=front?.42+.58*cross:.92;
        pts.push({x,y,depth,glow:strength*edge*pulse*eye*dimmer,side:front?depth>=0:depth<0})
      }
      // Place the strongest light on the curves clearing the skin, not over the face.
      seed=34789+strand*774;
      for(let i=0;i<steps;i++){
        const a=pts[i],b=pts[i+1];
        if(!a.side||!b.side||a.glow<.012)continue;
        c.globalAlpha=a.glow;
        c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
        stroke(strong+"26",15.4*zoom);stroke(tint+"57",5.3*zoom);stroke(tint+"ee",2.03*zoom);
        if(i%3===0){
          const r=(42+28*C(i*.037+phase)**2)*zoom;
          c.globalAlpha=.465*a.glow;
          c.drawImage(vapour[strand%2],a.x-r,a.y-r,r*2,r*2)
        }
      }
      // Offset points along the curves at independent speeds for a current of stardust.
      for(let i=0;i<542;i++){
        const z=(rand()+phase*(.071+.059*rand()))%1,n=z*steps,j=Math.floor(n),v=n-j,
          a=pts[j],b=pts[j+1],d=rand(),f=rand(),w=rand(),h=rand(),g=rand(),r=rand();
        if(!a.side||a.glow<.008)continue;
        const fuzz=(9+69*d**3)*zoom,x=a.x+(b.x-a.x)*v+(f-.5)*fuzz,y=a.y+(b.y-a.y)*v+(w-.5)*fuzz,
          blink=.41+.59*N(8*z+phase*2.6+i)**4;
        c.globalAlpha=Math.min(1,a.glow*(1.07+1.57*h)*blink);
        if(i%11===0)glint(x,y,zoom*(6+25*g**4),ice?0:2);
        else disc(x,y,zoom*(1.02+2.13*r**3),i%4?tint:"#fff1dc")
      }
    }
    // Small, separately phased companions orbit the flukes, throat and shoulders.
    // Draw each on its own depth pass, clear of the eye and the rostrum.
    const track=phase*.98;
    for(let i=0;i<16;i++){
      const a=i*2.398+track*(.82+.14*(i%4)),z=N(a),distance=.5+.5*z;
      if((z>0)!==front)continue;
      const x=-427+54*i+51*N(a*.91+1.82*i)+21*C(phase*2.62+i),
        y=43*(1-s(-384,94,x))+(208+54*N(i*3.76))*C(a)+27*C(phase*2.9+i*2.38),
        clear=s(80,156,Math.hypot((x-251)*.87,y+17)),
        alpha=strength*clear*(.81+.19*distance)*(.68+.32*s(70,132,Math.abs(y))),
        r=(20+16*distance+11*N(3.42*i)**4)*(1-.57*q.close),
        turn=.43*C(a+.8)-q.a-.31+.29*N(2.37*phase+i);
      if(alpha<.027)continue;
      c.globalAlpha=alpha;
      const tone=i%2?3:2;
      for(let j=1;j<=6;j++){
        const k=j/6,dx=x-r*k*(.73+.34*C(i)),dy=y+r*k*(1.86+.42*N(a))+.25*r*N(i+2.73*j+phase*3);
        c.globalAlpha=alpha*(1-.84*k);
        disc(dx,dy,r*(.028+.043*N(phase*4+i+j)**2),i%2?"#ffdef5":"#ffdb9a")
      }
      c.globalAlpha=alpha;
      butterfly(x,y,r,turn,q.u*(.57+.43*q.beat),i*4+tone);
      glint(x,y,r*.49,i%2?1:2)
    }
    c.restore()
  }
  function cetacean(t){
    const body=new Path2D(),hi=[],lo=[],ridge=[],height=[];
    for(let l=0;l<hull.length-1;l++){
      const [a,b]=hull[l],[d,e]=hull[l+1],prior=hull[Math.max(0,l-1)][1],next=hull[Math.min(l+2,hull.length-1)][1];
      for(let i=0;i<9;i++){
        const r=i/9,x=a+(d-a)*r,
          w=b+.5*r*(e-prior+r*(2*prior-5*b+4*e-next+r*(3*b-3*e+next-prior))),
          u=1-s(-415,78,x),
          mid=12-23*C(x*.005)+u*(43+64*t.beat*N(2.98*t.u+.005*x)-32*s(1.86,2.64,t.u))+.012*x,
          dorsal=23*Math.exp(-((x+193)**2)/(x<-193?127:499));
        ridge.push([x,mid]);height.push(w);hi.push([x,mid-w-dorsal]);lo.push([x,mid+.99*w])
      }
    }
    const len=ridge.length;
    limb(t,-1,.83);
    flukes(t,-409,ridge[0][1],Math.atan2(ridge[9][1]-ridge[0][1],56));
    for(const p of hi)body.lineTo(...p);
    for(let i=len-1;i>=0;i--)body.lineTo(...lo[i]);
    // Leave the seam where flukes meet the peduncle unoutlined.
    c.fillStyle=line(0,-125,0,117,"#698cc8c8","#1e4378da","#0a2454cb","#214989ca","#96c9eacb");
    c.fill(body);
    c.save();c.clip(body);c.globalCompositeOperation="lighter";
    haze(201,-64,359,41,"#6bcbff",.25);haze(-118,49,278,52,"#af8ef2",.26);
    haze(61,68,418,22,"#9ddfff",.18);haze(169,-20,151,74,"#0a2059",.13);
    c.save();c.globalAlpha=.83-.19*t.close;c.drawImage(plankton,-625,-440+16*t.wave);c.restore();
    // Flowing longitudinal fibres. Brighter ventral pleats follow the lower jaw.
    for(let k=0;k<41;k++){
      const pleat=k<12;
      c.beginPath();
      for(let i=0;i<len;i++){
        const [x,y]=ridge[i],w=height[i],
          band=pleat?.15+k*.072:.946*N(k*45.55)+.1*N(.07*i+k*1.13+t.u),
          a=pleat?band+.011*N(i*.37+k*1.4):band;
        c.lineTo(x,y+a*w)
      }
      stroke(pleat?line(-360,0,460,0,"#6eacff17","#b6dbff74","#eee8ffc4"):k%4?"#b3dbff38":"#ffd0ec5e",pleat?1.39-.49*t.close:.83-.27*t.close)
    }
    // Faint prismatic reflections drift over the curved back and throat.
    for(let j=0;j<9;j++){
      const u=(j*.131+.056*t.u)%1,x=-398+818*u,y=-76-9*C(j+u*9)+98*(1-s(.22,.61,u));
      haze(x,y,89,19,j%3?"#7de4ff":"#ff9f95",.093+.125*N(t.u*1.94+j)**4)
    }
    seed=120945;
    for(let i=0;i<1461;i++){
      const p=(rand()+t.u*(.085+.068*rand()))%1,k=Math.floor(p*(len-1)),d=rand(),f=rand(),
        [x,y]=ridge[k],v=y+height[k]*(.36*N(k*.067+t.u)+.69*(d-.5)+.25*N(k*.13+i*.73)),
        bright=.21+.74*N(15*p+i*2)**6;
      c.globalAlpha=bright;
      if(i%22===0)glint(x,v,6+13*f,i);
      else disc(x,v,.63+1.61*f**3,i%5?"#deedff":"#ffe1d3")
    }
    c.restore();
    c.save();c.globalCompositeOperation="lighter";
    c.strokeStyle="#68bbff42";c.lineWidth=7;c.stroke(body);
    c.strokeStyle="#c7ebffca";c.lineWidth=1.39;c.stroke(body);
    for(let i=0;i<2*len;i++){
      const [x,y]=(i%2?hi:lo)[Math.floor(i/2)];
      const r=.61+1.48*C(195*i)**8;
      disc(x,y,r,"#d6eaff");
      if(i%13===0)glint(x,y,5+12*N(i+t.u*1.82)**4,i)
    }
    c.restore();
    // Mouth, eye, tubercles and a ridge of highlights along the leading edge.
    c.beginPath();c.moveTo(217,-18);c.bezierCurveTo(307,-38,424,20,493,23);
    stroke("#081435d4",7.3);stroke("#dfebffcf",1.58);
    const ex=204,ey=-14;
    haze(ex,ey,25,17,"#071329",.89);
    c.beginPath();c.ellipse(ex,ey,14.4,9.9,-.15,pi*.95,pi*1.89);stroke("#051b3fba",2.84);
    c.beginPath();c.ellipse(ex,ey,13.8,9.2,-.15,.13,2.62);stroke("#9fdcffb8",1.29);
    disc(ex,ey,7.93,line(ex,ey-8,ex+3,ey+7,"#f9ddc6","#325284","#b1e9ff"));
    disc(ex,ey,6.64,paint(c.createRadialGradient(ex+1,ey-2,.1,ex,ey,6.64),"#030715","#001f49","#337491"));
    disc(ex,ey,4.84,"#030e22");
    disc(ex+1.67,ey-2.09,2.03,"#fbfffb");disc(ex-2.5,ey+2.95,.84,"#92dfff");
    c.beginPath();c.ellipse(ex,ey,5.88,5.91,.19,.51,1.77);stroke("#ffd8afb5",.65);
    for(let i=70;i<112;i+=3){
      const [x,y]=hi[i];disc(x,y+2,2.32,"#f2e1ffb4")
    }
    limb(t,1,.98)
  }

  function lakeSign(t,quiet){
    const up=s(3.73,5.41,t),sink=1-s(5.53,6.43,t),
      x=W*.5+S*(-.52+.49*up),y=hz+S*(.18-.157*up);
    if(up*sink<=0)return;
    c.save();c.translate(x,y);c.rotate(-.176);c.globalAlpha=up*sink;
    haze(0,0,S*.48,S*.113,"#01051b",.98);
    c.globalCompositeOperation="lighter";
    haze(0,0,S*.36,S*.093,"#308de4",.34);
    haze(S*.163,-S*.01,S*.145,S*.04,"#ade4ff",.46);
    seed=88924;
    for(let i=0;i<(quiet?190:557);i++){
      const p=rand(),r=rand(),q=rand(),a=p*tau+t*2.3,v=N(pi*p)**.7,
        u=(p-.62)*.78,z=v*(.066*C(a+q*6)+.026*(r-.48))-.016*C(9*p);
      c.globalAlpha=up*sink*(.23+.76*q);
      if(i%8===0)glint(u*S,z*S,S*(.003+.011*r),i);
      else disc(u*S,z*S,(.00064+.0014*r)*S,i%7?"#97d6fa":"#f5bdd9")
    }
    c.restore()
  }
  function breachWake(t,quiet){
    if(t<5.53||t>10.4)return;
    const u=t-5.53,hit=1-s(.12,2.02,u),fall=1-s(2.8,4.87,u),
      m=quiet?.58:1,flash=(1-s(.064,.51,u))*m;
    c.save();c.translate(.5*W-S*.021,hz);c.globalCompositeOperation="lighter";
    haze(0,0,.68*S,.069*S,"#8dcfff",.41*hit+.16*fall);
    haze(0,-.09*S,.12*S,.39*S,"#92dfff",.64*flash);
    haze(0,0,.34*S,.023*S,"#ffe4ed",.78*flash);
    seed=515416;
    for(let j=0;j<4;j++){
      const p=u-.196*j;if(p<0)break;
      const r=S*(.051+.9*(1-Math.exp(-.78*p)));
      c.globalAlpha=fall*(1-s(.14,4,p));
      c.beginPath();c.ellipse(0,0,r,.119*r,0,0,tau);stroke("#75beff36",S*.011);stroke("#c7f6ffb5",S*.002)
    }
    if(u<3.4)for(let i=0;i<(quiet?217:687);i++){
      const a=rand()*tau,delay=rand(),depth=N(a),far=rand(),k=rand(),p=(u-.35*delay)/(.73+1.96*k),
        span=.041+(.11+.48*far)*p,mag=rand(),v=rand();
      if(p<0||p>1)continue;
      const x=S*(span*C(a)-p*.162),y=S*(depth*.128*span-4*p*(1-p)*(.038+.224*k**1.66+.194*v)*m);
      c.globalAlpha=(1-s(.62,1,p))*(.32+.65*v);
      if(i%4===0)glint(x,y,S*(.004+.026*mag**5),i);
      else disc(x,y,S*(.00062+.0027*mag**3),i%7?"#d4eeff":"#ffd7ca")
    }
    c.restore()
  }
  // Rotating tufts of fine sea spray behind the crest. Droplets nearer
  // the lens spread faster and draw their refracted rim above the sheet.
  let tuft;
  function spindrift(u,fan,lift,power,front){
    if(u<.005)return;
    if(!tuft){
      seed=16623;
      tuft=cache(134,156,()=>{
        for(let j=0;j<34;j++){
          const x=67+(rand()-.5)*61,y=80+(rand()-.5)*87,r=14+21*rand();
          haze(x,y,r,r*.82,y>86?"#5296cc":"#daedff",.19+.15*rand())
        }
        for(let j=0;j<510;j++){
          const a=rand()*tau,d=Math.sqrt(rand());
          c.globalAlpha=(1-d)*.83;
          disc(67+57*d*C(a),79+73*d*N(a),.46+2*rand()**5,"#e1f9ff")
        }
      })
    }
    seed=front?89199:41683;
    c.save();
    const count=front?174:126;
    for(let j=0;j<count;j++){
      const k=rand(),z=rand(),p=rand(),d=rand(),e=rand(),n=rand(),side=j%2?1:-1,
        v=(u-.51*k)/(.69+1.81*d),peak=4*v*(1-v),scale=front?.69+1.18*v:1,
        x=fan*side*(.03+.34*z+v*(.21+.41*p))*scale,
        y=S*(front?.16*e-.013:.032*(n-.44))-lift*peak*(front?.11+.85*d*d:.08+.51*d*d)*(.6+.52*z);
      if(v<0||v>=1||Math.abs(x)>W*.59)continue;
      const clear=s(.066,.29,Math.hypot(x/W,(y+hz)/H-.479));
      c.globalAlpha=power*clear*s(0,.13,v)*(1-s(.49,1,v));
      if(front){
        const r=S*(.0017+.0152*e**5)*scale;
        c.save();c.translate(x,y);c.rotate(side*(.8-1.6*v));
        const h=r*(1.83+1.52*Math.abs(1-2*v));
        c.drawImage(dew,-1.82*r,-h,3.64*r,2*h);
        if(e>.67)glint(.42*r,-.81*r,r*2.07,side>0?0:2);
        c.restore()
      }else{
        const r=S*(.065+.111*e)*(.86+.33*v);
        c.globalAlpha*=.49+.34*z;
        c.save();c.translate(x,y);c.rotate(side*(.29+.81*v));
        c.drawImage(tuft,-r,-1.48*r,2*r,2.96*r);c.restore()
      }
    }
    c.restore()
  }
  // Each strip launches from the shore-facing shoulder, then falls back under
  // gravity. The ragged rim splits into foam, loose drops and widening rings.
  function breachSheets(t,quiet){
    if(t<5.53||t>8.68)return;
    const u=t-5.53,fan=Math.min(W*.54,S*.91),lift=Math.min(H*.54,S*.85),
      power=s(0,.12,u)*(1-s(1.71,3.15,u))*(quiet?.46:1);
    seed=54789;
    c.save();c.translate(.5*W-.02*S,hz);c.lineJoin="round";
    if(!quiet)spindrift(u,fan,lift,power,false);
    for(let side=-1;side<=1;side+=2){
      c.save();c.scale(side,1);
      const tone=side>0?"#83d9fc":"#ffbaa5";
      for(let layer=0;layer<3;layer++){
        const age=Math.max(0,u-.158*layer),v=Math.min(1,age/(1.73+.28*layer)),
          sh=4*v*(1-v),base=.075+.15*layer,edge=[],amp=1-.23*layer;
        if(v<=0||v>=1)continue;
        c.globalCompositeOperation="source-over";
        c.globalAlpha=power*amp*s(0,.067,v)*(1-s(.43,1,v));
        c.beginPath();c.moveTo(fan*base,S*.023*layer);
        for(let j=0;j<=92;j++){
          const q=j/92,a=q*12.7+4*layer+side+v*.74,
            crest=(.51+.18*C(a)+.09*C(2.91*a)+.046*N(8.89*a))*N(q*pi)**.71,
            x=fan*(base+.58*q+.282*v+(.16+.27*v)*sh*crest)+S*.076*sh*N(6*a+4*v)*crest,
            y=S*(.019*layer+.012*C(q*6))-lift*amp*sh*crest*(.81+.14*N(a*2+3*v));
          c.lineTo(x,y);edge.push([x,y])
        }
        c.lineTo(fan*(.55+base+.45*v),S*.025*layer);
        path(line(0,0,0,-lift*sh*amp*.54,"#10204f41","#274f8aa1","#7fd7ffab","#e4f8ff7c"));
        c.globalCompositeOperation="screen";
        c.beginPath();for(const p of edge)c.lineTo(...p);
        stroke(tone+"21",S*.012);stroke("#dcf9ff7c",S*.0023);
        const alpha=c.globalAlpha;
        for(let i=0;i<edge.length;i++){
          const [x,y]=edge[i],k=.5+.5*N(i*36.94+layer);
          c.globalAlpha=alpha*(.24+.38*k);
          if(i%3===0){
            c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-.95*S*sh*.19,y*.29,x-S*sh*.061,0);
            stroke("#e2faff3e",S*(.00075+.0019*k))
          }
          disc(x,y,S*(.0015+.0047*k**4),"#ecfbff");
          if(layer===0&&seaMist){
            // Break up the high lip into a fine suspended plume. Keep the
            // noise attached to each strip as its ballistic arc turns over.
            const puff=.04+.064*N(82*i)**4;
            c.globalAlpha=.61*alpha;
            for(let j=0;j<5;j++){
              const z=37*i+7*j+side,q=N(43.3*z),
                u=x+S*sh*(.067*q+.17*v)+.026*S*C(z),
                p=y+S*sh*puff*(N(5.103*z)-.84)+S*.018*C(9*z);
              disc(u,p,S*(.001+.0043*C(47*z)**4),j%3?"#d6f7ff":"#fffefd")
            }
            if(i%3===0){
              const w=S*sh*puff;
              c.globalAlpha=.25*alpha;
              c.drawImage(seaMist[side>0?0:1],x-w,y-w*1.6,w*2,w*2)
            }
          }
        }
      }
      c.globalCompositeOperation="source-over";
      for(let j=0;j<(quiet?97:491);j++){
        const a=rand(),b=rand(),k=rand(),d=rand(),r=rand()**3,
          v=(u-.52*a)/(.83+1.41*k),p=Math.min(1,v),x=fan*(.04+.47*b+p*(.21+.59*d)),
          y=S*.121*(d-.46)-lift*4*p*(1-p)*(.078+.959*k*k)*(.62+.46*b);
        if(v<=0||v>1.24||x>.59*W)continue;
        c.globalAlpha=power*(.41+.58*d)*s(0,.045,v)*(1-s(1,1.24,v));
        if(v>=1){
          if(j%4===0){c.beginPath();c.ellipse(x,y,S*.34*(v-1),S*.057*(v-1),0,0,tau);stroke(tone,S*.0016)}
        }else{
          const rad=S*(.0015+.0045*r);
          c.beginPath();c.ellipse(x,y,rad,rad*(1+1.37*Math.abs(1-2*p)),.62*(1-2*p),0,tau);
          path(j%3?"#e6fbffce":tone);
          if(j%3===0)c.drawImage(dew,x-rad*2.44,y-rad*2.44,rad*4.88,rad*4.88);
          if(j%9===0)glint(x,y,rad*6,side>0?0:2)
        }
      }
      c.restore()
    }
    if(!quiet)spindrift(u,fan,lift,power,true);
    c.restore()
  }
  function whaleFlight(t,quiet){
    if(t<5.53||t>=11.41)return;
    const q=pose(t,quiet),lake=hz,extent=q.span,alpha=1-s(11.04,11.41,t);
    const temp=c;c=layer.getContext("2d");c.clearRect(0,0,W,H);c.save();
    c.beginPath();c.rect(0,0,W,lake+.008*S);c.clip();
    c.translate(q.x,q.y);c.scale(q.lens,1);c.rotate(q.a);c.scale(extent/1000,extent/1000);
    const bodyBacklight=.21+.12*q.close;
    haze(58,18,596,201,"#5e9ffc",bodyBacklight);
    haze(-98,46,412,116,"#ffad9a",.18*q.close);
    whaleAura(q,false);cetacean(q);whaleAura(q,true);
    if(t>=9.99){
      // Erode from fluke to nose, keeping a small prismatic rim at the moving edge.
      const cut=-565+(t-9.99)*854;
      c.globalCompositeOperation="source-atop";
      c.fillStyle=line(cut-90,0,cut+90,0,"#7fcbff00","#f6e5ffad","#adc9ff00");
      c.fillRect(cut-90,-520,180,1040);
      c.globalCompositeOperation="destination-out";
      c.fillStyle=line(cut-76,0,cut+34,0,"#000","#0000");c.fillRect(-800,-520,1530,1040)
    }
    c.restore();c=temp;c.save();c.globalAlpha=alpha;c.drawImage(layer,0,0);
    c.save();c.translate(0,lake);c.scale(1,-.56);
    for(let k=0;k<H-lake;k+=4){
      const dy=k/.56,dx=(N(k*.38+t*3.87)+C(k*.11+t*2.7))*(1+k*.119);
      c.globalAlpha=.23*(1-s(0,H-lake,k))*alpha;
      c.drawImage(layer,0,lake-dy-9,W,9,dx,-dy-9,W,9)
    }
    c.restore();
    c.globalCompositeOperation="lighter";seed=83313;
    // Glistening spray sheds from the flukes onto the water during the ascent.
    const fade=s(5.9,7.2,t)*(1-s(9.75,10.66,t));
    for(let i=0;i<(quiet?117:423);i++){
      const p=(rand()+t*.42)%1,d=rand(),r=rand(),l=rand(),a=(p*1.56+i*.016)*tau,
        X=q.x-extent*q.lens*(.42*C(q.a)+.046*N(q.a)),
        Y=q.y+extent*(.046*C(q.a)-.42*N(q.a)),
        x=X+extent*q.lens*(.114*C(a)+.091*(r-.5)+p*.126),y=Y+(lake-Y)*p+extent*(d-.5)*.27;
      if(y>lake)continue;
      c.globalAlpha=alpha*fade*(.21+.78*d)*(1-s(.64,1,p));
      if(i%6===0)glint(x,y,S*(.004+.019*l*l),i);
      else disc(x,y,S*(.0006+.00176*l),i%3?"#acdeff":"#ffe2cf")
    }
    c.restore()
  }
  function waterfall(t,quiet){
    if(t<9.99||t>=14.31)return;
    c.save();c.globalCompositeOperation="lighter";seed=8639;
    const centre=W*.5,lift=s(10.24,11.82,t),target=hz+(H*(W/H>.83?.401:.385)-hz)*lift,
      spread=s(11.4,14.29,t),limit=quiet?58:141;
    for(let lane=0;lane<13;lane++){
      const start=9.99+lane*.098,age=t-start;
      if(age<0)break;
      const q=pose(start,quiet),j=lane/12,color=tones[lane%3],
        l=(-.519+.972*j)*q.span,d=q.span*(.042*N(lane*2.33)+.041*(1-j)),
        x0=q.x+q.lens*(l*C(q.a)-d*N(q.a)),y0=q.y+l*N(q.a)+d*C(q.a),
        x1=centre+q.span*q.lens*(.923*(j-.5)+.016*N(4.74*lane)),
        y1=hz-.024*S*(.5+.5*C(lane*2.9)),arc=(lane*.37-.86)*1.8;
      function locate(p){
        const curve=.097*p+.903*p*p;
        return [x0+(x1-x0)*p+.022*S*N(p*pi)*N(arc+p*4),y0+(y1-y0)*curve]
      }
      const fall=.425+.39*j,falling=Math.min(1,age/fall),tail=s(fall+.22,fall+1.03,age);
      if(tail<1&&falling>0){
        c.globalAlpha=.78*s(0,.092,age)*(1-s(fall+.14,fall+1.03,age));
        c.beginPath();
        for(let i=0;i<=23;i++)c.lineTo(...locate(tail+(falling-tail)*i/23));
        stroke(color+"27",.008*S);
        stroke(line(x0,y0,x1,y1,color+"40","#d7e9ffb7","#ffdfca"),.00152*S);
        const [x,y]=locate(falling);
        glint(x,y,S*(.027+.011*N(lane*3.37)),lane)
      }
      if(age>fall&&age<fall+1.19){
        const z=age-fall;
        c.globalAlpha=.51*(1-s(.041,1.17,z));
        c.beginPath();c.ellipse(x1,y1,.113*S*z,.021*S*z,0,0,tau);stroke(color,.00154*S);
        haze(x1,y1,S*.069,S*.015,color,.91)
      }
      seed=84719+lane*735;
      for(let i=0;i<limit;i++){
        const born=.72*rand(),time=age-born,duration=fall+.17*rand(),p=time/duration,
          amp=rand()**3,f=rand(),g=rand(),w=rand(),r=rand();
        if(p<0)continue;
        const scatter=.008+.036*amp;
        let [x,y]=locate(Math.min(1,p));
        const gather=s(0,1.16+.59*g,time-duration);
        if(gather>=1)continue;
        const a=gather*tau*.88+arc+f*.47;
        x+=(centre+R*spread*bouquet[lane][0]-x)*gather+R*N(gather*pi)*(.28+.62*j)*C(a)+S*scatter*(f-.5);
        y+=(target+R*spread*bouquet[lane][1]-y)*gather+.18*R*N(gather*pi)*N(a)+S*scatter*(g-.5);
        c.globalAlpha=s(0,.085,time)*(1-s(.85,.999,gather))*(.51+.49*w);
        if(i%6===0)glint(x,y,S*(.0069+.025*r**3),lane);
        else disc(x,y,S*(.00082+.0021*r**3),i%3?color:"#eafaff")
      }
    }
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
    const lip=t<11.4?line(W*.5-S*.43,0,W*.5+S*.43,0,"#82defd","#eccafa","#fff4dd","#ffabd6","#e9ddff"):"#ffc290";
    haze(.5*W,hz,S*.39,S*.084,"#ffb97e",.14+.5*splash);
    seed=24389;
    for(let j=0;j<13;j++){
      const a=j<6?t-3-j*.293:(clock*.45+j*1.2)%3.9;
      if(a<=0||a>=4.6) continue;
      if(t<11.4)seed=24389+j*7113;
      const bright=(1-s(.1,4.6,a))*(j<6?1:s(4,7,t)*.4),
        r=(1-Math.exp(-a*.57))*S*(j<6?.91:.48);
      c.save();c.globalAlpha*=bright;
      c.beginPath();c.ellipse(.5*W,hz,r,r*.158,0,0,tau);
      stroke(lip,S*.002);stroke("#f7786e2b",S*.012);c.restore();
      for(let k=0;k<36;k++){
        const q=rand()*tau;
        const sp=S*.012*rand();
        if(t<11.4){c.globalAlpha=bright*.83;glint(.5*W+C(q)*r,hz+r*N(q)*.158,sp,k);c.globalAlpha=1}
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
    const form=s(6,9.96,t),pulse=s(9.7,10.6,t)*(1-s(10.62,11.26,t)),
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
  let petals;
  function flyPetal(x,y,r,a,spin,i){
    if(!petals)petals=["#f75f7c","#b80945","#f39bbb","#de4762"].map((tone,k)=>cache(112,112,()=>{
      c.translate(56,56);c.scale(49,49);c.beginPath();
      c.moveTo(.08,.91);c.bezierCurveTo(-.3,.72,-1.29,.13,-.86,-.59);
      c.bezierCurveTo(-.54,-1.07,-.11,-.64,.12,-.76);
      c.bezierCurveTo(.93,-1.26,1.29,.35,.08,.91);
      path(line(-.6,-.79,.26,.89,"#fff0df",tone,k%2?"#8d1333":"#be3049","#651136"));
      stroke("#ffdfa49e",.021);
      c.beginPath();c.moveTo(-.86,-.59);c.bezierCurveTo(-.54,-1.07,-.11,-.64,.12,-.76);
      c.bezierCurveTo(.38,-.81,.12,-.56,-.32,-.49);
      path("#ffd9dca3");
      for(let i=-3;i<=3;i++){
        c.beginPath();c.moveTo(.08,.91);c.quadraticCurveTo(i*.23,-.06,i*.19,-.57);
        stroke("#ffdfcf38",.013)
      }
    }));
    c.save();c.translate(x,y);c.rotate(a);
    c.transform(.1+.9*Math.abs(C(spin)),.32*N(spin),.22*C(spin),.82+.18*N(spin),0,0);
    c.drawImage(petals[i%4],-r,-r,r*2,r*2);c.restore()
  }
  function supernova(t,front){
    if(t<15.12||t>19.45)return;
    prepareSpray();
    const dt=t-15.12;
    c.save();c.translate(W*.5,H*(W/H>.83?.401:.385));c.globalCompositeOperation="lighter";
    if(!front){
      const flare=s(0,.13,dt)*(1-s(.19,.98,dt));
      haze(0,0,R*2.32,R*1.97,"#fa9583",flare*.48);
      for(let i=0;i<3;i++){
        const v=dt-i*.155;
        if(v<=0||v>1.57)continue;
        c.globalAlpha=s(0,.075,v)*(1-s(.13,1.57,v))*(1-i*.22);
        const r=R*(.65+2.18*(1-Math.exp(-2.3*v)));
        c.beginPath();c.ellipse(0,0,r,r*(.74+.12*i),.15-.16*i,0,tau);
        stroke("#ff9a8327",R*.095);stroke("#ffbd9545",R*.021);stroke("#ffe3bcbf",R*.0068)
      }
    }
    seed=2903;
    for(let i=0;i<866;i++){
      const a=rand()*tau,v=dt-rand()*.31,d=rand(),k=rand(),j=rand(),l=rand(),m=rand();
      if((m<.22)!==front||v<0)continue;
      const r=R*((front?.66:.45)+(1-Math.exp(-v*1.81))*(.58+2.75*d)),
        x=C(a+.08*v*k)*r,y=N(a+.08*v*k)*r+R*.133*v*v,
        alpha=s(0,.09,v)*(1-s(.29+j,1.92+k,v));
      c.globalAlpha=alpha*(.49+.51*N(7*v+i)**4);
      if(i%5===0)glint(x,y,R*(.02+.126*l**3),i%2?2:1);
      else{
        const tail=.135/(1+v*v*12);
        c.beginPath();c.moveTo(x,y);c.lineTo(x*(1-tail),y*(1-tail));
        stroke(i%2?"#ffdec4":"#ffa6b5",R*(.001+.009*l**3))
      }
    }
    c.globalCompositeOperation="source-over";
    for(let i=0;i<74;i++){
      const a=rand()*tau,v=dt-rand()*.35,d=rand(),j=rand(),k=rand();
      if((d>.65)!==front||v<0)continue;
      const r=R*(.65+(1-Math.exp(-v*1.46))*(.29+1.88*j));
      c.globalAlpha=s(0,.15,v)*(1-s(1.8,3.43+k,v));
      flyPetal(C(a)*r+.17*R*N(2*v+a)*v,N(a)*r+R*.225*v*v,
        R*(.028+.108*d**3),a+v*(1+2*j),3.4*v+i,i)
    }
    c.restore()
  }

  function meadow(h,clock,yaw,pitch){
    valley.canvas(c,h,clock,yaw,pitch,W,H);
    // Match the panorama's angular crop. Nearby lights travel farther than
    // distant ones and the complete ring remains stable over repeated turns.
    const aspect=W/H, tall=1-s(.56,1.58,aspect), blend=s(6.9,9.8,h);
    const height=Math.min(1+.145*tall,1.727/aspect)*(1-.21*s(0,.35,-pitch));
    const span=height*aspect*1.347, center=.51+.65*pitch;
    const xpos=rad=>W*(.5+Math.atan2(N(rad-yaw),C(rad-yaw))/span);
    seed=9134;
    c.save();c.globalCompositeOperation="lighter";
    for(let i=0;i<481;i++){
      const d=rand(),phase=i*2.39996323,a=phase+clock*(.53+d);
      const x=xpos(phase+.036*N(a)),y=H*(center+(rand()-.33)*.68+.031*C(a));
      if(x<-.1*W||x>1.1*W)continue;
      ray(x,y,S*(.009+.028*d**4),"#ffc48a",blend*(.44+.42*N(a*2.7)))
    }
    c.globalCompositeOperation="source-over";
    // Vary parallax and speed with depth. Use the continuous clock once the
    // reveal ends so both drift and wing motion survive a stationary camera.
    for(let i=0;i<177;i++){
      const phase=i*2.39996323,d=rand(),a=phase+clock*(.78+rand()),
        z=(rand()+clock*(.059+.11*d))%1,reach=d**3*(.75+.25*C(a*.61)),
        x=xpos(phase+clock*(.044+.17*d*d)+(.054+.09*d)*N(a)),
        y=H*(center-.74+1.56*z+.061*C(a));
      if(x<-.15*W||x>1.15*W)continue;
      c.globalAlpha=blend*(.56+.44*d)*s(0,.15,z)*(1-s(.83,1,z));
      flyPetal(x,y,S*(.008+.065*reach),a*1.13,1.71*a,i)
    }
    for(let i=0;i<74;i++){
      const phase=i*2.39996323,d=rand(),a=phase+clock*(.51+rand()),
        reach=d**2*(.65+.35*N(a*.49)),
        x=xpos(phase+(i%2?1:-1)*clock*(.06+.12*d)+(.08+.12*d)*N(a)),
        y=H*(center+(rand()-.49)*.64+(.042+.079*d)*N(a*1.43));
      if(x<-.15*W||x>1.15*W)continue;
      c.globalAlpha=.94*blend;
      butterfly(x,y,S*(.012+.061*reach),.55*C(a)+.24*N(a*1.31),clock,i)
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
    if(h>=10.5)return;
    seed=1283;
    for(let i=0;i<63;i++){
      const phase=rand()*tau,rate=rand(),a=phase+h*.42,
        v=s(.49*rate,1.62+.62*rate,h),into=s(1+rate,4.2+rate,h),settle=s(5+rate,10+rate,h),
        reach=(.49+rand())*(v*(1-into*.59)+.59*settle)+.76*(1-v),
        u=x+(.52*C(a)+.095*N(clock+phase))*reach*(R*2+(W-R*2)*settle),
        z=y+(.42*N(a)+.05*N(clock*1.61+phase))*reach*(R*2+(H-R*2)*settle)+H*.131*settle;
      c.save(); c.globalAlpha=s(.42*rate,.53+.42*rate,h)*(i%3===0?1-s(8.24,10.46,h):1-s(6.28+rate,9.4+rate,h));
      butterfly(u,z,R*(.018+.143*rate**3)*(.8+.65*N(a)**2)*(1-.18*into),.22*N(clock*2+phase)+.52*C(a),clock,i); c.restore()
    }
  }
  return function render(t,h,clock,yaw=0,pitch=0,press=0,quiet=false){
    t=Math.max(0,t);
    resize();
    if(!W||!H)return;
    if(t>16.52||h>=0)valley.prepare();
    if(h<3.4){
      landscape(t,h,clock,yaw);
      if(t<11.4){
        prepareSpray();
        // Keep contact and the rings on the water as the camera rises above the shore.
        hz=H*(.498+.182*s(0,3,t)+.053*s(4.25,6.3,t)+.068*s(4.9,6.1,t)*(1-s(8.84,10.7,t)))
      }
      if(t>=4.14&&t<12.11){
        c.save();c.globalAlpha=.49*s(4.14,5.67,t)*(1-s(10.26,12.11,t));
        c.fillStyle="#001334";c.fillRect(0,0,W,H);c.restore()
      }
      ripple(t,clock);
      if(t<3.01)drop(t,clock,quiet);
      if(t>=3&&t<14.31&&h<0){
        if(!sparks)prepareSpray();
        if(t>4.04)makePlankton();
        crown(t,quiet);spray(t,quiet);lakeSign(t,quiet);
        breachWake(t,quiet);whaleFlight(t,quiet);leviathanMist(t,quiet);breachSheets(t,quiet);waterfall(t,quiet)
      }
      // Hand the last falling stars to the original bouquet. Its final frame
      // stays on the full-bloom cue even when the browser misses a frame.
      if(t>=10.24){
        const bloomTime=t>=15.25?t:6+(t-10.24)*(9.25/5.01);
        orbit(bloomTime,h,clock,press,false);
        if(bloomTime>=15.12)supernova(bloomTime,false);
        halo(bloomTime,h,clock,press,yaw,pitch,false);
        if(bloomTime>6&&h<1.95){
          c.save();c.globalCompositeOperation="lighter";
          haze(W*.5,H*.393,R*1.67,R*1.58,"#568fff",s(7,10,bloomTime)*(.21+press*.39));
          c.restore();drawRose(bloomTime,h,clock,yaw,pitch,press)
        }
        halo(bloomTime,h,clock,press,yaw,pitch,true);orbit(bloomTime,h,clock,press,true);
        if(bloomTime>=15.12)supernova(bloomTime,true)
      }
    }
    if(h>=0){
      c.save();c.globalAlpha=s(1.55,3.39,h);c.drawImage(sky,0,0);c.restore();
      flight(h,clock,yaw,pitch)
    }
  }
};



