// A continuous cylindrical view. Both renderers share the same angular crop
// and use both source images at their own aspect ratios.
window.roseValley=function(){
 const tau=2*Math.PI,wrap=x=>x-Math.floor(x),clamp=x=>Math.min(1,Math.max(0,x));
 const ramp=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
 let strip,loading,frontWidth,period,high,sky,texture;
 function sheet(w,h){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   return c.getContext('2d')
 }
 function read(name){
   return new Promise(resolve=>{
     const img=new Image();
     img.decoding='async';img.onload=()=>resolve(img);img.onerror=()=>resolve(null);
     img.src=(window.ROSE_TEXTURES||{})[name]||name+'.png'
   });
 }
 function stitch(front,back){
   if(!front)return;
   const rear=back||front;
   high=Math.max(front.naturalHeight,rear.naturalHeight);
   sky=Math.round(high*.44);
   const width=img=>2*Math.round(high*.5*img.naturalWidth/img.naturalHeight);
   frontWidth=width(front);
   const bw=width(rear), overlap=back?40:0;
   period=frontWidth+bw-2*overlap;
   // The one-pixel gutters preserve bilinear filtering when crossing north.
   const c=sheet(period+2,high+sky),x=1+(period-frontWidth)/2;
   c.imageSmoothingQuality='high';
   if(!back){c.translate(period+2,0);c.scale(-1,1)}
   c.drawImage(rear,1-bw/2,sky,bw,high);
   c.drawImage(rear,1+period-bw/2,sky,bw,high);
   if(!back)c.setTransform(1,0,0,1,0,0);
   if(overlap){
     const a=sheet(frontWidth,high);
     a.imageSmoothingQuality='high';
     a.drawImage(front,0,0,frontWidth,high);
     a.globalCompositeOperation='destination-in';
     const g=a.createLinearGradient(0,0,frontWidth,0),t=overlap/frontWidth;
     for(let i=0;i<=8;i++){
       const v=i/8,col='rgba(0,0,0,'+ramp(0,1,v)+')';
       g.addColorStop(t*v,col);g.addColorStop(1-t*v,col);
     }
     a.fillStyle=g;a.fillRect(0,0,frontWidth,high);
     c.drawImage(a.canvas,x,sky);a.canvas.width=1
   }else c.drawImage(front,x,sky,frontWidth,high);
   // Leave room above the horizon for portrait displays and looking up.
   // Sample the ambient sky just above each longitude and let it fade into stars.
   const line=sheet(56,1),bands=sheet(58,1);
   line.imageSmoothingQuality='high';
   line.drawImage(c.canvas,1,sky,period,27,0,0,56,1);
   bands.drawImage(line.canvas,1,0);
   bands.drawImage(line.canvas,55,0,1,1,0,0,1,1);
   bands.drawImage(line.canvas,0,0,1,1,57,0,1,1);
   const horizon=sheet(period+2,sky+51);
   horizon.drawImage(bands.canvas,1-1/period*56,0,56+2/period*56,1,0,0,period+2,sky+51);
   const night=horizon.createLinearGradient(0,sky,0,0);
   night.addColorStop(0,'rgba(8,11,41,0)');
   night.addColorStop(.5,'rgba(8,11,41,.66)');
   night.addColorStop(1,'#04081c');
   horizon.fillStyle=night;horizon.fillRect(0,0,period+2,sky);
   let seed=88596;
   const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   for(let i=0;i<27400;i++){
      const x=random()*period+1,y=random()*(sky+51),r=.21+random()**6*1.9;
      horizon.globalAlpha=(.12+.43*random())*(.58+.62*y/sky);
      horizon.fillStyle=i%7?'#ceddff':'#ffd7c1';
      horizon.fillRect(x,y,r,r);
   }
   // Softly dissolve between the extended atmosphere and the native sky.
   horizon.globalAlpha=1;
   const join=horizon.createLinearGradient(0,sky,0,sky+50);
   join.addColorStop(0,'#000');join.addColorStop(.22,'rgba(0,0,0,.88)');join.addColorStop(1,'rgba(0,0,0,0)');
   horizon.globalCompositeOperation='destination-in';horizon.fillStyle=join;
   horizon.fillRect(0,0,period+2,sky+51);
   c.drawImage(horizon.canvas,0,0);
   horizon.canvas.width=1;
   if(texture)texture.dispose();
   texture=null;strip=c.canvas;
 }
 function prepare(){
   if(loading)return loading;
   const back=read('ridge');
   loading=read('valley').then(async front=>{
     if(!front){front=await back;if(!front)return false;stitch(front,null);return true}
     let done=false;
     const timer=setTimeout(()=>{if(!done)stitch(front,null)},700);
     const rear=await back;done=true;clearTimeout(timer);
     if(rear||!strip)stitch(front,rear);
     return !!strip
   });
   return loading
 }
 function view(h,clock,yaw,dip,aspect){
   if(h>4.9&&!loading)prepare();
   if(!strip||h<=6)return;
   const alpha=ramp(6,8.5,h),land=ramp(6,10.15,h),aim=ramp(7.8,10.15,h);
   const tall=1-ramp(.56,1.58,aspect);
   const fit=Math.min(1+.145*tall,frontWidth*.974/(high*aspect));
   const dy=Math.min(.35,Math.max(-.35,dip))*aim;
   const spanY=fit*(.68+.32*land)*(1-.21*ramp(0,.35,-dy));
   const spanX=spanY*aspect*high/period;
   const y0=(1-fit)*(fit>1?1:.46);
   const top=Math.min(1-spanY,Math.max(-sky/high,
     (.385*(1-land)+(y0+fit*.5)*land)-spanY*.5-dy*.72));
   const center=.5+(.048*(1-land)+.012*tall*land)*frontWidth/period;
   return {alpha,left:wrap(center+yaw/tau*aim-spanX*.5),top:(sky+top*high)/strip.height,
     w:spanX,h:spanY*high/strip.height}
 }
 // A small, moving illumination pass shared by WebGL and the Canvas fallback.
 // The photographic layer is sampled separately at full detail. Every light
 // lives in cylindrical coordinates, so a spin never restarts the wind.
 const frontSky=[.184,.15,.202,.202,.229,.243,.233,.251,.278,.293,.289,.279,.231,.249,.212,.229,.193];
 const backSky=[.177,.142,.196,.219,.214,.232,.254,.269,.234,.186,.223,.236,.219,.181,.226,.249,.252,.219,.197,.171,.211,.191,.173];
 const {sin,cos,abs,min,max}=Math;
 function crest(row,x){
   const u=clamp(x)*(row.length-1),a=Math.min(row.length-2,Math.floor(u));
   return row[a]+(row[a+1]-row[a])*(u-a)
 }
 function fog(v){const q=1+v*v;return 1/(q*q)}
 let pool,frame,shine,lastW,lastH;
 function atmosphere(f,t){
   const aspect=f.w*period/(f.h*strip.height),w=aspect>1?354:183,r=aspect>1?175:272;
   if(!frame||w!==lastW||r!==lastH){
     pool=sheet(w,r);frame=pool.createImageData(w,r);
     if(shine)shine.dispose();shine=null;lastW=w;lastH=r
   }
   const d=frame.data,step=w*4,left=f.left,top=(f.top*strip.height-sky)/high,dy=f.h*strip.height/high/r;
   const fw=frontWidth/period,reach=frontWidth/period*.5-.005;
   for(let col=0;col<w;col++){
     const u=wrap(left+f.w*(col+.5)/w)-.5,a=tau*u,x=.5+u/fw;
     const ridge=abs(u)<reach?crest(frontSky,x):crest(backSky,wrap(u-reach)/(1-2*reach));
     // Two asynchronous curtains. Individual rays rake the snow line with
     // subtly different phases, lighting the sky behind the silhouetted peaks.
     const fold=8*a-.54*t+.65*sin(3*a-.33*t);
     const sweep=.096+.091*sin(fold)+.026*sin(21*a+.41*t)+.009*cos(39*a-.68*t);
     const higher=-.048+.085*sin(5*a+.44*t-.8)+.021*sin(13*a-.62*t);
     const teal=.5+.5*sin(4*a-.47*t+.86*sin(8*a+.48*t));
     const scatter=sin(39*a-1.2*t)+.6*cos(57*a+.68*t);
     const ray=.48+.17*sin(61*a-.95*t+scatter)+.14*sin(167*a-1.62*t)+.1*cos(219*a-2.72*t+scatter);
     const drape=(.52+.48*cos(10*a-.5*t))*ray;
     const veil=.38+.26*sin(9*a+.63*t)+.11*sin(107*a-.7*t);
     const red=241-177*teal,green=86+165*teal;
     // Valley mist drifts in long banks at a lower altitude.
     const bank=.304+.023*sin(7*a+1.22*t)+.009*sin(15*a-.8*t);
     const mist=.144+.079*sin(11*a-.91*t)+.049*sin(22*a-.47*t);
     const lake=abs(x-.57);
     const shineX=.564+.018*sin(.75*t);
     const streak=fog((x-shineX)*65);
     const phase=15*a-1.38*t+.53*sin(6*a-1.03*t);
     const wake=48*a-2.17*t;
     const A=cos(phase),B=sin(phase),flame=.7+.3*cos(wake);
     let windX=cos(.42*sin(wake)),windY=sin(.42*sin(wake));
     const ca=cos(dy*21),sa=sin(dy*21);
     for(let j=col*4,y=top+.5*dy;j<d.length;j+=step,y+=dy){
       let R=0,G=0,B=0,alpha=0;
       if(y<ridge){
         const h=sweep-y,k=h>0?h*6:-h*43;
         const glint=fog(h*68)*.25;
         const lower=(1/(1+k*k)+glint)*(.148+drape);
         const z=higher-y,highLight=veil*.48*fog(z*(z>0?5:32));
         const mask=ramp(0,.055,ridge-y);
         alpha=mask*(lower+highLight);
         const tint=highLight/(.001+lower+highLight);
         R=red+(136-red)*tint;G=green+(154-green)*tint;B=222+31*tint;
       }else if(y<.43){
         alpha=mist*fog((y-bank)*26)+.054*fog((y-ridge-.091)*39);
         R=255;G=173;B=207;
         if(lake<.094&&y>.36&&y<.429){
           const wv=ramp(.366,.392,y)*(1-ramp(.396,.426,y))*(1-ramp(.04,.084,lake));
           const wave=.5+.5*sin(413*y-.83*sin(107*a+17*y-.92*t)+3.67*t);
           alpha+=wv*(.02+.27*streak+.37*wave**6);
           G+=wv*54;B-=wv*58
         }
       }else{
         // Rolling light and shade travels across the flower beds. The
         // nearest petals respond a little later than the distant hillside.
         const z=y-.43;
         const front=fog((z-.18-.044*B)*19);
         const wind=A*windX-B*windY;
         const next=windX*ca-windY*sa;
         windY=windY*ca+windX*sa;
         windX=next;
         const glow=max(0,wind);
         const shade=max(0,-wind);
         alpha=ramp(0,.059,z)*(.154*shade+.167*flame*glow*glow*glow+.071*front);
         R=24+220*glow;G=12+110*glow;B=52+72*glow;
       }
       d[j]=R;d[j+1]=G;d[j+2]=B;d[j+3]=255*min(.78,alpha);
     }
   }
   return frame
 }
 function canvas(ctx,h,clock,yaw,dip,width,height){
   const f=view(h,clock,yaw,dip,width/height);if(!f)return;
   const sx=1+period*f.left,sy=f.top*strip.height,w=f.w*period,r=f.h*strip.height;
   ctx.save();ctx.globalAlpha*=f.alpha;
   ctx.imageSmoothingEnabled=true;
   // Clip in screen space on an integral pixel. Both copies have a gutter.
   const edge=Math.min(width,Math.round((period+1-sx)*width/w));
   if(edge>0)ctx.drawImage(strip,sx,sy,w*edge/width,r,0,0,edge,height);
   if(edge<width)ctx.drawImage(strip,sx+w*edge/width-period,sy,w*(1-edge/width),r,edge,0,width-edge,height);
   const light=atmosphere(f,clock);
   pool.putImageData(light,0,0);ctx.drawImage(pool.canvas,0,0,width,height);
   ctx.restore();
 }
 function webgl(T,scene){
   const vars={wind:{value:null},time:{value:0},pano:{value:null},rect:{value:new T.Vector4()},opacity:{value:0},scale:{value:new T.Vector2()}};
   const material=new T.ShaderMaterial({uniforms:vars,transparent:true,depthTest:false,depthWrite:false,
     vertexShader:`varying vec2 q;void main(){q=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`,
     fragmentShader:`varying vec2 q;uniform sampler2D pano,wind;uniform float time;uniform vec4 rect;uniform vec2 scale;uniform float opacity;
     void main(){
       vec2 p=rect.xy+q*rect.zw;
       p.x=scale.x+fract(p.x)*scale.y;
       vec3 rgb=texture2D(pano,p).rgb;
       // Restore local contrast at phone magnification, without a full-frame blur pass.
       vec2 dx=vec2(scale.x,0.),dy=vec2(0.,.00096);
       vec3 adjacent=texture2D(pano,p+dx).rgb+texture2D(pano,p-dx).rgb
         +texture2D(pano,p+dy).rgb+texture2D(pano,p-dy).rgb;
       vec3 detail=clamp(rgb-.25*adjacent,vec3(-.112),vec3(.112));
       vec4 beam=texture2D(wind,q);
       vec3 base=rgb+detail*(.56-.33*smoothstep(.13,.31,rect.z));
       vec3 shadow=base*(1.-.97*beam.a);
       vec3 radiance=base*(1.-.31*beam.a)+beam.a*beam.rgb*(1.-.61*base);
       float lum=dot(beam.rgb,vec3(.3,.5,.2));
       vec3 lit=mix(shadow,radiance,smoothstep(.16,.55,lum));
       float garden=smoothstep(.60,.68,p.y);
       float dew=max(0.,base.r-.25)*(base.g+.18);
       lit+=vec3(.64,.54,.33)*garden*dew*max(0.,beam.r-.4)*beam.a*5.;
       // A moving band of fine specular ripples is confined to the lake.
       vec2 pool=(p-vec2(.5266,.58))*vec2(35.,63.);
       if(dot(pool,pool)<1.){
         float wave=sin(pool.y*27.-3.9*time+.64*sin(19.*pool.x+2.4*time));
         float caustic=pow(.5+.5*wave,8.)*(1.-dot(pool,pool));
         float reflection=smoothstep(.38,.83,rgb.r)*(.52+.48*cos(pool.x*16.-1.17*time+wave));
         lit+=vec3(.31,.24,.13)*caustic*reflection;
       }
       gl_FragColor=vec4(lit,opacity);
     }`});
   const screen=new T.Mesh(new T.PlaneGeometry(2,2),material);
   screen.renderOrder=-15;screen.frustumCulled=false;screen.visible=false;scene.add(screen);
   return (h,clock,yaw,dip,aspect)=>{
     const f=view(h,clock,yaw,dip,aspect);
     if(!f){screen.visible=false;return}
     if(!texture){
       texture=new T.CanvasTexture(strip);texture.flipY=false;texture.generateMipmaps=false;
       texture.minFilter=texture.magFilter=T.LinearFilter;
       vars.scale.value.set(1/strip.width,period/strip.width);
       vars.pano.value=texture;
     }
     const light=atmosphere(f,clock);
     if(!shine){
       shine=new T.DataTexture(light.data,light.width,light.height);
       shine.minFilter=shine.magFilter=T.LinearFilter;vars.wind.value=shine;
     }
     shine.needsUpdate=true;vars.time.value=clock;
     screen.visible=true;vars.opacity.value=f.alpha;
     vars.rect.value.set(f.left,f.top,f.w,f.h);
   }
 }
 return {prepare,canvas,webgl}
};
