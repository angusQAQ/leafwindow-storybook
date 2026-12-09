import test from 'node:test';
import assert from 'node:assert/strict';
import {BackgroundMusic} from '../music.js';
import {setVolume,setMusicVolume} from '../sound-settings.js?v=storybook-20261209-12';
class FakeAudio extends EventTarget{
 constructor(){super();this.paused=true;this.src='';this.volume=1;}
 async play(){this.paused=false;}
 pause(){this.paused=true;}
}
function fixture(){
 globalThis.Audio=FakeAudio;
 globalThis.document=Object.assign(new EventTarget(),{hidden:false});
 const stored=new Map();globalThis.localStorage={getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,value)};
 setVolume(1);setMusicVolume(.25);const narration=new FakeAudio();return {music:new BackgroundMusic(narration),narration,stored};
}
test('music waits for interaction, loops, and ducks underneath narration',()=>{
 const {music,narration}=fixture();assert.equal(music.audio.src,'');assert.equal(music.audio.preload,'none');assert.equal(music.audio.loop,true);
 music.start();assert.equal(music.playing,true);assert.match(music.audio.src,/gentle-baby/);assert.equal(music.audio.volume,.03);
 narration.dispatchEvent(new Event('playing'));assert.equal(music.audio.volume,.00875);
 narration.dispatchEvent(new Event('ended'));assert.equal(music.audio.volume,.03);
 setVolume(0);assert.equal(music.audio.volume,.03);setMusicVolume(0);assert.equal(music.audio.volume,0);setMusicVolume(.25);setVolume(1);
});
test('music toggle persists and backgrounding pauses until the page returns',()=>{
 const {music,stored}=fixture();music.start();
 document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));assert.equal(music.playing,false);
 document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));assert.equal(music.playing,true);
 assert.equal(music.toggle(),false);assert.equal(music.playing,false);assert.equal(stored.get('leafwindow-music-enabled'),'false');
 assert.equal(new BackgroundMusic(new FakeAudio()).enabled,false);
});
