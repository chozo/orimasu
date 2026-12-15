import {createSim,advance,STAGES} from './sim.mjs';
import {attachRenderer} from './render.mjs';
import {drawScene} from './scene.mjs';
import {createPA} from './pa.mjs';
const $=id=>document.getElementById(id);
const game=$('game'),board=$('board'),stick=$('stick'),push=$('push');
const gpu=attachRenderer(board);
game.dataset.renderer=gpu.hardware?'webgl':'software-3d';
const coarse=matchMedia('(pointer:coarse), (max-aspect-ratio:9/10)');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const keys=new Set(),steer={id:null,x:0,z:0,boost:false};
const signals=Array.from({length:5},()=>{const el=document.createElement('i');$('effects').append(el);return el});
let stage=1,history=[];
let pressId=null,mode='ready',seed=1,sim=createSim(seed,stage),previous=performance.now(),lastDraw=0,renderer;
const pa=createPA($('announcement')),muteKey='sumimasen-orimasu-muted-v1',effects=new Set();
let audio,enabled=true,held=false,best=null,w=0,h=0,cue='',lastWave=0,lastPowerAt=-5;
const bestKey='sumimasen-orimasu-5stages-v1';
// Hooks for the promo recorder (tools/promo). They never change play.
const promo={manual:false,capture:false,clock:0,events:[],sfx:[],clips:[]};
const emit=(type,data={})=>{if(promo.manual)promo.events.push({type,...data})};
let crossed=false;
const stations=STAGES.map((spec,i)=>{
  const item=document.createElement('li');
  const station=document.createElement('b'),duration=document.createElement('small');
  station.textContent=spec.name;
  item.append(station,duration);$('journey').append(item);
  return {item,station,duration};
});
const challenge=[
 '新宿は乗客が少なめ。まずは黄色い帽子をドアへ。',
 '次は御茶ノ水。乗る人が増える前に、押して隙間をつくろう。',
 '次は秋葉原。大柄な乗客の正面を避けて、横から回り込もう。',
 '次は浅草橋。押し返される前に力を抜き、次の波に備えよう。',
 'いよいよ両国。力士が入口で立ち止まる！ 列が厚くなる前に抜けよう。'
];
const advice=[
 '最初は斜め前に。押すのは1秒ほどで離し、体力を回復しよう。',
 '人が少ない側へ進んで、空いたらもう一度押そう。',
 '向かってくる人に正面からぶつからず、左右にずれてみよう。',
 '人波に逆らい続けると息切れする。回復したら一気に前へ。',
 '待っても力士はどかない。波の切れ目に、肩と肩の間を押し広げよう。'
];
try{best=Number(localStorage.getItem(bestKey))||null}catch{}
try{enabled=localStorage.getItem(muteKey)!=='1'}catch{}
function unlockEffects(){
  if(!enabled)return;
  try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function stopAudio(){
  pa.stop();
  for(const osc of effects)osc.disconnect();
  effects.clear();
}
// Plays on any AudioContext at a given time (the promo recorder renders offline).
function playNotes(ctx,notes,start,duck=1,track){
  notes.forEach(([freq,duration=.08,delay=0,gain=.04,end=freq])=>{
    const t=start+delay,osc=ctx.createOscillator(),v=ctx.createGain();
    osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain*=duck;
    if(track){effects.add(osc);osc.onended=()=>effects.delete(osc)}
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(gain,t+.015);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(v);v.connect(ctx.destination);osc.start(t);osc.stop(t+duration+.01);
  });
}
function sound(notes){
  if(promo.capture){promo.sfx.push({name:'notes',args:[notes]});return}
  if(!audio||!enabled)return;
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  playNotes(audio,notes,audio.currentTime,pa.active?.2:1,true);
}
function announce(n){
  if(promo.capture){promo.sfx.push({name:'pa',args:[n]});return}
  pa.announce(n);
}
function updateSoundButton(){
  $('sound').setAttribute('aria-pressed',String(enabled));
  $('sound').setAttribute('aria-label',enabled?'音を消す':'音を出す');
}
updateSoundButton();
$('sound').onclick=()=>{
  enabled=!enabled;
  try{localStorage.setItem(muteKey,enabled?'0':'1')}catch{}
  if(!enabled)stopAudio();
  else{
    if(mode==='ready')pa.prepare(stage);
    unlockEffects();sound([[659,.15],[988,.21,.14]]);
  }
  updateSoundButton();$('sound').blur();
};
const playing=()=>mode==='play'||mode==='arrival';
function clearSteer(){Object.assign(steer,{id:null,x:0,z:0,boost:false})}
function clearInput(){clearSteer();keys.clear();pressId=null;held=false}
function command(){
  const k=(...v)=>v.some(x=>keys.has(x))?1:0;
  const x=steer.x+k('arrowright','d')-k('arrowleft','a');
  const z=steer.z+k('arrowdown','s')-k('arrowup','w');
  const norm=Math.max(1,Math.hypot(x,z));
  return {x:x/norm,z:z/norm,push:steer.boost||pressId!==null||keys.has(' ')};
}
function updateControls(u){
  $('knob').style.transform='translate('+u.x*35+'px,'+u.z*35+'px)';
  push.classList.toggle('active',u.push);
  push.classList.toggle('empty',sim.stamina<=.004||sim.cooldown>0);
  if(u.push&&!held&&sim.stamina>.07)sound([[178,.18,0,.064,77]]);
  held=u.push;
}
function place(el,x,y){
  el.style.left=x+'px';el.style.top=y+'px';
}
function render(ts){
  const t=reduced?sim.time:ts*.001;
  const targets=drawScene(renderer,sim,t,mode);
  const scale=w/renderer.width,sy=h/renderer.height;
  const [hx,hy,sz]=targets.player,[dx,dy]=targets.door;
  const x=hx*scale,y=hy*sy;
  $('door').hidden=sim.player.z<.57&&Math.abs(sim.player.x)<.88;
  place($('door'),clamp(dx*scale,43,w-43),Math.max(h<520?62:75,dy*sy));
  place($('hero'),clamp(x,22,w-22),Math.max(56,y-sz*scale*.075));
  const lastBoost=lastPowerAt;
  if(sim.push>.55&&sim.pressure>.16&&t-lastPowerAt>.36){lastPowerAt=t;emit('shove')}
  const age=(t-lastPowerAt)/.30;
  $('effects').hidden=!(age>=0&&age<1&&playing()&&!reduced);
  if(!$('effects').hidden){
    signals.forEach((el,i)=>{
      const a=Math.PI*(1.16+i*.18),radius=sz*scale*(.21+age*.25);
      place(el,x+Math.cos(a)*radius,y+sz*scale*.33+Math.sin(a)*radius);
      el.style.transform='rotate('+a+'rad) scaleX('+(1-age)+')';el.style.opacity=1-age;
    });
    if(lastPowerAt!==lastBoost)sound([[122,.09,0,.020,57]]);
  }
}
function resize(){
  w=game.clientWidth;h=game.clientHeight;
  renderer=gpu.resize(w,h);render(performance.now());
}
function sync(){
  const s=sim;
  Object.assign(game.dataset,{state:mode,stage:String(stage),x:s.player.x.toFixed(3),z:s.player.z.toFixed(3),left:s.left.toFixed(2),stamina:s.stamina.toFixed(3),wave:s.wave.toFixed(2),pressure:s.pressure.toFixed(2),push:s.push.toFixed(2),seed:String(seed)});
  const seconds=(Math.ceil(s.left*10)/10).toFixed(1);
  if($('seconds').textContent!==seconds)$('seconds').textContent=seconds;
  $('clock').classList.toggle('urgent',s.left<5);
  $('pressure').style.opacity=playing()?(s.pressure*.25+s.push*.15+(s.cooldown>0?.35:0)):0;
  $('meter').style.setProperty('--charge',s.stamina);
  $('meter').style.setProperty('--bar-color',s.stamina<.23?'#ff7758':s.stamina<.48?'#ffcb45':'#70f0b9');
  const u=command();updateControls(u);
  if(!playing())return;
  let text='',cls='';
  const side=s.waveX>0?'右':'左';
  if(mode==='arrival')text=sim.spec.name+'に到着です';
  else if(s.left<2.5){text='まもなく閉まります！';cls='warning'}
  else if(s.player.z<.075&&Math.abs(s.player.x)<1){text='そのままホームへ！';cls='go'}
  else if(s.wave>.22){text=stage===5?side+'から力士が来る！':'乗車の波・'+side+'側！';cls='warning'}
  else if(s.waveIn>0&&s.waveIn<1.1){text=side+'側から来る！';cls='warning'}
  else if(s.time<1.1)text=sim.spec.name+'に到着です';
  else if(s.waveIn>1.1&&s.time>1.7){text='今だ、押し進め！';cls='go'}
  if(text!==cue){cue=text;$('alert').textContent=text;$('alert').className=cls}
  if(s.wave>.28&&lastWave<=.28){sound([[280,.16],[260,.18,.1]]);emit('wave',{side:s.waveX>0?'right':'left'})}
  if(s.player.z<0&&!crossed){crossed=true;emit('door')}
  lastWave=s.wave;
  const hint=s.cooldown>0||s.stamina<=.005?'息切れ！ 離して回復':u.push&&Math.hypot(u.x,u.z)<.08?'移動しながら押そう':s.stamina<.22?'いったん離して回復':s.push>.35?'押し分け中！':coarse.matches?'大きくドラッグで押す':'方向キーで移動・Spaceで押す';
  if($('hint').textContent!==hint)$('hint').textContent=hint;
}
function tickRoute(){
  stations.forEach(({item,duration},i)=>{
    item.className=history[i]!=null?'passed':i===stage-1?'current':i===stage?'upcoming':'';
    duration.textContent=history[i]!=null?history[i].toFixed(1)+'秒':i===stage-1?'現在地':i===stage?'次の駅':'';
  });
}
function show(){
  const complete=mode==='complete',won=mode==='won',lost=mode==='lost',paused=mode==='pause';
  const overlay=won||lost||paused||complete;
  $('ready').hidden=mode!=='ready';$('live').hidden=!playing();$('cover').hidden=!overlay;
  $('resume').hidden=!paused;$('retry').hidden=!lost&&!complete;$('next').hidden=!won;
  $('sound').hidden=overlay;
  $('station').textContent=sim.spec.name;
  $('stageNo').textContent='STAGE '+stage+' / '+STAGES.length;
  if(enabled&&!paused&&!playing())pa.prepare(won?stage+1:complete?1:stage);
  if(overlay){
    tickRoute();
    const total=history.reduce((sum,t)=>sum+t,0);
    $('ticketStation').textContent=sim.spec.name+'駅';
    $('record').textContent=complete?(best?'自己ベスト '+best.toFixed(1)+' 秒':'全駅制覇'):'STAGE '+stage+' / '+STAGES.length;
    $('result').textContent=complete?'全5駅クリア！':won?'降りられた！':paused?'一時停止':'乗り過ごした！';
    $('stat').textContent=complete?'合計 '+total.toFixed(1)+' 秒':won?'下車まで '+sim.time.toFixed(1)+' 秒':paused?'あと '+sim.left.toFixed(1)+' 秒':'ドアが閉まりました';
    $('tip').textContent=paused?'移動しながら短く押そう。離すと体力が戻ります。タイトルに戻ると新宿からです。':
      complete?'両国の力士ラッシュを突破！ お疲れさまでした。':
      won?challenge[stage]:
      sim.player.z<.16?'あと少し。ドアを通ったらホームの黄色い線まで進もう。':advice[stage-1];
    if(won)$('next').textContent=STAGES[stage].name+'へ進む';
    $('retry').textContent=complete?'新宿からもう一周':'この駅で再挑戦';
    $('title').textContent=paused||lost?'新宿からやり直す':'タイトルに戻る';
  }
  sync();render(performance.now());
}
function begin(){
  clearInput();sim=createSim(seed,stage);mode=sim.status;previous=performance.now();lastWave=0;
  stopAudio();
  crossed=false;emit('begin',{stage,name:sim.spec.name});
  if(enabled){announce(stage);unlockEffects()}
  lastPowerAt=-5;cue='';show();
}
function progress(){
  if(mode==='won'&&stage<STAGES.length)stage++;
  else if(mode==='complete'){seed=seed%24+1;stage=1;history=[]}
  else if(mode!=='ready'&&mode!=='lost')return;
  begin();
}
function home(){stopAudio();clearInput();seed=1;stage=1;history=[];sim=createSim(seed,stage);mode='ready';show()}
function pause(){
  if(playing()){stopAudio();mode='pause';clearInput();show()}
  else if(mode==='pause'){previous=performance.now();mode=sim.status;show()}
}
function finish(){
  stopAudio();mode=sim.status;clearInput();
  emit(mode==='won'&&stage===STAGES.length?'complete':mode,{stage,time:sim.time});
  if(mode==='won'){
    history[stage-1]=sim.time;
    if(stage===STAGES.length){
      mode='complete';
      const total=history.reduce((sum,t)=>sum+t,0);
      if(!best||best>total){best=total;try{localStorage.setItem(bestKey,String(best))}catch{}}
      sound([[523,.18],[659,.18,.11],[784,.18,.22],[1047,.2,.33],[1318,.3,.46],[1568,.65,.58]]);
    }else sound([[523,.18],[659,.18,.12],[784,.18,.24],[1047,.48,.36]]);
  }else sound([[494,.2],[392,.25,.16],[294,.5,.33]]);
  show();
}
$('start').onclick=$('next').onclick=$('retry').onclick=progress;
$('resume').onclick=$('pause').onclick=pause;$('title').onclick=home;
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target?.tagName==='A')return;
  const k=e.key.toLowerCase();
  if(!['arrowleft','arrowup','arrowdown','arrowright','a','d','w','s',' ','p','escape','enter'].includes(k))return;
  if((k==='enter'||k===' ')&&e.target?.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&!playing())return;
  e.preventDefault();if(e.repeat)return;
  if(k==='escape'||k==='p'){pause();return}
  if(k==='enter'){
    if(mode==='pause')pause();
    else if(!playing())progress()
    return;
  }
  if(playing())keys.add(k);
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('pagehide',stopAudio);
window.addEventListener('blur',()=>{if(promo.manual)return;if(playing())pause();else clearInput()});
document.addEventListener('visibilitychange',()=>{if(!promo.manual&&document.hidden&&playing())pause()});
function drag(e){
  if(e.pointerId!==steer.id)return;
  const x=e.clientX-steer.ox,z=e.clientY-steer.oz;
  const distance=Math.hypot(x,z),ratio=distance>5?Math.min(1,distance/36)/distance:0;
  steer.x=x*ratio;steer.z=z*ratio;steer.boost=steer.surface===board&&distance>=92;
}
for(const surface of [stick,board]){
  surface.addEventListener('pointerdown',e=>{
    if(!playing()||steer.id!==null||e.button!==0)return;
    e.preventDefault();surface.setPointerCapture(e.pointerId);
    const rect=surface.getBoundingClientRect();
    steer.id=e.pointerId;steer.surface=surface;
    steer.ox=surface===stick?rect.left+rect.width*.5:e.clientX;
    steer.oz=surface===stick?rect.top+rect.height*.5:e.clientY;
    drag(e);
  });
  surface.addEventListener('pointermove',drag);
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])
    surface.addEventListener(ev,e=>{if(steer.id===e.pointerId)clearSteer()});
}
push.addEventListener('pointerdown',e=>{
  if(!playing()||e.button!==0||pressId!==null)return;
  e.preventDefault();push.setPointerCapture(e.pointerId);pressId=e.pointerId;
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])
  push.addEventListener(ev,e=>{if(pressId===e.pointerId)pressId=null});
game.addEventListener('contextmenu',e=>e.preventDefault());
function animate(ts){
  if(promo.manual){requestAnimationFrame(animate);return}
  const dt=Math.min(.24,Math.max(0,(ts-previous)/1000));previous=ts;
  if(playing()&&!document.hidden){
    const was=mode;
    advance(sim,command(),dt);
    if(sim.status==='won'||sim.status==='lost'){finish()}
    else{
      mode=sim.status;
      if(was!==mode)show();
      else {sync();render(ts)}
    }
    lastDraw=ts;
  }else if(mode==='ready'&&!document.hidden&&!reduced&&ts-lastDraw>100){
    render(ts);lastDraw=ts;
  }
  requestAnimationFrame(animate);
}
window.addEventListener('resize',resize);resize();show();requestAnimationFrame(animate);
// Frame-by-frame entry for the promo video recorder. Inputs go through the same
// steer/press state as the on-screen stick and push button.
function promoStep(dt){
  promo.clock+=dt;
  const ts=promo.clock*1000;
  if(playing()){
    const was=mode;
    advance(sim,command(),dt);
    if(sim.status==='won'||sim.status==='lost')finish();
    else{mode=sim.status;if(was!==mode)show();else{sync();render(ts)}}
  }else render(ts);
}
async function decodeClips(){
  const ctx=new OfflineAudioContext(1,1,44100);
  promo.clips=await Promise.all(STAGES.map((_,i)=>fetch('./pa/'+(i+1)+'.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).catch(()=>null)));
}
window.__game={
  manual(on){promo.manual=!!on;if(on)promo.events=[]},
  step:promoStep,
  state(){const s=sim;return {mode,stage,seed,status:s.status,time:s.time,left:s.left,x:s.player.x,z:s.player.z,stamina:s.stamina,cooldown:s.cooldown,wave:s.wave,waveX:s.waveX,waveIn:s.waveIn,push:s.push,pressure:s.pressure}},
  start:progress,next:progress,retry:progress,home,
  goto(n){stage=Math.max(1,Math.min(STAGES.length,n|0));history=history.slice(0,stage-1);begin()},
  stick(x,z){Object.assign(steer,{id:'promo',surface:stick,x:clamp(x,-1,1),z:clamp(z,-1,1),boost:false})},
  release(){clearSteer();pressId=null},
  press(on){pressId=on?'promo':null},
  drainEvents(){const e=promo.events;promo.events=[];return e},
  audio:{
    capture(on){promo.capture=!!on;if(on&&!promo.clips.length)decodeClips()},
    drain(){const q=promo.sfx;promo.sfx=[];return q},
    render(ctx,name,args,when){
      if(name==='notes')playNotes(ctx,args[0],when);
      else if(name==='pa'&&promo.clips[args[0]-1]){
        const src=ctx.createBufferSource(),v=ctx.createGain();
        src.buffer=promo.clips[args[0]-1];v.gain.value=.9;src.connect(v);v.connect(ctx.destination);src.start(when);
      }
    }
  }
};
