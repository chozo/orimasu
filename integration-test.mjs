// Run with node --test sim-test.mjs integration-test.mjs.
// Software rendering below executes the same camera, triangles and depth
// test as WebGL-free phones. A minimal virtual DOM is used for controls only;
// QA browser runs, not this harness, exercise CSS and real pointer capture.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createSim,advance,LIMIT,STAGES} from './dist/sim.mjs';
import {projector,rasterizer} from './dist/render.mjs';
import {drawScene} from './dist/scene.mjs';
test('A nearer solid hides a farther one in both draw orders',()=>{
  const a=new Uint8ClampedArray(48*48*4),b=new Uint32Array(a.buffer);
  const r=rasterizer(48,48,a),center=13*48+14;
  const paint=(z,col)=>r.tri(2,1,z,1,46,z,44,2,z,col);
  for(const nearFirst of [true,false]){
    r.begin();
    if(nearFirst){paint(.4,0xffff4411);paint(.21,0xffaaabbb)}
    else {paint(.21,0xffaaabbb);paint(.4,0xffff4411)}
    assert.equal(b[center],0xffff4411);assert(Math.abs(r.depthBuffer[center]-.4)<1e-6);
  }
});
test('Continuous perspective, character framing and door geometry',()=>{
  for(const [w,h,stage] of [[320,568,1],[830,512,2],[844,390,3],[375,815,4],[320,568,5],[844,390,5]]){
    const pixels=new Uint32Array(w*h),sink=rasterizer(w,h,pixels);
    const r=projector(w,h,sink);
    const s=createSim(1,stage);
    const a=drawScene(r,s,0);const still=pixels.slice();
    assert(a.player[0]>0&&a.player[0]<w);
    assert(a.player[1]>0&&a.player[1]<h);
    assert(new Set(pixels).size>200);
    assert(r.project(.1,1.6,2.6)[2]>r.project(.1,1.6,-2.1)[2]);
    advance(s,{},1.0);drawScene(r,s,1.0);
    assert.equal(s.open,1);
    let changed=0;for(let i=0;i<pixels.length;i++)if(pixels[i]!==still[i])changed++;
    assert(changed>w*h*.06,'Should see arrival, doors and changing people');
    for(const x of [-3.64,3.64]){
      s.player.x=x;s.player.z=2.6;
      const b=drawScene(r,s,1.2);
      assert(b.player[0]>0&&b.player[0]<w,'Player beyond side of camera');
    }
  }
});
test('Controller: two-finger push, one-hand drag, pause, loss, five keyboard clears, per-station retry and new journey',async()=>{
  const file=readFileSync(new URL('./dist/index.html',import.meta.url),'utf8');
  let tick=100,lastFrame,saved,muted='0';
  function element(){
    return {dataset:{},style:{setProperty(){}},clientWidth:320,clientHeight:568,
      classList:{toggle(){}},children:[],append(...args){this.children.push(...args)},setPointerCapture(){},setAttribute(){},
      getBoundingClientRect:()=>({width:122,height:122,left:0,top:0}),
      getContext:k=>k==='webgl'?null:{createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}},
      listeners:{},addEventListener(k,fn){this.listeners[k]=fn},
      querySelector:()=>element(),matches:()=>false
    };
  }
  const els=Object.fromEntries([...file.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],element()]));
  const win=globalThis.window=element(),doc=globalThis.document=element();
  doc.getElementById=id=>els[id];doc.createElement=element;
  const clips=[];
  Object.assign(els.announcement,{
    paused:true,currentTime:0,load(){},pause(){this.paused=true},
    play(){clips.push(this.src);this.paused=false;this.onplaying();return Promise.resolve()}
  });
  els.sound.blur=()=>{};
  Object.assign(globalThis,{
    matchMedia:()=>({matches:false}),performance:{now:()=>tick},requestAnimationFrame:fn=>lastFrame=fn,
    localStorage:{
      getItem(key){return key.includes('muted')?muted:null},
      setItem(key,value){if(key.includes('muted'))muted=value;else saved=+value}
    }
  });
  await import('./dist/main.mjs');
  const ui=els.game.dataset;
  const key=(key,down=true)=>win.listeners[down?'keydown':'keyup']({key,preventDefault(){}});
  const pointer=(id,event,n,x,y)=>els[id].listeners['pointer'+event]({pointerId:n,clientX:x,clientY:y,button:0,preventDefault(){}});
  const click=id=>els[id].onclick();
  const run=(n,dt=100)=>{for(let i=0;i<n;i++)lastFrame(tick+=dt)};
  assert.equal(ui.state,'ready');assert.deepEqual(clips,[]);
  click('start');assert.equal(ui.state,'arrival');
  assert.deepEqual(clips,['./pa/1.mp3']);assert.equal(els.alert.textContent,'新宿に到着です');
  click('pause');assert.equal(els.announcement.paused,true);click('resume');
  assert.equal(clips.length,1);assert.equal(ui.state,'arrival');
  click('sound');assert.equal(muted,'1');click('sound');assert.equal(muted,'0');
  assert.equal(clips.length,1);
  run(9);assert.equal(ui.state,'play');
  const baseX=+ui.x;
  pointer('stick','down',1,90,32);pointer('push','down',2,0,0);
  run(7);assert(+ui.stamina<.6);assert(+ui.x>baseX+.1);assert(+ui.push>.7);
  pointer('push','up',2);pointer('stick','up',1);run(4);
  assert(+ui.stamina>.6);assert.equal(+ui.push,0);
  pointer('board','down',3,100,300);pointer('board','move',3,192,180);
  run(4);assert(+ui.push>.5);
  win.listeners.blur();assert.equal(ui.state,'pause');
  const carry=[ui.left,ui.x,ui.z];
  run(42);assert.deepEqual([ui.left,ui.x,ui.z],carry);
  click('resume');run(4);assert.equal(+ui.push,0);
  run(110,200);assert.equal(ui.state,'lost');assert.equal(+ui.left,0);
  click('retry');assert.equal(+ui.stamina,1);assert.equal(+ui.left,LIMIT);
  assert.deepEqual(els.journey.children.map(el=>el.children[0].textContent),
    ['新宿','御茶ノ水','秋葉原','浅草橋','両国']);
  let total=0;
  for(let stage=1;stage<=5;stage++){
    assert.equal(ui.seed,'1');assert.equal(+ui.stage,stage);assert.equal(ui.state,'arrival');
    assert.equal(els.station.textContent,STAGES[stage-1].name);
    assert.equal(els.alert.textContent,STAGES[stage-1].name+'に到着です');
    assert.equal(clips.at(-1),'./pa/'+stage+'.mp3');
    if(stage===5){
      // Let the last train leave once to ensure the first four splits survive.
      run(110,200);assert.equal(ui.state,'lost');
      assert.equal(els.retry.hidden,false);assert.equal(els.next.hidden,true);
      assert.equal(els.journey.children.filter(el=>el.className==='passed').length,4);
      assert.equal(saved,undefined);
      key('enter');assert.equal(ui.state,'arrival');assert.equal(+ui.stage,stage);
      assert.equal(ui.seed,'1');assert.equal(+ui.left,LIMIT);
    }
    const ref=createSim(1,stage);
    for(let i=0;i<9;i++){advance(ref,{},.1);run(1)}
    assert.equal(ui.state,'play');
    key('w');
    for(let i=0;i<108&&ui.state==='play';i++){
      // A matching sim generates keyboard inputs only, not state mutations.
      const goal=ref.player.z>0&&ref.wave>.25?-.46*Math.sign(ref.waveX):0;
      const dx=goal-ref.player.x,x=Math.abs(dx)>.23?Math.sign(dx):0;
      const shove=ref.wave<.3&&ref.stamina>.16,norm=Math.hypot(x,1);
      key('d',x===1);key('a',x===-1);key(' ',shove);
      advance(ref,{x:x/norm,z:-1/norm,push:shove},.2);run(1,200);
      assert.equal(ui.x,ref.player.x.toFixed(3));assert.equal(ui.z,ref.player.z.toFixed(3));
    }
    assert.equal(ui.state,stage===5?'complete':'won');
    assert(+ui.z<=-.799);assert(+ui.left>0);total+=ref.time;
    const split=els.journey.children[stage-1];
    assert.equal(split.className,'passed');assert.equal(split.children[1].textContent,ref.time.toFixed(1)+'秒');
    if(stage<5){
      assert.match(els.result.textContent,/降りられた/);
      assert.equal(els.next.hidden,false);assert.equal(els.retry.hidden,true);
      assert.equal(els.next.textContent,STAGES[stage].name+'へ進む');
      if(stage===2)key('enter');else click('next');
    }
  }
  assert.equal(els.announcement.paused,true);
  assert.deepEqual(clips,[1,1,2,3,4,5,5].map(n=>'./pa/'+n+'.mp3'));
  assert.equal(els.result.textContent,'全5駅クリア！');
  assert.equal(els.stat.textContent,'合計 '+total.toFixed(1)+' 秒');
  assert.equal(saved,total);assert.equal(els.next.hidden,true);assert.equal(els.retry.hidden,false);
  click('retry');assert.equal(ui.stage,'1');assert.equal(ui.seed,'2');run(11);assert.equal(+ui.push,0);
  doc.hidden=true;doc.listeners.visibilitychange();assert.equal(ui.state,'pause');
  assert.equal(els.journey.children.filter(el=>el.className==='passed').length,0);
  click('title');assert.equal(ui.state,'ready');assert.equal(ui.seed,'1');assert.equal(ui.stage,'1');
  doc.hidden=false;
  assert.equal(clips.length,8);click('sound');assert.equal(muted,'1');
  click('start');assert.equal(els.alert.textContent,'新宿に到着です');
  assert.equal(clips.length,8);click('pause');click('title');click('start');
  assert.equal(clips.length,8);click('sound');assert.equal(clips.length,8);
  click('pause');click('title');click('start');assert.equal(clips.length,9);
  click('sound');assert.equal(els.announcement.paused,true);assert.equal(muted,'1');
});
