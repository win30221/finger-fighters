// Computer controls submit the same directional, guard, attack and item
// commands as a player. Only react to visible moves and objects.
const levels=[
 {name:'簡單',reaction:.27,break:.72,defend:.17,loot:.46,read:.19},
 {name:'一般',reaction:.185,break:.43,defend:.34,loot:.72,read:.49},
 {name:'困難',reaction:.096,break:.145,defend:.75,loot:.91,read:.81}
];
let solo=document.body.dataset.default==='cpu',difficulty=1;
let bot;
function resetBot(){
 bot={recoverUntil:0,nextSnap:0,dir:0,guard:false,think:0,attack:0,until:0,threat:null,react:Infinity,
      jump:null,target:null,previous:'',lastBlock:0}
}
function cpuTurn(){
 const [r,b]=hands,c=levels[difficulty],gap=b.x-r.x;
 const roll=p=>Math.random()<p,wait=t=>t*(.78+Math.random()*.48);
 function steer(dir=0,guard=false){bot.dir=dir;bot.guard=guard}
 function commit(duration){bot.until=time+duration;bot.think=bot.until}
 function leap(attack,dir){
  steer(dir);strike(b,2);bot.jump=attack?time+wait(.216):null;
  commit(.59)
 }
 function hit(kind){
  steer(kind==='sweep'||kind==='drive'?-1:0);
  strike(b,kind==='jab'||kind==='drive'||kind==='smash'?3:4);
  bot.previous=kind;
  bot.attack=time+moves[kind].duration+wait(c.break);
  bot.think=time+moves[kind].duration;
  bot.until=0;bot.jump=null
 }
 if(time<bot.recoverUntil&&!b.move&&!b.using){
  steer();bot.jump=null;bot.threat=null;bot.react=Infinity;
  bot.attack=max(bot.attack,bot.recoverUntil+.035);
  return
 }
 if(chainCPU(b,gap))return;
 if(b.stun>time||b.move||b.using||b.pick){
  steer();bot.jump=null;
  if(b.stun>time)bot.attack=max(bot.attack,b.stun+wait(c.reaction)*.55);
  return
 }
 if(b.h){
  if(bot.jump&&time>=bot.jump&&gap<3.05){
   hit(gap<2.35&&roll(.58)?'smash':'fly')
  }
  return
 }
 bot.jump=null;
 // Roll once per threat, with a delayed response. Repeated frames don't
 // give the computer extra chances at a perfect guard.
 const shot=shots.find(s=>s.owner===r&&!s.skid&&
    (s.k==='banana'?s.dest>b.x-1.25&&s.dest<b.x+1.25:s.x<b.x+.08));
 const incoming=shot||(r.move&&!r.move.fired&&gap<r.move.reach+r.move.lunge+.28?r.move:null);
 if(incoming!==bot.threat){
  bot.threat=incoming;bot.react=incoming&&roll(c.defend)?time+wait(c.reaction):Infinity;
  if(incoming===shot&&shot&&shot.k!=='banana'){
   const eta=(b.x-shot.x-.6)/abs(shot.vx);
   bot.react=max(bot.react,time+eta-wait(.135))
  }
 }
 if(incoming&&time>=bot.react){
  bot.react=Infinity;
  if(shot?.k==='banana'||incoming.kind==='sweep'&&roll(.65)){
   leap(gap<3.5,-1);return
  }
  steer(0,true);commit(wait(.32));return
 }
 if(time<bot.until||time<bot.think)return;
 bot.think=time+wait(c.reaction);
 steer();
 const ready=time>=bot.attack;
 if(b.item&&ready&&(b.item!=='pencil'||gap<2.49)&&(!r.h||roll(.25))){
  if(!r.braced||b.item==='banana'||!roll(c.read)||gap>3.1){
   useProp(b);bot.attack=b.using.end+wait(c.break)*.65;return
  }
 }
 // Approach from the left if the item is behind us. Stop retreating
 // once it is in reach so back-guard won't prevent pickup.
 const loot=!b.item&&[...loose,drop].filter(d=>d&&
   !(d.former===1&&d.age-d.duration<1.12)&&d.x>r.x+.64&&d.x<3.94)
   .sort((u,v)=>abs(u.x-b.x)-abs(v.x-b.x))[0];
 if(loot!==bot.target){bot.target=loot;bot.seek=loot&&roll(c.loot)}
 if(bot.seek&&(gap>2.13||abs(loot.x-b.x)<.97||!ready)){
  const dx=loot.x-b.x;
  steer(dx<-.83?-1:dx>.48?1:0);
  if(dx<-.83||dx>.48||loot.b||loot.y<1.35)return
 }
 if(!ready){
  if(gap<2.14&&b.x<3.11&&roll(.42)){steer(1);commit(wait(.225))}
  else if(gap>2.86)steer(-1);
  else if(gap<2.5&&roll(c.defend*.54)){steer(0,true);commit(wait(.234))}
  return
 }
 if(gap>3.01){
  if(gap<4.35&&roll(.16)&&!b.item)leap(true,-1);
  else steer(-1);
  return
 }
 if(r.h>.45&&r.vy>0&&roll(c.read)){steer(0,true);commit(.29);return}
 if(r.block&&roll(c.read)){hit('sweep');return}
 if(roll(.115)&&time>bot.lastBlock+.9){
  bot.lastBlock=time;steer(0,true);commit(wait(.27));return
 }
 if(gap>2.17&&roll(.19)){leap(true,-1);return}
 if(gap>2.22&&roll(.38)){steer(-1);return}
 const options=gap<1.93?['jab','jab','kick','kick','drive','sweep']:
    gap<2.22?['kick','kick','sweep','drive']:['drive','drive','sweep'];
 const paths=options.filter(k=>k!==bot.previous||roll(.24));
 hit(paths[Math.floor(Math.random()*paths.length)])
}
