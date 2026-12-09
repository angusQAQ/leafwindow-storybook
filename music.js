import {getMusicVolume as getVolume,subscribeMusicVolume as subscribeVolume} from './sound-settings.js?v=storybook-20261209-12';
const preference='leafwindow-music-enabled';
export class BackgroundMusic{
 constructor(narration,onError=()=>{}){
  this.audio=new Audio();this.audio.loop=true;this.audio.preload='none';
  this.enabled=true;this.started=false;this.ducked=false;this.onError=onError;
  try{this.enabled=globalThis.localStorage?.getItem(preference)!=='false';}catch{}
  subscribeVolume(()=>this.updateLevel());
  narration.addEventListener('playing',()=>{this.ducked=true;this.updateLevel(true)});
  for(const event of ['pause','ended','emptied','error'])narration.addEventListener(event,()=>{this.ducked=false;this.updateLevel(true)});
  globalThis.document?.addEventListener('visibilitychange',()=>{
   if(document.hidden)this.audio.pause();else if(this.started&&this.enabled)void this.play();
  });
 }
 updateLevel(smooth=false){
  if(this.fade&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(this.fade);
  const target=getVolume()*(this.ducked?.035:.12);
  if(!smooth||typeof requestAnimationFrame!=='function'){this.audio.volume=target;return;}
  const from=this.audio.volume,start=performance.now();
  const frame=now=>{const p=Math.min(1,(now-start)/450);this.audio.volume=from+(target-from)*p;if(p<1)this.fade=requestAnimationFrame(frame);};
  this.fade=requestAnimationFrame(frame);
 }
 async play(){
  if(!this.enabled||globalThis.document?.hidden)return false;
  this.audio.src||='audio/music/gentle-baby-sleep-lullaby-dream.mp3';
  try{await this.audio.play();return true;}catch(error){if(this.enabled&&!globalThis.document?.hidden&&error.name!=='AbortError')this.onError();return false;}
 }
 start(){this.started=true;if(this.enabled&&this.audio.paused)void this.play();}
 toggle(){
  this.enabled=!this.enabled;
  try{globalThis.localStorage?.setItem(preference,String(this.enabled));}catch{}
  if(this.enabled){this.started=true;void this.play();}else this.audio.pause();
  return this.enabled;
 }
 get playing(){return !this.audio.paused;}
}
