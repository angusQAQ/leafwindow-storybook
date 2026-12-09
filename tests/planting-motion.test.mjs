import test from 'node:test';
import assert from 'node:assert/strict';
import {pourPose,transformToolPoint,particlePoint,outlets} from '../planting-motion.js';
const points={mouth:{x:400,y:300},soil:{x:400,y:307},radius:80};
test('pouring particles start at each transformed bag opening or watering nozzle',()=>{
 for(const key of ['soil','fertilizer','water']){
  const pose=pourPose(key,.5,points,{x:100,y:400},140,1.1);
  const tip=transformToolPoint(pose,outlets[key].u,outlets[key].v);
  assert.deepEqual(tip,pose.outlet);
  assert.ok(Math.abs(tip.x-points.soil.x)<points.radius);
  assert.ok(tip.y<points.soil.y-40);
 }
});
test('watering spout faces into the pot and bags tip toward it',()=>{
 const water=pourPose('water',.5,points,{x:100,y:400},140,.8);
 assert.equal(water.flip,-1);assert.ok(water.rotation<0);assert.ok(water.outlet.x<water.x);
 for(const key of ['soil','fertilizer']){const bag=pourPose(key,.5,points,{x:100,y:400},140,1.1);assert.ok(bag.rotation>Math.PI/2);assert.ok(bag.outlet.x>bag.x);}
});
test('a ballistic grain leaves the outlet and lands at the soil target',()=>{
 const source={x:420,y:190},target={x:400,y:307};
 assert.deepEqual(particlePoint(source,target,0),source);
 assert.deepEqual(particlePoint(source,target,1),target);
 const half=particlePoint(source,target,.5);assert.equal(half.x,410);assert.ok(half.y<target.y);
});
