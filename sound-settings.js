function channel(key,fallback){
 let volume=fallback;
 try{const stored=globalThis.localStorage?.getItem(key);if(stored!==null&&stored!==undefined&&Number.isFinite(Number(stored)))volume=Math.max(0,Math.min(1,Number(stored)));}catch{}
 const listeners=new Set();
 return {
  get:()=>volume,
  set(value){
   if(!Number.isFinite(Number(value)))return;
   volume=Math.max(0,Math.min(1,Number(value)));
   try{globalThis.localStorage?.setItem(key,String(volume));}catch{}
   for(const listener of listeners)listener(volume);
  },
  subscribe(listener){listeners.add(listener);listener(volume);return ()=>listeners.delete(listener);}
 };
}
const effects=channel('leafwindow-volume',1),narration=channel('leafwindow-narration-volume',1),music=channel('leafwindow-music-volume',.55);
export const getVolume=effects.get,setVolume=effects.set,subscribeVolume=effects.subscribe;
export const getNarrationVolume=narration.get,setNarrationVolume=narration.set,subscribeNarrationVolume=narration.subscribe;
export const getMusicVolume=music.get,setMusicVolume=music.set,subscribeMusicVolume=music.subscribe;
