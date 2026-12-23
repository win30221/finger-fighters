// The trainer reads the same move paths, hit windows and contacts as a real match.
let practice=document.body.dataset.default==='practice';
const lessons=[
 ['JJK','JJK','可提前輸入下一擊'],
 ['JJ','JJ','連按兩次戳'],
 ['JK','JK','戳中後接踢'],
 ['KK','KK','連按兩次踢'],
 ['JKK','JKK','戳中後連按兩次踢'],
 ['KJ','KJ','踢中後接戳'],
 ['KJUK','KJK','最後按踢會自動跳起'],
 ['AKK','UKK','跳起後連按兩次踢'],
 ['AKJ','UKJ','跳起後按踢再按戳'],
 ['BJ','BKJ','按住後退再踢，接戳'],
 ['C','DJ','抓準時間格擋後按戳'],
 ['S','JR','長按戳，蓄滿後放開'],
 ['rush','FFJJK','連點兩下進，再戳戳踢','前衝三連擊','JJK',1],
 ['evade','BBKK','連點兩下退，立刻踢踢','後撤連環踢','KK',-1],
 ['pursue','JFFK','戳中後連點兩下進，再踢','衝刺追擊','JK',1],
 ['free','','自由出招，試著連擊']
].map(([path,seq,hint,label,goal=path,dash=0])=>({path,seq,hint,goal,dash,name:label||linkMoves[path]?.name||'連招辨識',wins:0}));
const drillSelect=$('#drill');
for(const t of lessons)drillSelect.add(new Option(t.name,t.path));
const padSymbol='BFUJKD',notation={B:['退','A'],F:['進','D'],U:['跳','W'],J:['戳','F'],K:['踢','G'],D:['擋','S'],R:['放開','']};
let lesson=lessons.find(t=>practice&&t.path===location.hash.slice(1))||lessons[0],trial;
drillSelect.value=lesson.path;
function practiceMessage(head,hint,tone=''){
 const response=$('#response');
 if(response.dataset.tone!==tone)response.dataset.tone=tone;
 if($('#verdict').textContent!==head)$('#verdict').textContent=head;
 if($('#advice').textContent!==hint)$('#advice').textContent=hint
}
function practiceMeter(value){
 const meter=$('#cadence');
 meter.hidden=value==null;
 if(!meter.hidden)meter.firstElementChild.style.transform='scaleX('+clamp(value)+')'
}
function drillSequence(){
 return lesson.path==='KJUK'&&trial.history.includes('U')?'KJUK':lesson.seq
}
function showPracticeKeys(){
 const history=trial.history,seq=drillSequence();
 // A stray button may be ignored by the combat buffer. Keep it visible
 // without suggesting that it belongs in the successful sequence.
 const matched=new Set();
 let step=0;
 for(let i=0;i<history.length;i++){
  if(seq[step]===history[i]){matched.add(i);step++}
 }
 const build=(s,target)=>{
  if(!s)return target?'任意組合技':'等待按鍵…';
  let html='';
  for(let n=0;n<s.length;n++){
   const k=s[n],pos=target?n:n+history.length-s.length;
   const [name,cap]=notation[k];
   if(n)html+=target&&lesson.path==='BJ'&&n===1?'＋':'<svg class="sep" viewBox="0 0 16 16"><path d="m5 2 6 6-6 6"/></svg>';
   const state=target?
     (trial.success||pos<step?'correct':pos===step?'next':''):
     (seq?(matched.has(pos)?'correct':trial.success?'':'incorrect'):trial.success?'correct':'');
   html+='<span class="keyCap '+state+'">'+(target&&lesson.path==='S'&&k==='J'?'長按戳':name)+(cap?'<kbd>'+cap+'</kbd>':'')+'</span>'
  }
  return html
 };
 $('#wanted').classList.toggle('compact',seq.length>4);
 $('#wanted').innerHTML=build(seq,true);
 $('#pressed').classList.toggle('compact',history.length>4);
 $('#pressed').innerHTML=build(history.slice(-6),false);
 $('#inputLabel').textContent=trial.kept?'上次':'輸入';
 $('#practiceWins').textContent='成功 '+lesson.wins+' 次'
}
function resetPractice(keep=false){
 const old=trial;
 clear();clearCalls();resetBot();resetProps();
 shake=0;hitStop=0;setMessage('');
 for(const p of hands){
  place(p);p.wins=0;p.x=-p.side*(lesson.path==='rush'?1.96:lesson.path==='evade'?.81:lesson.path==='BJ'?.8:lesson.path==='S'?1.32:.91);
  if(!p.i&&lesson.path==='S')p.energy=100;
  plantFeet(p)
 }
 popup.length=0;$('#pop').replaceChildren();
 for(const s of particles){s.life=0;s.m.visible=false}
 trial={history:keep?old.history:'',kept:keep,success:keep&&old.success,started:false,
        finish:0,attackAt:time+2.1,swung:false,parried:false,best:null};
 if(!keep)practiceMessage(lesson.path==='S'?'能量已滿':'準備練習',lesson.hint);
 practiceMeter(null);showPracticeKeys();hud()
}
function startPractice(){
 wake();phase='play';remaining=45;round=1;beat=0;nextBeat=time;timer=-1;last=performance.now();
 $('#app').classList.add('training');
 for(const id of ['logo','central','options','guide','full','home'])$('#'+id).hidden=true;
 $('#pause').hidden=$('#dojo').hidden=false;
 resetPractice()
}
function chooseDrill(index){
 if(!practice||phase!=='play'||panel.open)return;
 drillSelect.selectedIndex=(index+lessons.length)%lessons.length;
 lesson=lessons[drillSelect.selectedIndex];resetPractice();drillSelect.blur()
}
drillSelect.onchange=()=>chooseDrill(drillSelect.selectedIndex);
$('#prevDrill').onclick=()=>chooseDrill(drillSelect.selectedIndex-1);
$('#nextDrill').onclick=()=>chooseDrill(drillSelect.selectedIndex+1);
$('#retry').onclick=()=>resetPractice();
$('#leaveDojo').onclick=()=>title();
function logDrillKey(k){
 if(trial.kept){
  trial.kept=false;trial.success=false;trial.history='';
  practiceMessage('準備練習',lesson.hint)
 }
 trial.history+=k;
 showPracticeKeys()
}
function practiceDash(d){
 if(trial.finish)return;
 trial.dash=d.dir;
 trial.inserted=!!d.link;
 trial.started=true;
 const label=d.dir>0?'前衝':'後撤';
 practiceMessage(label+'！',lesson.dash?lesson.hint:'現在可接戳或踢')
}
function practicePress(j){
 if(trial.finish){
  if(time-trial.finish<.52){logDrillKey(padSymbol[j]);return false}
  resetPractice()
 }
 logDrillKey(padSymbol[j]);
 if(j>=2)trial.started=true;
 if(lesson.path!=='C'&&trial.started)practiceMessage('練習中',lesson.hint);
 return true
}
function finishDrill(ok,message){
 if(trial.finish)return;
 trial.finish=time||.0001;trial.success=ok;
 if(ok){
  lesson.wins++;
  note(880,1318,.16,.083,'sine',.04);
  note(1318,1760,.18,.06,'sine',.145)
 }
 practiceMessage(ok?'✓ 接招成功':'連招中斷',message,ok?'ok':'miss');
 practiceMeter(null);showPracticeKeys()
}
function reportDrillHit(p,a,blocked,perfect){
 if(trial.finish)return;
 if(p.i===1){
  if(perfect){
   trial.parried=true;practiceMessage('完美格擋！','現在按戳反擊');
  }else finishDrill(false,blocked?'擋得太早，晚一點按擋':'在踢中前一瞬間按擋');
  return
 }
 if(blocked||perfect){finishDrill(false,'攻擊被擋下了');return}
 trial.best=a;
 if(lesson.dash&&(!a.dashDir||a.dashDir!==lesson.dash)&&
    !(lesson.path==='pursue'&&a.path==='J')){
  finishDrill(false,lesson.path==='pursue'?'戳中後連按兩下進':lesson.dash>0?'快按兩下進再出招':'快按兩下退再出招');return
 }
 if(a.path===lesson.goal&&(!lesson.dash||trial.inserted===(lesson.path==='pursue'))){
  a.stopLink=true;
  finishDrill(true,lesson.name+' ・ '+a.total+' 傷害')
 }else if(!links[a.path]){
  completeAttempt()
 }else{
  practiceMessage(a.count+' 擊命中',lesson.path==='free'?'繼續接招':lesson.hint)
 }
}
function completeAttempt(){
 const a=trial.best;
 if(lesson.path==='free'&&a?.name)return finishDrill(true,a.name+' ・ '+a.total+' 傷害');
 if(lesson.dash&&trial.dash!==lesson.dash)return finishDrill(false,lesson.dash>0?'快速連按兩下進':'快速連按兩下退');
 if(lesson.path==='pursue'&&!trial.inserted)return finishDrill(false,'先戳中，再前衝接踢');
 if(lesson.dash&&!a)return finishDrill(false,'衝刺時就能輸入下一招');
 if(lesson.path==='S')return finishDrill(false,'按住戳，等提示再放開');
 if(lesson.path==='BJ'&&trial.history.startsWith('BK')&&a?.path!=='B')return finishDrill(false,'按住後退時再按踢');
 if(lesson.path==='C')return finishDrill(false,'先完美格擋，再按戳');
 const seq=drillSequence();
 const bad=[...trial.history].findIndex((k,i)=>k!==seq[i]);
 const error=bad>=0&&seq[bad]?'第 '+(bad+1)+' 步請按「'+notation[seq[bad]][0]+'」':null;
 finishDrill(false,lesson.path==='free'?'試著連按兩次戳':error||
  (a&&!lesson.goal.startsWith(a.path)&&a.name?'接成了'+a.name:
   a?'接慢了，命中後 '+linkWindow(hands[0],a)+' 秒內接招':'跳起後要在空中出招'))
}
function practiceTick(){
 const [p,b]=hands,a=p.move;
 if(trial.finish){
  if(time-trial.finish>.94)resetPractice(true);
  return
 }
 if(lesson.path==='C'){
  if(trial.parried){
   practiceMeter((p.counter-time)/.43);
   if(a?.path!=='C'&&p.counter<=time)finishDrill(false,'擋住了，下一次快點按戳');
  }else if(!trial.swung){
   const wait=trial.attackAt-time;
   if(trial.kept&&wait<1.45){
    trial.history='';trial.kept=false;trial.success=false;showPracticeKeys()
   }
   if(!trial.kept){
    practiceMessage('準備格擋','進度條滿時按擋');
    practiceMeter(1-wait/2.1)
   }
   if(wait<=.04){
    trial.swung=true;strike(b,4);
    practiceMessage('現在按擋！','擋住後立刻按戳');practiceMeter(1)
   }
  }else if(!b.move)finishDrill(false,'回到對手面前格擋');
 }
 if(!trial.started&&lesson.dash&&!trial.kept&&p.tap&&trial.history){
  const left=1-(time-p.tap.t)/dashTap;
  if(left<0)finishDrill(false,'同一方向要連按兩下');
  else{
   practiceMeter(left);
   practiceMessage('再按一下！',lesson.dash>0?'再按進就能前衝':'再按退就能後撤')
  }
 }
 if(!trial.started||trial.finish)return;
 if(lesson.path==='C'&&trial.parried&&a?.path==='C')practiceMessage('反擊中','等待命中');
 if(!a){
  if(p.dash){
   practiceMeter((p.dash.until-time)/(p.dash.until-p.dash.t));
   if(p.dash.buffer||p.dash.link?.keys)practiceMessage('已接招','等待命中');
   return
  }
  if(!p.h&&lesson.path!=='C')completeAttempt();
  return
 }
 if(a.kind==='focus'){
  practiceMeter((time-a.t)/.34);
  practiceMessage(a.ready?'放開！':'蓄力中',a.ready?'放開戳，彈出中指':'繼續按住戳');
 }else if(!a.fired&&time-a.t>a.hit+.079){
  finishDrill(false,lesson.dash&&!trial.dash?'兩下方向鍵要按快一點':'打空了，靠近一點再出手')
 }else if(a.connected){
  if(time>a.until)completeAttempt();
  else practiceMeter((a.until-time)/(a.until-a.contact))
 }else practiceMeter(null)
}
