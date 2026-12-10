import {lessonSteps,lessonWords,lessonSources} from './lesson-data.js?v=storybook-20261211-6';
export class GrassLesson{
 constructor(voice,openWord,onNavigate){
  this.voice=voice;this.openWord=openWord;this.step=0;this.time=0;this.playing=false;this.epoch=0;
  this.root=document.querySelector('#etymology');this.controls=document.querySelector('#lesson-controls');
  this.navigate=onNavigate??(direction=>this.go(this.step+direction));
  document.querySelector('#lesson-prev').onclick=()=>this.navigate(-1);
  document.querySelector('#lesson-next').onclick=()=>this.navigate(1);
  document.querySelector('#lesson-play').onclick=()=>this.playing?this.pause():this.play();
  document.querySelector('#lesson-replay').onclick=()=>{this.time=0;this.play()};
  const sources=document.querySelector('#lesson-source-links');
  for(const source of lessonSources){const a=document.createElement('a');a.href=source.url;a.target='_blank';a.rel='noopener';a.textContent=source.title;sources.append(a);}
  const hotspots=document.querySelector('#lesson-hotspots');
  for(const word of lessonWords){const b=document.createElement('button');b.className='lesson-word-hit';b.setAttribute('aria-label','學習「'+word+'」字');b.onclick=()=>{this.pause();this.openWord(word)};hotspots.append(b);}
 }
 get finished(){return this.step===lessonSteps.length-1&&this.time>=lessonSteps[this.step].duration&&!this.playing}
 enter(){this.root.hidden=false;this.controls.hidden=false;this.go(0)}
 leave(){this.pause();this.root.hidden=true;this.controls.hidden=true}
 go(step){if(step<0||step>=lessonSteps.length)return;this.pause();this.step=step;this.time=0;this.update();this.play()}
 update(){
  const entry=lessonSteps[this.step];document.querySelector('#lesson-title').textContent=entry.title;
  document.querySelector('#lesson-caption').textContent=entry.text;document.querySelector('#lesson-label').textContent=entry.label;
  document.querySelector('#lesson-count').textContent=(this.step+1)+' / '+lessonSteps.length;
  document.querySelector('#lesson-prev').disabled=this.step===0;document.querySelector('#lesson-next').disabled=this.step===lessonSteps.length-1;
  document.querySelector('#lesson-hotspots').hidden=this.step!==lessonSteps.length-1;
 }
 async play(){
  const entry=lessonSteps[this.step],epoch=++this.epoch;this.playing=true;this.setButton();
  if(this.time>=entry.duration)this.time=0;
  if(this.voice.manifest[entry.id]){
   const ok=await this.voice.play(entry.id,()=>{if(epoch!==this.epoch)return;this.playing=false;this.time=entry.duration;this.setButton()},this.time/entry.duration*(this.voice.manifest[entry.id].duration||entry.duration));
   if(epoch!==this.epoch)return;
   if(!ok)this.playing=true;
  }
 }
 pause(){this.epoch++;this.playing=false;this.voice.stop();this.setButton()}
 setButton(){document.querySelector('#lesson-play').textContent=this.playing?'暫停':'播放';document.querySelector('#lesson-play').setAttribute('aria-pressed',String(this.playing))}
 frame(dt){
  const entry=lessonSteps[this.step];
  if(this.playing){
   if(this.voice.playing&&this.voice.duration>0)this.time=this.voice.time/this.voice.duration*entry.duration;
   else this.time+=dt;
   if(this.time>=entry.duration){this.time=entry.duration;this.playing=false;this.setButton();}
  }
 }
 place(points){for(const [i,b] of [...document.querySelector('#lesson-hotspots').children].entries()){const p=points[i];b.style.left=p.x+'px';b.style.top=p.y+'px';}}
}
