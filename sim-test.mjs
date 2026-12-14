// Developer regression suite: simulation only. Run with node --test sim-test.mjs.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSim,advance,DT,LIMIT,ARRIVAL,DOOR,HALF,DEPTH,CLEAR,STAGES} from './dist/sim.mjs';

const straight = () => ({x:0,z:-1,push:true});
const steer = (s,target,press) => ({x:Math.max(-1,Math.min(1,(target-s.player.x)*4)),z:-1,push:press});
const timed = s => steer(s, s.player.z>0 && s.wave>.25 ? (s.waveX<0?.46:-.46) : 0,
                       s.wave<.3 && s.stamina>.1);

function replay(policy,seed=1,observe=()=>{},hz=30,stage=1){
  const s=createSim(seed,stage);
  for(let i=0;i<Math.ceil(hz*(LIMIT+ARRIVAL+1));i++){
    const input=s.status==='arrival'?{}:policy(s);
    advance(s,input,1/hz);
    observe(s,input);
    if(s.status==='won'||s.status==='lost')return s;
  }
  assert.fail('Game failed to settle before the deadline.');
}
function within(v,lo,hi){assert(v>=lo-1e-6 && v<=hi+1e-6, String(v)+' not in '+lo+'..'+hi);}

test('停車・開扉・発車と再現性。放置では下車できない',()=>{
  const s=createSim(1);
  assert.equal(s.status,'arrival');
  assert.equal(s.open,0);
  const p={...s.player};
  advance(s,straight(),ARRIVAL-DT);
  assert.equal(s.status,'arrival');
  assert.deepEqual(s.player,p);
  advance(s,{},DT);
  assert.equal(s.status,'play');
  assert.equal(s.open,1);
  advance(s,{},LIMIT-.5);
  within(s.open,.49,.51);
  advance(s,{},.5);
  assert.equal(s.status,'lost');
  assert.equal(s.open,0);assert.equal(s.left,0);
  const settled=structuredClone(s);
  advance(s,straight(),1);
  assert.deepEqual(s,settled);
  assert.deepEqual(createSim(2),createSim(2));
  assert.notDeepEqual(createSim(2).player,createSim(1).player);
});

test('体力切れは減速する。押しっぱなしでは回復せず、離すと再び押せる',()=>{
  const s=createSim();
  advance(s,straight(),ARRIVAL+1.5);
  assert.equal(s.stamina,0);
  assert(s.cooldown>1);
  advance(s,straight(),2);
  assert.equal(s.stamina,0); assert.equal(s.push,0);
  advance(s,{x:1,z:0,push:false},1);
  within(s.stamina,.38,.40);
  advance(s,straight(),.3);
  assert.equal(s.push,1);
});

test('乗客を押すと位置が変わり、波で主人公も押し戻される',()=>{
  const a=createSim(1,5),b=createSim(1,5);
  advance(a,{x:1,z:-1,push:true},ARRIVAL+.9);
  advance(b,{x:1,z:-1,push:false},ARRIVAL+.9);
  const displacement=a.people.filter(p=>p.kind==='stay').map(p=>{
    const q=b.people.find(q=>p.id===q.id);
    return Math.hypot(p.x-q.x,p.z-q.z);
  });
  assert(Math.max(...displacement)>.24);
  assert(a.people.some(p=>p.kind==='stay'&&p.pushed>0));
  assert(a.player.z<b.player.z-.2);
  const queued=new Set(createSim(1,5).people.filter(p=>p.kind==='in'&&p.z<0).map(p=>p.id));
  const arrived=new Set();
  let closest=Infinity, shoveBack=0, waveCount=0, high=false;
  const s=replay(timed,1,(s,input)=>{
    const p=s.player;
    if(s.wave>.5){
      if(!high)waveCount++;
      high=true;
      closest=Math.min(closest,p.z);
      if(input.z<0)shoveBack=Math.max(shoveBack,p.z-closest);
    }else{high=false;closest=Infinity;}
    for(const a of s.people) if(queued.has(a.id)&&a.z>.3)arrived.add(a.id);
  },30,5);
  assert(waveCount>=2);
  assert(arrived.size>=4, "At least two lead pairs should board during play");
  assert(shoveBack>.25,'The player should lose ground to a surge, got '+shoveBack);
  assert.equal(s.status,'won');
});

test('車内にいる限り車壁を通過せず、速度・座標・接触が連続する',()=>{
  for(const stage of [1,4,5]) for(const direction of [-1,0,1]){
    let prior;
    const s=replay(()=>({x:direction,z:-1,push:true}),1,(s)=>{
      const p=s.player;
      within(p.x,-HALF+p.r,HALF-p.r);
      within(p.z,CLEAR-.1,DEPTH-p.r);
      if(Math.abs(p.z)<p.r-.001){
        const edge=Math.max(0,DOOR*s.open-Math.abs(p.x));
        assert(Math.hypot(edge,p.z)>=p.r-.001);
      }
      if(prior)assert(Math.hypot(p.x-prior.x,p.z-prior.z)<.1);
      prior={x:p.x,z:p.z};
      for(const a of s.people){
        assert(Number.isFinite(a.x+a.z+a.vx+a.vz));
        assert(Math.hypot(p.x-a.x,p.z-a.z)>.83*(p.r+a.r));
      }
      for(const f of [s.stamina,s.wave,s.pressure,s.open])within(f,0,1);
    },30,stage);
    assert.equal(s.status,'lost');
  }
});

test('同じ実時間の操作は描画周期が違っても同じ結果になる',()=>{
  const poses=[];
  for(const hz of [20,30,60,120]){
    const s=createSim(3);
    for(let i=0;i<4*hz;i++)advance(s,{x:1,z:-1,push:i<hz*2},1/hz);
    poses.push([s.player.x,s.player.z,s.stamina,s.pressure,s.time,s.people.map(a=>[a.id,a.x,a.z])]);
  }
  for(const pose of poses)assert.deepEqual(pose,poses[0]);
});

test('乗車人数・波・個人差を確認。両国の乗車客は全員が重量級の力士',()=>{
  assert.equal(STAGES.length,5);
  const campaigns=STAGES.map((_,i)=>createSim(1,i+1));
  const groups=campaigns.map(s=>s.people.filter(a=>a.kind==='in'));
  assert.deepEqual(groups.map(g=>g.length),[6,12,16,20,40]);
  assert.deepEqual(campaigns.map(s=>s.waves.length),[3,4,4,5,5]);
  assert.equal(campaigns[4].spec.name,'両国');
  assert.equal(groups[0].filter(p=>p.role==='woman').length,5);
  assert.equal(groups[1].filter(p=>p.role==='man').length,6);
  const mean=group=>group.reduce((sum,p)=>sum+p.resistance,0)/group.length;
  assert(mean(groups[1])>mean(groups[0]));
  for(const s of campaigns){
    const men=s.people.filter(p=>p.role==='man').map(p=>p.resistance);
    const women=s.people.filter(p=>p.role==='woman').map(p=>p.resistance);
    assert(Math.max(...women)>Math.min(...men));
    assert(Math.max(...men)>Math.min(...women));
    assert(s.waves.every((w,i)=>!i || s.waves[i-1].end<w.time));
  }
  assert(groups[4].every(p=>p.role==='sumo'&&p.resistance>5&&p.r>=.335));
  assert(mean(groups[4])>4*mean(groups[3]));
  const s=campaigns[4], crossed=new Set();
  for(let i=0;i<(LIMIT+ARRIVAL)*30;i++){
    advance(s,{},1/30);
    for(const p of s.people)if(p.kind==='in'&&p.z>0)crossed.add(p.wave);
  }
  assert.equal(crossed.size,5);
  assert.equal(s.status,'lost');
});

// Count people, not decorative silhouettes. Sample between successive waves.
const pocket=a=>a.role==='sumo'&&a.z>0&&a.z<=1.3&&Math.abs(a.x)<1.5;
test('両国の力士が入り口で停止し、後続の力士が溜まる。ホームの列も実際に前進する',()=>{
  for(let seed=1;seed<=8;seed++){
    const arrived=new Set(), moved=new Set(), samples=[];
    const s=replay(()=>({}),seed,s=>{
      if(s.status!=='play')return;
      const wrestlers=s.people.filter(a=>a.role==='sumo');
      assert.equal(wrestlers.length,40);
      for(const a of wrestlers){
        if(a.z>.25)arrived.add(a.id);
        if(Math.hypot(a.x-a.ox,a.z-a.oz)>.3)moved.add(a.id);
      }
      if(s.time+1e-6>=[4.6,8.8,13,17.2][samples.length]){
        const stopped=wrestlers.filter(a=>pocket(a)&&Math.hypot(a.vx,a.vz)<.18);
        samples.push(new Set(stopped.map(a=>a.id)));
      }
    },30,5);
    assert.equal(s.status,'lost');
    assert.equal(moved.size,40);
    within(arrived.size,9,12);
    const [a,b,c,d]=samples;
    assert.equal(a.size,2);
    assert.equal(b.size,4);
    assert([...a].every(id=>b.has(id)),'The first arrivals should stay through the next wave');
    assert([...a].some(id=>c.has(id)),'The first wave dispersed too soon');
    assert(c.size>=5&&d.size>=5,'The crowd did not build up near the door');
    for(const fn of [
      s=>steer(s,0,false),
      s=>({...timed(s),push:false}),
      s=>steer(s,0,s.time<1.1)
    ])assert.equal(replay(fn,seed,undefined,30,5).status,'lost');
  }
});

function keys(s,goal,push){
  const dx=goal-s.player.x,x=Math.abs(dx)>.23?Math.sign(dx):0,m=Math.hypot(x,1);
  return {x:x/m,z:-1/m,push};
}
test('最初の波が過ぎてからでも、肩と肩の間を押し分けて降りられる',()=>{
  const s=createSim(1,5);
  advance(s,{},ARRIVAL+4.6);
  assert.equal(s.people.filter(pocket).length,2);
  let nearAtCrossing;
  while(s.status==='play'){
    advance(s,keys(s,0,s.wave<.5&&s.stamina>.1),.1);
    if(s.player.z<0)nearAtCrossing??=s.people.filter(pocket).length;
  }
  assert.equal(s.status,'won');
  assert(nearAtCrossing>=4);
});

test('全5駅で押しっぱなしより波の切れ目を読む操作が有効。違う配置でも下車を確認',()=>{
  const meanClearTimes=[];
  for(let stage=1;stage<=5;stage++){
    const times=[];
    for(let seed=1;seed<=8;seed++){
      const held=replay(s=>steer(s,0,true),seed,undefined,30,stage);
      assert.equal(held.status,'lost','held, stage '+stage+' seed '+seed);
      // Stages 1–4 retain their original sweep. At Ryogoku the wide
      // detour is no longer reliable: line up, conserve, then push.
      const policy=stage===5?s=>steer(s,0,s.wave<.3&&s.stamina>.15):timed;
      let smart=replay(policy,seed,undefined,30,stage);
      // Try a second strategy if the centred path jams: respond every
      // 200 ms with diagonal/straight keys and a small reserve of stamina.
      if(stage===5&&smart.status==='lost'){
        smart=createSim(seed,stage);
        advance(smart,{},ARRIVAL);
        while(smart.status==='play'){
          const goal=smart.player.z>0&&smart.wave>.25?-.46*Math.sign(smart.waveX):0;
          advance(smart,keys(smart,goal,smart.wave<.3&&smart.stamina>.16),.2);
        }
      }
      assert.equal(smart.status,'won','timed, stage '+stage+' seed '+seed);
      assert(smart.player.z<=CLEAR);
      assert(smart.time>3&&smart.time<LIMIT);
      times.push(smart.time);
      const final=structuredClone(smart);
      advance(smart,{z:1,x:-1,push:true},1.25);
      assert.deepEqual(smart,final);
    }
    meanClearTimes.push(times.reduce((x,y)=>x+y,0)/times.length);
  }
  console.log('Mean successful times across seeds 1–8 (up to two strategies, seconds):',meanClearTimes.map(t=>+t.toFixed(2)));
  assert(meanClearTimes.every((t,i)=>!i||t>meanClearTimes[i-1]));
});
