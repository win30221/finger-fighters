let hitStop=0;
const moves={
 jab:{arm:true,hit:.112,duration:.367,reach:1.82,damage:9,force:3.1,lunge:.12},
 kick:{hit:.178,duration:.525,reach:2.16,damage:14,force:5.4,lunge:.08},
 drive:{arm:true,hit:.20,duration:.633,reach:1.97,damage:15,force:9,lunge:1.05},
 sweep:{hit:.244,duration:.746,reach:2.14,damage:16,force:6.4,lunge:.94},
 fly:{hit:.152,duration:.606,reach:2.22,damage:19,force:9.5,lunge:.94,air:true},
 smash:{arm:true,hit:.162,duration:.642,reach:1.94,damage:22,force:7.6,lunge:.52,air:true}
};
function hud(){
 for(let p of hands){
  syncEnergy(p);
  const wrap=all('.player')[p.i];
  wrap.querySelector('.life div').style.width=p.hp+'%';wrap.querySelector('.hp').textContent=p.hp;
  wrap.querySelectorAll('.power i').forEach((el,i)=>el.classList.toggle('lit',p.wins>i));
 }
 const secs=Math.ceil(remaining);
 if(+$('#clock span').textContent!==secs&&secs<=5&&secs>0)note(822,554,.08);
 $('#clock span').textContent=String(secs).padStart(2,'0');$('#clock').classList.toggle('last',secs<=5);
 $('#round').textContent='ROUND '+round;
}
function begin(){
 if(practice)return startPractice();
 if(phase==='next')round++;
 else if(phase!=='draw'){
  round=1;hands.forEach(p=>p.wins=0)
 }
 clearCalls();clear();resetBot();$('#options').hidden=$('#home').hidden=true;
 wake();phase='count';timer=2.10;remaining=45;last=performance.now();
 shake=0;beat=0;hitStop=0;
 $('#logo').hidden=$('#central').hidden=true;$('#pause').hidden=false;$('#full').hidden=true;
 $('#guide').hidden=false;$('#guide').textContent=solo?'紅方 P1　·　連按兩下 D 前衝、A 後撤':'同方向連按兩下衝刺　·　衝刺中可接招';
 hands.forEach(place);resetProps();
 for(let s of particles){s.life=0;s.m.visible=false}
 popup.length=0;$('#pop').replaceChildren();hud();setMessage('3');note(440,440,.17)
}
function finish(){
 for(const u of chainUI)u.until=min(u.until,time+.75);
 const [a,b]=hands;
 const victor=a.hp===b.hp?null:a.hp>b.hp?a:b;
 if(victor){
  victor.wins++;
  for(const p of hands){p.fall=time;p.pose();p.finishPose(p===victor)}
 }
 const done=victor?.wins===2;
 resetProps();phase=!victor?'draw':done?'end':'next';timer=.82;clear();resetBot();hud();
 $('#home').hidden=false;$('#mode').hidden=false;
 winner=!victor?'平手！':(solo?(victor.i?'電腦':'你'):'P'+(victor.i+1))+(done?' 奪冠！':' 勝利！');
 setMessage(winner);
 $('#guide').hidden=$('#pause').hidden=true;$('#full').hidden=!document.fullscreenEnabled;
 $('#mode').textContent='P1　'+a.wins+'：'+b.wins+(solo?'　CPU':'　P2');
 $('#start span').textContent=!victor?'重打回合':done?'再戰一場':'下一回合';
 for(let p of hands){cancelDash(p);p.move=null;p.v=0;p.h=0;p.fall=time;p.walk=0;p.block=false;p.guard=0}
 if(victor)(done?[392,493,587,784,988,1174]:[392,493,587]).forEach((n,i)=>note(n,n,.41,.125,'triangle',i*.105));
 else note(392,128,.45,.15)
}
function guardHeld(p){return solo&&p.i===1?bot.guard:buttons[p.i*6+5].classList.contains('held')}
function direction(p){
 if(solo&&p.i===1)return bot.dir;
 const i=p.i*6;
 return Number(buttons[i+1].classList.contains('held'))-Number(buttons[i].classList.contains('held'))
}
function strike(p,j,dashDir=0){
 if(p.using){if(p.using.end-time<.125)p.queue={j,until:time+.125};return}
 p.pick=null;p.useNext=false;
 if(j===3&&counter(p))return;
 if(p.move&&p.stun<=time&&storeInput(p.move,j))return;
 if(p.move||p.stun>time){
  // Keep the opener when a fast sequence starts just before recovery.
  const q=p.queue,assist=solo&&!practice&&!p.i;
  if(assist&&q?.next&&time<q.until&&q.next.length<3&&storeInput(q,j)){
   q.next.push(j);return
  }
  p.queue={j,until:time+(assist?.20:.125)};
  if(assist&&(j===3||j===4))Object.assign(p.queue,{path: j===3?'J':'K',keys:'',next:[]});
  return
 }
 if(j===2){
  if(p.h===0){p.vy=7.52;p.h=.001;p.block=false;p.guard=0;note(250,670,.16,.073,'triangle')}
  return
 }
 const forward=!dashDir&&direction(p)*p.side>0;
 const kind=j===3?(p.h?'smash':forward?'drive':'jab'):(p.h?'fly':forward?'sweep':'kick');
 if(kind==='smash')p.vy=-10.75;
 if(kind==='fly')p.vy=min(p.vy,1.42);
 p.guard=0;p.block=false;
 const path=kind==='jab'?'J':kind==='kick'?(!dashDir&&direction(p)*p.side<0?'B':'K'):kind==='fly'?'AK':'';
 const move={kind,path,...moves[kind]};
 if(!controlledByCPU(p)){
  // Forward + kick still sweeps and breaks a guard. It can now lift on jab.
  if(kind==='sweep')move.path='FK';
  if(path==='K')move.lunge=clamp(abs(hands[1-p.i].x-p.x)-2.02,.08,.46)
 }
 if(dashDir){
  move.dashDir=dashDir;
  const gap=abs(hands[1-p.i].x-p.x);
  move.lunge=clamp(gap-1.72,.06,dashDir<0?1.38:.78);
  if(dashDir<0)move.hit+=.046;
 }
 startStrike(p,move);
 note(j===3?580:420,72,.17,.085,'triangle')
}
function advance(p,dt){
 if(p.move&&time-p.move.t>=p.move.duration)p.move=null;
 const travel=dashTravel(p,dt);
 dashTick(p);
 propUpdate(p);
 const bracing=guardHeld(p)&&!p.h;
 if(bracing){p.queue=null;p.pick=null;releaseFocus(p,true);if(p.move)p.move.keys=''}
 else stepLink(p);
 if(p.queue&&time>=p.stun&&!p.move&&!p.using){
  const q=p.queue;p.queue=null;
  if(time<q.until){
   strike(p,q.j);
   if(p.move&&q.next)for(const key of q.next)storeInput(p.move,key)
  }
 }
 const rushing=isDashing(p);
 const a=p.move,dir=bracing||rushing?0:direction(p),canMove=!a&&!rushing&&!p.using&&p.stun<=time;
 const back=dir*p.side<0;
 const guarding=back||bracing;
 if(guarding&&!p.wasBack&&canMove&&p.h===0&&p.guardReady<=time){
  p.parry=time+.155;p.guardReady=time+.53
 }
 p.wasBack=guarding;
 p.block=canMove&&guarding&&!p.h;
 p.braced=p.block&&bracing;if(p.block)p.pick=null;
 if(!p.block)p.parry=0;
 const incoming=hands[1-p.i].move;
 const defending=p.block&&(bracing||abs(p.v)<.3||incoming&&!incoming.fired||shots.some(s=>s.owner!==p&&s.k!=="banana"&&abs(s.x-p.x)<1.42));
 const contact=p.deflected-time>.098&&canMove&&!p.h;
 p.guard=clamp(p.guard+dt*((defending||contact)?6.8:-6.6));
 p.v=p.braced?0:mix(p.v,canMove?dir*(back?2.69:3.35):0,min(1,dt*26));
 if(!dir&&abs(p.v)<.08)p.v=0;
 let advance=travel;
 if(a){
  const elapsed=time-a.t;
  const ease=t=>.5-.5*cos(PI*clamp(t/a.hit));
  advance+=p.side*a.lunge*(ease(elapsed)-ease(elapsed-dt));
 }
 p.x+=(p.v+p.knock)*dt+advance;p.knock*=Math.exp(-dt*6.9);
 if(p.h>0){
  p.vy-=22*dt;p.h=max(0,p.h+p.vy*dt);
  if(!p.h){p.land=time+.185;p.vy=0;note(121,54,.102,.078);spark(p.x,.055,5)}
 }
}
function resolve(p,a,trade){
 const target=hands[1-p.i];
 const guard=target.block,parry=guard&&time<target.parry;
 const blocked=guard&&!parry&&a.kind!=='sweep';
 const power=blocked?(target.braced?0:2):a.damage,y=a.kind==='sweep'?.3:a.kind==='smash'?.72:1.23;
 const impactX=target.x+target.side*(guard?.525:.18);
 if(blocked||parry){target.deflected=time+.18;target.guard=1;a.defended=true}
 if(parry){
  breakChain(p);earn(target,23);target.counter=time+.43;
  if(solo&&target.i===1)target.riposte=Math.random()<[.14,.56,.9][difficulty];
  target.parry=0;p.stun=time+.6;p.move=null;p.using=null;p.recoil={t:time,amp:.85,parried:a.prop?null:a};p.hurt=time+.25;p.knock=-3.3*p.side;
  pop(target,'完美格擋！','#67f4ff');spark(impactX,.645,13);shake=.08;hitStop=.048;
  if(practice)reportDrillHit(p,a,false,true);
  note(1100,470,.32,.17,'sine');note(1540,693,.35,.075,'triangle',.05);hud();return
 }
 target.hp=max(0,target.hp-power);target.knock=p.side*a.force*(blocked?(target.braced?.11:.36):1);
 target.recoil={t:time,heavy:!blocked&&power>=15,amp:blocked?.23:power>=15?1:.68};target.hurt=time+(blocked?.077:.255);
 let lost=false;
 if(!blocked){
  breakChain(target);cancelProp(target);if(target.recoil.heavy)lost=disarm(target,p);target.block=target.braced=false;
  target.stun=time+(power>=15?.252:.146);
  if(target.move&&!trade)target.move=null;
  landed(p,a,target,trade);
 }else{
  earn(target,5);
 }
 if(practice)reportDrillHit(p,a,blocked,false);
 hitStop=max(hitStop,blocked?.025:power>=15?.071:.045);
 shake=max(shake,blocked?.032:power>=15?.14:.07);
 spark(impactX,blocked?.645:(a.level??(y+target.h)),blocked?6:power>=15?27:18);
 pop(target,lost?'道具掉落！ −'+power:!power?'格擋！':(blocked?'擋 ':guard?'破防 ':'')+'−'+power,blocked?'#a6f5ff':power>=15?'#ffda32':'#fff');
 if(blocked){note(480,150,.19,.11,'triangle');note(950,680,.124,.095,'sine')}
 else{note(205,46,.24,.35);note(146,39,.132,.098,'sawtooth')}
 hud()
}
function step(dt){
 if(!practice){
  if(solo)cpuTurn();
  remaining=max(0,remaining-dt)
 }
 const [a,b]=hands;
 for(let p of hands){p.prev=p.x;advance(p,dt)}
 const gap=1.57,bound=3.38;
 a.x=max(-bound,a.x);b.x=min(bound,b.x);
 if(b.x-a.x<gap){
  // Stop a lone approach at the other hand instead of carrying it along.
  const mid=clamp((a.x+b.x)/2,-bound+gap/2,bound-gap/2);
  if(a.x>a.prev&&b.x>=b.prev&&!a.move&&!b.move)a.x=b.x-gap;
  else if(b.x<b.prev&&a.x<=a.prev&&!a.move&&!b.move)b.x=a.x+gap;
  else{a.x=mid-gap/2;b.x=mid+gap/2}
 }
 const hits=[];
 for(let p of hands){
  soles(p,hands[1-p.i],dt);
  const m=p.move,other=hands[1-p.i];
  if(!m||m.fired||time-m.t<m.hit||time-m.t>m.hit+.079)continue;
  if(abs(p.x-other.x)>m.reach)continue;
  if(m.kind==='sweep'&&other.h>.23)continue;
  if(!m.air&&other.h>(m.kind==='kick'?1.05:.85))continue;
  if(m.kind==='smash'&&(p.h>.34||other.h>.64))continue;
  m.fired=true;hits.push([p,m]);
 }
 // Collect both contacts first so a simultaneous knockout is a draw.
 for(let [p,m] of hits)resolve(p,m,hits.length===2);
 if(practice){practiceTick();return}
 if(a.hp&&b.hp)stepProps(dt);
 if(!a.hp||!b.hp||remaining<=0)finish();
}
function update(dt){
 if(hitStop>0){hitStop=max(0,hitStop-dt);return}
 time+=dt;timer-=dt;
 if(phase==='count'){
  if(timer<=0){if(solo)bot.think=time+[.45,.29,.18][difficulty];phase='play';timer=.38;nextBeat=time;setMessage('開打！');note(942,942,.38,.13)}
  else{const count=String(min(3,Math.ceil(timer/.7)));if($('#message').textContent!==count){note(440,440,.17);setMessage(count)}}
 }else if(phase==='play'){
  if(timer<0)setMessage('');
  step(dt)
 }else if(phase!=='title'&&timer<=0)$('#central').hidden=false;
 shake=max(0,shake-dt*.94);
 updateCalls();animateFx(dt)
}

