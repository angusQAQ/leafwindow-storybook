import {LessonPaper} from './lesson-paper.js?v=storybook-20261211-6';
import {GardenPaper} from './garden-paper.js?v=storybook-20261211-6';
import {storyShots} from './story-shots.js?v=storybook-20261211-6';
import {spreads} from './data.js?v=storybook-20261211-6';
import * as T from './vendor/three.module.js';
import {cropPrint,loadGenerated,ensureSpreadAssets,loadImage,mapPrint,inkSample,printTexture} from './generated-assets.js?v=storybook-20261211-6';
import {WholeActor} from './whole-actor.js?v=storybook-20261211-6';
import {printedCard} from './printed-card.js?v=storybook-20261211-6';
import {Spring,smootherstep as ease} from './vendor/paper-motion.js';
const paper='#fffaf0';
const leafRib=new T.Vector3(-1,.68,0).normalize();
const biteSites=[[-.34,.24],[-.53,.34],[-.72,.45],[-.91,.56]];
const views=[
 {x:-.28,y:1.6,z:.96},{x:.15,y:1.87,z:1.03},{x:.48,y:2.12,z:1.08},
 {x:-.28,y:1.95,z:1.07},{x:0,y:1.35,z:1.08},{x:-.9,y:1.74,z:1.08},
 {x:.28,y:1.8,z:1.05},{x:0,y:1.42,z:1},{x:-.65,y:1.28,z:1.09},
 {x:.32,y:1.65,z:1.02}
];
const decorations=[
 [[1,-4.8,.12,1.8,.55]],
 [[2,4.6,0,1.9,.75]],
 [[4,-4.2,0,1.6,.83]],
 [[1,-3.9,.04,1.6,.64],[2,4.5,0,2,.74]],
 [[3,3.65,0,-1.7,1.18],[3,-4.34,0,-1.8,.96]],
 [[2,4.2,0,1.28,.8],[4,-4.45,0,1.28,.86]],
 [[4,4.6,0,1.2,.84]],
 [[3,-4.25,0,-.65,1.16],[5,4.2,.68,-.55,.77]],
 [[3,4.2,0,-.12,1.25],[5,3.5,.68,-.77,.66],[4,-4.5,0,1.4,.8]],
 [[3,-4.45,0,-.6,1.45],[3,4.4,0,-1.2,1.05]]
];
const curtainedSpreads=new Set([0,1,2,6]);
const blocking=[
 [-4,.65,2.65,.2],[-2.05,.95,3.2,.35],[-3.5,.1,1.78,-.48],
 [-1.75,.98,1.15,.7],[0,0,0,0],[-2.17,1.15,2.95,.5],
 [-1.76,.9,1.5,.64],[-3.7,.8,3.5,.7],[-2.78,1.1,2.55,.55],[-1.62,1.05,1.9,.8]
];
export class PaperScene{
 async init(host){this.host=host;this.renderer=new T.WebGLRenderer({antialias:true,alpha:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1;host.prepend(this.renderer.domElement);this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(32,1,.1,100);this.camera.position.set(0,9.8,17);this.camera.lookAt(0,1,0);this.skyLight=new T.HemisphereLight('#fff7eb','#b2ad8d',1.1);this.scene.add(this.skyLight);const light=new T.DirectionalLight('#fff8e8',1.7);light.position.set(-6,11,8);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-10,right:10,top:10,bottom:-10});light.shadow.bias=-.0005;light.shadow.normalBias=.025;light.shadow.radius=4;this.scene.add(light);this.keyLight=light;const fill=new T.DirectionalLight('#edf0dc',.45);fill.position.set(0,5,10);this.scene.add(fill);this.fillLight=fill;
 this.dayTint=new T.Color('#fff8e8');this.nightTint=new T.Color('#638ac9');
 this.skyDay=new T.Color('#fff7eb');this.skyNight=new T.Color('#a2b9ea');
 this.vistaDay=new T.Color('#ffffff');this.vistaNight=new T.Color('#6d8cb0');
 this.assets=await loadGenerated();
 const titlePrint=await loadImage('assets/ui/story-title.webp');

 this.curtainPrints=[0,1].map(side=>cropPrint(this.assets.decor[0],side,0,2,1));this.assets.clay=inkSample(this.assets.plant[1]);this.assets.wood=inkSample(this.assets.environment[1]);this.assets.soil=inkSample(this.assets.plant[5]);this.book=new T.Group();this.scene.add(this.book);
 this.leftStack=new T.Group();this.book.add(this.leftStack);
 for(const side of [-1,1]){
  const group=side<0?this.leftStack:this.book;
  this.box(6.3,.16,7.7,'#6c8055',group,side*3.15,-.22,0);
  for(let i=0;i<5;i++)this.box(6.15,.035,7.4,i%2?'#e8d7b5':paper,group,side*3.075,-.12+i*.034,0);
 }
 this.makeHingedCover(titlePrint);
 this.makeContactShadows();
 const ground=this.box(200,.1,200,'#e9e1cf',this.scene,0,-.38,0);ground.receiveShadow=true;ground.material.dispose();ground.material=new T.ShadowMaterial({opacity:.17});ground.castShadow=false;
 this.sheets=[];
 this.pageRay=new T.Raycaster();
 this.pagePlane=new T.Plane(new T.Vector3(0,1,0),-.075);
 this.pageHit=new T.Vector3();
 for(const side of [-1,1]){
   const page=new T.PlaneGeometry(6.1,7.34,20,16);
   const position=page.attributes.position,uv=page.attributes.uv;
   for(let i=0;i<position.count;i++){
     const u=uv.getX(i);
     uv.setX(i,(u+(side>0?1:0))/2);
     const edge=side>0?u:1-u;
     position.setZ(i,.14*Math.pow(edge,9)+.035*Math.pow(1-edge,8));
   }
   page.computeVertexNormals();
   const sheet=new T.Mesh(page,new T.MeshStandardMaterial({map:this.assets.mat,roughness:1}));
   sheet.rotation.x=-Math.PI/2;sheet.position.set(side*3.06,.055,0);sheet.receiveShadow=true;sheet.castShadow=true;(side<0?this.leftStack:this.book).add(sheet);
   this.sheets.push({side,sheet,rest:position.array.slice(),lift:0,target:0,z:0});
 }
 const ribbon=this.cut([[0,0],[.32,0],[.32,-.7],[.16,-.55],[0,-.7]],'#bc7953',this.book,.022);
 ribbon.rotation.x=-Math.PI/2;ribbon.position.set(4.5,-.07,3.56);
 this.projected=new T.Vector3();this.shotView=new T.Vector3(0,1.75,1);this.fold=new Spring({value:0,hz:1.9,zeta:.58});this.fold.target=1;
 this.resize=()=>{this.needsCoverDraw=true;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;this.camera.aspect=w/h;const distance=Math.max(14.5,24/this.camera.aspect);this.camera.position.set(0,2+distance*.43,distance*.9);this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false)};this.observer=new ResizeObserver(this.resize);this.observer.observe(host);this.resize();this.setSpread(0,false);return this;}
 async ensureSpread(index){await ensureSpreadAssets(this.assets,index);if(index===7&&!this.moonPrint)this.moonPrint=cropPrint(this.assets.images['balcony-moon'],0,0,1,1);}
 makeHingedCover(title){
  const hinge=new T.Group();
  hinge.name='front-cover-hinge';
  hinge.position.y=.16;
  this.book.add(hinge);
  this.coverHinge=hinge;

  const board=this.box(6.30,.11,7.60,'#6c8055',hinge,3.12,0,0);
  const artwork=document.createElement('canvas');
  artwork.width=768;artwork.height=928;
  const paint=artwork.getContext('2d');
  paint.drawImage(this.assets.cover.image,0,0,artwork.width,artwork.height);
  const titleWidth=artwork.width*.78;
  const titleHeight=titleWidth*title.height/title.width;
  paint.drawImage(title,(artwork.width-titleWidth)/2,(artwork.height-titleHeight)/2,titleWidth,titleHeight);
  const face=new T.Mesh(new T.PlaneGeometry(6.29,7.58),new T.MeshStandardMaterial({
   map:printTexture(artwork),roughness:.94
  }));
  face.rotation.x=-Math.PI/2;face.position.set(3.12,.059,0);
  face.receiveShadow=true;hinge.add(face);
  this.coverFace=face;

  const lining=new T.Mesh(new T.PlaneGeometry(6.16,7.35),this.mat('#f9efd3'));
  lining.rotation.x=Math.PI/2;lining.position.set(3.10,-.057,0);
  hinge.add(lining);
  board.material.map=this.assets.cover;
  hinge.visible=false;
 }
 resetEnding(){
  if(!this.endingHinge)return;
  for(const item of this.endingItems)this.book.add(item);
  this.book.remove(this.endingHinge);this.endingHinge=null;this.endingItems=[];
  this.gardenCamera=true;
 }
 async closeBook(reduced){
  this.finishLessonTurn();
  this.scene.updateMatrixWorld(true);
  const hinge=new T.Group();hinge.name='right-to-left-closing-book';this.book.add(hinge);
  this.endingHinge=hinge;
  this.endingItems=this.book.children.filter(item=>item!==hinge&&item.isMesh&&item.position.x>0);
  for(const item of this.endingItems)hinge.add(item);
  const cover=this.coverHinge.clone(true);cover.visible=true;cover.rotation.z=0;cover.position.y=-.38;
  // The outside of the back cover faces the reader after closing to the left.
  const lining=cover.children[2];
  lining.material=this.coverFace.material;lining.rotation.z=Math.PI;
  hinge.add(cover);this.coverHinge.visible=false;
  this.world.visible=false;if(this.gardenPaper)this.gardenPaper.visible=false;
  const start=performance.now(),cameraStart=this.camera.position.clone();
  const draw=progress=>{
   hinge.rotation.z=Math.PI*progress;
   if(this.lessonPaper){
    this.lessonPaper.update(this.lessonPaper.step,20,Math.max(0,1-progress*5),reduced);
    this.lessonPaper.visible=progress<.2;
   }
   this.camera.position.copy(cameraStart);this.camera.position.x=-3.1*progress;
   this.camera.lookAt(-3.1*progress,.6,0);this.camera.updateProjectionMatrix();
   this.renderer.render(this.scene,this.camera);
  };
  if(reduced){draw(1);return;}
  await new Promise(resolve=>{
   const frame=now=>{const progress=ease(0,1400,now-start);draw(progress);if(progress<1)requestAnimationFrame(frame);else {this.fold.reset(1);this.setCoverPose();resolve();}};
   requestAnimationFrame(frame);
  });
 }
 closeCover(){
  this.coverProgress=0;
  this.needsCoverDraw=true;
  this.coverHinge.visible=true;
  this.fold.reset(0);
 }
 async openCover(reduced){
  if(reduced){
   this.coverProgress=1;
   this.setCoverPose();
   this.fold.reset(1);
   return;
  }
  const start=performance.now();
  await new Promise(resolve=>{
   const frame=now=>{
    this.coverProgress=ease(0,1110,now-start);
    if(this.coverProgress>.72)this.fold.target=1;
    if(this.coverProgress<1)requestAnimationFrame(frame);
    else {this.fold.reset(1);this.setCoverPose();resolve();}
   };
   requestAnimationFrame(frame);
  });
 }
 setCoverPose(){
  const progress=this.coverProgress??1;
  this.leftStack.visible=progress>.78;
  this.coverHinge.rotation.z=Math.PI*progress+(progress===0&&this.coverEdge?.045:0);
  this.leftStack.rotation.z=progress>.78?(progress-1)*Math.PI:0;
  this.coverHinge.visible=progress<.999;
  this.coverFace.material.emissive.set('#ddab42');
  this.coverFace.material.emissiveIntensity=this.coverGuided&&progress===0?.12:0;
  this.leftContact.material.opacity=.51*ease(.57,1,progress);
 }
 makeContactShadows(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const context=canvas.getContext('2d');
  context.shadowColor='#503218';
  context.shadowBlur=22;
  context.fillStyle='#503218';
  context.roundRect(29,31,198,191,12);
  context.fill();
  const texture=printTexture(canvas);
  for(const side of [-1,1]){
   const shadow=new T.Mesh(new T.PlaneGeometry(7.65,9.1),new T.MeshBasicMaterial({
    map:texture,transparent:true,opacity:.51,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
   }));
   shadow.rotation.x=-Math.PI/2;
   shadow.position.set(side*3.11+.12,-.322,.18);
   this.book.add(shadow);
   if(side<0)this.leftContact=shadow;
  }
 }
 coverBounds(){
  const rect=this.renderer.domElement.getBoundingClientRect();
  const points=[];
  for(const x of [0,6.25])for(const z of [-3.8,3.8]){
   const point=this.projected.set(x,.21,z).project(this.camera);
   points.push({x:rect.left+(point.x+1)*rect.width/2,y:rect.top+(1-point.y)*rect.height/2});
  }
  const left=Math.min(...points.map(point=>point.x)),right=Math.max(...points.map(point=>point.x));
  const top=Math.min(...points.map(point=>point.y)),bottom=Math.max(...points.map(point=>point.y));
  return {left,top,bottom,width:right-left,height:bottom-top};
 }
 actorAt(clientX,clientY){
  if(!this.world?.visible)return null;
  const rect=this.renderer.domElement.getBoundingClientRect();
  this.pageRay.setFromCamera({
   x:(clientX-rect.left)/rect.width*2-1,
   y:1-(clientY-rect.top)/rect.height*2
  },this.camera);
  const cast=[this.en,this.dou,this.caterpillar].filter(actor=>actor.visible);
  const visible=cast.flatMap(actor=>actor.children.filter(mesh=>mesh.visible));
  const hit=this.pageRay.intersectObjects(visible,false)[0];
  return hit?(hit.object.parent.kind||'caterpillar'):null;
 }
 mat(color){return new T.MeshStandardMaterial({color,map:this.assets?.paper??null,roughness:1,metalness:0,side:T.DoubleSide});}
 box(w,h,d,c,parent,x=0,y=0,z=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),this.mat(c));const wood=['#c6b18e','#c6a57c','#c3a17a','#a88c69','#cb9761'];if(wood.includes(c)){m.material.map=this.assets.wood;m.material.color.set('#fffaf0');}if(c==='#6c8055'){m.material.map=this.assets.cover;m.material.color.set('#fffaf0');}m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 cut(points,c,parent,depth=.028){const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:14});const m=new T.Mesh(g,[this.mat(c),this.mat('#c7b48c')]);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 person(kind){return new WholeActor(kind,this.assets.images,this.index);}
 leafGeometry(sites){
  const shape=new T.Shape();
  shape.moveTo(0,0);
  shape.bezierCurveTo(-.15,.52,-.85,.88,-1.28,.86);
  shape.bezierCurveTo(-1.16,.18,-.59,-.12,0,0);
  for(const [x,y] of sites){
   const hole=new T.Path();hole.absellipse(x,y,.072,.051,0,Math.PI*2,true);shape.holes.push(hole);
  }
  return new T.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:false,curveSegments:22});
 }
 leaf(parent,x,y,angle=0,damaged=false){const m=new T.Mesh(this.leafGeometry(damaged?[biteSites[2]]:[]),[this.mat('#89a760'),this.mat('#b5be8e')]);m.castShadow=true;m.receiveShadow=true;mapPrint(m,this.assets.plant[0]);m.position.set(x,y,0);m.rotation.z=angle;parent.add(m);const vein=this.box(.016,.72,.014,'#bfc48a',m,-.56,.37,.03);vein.rotation.z=-.95;for(let i=0;i<4;i++){const v=this.box(.01,.22,.012,'#a7b77d',m,-.3-i*.18,.2+i*.1,.032);v.rotation.z=i%2?-.4:1.4;}return m;}
 plant(parent){const g=new T.Group();parent.add(g);const pot=new T.Mesh(new T.CylinderGeometry(.65,.46,.68,10,1,true),this.mat('#c18b65'));pot.position.y=.38;pot.castShadow=true;pot.receiveShadow=true;g.add(pot);pot.material.map=this.assets.clay;pot.material.color.set('#fffaf0');const soil=new T.Mesh(new T.CylinderGeometry(.61,.61,.028,10),this.mat('#77604a'));soil.material.map=this.assets.soil;soil.material.color.set('#fffaf0');soil.position.y=.73;g.add(soil);this.box(.08,1.5,.045,'#7e9250',g,0,1.4,0);const leaves=[];for(let i=0;i<4;i++){const l=this.leaf(g,0,1.1+i*.33,i%2?Math.PI*.92:0,this.index>=1&&i===0);if(i%2)l.scale.y=-1;leaves.push(l);}const bud=printedCard(this.assets.plantCanvases[2],1.85,[.40,1],.035);
 bud.position.set(.018,1.56,.047);bud.rotation.z=-.43;bud.scale.setScalar(.31);
 bud.name='stem-bud';g.add(bud);
 g.userData={leaves,bud};return g;}
 window(parent){this.box(10.35,1.63,.12,'#e1c790',parent,0,-.42,-1.72);
 for(const x of [-4,-2,0,2,4])this.box(.045,1.52,.04,'#c19f72',parent,x,-.42,-1.63);
 const frame=printedCard(this.assets.environmentCanvases[0],3.9,[.5,1],.04);frame.position.set(0,.42,-1.58);frame.scale.x=2.4;parent.add(frame);for(const x of [-5.1,0,5.1])this.box(.13,4,.12,'#d8c6a5',parent,x,2,-1.7);this.box(10.4,.14,.18,'#c6b18e',parent,0,.45,-1.7);this.box(10.6,.15,.8,'#c6a57c',parent,0,.4,-1.35);this.box(10.4,.11,.15,'#e6d7bb',parent,0,4,-1.7);this.box(.07,.34,.12,'#a69d84',parent,.18,1.7,-1.55);
 if(curtainedSpreads.has(this.index))this.hangCurtains(parent);
 }
 hangCurtains(windowGroup){
  const panelHeight=3.57;
  const panelWidth=2.04;
  const rod=this.box(10.95,.075,.08,'#b69b65',windowGroup,0,4.16,-1.40);
  rod.name='curtain-rod';
  for(const [index,print] of this.curtainPrints.entries()){
   const side=index===0?-1:1;
   const panel=printedCard(print,panelHeight,[.5,1],.035);
   panel.name=index===0?'left-curtain':'right-curtain';
   panel.scale.x=panelWidth/(panelHeight*print.width/print.height);
   panel.position.set(side*4.60,.58,-1.36);
   windowGroup.add(panel);
  }
 }
 setSpread(index,render=true){if(this.lessonPaper)this.lessonPaper.visible=false;if(this.gardenPaper)this.gardenPaper.visible=false;this.index=index;
 const lines=spreads[index].sentences;
 this.cues=lines.reduce((ends,line)=>[...ends,ends.at(-1)+line.duration],[0]);
 if(this.world){this.book.remove(this.world);const shared=new Set([this.assets.paper,this.assets.cover,this.assets.pageEdges,this.assets.clay,this.assets.wood,this.assets.soil,...this.assets.environment,...this.assets.plant]);const released=new Set();this.world.traverse(o=>{o.geometry?.dispose();o.customDepthMaterial?.dispose();if(o.material){for(const m of(Array.isArray(o.material)?o.material:[o.material])){if(m.map&&!shared.has(m.map)&&!released.has(m.map)){m.map.dispose();released.add(m.map);}}}if(o.material){for(const m of(Array.isArray(o.material)?o.material:[o.material]))m.dispose();}});}this.world=new T.Group();this.book.add(this.world);this.world.position.y=.13;
 this.layers=[];
 const rear=new T.Group();rear.position.z=-3.25;this.world.add(rear);this.layers.push(rear);
 const middle=new T.Group();middle.position.z=-1.7;this.world.add(middle);this.layers.push(middle);
 const vista=printedCard(this.assets.hills,4.2,[.5,1],.055);
 vista.scale.x=11.8/(4.2*this.assets.hills.width/this.assets.hills.height);
 vista.position.set(0,index===4?.07:index<7?1.55:.02,0);rear.add(vista);
 this.vista=vista;
 if(index===7){
  this.sun=printedCard(this.assets.tools[5],.83,[.5,.5],.02);
  this.sun.material[0].emissive.set('#ffe1a1');
  this.sun.material[0].emissiveIntensity=.23;
  this.sun.castShadow=false;
  rear.add(this.sun);
  this.moon=printedCard(this.moonPrint,.95,[.5,.5],.018);
  this.moon.position.set(3.15,3.18,.07);
  this.moon.material[0].emissive.set('#dac89b');
  this.moon.material[0].emissiveIntensity=.26;
  this.moon.castShadow=false;
  this.moon.visible=false;
  rear.add(this.moon);
 }
 for(const [x,z,size] of [[-5.1,2.55,.41],[5.0,1.85,.48],[-4.6,-2,.33]]){
   const sprig=printedCard(this.assets.plantCanvases[0],size,[.5,1],.025);
   sprig.position.set(x,.03,z);this.world.add(sprig);
 }this.fold.reset(0);this.fold.target=1;this.en=this.person('en');this.dou=this.person('dou');this.world.add(this.en,this.dou);this.en.position.set(-2.65,0,.65);this.dou.position.set(2.65,0,.2);this.dou.visible=index!==0;this.pot=this.plant(this.world);this.pot.position.set(0,index<7?1.67:.1,index<7?-1.02:.3);if(index<7&&index!==4){this.pot.scale.setScalar(.75);const windowGroup=new T.Group();windowGroup.position.y=1.2;windowGroup.position.z=1.7;middle.add(windowGroup);this.window(windowGroup);}else if(index>=7){this.box(8.8,.12,2.2,'#c3a17a',this.world,0,.58,-.65);for(const x of[-3.7,3.7])this.box(.12,.6,.16,'#a88c69',this.world,x,.28,-.65);for(let i=-5;i<=5;i++)this.box(.06,1.5,.04,'#b7c0a0',this.world,i,.9,-1.8);this.box(10.5,.08,.08,'#9eaf88',this.world,0,1.65,-1.8);this.pot.position.y=.68;const rail=printedCard(this.assets.environmentCanvases[2],1.7,[.5,1],.035);rail.position.set(0,.1,-1.7);rail.scale.x=2.8;this.world.add(rail);}
 for(const [part,x,y,z,height] of decorations[index]){
  const panel=printedCard(this.assets.decor[part],height,[.5,1],.035);
  panel.position.set(x,y,z);
  this.world.add(panel);
 }
 if(index===0){
  this.sprouts=[-.21,-.01,.22].map((x,i)=>{
   const blade=this.leaf(this.pot,x,.74,(i-1)*.17);
   blade.position.z=.22;
   blade.children.forEach(child=>child.visible=false);
   return blade;
  });
 }
 this.pot.userData.bud.visible=index>=6&&index<=8;
 if(index>=8){
  const bud=this.pot.userData.bud;
  const newLeaf=this.leaf(this.pot,bud.position.x,bud.position.y,.27);
  newLeaf.name='unfolding-new-leaf';
  newLeaf.position.z=bud.position.z;
  newLeaf.visible=index===9;
  this.pot.userData.newLeaf=newLeaf;
 }
 if(index===4){
  this.en.visible=this.dou.visible=this.pot.visible=false;
  this.observation=new T.Group();
  this.observation.position.set(2.25,.49,.75);this.observation.scale.setScalar(4.2);
  this.world.add(this.observation);
  this.biteLeaf=this.leaf(this.observation,0,0);
  this.biteLeaf.children.forEach(child=>child.visible=false);
  this.box(.35,.12,1.05,'#adbe80',this.world,1.95,.08,1);
 }
 this.caterpillar=new T.Group();this.world.add(this.caterpillar);
 const print=printedCard(this.assets.plantCanvases[3],index===4?.66:.24,index===4?[.89,.56]:[.24,0],.034);
 print.scale.x=-1;
 this.caterpillar.add(print);
 this.caterpillar.visible=index>=4&&index!==5&&index!==6;
 if(index===3){
  const silhouette=cropPrint(this.assets.plantCanvases[3],0,0,2,1);
  const context=silhouette.getContext('2d');
  context.globalCompositeOperation='source-in';
  context.fillStyle='#294527';context.fillRect(0,0,silhouette.width,silhouette.height);
  this.hiddenShape=printedCard(silhouette,.18,[.5,.5],.007);
  this.hiddenShape.position.set(-.48,.32,.047);
  this.hiddenShape.visible=false;
  this.pot.userData.leaves[0].add(this.hiddenShape);
 }
 this.notebook=index===8?this.makeSketchbook():null;
 this.damage=0;if(render)this.drawFrame(0,0,0);
 }
 hoverPage(clientX,clientY){
  for(const page of this.sheets)page.target=0;
  if(clientX===undefined||this.turnLeaf||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const rect=this.renderer.domElement.getBoundingClientRect();
  this.pageRay.setFromCamera({
   x:(clientX-rect.left)/rect.width*2-1,
   y:1-(clientY-rect.top)/rect.height*2
  },this.camera);
  const hit=this.pageRay.ray.intersectPlane(this.pagePlane,this.pageHit);
  if(!hit||Math.abs(hit.x)<4.8||Math.abs(hit.x)>6.32||Math.abs(hit.z)>3.85)return;
  const page=this.sheets[hit.x<0?0:1];
  page.target=.22+.6*ease(4.8,6.15,Math.abs(hit.x));
  page.z=Math.max(-3.55,Math.min(3.55,hit.z));
 }
 animateEdges(dt){
  for(const page of this.sheets){
   const next=T.MathUtils.lerp(page.lift,page.target,1-Math.exp(-17*dt));
   if(Math.abs(page.lift-next)<.001&&Math.abs(page.lift-page.target)<.008)continue;
   page.lift=next;
   const geometry=page.sheet.geometry,positions=geometry.attributes.position,uv=geometry.attributes.uv;
   for(let i=0;i<positions.count;i++){
    const offset=i*3;
    const horizontal=page.side>0?uv.getX(i)*2-1:1-uv.getX(i)*2;
    const along=Math.max(0,1-Math.abs(-page.rest[offset+1]-page.z)/3.4);
    const bend=page.lift*Math.pow(horizontal,6)*along*along;
    positions.setXYZ(i,page.rest[offset]-page.side*bend*.23,page.rest[offset+1],page.rest[offset+2]+bend);
   }
   positions.needsUpdate=true;geometry.computeVertexNormals();
  }
 }
 activateGarden(){
  if(this.lessonPaper)this.lessonPaper.visible=false;
  if(!this.gardenPaper){
   this.gardenPaper=new GardenPaper(this);
   this.book.add(this.gardenPaper);
  }
  this.world.visible=false;
  this.nightAmount=0;
  this.tintDaylight();
  this.fold.reset(0);this.fold.target=1;
 }
 renderGarden(state,fx,dt){
  this.setCoverPose();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rise=reduced?1:this.stepFold(dt);
  this.gardenPaper.update(state,fx,rise);
  this.gardenCamera=true;
  const portrait=this.host.clientWidth<this.host.clientHeight;
  const short=this.host.clientHeight<330;
  this.camera.position.set(0,7.8,10.3);
  this.camera.zoom=short?1.03:portrait?1.24:1.36;
  this.camera.lookAt(0,2.10,.58);
  this.camera.updateProjectionMatrix();
  this.animateTurn();
  this.renderer.render(this.scene,this.camera);
  return this.gardenPaper.anchors(this.camera,this.host.clientWidth,this.host.clientHeight);
 }
 activateLesson(){
  if(this.gardenPaper)this.gardenPaper.visible=false;
  this.world.visible=false;
  if(!this.lessonPaper){this.lessonPaper=new LessonPaper(this);this.book.add(this.lessonPaper);}
  this.lessonPaper.rotation.z=0;this.lessonPaper.visible=true;this.fold.reset(0);this.fold.target=1;this.nightAmount=0;this.tintDaylight();
 }
 renderLesson(step,time,dt){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  this.setCoverPose();this.gardenCamera=true;
  this.lessonPaper.update(step,time,reduced||this.fold.target!==0?1:this.stepFold(dt),reduced);
  const portrait=this.host.clientWidth<600||this.host.clientWidth<this.host.clientHeight;
  this.lessonPaper.scale.setScalar(portrait?.82:1);
  this.camera.position.set(0,portrait?9.5:8.2,portrait?15.1:13.1);
  this.camera.zoom=portrait?1.0:1.08;this.camera.lookAt(0,1.2,0);this.camera.updateProjectionMatrix();
  this.animateTurn();this.renderer.render(this.scene,this.camera);
  return this.lessonPaper.hotspots(this.camera,this.host.clientWidth,this.host.clientHeight);
 }
 stepFold(dt){
  let remaining=Math.max(0,Math.min(.5,dt));
  while(remaining>0){const step=Math.min(1/120,remaining);this.fold.step(step);remaining-=step;}
  return this.fold.x;
 }
 finishTurn(){
  if(this.turnLeaf){this.book.remove(this.turnLeaf);this.turnLeaf.geometry.dispose();this.turnLeaf.material.dispose();this.turnLeaf=null;}
  this.turnContent=null;
 }
 finishLessonTurn(){
  this.turnContent=null;
  if(this.turnLeaf){this.book.remove(this.turnLeaf);this.turnLeaf.geometry.dispose();this.turnLeaf.material.dispose();this.turnLeaf=null;}
  if(this.lessonPaper){this.lessonPaper.rotation.z=0;this.lessonPaper.visible=true;}
  this.fold.reset(0);this.fold.target=1;
 }
 beginTurn(direction=1){
  // Only carry content belonging to the outgoing spread, never a newly mounted lesson.
  this.turnContent=this.lessonPaper?.visible?this.lessonPaper:null;
  const edge=this.sheets[direction>0?1:0];
  this.turnCurl={z:edge.z,lift:edge.lift};
  edge.target=0;
  const geometry=new T.PlaneGeometry(6.1,7.3,36,12);
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,(uv.getX(i)+(direction>0?1:0))/2);
  this.turnLeaf=new T.Mesh(geometry,new T.MeshStandardMaterial({
   map:this.assets.mat,color:'#fff3d7',side:T.DoubleSide,roughness:1
  }));
  this.turnLeaf.castShadow=true;this.book.add(this.turnLeaf);
  this.turnDirection=direction;this.turnStart=performance.now();
 }
 animateTurn(){
  if(!this.turnLeaf)return;
  const progress=ease(0,500,performance.now()-this.turnStart);
  const geometry=this.turnLeaf.geometry,position=geometry.attributes.position;
  for(let i=0;i<position.count;i++){
   const u=(i%37)/36,z=(Math.floor(i/37)/12-.5)*7.3;
   const angle=Math.PI*progress + Math.sin(Math.PI*progress)*u*.48;
   const along=Math.max(0,1-Math.abs(z-this.turnCurl.z)/3.4);
   const curl=this.turnCurl.lift*(1-progress)*Math.pow(u,6)*along*along;
   position.setXYZ(i,this.turnDirection*u*6.1*Math.cos(angle),.15+u*6.1*Math.sin(angle)+curl,z);
  }
  if(this.turnContent){
   this.turnContent.rotation.z=this.turnDirection*Math.PI*progress;
  }
  position.needsUpdate=true;geometry.computeVertexNormals();
  if(progress===1){
   this.book.remove(this.turnLeaf);geometry.dispose();this.turnLeaf.material.dispose();this.turnLeaf=null;this.turnContent=null;
  }
 }
 fitVisibleCharacters(){
  this.scene.updateMatrixWorld(true);this.camera.updateMatrixWorld(true);
  let extent=1;
  for(const actor of [this.en,this.dou]){
   const mesh=actor?.currentMesh;if(!actor?.visible||!mesh?.visible)continue;
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();const bounds=mesh.geometry.boundingBox;
   for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    this.projected.set(x,y,z);mesh.localToWorld(this.projected);this.projected.project(this.camera);
    extent=Math.max(extent,Math.abs(this.projected.x)/.92,Math.abs(this.projected.y)/.92);
   }
  }
  if(extent>1){this.camera.zoom/=extent;this.camera.updateProjectionMatrix();}
 }
 drawFrame(t,dt,voice,sentence){
 if(this.gardenCamera){this.gardenCamera=false;this.resize();}
 if(!this.world)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const f=reduced?1:this.stepFold(dt);
 this.world.visible=f>.43;
 this.world.rotation.x=-(1-f)*1.15;
 this.layers.forEach((layer,index)=>layer.rotation.x=-(1-ease(.05+index*.13,1,f))*.57);
 const [ex,ez,dx,dz]=blocking[this.index];
 this.en.position.set(ex,0,ez);this.dou.position.set(dx,0,dz);
 const firstLine=this.cues[1];
 const enTime=this.index===0||this.index===7?t*6/firstLine:t;
 this.en.setScenePose(this.index,enTime);this.dou.setScenePose(this.index,t);
 for(const actor of [this.en,this.dou]){
  const isSpeaking=voice===actor.kind&&actor.visible;
  actor.rotation.z=isSpeaking&&!reduced?Math.sin(t*9)*.025:0;
 }
 const [start,second,third,fourth,end]=this.cues;
 if(this.index===0){
  const walk=ease(start,second*.72,t),place=ease(second*.68,second,t);
  this.en.position.x=-4+walk*1.4;
  this.en.position.z=.65-walk*.69;
  this.pot.position.set(this.en.position.x+.5+place*.35,2.05-place*.38,T.MathUtils.lerp(this.en.position.z+.08,-1.02,place));
  const emergence=ease(second,third,t);
  this.sprouts.forEach((blade,i)=>{
   const growth=ease(second+i*.21,third,t);
   blade.visible=emergence>0;
   blade.scale.set(.17,.025+growth*(.64-i*.09),1);
  });
 }
 if(this.index===1){
  const walkStart=third+.12;
  const arrival=fourth-.18;
  const walking=ease(walkStart,arrival,t);
  this.dou.position.set(T.MathUtils.lerp(4.85,1.48,walking),0,T.MathUtils.lerp(.95,-.24,walking));
  const step=t<walkStart?0:t>=arrival?4:1+Math.floor((t-walkStart)*5)%2;
  this.dou.show('dou-actions',step);
 }
 if(this.index===2){
  const inspection=T.MathUtils.clamp((t-second)/(third-second),0,1);
  const walk=ease(.16,.79,inspection);
  this.dou.position.set(2.62-1.14*walk,0,.55-1.44*walk);
  if(t>=second){
   const step=inspection<.12?0:inspection<.23?1:inspection<.78?2+Math.floor(inspection*11)%2:inspection<.92?4:5;
   this.dou.show('dou-window',step);
  }
 }
 if(this.index===3){
  const inspect=ease(second,third,t);
  const glimpse=ease(third,fourth,t);
  const leaf=this.pot.userData.leaves[0];
  const isClose=t>=third;
  leaf.rotation.y=inspect*-.64+glimpse*.28;
  this.hiddenShape.visible=isClose;
  this.hiddenShape.position.x=-.38-glimpse*.22;
  this.en.position.x-=inspect*.28;
  this.dou.position.x+=inspect*.23;
 }
 if(this.index===5)this.en.position.x+=ease(start,second,t)*.45;
 if(this.index===6){
  this.en.show('stem-pointing',0);
  this.dou.show('stem-pointing',0);
  const attention=ease(third,fourth,t);
  this.en.position.set(-1.19+attention*.065,0,-.58-attention*.09);
  this.dou.position.set(1.24,0,-.71);
 }
 this.nightAmount=0;
 if(this.index===7){
  const walk=ease(start,second,t),rest=ease(second*.65,second,t);
  this.en.position.x=-3.7+walk*1.1;
  this.pot.position.set(this.en.position.x+.58+rest*1.96,1.85-rest*1.17,T.MathUtils.lerp(this.en.position.z+.08,0,rest));
  this.animateBalcony(t,third,fourth,end);
 }
 this.tintDaylight();
 if(this.index===8){
  const growth=ease(third,fourth,t);
  const {bud,newLeaf}=this.pot.userData;
  const unfold=ease(.13,.93,growth);
  bud.rotation.z=-.43+.31*unfold;
  bud.visible=unfold<.56;
  newLeaf.visible=unfold>.07;
  newLeaf.quaternion.setFromAxisAngle(leafRib,1.48*(1-unfold));
  newLeaf.rotateZ(.27);
  newLeaf.scale.set(1,1,1);
  this.showSketchbook(t,fourth,end);
  this.caterpillar.scale.setScalar(1+ease(second,third,t)*.6);
 }
 if(this.index===9){
  this.dou.position.x=2.65-ease(second,third,t)*1.5;
  const progress=(t-second)/(third-second);
  const wave=progress<0?0:progress<.17?1:progress<.84?2+Math.floor(progress*12)%3:5;
  this.dou.show('dou-wave',wave);
 }
 if(this.index===4){
  this.animateBites(t,second,third,fourth);
 }else if(this.caterpillar.visible){
  this.caterpillar.position.copy(this.pot.position);
  this.caterpillar.position.x-=.5-ease(0,6,t)*.24;
  this.caterpillar.position.y+=this.pot.scale.y*1.45;
  this.caterpillar.position.z+=this.index===3?-.12:.08;
 }
 this.setCoverPose();
 this.animateEdges(dt);
 this.animateTurn();
 const view=views[this.index];
 const reveal=ease(.25,1,f);
 const open=this.coverProgress??1;
 const closedTarget=this.camera.aspect>1.28?5.23:3.12;
 const shot=storyShots[this.index]?.[sentence];
 const [x,y]=shot?this.shotSubject(shot.subject):[view.x,view.y];
 const focusedLeaf=shot?.subject==='hiddenGreen';
 const zoomLimit=this.camera.aspect<1.18?(focusedLeaf?2.16:1.82):(focusedLeaf?2.67:2.32);
 const zoom=shot?Math.min(shot.zoom,zoomLimit):view.z;
 const easing=reduced||open===0?1:1-Math.exp(-dt*7.2);
 this.shotView.x=T.MathUtils.lerp(this.shotView.x,x,easing);
 this.shotView.y=T.MathUtils.lerp(this.shotView.y,y,easing);
 this.shotView.z=T.MathUtils.lerp(this.shotView.z,zoom,easing);
 this.camera.zoom=T.MathUtils.lerp(.96,1+(this.shotView.z-1)*reveal,open);
 this.camera.lookAt(T.MathUtils.lerp(closedTarget,this.shotView.x*reveal,open),.80+open*(.95+(this.shotView.y-1.75)*reveal),0);
 this.camera.updateProjectionMatrix();
 if(open>=.999&&f>.95)this.fitVisibleCharacters();
 this.renderer.render(this.scene,this.camera);
 }
 makeSketchbook(){
  const book=new T.Group();
  book.name='held-observation-sketchbook';
  book.visible=false;
  this.world.add(book);
  const paperWidth=.55,paperHeight=.43;
  const marks=this.assets.plantCanvases[0];

  const page=(colors)=>{
   const canvas=document.createElement('canvas');
   canvas.width=252;canvas.height=202;
   const pen=canvas.getContext('2d');
   pen.fillStyle='#faf0d2';pen.fillRect(0,0,252,202);
   colors.forEach((color,index)=>{
    const leaf=document.createElement('canvas');
    leaf.width=leaf.height=104;
    const wash=leaf.getContext('2d');
    wash.drawImage(marks,2,3,100,98);
    wash.globalCompositeOperation='source-atop';
    wash.fillStyle=color;
    wash.fillRect(0,0,104,104);
    pen.save();
    pen.translate(colors.length===1?123:75+index*97,97+index*10);
    pen.rotate(index*.45-.3);
    pen.drawImage(leaf,-49,-52,98,104);
    pen.restore();
   });
   const face=new T.Mesh(new T.PlaneGeometry(paperWidth,paperHeight),new T.MeshBasicMaterial({
    map:printTexture(canvas),side:T.DoubleSide
   }));
   return face;
  };

  const left=page(['#94ad68af']);left.position.x=-.295;book.add(left);
  const right=page(['#376747ab','#798e36a0']);right.position.x=.295;book.add(right);
  const turning=new T.Group();turning.position.set(.018,0,.013);
  const first=page(['#b2bb79b2']);first.position.x=paperWidth*.50;
  turning.add(first);book.add(turning);
  book.userData.turning=turning;
  return book;
 }
 showSketchbook(t,showStart,showEnd){
  const progress=ease(showStart,showEnd,t);
  const presenting=t>=showStart;
  this.notebook.visible=presenting;
  if(!presenting)return;
  this.en.show('en-show-notebook',0);
  const reveal=ease(.03,.31,progress);
  this.en.position.z=.76+reveal*.31;
  this.notebook.position.copy(this.en.position).add(this.projected.set(.009,1.68,.052));
  this.notebook.userData.turning.rotation.y=-Math.PI*ease(.29,.82,progress);
 }
 animateBites(t,second,third,fourth){
  const times=[second*.62,second+(third-second)*.47,third+(fourth-third)*.29,third+(fourth-third)*.80];
  const count=times.filter(time=>t>=time).length;
  const target=Math.min(count,times.length-1);
  const [siteX,siteY]=biteSites[target];
  const [fromX,fromY]=biteSites[target-1]??[siteX+.13,siteY-.076];
  const depart=target===0?0:times[target-1]+.36;
  const approach=ease(depart,times[target],t);
  const x=T.MathUtils.lerp(fromX,siteX,approach);
  const y=T.MathUtils.lerp(fromY,siteY,approach);
  const leafStage=this.observation;
  this.caterpillar.position.set(
   leafStage.position.x+x*leafStage.scale.x,
   leafStage.position.y+y*leafStage.scale.y,
   leafStage.position.z+.15
  );
  this.caterpillar.rotation.z=-.43+Math.sin(t*21)*.047;
  if(count===this.damage)return;
  this.damage=count;
  this.biteLeaf.geometry.dispose();
  this.biteLeaf.geometry=this.leafGeometry(biteSites.slice(0,count));
  mapPrint(this.biteLeaf,this.assets.plant[0]);
 }
 animateBalcony(t,observeStart,drawingStart,drawingEnd){
  const dayProgress=T.MathUtils.clamp((t-observeStart)/(drawingStart-observeStart),0,1);
  const dusk=ease(.05,.40,dayProgress);
  const dawn=ease(.56,.93,dayProgress);
  this.nightAmount=dusk*(1-dawn);
  this.moon.visible=this.nightAmount>.05;
  this.moon.material[0].opacity=this.nightAmount;
  this.moon.position.set(-2.8+5.6*dayProgress,2.25+Math.sin(Math.PI*dayProgress)*1.48,.065);
  const rising=dayProgress>.55;
  const sunMotion=rising?ease(.67,.99,dayProgress):ease(.02,.43,dayProgress);
  this.sun.position.set(rising?-3.35+1.70*sunMotion:1.58+2.12*sunMotion,
   rising?1.99+1.75*sunMotion:3.74-1.65*sunMotion,.08);
  const sunlight=rising?ease(.64,.87,dayProgress):1-ease(.16,.4,dayProgress);
  this.sun.visible=sunlight>.025;
  this.sun.material[0].opacity=sunlight;
  this.drawingProgress=T.MathUtils.clamp((t-drawingStart)/(drawingEnd-drawingStart),0,1);
  const drawing=t>=drawingStart;
  for(const [index,actor] of [this.en,this.dou].entries()){
   actor.visible=this.nightAmount<.79;
   if(t<observeStart)continue;
   const progress=T.MathUtils.clamp(this.drawingProgress*(index===0?1.08:1.04)-index*.08,0,1);
   const sequence=[0,1,2,3,4,5,1,3,4,5];
   const frame=drawing?sequence[Math.min(sequence.length-1,Math.floor(progress*sequence.length))]:0;
   actor.show(actor.kind+'-drawing',frame);
   actor.position.z+=ease(.64,.97,dayProgress)*.17;
  }
 }
 tintDaylight(){
  const amount=this.nightAmount??0;
  this.skyLight.color.copy(this.skyDay).lerp(this.skyNight,amount);
  this.skyLight.intensity=1.1-.48*amount;
  this.keyLight.color.copy(this.dayTint).lerp(this.nightTint,amount);
  this.keyLight.intensity=1.7-1.28*amount;
  this.fillLight.intensity=.45-.18*amount;
  this.vista.material[0].color.copy(this.vistaDay).lerp(this.vistaNight,amount);
 }
 shotSubject(subject){
  const pot=this.pot.position, en=this.en.position, dou=this.dou.position;
  switch(subject){
   case 'carry':return [(en.x+pot.x)*.43+.95,1.76];
   case 'grass':return [pot.x, pot.y+.81];
   case 'leaf':return [pot.x-.28,pot.y+1.18];
   case 'leafBack':return [pot.x-.47,pot.y+1.35];
   case 'stem':return [pot.x+.12,pot.y+1.07];
   case 'bud':{
    const point=this.pot.userData.bud.getWorldPosition(this.projected);
    return [point.x+.12,point.y+.26];
   }
   case 'drawing':return [(en.x+dou.x)*.49+(ease(.16,.88,this.drawingProgress)-.5)*1.52,1.56];
   case 'pot':return [pot.x,pot.y+.68];
   case 'en':return [en.x,2.85];
   case 'dou':return [dou.x,2.88];
   case 'arrival':return [(pot.x+dou.x)*.48,1.75];
   case 'windowRight':return [1.94,2.98];
   case 'latch':return [.19,2.89];
   case 'budAndDou':return [pot.x+.34,pot.y+1.43];
   case 'hiddenGreen':{
    const point=this.hiddenShape.getWorldPosition(this.projected);
    return [point.x-.10,point.y+.07];
   }
   case 'caterpillar':return [this.caterpillar.position.x-.12,this.caterpillar.position.y+.44];
   case 'leafClose':return [-.38,1.72];
   case 'biteTrail':return [this.caterpillar.position.x+.48,this.caterpillar.position.y+.17];
   case 'enAndPlant':return [(en.x+pot.x)*.5,2.25];
   case 'children':return [(en.x+dou.x)*.48,1.71];
   case 'notebook':return [this.notebook.position.x,this.notebook.position.y+.29];
   case 'peephole':return [en.x+.48,2.88];
   default:return [views[this.index].x,views[this.index].y];
  }
 }
 speakerAnchor(voice){
  const actor=voice==='en'?this.en:voice==='dou'?this.dou:null;
  if(!actor?.visible||!this.world.visible)return null;
  const printedPose=actor.children.find(mesh=>mesh.visible);
  if(!printedPose)return null;
  const geometry=printedPose.geometry;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const bounds=geometry.boundingBox;
  this.projected.set((bounds.min.x+bounds.max.x)*.5,bounds.max.y,.05);
  printedPose.localToWorld(this.projected);
  this.projected.project(this.camera);
  return {x:(this.projected.x+1)*50,y:(1-this.projected.y)*50};
 }
 render(t,dt,voice,sentence){
  const moment=this.captureTime??t,now=performance.now();
  const key=[this.index,moment,voice,sentence,this.coverProgress,this.coverGuided,this.coverEdge].join(':');
  const changed=this.needsCoverDraw||this.gardenCamera||key!==this.lastDrawKey;
  if(changed)this.lastVisualChange=now;
  const moving=this.turnLeaf||Math.abs(this.fold.x-this.fold.target)>.001||Math.abs(this.fold.v)>.01||this.sheets.some(page=>Math.abs(page.lift-page.target)>.001);
  if(!changed&&!moving&&now-this.lastVisualChange>500)return;
  this.drawFrame(moment,dt,voice,sentence);this.lastDrawKey=key;this.needsCoverDraw=false;
 }
}
