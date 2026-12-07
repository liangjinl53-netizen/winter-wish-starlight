((root)=>{
  'use strict';
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10);};
  const mix=(a,b,t)=>a+(b-a)*t;
  const vector=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  function starAt(time){
    const flight=ease((time-.55)/4.25),rise=ease((time-4.8)/5.5);
    const angle=rise*Math.PI*2*3.5,radius=3.25*(1-rise);
    const flying=[Math.sin(flight*Math.PI*2)*.65*(1-flight),mix(.15,-3.2,flight),mix(28,3.25,flight)];
    return time<4.8?flying:[Math.sin(angle)*radius,mix(-3.2,4.7,rise),Math.cos(angle)*radius];
  }
  function shot(time,mobile=false,reduced=false,short=false){
    const star=starAt(time);
    const pull=ease((time-4.8)/4.22),settle=ease((time-9.02)/3.18);
    const distance=mobile?(short?20.5:16.8):12.7,aim=mobile?(short?-.1:.1):.55;
    const eye=vector([star[0],star[1]-.42,star[2]+2.65],[3.4,7.8,distance+2.3],pull);
    eye[0]=mix(eye[0],0,settle);eye[1]=mix(eye[1],2.7,settle);eye[2]=mix(eye[2],distance,settle);
    const target=vector(star,[0,aim,0],ease((time-5.5)/4.8));
    if(reduced)return{star:[0,4.7,0],eye:[0,2.7,distance],target:[0,aim,0],offset:mobile?0:.37,ui:1,pull:1,visible:1,formation:1};
    return{star,eye,target,offset:(mobile?0:.37)*ease((time-10.3)/3.5),
      ui:ease((time-13.6)/2.4),pull,visible:ease((time-.30)/.65),formation:ease((time-6.15)/6.05)};
  }
  const normalize=v=>{const l=Math.hypot(...v)||1;return v.map(n=>n/l);};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  function basis(eye,target){const forward=normalize(target.map((v,i)=>v-eye[i]));const right=normalize(cross(forward,[0,1,0]));return{forward,right,up:cross(right,forward)};}
  function project(point,eye,target,w,h,offset=0,lens=1/Math.tan(Math.PI/6)){const b=basis(eye,target),v=point.map((n,i)=>n-eye[i]),z=dot(v,b.forward),f=lens;return{x:w*(.5+.5*(dot(v,b.right)*f/(z*w/h)+offset)),y:h*(.5-.5*dot(v,b.up)*f/z),z};}
  const api={clamp,ease,mix,vector,shot,starAt,basis,project,normalize};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Cinematic=api;
})(typeof window==='undefined'?{}:window);
