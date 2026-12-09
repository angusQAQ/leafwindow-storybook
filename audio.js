import {subscribeNarrationVolume as subscribeVolume} from './sound-settings.js?v=storybook-20261209-11';
export class VoicePlayer{
 constructor(onMissing){this.audio=new Audio();this.audio.preload='metadata';subscribeVolume(value=>{this.audio.volume=value});this.manifest={};this.onMissing=onMissing;this.token=0;}
 async init(){try{this.manifest=await (await fetch('audio/manifest.json',{cache:'no-store'})).json()}catch{}return this;}
 stop(){this.token++;this.audio.pause();this.audio.onended=null;this.audio.onerror=null;this.cancelSeek?.();}
 async metadata(){
  if(this.audio.readyState>=1)return true;
  return new Promise(resolve=>{
   const finish=ok=>{clearTimeout(timer);this.audio.removeEventListener('loadedmetadata',loaded);this.audio.removeEventListener('error',failed);this.cancelSeek=null;resolve(ok)};
   const loaded=()=>finish(true),failed=()=>finish(false);
   const timer=setTimeout(failed,10000);this.cancelSeek=failed;
   this.audio.addEventListener('loadedmetadata',loaded,{once:true});this.audio.addEventListener('error',failed,{once:true});
  });
 }
 async play(id,done,offset=0){
  this.stop();const entry=this.manifest[id];if(!entry){this.onMissing('missing');return false;}
  const token=this.token;this.audio.src=entry.file;
  this.audio.onended=()=>{if(token===this.token)done?.()};
  this.audio.onerror=()=>{if(token===this.token)this.onMissing('error')};
  try{
   if(offset>0&&!(await this.metadata()))return false;
   if(token!==this.token)return false;
   this.audio.currentTime=offset;await this.audio.play();return token===this.token;
  }catch(error){if(token===this.token)this.onMissing(error.name==='NotAllowedError'?'blocked':'error');return false;}
 }
 pause(){this.audio.pause()}
 async resume(){try{await this.audio.play();return true}catch{return false}}
 get duration(){return this.audio.duration;}
 get time(){return this.audio.currentTime||0}
 get playing(){return !this.audio.paused}
}
