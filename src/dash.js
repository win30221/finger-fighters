// Direction is relative to each fighter. Only distinct down / up / down
// edges count. Use simulation time so hit stop preserves the tap window.
const dashTap=.32, dashGrace=.25;
function isDashing(p){return p.dash && time<p.dash.end}
function clearDashInput(p){
 p.tap=null;
 if(p.move)p.move.dashRequest=0;
 if(p.dash){p.dash.buffer=null;p.dash.link=null}
}
function cancelDash(p){
 clearDashInput(p);p.dash=null
}
function tapDirection(p,dir){
 const first=p.tap;
 p.tap=null;
 if(phase!=='play'||guardHeld(p)||p.h||p.stun>time||p.using||isDashing(p)||direction(p)===0)return;
 const m=p.move;
 if(m&&(!['J','K','FK'].includes(m.path)||m.defended||m.stopLink||m.dashDir||
    (m.connected?time>m.until:time-m.t>m.hit+.079)))return;
 if(first?.dir!==dir||!first.up||time-first.t>dashTap){
  p.tap={dir,t:time};return
 }
 if(time<p.nextDash)return;
 // An early double tap is only spent on hit confirmation.
 if(m&&!m.connected){m.dashRequest=dir;return}
 beginDash(p,dir,m)
}
function beginDash(p,dir,link=null){
 const forward=dir>0,duration=link ? .15 : forward ? .19 : .17;
 const from=link?p.capture():null;
 p.dash={dir,t:time,end:time+duration,duration,until:time+duration+dashGrace,
         distance:link?(forward ? .92 : .81):(forward?1.83:1.04),from,link,buffer:null};
 if(link)link.until=p.dash.until;
 p.nextDash=time+.4;p.tap=p.move=p.queue=p.pick=null;
 p.block=p.braced=false;p.guard=p.parry=p.counter=p.v=0;
 p.swing=null;p.useNext=false;
 note(forward?420:325,78,.143,.044,'triangle');
 note(148,54,.108,.048,'sine',.042);
 if(practice&&!p.i)practiceDash(p.dash)
}
// Buffer a whole legal string during the short burst. A dash itself never
// counts as a hit, and the existing combo graph decides which keys can follow.
function dashInput(p,key){
 const d=p.dash;
 if(!d||time>d.until||p.stun>time)return false;
 if(key===2){
  if(isDashing(p))p.v=p.side*d.dir*3.35;
  cancelDash(p);return false
 }
 if(d.link){
  storeInput(d.link,key)
 }else if(!d.buffer){
  d.buffer={key,path:key===3?'J':'K',keys:''}
 }else storeInput(d.buffer,key);
 return true
}
function dashTick(p){
 const d=p.dash;
 if(!d)return;
 if(p.stun>time||guardHeld(p)||p.h||p.using||time>d.until){cancelDash(p);return}
 if(time<d.end)return;
 if(d.link?.keys){
  stepLink(p,d.link,d.dir);
  if(p.move)p.dash=null
 }else if(d.buffer){
  const {key,keys}=d.buffer;
  p.dash=null;
  strike(p,key,d.dir);
  if(p.move)p.move.keys=keys
 }
}
function dashTravel(p,dt){
 const d=p.dash;
 if(!d||time-d.end>dt)return 0;
 const t=(time-d.t)/d.duration;
 return p.side*d.dir*d.distance*(smooth(t)-smooth(t-dt/d.duration))
}
