import * as T from './vendor/three.module.js';
import {cropPrint,splitPrintedPieces} from './generated-assets.js?v=storybook-20261209-11';
import {printedCard} from './printed-card.js?v=storybook-20261209-11';
// One complete figure per frame. No head/limb pieces, joints, skinning or warping.
export class WholeActor extends T.Group{
 constructor(kind,images,spread){super();this.kind=kind;this.frames={};const sets=kind==='en'?['en-actions']:['dou-actions'];if(kind==='en'&&(spread===0||spread===7))sets.push('en-carry');if(kind==='dou'&&spread===9)sets.push('dou-wave');if(spread===7)sets.push(kind+'-drawing');if(kind==='dou'&&spread===2)sets.push('dou-window');for(const name of sets){const rows=name.endsWith('-actions')?3:2,count=rows*3;this.frames[name]=splitPrintedPieces(images[name],count,3).map((canvas,i)=>{const height=canvas.height/(images[name].height/rows)*4.8;const mesh=printedCard(canvas,height,[.5,1],.035);const bounds=canvas.sourceBounds,cellH=images[name].height/rows,cellW=images[name].width/3,col=i%3,row=Math.floor(i/3);mesh.position.x=(bounds.x+bounds.width/2-(col+.5)*cellW)/cellH*4.8;mesh.position.y=((row+.96)*cellH-bounds.y-bounds.height)/cellH*4.8;mesh.visible=false;mesh.userData={wholePerson:true,sourceSheet:name,frame:i};this.add(mesh);return mesh;});}
 if(spread===6){
  const column=kind==='en'?0:1;
  const figure=cropPrint(images['stem-pointing'],column,0,2,1);
  const height=kind==='en'?3.42:3.51;
  this.addWholePose('stem-pointing',figure,height);
 }
 if(kind==='en'&&spread===8){
  this.addWholePose('en-show-notebook',cropPrint(images['en-show-notebook'],0,0,1,1),3.30);
 }
 this.userData={rigType:'whole-person-image-sequence'};this.setScenePose(spread,0);
 }
 addWholePose(name,canvas,height){
  const mesh=printedCard(canvas,height,[.5,1],.035);
  mesh.visible=false;
  mesh.userData={wholePerson:true,sourceSheet:name,frame:0};
  this.frames[name]=[mesh];this.add(mesh);
 }
 show(name,index){const key=name+':'+index;if(this.current===key)return;for(const frames of Object.values(this.frames))for(const m of frames)m.visible=false;this.frames[name][index].visible=true;this.current=key;}
 setScenePose(spread,t){if(this.kind==='en'){if(spread===0||(spread===7&&t<6)){let frame=t<.5?0:t<3.4?1+Math.floor(t*5)%2:t<4.1?0:t<4.9?3:t<5.8?4:5;this.show('en-carry',frame);return;}const pose={1:t<3?2:1,2:0,3:t<3?3:4,4:0,5:5,6:2,7:t<4?0:7,8:7,9:8}[spread]??0;this.show('en-actions',pose);}else{const pose={0:0,1:0,2:3,3:t<3?4:5,4:0,5:0,6:6,7:7,8:0,9:8}[spread]??0;this.show('dou-actions',pose);}}
}
