import {getVolume,subscribeVolume} from './sound-settings.js?v=storybook-20261209-10';
// Pixabay foley is loaded on the planting page; local synthesis is a fallback.
export function createGardenSounds(){
 let context,master;
 subscribeVolume(value=>{if(master)master.gain.value=.58*value});
 const active=new Set(),buffers=new Map();let loading;
 function unlock(){
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Context)return;
  try{if(!context){context=new Context();master=context.createGain();master.gain.value=.58*getVolume();master.connect(context.destination);}if(context.state==='suspended')context.resume().catch(()=>{});}catch{}
 }
 function stop(){for(const source of active){try{source.stop()}catch{}}active.clear();}
 function preload(){
  unlock();if(!context)return Promise.resolve();
  return loading??=Promise.all(['soil','seed','fertilizer','water'].map(async key=>{
   try{
    const response=await fetch(`audio/effects/${key}.mp3`);if(!response.ok)throw new Error('Audio unavailable');
    const decoded=await context.decodeAudioData(await response.arrayBuffer());
    let sum=0,peak=0,count=0;
    for(let channel=0;channel<decoded.numberOfChannels;channel++)for(const value of decoded.getChannelData(channel)){sum+=value*value;peak=Math.max(peak,Math.abs(value));count++;}
    const rms=Math.sqrt(sum/count),level=rms>0?Math.min(.06/rms,.6/peak):1;
    for(let channel=0;channel<decoded.numberOfChannels;channel++){const samples=decoded.getChannelData(channel);for(let i=0;i<samples.length;i++)samples[i]*=level;}
    buffers.set(key,decoded);
   }catch{}
  }));
 }
 function buffer(key){
  if(buffers.has(key))return buffers.get(key);
  const duration={soil:.92,seed:.24,fertilizer:.72,water:1.03,sun:.68}[key];
  if(!duration)return;
  const out=context.createBuffer(1,Math.ceil(context.sampleRate*duration),context.sampleRate);
  const data=out.getChannelData(0);let seed=173,low=0,previous=0;
  for(let i=0;i<data.length;i++){
   const t=i/context.sampleRate,p=t/duration;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const noise=seed/2147483648-1;low+=.07*(noise-low);
   const envelope=Math.min(1,t/.025,(duration-t)/.06);
   let value=0;
   if(key==='soil')value=(.58*low+.12*noise)*(.35+.65*Math.pow(Math.sin(t*73),4));
   if(key==='fertilizer')value=(.23*noise+.21*low)*Math.pow(Math.max(0,Math.sin(t*94)),8);
   if(key==='water')value=.52*low+.07*(noise-previous)+.045*Math.sin(2*Math.PI*(430*t+5*Math.sin(t*22)));
   if(key==='seed')value=(.4*low+.1*Math.sin(2*Math.PI*170*t))*Math.exp(-p*8);
   if(key==='sun')value=.06*(Math.sin(2*Math.PI*659.25*t)+.5*Math.sin(2*Math.PI*987.77*t))*Math.sin(Math.PI*p);
   data[i]=value*envelope;previous=noise;
  }
  buffers.set(key,out);return out;
 }
 function play(key,reduced=false){
  stop();unlock();if(!context||globalThis.document?.hidden)return;
  try{
   const clip=buffer(key);if(!clip)return;
   const source=context.createBufferSource(),gain=context.createGain();
   source.buffer=clip;gain.gain.value=.58;
   gain.gain.value=1;source.connect(gain).connect(master);active.add(source);
   source.onended=()=>{active.delete(source);source.disconnect();gain.disconnect()};
   const delay=reduced?0:key==='seed'?.84:key==='sun'?0:.36;
   const start=context.currentTime+delay,end=start+clip.duration;
   gain.gain.setValueAtTime(0,start);
   gain.gain.linearRampToValueAtTime(1,start+.015);
   gain.gain.setValueAtTime(1,Math.max(start+.015,end-.04));
   gain.gain.linearRampToValueAtTime(0,end);
   source.start(start);
  }catch{}
 }
 return {unlock,preload,play,stop};
}
