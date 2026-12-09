// Short synthesized cues, independent of the narration audio.
function makeSound(context) {
 const duration=.42;
 const rate=context.sampleRate;
 const buffer=context.createBuffer(1,Math.ceil(rate*duration),rate);
 const samples=buffer.getChannelData(0);
 let seed=1729, smooth=0, grain=0;
 const pulse=(time,centre,width)=>Math.exp(-Math.pow((time-centre)/width,2));
 for(let i=0;i<samples.length;i++){
  const time=i/rate;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/2147483648-1;
  smooth+=.10*(noise-smooth);
  grain+=.21*(noise-grain);
  const texture=grain-smooth;
  const fade=Math.min(1,time/.007,(duration-time)/.025);
  const sweep=pulse(time,.116,.073)+.48*pulse(time,.266,.044);
  const flutter=.79+.15*Math.sin(time*193)+.06*Math.sin(time*413);
  samples[i]=fade*(.48*texture*sweep*flutter+.14*smooth*pulse(time,.31,.022));
 }
 return buffer;
}

export function makePaperSound() {
 const AudioContext=window.AudioContext||window.webkitAudioContext;
 let context;
 let sound;

 function unlock(){
  if(!AudioContext)return;
  try{
   context??=new AudioContext();
   if(context.state!=='running')context.resume().catch(()=>{});
  }catch{
   // Reading still works when sound output is unavailable.
  }
 }

 function play(delay=0){
  unlock();
  if(!context||document.hidden)return;
  try{
   sound??=makeSound(context);
   const source=context.createBufferSource();
   source.buffer=sound;
   const level=context.createGain();
   level.gain.value=.29;
   source.connect(level).connect(context.destination);
   source.onended=()=>{source.disconnect();level.disconnect()};
   source.start(context.currentTime+delay);
  }catch{
   // Keep the interaction available independently of the audio device.
  }
 }

 return {unlock,play};
}
