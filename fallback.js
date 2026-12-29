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
        c.beginPath();
        for(let i=0;i<=54;i++)c.lineTo(...point(i/54,-1));
        for(let i=54;i>=0;i--)c.lineTo(...point(i/54,1));
        path(line(0,0,e[0],e[1],"#d5927ccc","#7c354dca","#ffdfacd9","#bd6664f7","#ffefc4ee"));
        for(let j=-4;j<=4;j++){
          c.beginPath();
          for(let i=0;i<=54;i++)c.lineTo(...point(i/54,j/4));
          stroke(Math.abs(j)===4?"#ffe8be":"#fff2d451",Math.abs(j)===4?.0074:.0028);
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
    [ .00,-.032, .476,.516,.056,1],
    [ .049,-.617,.113,.347, .216,.89],
    [ .55,-.285,.199,.367,.54,.961],
    [ .55,.298,.167,.319,.93,.91],
    [ .015,.557,.196,.307,-.138,.85],
    [-.545,.264,.226,.366,-.74,.96],
    [-.573,-.257,.137,.336,-.566,.91],
    [-.449,-.645,-.141,.256,-.82,.82],
    [ .47,-.647,-.166,.226,.61,.81],
    [ .851,-.047,-.196,.261,.98,.84],
    [-.837,.008,-.162,.264,-1.26,.84],
    [-.374,.628,-.118,.229,-.28,.85],
    [ .365,.61,-.106,.252,.334,.85]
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
  // Bake two luminous companion colours from the same generated particle stamp.
  // Leave the original silver glints intact while tinting the midtones.
  let flowerStamp,companion=[],sprig;
  function tonalRoses(tile){
    if(flowerStamp===tile)return;
    flowerStamp=tile;
    companion=[tile,...[0,1].map(pink=>cache(tile.width,tile.height,()=>{
      c.drawImage(tile,0,0);
      const image=c.getImageData(0,0,tile.width,tile.height),p=image.data;
      for(let i=0;i<p.length;i+=4){
        if(p[i+3]<4)continue;
        const r=p[i],g=p[i+1],b=p[i+2],light=Math.max(0,b-r),burn=s(45,172,b);
        if(pink){
          p[i]=r+light*(.38+.77*burn);
          p[i+1]=g*.83+r*.12;p[i+2]=b*.71+r*.28
        }else{
          p[i]=r*.88+g*.08;p[i+1]=g+light*.253*burn;p[i+2]=b*.96+g*.09
        }
      }
      c.putImageData(image,0,0)
    }))];
  }
  function tinyFlowers(clock,turn,spread,fan){
    if(!sprig)sprig=cache(190,334,()=>{
      seed=334322;
      c.translate(95,320);
      for(let b=0;b<20;b++){
        const side=b%2===0?1:-1,root=-8-b*10,
          x=side*(19+41*rand())*(1-b*.018),y=root-48-72*rand();
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-8,root,3,root);
        c.quadraticCurveTo(x*.64,root-23,x,y);
        stroke(b%3?"#f7d6a288":"#a6dfff92",1.9);
        for(let j=0;j<3;j++){
          const u=x+(j?23*(rand()-.5):0),v=y+(j?26*rand():0),radius=j?3+3*rand():7+3*rand();
          c.save();c.translate(u,v);c.rotate(2.1*b+j);c.scale(radius,radius);
          haze(0,0,2.61,2.61,j?"#a4dfff":"#ffc372",.33);
          for(let k=0;k<5;k++){
            c.rotate(tau/5);c.beginPath();c.ellipse(0,-.59,.36,.53,.11,0,tau);
            path(j?"#e2f5ffeb":"#ffead1")
          }
          disc(0,0,.38,"#fca061");c.restore()
        }
      }
    });
    c.save();c.globalAlpha*=fan;
    for(let i=0;i<14;i++){
      const a=tau*i/14+.164*N(i*6.79)+.13*turn+.03*N(clock*.91+i*4.7),
        outer=.924+.26*N(2.74*i)**2,
        x=spread*C(a)*outer,y=spread*.916*N(a)*outer;
      c.save();c.translate(x,y);c.rotate(a+pi*.5);c.scale(fan,fan);
      c.drawImage(sprig,-.17,-.13,.34,.598);
      ray(.048,-.029,.065,i%2?"#ffa979":"#c5eaff",(.5+.46*N(clock*2.9+3*i))**3);
      c.restore()
    }
    c.restore()
  }
  function ribbonEnds(clock){
    for(const side of [-1,1]){
      const a=clock*.94+side;
      c.save();c.scale(side,1);
      c.beginPath();c.moveTo(.026,.025);
      c.bezierCurveTo(.115,.197,.304,.02,.454+.039*N(a),.214);
      c.bezierCurveTo(.56,.356,.647+.056*C(a),.36,.71,.29+.07*N(a));
      c.lineTo(.655,.37);c.lineTo(.676,.425);
      c.bezierCurveTo(.412+.076*C(a),.47,.553,.239,.34,.231);
      c.bezierCurveTo(.167,.196,.08,.22,.005,.063);
      path(line(.05,.03,.685,.42,"#c5706dce","#ffebb89e","#a0466299","#fbbb78cd","#ffefcec9"));
      stroke("#ffe6b9cb",.0074);
      const q=.5+.5*C(a*2.7);
      ray(.443+.19*q,.201+.155*q,.081,"#fff2ae",.25+.65*q);
      c.restore()
    }
  }
  function bouquetWings(t,h,clock,yaw,press,quiet,front){
    if(t<12.08||h>1.19)return;
    const scatter=s(.007,1.19,h),gain=s(12.08,15.21,t)*(1-s(.12,1.19,h)),
      phase=clock*(quiet?.32:1),wide=s(.58,1.62,W/H);
    prepareSpray();
    c.save();
    for(let i=0;i<12;i++){
      const a=i*2.39996+phase*(i%2?.227:-.18)+yaw*.32,
        depth=N(a*1.7+i*3.18),z=.5+.5*depth,
        r=R*(.049+.087*z*z+.051*N(i*8.4)**4),
        drift=.047*N(1.24*phase+i)+press*.11+scatter*(1.5+.61*z),
        rx=1.078+.47*wide+.087*N(i*5.7)**2+drift,
        ry=1.154+.15*N(19*i)**2+drift,
        x=W*.5+R*(C(a)*rx+.041*N(1.94*phase+i)),
        y=H*.405+R*(N(a)*ry+.047*C(1.73*phase+i))-.126*H*scatter;
      if((depth>0)!==front)continue;
      const light=gain*(.73+.27*z)*(.69+.31*s(0,.23,Math.abs(depth)));
      for(let j=0;j<9;j++){
        const k=j/9,b=a+k*(i%2?-.19:.19),m=r*(.057+.054*N(3*phase+i*3+j)**4);
        c.globalAlpha=light*(1-k);
        disc(x+R*rx*(C(b)-C(a))+.24*r*N(j*2+i),y+R*ry*(N(b)-N(a))+.58*r+.21*r*C(j*3+i),m,i%2?"#fff0b6":"#ffbdd4")
      }
      c.globalAlpha=light;
      butterfly(x,y,r,.52*C(a)+.23*N(phase*2+i),phase,i*5+2);
      glint(x,y,r*.57,i%2?2:1)
    }
    c.restore()
  }
  function drawRose(t,h,clock,yaw,pitch,press){
    const grow=s(6,8.92,t),open=s(7.02,13.5,t),out=s(.028,1.15,h),
      beat=press*(.65+.35*N(clock*(7+press*4))),
      base=W*.5, centerY=H*(W/H>.83?.401:.385),
      n=R*(.86+.14*open)*(1+.014*N(.9*clock)+.047*beat),
      x=base+R*(N(clock*.53)*.018+N(yaw)*.092)*grow,
      y=hz+(centerY-hz)*grow+(.01*N(.67*clock)+pitch*.054)*R*grow,
      span=(hz-y)/n,knot=.732*span,
      turn=.174*N(clock*.36)+.7*yaw+.44*(1-open)*N(.99*clock),
      lean=pitch*.55+.058*C(clock*.42),
      spread=(.23+.77*s(8.22,14.36,t))*(1+out*.19);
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
      tinyFlowers(clock,turn,spread,fan);
      // Light-catching foliage radiates from behind the convex flower cluster.
      for(let i=0;i<27;i++){
        const a=tau*i/27+.096*N(17*i)+.14*turn,
          u=.39*spread*C(a),v=.36*spread*N(a),
          len=(.59+.156*N(i*7.66))*fan,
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
      tonalRoses(tile);
      const tone=[0,2,1,2,1,2,1,1,0,2,2,1,0];
      for(const {i,dx,dy,depth,roll,tilt,r,bloom:opening,flare} of flowers){
        if(r<.003)continue;
        c.save();c.translate(dx,dy);c.rotate(roll+.072*N(.64*clock+i)+.31*turn+(1-flare)*.27);
        const fold=.956+.16*(1-flare);
        c.scale(i===0||i%3===1?r:-r,r*tilt*fold);
        c.globalAlpha*=s(.01,.33,opening)*Math.min(1,.897+depth*.29);
        if(flare<1)unfold(flare,false,i);
        if(flare>.26)haze(.04,.13,1.24,1.11,"#070f2f",.85*flare);
        c.save();
        c.scale(.43+.57*flare,.67+.33*flare);
        if(!i){
          if(lunar){
            c.drawImage(lunar.shade,-lunar.w*.5,-lunar.h*.5,lunar.w,lunar.h);
            showLunar(clock,beat,yaw,pitch,1);
            c.globalCompositeOperation="lighter";
            haze(-.037,-.12,.486,.446,"#ff78af",.213+.099*N(2.21*clock)+.28*beat)
          }else bloom(open,clock,true)
        }else{
          c.drawImage(companion[tone[i]],-1.1835,-1.1835,2.367,2.367);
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
      c.scale(1.065*bow,bow*Math.min(1,.575*span));c.globalAlpha*=bow;
      ribbonEnds(clock);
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




  const mountain=new Image(),macro=new Image();
  macro.onload=()=>window.requestIdleCallback?window.requestIdleCallback(makeLunar,{timeout:2600}):window.setTimeout(makeLunar,100);
  macro.src=(window.ROSE_TEXTURES||{}).luna||"luna.webp";
  mountain.src=(window.ROSE_TEXTURES||{}).lake||"lake.webp";
  let ridge, aurora, prism, curtain;
  function landscape(t,h,clock,yaw,pitch){
    const progress=s(0,3,t);
    hz=H*(.498+.235*progress-.166*progress*(1-s(4.46,7,t)));
    const cruise=s(0,2.62,h),shift=W*(.03+.124*cruise)*N(yaw);
    hz+=H*(.09*pitch+.015*N(.49*h))*cruise;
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
    if(ridge){
      c.save();c.drawImage(ridge,-W*.031*cruise*(1+N(yaw)),hz-H*.491,W*(1+.062*cruise),H*.5);c.restore()
    }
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
    const u=t-5.53,fog=s(0,.17,u)*(1-s(1.19,4.27,u))*(quiet?.14:.38),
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
  // A spray cell has a blue translucent core, backlit foam on the leading
  // edge and pinprick bubbles through its fringe. Reuse only the fine grain;
  // the changing silhouette comes from the trajectories of the individual jets.
  let whitecaps;
  function prepareFoam(){
    if(whitecaps)return;
    const saved=seed;
    seed=784243;
    const table=new Float32Array(16384);
    for(let i=0;i<table.length;i++)table[i]=rand();
    function rough(x,y){
      let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
      u*=u*(3-2*u);v*=v*(3-2*v);
      i=(i+j*128)&16383;
      return (table[i]*(1-u)+table[(i+1)&16383]*u)*(1-v)+
        (table[(i+128)&16383]*(1-u)+table[(i+129)&16383]*u)*v
    }
    whitecaps=Array.from({length:5},(_,j)=>cache(112,136,()=>{
      const tile=c.createImageData(112,136),a=tile.data,cloud=j===4;
      for(let y=0;y<136;y++)for(let x=0;x<112;x++){
        const p=x/56-1,q=y/68-1,
          w=rough(13*j+p*3.2,5*q),
          u=9.5*p+2.5*w+12*j,v=7*q+1.8*rough(4*p,2.9*q+j),
          curl=rough(u,v),cell=rough(u*2.56+3*curl,v*2.7+4*w),
          grit=rough(u*5.3+cell,v*6.7),
          fringe=Math.max(0,1-(p*p+q*q)),
          density=fringe+.66*(w-.5)+.47*(curl-.5)+.28*(cell-.5)+.23*(grit-.5),
          lip=(1-s(.38,.92,density))*.27-.17*q,
          spec=(.13+.39*curl+.25*cell+.19*grit+lip+.32*rand()**3),
          L=cloud?.62+.23*spec:.96*spec-.43*s(.46,.91,density),
          i=(y*112+x)*4,shine=rand()**7;
        a[i]=4+203*L+54*shine;
        a[i+1]=41+223*L+37*shine;
        a[i+2]=84+190*L+17*shine;
        a[i+3]=cloud?101*fringe*fringe*s(.07,.71,density):
          223*s(.16,.83,density)*s(0,.48,fringe)*(.53+.45*cell)
      }
      c.putImageData(tile,0,0)
    }));
    seed=saved
  }
  if(window.requestIdleCallback)window.requestIdleCallback(prepareFoam,{timeout:3400});
  function foam(x,y,r,h,tilt,alpha,kind){
    if(alpha<.006||h<.3||r<.3)return;
    c.save();c.globalAlpha=alpha;
    c.translate(x,y);c.rotate(tilt);c.drawImage(whitecaps[kind],-r,-h,2*r,2*h);c.restore()
  }
  // Break up the wake into short bands of rough reflection. Foamy crests rise
  // against inky troughs, then spread and dissipate after the return splash.
  function impactWake(u,span,amount,plunge){
    c.save();
    c.globalAlpha=amount;
    haze(0,.027*S,span*1.35,S*.13,"#07122c",.92);
    haze(-span*.24,.004*S,span*1.16,S*.057,"#6ca2da",.38);
    for(let n=0;n<5;n++){
      const age=u-[0,.14,.51,1.04,1.72][n];
      if(age<=0)continue;
      const r=span*(.12+1.44*(1-Math.exp(-.91*age))),
        fade=amount*s(0,.24,age)*(1-s(.43,3.2,age))*(n%2?.63:.88);
      for(let j=0;j<89;j++){
        const a=(j/89)*tau,phase=n*12.8+j*16.6,
          b=a+.018*N(phase+age*2),
          bend=.965+.035*C(5*a+1.3*age)+.032*N(11*a+n)+.018*C(27*b+age),
          x=r*C(b)*bend,y=.122*r*N(b)*bend+.006*S*C(phase*.31+age*3),
          w=S*(.013+.034*C(19*a+.81*age)**4),v=fade*(.38+.55*N(phase+age*2)**2);
        if(Math.abs(x)>W*.58||plunge&&y<-.044*S)continue;
        c.globalAlpha=v;
        c.fillStyle="#05132d9e";c.fillRect(x-w,y-S*.002,w*2,S*.008);
        c.fillStyle=j%4===0?"#fbdcdc9b":"#93c6e39f";
        c.fillRect(x-w*.85,y+.007*S,w*1.6,S*(.0008+.0023*C(phase)**4));
        if(j%6===0)foam(x,y,w*1.63,.013*S,.034*N(phase),v*.72,j%4)
      }
    }
    seed=5829;
    for(let i=0;i<268;i++){
      const d=rand(),depth=d*d,p=rand(),v=rand(),z=rand(),q=rand(),
        x=span*(p-.5)*(1.27+.39*depth)+S*.021*N(i+u*4),y=S*(.012+.219*depth),
        life=amount*(1-.94*d)*(1-s(2,4.07,u))*(.41+.4*N(i+u*4)**2);
      c.globalAlpha=life;
      const w=(.008+.064*q**2)*S;
      c.fillStyle=i%3?(x<0?"#e3cfda96":"#b0e8fea9"):"#26477ae6";
      c.fillRect(x-w,y,2*w,S*(.00058+.0036*v*v));
      if(z>.81)foam(x,y,w*1.96,S*.013,.012,life*.7,i%4)
    }
    c.restore()
  }
  function breachWake(t,quiet){
    if(t<5.53||t>6.49)return;
    const u=t-5.53,hit=1-s(.04,.87,u);
    c.save();c.translate(.5*W-S*.021,hz);c.globalCompositeOperation="lighter";
    haze(0,0,.61*S,.13*S,"#87cfff",.28*hit);
    haze(0,-.09*S,.16*S,.36*S,"#92dfff",(quiet?.1:.31)*hit);
    c.restore()
  }
  // Fold a low bow wave over the cut edge of the whale. The underside stays
  // dark even at peak impact; only the wind-torn lip catches the sky.
  function bowWave(u,span,power,plunge){
    c.save();c.lineCap="round";
    for(let j=0;j<3;j++){
      const t=u-j*.276,phase=7.63*j+u*2.31;
      if(t<=0||t>2.59)continue;
      const live=power*s(0,.138,t)*(1-s(.76,2.59,t))*(1-.15*j),
        r=span*(.46+.96*(1-Math.exp(-1.37*t))),
        crest=S*(plunge?.108:.152)*(1-.26*j)*s(0,.39,t)*(1-s(.74,2.37,t)),
        off=S*(plunge?.004:j*.038+.014),edge=[];
      c.beginPath();c.moveTo(-r,off);
      for(let i=0;i<=117;i++){
        const v=i/117,m=v*2-1,x=m*r,
          shape=.41+.19*N(19*v+phase)+.14*N(38*v+phase*.37)+.09*C(91*v-3*phase)+.069*N(i*5.31),
          y=off+S*(.01*N(7*v+phase)+.005*C(38*v-phase))-crest*shape*N(pi*v)**.71;
        c.lineTo(x,y);edge.push([x,y])
      }
      c.bezierCurveTo(.81*r,off+.111*S,-.68*r,off+.134*S,-r,off);
      c.globalAlpha=live*(plunge?.51:.76);
      path(line(0,off-crest*.71,0,off+.066*S,"#8cd4e89c","#1b63918c","#091e40b8","#07163100"));
      for(let i=1;i<edge.length;i++){
        const [x,y]=edge[i],twist=C(i*31+j*387+u),k=.5+.5*N(977*i+phase),
          a=live*(.36+.63*k),w=S*(.017+.036*k);
        c.globalAlpha=a;
        if(i%3===1){
          c.beginPath();c.moveTo(x,y);
          c.quadraticCurveTo(x+.27*w*twist,y+.41*w,x+w*.62*twist,off+.018*S);
          stroke(line(x,y,x,off+.018*S,"#aedfe782","#20468200"),w*.14)
        }
        foam(x,y,w*1.21,w*(.32+.39*k),.66*twist,a*.72,i%4);
        if(i%2===0){
          const rad=S*(.00081+.00224*k*k);
          disc(x,y,rad,"#d7f7ff");
          disc(x+twist*w*.53,y-.58*w,rad*.75,"#c4e7f9")
        }
        c.globalAlpha=a*.54;
        c.fillStyle=i%2?"#75b7dc":"#edecfb";
        c.fillRect(x-w*.69,off+(off-y)*.53+S*.028,w*.89,.00179*S)
      }
    }
    c.restore()
  }
  // Each knot represents water expelled in a short interval from one point
  // along the whale's shoulder. The faster knots lead; they shear away into
  // mist and separate droplets near the apex. The dense foot lands first.
  function breachSheets(t,quiet,plunge=false){
    const u=t-5.53;
    if(u<0||u>4.73)return;
    prepareFoam();prepareSpray();
    const span=Math.min(W*.54,S*1.02),lift=Math.min(H*.475,S*.765),
      power=s(0,.081,u)*(1-s(2.74,plunge?3.38:4.72,u))*(quiet?.64:1),
      centre=.5*W-S*(plunge?.012:.024+.114*s(.48,1.96,u)),
      retreat=1-(plunge?.26:.37)*s(1.15,2.48,u);
    if(power<=0)return;
    c.save();c.translate(centre,hz);c.scale(retreat,retreat);
    impactWake(u,span,power*(plunge?.67:1),plunge);
    for(let i=0;i<(quiet?8:18);i++){
      seed=18306+i*6716551;
      for(let k=0;k<i%7+4;k++)rand();
      const side=i%2?1:-1,mask=rand(),gain=rand(),fan=rand(),z=rand(),mass=rand(),
        rear=i<7,primary=i<2,foot=span*(primary?.068+.178*mask:.012+.58*mask),
        baseY=S*(rear?-.018+.041*z:.015+.053*z),
        start=primary?.02:(i<10?.207*mask:.891*mask+.328),
        duration=(primary?1.31:rear?1.13:.72)+.66*gain,
        age=u-start,p=age/duration,
        amplitude=(plunge?.87:1)*(primary?.46+.23*gain:rear?.23+.29*mass:.11+.24*mass),
        reach=span*(.13+.68*fan+.146*z),light=side<0?"#f8dfd7":"#e0f4ff";
      if(p<0||p>1.58)continue;
      c.save();c.scale(side,1);
      // Momentum of the initial column curls outward and the returning
      // portion folds forward in perspective, closer to the viewer.
      for(let j=0;j<19;j++){
        const m=j/18,offset=(1-m)*(.26+.13*mask),
          v=(p-offset)/(.44+.57*m);
        if(v<=0||v>=1)continue;
        const peak=4*v*(1-v),high=lift*amplitude*(.121+.88*m*m)*peak,
          x=foot+reach*(.51+.71*m)*v+.21*span*peak*m*m+.024*S*N(8*m+6*p+i),
          y=baseY-high+S*(.017*C(i*11+12*m)+.041*v*v),
          width=S*(.053+.041*mass)*(.78+.42*C(29*m+i))*(1.14-.68*m),
          a=power*s(0,.14,v)*(1-s(.47,.97,v))*(.66+.32*gain),
          turn=.57+.41*v+.29*C(m*7-i);
        if(x>W*.83)continue;
        foam(x,y,width,width*(1.21+1.08*m),turn,a*(rear?.55:.58),(j+i)%4);
        if(m>.51)foam(x+width*.38,y-width*.37,width*1.48,width*1.72,turn+.27,a*.39,4);
        if(m>.33){
          for(let k=0;k<3;k++){
            const branch=k*7+i*29+j,dx=width*(.34+.62*N(3.4*branch+v*3)),
              dy=width*(-.49+.97*C(5*branch-v*1.64)),r=width*(.11+.29*C(3*branch)**4);
            foam(x+dx,y+dy,r,r*1.27,turn+.74*N(branch),a*.76,branch%4)
          }
        }
      }
      // Coherent groups split naturally. Position, speed and droplet size
      // stay correlated throughout the throw and subsequent impact.
      for(let j=0;j<(quiet?63:142);j++){
        const l=rand(),m=rand(),w=rand(),r=rand(),a=rand(),n=rand(),cluster=rand(),
          v=(p-.21*a)/(.65+.59*w),b=Math.min(1,v),
          height=lift*amplitude*(.49+1.42*w*w)*(.71+.68*m),
          x=foot+reach*b*(.78+.68*l)+S*(.231*(cluster-.5)+.111*N(8*cluster)*b),
          y=baseY+S*(.104*(n-.31)+.035*b)-height*4*b*(1-b);
        if(v<=0||v>=1.19||x>W*.79)continue;
        const opacity=power*s(0,.074,v)*(1-s(.97,1.19,v))*(.55+.44*n);
        c.globalAlpha=opacity;
        if(v>=1){
          if(j%4===1){
            const radius=S*(.008+.36*(v-1));
            foam(x,y,radius,S*.015,0,opacity*(1-s(1,1.14,v)),j%4);
            c.fillStyle="#d3efffb5";c.fillRect(x-radius,y,radius*.23,S*.0016)
          }
          continue
        }
        const size=S*(.00086+.0041*r**3+(rear?.0014:.0046)*r**15),
          speed=height*4*(2*v-1),angle=Math.atan2(speed,reach)+.24*(m-.5);
        if(r>.882){
          c.save();c.translate(x,y);c.rotate(angle);
          const rad=size*(1.12+1.1*Math.abs(2*v-1));
          c.drawImage(dew,-1.62*rad,-1.52*size,3.24*rad,3.04*size);
          c.restore()
        }else{
          c.fillStyle=j%4?light:"#82adda";
          if(size>1.07){
            c.beginPath();c.ellipse(x,y,size*(1+.72*Math.abs(v-.5)),size*.81,angle,0,tau);c.fill()
          }else c.fillRect(x-size,y-size,2*size,2*size)
        }
      }
      // Dense foam from each falling pulse rides a different outgoing wave.
      const bounce=power*s(.23,.95,p)*(1-s(1.13,1.58,p));
      for(let j=0;j<9&&bounce>.05;j++){
        const g=.5+.5*C(i*113+j),x=foot+reach*(.44+.52*p)+.104*S*N(j*33+i),
          y=baseY+(.011+.051*g)*S,a=.071*S*(.52+g);
        foam(x,y-a*.12,a*1.49,a*(.18+.25*C(j+6*p)**4),.06*N(i),.53*bounce,j%4)
      }
      c.restore()
    }
    bowWave(u,span,power,plunge);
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

  function ripple(t,clock,strength=1){
    c.save();c.globalCompositeOperation="lighter";
    const splash=s(2.8,3.12,t)*(1-s(3.18,5.2,t));
    const lip=t<11.4?line(W*.5-S*.43,0,W*.5+S*.43,0,"#82defd","#eccafa","#fff4dd","#ffabd6","#e9ddff"):"#ffc290";
    haze(.5*W,hz,S*.39,S*.084,"#ffb97e",strength*(.14+.5*splash));
    seed=24389;
    for(let j=0;j<13;j++){
      const a=j<6?t-3-j*.293:(clock*.45+j*1.2)%3.9;
      if(a<=0||a>=4.6) continue;
      if(t<11.4)seed=24389+j*7113;
      const bright=strength*(1-s(.1,4.6,a))*(j<6?1:s(4,7,t)*.4),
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
  // A continuous orbit around the moving animal. Its broadside, forehead
  // and tail are all projections of the same rings and paired fin surfaces.
  function swimmingPose(time,yaw,dip,quiet,fall=-1){
    const fold=s(0,4.7,fall),base=time-Math.max(0,fall)*fold*.51,
      h=quiet?2.6+.27*(base-2.6):base,phase=(h-2.61)*.32,
      glide=quiet?2.6+.27*(time-fall-2.6):time-fall,
      startPhase=(glide-2.61)*.32,
      aim=-startPhase+.41*N(2*startPhase)+.16*N(.83*glide),
      bearing=-phase+.41*N(2*phase)+.16*N(.83*h),
      heading=yaw+bearing+(Math.round(aim/pi)*pi+.21-bearing)*s(0,2.32,fall),
      sweep=C(heading),along=N(heading),distance=C(phase-yaw),
      wide=s(.61,1.76,W/H),bank=-.91+.118*N(.73*h)+.084*C(phase),
      pitch=Math.max(-.82,Math.min(.82,dip+.39*along*along))+.069*N(phase+.4),
      roll=sweep*((-.245-.18*C(.91*h-2.37)+wide*.14)*(1-fold)+fold*.36),
      cb=C(bank),sb=N(bank),cy=C(pitch),sy=N(pitch),cr=C(roll),sr=N(roll),
      reach=(.74+.15*distance+.061*N(.61*h))*(1+.17*along*along),
      size=Math.min(W*.979,H*(1.016+.275*wide))*reach,
      cx=W*(.513+(.122+.126*wide)*N(phase-yaw)),
      center=H*(.397+.058*N(.91*h+1.7)+.095*dip),
      beat=h*2.49+.26*N(.79*h),quietGain=(quiet?.52:1)*(1-.88*fold);
    function project(x,y,z){
      const v=y*cb-z*sb,w=z*cb+y*sb,
        a=x*sweep-w*along,b=x*along+w*sweep,
        d=b*cy-v*sy,k=size*1.71/(1710-d),j=v*cy+b*sy;
      return [cx+k*(a*cr-j*sr),center+k*(a*sr+j*cr),d,k]
    }
    function axis(x){
      const flex=1-s(-431,68,x);
      return [12-24*C(x*.005)+.011*x+flex*(18+81*quietGain*N(beat+x*.0047)),
        37*flex*N(phase*2.33+x*.006)]
    }
    function fluke(u,v,side){
      const [y,z]=axis(-415),wave=quietGain*N(beat-1.95),
        x=-396-124*u**1.67-(70+59*N(pi*u))*(1-u**2.62)*v;
      return project(x,y+(x+408)*(.084*wave+.077*C(beat-1.95))+
        18*u*u*quietGain*N(beat-2.63),z+side*u*(193+11*wave))
    }
    function fin(u,v,side){
      const shape=N(pi*u),flex=N(beat*.815+.36*side)*quietGain,
        w=(18*(1-u)+44*shape**.79)*(1+.043*N(75*u+side));
      return project(137-(249+94*fold)*u+27*shape+w*v,17+(35+44*fold)*u+u*67*flex+.38*v*w,
        side*(76+296*u*(1-.97*fold)+34*shape+.76*w*v))
    }
    return {cx,center,size,beat,h,project,axis,fluke,fin,sweep}
  }
  function swimmingMesh(q){
    const parts=[];
    function surface(name,U,V,side,fn){
      const grid=[];
      let z=0;
      for(let i=0;i<=U;i++){
        const row=[];
        for(let j=0;j<=V;j++){
          const p=fn(i/U,j/V,side);
          row.push(p);z+=p[2]
        }
        grid.push(row)
      }
      const depth=z/((U+1)*(V+1));
      parts.push({name,U,V,grid,depth,side});
    }
    surface("body",64,24,0,(u,v)=>{
      // Cylinder radius follows the same cross sections as the breach.
      const x=-415+913*(.5-.5*C(pi*u)),[y,z]=q.axis(x);
      let i=0;while(i<hull.length-2&&x>hull[i+1][0])i++;
      const [x0,r0]=hull[i],[x1,r1]=hull[i+1],a=(x-x0)/(x1-x0),
        r=r0+a*(r1-r0),b=C(tau*v),dorsal=23*Math.exp(-((x+193)**2)/(x<-193?137:550));
      return q.project(x,y+r*b-(b<0?dorsal*b**10:0),z+r*.934*N(tau*v))
    });
    for(const side of [-1,1]){
      surface("fin",31,6,side,(u,v,d)=>q.fin(u,v*2-1,d));
      surface("tail",28,6,side,q.fluke)
    }
    return parts
  }
  // Bright rim strands are laid over blue translucent tissue. The distant
  // pectoral passes behind the body as the camera orbits through a head-on view.
  function luminousSkin(q,parts,mass){
    if(mass<=0)return;
    c.save();
    for(const part of parts.slice().sort((a,b)=>a.depth-b.depth)){
      const {name,U,V,grid}=part,body=name==="body",tail=name==="tail";
      c.globalCompositeOperation="source-over";
      c.globalAlpha=mass;
      const first=grid[0][0],last=grid[U][0];
      // Adjacent rings form translucent bands. One path per strip avoids
      // thousands of individual GPU uploads on low-end Canvas implementations.
      for(let j=0;j<V;j++){
        const f=j/V,g=.5+.5*C(f*tau);
        c.beginPath();
        for(let i=0;i<=U;i++)c.lineTo(grid[i][j][0],grid[i][j][1]);
        for(let i=U;i>=0;i--)c.lineTo(grid[i][j+1][0],grid[i][j+1][1]);
        path(body?g>.76?"#5c95c4ad":g>.37?"#16396fa7":"#24548a9c":"#467ab599")
      }
      c.globalCompositeOperation="lighter";
      const ice=line(first[0],first[1],last[0],last[1],"#75ccff","#deeeff","#a9e3ff");
      for(let j=0;j<=V;j++){
        const rim=!body&&(j===0||j===V),glow=rim?.84:body?.15+.29*Math.max(0,C(j/V*tau)):.31;
        c.globalAlpha=mass*glow;
        c.beginPath();
        for(let i=0;i<=U;i++)c.lineTo(grid[i][j][0],grid[i][j][1]);
        if(rim)stroke("#70d3ff43",S*.006);
        stroke(ice,S*(rim?.00198:.00109))
      }
      if(body){
        // Find the tangent on either side of each projected ring.
        for(const side of [-1,1]){
          c.beginPath();
          for(let i=0;i<=U;i++){
            const a=grid[Math.max(0,i-2)][0],b=grid[Math.min(U,i+2)][0],
              dx=b[0]-a[0],dy=b[1]-a[1];
            let best=-Infinity,p;
            for(const k of grid[i]){
              const f=(dx*k[1]-dy*k[0])*side;
              if(f>best){best=f;p=k}
            }
            c.lineTo(p[0],p[1])
          }
          c.globalAlpha=.77*mass*s(.12,.59,Math.abs(q.sweep));
          stroke("#73c7ff4a",S*.007);stroke(ice,S*.00156)
        }
      }
      c.globalAlpha=.74*mass;
      const mid=grid[Math.round(U*.5)][V>>1];
      haze(mid[0],mid[1],q.size*(body?.38:.148),q.size*(body?.099:.067),tail?"#ffa7a8":"#7e9fff",.22)
    }
    c.restore()
  }
  // Each seed has one flower of origin and one persistent place on the whale.
  // Only the small sideways drift continues once all vertices have settled.
  function starWeave(q,parts,h,clock,yaw,dip,quiet,fall=-1){
    const gathering=h<2.68,show=s(0,.43,h),cx=.5*W,cy=H*(W/H>.83?.401:.385);
    seed=45937;
    const count=quiet?2750:5328,turn=.174*N((clock-h)*.36)+.7*yaw;
    c.save();c.globalCompositeOperation="lighter";
    for(let i=0;i<count;i++){
      const j=i%14<10?0:1+(i%14-10),
        {grid,U,V}=parts[j],p=rand(),angle=rand(),mag=rand(),tint=rand(),
        f=rand(),a=rand(),b=rand(),k=rand(),
        // Spread more seeds over the broad back than over the tapering nose.
        u=(j?p:p*.69+.31*(.5+Math.asin(2*p-1)/pi))*U,v=(j?angle:(angle+q.h*(.006+.01*a))%1)*V,
        m=Math.floor(u),n=Math.floor(v),du=u-m,dv=v-n,
        A=grid[m][n],B=grid[m+1][n],D=grid[m][n+1],E=grid[m+1][n+1],
        depth=A[2]+du*(B[2]-A[2])+dv*(D[2]-A[2]),spark=.5+.5*N(3.64*q.h+24*p+i);
      let x=(A[0]*(1-du)+B[0]*du)*(1-dv)+(D[0]*(1-du)+E[0]*du)*dv,
        y=(A[1]*(1-du)+B[1]*du)*(1-dv)+(D[1]*(1-du)+E[1]*du)*dv,
        shine=.47+.51*spark**3;
      if(gathering){
        const [ox,oy,oz,r]=bouquet[i%13],
          wrap=s(.025+.36*f,1.78+.84*b,h),
          burst=N(pi*wrap),spin=a*tau+wrap*(2.57+k*.68),reach=r*Math.sqrt(k),
          sx=cx+R*(ox*C(turn)+oz*N(turn)+reach*C(a*tau)),
          sy=cy+R*(oy+reach*N(a*tau)+dip*.054),
          radius=R*burst*(quiet?.57:.62+1.02*mag);
        x=sx+(x-sx)*wrap+radius*C(spin);
        y=sy+(y-sy)*wrap+radius*.73*N(spin)-R*.28*burst;
        shine*=show*(1+.46*burst)
      }
      if(fall>4.8){
        const release=s(4.8+1.54*f+p*.48,7.24+1.51*b,fall),arc=N(pi*release);
        const place=reefPlace(i%15,yaw,dip,1);
        x+=release*(place[0]+S*.22*(tint-.5)-x)+arc*S*(.13*N(4*release+a*tau)+.15*(b-.5));
        y+=release*(place[1]-S*.15*k-y)+arc*S*.13*C(4*release+a*tau);
        shine*=(1-s(6.82+f*1.12,8.9,fall))*(1+.61*arc);
      }
      const close=fall>0?s(0,2.51,fall)*(1-s(2.82,5.02,fall)):0;
      const r=S*(.00061+.00166*mag**4)*(.94+.48*spark**3)*(1-.35*close);
      const profile=.19+.81*s(.05,.84,Math.abs(q.sweep)),edge=j?.85:.33+.67*s(.03,.37,p)*(1-.78*s(.82,1,p));
      shine*=1-s(1.47,2.45,h)*(1-(j?.73+.27*profile:profile)*edge);
      c.globalAlpha=Math.min(1,shine*(.86+.14*s(-180,140,depth)));
      if(i%23===0)glint(x,y,S*(.006+.021*mag**4)*(1-.5*close),i);
      else{
        c.fillStyle=tint<.14?"#ffe4dc":tint<.61?"#9dd9ff":"#f4f9ff";
        if(close>.04&&r>.56){c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
        else c.fillRect(x-r,y-r,2*r,2*r)
      }
    }
    c.restore()
  }
  function swimFace(q,mass){
    if(mass<=0)return;
    c.save();
    const [y,z]=q.axis(205);
    for(const side of [-1,1]){
      const eye=q.project(205,y-6,z+side*102),core=q.project(205,y,z);
      const visible=s(-18,28,eye[2]-core[2]);
      if(visible<=0)continue;
      c.globalAlpha=mass*visible;
      c.beginPath();
      for(let k=0;k<=23;k++){
        const p=k/23,x=219+275*p,[y,z]=q.axis(x),
          m=q.project(x,y-9+13*p,z+side*(99-87*p**1.68));
        c.lineTo(m[0],m[1])
      }
      stroke("#071b3bb7",S*.0048);stroke("#e7f4ffa9",S*.00121);
      const [x,v,,r]=eye;
      haze(x,v,21*r,17*r,"#76caff",.72);
      disc(x,v,r*8.1,"#cceaff");disc(x,v,r*6.4,"#091631");disc(x+r*2,v-r*2,r*2.17,"#fffefd")
    }
    c.restore()
  }
  function swimWake(q,h,yaw,dip,quiet,amount){
    if(amount<=0)return;
    c.save();c.globalCompositeOperation="lighter";seed=93617;
    const length=45;
    for(const side of [-1,1]){
      const pts=[];
      for(let j=0;j<=length;j++){
        const p=j/length,pose=swimmingPose(h-p*1.83,yaw,dip,quiet);
        const [x,y]=pose.fluke(.91,.18,side);
        pts.push(q.frame(x-p*pose.size*.465*C(yaw-(h-2.61)*.32),y+p*S*.084*N(5*p+h+side)))
      }
      for(let j=1;j<=length;j++){
        const p=j/length;
        c.globalAlpha=.75*amount*(1-p)**1.74;
        c.beginPath();c.moveTo(...pts[j-1]);c.lineTo(...pts[j]);
        stroke(side>0?"#79c8ff51":"#ff97ad47",S*.013);stroke(side>0?"#baf4ff":"#ffdfbd",S*.00197);
        for(let i=0;i<9;i++){
          const shift=S*(.019+.173*p),x=pts[j][0]+shift*(rand()-.5),
            y=pts[j][1]+shift*(rand()-.5),phase=h*2.42+i+j*.59;
          if(i%5===0)glint(x,y,S*(.008+.027*N(phase)**6),side>0?0:2);
          else disc(x,y,S*(.0009+.0017*N(phase)**2),side>0?"#94cbff":"#ffcebc")
        }
      }
    }
    c.restore()
  }
  function swimFraming(q,parts){
    // Preserve the full wingspan through steep pitch changes and quarter turns.
    let left=W,right=0,top=H,bottom=0;
    for(const {grid} of parts)for(const row of grid)for(const [x,y] of row){
      left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
    }
    const soft=x=>(x+Math.sqrt(x*x+.0016))*.5,
      fit=1-soft(1-Math.min(W*.937/(right-left),(hz-H*.085)/(bottom-top))),
      addX=q.cx*(1-fit),addY=q.center*(1-fit),
      shiftX=W*(soft(.028-(left*fit+addX)/W)-soft((right*fit+addX)/W-.972)),
      shiftY=H*(soft(.052-(top*fit+addY)/H)-soft((bottom*fit+addY-hz)/H+.024));
    function frame(x,y){return [addX+shiftX+x*fit,addY+shiftY+y*fit]}
    const raw=q.project;
    q.project=(x,y,z)=>{
      const p=raw(x,y,z);
      return [...frame(p[0],p[1]),p[2],p[3]*fit]
    };
    q.frame=frame;
    for(const {grid} of parts)for(const row of grid)for(const p of row){
      p[0]=addX+shiftX+p[0]*fit;p[1]=addY+shiftY+p[1]*fit;p[3]*=fit
    }
  }
  function starTide(q,h,amount,front){
    if(amount<=0)return;
    c.save();c.globalCompositeOperation="lighter";
    for(let row=0;row<2;row++){
      let prior=null;
      for(let i=0;i<136;i++){
        const u=i/135,x=-525+972*u,[y,z]=q.axis(x),a=tau*u*1.29+h*1.32+row*pi,
          radius=121+84*s(-425,63,x)-63*s(202,455,x),
          p=q.project(x,y+radius*N(a),z+radius*C(a)),axis=q.project(x,y,z);
        if((p[2]>axis[2])!==front){prior=null;continue}
        const b=(.48+.48*N(17*u+2*h)**4)*s(0,.13,u)*(1-s(.66,1,u)),
          edge=Math.min(1,Math.abs(p[2]-axis[2])*.034);
        c.globalAlpha=amount*b*edge;
        if(prior){
          c.beginPath();c.moveTo(prior[0],prior[1]);c.lineTo(p[0],p[1]);
          stroke(row?"#ff91802d":"#81eaff2d",S*.009);
          stroke(row?"#ffcea1ce":"#b8f9ffd0",S*.00157)
        }
        const zeta=i*34.2+h*3.8;
        disc(p[0]+.023*S*N(zeta)*C(i*5),p[1]+.017*S*C(zeta),S*(.0012+.003*C(i)**6),row?"#ffd2af":"#b6dbff");
        if(i%5===1)glint(p[0],p[1],S*(.01+.042*N(zeta)**4),row?2:0);
        prior=p
      }
    }
    c.restore()
  }
  function swim(h,clock,yaw,dip,quiet,fall=-1){
    prepareSpray();
    const q=swimmingPose(h,yaw,dip,quiet,fall),parts=swimmingMesh(q),
      mass=s(1.25,2.52,h)*(1-s(4.8,7,fall)),gain=s(1.73,2.76,h)*(1-s(0,1.46,fall));
    const temp=c;c=layer.getContext("2d");c.clearRect(0,0,W,H);
    c.save();c.beginPath();c.rect(0,0,W,hz+(H-hz)*s(.1,1.27,fall));c.clip();
    const offset=H*(.29*s(0,3.23,fall)-.127*s(3.23,5.14,fall));
    haze(q.cx,q.center+offset,q.size*.63,q.size*.293,"#4b99ef",.31*s(.38,2.02,h)*(1-s(5,7.32,fall)));
    swimFraming(q,parts);
    if(offset){
      const raw=q.project;
      q.project=(x,y,z)=>{const p=raw(x,y,z);p[1]+=offset;return p};
      for(const {grid} of parts)for(const row of grid)for(const p of row)p[1]+=offset;
      // Close on the shoulder, then ease out below the surface.
      const near=s(0,2.51,fall)*(1-s(2.82,5.02,fall)),
        focus=q.project(128,0,0),k=1+near*Math.min(3.44,W*(1.11-.25*s(.88,1.64,W/H))/q.size)*(quiet?.62:1),
        x0=focus[0]*(1-k)+near*(W*.5-focus[0]),
        y0=focus[1]*(1-k)+near*(H*(.453+.246*s(1.47,3.31,fall))-focus[1]);
      c.translate(x0,y0);c.scale(k,k)
    }
    swimWake(q,h,yaw,dip,quiet,gain);
    const veil=mass*(1-.83*s(0,2.51,fall)*(1-s(2.82,5.02,fall)));
    starTide(q,h,veil,false);
    luminousSkin(q,parts,mass);
    starWeave(q,parts,h,clock,yaw,dip,quiet,fall);
    starTide(q,h,veil,true);
    swimFace(q,mass);
    c.restore();c=temp;
    c.drawImage(layer,0,0);
    if(fall>=1.66)return;
    c.save();c.translate(0,hz);c.scale(1,-.51);
    const stride=Math.max(3,Math.floor(H/360));
    for(let k=0;k<H-hz;k+=stride){
      const v=k/.51,dx=(N(k*.31-clock*3)+C(k*.11+clock*1.67))*(1+k*.089);
      c.globalAlpha=.42*(1-s(0,H-hz,k))*(1-s(.13,1.66,fall));
      c.drawImage(layer,0,hz-v-stride*2,W,stride*2,dx,-v-stride*2,W,stride*2)
    }
    c.restore()
  }
  const coralTones=["#ff669d","#57fff1","#c38aff","#ffa76f","#60c8ff"];
  let gardens,stones;
  function reefPlace(i,yaw,dip,depth){
    const a=i/15+.021*N(51*i)-yaw/tau+.5;
    return [W*.5+(a-Math.floor(a)-.5)*W*(2.16+.54*depth),H*(.815+.127*depth+.148*dip)+S*(.053*N(15*i)+.045*C(i*3))];
  }
  function reefs(f,yaw,dip,front){
    if(!gardens)gardens=coralTones.map((tone,n)=>cache(332,304,()=>{
      seed=741+n*19;c.lineCap="round";
      haze(166,145,160,135,tone,.41);
      function branch(x,y,a,len,d){
        const u=x+len*N(a),v=y-len*C(a),b=7*(rand()-.5);
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)/2+b,(y+v)/2+b,u,v);
        stroke(tone+"3a",3*d+2);stroke(tone,1.57*d+.54);stroke("#ffe9fb9c",.64*d+.36);
        if(d<=0){disc(u,v,.81+rand()*1.38,"#f8fbff");if(rand()<.17)glint(u,v,7,n);return}
        branch(u,v,a*.75-.14-.53*rand(),len*(.6+.33*rand()),d-1);
        branch(u,v,a*.76+.15+.53*rand(),len*(.57+.34*rand()),d-1)
      }
      for(let k=-2;k<=2;k++)branch(166,299,k*(.39+.067*n),53+rand()*14,6);
      for(let i=0;i<78;i++){
        const a=rand()*2.58-1.29,u=166+N(a)*rand()*117,v=303-C(a)*rand()*119;
        c.beginPath();c.moveTo(166,302);c.quadraticCurveTo(u-13,v+6,u,v);
        stroke(tone+"8d",1+rand()*3);disc(u,v,rand()*3,"#fdeacb")
      }
    }));
    if(!stones)stones=coralTones.map((tone,n)=>cache(332,170,()=>{
      seed=51183+n;
      for(let k=0;k<65;k++){
        const x=12+rand()*308,y=14+1.77*k+.0014*(x-166)**2+rand()*11,r=9+rand()*28;
        c.beginPath();c.ellipse(x,y,r,.63*r,rand()-.5,0,tau);
        path(line(x,y-r*.69,x,y+r*.43,k%4?"#245584":"#4e72a3","#0b2343","#030e2c"));
        if(k%3===0){
          c.beginPath();c.ellipse(x,y,r,.63*r,0,3.77,5.22);stroke(tone+"ac",1.25)
        }
      }
      haze(166,27,154,51,tone,.32);
      for(let i=0;i<122;i++){
        const x=166+265*(rand()-.5),y=rand()*51+13+.0011*(x-166)**2;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*11-5,y+rand()*31);stroke(tone+"6e",1);
        disc(x,y,rand()*2,tone+"99")
      }
    }));
    c.save();
    for(let row=front?2:0;row<(front?4:2);row++)for(let i=0;i<15;i++){
      const z=row*.49,[x,y]=reefPlace(i,yaw,dip,z),id=(i*7+row*3)%5,
        b=s(5.57+.42*row+.61*C(i*7),8.36+.61*row+.71*N(i),f);
      if(b===0)continue;
      const w=(S*.157+W*.084)*(.71+z*.76)*(.91+.32*N(i*4.64+row));
      if(x<-w||x>W+w)continue;
      c.save();c.translate(x,y);c.rotate(.08*N(.81*f+i*45)+.13*C(4*i));
      c.globalAlpha=b*(.22+.49*z);
      const ht=w*b*(.921-.213*s(.84,1.84,W/H)+.19*C(row*9+i*.71));
      c.drawImage(gardens[id],-.5*w,-ht,w,ht);
      if(front){
        haze(0,-ht*.62,w*.72,ht*.68,coralTones[id],.34);
        for(let j=0;j<10;j++){
          const a=2.47*N(j*71+i);
          glint(w*.37*N(a),-ht*(.42+.335*C(a)),S*(.009+.037*N(j*13+f*1.54+i)**8),j)
        }
      }
      c.restore();
      c.save();c.globalAlpha=b*(.45+.37*z);
      c.drawImage(stones[id],x-w*.58,y-w*.118,w*1.16,w*.51);c.restore()
    }
    c.restore()
  }
  // Generate the fine nebulae, refractive rims and points once, in animal-local
  // space. The fins, bell and individual tentacles can then keep separate time.
  const reefPalette=[
    ["#65c2fa","#b9f5ff","#ffe2aa","#244f93","#092349"],
    ["#e079bd","#ffd1df","#ffdf9b","#794f9f","#321d56"],
    ["#51dccc","#adf8ff","#ffe398","#316ca1","#102943"],
    ["#9b87ff","#f6d5ff","#ffabc6","#5a46ae","#241a51"]
  ];
  const fins=[],bells=[];
  function nebulaDust(palette,x,y,w,h,n){
    const [sky,ice,gold]=palette;
    c.save();c.globalCompositeOperation="lighter";
    for(let j=0;j<26;j++){
      const p=rand(),q=.45+.19*N(8*p)+(rand()-.5)*.35;
      haze(x+p*w,y+q*h,(.024+.17*rand())*w,(.08+.24*rand())*h,j%6?sky:gold,.06+.083*rand())
    }
    for(let j=0;j<n;j++){
      const p=rand(),q=j%3?rand():.45+.19*N(8*p)+(rand()+rand()-1)*.42,
        u=x+p*w,v=y+q*h,g=rand(),r=.19+g*g*(.51+.62*g**3);
      c.globalAlpha=.19+.79*g*g;
      c.fillStyle=j%9===0?gold:j%4===0?ice:sky;
      c.fillRect(u-r*.72,v-r*.72,1.44*r,1.44*r);
      if(g>.973)glint(u,v,2+rand()**3*9,j)
    }
    c.restore()
  }
  function gossamer(p,d,x,y,u,v){
    const [sky,ice,gold]=p;
    c.save();
    const area=new Path2D(d);
    c.fillStyle=line(x,y,u,v,sky+"aa",sky+"45",ice+"32",gold+"7b");
    c.fill(area);c.strokeStyle=ice+"d0";c.lineWidth=1.12;c.stroke(area);
    c.clip(area);
    for(let j=0;j<=31;j++){
      const z=j/31;
      c.beginPath();c.moveTo(x+z*(u-x)*.21,y);
      c.quadraticCurveTo(x+(u-x)*z*.87,y+(v-y)*.78,x+(u-x)*(z*1.48-.23),v);
      stroke(j%5?ice+"69":gold+"b4",.43+rand()*.75)
    }
    nebulaDust(p,Math.min(x,u)-20,Math.min(y,v)-5,Math.abs(x-u)+36,Math.abs(y-v)+12,275);
    c.restore()
  }
  function constellationFish(type){
    const p=reefPalette[type],[sky,ice,gold,mid,deep]=p,angel=type===2,lyre=type===1;
    seed=819437+1307*type;
    const body=cache(380,440,()=>{
      c.scale(1.36,1.36);c.translate(-84,8);
      if(angel){
        gossamer(p,"M274 93 Q242 38 188 16 Q151 8 105 11 C160 28 147 80 124 119 L118 153 Z",253,122,94,4);
        gossamer(p,"M258 207 Q181 278 107 277 C156 243 139 197 112 151 Z",229,183,94,290);
        gossamer(p,"M249 207 Q219 250 121 301 Q211 262 266 203 Z",262,208,114,306)
      }else if(lyre){
        gossamer(p,"M278 108 C258 79 214 67 209 31 Q206 49 211 65 L194 55 L190 63 Q142 61 99 112 L119 143 Z",262,119,116,37);
        gossamer(p,"M206 188 Q181 211 107 222 Q129 198 121 155 Z",202,171,102,227);
        gossamer(p,"M252 191 Q209 217 121 239 Q208 200 212 178 Z",243,184,110,243)
      }else{
        gossamer(p,"M254 109 Q233 83 194 72 Q220 92 204 109 Z",247,107,191,70);
        gossamer(p,"M205 108 Q174 85 148 90 Q166 97 111 129 L119 145 Z",198,124,107,80);
        gossamer(p,"M203 175 Q173 192 148 204 Q160 188 119 161 Z",194,173,111,205)
      }
      const contour=new Path2D(angel?
        "M99 135 C167 120 144 77 209 64 C274 52 285 111 338 142 L334 148 L336 151 C261 206 267 241 208 229 C159 218 152 166 99 157 Z":
        lyre?"M91 138 C160 128 157 83 228 89 Q293 88 339 137 L336 143 L339 144 C306 175 265 207 198 195 C153 183 144 163 91 154 Z":
          "M91 140 C135 138 186 93 245 100 Q305 102 342 142 L337 147 L338 149 C302 179 253 180 208 176 C162 172 137 155 91 152 Z");
      const height=angel?88:lyre?59:47;
      c.save();
      c.fillStyle=line(210,145-height,210,145+height,ice+"e1",mid+"c3",deep+"db",mid+"a5",ice+"bd");
      c.fill(contour);
      c.clip(contour);
      haze(228,123,118,32,sky,.26);
      haze(268,167,54,19,gold,.15);
      for(let j=-16;j<=16;j++){
        const z=j/16;
        c.beginPath();c.moveTo(87,145+9*z);
        c.bezierCurveTo(169,139+height*.38*z,211,132+height*1.89*z,280,140+height*.82*z);
        c.quadraticCurveTo(309,143+height*.51*z,348,145+5*z);
        stroke(j===0?gold+"a0":ice+(j%3?"40":"6a"),j===0?1.39:.69)
      }
      for(let j=0;j<15;j++){
        const a=j/15,b=105+a*192;
        c.beginPath();c.moveTo(b,44);c.quadraticCurveTo(b+(a-.66)*37,142,b,246);
        stroke(ice+"25",.64)
      }
      nebulaDust(p,91,143-height,256,2*height,angel?2680:2050);
      // Operculum, lateral line and jaw follow the same tapered head shape.
      const eye=angel?287:lyre?292:300,ey=angel?127:lyre?129:132;
      for(let j=0;j<3;j++){
        c.beginPath();c.moveTo(eye-21-j*5,ey-26);
        c.bezierCurveTo(eye-55-j*5,ey+4,eye-37-j*5,ey+32,eye-17-j*4,ey+46);
        stroke(j===0?ice+"ab":ice+"55",1.38)
      }
      c.beginPath();c.moveTo(341,144);c.quadraticCurveTo(316,155,eye-3,151);stroke(deep+"b9",2.55);stroke(ice+"93",.78);
      haze(eye,ey,20,17,deep,.91);
      disc(eye,ey,angel?9:7,paint(c.createRadialGradient(eye+1,ey-2,1,eye,ey,9),ice,deep,gold,deep));
      disc(eye+1,ey,angel?5.81:4.7,"#08142f");disc(eye+3,ey-2,1.58,"#fffdec");
      c.restore();
      c.strokeStyle=ice+"41";c.lineWidth=3.7;c.stroke(contour);
      c.strokeStyle=line(99,151,337,140,ice,gold,ice);c.lineWidth=1.26;c.stroke(contour);
      gossamer(p,angel?"M241 136 Q193 140 152 186 Q219 179 244 148 Z":
        "M249 139 Q205 145 151 172 Q201 171 245 149 Z",246,142,151,183)
    });
    const tail=cache(150,440,()=>{
      c.scale(1.36,1.36);c.translate(0,8);
      const shape=angel?"M105 136 C70 137 58 108 33 101 Q14 142 34 194 C62 179 84 156 105 157 Z":
        lyre?"M98 139 C53 137 38 97 6 62 Q47 131 57 146 Q53 169 8 225 C62 187 57 155 98 153 Z":
          "M98 140 Q61 137 13 92 Q43 134 67 146 Q43 157 13 202 Q64 157 98 153 Z";
      const path=new Path2D(shape);
      c.fillStyle=line(99,146,13,146,mid+"e4",sky+"83",gold+"9f");c.fill(path);
      c.strokeStyle=ice+"d5";c.lineWidth=1.11;c.stroke(path);
      c.clip(path);
      for(let j=-16;j<=16;j++){
        c.beginPath();c.moveTo(97,146+j*.12);c.quadraticCurveTo(45,146+j*.96,4,146+j*5.81);
        stroke(j%3?ice+"67":gold+"c9",.84)
      }
      nebulaDust(p,10,59,88,167,606)
    });
    // Half-size levels stop very distant creatures from pulsing as just
    // one or two bright dust grains cross an output pixel.
    const levels=[{tail,body}];
    function filtered(img){
      const w=Math.round(img.width*.5),h=Math.round(img.height*.5);
      return cache(w,h,()=>c.drawImage(img,0,0,w,h))
    }
    for(let j=0;j<4;j++)levels.push({tail:filtered(levels[j].tail),body:filtered(levels[j].body)});
    return levels
  }
  function dustJelly(id){
    const p=reefPalette[id],[sky,ice,gold,mid,deep]=p;
    seed=42751+id*451;
    return cache(390,328,()=>{
      c.translate(195,246);
      const high=[152,118,193,144][id],cap=new Path2D();
      cap.moveTo(-155,0);
      cap.bezierCurveTo(-149,-.74*high,-88,-high,0,-high);
      cap.bezierCurveTo(88,-high,149,-.74*high,155,0);
      for(let j=1;j<=126;j++){
        const u=1-j/63;
        cap.lineTo(155*u,13*(1-u*u)+3.1*N(48*u))
      }
      cap.closePath();
      c.save();c.clip(cap);
      c.fillStyle=line(0,-high,0,12,ice+"f3",mid+"96",deep+"92",mid+"9d",ice+"cf");c.fill(cap);
      haze(0,-.54*high,152,high*.61,sky,.21);
      haze(0,-21,106,42,gold,.25);
      for(let j=-12;j<=12;j++){
        const a=j/12;
        c.beginPath();c.moveTo(0,-high);
        c.bezierCurveTo(a*95,-high*.9,a*163,-.63*high,153*a,18);
        stroke(ice+(j%3?"6e":"ab"),j%3?.81:1.44)
      }
      for(let j=0;j<13;j++){
        const d=(j+.43)/14;
        c.beginPath();c.moveTo(-155,-d*high-9);c.quadraticCurveTo(0,-d*high+36,155,-d*high-9);
        stroke(ice+"4f",.79)
      }
      for(let i=0;i<4;i++){
        const a=i*tau/4+.26;
        c.beginPath();c.ellipse(39*C(a),-high*.44+17*N(a),26,13,.36*N(a*2),0,tau);
        stroke(gold+"4d",5);stroke(ice+"a7",1)
      }
      // Internal caustic arcs and fine starlight shimmer under a transparent bell.
      nebulaDust(p,-155,-high,310,high+17,3642);
      c.restore();
      c.strokeStyle=sky+"36";c.lineWidth=6.22;c.stroke(cap);
      c.strokeStyle=line(-142,0,150,-.5*high,ice,gold,ice);c.lineWidth=1.36;c.stroke(cap);
      for(let j=0;j<=190;j++){
        const k=j/95-1,x=k*154,y=12*(1-k*k)+N(48*k)*3+.33*rand();
        disc(x,y,rand()*1.61+.22,j%5?ice:gold);
        if(j%11===4)glint(x,y,5+rand()*8,j)
      }
    })
  }
  function driftingBell(i,f,yaw,dip,layer,quiet){
    const id=(i*3+1)%4,age=f-6.24-.66*N(i*31)-.44*layer,
      a=.12+N(i*4.95)*.03+i*.618034-yaw/tau+.031*N(.271*f+8*i)+.5,
      z=[.33,.64,.94][layer],pulse=N(f*(1.54+.11*N(i*17))+i*5),
      x=W*(.5+(a-Math.floor(a)-.5)*(2.44+.32*z)),
      y=H*(.137+.445*(.5+.5*N(2.12141*i+1))+.16*dip)+S*(.056*N(.71*f+i*83)+.028*pulse)+H*.52*(1-s(0,3.85,age)),
      r=S*(.012+.083*z*z)*(.91+.2*N(i*18))*s(0,1.69,age);
    if(x<-2*r||x>W+2*r||!r)return;
    const [sky,ice,gold]=reefPalette[id],count=quiet?10:[8,17,29][layer],
      swell=1+.103*pulse,beat=1-.146*pulse;
    c.save();c.translate(x,y);c.rotate(.23*N(.607*f+5*i));
    c.globalAlpha=.21+.78*z;
    haze(0,-.45*r,1.97*r,1.63*r,sky,.31);
    const luminosity=c.globalAlpha;
    c.globalCompositeOperation="lighter";
    for(let j=0;j<count;j++){
      const a=(j*2/(count-1)-1),k=i*3+j*18,v=.6+.35*C(k),
        len=1.3+.61*C(k*67)+.97*(1-a*a),ribbon=layer>0&&j%4===0,
        tail=line(0,0,0,len*r,j%3?ice:gold,sky+"a4",sky+"33",ice+"00");
      c.beginPath();
      const steps=layer===2?41:17;
      for(let m=0;m<=steps;m++){
        const u=m/steps,d=u*len,h=.5+.5*C(5*d-1.75*f+j*.41),
          vtx=r*(a*.87*swell*(1-.34*u)+u*(.54*N(2.75*d-1.68*f+i)+.211*N(6*d-2*f+k))+
            .048*N(11*d-f*1.96+k)+.13*u*C(i*5+2*d)),
          vy=r*(d+.07*(1-a*a)+.073*u*N(4.8*d-f*2+k));
        c.lineTo(vtx,vy);
        if(layer>0&&(m+j)%3===0){
          const size=Math.max(.29,S*(.00058+.0012*h**6));
          c.globalAlpha=luminosity*(1-u)**1.4*(.28+.64*h);
          c.fillStyle=(m+j)%6?ice:gold;
          c.fillRect(vtx+r*.07*C(k+m*2)-size,vy-size,2*size,2*size);
          if(layer===2&&(m+j)%9===0)glint(vtx,vy,size*6,j)
        }
      }
      c.globalAlpha=luminosity*(.31+.42*v);
      if(ribbon){c.globalAlpha*=.28;stroke(tail,r*.079);c.globalAlpha*=3.1}
      stroke(tail,Math.max(.35,S*(.00062+.00082*v)))
    }
    c.globalAlpha=luminosity;c.globalCompositeOperation="source-over";
    c.scale(r*swell/155,r*beat/155);
    c.drawImage(bells[id],-195,-246);
    c.globalCompositeOperation="lighter";
    for(let j=0;j<16;j++){
      const a=.84*N(j*321.7+i*12),d=(.48+.42*C(j*77+i*39))*(1-a*a);
      glint(154*a,-126*d,2+12*N(j*114+2.57*f+i*7)**10,j)
    }
    c.restore()
  }
  function starShoals(f,yaw,dip,depth,quiet){
    // Each shoal follows its own curved route, with the fish at the rear
    // arriving a little later as the leading edge banks and turns.
    const schools=[13,10,8][depth],n=[30,5,1][depth],far=depth===0;
    for(let k=0;k<schools;k++){
      seed=490570+1367*k+7334*depth;
      const heading=k%2?-1:1,type=far?0:depth===2?[1,0,2,2,0,1,2,0][k]:(k+1)%3,palette=reefPalette[type],
        anchor=k*.618034+.383*depth,
        speed=.019+.009*depth+.005*N(k*29),
        arc=.36+.041*C(43*k),span=.16-.018*depth,
        home=.242+.35*(.5+.46*C(17.18*k+2*depth+7)),
        size=[.045,.104,.296][depth];
      for(let i=0;i<(quiet?Math.ceil(n*.58):n);i++){
        const p=rand(),q=rand(),j=rand(),b=rand(),w=rand(),
          distance=depth===2?0:far?Math.sqrt(p):i/n+.17*(p-.5),phase=41*k+17*depth,
          a=f-distance*(.91+.6*q),spin=a*arc+phase,
          move=speed*a-(1.74*speed/arc)*N(spin),rate=speed*(1-1.74*C(spin)),
          angle=heading*(anchor+move-span*distance+.006*N(a*.53+6*q+k))+.5-yaw/tau,
          z=.5+.435*N(spin+.41*j),width=2.27+depth*.191+.12*z,
          x=W*(.5+width*(angle-Math.floor(angle)-.5)),
          curve=a*.33+phase+distance*.97,
          y=H*(home+.16*dip+.066*N(curve))+
            S*(.09*N(2.11*distance+spin)+(.148+.105*distance)*(w-.5)+.034*N(.91*f+b*7+i*.77)),
          turn=rate/Math.sqrt(rate*rate+.000012+.000027*C(spin)**2),
          view=.169+.831*Math.abs(turn),dir=heading*(turn<0?-1:1),
          r=S*size*(.73+.47*z)*(.86+.26*j),
          live=s(5.75+.59*p+.41*depth,8.26+.78*q+.41*depth,f);
        if(x<-r||x>W+r||y<-r||y>H+r||live<=0)continue;
        const sun=.5+.5*C(6*x/W+1.9*y/H-f*.37),flicker=.5+.5*N(.8*f+phase+q*4),
          light=live*(.82+.10*sun+.08*flicker)*[.34+.23*z,.64+.21*z,.88+.12*z][depth],
          flex=N(f*(5.55+3.4*q)+917*p),sweep=1-(.22+.33*(1-view))*flex*flex,
          lean=.19*C(curve)+.105*C(.91*f+b*7+i*.77)+.036*N(f*3.4+phase),
          {body,tail}=fins[type][r<24?4:r<50?3:r<100?2:r<206?1:0];
        c.save();c.translate(x,y);c.rotate(lean*heading);
        c.scale(dir*view*r/338,r*(.91+.16*w)/338);
        c.globalAlpha=light;
        c.save();c.translate(-73,-.7);c.rotate(.085*flex);c.scale(sweep,(.93+.044*flex)*(.55+.45*view));
        c.drawImage(tail,-99,-154,110,323);c.restore();
        c.drawImage(body,-86,-154,279,323);
        if(!far){
          c.globalCompositeOperation="lighter";
          for(let l=0;l<(depth===2?19:6);l++){
            const u=.47+.44*C(l*654.17+phase),v=N(l*391+k),g=N(f*2.56+l*31+p*42)**8;
            c.globalAlpha=light*(.18+.72*g);
            glint(-69+u*227,v*(23+type*8)*N(pi*u),6+g*19,l)
          }
          if(depth===2){
            c.globalAlpha=light*.169;
            haze(53+46*N(.68*f+k),-9,88,26,palette[1])
          }
        }
        c.restore()
      }
    }
  }
  function seaLife(f,yaw,dip,quiet){
    // Stagger expensive cache builds in the dive, before the first school arrives.
    for(let i=0;i<3;i++)if(!fins[i]&&f>5.16+i*.17)fins[i]=constellationFish(i);
    for(let i=0;i<4;i++)if(!bells[i]&&f>5.23+i*.17)bells[i]=dustJelly(i);
    if(f<5.75)return;
    for(let layer=0;layer<3;layer++){
      starShoals(f,yaw,dip,layer,quiet);
      for(let i=0;i<(quiet?20:31);i++){
        const rank=i%5<2?0:i%5<4?1:2;
        if(rank===layer)driftingBell(i,f,yaw,dip,layer,quiet)
      }
    }
  }
  const boulders=[];
  function basalt(k){
    seed=17736+k*29;
    return cache(276,143,()=>{
      c.beginPath();c.moveTo(1,132);
      const off=rand(),tone=k%2?"#52c5ce":"#6daed7";
      for(let j=0;j<=75;j++){
        const a=j/75*pi,r=(1+.097*N(12*a+k)+.062*C(23*a+k)+.042*rand());
        c.lineTo(136-120*r*C(a),124-95*r*N(a)**.62+8*C(7*a+k)+4*rand())
      }
      c.lineTo(276,143);c.lineTo(0,143);c.closePath();
      path(line(77,6,131,128,tone,k%2?"#17506a":"#214279","#101f3b","#030c20"));
      stroke(line(0,20,0,111,tone+"7f",tone+"00"),1.41);c.clip();
      for(let i=0;i<91;i++){
        const x=rand()*283,y=13+rand()*117,q=rand()*31;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+q,y-9);c.lineTo(x+q*1.3,y+q*.44);
        c.lineTo(x-q*.2,y+q*.29);path(i%3?"#010b262e":"#9aeeff1c")
      }
      for(let j=0;j<1421;j++){
        const x=rand()*274,y=rand()*129,z=rand()**5;
        c.fillStyle=y<44+15*C(x*.047+off)&&j%2?"#80e7ea96":j%5?"#06162e47":"#6eb3cc64";
        c.fillRect(x,y,.85+3*z,.61+1.6*z)
      }
      haze(161,26,96,49,tone,.19);
      c.globalCompositeOperation="destination-in";
      c.fillStyle=line(0,75,0,140,"#fff","#ffffffcc","#ffffff00");c.fillRect(0,0,276,143)
    })
  }
  function eelgrass(f,k,x,y,r){
    seed=531623+k*613;c.save();c.translate(x,y);
    for(let j=0;j<16;j++){
      const m=j/16,l=r*(.28+.69*rand()),u=r*(m-.5)*.37,
        width=l*(.026+.038*rand()),a=1.16*f+k*3.5+.95*m,
        drift=l*(.19*N(a)+.73*(m-.5)+.22*(rand()-.5)),
        b=u+l*(.258*N(a-1.6)+.41*(m-.5)),d=u+.71*drift+.212*l*C(a);
      c.beginPath();c.moveTo(u,0);
      c.bezierCurveTo(b,-.31*l,d,-.79*l,u+drift,-l);
      c.bezierCurveTo(d+width,-.76*l,b+width*1.61,-.29*l,u+width*.7,0);
      path(line(u,0,u+drift,-l,"#020f2a",j%3?"#07546a":"#197f87",j%4?"#4ed8d198":"#a4efedad"));
      stroke(j%5?"#53bae670":"#b8eff895",S*.00088);
      if(j%3===1)glint(u+drift,-l,S*(.005+.016*C(f*2.41+j)**8),j)
    }
    c.restore()
  }
  function tideFind(x,y,r,k){
    c.save();c.translate(x,y);c.scale(r,r*.67);c.rotate(.426*N(k*73));
    haze(0,.22,1.49,.79,"#010819",.91);
    if(k%2){
      c.rotate(k);
      for(let j=0;j<5;j++){
        c.rotate(tau/5);
        const len=.927+.138*C(7*j+k),u=.174*N(18*j+k);
        c.beginPath();c.moveTo(-.23,.084);
        c.bezierCurveTo(-.25,-.26,u-.068,-len,u,-len);
        c.bezierCurveTo(u+.16,-len,.15,-.32,.22,.051);
        path(line(-.175,0,.186,0,"#a14e5c","#fac090","#e96c59","#903259"));
        for(let i=0;i<7;i++)disc(i*.121*u,-i*.123*len,.03-.002*i,"#fcd8b8")
      }
      disc(0,0,.24,"#dc7760");
      for(let j=0;j<9;j++)disc(.14*N(j*1.4),.14*C(j*1.4),.027,"#ffe7c3")
    }else{
      for(let i=0;i<17;i++){
        const a=(i-8)*.127,u=.89*N(a),v=.41-1.21*C(a);
        c.beginPath();c.moveTo(0,.46);c.quadraticCurveTo(1.09*u,v-.41,u+.111,v);
        path(line(-.12,.61,.22,-.61,"#824975","#eebca5",i%2?"#f9ebc8":"#cc91a4"));
        stroke("#ffdcbd",.021)
      }
    }
    c.restore()
  }
  function shoreBed(f,yaw,dip){
    const gain=s(6.13,8.56,f);
    if(!gain)return;
    for(let i=0;i<5;i++)if(!boulders[i]&&f>6.13+.067*i)boulders[i]=basalt(i);
    const floor=H*(.949+.115*dip)+S*(1-gain)*.27;
    c.save();c.globalAlpha=gain;
    c.fillStyle=line(0,floor-.087*S,0,floor+.08*S,"#0b123000","#031023db","#030c20");
    c.fillRect(0,floor-.087*S,W,H-floor+.21*S);
    for(let i=0;i<23;i++){
      const a=i/23-yaw/tau+.5,x=W*(.5+3.23*(a-Math.floor(a)-.5)),
        y=floor+S*(.031*C(7*i)+.022*N(32*i)),d=S*(.143+.057*C(13*i)),
        size=d*(.91+.34*C(47*i));
      if(x<-size*2||x>W+size*2)continue;
      if(i%3!==0)eelgrass(f,i,x+d*.18,y,size*1.14);
      for(let j=0;j<7;j++){
        const r=(.49+.36*C(15*j+i)+.76*(j===0))*d,
          u=x+.91*d*N(j*41+i*3),v=y+(.071+.046*j+.21*C(j*61))*size;
        c.drawImage(boulders[(i+j)%boulders.length],u-.58*r,v-r*.51,r*1.16,r*.62)
      }
      if(i%4===2)eelgrass(f,i+23,x-.33*d,y+.39*size,size*.95);
      haze(x,y+size*.2,1.07*d,.26*d,"#091832",.88);
      seed=765167+i*471;
      for(let j=0;j<124;j++){
        const u=x+d*(rand()-.5)*2.1,v=y+d*(rand()*.92-.1),r=d*rand()**3*.074+.34;
        c.beginPath();c.ellipse(u,v,r,.43*r,.37*N(i*31+j*.44),0,tau);
        path(j%4?"#2651829c":"#5497bf98");
        c.fillStyle="#b1f2fca4";c.fillRect(u-r*.52,v-r*.29,r*.84+.25,.41)
      }
      if(i%4===0)tideFind(x+.31*d,y-.111*d,S*.043,i/4)
    }
    c.restore()
  }
  function waterLine(f){
    return hz-H*.936*s(2.26,5.14,f)
  }
  let causticFan;
  // Integrate several spatial scales of surface roughness along a fan of
  // underwater rays. The broader part is visible between the sharp shafts.
  function prepareSunlight(){
    if(causticFan)return;
    const saved=seed;
    seed=33717;
    const noise=new Float32Array(2048);
    for(let i=0;i<2048;i++)noise[i]=rand();
    function wave(x){
      const j=Math.floor(x),p=x-j;
      return noise[j&2047]+(noise[(j+1)&2047]-noise[j&2047])*p*p*(3-2*p)
    }
    causticFan=cache(588,287,()=>{
      const img=c.createImageData(588,287),dst=img.data;
      for(let j=0;j<287;j++)for(let i=0;i<588;i++){
        const y=j/286,x=i/587-.5,q=x/(.34+1.43*y),id=(j*588+i)*4,
          a=wave(494+q*17),b=wave(q*58+3*a),d=wave(237+q*198+1.2*b),
          shadow=.58+.28*wave(297+y*3.2+q*9)+.13*wave(97+y*11+q*26),
          layer=(.63*a+.25*b+.12*d)**3.1+.2*d*d*b,
          light=(1-y)**1.43*shadow*(1-s(.09,.48,Math.abs(x)))*(1-s(.064,.47,Math.abs(q)));
        dst[id]=114;dst[id+1]=221;dst[id+2]=255;
        dst[id+3]=Math.min(218,383*layer*light)
      }
      c.putImageData(img,0,0)
    });
    seed=saved
  }
  if(window.requestIdleCallback)window.requestIdleCallback(prepareSunlight,{timeout:12900});
  function abyss(f,yaw,dip){
    prepareSunlight();
    const y=waterLine(f),bottom=H*(.74+.15*dip)+H*.42*(1-s(4,6.5,f));
    c.save();c.beginPath();c.rect(0,y,W,H-y);c.clip();
    c.globalAlpha=s(1.39,2.9,f);
    const shade=line(0,y,0,H,"#0d7399","#073d73","#031a49","#041332","#040c25");
    c.fillStyle=shade;c.fillRect(0,y,W,H-y);
    c.globalCompositeOperation="lighter";
    const sun=W*(.487+.315*N(-yaw+.24*N(.29*f))),top=y+S*.034,
      submerged=s(2.38,5.6,f),base=top+H*(.062+.042*dip)*submerged;
    haze(sun,top,W*.67,H*.38,"#22baf1",.46);
    haze(sun,base,W*.31,H*.174,"#65fff1",.31);
    for(let k=0;k<2;k++){
      c.save();
      c.globalAlpha*=(.71+.21*N(.59*f+4*k))*(k?.81:1.03);
      c.translate(sun+W*(.091*N(.22*f+k*13)-.051*k),y);
      c.transform(k?1:-1,0,.174*N(.23*f+k*4)+.089*N(yaw),1,0,0);
      const width=W*.82+H*(k?1.16:1.78);
      c.drawImage(causticFan,-width*.5,0,width,H*1.13);
      c.restore()
    }
    seed=367;
    for(let j=0;j<61;j++){
      const n=rand()-.5,a=sun+n*W*.97+W*.016*N(j*13+.38*f),
        end=a+n*H*1.65+S*.125*N(j*44+.31*f),w=W*(.003+.067*rand()**2);
      const beam=line(a,y,a,y+H*(.46+.72*rand()),j%5?"#92f5ff03":"#96eeff08","#47bfff00");
      for(let i=0;i<4;i++){
        const width=w*(.55+i*.42);
        c.beginPath();c.moveTo(a-width*.5,y);c.lineTo(a+width*.5,y);c.lineTo(end+width*1.1,H);c.lineTo(end-width*1.1,H);
        path(beam)
      }
    }
    if(bottom<H){
      haze(sun,bottom-.074*H,W*.87,S*.45,"#0f8ebf",.27);
      haze(W*(.26+.27*N(yaw+.13*f)),bottom-.18*H,W*.56,H*.36,"#1746a1",.24);
      haze(W*(.73+.23*C(yaw+.15*f)),bottom-.32*H,W*.41,H*.32,"#14566c",.19);
      c.globalCompositeOperation="source-over";
      for(let j=0;j<6;j++){
        const base=bottom+H*.058*j;c.beginPath();c.moveTo(-2,H);
        for(let m=-1;m<=130;m++){
          const u=m/129,b=u*3+(j*.21+.49)*yaw;
          c.lineTo(u*W,base+S*(.055*N(b*3+j)+.026*C(8*b+j*7)+.006*N(b*57+.24*f)+.005*rand()))
        }
        c.lineTo(W+2,H);path(line(0,base-S*.116,0,base+S*.131,j<3?"#08395880":"#122d63c9","#040e2a"));
        if(j<3)haze(W*(.54+.39*C(.29*f+j*7-yaw)),base,W*.71,S*.135,"#146493",.34)
      }
    }
    c.restore();
    if(f>5.08){
      reefs(f,yaw,dip,false);
      c.save();
      const q=s(5.08,8.76,f);
      for(let n=0;n<6;n++){
        const a=.73*N(n*11+.19*f-yaw),
          x=W*(.43+a),v=H*(.646+.14*dip)+S*.103*N(n*3+.41*f),
          color=n%2?"#124992":"#0c576e";
        haze(x,v,W*.64,S*.207,color,q*.23)
      }
      const vignette=paint(c.createRadialGradient(.5*W,.44*H,.17*S,.5*W,.46*H,Math.hypot(W,H)*.58),
        "#01082800","#020b2118","#010724c1");
      c.globalAlpha=q;c.fillStyle=vignette;c.fillRect(0,0,W,H);c.restore()
    }
  }
  function drifting(f,yaw,dip,quiet){
    const y=waterLine(f);
    c.save();c.globalCompositeOperation="lighter";
    if(f<5.28){
      const strength=s(1.21,2.46,f);
      haze(W*.5,y,W*.73,S*.146,"#8efbff",strength*.26);
      for(let j=0;j<141;j++){
        const x=W*(.5+.55*N(56*j+.071*f)),w=S*(.008+.049*C(j)**2),
          dy=y+S*(.021*N(27*j)+.007*N(4*f+j));
        c.globalAlpha=(.17+.37*C(j*43+f*3)**2)*strength;
        c.fillStyle="#bcedf9";c.fillRect(x-w,dy,w*1.64,S*.00171)
      }
    }
    seed=95276;
    const show=s(.71,4.6,f);
    for(let i=0;i<(quiet?207:583);i++){
      const a=rand(),b=rand(),z=rand(),g=rand(),time=f*(.036+.047*z),
        horizontal=a+.045*N(1.6*time+i)-yaw/tau*(1.22+1.15*z),vertical=b-time+.2*dip,
        x=W*(horizontal-Math.floor(horizontal)),v=H*(vertical-Math.floor(vertical));
      if(v<y)continue;
      const r=S*(.00096+.0049*z**9),shine=.53+.44*N(2.12*f+i);
      c.globalAlpha=show*shine*(.37+.6*z);
      if(i%17===1)c.drawImage(dew,x-3*r,v-3*r,6*r,6*r);
      else if(i%5===0)glint(x,v,10*r,i);
      else disc(x,v,r,g>.75?"#ffe6ba":"#8ee9ff")
    }
    c.restore()
  }
  return function render(t,h,clock,yaw=0,pitch=0,press=0,quiet=false,heartAge=-1,fall=-1){
    t=Math.max(0,t);
    resize();
    if(!W||!H)return;
    if(fall>0){
      prepareSpray();
      if(fall<5.14){
        landscape(t,h,clock,yaw,pitch);
        if(fall<1.38)ripple(t,clock,1-s(.45,1.38,fall))
      }
      else hz=H*(.733+.09*pitch+.015*N(.49*h));
      if(fall>1.21)abyss(fall,yaw,pitch);
      if(fall<8.9)swim(h,clock,yaw,pitch,quiet,fall);
      if(fall>2.52&&fall<4.75){
        const level=hz;
        hz=waterLine(fall);
        breachSheets(5.53+(fall-2.52)*1.57,quiet,true);
        hz=level
      }
      if(fall>5.18){
        seaLife(fall,yaw,pitch,quiet);
        reefs(fall,yaw,pitch,true);
        shoreBed(fall,yaw,pitch)
      }
      drifting(fall,yaw,pitch,quiet);
      return
    }
    landscape(t,h,clock,yaw,pitch);
    if(h<1.81){
      if(t<11.4){
        prepareSpray();
        // Keep contact and the rings on the water as the camera rises above the shore.
        hz=H*(.498+.182*s(0,3,t)+.053*s(4.25,6.3,t)+.068*s(4.9,6.1,t)*(1-s(8.84,10.7,t)))
      }
      if(t>=4.14&&t<12.11){
        c.save();c.globalAlpha=.49*s(4.14,5.67,t)*(1-s(10.26,12.11,t));
        c.fillStyle="#001334";c.fillRect(0,0,W,H);c.restore()
      }
      if(t<5.53||t>9.58)ripple(t,clock,1-s(4.79,5.53,t)+s(9.58,11.04,t));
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
        if(h<0&&bloomTime>=15.12)supernova(bloomTime,false);
        halo(bloomTime,h,clock,press,yaw,pitch,false);
        bouquetWings(bloomTime,h,clock,yaw,press,quiet,false);
        if(bloomTime>6&&h<1.15){
          c.save();c.globalCompositeOperation="lighter";
          haze(W*.5,H*.393,R*1.67,R*1.58,"#568fff",(1-s(.29,1.14,h))*s(7,10,bloomTime)*(.21+press*.39));
          c.restore();drawRose(bloomTime,h,clock,yaw,pitch,press)
        }
        halo(bloomTime,h,clock,press,yaw,pitch,true);orbit(bloomTime,h,clock,press,true);
        if(h<0&&bloomTime>=15.12)supernova(bloomTime,true);
        bouquetWings(bloomTime,h,clock,yaw,press,quiet,true)
      }
    }
    if(h>=1.81)ripple(t,clock);
    if(h>0)swim(h,clock,yaw,pitch,quiet)
  }
};



