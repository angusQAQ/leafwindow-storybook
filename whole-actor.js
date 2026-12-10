import * as T from './vendor/three.module.js';
import {cropPrint,splitPrintedPieces} from './generated-assets.js?v=storybook-20261211-6';
import {printedCard} from './printed-card.js?v=storybook-20261211-6';
// One complete figure per frame. No head/limb pieces, joints, skinning or warping.
export class WholeActor extends T.Group{
 constructor(kind,images,spread){
 super();this.kind=kind;this.frames={};this.sources={};this.images=images;
 const sets=kind==='en'?['en-actions']:['dou-actions'];
 if(kind==='en'&&(spread===0||spread===7))sets.push('en-carry');
 if(kind==='dou'&&spread===9)sets.push('dou-wave');
 if(spread===7)sets.push(kind+'-drawing');if(kind==='dou'&&spread===2)sets.push('dou-window');
 for(const name of sets){this.frames[name]=[];this.sources[name]={rows:name.endsWith('-actions')?3:2};}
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
 ensureFrame(name,index){
  if(this.frames[name][index])return this.frames[name][index];
  const source=this.sources[name],image=this.images[name];
  source.pieces??=splitPrintedPieces(image,source.rows*3,3);
  const canvas=source.pieces[index],cellH=image.height/source.rows,cellW=image.width/3;
  const mesh=printedCard(canvas,canvas.height/cellH*4.8,[.5,1],.035),bounds=canvas.sourceBounds;
  mesh.position.x=(bounds.x+bounds.width/2-(index%3+.5)*cellW)/cellH*4.8;
  mesh.position.y=((Math.floor(index/3)+.96)*cellH-bounds.y-bounds.height)/cellH*4.8;
  mesh.visible=false;mesh.userData={wholePerson:true,sourceSheet:name,frame:index};
  this.frames[name][index]=mesh;this.add(mesh);return mesh;
 }
 show(name,index){
  const key=name+':'+index;if(this.current===key)return;
  const mesh=this.ensureFrame(name,index);
  if(this.currentMesh)this.currentMesh.visible=false;
  mesh.visible=true;this.currentMesh=mesh;this.current=key;
 }
 setScenePose(spread,t){if(this.kind==='en'){if(spread===0||(spread===7&&t<6)){let frame=t<.5?0:t<3.4?1+Math.floor(t*5)%2:t<4.1?0:t<4.9?3:t<5.8?4:5;this.show('en-carry',frame);return;}const pose={1:t<3?2:1,2:0,3:t<3?3:4,4:0,5:5,6:2,7:t<4?0:7,8:7,9:8}[spread]??0;this.show('en-actions',pose);}else{const pose={0:0,1:0,2:3,3:t<3?4:5,4:0,5:0,6:6,7:7,8:0,9:8}[spread]??0;this.show('dou-actions',pose);}}
}
