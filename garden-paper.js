import * as T from './vendor/three.module.js';
import {printedCard} from './printed-card.js?v=storybook-20261209-11';
import {smootherstep as ease} from './vendor/paper-motion.js';

/* Paper spec — planting spread (existing storybook palette and camera).
 BRIEF: one empty pot on the next manually opened page, spring daylight.
 STOCK: matte printed cardstock, .028–.045 units; no page sound.
 PALETTE: #fffaf0 page, #efe7d7 ground, #739950 stem, #85a36e leaf,
 #d29971 pot, #d8a77d lip, #82634e soil, #574332 wet soil,
 #443c32 ink, #8b6e4f warm shadows, #e8ca81 sun.
 LIGHT/LENS: inherit story's left-front key, .3 fill, 32-degree lens.
 FORMAT: desktop, 390x844 portrait and 844x390 landscape, 44px targets; pot close-up.
 GROUND/LAYOUT: printed book spread; tools on left page, pot at centre.
 TYPES: nine-sided hollow folded pot, crossed stem cards, hinged leaf cards.
 MOTION: page hinge 1s; pour/bury 1.45–1.65s; leaf hinge 1.75s.
 LIFE: water droplets, soil grains and folded leaves, no extra scenery.
 BANNED: flat whole-scene image, glossy pot, scaling leaves into existence.
 QA: initial pot, mid-pour, six leaves/flower, mobile and replay.
*/
export class GardenPaper extends T.Group {
 constructor(scene) {
  super();
  this.name='planting-spread';
  this.position.y=.12;
  const {assets}=scene;
  const skyline=printedCard(assets.hills,2.7,[.5,1],.04);
  skyline.position.set(0,0,-3.2);
  this.add(skyline);
  for(const side of [-1,1]){
   const greenery=printedCard(assets.decor[3],1.04,[.5,1],.03);
   greenery.position.set(side*4.1,0,-1.9);
   this.add(greenery);
  }
  this.pot=new T.Group();
  this.pot.position.set(0,.04,.58);
  this.add(this.pot);
  const shell=new T.Mesh(new T.CylinderGeometry(1.03,.70,1.18,9,1,true),scene.mat('#d29971'));
  shell.material.map=assets.clay;
  shell.position.y=.59;
  shell.castShadow=shell.receiveShadow=true;
  this.pot.add(shell);
  const inside=new T.Mesh(new T.CylinderGeometry(1.00,.67,1.15,9,1,true),scene.mat('#b07e59'));
  inside.position.y=.59;inside.material.map=assets.clay;
  inside.receiveShadow=true;this.pot.add(inside);
  const rim=new T.Mesh(new T.RingGeometry(1.00,1.04,9),scene.mat('#d8a77d'));
  rim.rotation.x=-Math.PI/2;rim.position.y=1.183;
  rim.castShadow=rim.receiveShadow=true;this.pot.add(rim);
  const base=new T.Mesh(new T.CircleGeometry(.71,9),scene.mat('#8d5e42'));
  base.rotation.x=-Math.PI/2;base.position.y=.03;this.pot.add(base);
  this.soil=new T.Mesh(new T.CircleGeometry(.96,9),scene.mat('#82634e'));
  this.soil.material.map=assets.soil;
  this.soil.rotation.x=-Math.PI/2;this.soil.position.y=1.10;this.pot.add(this.soil);
  this.seed=printedCard(assets.tools[2],.20,[.5,.5],.014);
  this.seed.rotation.x=-Math.PI/2;this.seed.position.set(0,1.13,.035);
  this.pot.add(this.seed);
  this.growth=new T.Group();this.growth.position.y=1.10;this.pot.add(this.growth);
  this.stems=[];
  for(let tier=0;tier<3;tier++){
   const hinge=new T.Group();hinge.position.set(0,tier*.74,0);
   this.growth.add(hinge);
   scene.box(.085,.76,.028,'#739950',hinge,0,.38,0);
   const cross=scene.box(.085,.76,.028,'#739950',hinge,0,.38,0);
   cross.rotation.y=Math.PI/2;
   this.stems.push(hinge);
  }
  this.leaves=[];
  for(let tier=0;tier<3;tier++){
   const y=.36+tier*.74;
   for(const side of [-1,1]){
    const leaf=printedCard(assets.plantCanvases[0],.79,[.93,.87],.032);
    leaf.scale.x=side<0?1:-1;
    leaf.position.set(side*.095,y,.015+tier*.032);
    leaf.userData.labelOffset=new T.Vector3(-.43,.36,.07);
    this.growth.add(leaf);this.leaves.push(leaf);
   }
  }
  this.flower=printedCard(assets.plantCanvases[4],.91,[.5,1],.045);
  this.flower.position.set(.02,2.26,.05);
  this.growth.add(this.flower);
  this.point=new T.Vector3();
 }

 update(state,fx,rise){
  const opening=ease(0,1,rise);
  this.rotation.x=-(1-opening)*1.20;
  this.visible=opening>.08;
  this.pot.position.y=.035;
  this.pot.position.z=.58;
  this.growth.scale.setScalar(1);
  this.pot.visible=true;
  const filling=fx?.key==='soil'?ease(.30,.86,fx.progress):1;
  this.soil.visible=state.step>=2&&(fx?.key!=='soil'||fx.progress>.30);
  this.soil.position.y=.16+.94*filling;
  this.soil.scale.setScalar((.67+.33*this.soil.position.y/1.18-.025)/.96);
  const watering=fx?.key==='water'?ease(.3,.84,fx.progress):1;
  const wet=state.step>=5&&(state.step-5)%3===0?watering:0;
  this.soil.material.color.set('#82634e').lerp(new T.Color('#574332'),wet);
  this.seed.visible=false;
  const roundGrowth=fx?.key==='sun'?ease(.26,.94,fx.progress):1;
  this.stems.forEach((stem,index)=>{
   const growth=index===state.count/2-1?roundGrowth:1;
   stem.visible=index<state.count/2;
   stem.rotation.x=-(1-growth)*Math.PI/2;
  });
  this.leaves.forEach((leaf,index)=>{
   const leafGrowth=index>=state.count-2?roundGrowth:1;
   leaf.visible=index<state.count&&leafGrowth>.08;
   leaf.rotation.y=(index%2?-1:1)*(1-leafGrowth)*1.25;
   leaf.rotation.z=(index%2?-.22:.22)+(index%2?-.4:.4)*(1-leafGrowth);
  });
  this.flower.visible=state.done&&roundGrowth>.58;
  this.flower.scale.setScalar(.72);
  this.flower.rotation.x=-(1-ease(.58,1,roundGrowth))*Math.PI/2;
 }
 anchors(camera,width,height){
  const project=point=>{
   point.project(camera);
   return {x:(point.x+1)*width*.5,y:(1-point.y)*height*.5};
  };
  const mouth=project(this.pot.localToWorld(this.point.set(0,1.14,0)));
  const edge=project(this.pot.localToWorld(this.point.set(1.02,1.14,0)));
  const soil=project(this.pot.localToWorld(this.point.set(0,this.soil.position.y+.005,.035)));
  const frontLip=project(this.pot.localToWorld(this.point.set(0,1.18,1.00)));
  const foot=project(this.pot.localToWorld(this.point.set(0,.04,0)));
  const leaves=this.leaves.map(leaf=>project(leaf.localToWorld(this.point.copy(leaf.userData.labelOffset))));
  return {mouth,soil,frontLip,foot,radius:Math.abs(edge.x-mouth.x),leaves};
 }
}
