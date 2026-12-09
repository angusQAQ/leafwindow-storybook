import {getVolume,setVolume,subscribeVolume,getNarrationVolume,setNarrationVolume,subscribeNarrationVolume,getMusicVolume,setMusicVolume,subscribeMusicVolume} from './sound-settings.js?v=storybook-20261209-11';
export function mountMenu(host,actions){
 const root=document.createElement('div');root.className='ux u475';
 root.innerHTML=`<div class="u475-sh"><button type="button" class="u475-tg" aria-haspopup="dialog" aria-expanded="false" aria-controls="storybook-menu"><span class="u475-lb">選單</span></button><div id="storybook-menu" class="u475-mn" role="dialog" aria-label="故事書選單" hidden><button type="button" class="u475-it" data-action="tutorial">閱讀教學</button><button type="button" class="u475-it" data-action="cover">返回封面</button><button type="button" class="u475-it" data-action="music">背景音樂</button><div class="volume-card"><div class="volume-row"><label for="narration-volume">旁白 <output for="narration-volume"></output></label><input id="narration-volume" type="range" min="0" max="100" step="1" aria-describedby="volume-hint"></div><div class="volume-row"><label for="music-volume">背景音樂 <output for="music-volume"></output></label><input id="music-volume" type="range" min="0" max="100" step="1" aria-describedby="volume-hint"></div><div class="volume-row"><label for="storybook-volume">操作音效 <output for="storybook-volume"></output></label><input id="storybook-volume" type="range" min="0" max="100" step="1" aria-describedby="volume-hint"></div><p id="volume-hint">分別調節 · 調至 0 即靜音</p></div></div></div>`;
 host.replaceChildren(root);
 const shell=root.querySelector('.u475-sh'),toggle=root.querySelector('.u475-tg'),panel=root.querySelector('.u475-mn');
 const controls=[...panel.querySelectorAll('button,input')];let open=false;
 function setOpen(value,focus=false){open=value;shell.classList.toggle('is-open',value);panel.hidden=!value;toggle.setAttribute('aria-expanded',String(value));if(value&&focus)controls[0].focus();}
 toggle.onclick=()=>setOpen(!open);
 for(const button of panel.querySelectorAll('[data-action]'))button.onclick=()=>{setOpen(false);toggle.focus({preventScroll:true});actions[button.dataset.action]?.()};
 for(const [id,get,set,subscribe] of [
  ['narration-volume',getNarrationVolume,setNarrationVolume,subscribeNarrationVolume],
  ['music-volume',getMusicVolume,setMusicVolume,subscribeMusicVolume],
  ['storybook-volume',getVolume,setVolume,subscribeVolume]
 ]){
  const slider=root.querySelector('#'+id),output=slider.previousElementSibling.querySelector('output');
  slider.value=String(Math.round(get()*100));slider.oninput=()=>set(Number(slider.value)/100);
  subscribe(value=>{const percent=Math.round(value*100);slider.value=String(percent);slider.setAttribute('aria-valuetext',percent===0?'靜音':percent+'%');output.textContent=percent===0?'靜音':percent+'%';});
 }
 root.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&open){event.preventDefault();event.stopPropagation();setOpen(false);toggle.focus();return;}
  if(event.target===toggle&&['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();setOpen(true,true);return;}
  if(event.target.matches('input[type=range]'))return;
  const index=controls.indexOf(document.activeElement);
  if(open&&index>=0&&['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
   event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?controls.length-1:(index+(event.key==='ArrowDown'?1:-1)+controls.length)%controls.length;controls[next].focus();
  }
 });
 root.addEventListener('focusout',()=>requestAnimationFrame(()=>{if(open&&!root.contains(document.activeElement))setOpen(false)}));
 document.addEventListener('pointerdown',event=>{if(open&&!root.contains(event.target))setOpen(false)});
 return {setMusicEnabled(enabled){const button=panel.querySelector('[data-action="music"]');button.textContent='背景音樂：'+(enabled?'開啟':'關閉');button.setAttribute('aria-pressed',String(enabled));}};
}
