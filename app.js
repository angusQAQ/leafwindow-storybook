import {loadBook} from './loading.js?v=storybook-20261211-6';
import {GrassLesson} from './lesson.js?v=storybook-20261211-6';
import {mountReadingGuide} from './reading-guide.js?v=storybook-20261211-6';
import {spreads,words,tokenize} from './data.js?v=storybook-20261211-6';
import {VoicePlayer} from './audio.js?v=storybook-20261211-6';
import {Garden} from './garden.js?v=storybook-20261211-6';
import {mountMenu} from './menu.js?v=storybook-20261211-6';
import {subscribeVolume} from './sound-settings.js?v=storybook-20261211-6';
import {BackgroundMusic} from './music.js?v=storybook-20261211-6';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];let page=0,sentence=0,mode='cover',playing=false,demo=false,single=false,time=0,sentenceBase=0,scene,transition=false,viewEpoch=0;let toastTimer;
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3200)}
const voice=new VoicePlayer(reason=>{toast(reason==='blocked'?'請點一下播放鍵，開始聆聽。':'這段音訊暫時未能播放，請稍後重試。')});void voice.init();const garden=new Garden(showWord,toast,()=>voice.stop());
const guide=mountReadingGuide(voice);
const music=new BackgroundMusic(voice.audio,()=>toast('背景音樂暫時未能播放，請在選單中重新開啟。'));
const lesson=new GrassLesson(voice,showWord,direction=>turnLesson(direction));

const pageTurnSound=new Audio('audio/page-turn.mp3');
pageTurnSound.preload='metadata';
subscribeVolume(value=>{pageTurnSound.volume=.45*value});
function playPageTurn(){
 pageTurnSound.pause();
 pageTurnSound.currentTime=0;
 pageTurnSound.play().catch(()=>{});
}

let abandonPreparation,pendingNavigation,transitionTimer,navigationFailed=false,transitionStart=0,lastNavigationMs=0;
function queueNavigation(action){pendingNavigation=action;abandonPreparation?.();}
async function preparePage(work){
 const abandoned=new Promise((resolve,reject)=>{abandonPreparation=()=>reject(new DOMException('Page selection changed','AbortError'))});
 try{return await Promise.race([work,abandoned]);}finally{abandonPreparation=null;}
}
function beginTransition(){
 transitionStart=performance.now();transition=true;navigationFailed=false;$('#navigation-status').hidden=true;
 clearTimeout(transitionTimer);
 transitionTimer=setTimeout(()=>{$('#navigation-message').textContent='正在準備書頁，請稍候…';$('#navigation-retry').hidden=true;$('#navigation-status').hidden=false;},180);
}
function endTransition(){
 lastNavigationMs=Math.round(performance.now()-transitionStart);transition=false;clearTimeout(transitionTimer);
 if(!navigationFailed)$('#navigation-status').hidden=true;
 const next=pendingNavigation;pendingNavigation=null;if(next)queueMicrotask(next);
}
function navigationError(error,retry){
 console.error(error);navigationFailed=true;clearTimeout(transitionTimer);
 if(scene){scene.fold.target=1;scene.needsCoverDraw=true;}
 $('#navigation-message').textContent='這一頁暫時未能載入。你可以重試，或選擇其他頁。';
 $('#navigation-retry').hidden=false;$('#navigation-retry').onclick=retry;$('#navigation-status').hidden=false;
}
let preparingScene;
function prepareScene(){
 if(!preparingScene){
  preparingScene=import('./scene.js?v=storybook-20261211-6').then(({PaperScene})=>new PaperScene().init($('#book-stage'))).then(value=>{
   scene=value;
   if(mode==='cover'){
    scene.closeCover();
    document.body.classList.add('cover-live');
    $('#reader').hidden=false;
    scene.resize();
   }
   return scene;
  }).catch(error=>{
   console.error(error);
   $('#book-stage canvas')?.remove();
   throw error;
  });
 }
 return preparingScene;
}
function resetCoverPresentation(){
 if(!scene)return;
 scene.resetEnding();
 if(scene.index!==0||scene.gardenPaper?.visible||scene.lessonPaper?.visible)scene.setSpread(0);
 scene.closeCover();
 document.body.classList.add('cover-live');
 $('#reader').hidden=false;
 scene.resize();window.scrollTo({top:0,behavior:'auto'});
}
function pause(){playing=false;voice.pause();if(mode==='lesson')lesson.pause();setActive()}
function stop(){pause();voice.stop();viewEpoch++}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function reducedMotion(){return matchMedia('(prefers-reduced-motion: reduce)').matches;}
async function turnPaper(direction){
 if(!scene?.world)return;
 playPageTurn();
 scene.fold.target=0;
 if(!reducedMotion()){
  await wait(180);
  scene.beginTurn(direction);
  await wait(500);
  scene.finishTurn();
 }
}
function displayStoryPage(index){
 garden.sounds.stop();
 lesson.leave();
 $('.theatre').classList.remove('lesson-open');
 mode='reader';page=index;sentence=0;time=0;sentenceBase=0;single=false;
 renderText();
 $('#garden').hidden=true;
 $('#garden-tools').hidden=true;
 $('.theatre').classList.remove('garden-open');
 $('#reader').classList.remove('garden-reading');
 $('#prev').disabled=index===0;
 $('#next').hidden=false;
 $('#next').setAttribute('aria-label',index===spreads.length-1?'下一頁：種植遊戲':'下一跨頁');
 $('#next').textContent='下一頁 ›';
 $('#cover-screen').hidden=true;
 $('#reader').hidden=false;
 document.body.classList.remove('cover-live');
 syncPageJump();window.scrollTo({top:0,behavior:'auto'});
}
async function enter(index){
 if(index<0)return;
 if(transition){queueNavigation(()=>enter(index));return;}
 if(mode==='reader'&&page===index){$('#navigation-status').hidden=true;return;}
 if(mode==='ended')$('.brand').click();
 music.start();
 if(index>=spreads.length){await startGarden();return;}
 beginTransition();
 stop();
 const epoch=viewEpoch;
 const fromCover=mode==='cover';
 const direction=index>=page&&mode!=='garden'?1:-1;
 $('#actor-cue').hidden=true;
 try{
  if(fromCover){
   const cover=$('#cover');
   cover.classList.remove('edge-hover');
   cover.classList.add('opening');
   const prepared=await prepareScene();
   if(prepared){await preparePage(scene.ensureSpread(index));await scene.openCover(reducedMotion());}
  }else if(mode==='reader'||mode==='garden'||mode==='lesson'){
   await preparePage(scene.ensureSpread(index));
   await turnPaper(direction);
  }
  if(epoch!==viewEpoch)return;
  // Mount the story text before showing the reader or moving the guide target.
  displayStoryPage(index);
  try{
   if(!scene)throw new Error('無法啟用立體場景');
   if(!fromCover||scene.index!==index)scene.setSpread(index,false);
   $('#scene-fallback').hidden=true;
  }catch(error){
   console.error(error);
   $('#scene-fallback').hidden=false;
   const message=document.createElement('p');
   message.textContent='這一頁的立體場景未能載入。請重新載入故事書，再試一次。';
   const retry=document.createElement('button');retry.className='leaf';retry.textContent='重新載入';
   retry.onclick=()=>location.reload();
   $('#scene-fallback').replaceChildren(message,retry);
  }
  if(!guide.active)autoplaySpread();
 }catch(error){if(error.name!=='AbortError')navigationError(error,()=>enter(index));}finally{
  endTransition();
  $('#cover').classList.remove('opening');
 }
}
function autoplaySpread(){playSentence(0,false);}
function renderText(){const root=$('#reading-text');root.replaceChildren();spreads[page].sentences.forEach((s,i)=>{const row=document.createElement('div');row.className='sentence';row.dataset.index=i;const text=document.createElement('span');text.className='sentence-text';for(const token of tokenize(s.text)){if(/^[\p{Script=Han}]+$/u.test(token)){const b=document.createElement('button');b.className='word'+(/[花草葉苗芽藏]/u.test(token)?' core':'');setLearningText(b,token);b.setAttribute('aria-label',`聆聽「${token}」的粵語讀音`);b.onclick=async()=>{
 const started=await readWord(token,()=>guide.announceAt('sentence'));
 guide.complete('word',!started);
};text.append(b)}else {const prev=text.lastElementChild;if(prev&&/[，。、？！：」]/u.test(token)){let wrap=prev;if(!prev.classList.contains('punct-group')){wrap=document.createElement('span');wrap.className='punct-group';prev.replaceWith(wrap);wrap.append(prev)}wrap.append(document.createTextNode(token))}else text.append(document.createTextNode(token))}}const b=document.createElement('button');b.className='sentence-play';b.textContent='▶';b.setAttribute('aria-label',`朗讀：${s.text}`);b.onclick=async()=>{
 await playSentence(i,true);
 guide.complete('sentence',!playing);
};row.append(text,b);root.append(row)});showLine()}
function showLine(){
 const lines=spreads[page].sentences;
 $$('.sentence').forEach((row,index)=>row.hidden=index!==sentence);
 const role=lines[sentence].voice;
 setLearningText($('#speaker'),{n:'旁白',en:'恩恩',dou:'豆豆'}[role]);
 $('.theatre').dataset.speaker=role;
 $('#line-count').textContent=(sentence+1)+' / '+lines.length;
 $('#line-prev').disabled=sentence===0;
 $('#line-next').disabled=sentence===lines.length-1;
}
function selectLine(offset){
 if(transition)return;
 stop();sentence+=offset;single=false;sentenceBase=spreads[page].sentences.slice(0,sentence).reduce((sum,line)=>sum+line.duration,0);
 time=sentenceBase;showLine();setActive();
}
$('#line-prev').onclick=()=>selectLine(-1);
$('#line-next').onclick=()=>selectLine(1);
function setActive(){$$('.sentence').forEach((e,i)=>e.classList.toggle('active',i===sentence&&playing))}
async function playSentence(i,only,{silent=false}={}){
 voice.stop();
 const token=voice.token;
 sentence=i;
 showLine();
 single=only;
 const lines=spreads[page].sentences;
 sentenceBase=lines.slice(0,i).reduce((total,line)=>total+line.duration,0);
 time=sentenceBase;
 const line=lines[i];
 playing=false;
 demo=silent||!voice.manifest[line.id];
 if(!demo){
  const started=await voice.play(line.id,endSentence);
  if(voice.token!==token+1)return;
  demo=!started;
 }
 playing=true;
 setActive();
}
function endSentence(){
 if(single||sentence>=spreads[page].sentences.length-1){
  playing=false;
  time=sentenceBase+spreads[page].sentences[sentence].duration;
  setActive();
  guide.announceAt('original');
  return;
 }
 playSentence(sentence+1,false);
}
async function readWord(word,done){pause();return voice.play('w:'+word,done);}
function setLearningText(element,text){
 const parts=text.split(/(恩恩|豆豆|[花草葉苗芽藏])/u);
 element.replaceChildren(...parts.filter(Boolean).map(part=>{
  if(part==='恩恩'||part==='豆豆'){const name=document.createElement('span');name.className='proper-name';name.textContent=part;return name;}
  if(!words[part])return document.createTextNode(part);
  const glyph=document.createElement('span');
  glyph.className=part==='苗'?'learning-glyph seedling-glyph':'learning-glyph';
  glyph.textContent=part;
  return glyph;
 }));
}
function showWord(word){pause();const d=words[word];$('#word-content').replaceChildren();const h=document.createElement('h2');setLearningText(h,word);const b=document.createElement('button');b.className='leaf pronounce';b.textContent='▶ 聽讀音';b.onclick=()=>readWord(word);const p=document.createElement('p');setLearningText(p,d.meaning);const pairs=document.createElement('div');pairs.className='pairs';d.pairs.forEach(w=>{const btn=document.createElement('button');btn.className='word';setLearningText(btn,w);btn.onclick=()=>readWord(w);pairs.append(btn)});const ex=document.createElement('p');setLearningText(ex,d.example);const eb=document.createElement('button');eb.className='leaf';eb.textContent='▶ 聽例句';eb.onclick=()=>voice.play('example:'+word,()=>{});$('#word-content').append(h,b,p,pairs,ex,eb);$('#word-dialog').showModal();}
async function startGarden(){
 if(mode==='ended')$('.brand').click();
 if(transition){queueNavigation(()=>startGarden());return;}
 if(mode==='garden')return;
 music.start();
 garden.sounds.unlock();void garden.sounds.preload();
 const introduce=mode==='reader'&&page===spreads.length-1;
 beginTransition();
 stop();
 const epoch=viewEpoch;
 const fromCover=mode==='cover';
 lesson.leave();
 $('.theatre').classList.remove('lesson-open');
 try{
  if(fromCover){
   const prepared=await prepareScene();
   if(prepared)await scene.openCover(reducedMotion());
  }else await turnPaper(1);
  if(epoch!==viewEpoch)return;
  mode='garden';
  page=spreads.length-1;
  document.body.classList.remove('cover-live');
  $('#cover-screen').hidden=true;
  $('#reader').hidden=false;
  $('#reader').classList.add('garden-reading');
  $('.theatre').classList.add('garden-open');
  $('#garden').hidden=false;
  $('#garden-tools').hidden=false;
  $('#scene-fallback').hidden=true;
  $('#actor-cue').hidden=true;
  $('#prev').disabled=false;
  $('#next').hidden=!(garden.state.done&&!garden.state.busy);
  $('#next').textContent='草字頭的故事 ›';
  $('#next').setAttribute('aria-label','下一頁：草字頭的字源教學');
  scene?.activateGarden();window.scrollTo({top:0,behavior:'auto'});
  garden.sounds.unlock();
  syncPageJump();
  if(introduce){
   const intro=voice.manifest['garden:intro'];
   if(intro){garden.prompt.textContent=intro.text;void voice.play('garden:intro',()=>{if(mode==='garden')garden.update()});}
  }
 }finally{
  endTransition();
 }
}
async function startLesson(){
 if(transition){queueNavigation(()=>startLesson());return;}
 if(mode==='lesson')return;
 if(mode==='ended')$('.brand').click();
 music.start();
 garden.sounds.stop();
 beginTransition();stop();const epoch=viewEpoch,fromCover=mode==='cover';
 try{
  if(fromCover){const prepared=await prepareScene();if(prepared)await scene.openCover(reducedMotion())}else await turnPaper(1);
  if(epoch!==viewEpoch)return;
  mode='lesson';document.body.classList.remove('cover-live');
  $('#cover-screen').hidden=true;$('#reader').hidden=false;$('#garden').hidden=true;$('#garden-tools').hidden=true;
  $('#reader').classList.add('garden-reading');$('.theatre').classList.remove('garden-open');$('.theatre').classList.add('lesson-open');
  $('#actor-cue').hidden=true;$('#scene-fallback').hidden=true;$('#prev').disabled=false;$('#next').hidden=true;
  scene?.activateLesson();lesson.enter();syncPageJump();window.scrollTo({top:0,behavior:'auto'});
 }finally{endTransition()}
}
async function turnLesson(direction){
 if(transition){queueNavigation(()=>turnLesson(direction));return;}
 if(mode!=='lesson')return;
 const next=lesson.step+direction;
 if(next<0){await startGarden();return;}
 if(next>=5)return;
 beginTransition();lesson.pause();
 try{await turnPaper(direction);if(mode==='lesson'){scene?.finishLessonTurn();lesson.go(next);}}finally{endTransition();}
}
async function finishBook(){
 if(transition||mode!=='lesson'||!lesson.finished)return;
 beginTransition();lesson.pause();mode='closing';
 $('#close-book').hidden=true;lesson.leave();$('#reader').classList.add('book-ended');
 $('.theatre').classList.remove('lesson-open');
 try{
  playPageTurn();await scene.closeBook(reducedMotion());mode='ended';
  $('#ending-message').hidden=false;$('#ending-message').focus({preventScroll:true});
  $('#ending-message').scrollIntoView({block:'nearest',behavior:reducedMotion()?'auto':'smooth'});
 }finally{endTransition()}
}
$('#close-book').onclick=()=>finishBook();
$('#read-again').onclick=()=>$('.brand').click();
document.addEventListener('gardenprogress',()=>{if(mode==='garden')$('#next').hidden=!(garden.state.done&&!garden.state.busy)});
$('#cover').onclick=async()=>{
 if(mode!=='cover'||transition)return;
 if(!guide.active)$('#bee').hidden=true;
 await enter(0);
 if(mode==='reader'&&guide.active){
  playSentence(0,true,{silent:true});
  guide.complete('cover');
 }
};
$('#prev').onclick=()=>mode==='lesson'?startGarden():enter(mode==='garden'?spreads.length-1:page-1);
$('#next').onclick=async()=>{
 if(mode==='garden'){if(garden.state.done&&!garden.state.busy)await startLesson();return;}
 await enter(page+1);
 if(guide.complete('next')&&mode==='reader')autoplaySpread();
};$('.brand').onclick=e=>{e.preventDefault();if(transition){queueNavigation(()=>$('.brand').click());return;}$('#ending-message').hidden=true;$('#reader').classList.remove('book-ended');stop();garden.sounds.stop();lesson.leave();$('.theatre').classList.remove('lesson-open');mode='cover';
 $('#reader').hidden=$('#garden').hidden=$('#garden-tools').hidden=true;
 $('#reader').classList.remove('garden-reading');
 $('.theatre').classList.remove('garden-open');
 $('#next').hidden=false;
 $('#cover-screen').hidden=false;
 syncPageJump();
 resetCoverPresentation();};
let last=performance.now();const actorCue=$('#actor-cue');
actorCue.onclick=()=>playSentence(sentence,true);
function updateActorCue(){
 const line=spreads[page].sentences[sentence];
 const role=line.voice;
 const anchor=transition?null:scene.speakerAnchor(role);
 actorCue.hidden=!anchor||anchor.x<1||anchor.x>99||anchor.y>89;
 if(actorCue.hidden)return;
 if(actorCue.dataset.line!==line.id){
  actorCue.dataset.line=line.id;
  setLearningText(actorCue,line.text.replace(/^「|」$/gu,''));
  const name=role==='en'?'恩恩':'豆豆';
  actorCue.setAttribute('aria-label','重播'+name+'的這句話');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   actorCue.animate([{opacity:0,scale:'.84',translate:'0 6px'},{opacity:1,scale:'1',translate:'0 0'}],{
    duration:290,easing:'cubic-bezier(.2,.8,.24,1.15)'
   });
  }
 }
 const stage=$('#book-stage');
 const width=stage.clientWidth,height=stage.clientHeight;
 const headX=width*anchor.x/100,headY=height*anchor.y/100;
 const partner=scene.speakerAnchor(role==='en'?'dou':'en');
 const offset=partner&&partner.x<anchor.x?-24:24;
 const bubbleWidth=actorCue.offsetWidth,bubbleHeight=actorCue.offsetHeight;
 const left=Math.max(5,Math.min(width-bubbleWidth-5,headX-bubbleWidth/2+offset));
 const top=Math.max(-24,headY-bubbleHeight-18);
 actorCue.style.left=left+'px';
 actorCue.style.top=top+'px';
 actorCue.style.setProperty('--tail-x',Math.max(13,Math.min(bubbleWidth-14,headX-left))+'px');
 const card=$('.speech-card');
 if(width!==stage.parentElement.clientWidth){
  const wanted=headY+60-card.offsetHeight*.48;
  card.style.setProperty('--speaker-y',Math.max(8,Math.min(height-card.offsetHeight-10,wanted))+'px');
 }
}
let appliedNight=0;
function tick(now){
 const dt=Math.min(.5,(now-last)/1000);
 last=now;
 if(mode==='reader'){
  if(playing){
   const length=spreads[page].sentences[sentence].duration;
   if(demo){
    time+=dt;
    if(time-sentenceBase>=length)endSentence();
   }else{
    const elapsed=voice.duration>0?voice.time/voice.duration*length:voice.time;
    time=sentenceBase+Math.min(length,elapsed);
   }
  }
  if(scene){
   scene.render(time,dt,playing?spreads[page].sentences[sentence].voice:null,sentence);
   updateActorCue();
  }
 }else if(mode==='lesson'){
  lesson.frame(dt);
  const points=scene?.renderLesson(lesson.step,lesson.time,dt);
  if(points)lesson.place(points);
  $('#close-book').hidden=!lesson.finished;
 }else if(mode==='garden'){
  const frame=garden.frame(now);
  const anchors=scene?.renderGarden(garden.state,frame,dt);
  garden.draw(frame,anchors);
 }else if(mode==='ended'&&scene?.needsCoverDraw){
  scene.needsCoverDraw=false;scene.camera.position.x=-3.1;scene.camera.lookAt(-3.1,.6,0);scene.camera.updateProjectionMatrix();scene.renderer.render(scene.scene,scene.camera);
 }else if(mode==='cover'&&scene){
  const button=$('#cover');
  const guided=button.classList.contains('guide-target');
  const edge=button.classList.contains('edge-hover');
  if(transition||scene.needsCoverDraw||scene.coverGuided!==guided||scene.coverEdge!==edge){
   scene.coverGuided=guided;
   scene.coverEdge=edge;
   scene.needsCoverDraw=false;
   scene.render(0,dt,null);
   syncCoverHitArea();
  }
 }
 const night=mode==='reader'?scene?.nightAmount||0:0;
 if(Math.abs(appliedNight-night)>.012||(night===0&&appliedNight!==0)){
  appliedNight=night;
  document.body.style.setProperty('--story-night',night.toFixed(2));
 }
 requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
function syncCoverHitArea(){
 if(transition||!document.body.classList.contains('cover-live'))return;
 const button=$('#cover');
 const bounds=scene.coverBounds();
 const canvas=scene.renderer.domElement.getBoundingClientRect();
 const hitLeft=Math.max(bounds.left,canvas.left);
 const hitTop=Math.max(bounds.top,canvas.top);
 const hitRight=Math.min(bounds.left+bounds.width,canvas.right);
 const hitBottom=Math.min(bounds.bottom,canvas.bottom);
 const slot=$('#cover-screen').getBoundingClientRect();
 button.style.setProperty('--hit-x',(hitLeft-slot.left)+'px');
 button.style.setProperty('--hit-y',(hitTop-slot.top)+'px');
 button.style.setProperty('--hit-width',(hitRight-hitLeft)+'px');
 button.style.setProperty('--hit-height',(hitBottom-hitTop)+'px');
 $('#cover-screen').style.setProperty('--cover-hint-y',(hitBottom-slot.top+11)+'px');
}
function replayActor(role){
 if(role==='caterpillar'){
  playSentence(0,page!==4);
  return;
 }
 const spoken=spreads[page].sentences.findIndex(line=>line.voice===role);
 let actionLine=spoken;
 if(role==='dou'&&page===1)actionLine=2;
 if(role==='dou'&&(page===2||page===9))actionLine=1;
 if(role==='en'&&page===8)actionLine=3;
 playSentence(actionLine<0?0:actionLine,actionLine>=0);
}
let orig=0,zoom=1,pinch=null;function drawOriginal(){$('#original-image').src=`assets/original/${String(orig+1).padStart(2,'0')}.webp`;$('#original-count').textContent=`${orig+1} / 14`;$('#original-prev').disabled=orig===0;$('#original-next').disabled=orig===13;zoom=1;$('#original-image').style.width='100%';$('#original-viewport').scrollTo(0,0)}$('#original').onclick=()=>{pause();orig=mode==='reader'?page+2:0;drawOriginal();$('#original-dialog').showModal();guide.complete('original')};$('#original-prev').onclick=()=>{if(orig>0){orig--;drawOriginal()}};$('#original-next').onclick=()=>{if(orig<13){orig++;drawOriginal()}};function setZoom(z){zoom=Math.max(1,Math.min(4,z));$('#original-image').style.width=`${zoom*100}%`;}$('#zoom-in').onclick=()=>setZoom(zoom+.5);$('#zoom-out').onclick=()=>setZoom(zoom-.5);const vp=$('#original-viewport'),pointers=new Map();vp.onpointerdown=e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});vp.setPointerCapture(e.pointerId);if(pointers.size===2){const a=[...pointers.values()];pinch={distance:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),zoom}}};vp.onpointermove=e=>{const old=pointers.get(e.pointerId);if(!old)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2&&pinch){const a=[...pointers.values()];setZoom(pinch.zoom*Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)/pinch.distance)}else{vp.scrollLeft-=e.clientX-old.x;vp.scrollTop-=e.clientY-old.y}};vp.onpointerup=vp.onpointercancel=e=>{pointers.delete(e.pointerId);pinch=null};
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());$$('dialog').forEach(d=>{d.addEventListener('close',()=>{voice.stop();playing=false;setActive()});d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})});
const coverButton=$('#cover');
coverButton.addEventListener('pointermove',event=>{
 if(event.pointerType!=='mouse'||transition)return;
 const rect=coverButton.getBoundingClientRect();
 coverButton.classList.toggle('edge-hover',event.clientX>rect.left+rect.width*.77);
});
coverButton.addEventListener('pointerleave',()=>coverButton.classList.remove('edge-hover'));
const bookStage=$('#book-stage');
bookStage.addEventListener('pointermove',event=>{
 if(event.pointerType==='mouse'&&!transition&&!guide.active&&mode==='reader'){
  const role=scene?.actorAt(event.clientX,event.clientY);
  bookStage.classList.toggle('actor-hover',Boolean(role));
  scene?.hoverPage(event.clientX,event.clientY);
 }
});
bookStage.addEventListener('pointerleave',()=>scene?.hoverPage());
$('#original-dialog').addEventListener('close',()=>guide.complete('close'));
let startX=0,startY=0,stagePointer=null;
$('#book-stage').onpointerdown=e=>{if(e.target.closest('button,a,input')||!e.isPrimary)return;stagePointer=e.pointerId;startX=e.clientX;startY=e.clientY;};
$('#book-stage').onpointercancel=()=>{stagePointer=null};
$('#book-stage').onpointerup=e=>{
 if(stagePointer!==e.pointerId)return;stagePointer=null;
 if(transition||guide.active||!['reader','lesson'].includes(mode)||e.target.closest('button,a,input')||$('dialog[open]'))return;
 const dx=e.clientX-startX,dy=e.clientY-startY,r=$('#book-stage').getBoundingClientRect();
 const navigate=direction=>mode==='lesson'?turnLesson(direction):enter(page+direction);
 if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5)navigate(dx<0?1:-1);
 else if(Math.hypot(dx,dy)<12){
  if(mode==='lesson'&&lesson.finished){void finishBook();return;}
  if(mode==='reader'){const role=scene?.actorAt(e.clientX,e.clientY);if(role){replayActor(role);return;}}
  navigate((e.clientX-r.left)/r.width<.35?-1:1);
 }
};
document.addEventListener('keydown',e=>{
 if(guide.active||$('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
 if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
 const direction=e.key==='ArrowRight'?1:-1;
 if(mode==='lesson'){e.preventDefault();turnLesson(direction);}
 else if(mode==='reader'){e.preventDefault();enter(page+direction);}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();pageTurnSound.pause()}});
$('#tutorial-yes').onclick=()=>guide.start(true);
$('#tutorial-no').onclick=()=>guide.end();
const menu=mountMenu($('#settings'),{
 tutorial:()=>{
  stop();
  if(mode==='garden'||mode==='lesson'||page===spreads.length-1)$('.brand').click();
  guide.start(mode==='cover');
 },
 garden:startGarden,
 cover:()=>$('.brand').click(),
 music:()=>menu.setMusicEnabled(music.toggle())
});
menu.setMusicEnabled(music.enabled);
const jumpToggle=$('#page-jump-toggle'),jumpList=$('#page-jump-list');
function closePageJump(focus=false){jumpList.hidden=true;jumpToggle.setAttribute('aria-expanded','false');if(focus)jumpToggle.focus()}
function syncPageJump(){
 if(!$('#page-jump-list'))return;
 for(const item of $('#page-jump-list').children){
  const current=item.dataset.page===(mode==='cover'?'cover':mode==='garden'?'garden':mode==='lesson'?'lesson':String(page));
  if(current)item.setAttribute('aria-current','page');else item.removeAttribute('aria-current');
 }
}
for(const item of [{id:'cover',label:'封面'},...spreads.map((spread,index)=>({id:String(index),label:'第 '+(index+1)+' 頁',title:spread.sentences[0].text})),{id:'garden',label:'種植遊戲'},{id:'lesson',label:'草字頭教學'}]){
 const button=document.createElement('button');button.type='button';button.dataset.page=item.id;
 button.textContent=item.label;if(item.title)button.title=item.title;
 button.onclick=async()=>{
  closePageJump();
  if(item.id==='cover')$('.brand').click();
  else if(item.id==='garden')await startGarden();
  else if(item.id==='lesson')await startLesson();
  else await enter(Number(item.id));
  syncPageJump();jumpToggle.focus({preventScroll:true});
 };
 jumpList.append(button);
}
jumpToggle.onclick=()=>{
 const open=jumpList.hidden;jumpList.hidden=!open;jumpToggle.setAttribute('aria-expanded',String(open));
 if(open){syncPageJump();(jumpList.querySelector('[aria-current]')??jumpList.firstElementChild).focus({preventScroll:true})}
};
document.addEventListener('pointerdown',event=>{if(!event.target.closest('.page-jump'))closePageJump()});
document.addEventListener('keydown',event=>{if(!jumpList.hidden&&event.key==='Escape'){event.preventDefault();closePageJump(true)}});
syncPageJump();
renderText();
void loadBook({
 root:$('#book-loading'),areas:[$('header'),$('main'),$('#bee')],cover:$('#cover'),
 message:$('#loading-message'),retry:$('#loading-retry'),
 load:async report=>{
  report('正在載入立體書與必要素材…');
  const prepared=await prepareScene();
  await prepared.ensureSpread(0);
  report('正在展開封面…');
  prepared.resize();
  prepared.render(0,0,null);
  if(prepared.renderer.getContext().isContextLost())throw new Error('WebGL context lost');
  // Let the browser present the first rendered frame before unlocking controls.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 }
});
// Read-only diagnostics for deterministic acceptance checks; no credentials or student data.
window.storybook={get state(){return {transition,lastNavigationMs,page,sentence,time,playing,mode,gardenStep:garden.state.step,leafOrder:[...garden.state.order],leafCount:garden.state.count,lessonStep:lesson.step,lessonTime:lesson.time,lessonPlaying:lesson.playing,music:{enabled:music.enabled,playing:music.playing,volume:music.audio.volume,src:music.audio.currentSrc||music.audio.src,loop:music.audio.loop},audio:{playing:voice.playing,src:voice.audio.currentSrc||voice.audio.src,time:voice.time,duration:Number.isFinite(voice.duration)?voice.duration:null}}},get scene(){return scene}};
