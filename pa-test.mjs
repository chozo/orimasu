// The tests simulate timing, decode failures and late browser events. Audible
// playback still depends on the browser, OS volume and sound output.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPA} from './dist/pa.mjs';
function setup(){
  const plays=[],utterances=[],cancelled=[];
  const voice={lang:'ja-JP',localService:true};
  const player={
    currentTime:0,paused:true,
    load(){this.currentTime=0},
    pause(){this.paused=true},
    play(){
      this.paused=false;
      return new Promise((resolve,reject)=>{
        plays.push({url:this.src,resolve,reject,started:this.onplaying,ended:this.onended,error:this.onerror});
      });
    }
  };
  const env={
    speechSynthesis:{
      speak(utterance){utterances.push(utterance)},
      cancel(){cancelled.push(1)},
      getVoices(){return [{lang:'en-US'},{lang:'ja-JP',localService:false},voice]}
    },
    SpeechSynthesisUtterance:class {constructor(text){this.text=text}}
  };
  const pa=createPA(player,env);
  return {pa,plays,utterances,cancelled,player,env,voice};
}
test('All five assets exist and each arrival starts just one local clip, never during preparation',async()=>{
  const {pa,plays,utterances,player}=setup();
  const assets=new Set();
  for(let i=1;i<=5;i++){
    pa.prepare(i);assert.equal(plays.length,i-1);assert.equal(pa.active,false);
    assert.equal(player.src,'./pa/'+i+'.mp3');
    const bytes=readFileSync(new URL('./dist/'+player.src,import.meta.url));
    assert(bytes.length>2000);assets.add(bytes.toString('base64'));
    pa.announce(i);
    const attempt=plays.at(-1);
    assert.equal(attempt.url,player.src);assert.equal(plays.length,i);
    attempt.started();attempt.resolve();await Promise.resolve();
    assert.equal(pa.active,true);player.currentTime=1.9;
    attempt.ended();assert.equal(pa.active,false);assert.equal(player.currentTime,0);
  }
  assert.equal(assets.size,5);assert.equal(utterances.length,0);
});
test('Speech fallback: correct Japanese readings, prefer local voice, no duplicate on two failure channels',async()=>{
  const {pa,plays,utterances,cancelled,voice}=setup();
  const names=['しんじゅく','おちゃのみず','あきはばら','あさくさばし','りょうごく'];
  for(let stage=1;stage<=5;stage++){
    pa.announce(stage);
    const attempt=plays.at(-1);
    attempt.error();attempt.reject();await Promise.resolve();
    assert.equal(utterances.length,stage);
    const say=utterances.at(-1);
    assert.equal(say.text,names[stage-1]+'に到着です。');
    assert.equal(say.lang,'ja-JP');assert.equal(say.voice,voice);
    say.onend();assert.equal(pa.active,false);
  }
  assert.equal(cancelled.length,0);
});
test('Interrupted or stale callbacks cannot speak after a pause, retry or station change',async()=>{
  const {pa,plays,utterances,cancelled,player}=setup();
  pa.announce(1);pa.stop();
  plays[0].reject();plays[0].error();await Promise.resolve();
  assert.equal(utterances.length,0);assert.equal(player.paused,true);
  pa.announce(1);pa.announce(2);
  plays[1].error();plays[1].ended();plays[1].reject();await Promise.resolve();
  assert.equal(utterances.length,0);assert.equal(pa.active,true);
  plays[2].started();plays[2].error();assert.equal(utterances.length,0);
  pa.announce(3);plays[3].reject();await Promise.resolve();
  assert.equal(utterances.length,1);const oldEnd=utterances[0].onend;
  pa.stop();pa.stop();assert.equal(cancelled.length,1);
  pa.announce(4);oldEnd();assert.equal(pa.active,true);
  plays[4].resolve();await Promise.resolve();pa.stop();
  assert.equal(pa.active,false);
});
test('Missing audio or Japanese voices is safe; no English substitution',()=>{
  const {env,utterances}=setup();
  const pa=createPA({},env);
  pa.announce(4);assert.equal(utterances.length,1);pa.stop();
  env.speechSynthesis.getVoices=()=>[{lang:'en-GB'}];
  pa.announce(3);assert.equal(utterances.length,1);assert.equal(pa.active,false);
  const silent=createPA({},{});
  silent.announce(1);assert.equal(silent.active,false);
});
