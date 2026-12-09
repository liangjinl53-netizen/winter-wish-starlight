((root)=>{
 'use strict';
 function decode(buffer,options={}){
  const bytes=new Uint8Array(buffer);let at=0,line='';
  function readLine(){let text='';while(at<bytes.length){const c=bytes[at++];if(c===10)break;text+=String.fromCharCode(c);}return text.replace(/\r$/,'');}
  if(!readLine().startsWith('#?'))throw Error('Invalid HDR panorama');
  while(at<bytes.length){line=readLine();if(/^-Y /.test(line))break;}
  const size=/^-Y (\d+) \+X (\d+)/.exec(line);if(!size)throw Error('Unsupported panorama orientation');
  const height=+size[1],width=+size[2];if(width>8192||height>4096)throw Error('Panorama is too large');
  const data=new Uint8Array(width*height*4),scan=new Uint8Array(width*4);
  for(let y=0;y<height;y++){
   if(bytes[at++]!==2||bytes[at++]!==2)throw Error('Unsupported HDR scanline');
   if(((bytes[at++]<<8)|bytes[at++])!==width)throw Error('Invalid HDR scanline width');
   for(let c=0;c<4;c++){let x=0;while(x<width){const count=bytes[at++];if(!count)throw Error('Invalid HDR run');if(count>128){const value=bytes[at++],end=x+count-128;if(end>width)throw Error('Invalid HDR run length');while(x<end)scan[c*width+x++]=value;}else{if(x+count>width)throw Error('Invalid HDR literal length');for(let n=0;n<count;n++)scan[c*width+x++]=bytes[at++];}}}
   for(let x=0;x<width;x++){const k=(y*width+x)*4,exposure=scan[3*width+x]?Math.pow(2,scan[3*width+x]-128)/256*(options.exposure??.72):0;for(let c=0;c<3;c++){const linear=scan[c*width+x]*exposure;data[k+c]=Math.round(Math.pow(linear/(1+linear),1/2.2)*255);}data[k+3]=255;}
  }
  if(options.mask===false)return{width,height,data};
  // A continuous skyline mask keeps snow-capped mountains solid beneath the aurora.
  const count=width*height,sky=new Uint8Array(count),land=new Uint8Array(count),candidate=new Uint8Array(count),queue=new Int32Array(count);
  for(let y=0;y<height*.49;y++)for(let x=0;x<width;x++){const i=y*width+x,k=i*4,r=data[k],g=data[k+1],b=data[k+2],sun=x/width>.53&&x/width<.65&&y/height<.44;candidate[i]=(y<height*.14||(b-r>Math.max(10,(b+r)*.080)&&b>g*1.015)||(sun&&r+g+b>430)||(y<height*.36&&r+g+b>370))?1:0;}
  function flood(mask,pass,seeds){let head=0,tail=0;for(const i of seeds)if(!mask[i]){mask[i]=1;queue[tail++]=i;}while(head<tail){const i=queue[head++],x=i%width;for(const next of [i<width?i:i-width,i>=count-width?i:i+width,x?i-1:i+width-1,x<width-1?i+1:i-width+1])if(!mask[next]&&pass(next)){mask[next]=1;queue[tail++]=next;}}}
  flood(sky,i=>candidate[i],Array.from({length:width},(_,x)=>x));
  flood(land,i=>!sky[i],Array.from({length:width},(_,x)=>(height-1)*width+x));
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*width+x;let alpha=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)alpha+=candidate[Math.max(0,Math.min(height-1,y+dy))*width+(x+dx+width)%width]||!land[Math.max(0,Math.min(height-1,y+dy))*width+(x+dx+width)%width]?1:0;data[i*4+3]=Math.round(alpha/9*255);}
  return{width,height,data};
 }
 function decodeAsync(buffer,options={}){
  if(typeof Worker==='undefined')return Promise.resolve(decode(buffer,options));
  return new Promise((resolve,reject)=>{const worker=new Worker('environment-worker.js?v=15'),timer=setTimeout(()=>{worker.terminate();reject(Error('Panorama decoding timed out'));},20000);worker.onmessage=({data})=>{clearTimeout(timer);worker.terminate();data.error?reject(Error(data.error)):resolve(data.image);};worker.onerror=()=>{clearTimeout(timer);worker.terminate();reject(Error('Panorama decoder unavailable'));};worker.postMessage({buffer,options},[buffer]);});
 }
 async function load(gl,canvas,texture){
  const response=await fetch('alpine-lake-original-2k.hdr');if(!response.ok)throw Error('Snow panorama unavailable');
  const image=await decodeAsync(await response.arrayBuffer());gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,image.width,image.height,0,gl.RGBA,gl.UNSIGNED_BYTE,image.data);canvas.dataset.environment='photographic-alpine-snow-mountains';return image;
 }
 async function loadStars(gl,canvas,texture){
  const response=await fetch('starfield-original-2k.hdr');if(!response.ok)throw Error('Star panorama unavailable');const image=await decodeAsync(await response.arrayBuffer(),{mask:false,exposure:1.});gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,image.width,image.height,0,gl.RGBA,gl.UNSIGNED_BYTE,image.data);gl.activeTexture(gl.TEXTURE0);canvas.dataset.starfield='photographed-milky-way';
 }
 const api={decode,load,loadStars};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WinterEnvironment=api;
})(typeof window==='undefined'?(typeof self==='undefined'?{}:self):window);
