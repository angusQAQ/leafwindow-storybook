import * as T from './vendor/three.module.js';
import {printedCard} from './printed-card.js?v=storybook-20261211-1';
import {lessonWords} from './lesson-data.js?v=storybook-20261211-1';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
/* PAPER SPEC: one last spread, cream #fffaf0 paper; green #526e45 ink,
 burgundy #88254a sound component, warm #8b6e4f shadows, .04 card thickness.
 Same 32° lens / left daylight as the story. All glyphs are matte die-cut cards
 on real hinges. Oracle and seal glyphs are structural redrawings, not facsimiles.
 Letter movement shows teaching stages, not a claim of one uninterrupted lineage.
 No page sounds; no whole-page illustration substituting for the 3D page. */
function drawGlyph(text,highlight=false){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 c.font='420px BiauKai, BiauKaiHK, DFKai-SB, serif';c.textAlign='center';c.textBaseline='middle';
 c.shadowColor='#8b6e4f55';c.shadowBlur=2;c.shadowOffsetY=2;
 c.fillStyle='#443c32';c.fillText(text,256,277);
 if(highlight){c.save();c.beginPath();c.rect(0,0,512,180);c.clip();c.fillStyle='#526e45';c.fillText(text,256,277);c.restore();}
 return canvas;
}
function archaic(seal=false){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
 const c=canvas.getContext('2d',{willReadFrequently:true});c.strokeStyle='#526e45';c.lineWidth=22;c.lineCap='round';c.lineJoin='round';
 const path=points=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
 if(seal){
  for(const x of [158,354]){
   c.beginPath();c.moveTo(x,430);c.lineTo(x,99);c.stroke();
   c.beginPath();c.moveTo(x-66,112);c.bezierCurveTo(x-84,290,x-22,310,x,310);c.bezierCurveTo(x+25,310,x+80,285,x+67,112);c.stroke();
  }
 }else{
  path([[258,430],[262,265],[237,93]]);path([[264,266],[185,200],[170,104]]);
  path([[266,264],[332,204],[346,89]]);path([[259,378],[204,438]]);path([[259,378],[310,443]]);
 }
 return canvas;
}
export class LessonPaper extends T.Group{
 constructor(scene){
  super();this.name='grass-radical-last-spread';this.position.y=.15;this.groups=[];this.cards=[];this.step=0;this.point=new T.Vector3();
  const add=(index,canvas,height,x,y,z=0)=>{
   const group=this.groups[index]??new T.Group();if(!this.groups[index]){this.groups[index]=group;this.add(group);}
   const mesh=printedCard(canvas,height,[.5,1],.04);mesh.position.set(x,y,z);mesh.userData.home={x,y,z};group.add(mesh);return mesh;
  };
  this.oracle=add(0,archaic(),2.9,2.0,.12);
  this.plants=[];
  for(const x of [-3.6,-2.3,-1.0]){
   const plant=new T.Group();plant.position.set(x,.12,.4);this.groups[0].add(plant);
   for(let i=0;i<5;i++){
    const blade=scene.cut([[0,0],[-.15,.45],[-.11,1.3],[0,1.62],[.10,.73],[.12,.26]],i%2?'#85a36e':'#526e45',plant,.028);
    blade.rotation.z=(i-2)*.29;blade.rotation.y=(i%2?1:-1)*.2;
   }
   this.plants.push(plant);
  }
  this.seal=add(1,archaic(true),2.7,-2.5,.12);
  this.kaishu=add(1,drawGlyph('艸'),2.8,2.3,.12);
  this.component=add(2,drawGlyph('艹'),1.85,0,1.35,.06);
  this.sound=add(2,drawGlyph('早'),2.3,0,.15,.05);
  this.sound.material[0].color.set('#b05e78');
  this.assembled=add(2,drawGlyph('草',true),2.8,0,.15,.08);
  this.oldRadical=add(3,drawGlyph('艸'),2.8,-2.0,.12);
  this.newRadical=add(3,drawGlyph('艹'),2.5,2.2,.5);
  for(const [i,word] of lessonWords.entries()){
   const x=(i%3-1)*3.12,y=i<3?1.9:.12,z=i<3?-1.3:1.3;
   const card=add(4,drawGlyph(word,true),1.64,x,y,z);card.userData.word=word;this.cards.push(card);
   if(i<3)scene.box(.18,1.8,.08,'#e6d9b8',this.groups[4],x,.96,z-.03);
  }
  // A narrow layered foot tab makes the standing paper meet the printed page.
  for(const x of [-3.2,0,3.2]){
   const tab=scene.box(1.1,.025,.32,'#d9d5b8',this,x,.018,.5);tab.castShadow=false;
  }
 }
 update(step,time,rise,reduced){
  this.step=step;const p=reduced?1:ease(time/6);
  this.groups.forEach((group,i)=>{group.visible=i===step;group.rotation.x=-(1-clamp(rise))*1.38;});
  if(step===0){
   this.oracle.rotation.y=-(1-ease((p-.2)/.65))*.85;
   this.plants.forEach((plant,i)=>{plant.rotation.x=-(1-ease((time-i*.15)/.8))*1.35;});
  }else if(step===1){
   this.seal.rotation.y=-.13;this.kaishu.rotation.x=-(1-ease((time-1.3)/1.1))*1.35;
  }else if(step===2){
   const assemble=ease(time/3.7);this.assembled.visible=assemble>=.995;this.component.visible=this.sound.visible=!this.assembled.visible;this.component.position.x=-3.1*(1-assemble);this.sound.position.x=3.1*(1-assemble);
   this.component.rotation.z=-(1-assemble)*.18;this.sound.rotation.z=(1-assemble)*.18;
  }else if(step===3){
   const fold=ease((time-1)/3.4);this.oldRadical.rotation.x=0;
   this.newRadical.rotation.x=-(1-fold)*1.5;
   this.newRadical.position.y=.5+Math.sin(fold*Math.PI)*.24;
  }else if(step===4){
   this.cards.forEach((card,i)=>{card.rotation.x=-(1-ease((time-i*.13)/.9))*1.38;});
  }
 }
 hotspots(camera,width,height){
  return this.cards.map(card=>{
   card.localToWorld(this.point.set(0,.82,.1));this.point.project(camera);
   return {word:card.userData.word,x:(this.point.x+1)*width/2,y:(1-this.point.y)*height/2};
  });
 }
}
