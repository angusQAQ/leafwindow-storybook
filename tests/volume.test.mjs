import test from 'node:test';
import assert from 'node:assert/strict';
import {getVolume,setVolume,subscribeVolume,getNarrationVolume,setNarrationVolume,getMusicVolume,setMusicVolume} from '../sound-settings.js';
test('master volume updates subscribers, clamps values and preserves mute',()=>{
 const seen=[];const unsubscribe=subscribeVolume(v=>seen.push(v));
 setVolume(.32);assert.equal(getVolume(),.32);assert.equal(seen.at(-1),.32);
 setVolume(0);assert.equal(getVolume(),0);setVolume(-2);assert.equal(getVolume(),0);
 setVolume(2);assert.equal(getVolume(),1);const count=seen.length;setVolume(NaN);assert.equal(seen.length,count);
 unsubscribe();setVolume(.8);assert.equal(seen.length,count);setVolume(1);
});

test('narration, music and effects volumes are independent',()=>{
 setVolume(.7);setNarrationVolume(.9);setMusicVolume(.12);
 assert.equal(getVolume(),.7);assert.equal(getNarrationVolume(),.9);assert.equal(getMusicVolume(),.12);
 setMusicVolume(0);assert.equal(getNarrationVolume(),.9);assert.equal(getVolume(),.7);
 setVolume(1);setNarrationVolume(1);setMusicVolume(.25);
});
