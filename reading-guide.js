export const guidePrompts = {
 cover: '請點一下封面，翻開故事書。',
 word: '請點亮起的詞語，試聽它的粵語讀音。',
 sentence: '請點句子旁的播放鍵，看看這一句的故事動作。',
 original: '請點「原文」，看看原書的圖畫和文字。',
 close: '看完原書後，請點「關閉」。',
 next: '請點「下一頁」，把故事書翻到下一頁。'
};

const targets = {
 cover: '#cover',
 word: '.sentence:not([hidden]) .core, .sentence:not([hidden]) .word',
 sentence: '.sentence:not([hidden]) .sentence-play',
 original: '#original',
 close: '#original-dialog [data-close]',
 next: '#next'
};
const sequence = Object.keys(guidePrompts);

export function mountReadingGuide(voice) {
 const bee = document.querySelector('#bee');
 const panel = document.querySelector('#bee-text').parentElement;
 const message = document.querySelector('#bee-text');
 const actions = document.querySelector('#bee-actions');
 const skip = document.createElement('button');
 skip.className = 'leaf';
 skip.textContent = '跳過教學';
 const progress = document.createElement('span');
 progress.className = 'guide-progress';
 const home = bee.parentElement;
 let step, target, clipToken;
 const targetSize=new ResizeObserver(position);

 function silence() {
  if (clipToken === voice.token) voice.stop();
  clipToken = undefined;
 }

 function announce() {
  const id = 'tutorial:guide-' + step;
  if (!step || !voice.manifest[id] || voice.playing) return;
  voice.play(id);
  clipToken = voice.token;
 }

 function position() {
  if (!target || !bee.classList.contains('guided')) return;
  const box = target.getBoundingClientRect();
  const viewport = window.visualViewport;
  const left = viewport?.offsetLeft || 0;
  const top = viewport?.offsetTop || 0;
  const width = viewport?.width || innerWidth;
  const height = viewport?.height || innerHeight;
  const gap = 14;
  const panelWidth = panel.offsetWidth;
  const panelHeight = panel.offsetHeight;
  let x = box.left + (box.width - panelWidth) / 2;
  let y = box.bottom + gap;
  if (y + panelHeight > top + height - gap) y = box.top - panelHeight - gap;
  if (y < top + gap && box.right + gap + panelWidth <= left + width - gap) {
   x = box.right + gap;
   y = box.top;
  } else if (y < top + gap && box.left - gap - panelWidth >= left + gap) {
   x = box.left - panelWidth - gap;
   y = box.top;
  }
  bee.style.setProperty('--guide-x', Math.max(left + gap, Math.min(x, left + width - panelWidth - gap)) + 'px');
  bee.style.setProperty('--guide-y', Math.max(top + gap, Math.min(y, top + height - panelHeight - gap)) + 'px');
 }

 function end({ focus = true } = {}) {
  const previous = target;
  silence();
  targetSize.disconnect();
  target?.classList.remove('guide-target');
  target = undefined;
  step = undefined;
  bee.hidden = true;
  bee.classList.remove('guided');
  if (bee.parentElement !== home) home.append(bee);
  if (focus && previous?.getClientRects().length) previous.focus({preventScroll:true});
 }

 function show(next, speak) {
  silence();
  targetSize.disconnect();
  target?.classList.remove('guide-target');
  step = next;
  const scope = document.querySelector('#original-dialog');
  if (next === 'close') scope.append(bee);
  else if (bee.parentElement !== home) home.append(bee);
  const selector = targets[next];
  const preferredWord = next === 'word' && document.querySelector('.sentence:not([hidden]) .core');
  target = preferredWord || document.querySelector(selector);
  if (!target) { end(); return; }
  bee.classList.add('guided');
  bee.hidden = false;
  message.textContent = guidePrompts[next];
  progress.textContent = (sequence.indexOf(next) + 1) + ' / ' + sequence.length;
  actions.replaceChildren(progress, skip);
  target.classList.add('guide-target');
  targetSize.observe(target);
  if (next !== 'close') target.scrollIntoView({block:'center', inline:'nearest'});
  position();
  target.focus({preventScroll:true});
  if (speak) announce();
 }

 skip.onclick = () => end();
 document.addEventListener('click', event => {
  if (!step || skip.contains(event.target)) return;
  if (target.contains(event.target)) { silence(); return; }
  event.preventDefault();
  event.stopImmediatePropagation();
 }, true);
 document.addEventListener('keydown', event => {
  if (!step) return;
  if (event.key === 'Escape' && step !== 'close') {
   event.preventDefault();event.stopImmediatePropagation();end();
  }
  if (event.key === 'Tab') {
   event.preventDefault();
   (document.activeElement === target ? skip : target).focus({preventScroll:true});
  }
 }, true);
 window.addEventListener('resize', position);
 window.addEventListener('scroll', position, {passive:true});
 window.visualViewport?.addEventListener('resize', position);

 return {
  get active() { return Boolean(step); },
  start(atCover) { show(atCover ? 'cover' : 'word', true); },
  end,
  complete(action, speak = true) {
   if (step !== action) return;
   if (action === 'next') { end({focus:false}); return true; }
   show(sequence[sequence.indexOf(action) + 1], speak);
  },
  announceAt(action) {
   if (step === action) announce();
  }
 };
}
