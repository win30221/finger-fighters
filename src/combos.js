// One path per attack. Only confirmed contacts can spend a buffered key.
// J = jab, K = kick, U = jump, A = airborne, B = backstep.
const links={
 J:{J:'JJ',K:'JK'}, JJ:{K:'JJK'}, JK:{K:'JKK'},
 K:{K:'KK',J:'KJ'}, FK:{J:'KJ'}, KJ:{UK:'KJUK',K:'KJUK'}, AK:{K:'AKK',J:'AKJ'}, B:{J:'BJ'}
};
const linkMoves={
 JJ:{name:'雙指連戳',kind:'jab',arm:true,hit:.145,duration:.47,reach:1.91,lunge:.59,damage:5,force:2.8},
 JK:{name:'戳踢二連',kind:'kick',hit:.17,duration:.49,reach:2.14,lunge:.52,damage:7,force:3.6},
 KK:{name:'連環踢',kind:'kick',hit:.183,duration:.52,reach:2.19,lunge:.88,damage:8,force:7.7},
 JJK:{name:'三連擊',kind:'kick',hit:.202,duration:.58,reach:2.21,lunge:.68,damage:15,force:10.2},
 JKK:{name:'迴旋掃腿',kind:'sweep',hit:.231,duration:.63,reach:2.23,lunge:.78,damage:11,force:8.7},
 KJ:{name:'挑空',kind:'jab',arm:true,hit:.173,duration:.52,reach:2.05,lunge:1,damage:9,force:2.6},
 KJUK:{name:'升空追擊',kind:'fly',air:true,hit:.174,duration:.585,reach:2.36,lunge:.84,damage:9,force:10},
 AKK:{name:'剪刀腳',kind:'fly',air:true,hit:.156,duration:.54,reach:2.27,lunge:1.25,damage:9,force:8.6},
 AKJ:{name:'雙指飛踢',kind:'fly',air:true,hit:.182,duration:.602,reach:2.25,lunge:1.27,damage:11,force:10.5},
 BJ:{name:'絆腳技',kind:'sweep',hit:.192,duration:.59,reach:2.17,lunge:1,damage:10,force:4.1},
 C:{name:'完美反擊',kind:'jab',arm:true,hit:.143,duration:.5,reach:2.16,lunge:.99,damage:18,force:9.3},
 S:{name:'彈指神功',kind:'snap',hit:.139,duration:.673,reach:2.41,lunge:1.05,damage:31,force:13.9}
};
const command=['','','U','J','K'];
const launcherPaths=['K','FK','KJ'];
const controlledByCPU=p=>solo&&p.i===1;
function linkWindow(p,a){
 return !controlledByCPU(p)&&launcherPaths.includes(a.path)?.46:.30
}
function startStrike(p,a){
 p.tap=null;
 p.guard=0;p.block=false;p.queue=null;p.useNext=false;p.pick=null;
 p.move={lead:p.lead,keys:'',count:1,total:0,t:time,fired:false,...a}
}
function storeInput(m,j){
 if(!links[m.path]||m.defended||m.stopLink||m.connected&&time>m.until)return false;
 let rest=m.keys+command[j],path=m.path;
 while(rest){
  const choices=links[path];
  if(!choices)return false;
  const key=Object.keys(choices).find(k=>rest.startsWith(k)||k.startsWith(rest));
  if(!key)return false;
  path=choices[key];rest=rest.slice(key.length)
 }
 m.keys+=command[j];
 return true
}
function stepLink(p,m=p.move,dashDir=0){
 if(!m)return;
 if(m.kind==='focus'){
  if(!m.ready&&time-m.t>=.34){m.ready=true;note(960,1550,.135,.064,'sine')}
  if(m.release&&m.ready)fireSnap(p);
  return
 }
 if(m.dashRequest&&m.connected&&!m.stopLink&&time<=m.until){
  const dir=m.dashRequest;m.dashRequest=0;
  beginDash(p,dir,m);return
 }
 if(!m.connected||m.stopLink||time>m.until||!m.keys||p.stun>time)return;
 const key=Object.keys(links[m.path]).find(k=>m.keys.startsWith(k));
 if(!key)return;
 const path=links[m.path][key],data=linkMoves[path];
 if(time-m.contact<(path==='JJ'?.095:path==='KJUK'?.127:.112))return;
 const target=hands[1-p.i],gap=abs(target.x-p.x);
 // Account for the remaining slide of a kicked opponent while the jab winds up.
 const slide=path==='KJ'?max(0,target.knock*p.side)*(1-Math.exp(-6.9*data.hit))/6.9:0;
 const from=p.capture();
 // Plant the old attacking pad before extending the other one.
 const lead=1-m.lead;
 p.lead=lead;
 startStrike(p,{...data,path,lead,from,keys:m.keys.slice(key.length),
    dashDir:dashDir||m.dashDir,count:m.count+1,total:m.total,lunge:clamp(gap+slide-1.68,.07,data.lunge+(dashDir<0?1.08:0)+(path==='KJ'?.16:0))});
 if(data.air){
  p.h=max(.001,p.h);p.vy=path==='KJUK'?5.37:max(p.vy,3.38);
  note(245,830,.14,.052)
 }
 const high=p.move.count===3;
 note(high?960:710,99,high?.21:.134,.081,'triangle')
}
function canFocus(p){
 return p.energy>=100&&!p.move&&!p.pick&&!p.using&&!p.item&&!p.h&&p.stun<=time
}
function focus(p){
 startStrike(p,{kind:'focus',hit:Infinity,duration:Infinity,lunge:0,reach:0});
 p.v=0
}
function releaseFocus(p,cancel=false){
 const a=p.move;
 if(a?.kind!=='focus')return;
 if(cancel||time-a.t<.20){
  p.move=null;
  if(!cancel)strike(p,3);
 }else if(a.ready)fireSnap(p);
 else a.release=true
}
function fireSnap(p){
 if(p.move?.kind!=='focus')return;
 p.energy=0;
 startStrike(p,{...linkMoves.S,path:'S',lead:1});
 callout(p,'彈指神功',0);
 note(1540,70,.18,.12,'sawtooth');
 note(248,42,.24,.17,'triangle');hud()
}
function breakChain(p){
 cancelDash(p);
 p.queue=null;p.counter=0;
 if(p.move){p.move.stopLink=true;p.move.keys=''}
}
function counter(p){
 if(time>=p.counter||p.move||p.stun>time||p.h||p.using)return false;
 const from=p.capture();
 p.counter=0;p.parry=0;
 startStrike(p,{...linkMoves.C,path:'C',from});return true
}
function earn(p,n){
 const old=p.energy;
 p.energy=min(100,p.energy+n);
 if(old<100&&p.energy===100)note(725,1350,.23,.081)
}
function landed(p,a,target,trade){
 if(a.path!=='S')earn(p,Math.min(22,a.damage+7));
 earn(target,Math.ceil(a.damage*.83));
 if(a.prop)return;
 a.total+=a.damage;
 if(a.name&&a.path!=='S')callout(p,(a.dashDir?(a.dashDir>0?'前衝':'後撤')+'・':'')+a.name,a.count,a.total);
 if(a.count>=2){
  note(a.count===2?490:740,a.count===2?700:1170,.103,.066);
  hitStop=max(hitStop,a.count===3?.078:.049);
  if(a.count===3){shake=max(shake,.128);spark(target.x,.98,16)}
 }
 if(trade)return;
 if(links[a.path]){
  const window=linkWindow(p,a);
  a.connected=true;a.contact=time;a.until=time+window;
  a.duration=max(a.duration,time-a.t+window+.018);
  if(a.path==='J')target.stun=max(target.stun,time+.251);
  if(a.path==='K'||a.path==='FK')target.stun=max(target.stun,time+.212);
  // In solo play the bot needs time to recover before it can decide to
  // retreat or parry again. This doesn't extend the human player's stun.
  if(solo&&!practice&&p.i===0&&difficulty<2){
   bot.recoverUntil=max(bot.recoverUntil,a.until+[.16,.07][difficulty]);
  }
  if(solo&&!practice&&p.i===1)planLink(a)
 }
 if(a.path==='KJ'||a.path==='S'||a.path==='KJUK'){
  target.h=max(.001,target.h);
  target.vy=a.path==='KJ'?(controlledByCPU(p)?6.38:7.08):a.path==='S'?5.85:1.95;
  target.stun=max(target.stun,time+(a.path==='KJ'?.449:.39));
  target.tumble={t:time,high:a.path==='S'}
 }
 if(a.path==='BJ'||a.path==='JKK'){
  target.slip=time;target.stun=time+.72
 }
}
function planLink(m){
 const opts=m.path==='KJ'?['UK']:Object.keys(links[m.path]);
 if(m.path==='AK'||difficulty>0||m.count<2){
  const rate=[.21,.61,.9][difficulty];
  if(Math.random()<rate){
   m.intent=opts[Math.floor(Math.random()*opts.length)];
   m.think=time+[.218,.151,.09][difficulty]+Math.random()*.042
  }
 }
}
function chainCPU(p,gap){
 const m=p.move;
 if(m?.intent&&time>=m.think){
  for(const k of m.intent)storeInput(m,command.indexOf(k));
  m.intent=null;bot.attack=time+.58;bot.think=time+.36
 }
 if(m?.kind==='focus'){
  if(time-m.t>=m.hold)releaseFocus(p);
  return true
 }
 if(p.counter>time&&time>p.counter-.24&&p.riposte&&gap<2.97&&counter(p)){
  bot.guard=false;bot.dir=0;bot.attack=time+.63;return true
 }
 if(canFocus(p)&&gap<3.19&&gap>1.65&&time>=bot.attack&&time>=bot.think&&time>=bot.nextSnap){
  bot.nextSnap=time+1.06;
  if(Math.random()<[.33,.72,.91][difficulty]){
   bot.guard=false;bot.dir=0;focus(p);p.move.hold=[.61,.49,.366][difficulty];
   bot.attack=time+1.34;return true
  }
 }
 return false
}
const chainUI=all('.player').map((panel,i)=>{
 const holder=document.createElement('div');
 holder.className='chargeBox';
 holder.innerHTML='<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M9 1h10l-6 8h6L3 23l4-10H1Z"/></svg><div class="gauge"><i></i></div><strong></strong>';
 panel.append(holder);
 const label=document.createElement('div');
 label.className='chainResult '+(i?'right':'left');
 label.innerHTML='<div><i></i><b></b></div><span></span>';
 label.hidden=true;
 $('#app').append(label);
 return {holder,bar:holder.querySelector('i'),status:holder.querySelector('strong'),label}
});
function energyText(p){
 if(p.energy<100)return p.energy+'%';
 if(p.move?.kind==='focus')return p.move.ready?'放開！':'蓄力中';
 return p.item?'先用道具':solo&&p.i?'彈指就緒':'長按戳'
}
function syncEnergy(p){
 const ui=chainUI[p.i],active=phase==='count'||phase==='play';
 ui.holder.hidden=!active;
 ui.bar.style.width=p.energy+'%';
 const full=p.energy===100;
 ui.holder.classList.toggle('charged',full);
 ui.status.textContent=energyText(p);
 buttons[p.i*6+3].classList.toggle('litKey',active&&full&&!p.item)
}
function callout(p,name,count,total=0){
 const ui=chainUI[p.i],l=ui.label;
 ui.until=time+(count===2?.81:1.04);
 l.hidden=false;
 l.querySelector('i').textContent=count>1?count:'';
 l.querySelector('b').textContent=count>1?' HIT':count?'COUNTER':'MAX';
 l.querySelector('span').textContent=name+(count>1?'  −'+total:'');
 l.classList.toggle('finalHit',count!==2);
 l.getAnimations().forEach(a=>a.cancel());
 l.animate([{translate:(p.i?22:-22)+'px 0',scale:'.79',opacity:.4},{scale:'1.12',offset:.52},{translate:'0 0',scale:'1'}],{duration:182,easing:'ease-out'})
}
function clearCalls(){coachClear();for(const u of chainUI){u.label.hidden=true;u.until=0}}
function updateCalls(){
 coachUpdate();
 for(const p of hands){
  const ui=chainUI[p.i];
  if(!ui.label.hidden&&time>=ui.until)ui.label.hidden=true;
  if(p.energy===100){
   const msg=energyText(p);
   if(ui.status.textContent!==msg)ui.status.textContent=msg;
   buttons[p.i*6+3].classList.toggle('litKey',phase==='play'&&!p.item)
  }
 }
}

// During a solo match, distinguish accepted buttons from confirmed hits.
const airCoach=document.createElement('div');
airCoach.id='airCoach';
airCoach.hidden=true;
airCoach.innerHTML='<strong>升空追擊</strong><span>踢 <kbd>G</kbd></span><i>›</i><span>戳 <kbd>F</kbd></span><i>›</i><span>踢 <kbd>G</kbd></span><em></em>';
$('#app').append(airCoach);
const airKeys=[...airCoach.querySelectorAll('span')];
let airStatus='',airUntil=0,airMove=null;
function coachDisplay(n,message='',result=''){
 const state=n+message+result;
 if(airStatus===state)return;
 airStatus=state;
 airCoach.hidden=!n;
 if(!n)return;
 airCoach.dataset.result=result;
 airCoach.querySelector('em').textContent=message;
 airKeys.forEach((e,k)=>{e.className=k<n?'entered':k===n?'now':''})
}
function coachClear(){
 airUntil=0;airMove=null;coachDisplay(0)
}
function coachUpdate(){
 if(!solo||practice||phase!=='play'){coachClear();return}
 const p=hands[0],a=p.move;
 const active=a&&(launcherPaths.includes(a.path)||a.path==='KJUK');
 if(active){
  if(a!==airMove){airMove=a;airUntil=0}
  if(airUntil){if(time>airUntil)coachDisplay(0);return}
  const n=a.path==='KJUK'?3:a.path==='KJ'?(a.keys.includes('K')?3:2):
          a.keys.startsWith('J')?(a.keys.includes('K')?3:2):1;
  if(a.defended){airUntil=time+.92;coachDisplay(n,'被格擋','miss')}
  else if(!a.fired&&time-a.t>a.hit+.079){
   airUntil=time+1;coachDisplay(n,hands[1].h>.23?'對手跳開了':'再靠近一點','miss')
  }else if(a.fired&&a.path==='KJUK'){
   airUntil=time+.85;coachDisplay(3,'接招成功','hit')
  }else if(a.connected&&time>a.until){
   if(a.path==='KJ'){airUntil=time+.85;coachDisplay(2,'最後一踢要快些','miss')}
   else coachClear()
  }else if(a.keys.startsWith('K')&&a.path!=='KJ')coachClear();
  else coachDisplay(n)
 }else if(airMove){
  if(!airUntil&&airMove.defended){
   airUntil=time+.96;coachDisplay(airMove.count,'被格擋','miss')
  }else if(!airUntil&&p.stun>time){
   airUntil=time+.8;coachDisplay(airMove.count,'被打斷','miss')
  }else if(a||time>=airUntil)coachClear()
 }
}
