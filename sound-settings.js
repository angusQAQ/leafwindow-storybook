const key='leafwindow-volume';
let volume=1;
try{const stored=globalThis.localStorage?.getItem(key);if(stored!==null&&stored!==undefined&&Number.isFinite(Number(stored)))volume=Math.max(0,Math.min(1,Number(stored)));}catch{}
const listeners=new Set();
export const getVolume=()=>volume;
export function setVolume(value){
 if(!Number.isFinite(Number(value)))return;
 volume=Math.max(0,Math.min(1,Number(value)));
 try{globalThis.localStorage?.setItem(key,String(volume));}catch{}
 for(const listener of listeners)listener(volume);
}
export function subscribeVolume(listener){listeners.add(listener);listener(volume);return ()=>listeners.delete(listener);}
