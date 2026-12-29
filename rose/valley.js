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
 function canvas(ctx,h,clock,yaw,dip,width,height){
   const f=view(h,clock,yaw,dip,width/height);if(!f)return;
   const sx=1+period*f.left,sy=f.top*strip.height,w=f.w*period,r=f.h*strip.height;
   ctx.save();ctx.globalAlpha*=f.alpha;
   ctx.imageSmoothingEnabled=true;
   // Clip in screen space on an integral pixel. Both copies have a gutter.
   const edge=Math.min(width,Math.round((period+1-sx)*width/w));
   if(edge>0)ctx.drawImage(strip,sx,sy,w*edge/width,r,0,0,edge,height);
   if(edge<width)ctx.drawImage(strip,sx+w*edge/width-period,sy,w*(1-edge/width),r,edge,0,width-edge,height);
   ctx.restore();
 }
 function webgl(T,scene){
   const vars={pano:{value:null},rect:{value:new T.Vector4()},opacity:{value:0},scale:{value:new T.Vector2()}};
   const material=new T.ShaderMaterial({uniforms:vars,transparent:true,depthTest:false,depthWrite:false,
     vertexShader:`varying vec2 q;void main(){q=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`,
     fragmentShader:`varying vec2 q;uniform sampler2D pano;uniform vec4 rect;uniform vec2 scale;uniform float opacity;
     void main(){
       vec2 p=rect.xy+q*rect.zw;
       p.x=scale.x+fract(p.x)*scale.y;
       vec3 rgb=texture2D(pano,p).rgb;
       // Restore local contrast at phone magnification, without a full-frame blur pass.
       vec2 dx=vec2(scale.x,0.),dy=vec2(0.,.00096);
       vec3 adjacent=texture2D(pano,p+dx).rgb+texture2D(pano,p-dx).rgb
         +texture2D(pano,p+dy).rgb+texture2D(pano,p-dy).rgb;
       vec3 detail=clamp(rgb-.25*adjacent,vec3(-.112),vec3(.112));
       gl_FragColor=vec4(rgb+detail*(.56-.33*smoothstep(.13,.31,rect.z)),opacity);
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
     screen.visible=true;vars.opacity.value=f.alpha;
     vars.rect.value.set(f.left,f.top,f.w,f.h);
   }
 }
 return {prepare,canvas,webgl}
};
