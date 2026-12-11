// Keep every entry point locked until the first 3D frame has been drawn.
export async function loadBook({load,root,areas,cover,message,retry}){
 root.hidden=false;
 root.setAttribute('aria-busy','true');
 cover.disabled=true;
 for(const area of areas)area.inert=true;
 retry.hidden=true;
 message.textContent='正在準備故事書，請稍候…';
 try{
  await load(text=>{message.textContent=text});
  root.setAttribute('aria-busy','false');
  root.hidden=true;
  cover.disabled=false;
  for(const area of areas)area.inert=false;
  return true;
 }catch(error){
  console.error(error);
  root.setAttribute('aria-busy','false');
  message.textContent='故事書未能載入。請檢查網絡後，再按「重新載入」。';
  retry.hidden=false;
  return false;
 }
}
