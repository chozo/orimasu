// Units: metres and seconds. +x is right; door is at z=0. Camera is behind the player.
export const HALF=3.9, DEPTH=2.85, DOOR=.92, CLEAR=-.8, ARRIVAL=.9, LIMIT=21, DT=1/60;
const TAU=Math.PI*2, clamp=(x,a,b)=>x<a?a:x>b?b:x, sat=x=>clamp(x,0,1);
const smooth=x=>{x=sat(x);return x*x*(3-2*x)};
function random(seed){
  let a=seed|0;
  return ()=>{a=(a+0x6D2B79F5)|0; let v=Math.imul(a^a>>>15,1|a);v^=v+Math.imul(v^v>>>7,61|v);return ((v^v>>>14)>>>0)/4294967296};
}
function body(id,kind,x,z,r,angle,rand){
  return {id,kind,x,z,vx:0,vz:0,r,angle,stride:rand()*TAU,pushed:0,
    phase:rand()*TAU,ox:x,oz:z,px:x,pz:z,fx:0,fz:0,drive:1,inv:1,started:false,passed:false};
}
// Individual mass is sampled independently within broad overlapping ranges.
// Initial composition, traffic and departure positions change from station to
// station; success is still decided only by physics, the door and the clock.
export const STAGES = [
  {stage:1,name:'新宿',line:'朝の各駅停車',tip:'右ななめ前に進んで、押してみよう。',limit:LIMIT,
   waves:3,perWave:2,women:.78,first:2.7,period:7,duration:1.76,load:.19,start:-1.56,depth:2.23,pace:.88,mass:.86},
  {stage:2,name:'御茶ノ水',line:'通学ラッシュ',tip:'押しっぱなしにせず、離して体力回復。',limit:LIMIT,
   waves:4,perWave:3,women:.46,first:2.1,period:5.25,duration:2,load:.12,start:-1.77,depth:2.27,pace:.94,mass:.95},
  {stage:3,name:'秋葉原',line:'乗換ラッシュ',tip:'人の列が寄ったら、反対側へ回ろう。',limit:LIMIT,
   waves:4,perWave:4,women:.38,first:1.78,period:5.08,duration:2.32,load:.09,start:-1.77,depth:2.41,pace:1,mass:.99},
  {stage:4,name:'浅草橋',line:'超満員',tip:'波の切れ目に、体力を残して押し進もう。',limit:LIMIT,
   waves:5,perWave:4,women:.32,first:1.53,period:4.25,duration:2.42,load:.052,start:-1.92,depth:2.41,pace:1.08,mass:1.02},
  {stage:5,name:'両国',line:'力士ラッシュ',tip:'入口で力士が立ち止まる。列が厚くなる前に押して抜けよう。',limit:LIMIT,
   waves:5,perWave:8,women:.34,first:1.45,period:4.2,duration:2.85,load:.095,start:-1.84,depth:2.41,pace:1.13,mass:1.01},
];
function assignRoles(group,spec,rng,boarding){
  const sumo=boarding && spec.stage===5;
  const order=group.slice();
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  for(let i=0;i<order.length;i++){
    const a=order[i], woman=i<Math.round(group.length*spec.women);
    a.role=sumo?'sumo':woman?'woman':'man';
    a.resistance=sumo?5.4+rng()*1.2:spec.mass*((woman?.66:.84)+rng()*.46);
    if(sumo)a.r=.335+.016*rng();
    else a.r+=(woman?-.009:.003);
  }
}
export function createSim(seed=1,stage=1){
  const spec=STAGES[stage-1]||STAGES[0];stage=spec.stage;
  const roles=random(seed ^ 0xA510CD45);
  const rand=random(seed), noise=()=>rand()-.5;
  const player=body(0,'player',spec.start+noise()*.15,spec.depth,.245,Math.PI,rand);
  player.role='player';player.resistance=1;
  const people=[], waves=[];
  let id=1;
  for(let j=0;j<5;j++) for(let i=0;i<14;i++){
    const x=(i-6.5)*.537+(j%2?-.105:.105)+noise()*.075,z=.345+.531*j+noise()*.072;
    if(Math.hypot(x-player.x,z-player.z)<.45)continue;
    const leaving=(j===0&&Math.abs(x)<.8)||(j===1&&Math.abs(x)<.62)||(j===2&&Math.abs(x+.3)<.2);
    if(!leaving&&rand()<spec.load)continue;
    const a=body(id++,leaving?'out':'stay',x,z,.231+rand()*.027,leaving?Math.PI+noise()*.5:rand()*TAU,rand);
    a.drive=.91+rand()*.18;
    people.push(a);
  }
  // All passengers are present and collidable from the start. At Ryogoku
  // only the front pair of each queue can approach the narrow threshold.
  assignRoles(people,spec,roles,false);
  const platform=[],sumo=stage===5;
  let sign=rand()<.5?-1:1;
  for(let i=0;i<spec.waves;i++){
    const time=spec.first+i*spec.period+noise()*.29, x=sign*((sumo?0.19:.29)+rand()*.04);
    const wave={time,x,end:time+spec.duration};
    waves.push(wave);
    for(let j=0;j<spec.perWave;j++){
      const side=j%2?1:-1;
      const rear=sumo&&i===4;
      const wx=rear?side*(.37+.74*Math.floor(j/2)):sumo?sign*(1.11+(i>=2?1.49:0))+side*.361:sign*(1.16+Math.floor(i/2)*.92)+side*.285;
      const a=body(id++,'in',wx+noise()*.08,(rear?-4.41:-1.28-Math.floor(j/2)*(sumo?.74:.65)-(i%2)*.15)+noise()*.07,.251+rand()*.018,noise()*.45,rand);
      a.wave=wave; a.row=Math.floor(j/2);
      a.lane=sumo?x+side*.348-sign*(a.row%2)*0.09:x+side*.257;
      a.from=time-.98+a.row*.18+(sumo&&side>0?.05:0)-(rear?.68:0); a.drive=(.95+rand()*.11)*spec.pace;
      if(sumo){a.batch=i; a.leadPair=j<2;}
      a.side=side; a.destZ=sumo?.39+rand()*.24:.68+rand()*1.61;
      platform.push(a);
    }
    sign*=-1;
  }
  assignRoles(platform,spec,roles,true);
  people.push(...platform);
  const s={seed,stage,spec,player,people,waves,status:'arrival',time:-ARRIVAL,left:LIMIT,open:0,
    stamina:1,push:0,cooldown:0,pressure:0,wave:0,waveX:waves[0].x,waveIn:waves[0].time+ARRIVAL,
    _tick:0,_acc:0,_all:[player,...people],_buckets:new Int16Array(20*16),
    _next:new Int16Array(id),_pairs:new Int16Array(id*24),_count:0};
  // Resolve initial shoulders before the view is first displayed.
  pairs(s);
  for(let pass=0;pass<4;pass++) solve(s);
  return s;
}
function aim(a,tx,tz,speed,gain=3){
  const x=tx-a.x,z=tz-a.z,k=Math.min(gain,speed/Math.max(.0001,Math.sqrt(x*x+z*z)));
  a.fx=x*k; a.fz=z*k;
}
function crowd(s,a){
  const t=s.time;
  if(a.kind==='stay'){
    // A standing passenger sways and resists displacement, but can be moved.
    const sx=Math.sin(a.phase+t*1.9),sz=Math.sin(a.phase*2+t*2.4);
    aim(a,a.ox+.046*sx,a.oz+.042*sz,.56,1.43);
    if(s.stage===5&&Math.abs(a.x)>1.24&&a.z<1.1) {
      const flow=smooth((t-1.85)/2.7);
      a.fx+=flow*0.32*Math.sign(a.x); a.fz+=flow*.1;
    }
    a.inv=.68;
  } else if(a.kind==='out'){
    if(a.z<-.34) a.passed=true;
    const side=a.ox>0?1:-1;
    if(a.passed)aim(a,side*2.4,-4.65,1.65);
    else aim(a,clamp(a.ox,-.52,.52),-.96,1.15*a.drive);
    a.inv=.98;
  } else {
    const w=a.wave;
    if(t<a.from){
      aim(a,a.ox,a.oz,.52,1.24); a.inv=.93;
    }else if(a.role==='sumo'){
      const surge=t<w.end-.23;
      if(a.passed || a.z>=a.r+.02){
        if(!a.passed){
          a.passed=true;
          a.stopX=(a.batch===0?Math.sign(a.x):a.side)*.47;
          a.stopZ=.55;
        }
        // Step over the sill and plant both feet. Contact from the next
        // person can nudge a wrestler aside; there is no through-aisle target.
        aim(a,a.stopX,a.stopZ,.4,.14);
        a.inv=1.1;
      } else if(a.leadPair && surge){
        a.started=true;
        const lane=a.side*.347+w.x*0.45;
        aim(a,lane,.61,1.86*a.drive*.94,4);
        a.inv=.41;
      } else {
        // Back rows approach behind the front rank. The queue transfers
        // pressure through physical contacts; it never jumps the threshold.
        const side=Math.sign(a.ox);
        const targetX=surge ? side*(.66+.68*Math.max(0,a.row-1)) : side*1.28;
        const targetZ=surge?-.78-.13*a.row : -1.23-.42*a.row;
        aim(a,targetX,targetZ,surge?.92:.69,surge?1.7:.65);
        a.inv=1.09;
      }
    } else if(t<w.time-.09+a.row*.26&&a.z<-.25){
      // A visible convergence ahead of the surge. Never spawn in the doorway.
      aim(a,a.lane,-.42-.53*a.row,Math.min(3.7,Math.hypot(a.x-a.lane,a.z+.42+a.row*.53)/Math.max(.08,w.time-t)),8);
      a.inv=.58;
    } else if(!a.passed&&a.z<.83){
      a.started=true;
      aim(a,a.lane,1.15,1.68*a.drive,4);
      if(t>w.end+.25)aim(a,clamp(a.lane+w.x*.37,-.62,.62),1.35,.88);
      a.inv=t<w.end?.21:.75;
    } else {
      a.passed=true;
      aim(a,a.side*4.55,a.destZ,1.08*a.drive,2.2);a.inv=.83;
    }
  }
  // Effective inverse mass governs how much the actor yields on contact.
  // An entering sumo has a wide silhouette, a low centre of mass and very
  // small compliance. Direct contact is a poor alternative to side-stepping.
  a.inv/=a.resistance;
}
function keepInBounds(s,a){
  const r=a.r;
  let x=clamp(a.x,-HALF+r,HALF-r),z=Math.min(a.z,DEPTH-r);
  let gap=DOOR*s.open;
  if(a.kind==='stay'||(a.kind==='in'&&a.passed)) z=Math.max(z,r);
  else if(Math.abs(z)<r){
    // Closest point on the sliding door panels / jambs. Stop corner cutting
    // without snapping a passenger out to the far side of the door.
    const ax=Math.abs(x), dx=gap-ax;
    if(dx<r){
      const side=a.pz>=0?1:-1;
      if(dx<=0||side*z<0) z=side*r;
      else {
        const length=Math.sqrt(dx*dx+z*z);
        if(length<r){
          x-=(x>=0?1:-1)*dx*(r/length-1);
          z*=r/length;
          if(length<.0001)z=side*r;
        }
      }
    }
  }
  a.x=x;a.z=z;
}
// 0.81 m buckets: each unordered neighbouring contact is visited once.
// Cache the candidate pairs for the short position-projection iterations.
function pairs(s){
  const all=s._all, head=s._buckets,next=s._next,out=s._pairs;
  head.fill(-1); let count=0;
  for(let i=0;i<all.length;i++){
    const a=all[i];
    const ix=clamp(Math.floor((a.x+5)/.81),1,18),iz=clamp(Math.floor((a.z+6)/.81),1,14),cell=ix+20*iz;
    for(let row=cell-20;row<=cell+20;row+=20)for(let k=row-1;k<=row+1;k++)
      for(let j=head[k];j!==-1;j=next[j]){
        const b=all[j],x=b.x-a.x,z=b.z-a.z;
        if(x*x+z*z<.788*.788){
          out[count++]=j;out[count++]=i;
        }
      }
    next[i]=head[cell];head[cell]=i;
  }
  s._count=count;
}
function solve(s){
  const arr=s._all, list=s._pairs;
  for(let k=0;k<s._count;k+=2){
    const a=arr[list[k]],b=arr[list[k+1]],dx=b.x-a.x,dz=b.z-a.z,rr=a.r+b.r;
    const d2=dx*dx+dz*dz;
    if(d2>=rr*rr)continue;
    const d=Math.sqrt(d2)||.000001,m=(rr-d)/(d*(a.inv+b.inv));
    a.x-=dx*m*a.inv;a.z-=dz*m*a.inv;
    b.x+=dx*m*b.inv;b.z+=dz*m*b.inv;
  }
  for(const a of arr)keepInBounds(s,a);
}
function input(s,u){
  const p=s.player;
  let x=+u.x||0,z=+u.z||0;
  const mag=Math.sqrt(x*x+z*z);
  if(mag>1){x/=mag;z/=mag}
  if(mag<.06)x=z=0;
  s.cooldown=Math.max(0,s.cooldown-DT);
  const asks=!!u.push&&(x!==0||z!==0);
  const shove=asks&&s.stamina>0&&s.cooldown<=0;
  if(shove){
    s.stamina=Math.max(0,s.stamina-DT*.71);
    if(s.stamina<=0)s.cooldown=1.4;
  }else if(!asks&&!s.cooldown) s.stamina=Math.min(1,s.stamina+DT*.39);
  s.push=clamp(s.push+(shove?4.2:-8)*DT,0,1);
  p.inv=1.82-1.53*s.push;
  // Keeping the shoulders braced after exhaustion only impedes movement;
  // release to return to an ordinary walk and recover.
  // Open floor: an ordinary 1.2 m/s walk. Bodies close around the player
  // (pressure) bring it down to the 0.64 m/s shuffle, and only there does
  // pushing add speed. Exhaustion stays slow (about 0.19 m/s while the push
  // is still held), so holding the push still fails.
  const tired=s.cooldown>0||asks&&s.stamina===0;
  const crowded=Math.min(1,s.pressure*6);
  const speed=tired?(.64+s.push*.46)*(s.cooldown>0?.45:.3)
    :1.2-(1.2-.64)*crowded+s.push*.46*crowded;
  p.fx=x*speed;p.fz=z*speed;
  if(mag>.06)p.angle+=Math.atan2(Math.sin(Math.atan2(x,z)-p.angle),Math.cos(Math.atan2(x,z)-p.angle))*.32;
  // Shoulders transfer impulse only in the direction of travel and nearby,
  // not as a radial blast; make a channel rather than throwing people.
  if(s.push>.01){
    for(const a of s.people){
      const dx=a.x-p.x,dz=a.z-p.z,d2=dx*dx+dz*dz;
      if(d2>(a.role==='sumo'?0.86*0.86:.674*.674))continue;
      const d=Math.max(.001,Math.sqrt(d2)), along=(dx*x+dz*z)/d;
      if(along<-.08)continue;
      const push=Math.min(1.28,s.push*sat((.674-d)*6)*(a.kind==='in'&&!a.passed?.52:1)/a.resistance);
      const side=(dx*(-z)+dz*x)>=0?1:-1;
      if(a.role==='sumo'){
        // A braced wrestler resists forward force. In a lull, a player
        // within arm's reach can edge two shoulders apart sideways.
        const yieldForce=s.push*sat((.86-d)*5)*(1.51-s.wave*.906);
        a.fx+=yieldForce*(-z*side);
        a.fz+=yieldForce*(x*side+z*.14);
      }else{
        a.fx+=push*(x*.78-z*side*1.26);a.fz+=push*(z*.78+x*side*1.26);
      }
      a.pushed=Math.max(a.pushed,Math.min(1,push));
    }
  }
}
function tick(s,u){
  if(s.status==='won'||s.status==='lost')return;
  s._tick++;
  s.time=s._tick/60-ARRIVAL;
  s.open=smooth((s.time+.54)/.54)*smooth((LIMIT-s.time)/1);
  if(s.time>=0)s.status='play';
  s.left=clamp(LIMIT-s.time,0,LIMIT);
  const next=s.waves.find(w=>w.end>s.time);
  s.waveIn=next?Math.max(0,next.time-s.time):Infinity;
  s.waveX=next?.x??0;
  s.wave=next?smooth((s.time-next.time+.19)*4.4)*smooth((next.end-s.time)*2.05):0;
  const p=s.player,all=s._all;
  if(s.time<0)return;
  for(const a of s.people)crowd(s,a);
  input(s,u);
  for(const a of all){
    a.px=a.x;a.pz=a.z;
    const follow=a===p?.34:.195;
    a.vx+=(a.fx-a.vx)*follow;
    a.vz+=(a.fz-a.vz)*follow;
    a.x+=a.vx*DT; a.z+=a.vz*DT;
    a.pushed=Math.max(0,a.pushed-DT*2.4);
  }
  pairs(s);
  for(let pass=0;pass<(s.stage===5?6:4);pass++)solve(s);
  let depth=0;
  for(const a of all){
    const vx=(a.x-a.px)*60,vz=(a.z-a.pz)*60;
    const v=Math.sqrt(vx*vx+vz*vz);
    a.stride=(a.stride+Math.min(v,2.9)*DT*6.7)%TAU;
    // Blend realised and desired displacement to retain inertia on contact.
    a.vx=clamp(vx*.54+a.vx*.46,-3.8,3.8);
    a.vz=clamp(vz*.54+a.vz*.46,-3.8,3.8);
    if(a===p)continue;
    if(a.kind!=='stay'&&v>.18){
      const angle=Math.atan2(a.vx,a.vz)-a.angle;
      a.angle+=Math.atan2(Math.sin(angle),Math.cos(angle))*.19;
    }
    const dx=a.x-p.x,dz=a.z-p.z,d=dx*dx+dz*dz;
    if(d<.62*.62)depth+=sat((.62-Math.sqrt(d))*7.3)*.24;
  }
  s.pressure+=(sat(depth)-s.pressure)*.16;
  // Only remove bodies that have reached the edge of the simulated aisle.
  // At Ryogoku the nearest standing riders can also make way at either end.
  for(let i=s.people.length-1;i>=0;i--){
    const a=s.people[i];
    if(a.kind==='out'&&a.z< -4.1||a.kind==='in'&&a.role!=='sumo'&&a.passed&&Math.abs(a.x)>HALF-a.r-.018||s.stage===5&&s.time>2.8&&a.kind==='stay'&&a.z<1.1&&Math.abs(a.x)>HALF-a.r-.011){
      s.people.splice(i,1);all.splice(i+1,1);
    }
  }
  if(p.z<=CLEAR)s.status='won';
  else if(s.left<=0)s.status='lost';
}
// Deterministic fixed ticks. The caller controls pauses by suspending advance.
export function advance(s,input={},dt=DT){
  if(s.status==='lost'||s.status==='won')return s;
  s._acc+=Math.max(0,Number.isFinite(dt)?dt:0);
  while(s._acc>=DT-1e-9){
    tick(s,input);s._acc-=DT;
    if(s.status==='lost'||s.status==='won')break;
  }
  return s;
}
