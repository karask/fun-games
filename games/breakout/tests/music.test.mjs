import test from 'node:test';
import assert from 'node:assert/strict';
import { createMusic, notesAt, melody, tempo, BARS } from '../music.mjs';
import { WORLDS } from '../worlds.mjs';
test('every world has a full song with a melody that fits its bars',()=>{
 for(const {id} of WORLDS)for(const boss of [false,true]){
  const kinds=new Set();let lead=0;
  for(let s=0;s<BARS*16;s++)for(const n of notesAt(id,boss,s)){kinds.add(n.kind);if(n.note!==undefined)assert.ok(n.note>=28&&n.note<=103,`${id} ${n.kind} ${n.note}`);if(n.kind==='lead')lead++;}
  assert.equal(kinds.size,7,id);assert.ok(lead>=16);assert.ok(tempo(id,boss)>60);
 }
 assert.deepEqual(melody('A4/4 -/2 | C5/2'),[{at:0,length:4,note:69},{at:6,length:2,note:72}]);
});
test('music hands notes over in time, frees them and stops',()=>{
 let started=0,freed=0;const nodes=[],param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
 const node=()=>({gain:param(),frequency:param(),detune:param(),delayTime:param(),connect(){},disconnect(){freed++},start(at){assert.ok(at>=context.currentTime);started++},stop(){}});
 const source=()=>{const n=node();nodes.push(n);return n};
 const context={currentTime:5,sampleRate:100,createGain:node,createBiquadFilter:node,createDelay:node,createOscillator:source,createBufferSource:source,createBuffer:()=>({getChannelData:()=>new Float32Array(40)})};
 const music=createMusic(context,{});music.play('city');assert.ok(music.playing);assert.ok(started>0&&started<40);
 const before=started;music.play('city');assert.equal(started,before);nodes.forEach(n=>n.onended());assert.ok(freed>=started*2);
 music.stop();assert.equal(music.playing,false);
});
