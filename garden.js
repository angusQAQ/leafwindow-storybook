import {pourPose,particlePoint} from './planting-motion.js?v=storybook-20261211-6';
import {loadImage,cropPrint,generatedImageURL} from './generated-assets.js?v=storybook-20261211-6';
import {GardenState} from './data.js?v=storybook-20261211-6';
import {createGardenSounds} from './garden-sounds.js?v=storybook-20261211-6';

const tools=['pot','soil','seed','fertilizer','water'];
const names={pot:'花盆',soil:'泥土',seed:'種子',fertilizer:'肥料',water:'水壺',sun:'太陽'};
const hints={
 pot:'把花盆放在書頁上。',
 soil:'把泥土拖到花盆口，鬆手倒入。',
 seed:'把種子拖進花盆，埋進泥土裏。',
 fertilizer:'把肥料拖到花盆口，撒一點肥料。',
 water:'把水壺拖到花盆口，鬆手澆水。',
 sun:'請點擊發光的大太陽！讓植物曬曬太陽。'
};
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const smooth=p=>p*p*(3-2*p);

export class Garden {
 constructor(openWord,toast,onAction=()=>{}){
  this.openWord=openWord;
  this.toast=toast;
  this.onAction=onAction;
  this.sounds=createGardenSounds();
  this.canvas=document.querySelector('#garden-canvas');
  this.ctx=this.canvas.getContext('2d');
  this.stage=document.querySelector('#garden-stage');
  this.toolbox=document.querySelector('#tools');
  this.leaves=document.querySelector('#leaves');
  this.target=document.querySelector('#pot-target');
  this.prompt=document.querySelector('#garden-prompt');
  this.sun=document.querySelector('#sun');
  this.sun.onclick=()=>this.act('sun');
  this.target.onclick=()=>this.selected?this.act(this.selected):this.toast('先選一件工具，再點花盆。');
  document.querySelector('#replant').onclick=()=>this.reset();
  document.querySelector('#skip-planting').onclick=()=>this.skipPlanting();
  this.reset();
  window.addEventListener('blur',()=>this.cancelDrag());
  document.addEventListener('visibilitychange',()=>{if(document.hidden){this.cancelDrag();this.sounds.stop()}});
  this.loadPrints();
 }
 async loadPrints(){
  try{
   const atlas=await loadImage(generatedImageURL('tools'));
   this.prints=Array.from({length:6},(_,i)=>cropPrint(atlas,i%3,Math.floor(i/3),3,2));
   this.iconURLs=this.prints.map(canvas=>canvas.toDataURL());
   this.sun.innerHTML='<img src="'+this.iconURLs[5]+'" alt="">';
   this.update();
  }catch(error){console.error(error);}
 }
 reset(){
  this.sounds?.stop();
  this.cancelDrag();
  this.state=new GardenState(undefined,{potPlaced:true});
  this.selected=this.drag=this.effect=null;
  this.target.classList.remove('garden-selected','garden-over');
  this.update();
 }
 skipPlanting(){
  this.onAction?.();
  this.sounds?.stop();
  this.cancelDrag();
  this.selected=this.effect=null;
  this.target.classList.remove('garden-selected','garden-over');
  this.state.revealAll();
  this.update();
  requestAnimationFrame(()=>this.leaves.querySelector('button')?.focus({preventScroll:true}));
 }
 update(){
  const expected=this.state.expected;
  this.leaves.replaceChildren();
  for(let index=0;index<this.state.count;index++){
   const letter=this.state.order[index];
   const button=document.createElement('button');
   button.className='char-leaf';
   button.textContent=letter;
   button.setAttribute('aria-label','學習「'+letter+'」字');
   button.onclick=()=>{if(!this.state.busy)this.openWord(letter)};
   this.leaves.append(button);
  }
  this.toolbox.replaceChildren();
  if(!this.state.done){
   const available=this.state.step<3?tools.slice(1,3):tools.slice(3);
   for(const key of available)this.toolbox.append(this.toolButton(key));
  }
  this.sun.disabled=expected!=='sun'||this.state.busy;
  this.sun.classList.toggle('ready',!this.sun.disabled);
  this.sun.setAttribute('aria-label',this.sun.disabled?'太陽':'請點擊太陽，讓植物曬曬太陽');
  this.sun.dataset.hint='點擊太陽';
  const round=this.state.step>=3&&!this.state.done?'第'+(Math.floor((this.state.step-3)/3)+1)+'輪 · ':'';
  this.prompt.textContent=this.state.done?'開花了！點一片葉子學字。':round+hints[expected];
  document.querySelector('#garden-end').hidden=!this.state.done;
  document.querySelector('#skip-planting').hidden=this.state.done;
  document.dispatchEvent(new CustomEvent('gardenprogress',{detail:{done:this.state.done}}));
 }
 toolButton(key){
  const button=document.createElement('button');
  button.className='tool';
  button.dataset.tool=key;
  button.setAttribute('aria-pressed','false');
  button.disabled=this.state.busy||key!==this.state.expected;
  button.setAttribute('aria-disabled',String(button.disabled));
  button.setAttribute('aria-label',names[key]+'：拖到花盆，或使用鍵盤選取後點花盆');
  const url=this.iconURLs?.[tools.indexOf(key)];
  if(url){
   const image=new Image();
   image.src=url;image.alt='';image.draggable=false;
   const icon=document.createElement('span');
   icon.append(image);button.append(icon);
  }
  button.append(names[key]);
  button.ondragstart=event=>event.preventDefault();
  button.onclick=event=>{
   // Pointer users drag immediately; keyboard activation keeps an accessible alternative.
   if(event.detail!==0)return;
   if(key!==this.state.expected||this.state.busy)return;
   this.selected=key;
   for(const item of this.toolbox.children){
    item.classList.toggle('selected',item===button);
    item.setAttribute('aria-pressed',String(item===button));
   }
   this.target.classList.add('garden-selected');
  };
  button.onpointerdown=event=>{
   if(this.drag||key!==this.state.expected||this.state.busy||event.button!==0)return;
   event.preventDefault?.();
   this.sounds?.unlock();
   this.drag={key,id:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY};
   button.setPointerCapture(event.pointerId);
  };
  button.onpointermove=event=>{
   if(this.drag?.id!==event.pointerId)return;
   this.drag.x=event.clientX;this.drag.y=event.clientY;
   this.target.classList.toggle('garden-over',this.isOverPot(event.clientX,event.clientY));
  };
  button.onpointercancel=event=>{if(this.drag?.id===event.pointerId)this.cancelDrag()};
  button.onlostpointercapture=event=>{if(this.drag?.id===event.pointerId)this.cancelDrag()};
  button.onpointerup=event=>{
   if(this.drag?.id!==event.pointerId)return;
   const drag=this.drag;
   this.cancelDrag();
   if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<12)return;
   if(!this.isOverPot(event.clientX,event.clientY)){
    this.toast('把工具拖到花盆口。');
    return;
   }
   this.act(key,{x:event.clientX,y:event.clientY});
  };
  return button;
 }
 cancelDrag(){
  this.drag=null;
  this.target?.classList.remove('garden-over');
 }
 isOverPot(x,y){
  const target=this.target.getBoundingClientRect();
  return x>=target.left-22&&x<=target.right+22&&y>=target.top-25&&y<=target.bottom+14;
 }
 act(key,drop){
  if(document.querySelector('dialog[open]')||!this.state.act(key))return;
  this.onAction?.();
  if(this.sounds)this.sounds.play(key,matchMedia('(prefers-reduced-motion: reduce)').matches);
  const rect=this.stage.getBoundingClientRect();
  this.state.busy=true;
  this.selected=null;
  this.target.classList.remove('garden-selected');
  const tool=this.toolbox.querySelector?.('[data-tool="'+key+'"]');
  const origin=tool?.getBoundingClientRect();
  this.effect={key,start:performance.now(),from:drop?{x:drop.x-rect.left,y:drop.y-rect.top}:origin?{x:origin.left+origin.width/2-rect.left,y:origin.top+origin.height/2-rect.top}:null};
  this.update();
  this.prompt.textContent=hints[key];
 }
 frame(now){
  const effect=this.effect;
  if(!effect)return null;
  const duration=effect.key==='sun'?1750:effect.key==='seed'?1450:1650;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const progress=reduced?1:clamp((now-effect.start)/duration,0,1);
  if(progress===1){
   this.state.busy=false;this.effect=null;this.update();
   return null;
  }
  return {...effect,progress};
 }
 draw(frame,anchors){
  const width=this.stage.clientWidth,height=this.stage.clientHeight;
  if(!width||!height)return;
  const scale=Math.min(devicePixelRatio||1,2);
  if(this.canvas.width!==Math.round(width*scale)||this.canvas.height!==Math.round(height*scale)){
   this.canvas.width=Math.round(width*scale);this.canvas.height=Math.round(height*scale);
  }
  const c=this.ctx;
  c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,width,height);
  const points=anchors??{
   mouth:{x:width*.5,y:height*.61},foot:{x:width*.5,y:height*.79},
   radius:width*.075,leaves:Array.from({length:6},(_,i)=>({x:width*(i%2?.59:.41),y:height*(.53-.10*Math.floor(i/2))}))
  };
  const {mouth,foot,radius}=points;
  const hit=Math.max(radius,30);
  const end=document.querySelector('#garden-end');
  end.style.left=mouth.x+'px';end.style.top=(foot.y+5)+'px';
  this.target.style.left=(mouth.x-hit)+'px';this.target.style.top=(mouth.y-Math.max(22,radius*.42))+'px';
  this.target.style.width=hit*2+'px';this.target.style.height=Math.max(44,radius*.84)+'px';
  for(const [i,button] of [...this.leaves.children].entries()){
   const point=points.leaves[i];
   button.style.left=point.x+'px';button.style.top=point.y+'px';
   button.hidden=frame?.key==='sun'&&frame.progress<.68&&i>=this.state.count-2;
  }
  if(!anchors)this.drawTool(c,'pot',mouth.x,foot.y-hit*.6,hit*2.15,0,1);
  if(frame)this.drawAction(c,frame,points,width,height);
  if(this.drag&&Math.hypot(this.drag.x-this.drag.startX,this.drag.y-this.drag.startY)>10){
   const rect=this.stage.getBoundingClientRect();
   const over=this.isOverPot(this.drag.x,this.drag.y);
   const tilt=over?(this.drag.key==='water'?-.8:.9):-.08;
   this.drawTool(c,this.drag.key,this.drag.x-rect.left,this.drag.y-rect.top,this.drag.key==='seed'?30:Math.min(135,width*.27),tilt,.94,this.drag.key==='water'?-1:1);
  }
 }
 drawTool(context,key,x,y,size,rotation,opacity,flip=1){
  const print=this.prints?.[tools.indexOf(key)];
  if(!print)return;
  const height=size*print.height/print.width;
  context.save();
  context.translate(x,y);context.rotate(rotation);context.scale(flip,1);context.globalAlpha=opacity;
  context.shadowColor='#65432966';context.shadowBlur=9;context.shadowOffsetY=5;
  context.drawImage(print,-size/2,-height/2,size,height);
  context.restore();
 }
 drawAction(c,fx,points,width,height){
  const {mouth,radius}=points,{key,progress:p}=fx;
  if(key==='sun'){
   const sun=this.sun.getBoundingClientRect(),stage=this.stage.getBoundingClientRect();
   const sx=sun.left+sun.width/2-stage.left,sy=sun.top+sun.height/2-stage.top;
   const beam=c.createLinearGradient(sx,sy,mouth.x,mouth.y);
   beam.addColorStop(0,'#ffdc7b');beam.addColorStop(1,'#fff3a633');
   c.save();c.globalAlpha=Math.sin(Math.PI*p)*.47;c.fillStyle=beam;
   c.beginPath();c.moveTo(sx,sy);
   c.lineTo(mouth.x+radius*1.7,mouth.y+100);
   c.lineTo(mouth.x-radius,mouth.y+55);c.closePath();c.fill();c.restore();
   return;
  }
  const target=points.soil??mouth;
  const from=fx.from??{x:mouth.x-width*.25,y:mouth.y+height*.12};
  if(key==='seed'){
   const fall=smooth(clamp((p-.08)/.62,0,1));
   const x=from.x+(target.x-from.x)*fall;
   const y=from.y+(target.y-from.y)*fall-12*Math.sin(Math.PI*fall);
   if(p<.75)this.drawTool(c,key,x,y,28,.18,1-smooth(clamp((p-.64)/.11,0,1)));
   if(p>.59&&p<.92){
    c.save();c.globalAlpha=Math.sin((p-.59)/.33*Math.PI);c.fillStyle='#745036';
    for(let i=0;i<9;i++){const angle=i*2.4,r=3+18*(p-.59);c.beginPath();c.ellipse(target.x+Math.cos(angle)*r,target.y+Math.sin(angle)*r*.35,2.3,1.4,angle,0,Math.PI*2);c.fill();}c.restore();
   }
   return;
  }
  const print=this.prints?.[tools.indexOf(key)];if(!print)return;
  const size=Math.min(150,width*.29),aspect=print.height/print.width;
  const pose=pourPose(key,p,points,from,size,aspect);
  this.drawTool(c,key,pose.x,pose.y,size,pose.rotation,1,pose.flip);
  const count=key==='water'?94:key==='soil'?72:36;
  for(let i=0;i<count;i++){
   const hash=((i*73+19)%101)/101;
   const emit=.30+i/count*.39,flight=.18+hash*.055;
   const life=(p-emit)/flight;if(life<0||life>1)continue;
   const source=pourPose(key,emit,points,from,size,aspect).outlet;
   const landing={x:target.x+(hash-.5)*radius*(key==='water'?.48:1.04),y:target.y+Math.sin(i*2.7)*radius*.15};
   if(key==='water'){source.x+=(i%3-1)*2;source.y+=(i%3-1)*.8;}
   const point=particlePoint(source,landing,life);
   if(points.frontLip&&point.y>points.frontLip.y-2&&Math.abs(point.x-mouth.x)<radius)continue;
   c.save();c.translate(point.x,point.y);
   if(key==='water'){
    c.strokeStyle=i%2?'#5399b3':'#9bd8e5';c.lineWidth=1.8;
    const behind=particlePoint(source,landing,Math.max(0,life-.035));
    c.beginPath();c.moveTo(behind.x-point.x,behind.y-point.y);c.lineTo(0,0);c.stroke();
    c.fillStyle='#8bc8dc';c.beginPath();c.ellipse(0,0,1.5,2.7,-.4,0,Math.PI*2);c.fill();
   }else{
    c.rotate(i*1.7+life*3);c.fillStyle=key==='soil'?['#593e2b','#806044','#aa8058','#6e5039'][i%4]:['#ad9158','#d5bb7d','#95834d'][i%3];
    const grain=key==='soil'?1.6+hash*2.2:1.2+hash*1.2;
    c.beginPath();for(let j=0;j<5;j++){const a=j/5*Math.PI*2,rr=grain*(j%2?.78:1);j?c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);}c.closePath();c.fill();
   }
   c.restore();
  }
 }
}
