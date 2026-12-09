((root)=>{
 'use strict';
 // One shared score drives the heart, travelling waves and double heartbeat.
 const beats=[2.65,3.75,4.77,5.70,6.54,7.29,7.96,8.55,9.07,9.53,9.94,10.30];
 const burst=10.85,skyStart=11.25,musicAt=14.80;
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
 function state(age,reduced=false){
  let pulse=0;for(const beat of beats){const d=age-beat;if(d>=0&&d<.5)pulse=Math.max(pulse,Math.exp(-Math.pow((d-.045)/.065,2))+.48*Math.exp(-Math.pow((d-.19)/.055,2)));}
  const contract=ease((age-10.5)/.32)*(1-ease((age-burst)/.10));
  return{age,morph:ease(age/2.65),pulse,waveAge:age-(beats.filter(b=>b<=age).at(-1)??1000),scale:1+pulse*(reduced?.025:.105)-contract*.13,
   burst:Math.max(0,age-burst),sky: ease((age-skyStart)/5.4),
   phase:age<2.65?'gathering':age<burst?'heartbeat':age<16.65?'falling-stars':'starry-sky'};
 }
 function effects(age,reduced=false){
  const lines=[];if(reduced)return lines;
  for(let n=0;n<beats.length;n++){
   const ageFromBeat=age-beats[n];if(ageFromBeat<0||ageFromBeat>1.85)continue;
   const radius=3.15+ageFromBeat*6.2,fade=Math.pow(1-ageFromBeat/1.85,2)*.48;
   for(let ring=0;ring<2;ring++)for(let i=0;i<180;i++)for(const k of [i,i+1]){
    const a=k/180*Math.PI*2,r=radius+ring*.18,y=.5+Math.sin(a*3+ageFromBeat*2)*.08;
    lines.push(Math.cos(a)*r,y+Math.sin(a)*r*.48,Math.sin(a)*r*.38,
     .98*fade,.37*fade,.61*fade);
   }
  }
  const falling=age-burst;
  if(falling>0&&falling<5.8)for(let i=0;i<230;i++){
   const u=(i*.61803398875)%1,v=(i*.41421356237)%1,a=u*Math.PI*2,r=.55+.45*Math.sqrt(v);
   const start=[3.04*Math.pow(Math.sin(a),3)*r,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.19*r+.45,Math.sin(i*2.4)*.65];
   const velocity=[start[0]*.8+Math.sin(i*3.7)*2,1+v*3,Math.cos(i*2.7)*5];
   const age=falling-v*.25;if(age<0)continue;
   for(let j=0;j<9;j++)for(const q of [j,j+1]){
    const t=Math.max(0,age-q*.018),fade=Math.pow(1-q/11,2)*(1-ease((falling-2.5)/3.1));
    lines.push(start[0]+velocity[0]*t,start[1]+velocity[1]*t-5.0*t*t,start[2]+velocity[2]*t,.97*fade,(.53+v*.26)*fade,(.70+v*.25)*fade);
   }
  }
  return lines;
 }
 function playBeat(context,destination,at,interval=1){
  const nodes=[];
  for(const [delay,volume] of [[0,.78],[Math.min(.145,interval*.30),.47]]){
   const start=at+delay,osc=context.createOscillator(),gain=context.createGain(),filter=context.createBiquadFilter();
   osc.type='sine';osc.frequency.setValueAtTime(64,start);osc.frequency.exponentialRampToValueAtTime(37,start+.14);
   filter.type='lowpass';filter.frequency.value=155;filter.Q.value=.7;
   gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.018);gain.gain.exponentialRampToValueAtTime(.0001,start+.23);
   osc.connect(filter);filter.connect(gain);gain.connect(destination);osc.start(start);osc.stop(start+.25);
   osc.onended=()=>{osc.disconnect();filter.disconnect();gain.disconnect();};nodes.push(osc);
  }
  return nodes;
 }
 const api={beats,burst,skyStart,musicAt,state,effects,playBeat};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WinterWish=api;
})(typeof window==='undefined'?{}:window);
