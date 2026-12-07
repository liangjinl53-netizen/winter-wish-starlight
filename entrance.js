((root)=>{
 'use strict';
 const M=root.Cinematic||require('./cinematic.js'),TAU=Math.PI*2;
 function treePoint(random){
  const h=1-Math.pow(random(),.57),tier=Math.min(8,Math.floor(h*9)),local=h*9-tier,a=random()*TAU;
  const radius=(1-tier/9)*3.18*(1-.43*local)*(.48+.52*Math.pow(random(),.20));
  const branch=Math.sin(a*17+tier*2.1),r=radius*(1+branch*.035);
  return[Math.cos(a)*r,-3.2+h*7.55+branch*.045+(random()-.5)*.10,Math.sin(a)*r];
 }
 function helix(h,strand=0){const a=h*TAU*3.5+strand*.075,r=(1-h)*3.31+.06;return[Math.sin(a)*r,-3.2+h*7.9,Math.cos(a)*r];}
 function transform(p,yaw,pitch){const c=Math.cos(yaw),s=Math.sin(yaw),x=p[0]*c+p[2]*s,z=p[2]*c-p[0]*s,cy=Math.cos(pitch),sy=Math.sin(pitch);return[x,p[1]*cy-z*sy,z*cy+p[1]*sy];}
 function effects(time,ambient,yaw,pitch,reduced=false){
  const lines=[],points=[];const line=(a,b,color)=>lines.push(...transform(a,yaw,pitch),...color,...transform(b,yaw,pitch),...color);
  const point=(p,color,size)=>points.push(...transform(p,yaw,pitch),...color,size);
  const lit=M.ease((time-.4)/.55);
  if(time<6.4&&!reduced){const tail=1-M.ease((time-4.8)/1.6);for(let j=1;j<110;j++){const a=M.starAt(Math.max(.55,time-j*.014)),b=M.starAt(Math.max(.55,time-(j+1)*.014)),f=Math.pow(1-j/110,1.6)*tail*lit;line(a,b,[f*.65,f*.27,f*.43]);}}
  const growth=reduced?1:M.ease((time-4.8)/5.5),ribbon=reduced?1:M.ease((time-4.8)/.7);
  for(let strand=0;strand<4;strand++)for(let i=0;i<360;i++){
   const h=i/360;if(h>growth)break;const p=helix(h,strand),q=helix(Math.min(growth,(i+1)/360),strand),f=ribbon*(.18+.075*strand)*(.7+.3*Math.sin(h*72+ambient*.65));line(p,q,[f,f*.47,f*.68]);
  }
  if(time>5.1){const floor=(reduced?1:M.ease((time-5.1)/1.4))*(1-M.ease((time-6.4)/5.2)*.72);for(let i=0;i<1400;i++){const seed=(i*.61803398875)%1,a=i*2.399963+ambient*.035,r=Math.sqrt(seed)*5.7;const pulse=.5+.5*Math.sin(i*5.7+ambient*.5),f=floor*(.12+.20*pulse);point([Math.cos(a)*r,-3.75+Math.sin(i)*.08,Math.sin(a)*r],[f,f*.53,f*.71],.65+pulse*.8);}}
  if(!reduced&&time>4.8&&time<13.5)for(let j=0;j<4;j++){
   const h=Math.max(0,growth-j*.06),p=helix(h,j),fade=M.ease((time-5)/.5)*(1-M.ease((time-11.2)/2.3));point(p,[fade*1.4,fade*.78,fade*1.10],4.5);
  }
  if(!reduced)for(const [start,center] of [[11.75,[-5.0,3.9,-2.2]],[12.6,[5.0,4.8,-3.0]]]){
   const age=time-start;if(age<0||age>3.1)continue;const fade=Math.pow(1-age/3.1,1.8)*M.ease(age/.18)*.72;
   for(let i=0;i<72;i++){const theta=i*2.399963,z=1-2*(i+.5)/72,r=Math.sqrt(1-z*z),v=[Math.cos(theta)*r,z,Math.sin(theta)*r];
    const head=center.map((c,k)=>c+v[k]*(.35+age*1.55)-(k===1?age*age*.32:0)),tail=center.map((c,k)=>c+v[k]*(.35+Math.max(0,age-.12)*1.55)-(k===1?age*age*.32:0));line(head,tail,[fade,fade*.52,fade*.73]);point(head,[fade,fade*.66,fade*.86],1.35);
   }
  }
  return{lines,points};
 }
 const api={treePoint,helix,transform,effects};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WinterEntrance=api;
})(typeof window==='undefined'?{}:window);
