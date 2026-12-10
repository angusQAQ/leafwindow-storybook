// Keep every entry point locked until the first 3D frame has been drawn.
export async function loadBook({load,root,areas,cover,message,retry,timeoutMs=30000}){
 root.hidden=false;
 root.setAttribute('aria-busy','true');
 cover.disabled=true;
 for(const area of areas)area.inert=true;
 retry.hidden=true;
 message.textContent='正在準備故事書，請稍候…';
 let timer,active=true;
 try{
  await Promise.race([load(text=>{if(active)message.textContent=text}),new Promise((resolve,reject)=>{timer=setTimeout(()=>reject(new Error('Startup timed out')),timeoutMs)})]);
  root.setAttribute('aria-busy','false');
  root.hidden=true;
  cover.disabled=false;
  for(const area of areas)area.inert=false;
  return true;
 }catch(error){
  console.error(error);
  root.setAttribute('aria-busy','false');
  message.textContent=/WebGL|context/i.test(error.message)?'這個瀏覽器未能啟用 WebGL 立體畫面。請使用支援 WebGL 的瀏覽器，再重新載入。':'故事書未能載入。請檢查網絡後，再按「重新載入」。';
  retry.hidden=false;
  return false;
 }finally{active=false;clearTimeout(timer)}
}
