function press(k,id){
 if(solo&&k>=6)return;
 if((phase!=='play'&&!(phase==='count'&&(k%6<2||k%6===5)))||input.has(id)||[...input.values()].includes(k)||panel.open)return;
 if(practice){
  if(audio?.state==='suspended')wake();
  if(!practicePress(k))return
 }
 input.set(id,k);buttons[k].classList.add('held');
 const p=hands[Math.floor(k/6)],key=k%6;
 if(key<2){tapDirection(p,(key?1:-1)*p.side);return}
 p.tap=null;
 if(key===5)cancelDash(p);
 if(key===3&&counter(p))return;
 if(key>4||guardHeld(p)||dashInput(p,key))return;
 if(key===3&&direction(p)===0&&canFocus(p)){focus(p);return}
 strike(p,key)
}
function release(id,cancel=false){
 const k=input.get(id);
 if(k%6<2){
  const p=hands[Math.floor(k/6)];
  if(cancel)p.tap=null;
  else if(p.tap)p.tap.up=true
 }
 if(practice&&k===3&&lesson.path==='S'&&!cancel&&!trial.finish)logDrillKey('R');
 if(k%6===3)releaseFocus(hands[Math.floor(k/6)],cancel);
 if(input.has(id)){buttons[input.get(id)].classList.remove('held');input.delete(id)}
}
buttons.forEach((btn,k)=>{
 btn.onpointerdown=e=>{
   if(e.button!==0)return;
   e.preventDefault();btn.setPointerCapture(e.pointerId);
   if(phase==='title')$('#start').animate([{scale:1},{scale:1.11},{scale:1}],{duration:240});
   press(k,e.pointerId)
 };
 btn.onpointerup=e=>release(e.pointerId);
 btn.onlostpointercapture=btn.onpointercancel=e=>release(e.pointerId,true)
});
document.addEventListener('contextmenu',e=>{if(!panel.open)e.preventDefault()});
addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey||panel.open)return;
 if(practice&&phase==='play'){
  if(e.target===drillSelect&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(e.code))return;
  if(e.code==='KeyR'||e.code==='BracketLeft'||e.code==='BracketRight'){
   e.preventDefault();
   if(!e.repeat)chooseDrill(drillSelect.selectedIndex+(e.code==='KeyR'?0:e.code==='BracketLeft'?-1:1));
   return
  }
 }
 const owner=slotKeys.indexOf(e.code);
 if(owner===1&&solo)return;
 if(owner>=0){e.preventDefault();if(!e.repeat)useProp(hands[owner]);return}
 const k=keys.indexOf(e.code);
 if(k>=0){e.preventDefault();if(!e.repeat)press(k,e.code);return}
 if(e.repeat)return;
 if(e.code==='Space'&&e.target.closest?.('#options,#home'))return;
 if(e.code==='Space'){e.preventDefault();if(!$('#central').hidden)begin();else autoPause()}
 if(e.code==='Escape'||e.code==='KeyP')autoPause()
});
addEventListener('keyup',e=>release(e.code));
function openPanel(help){
 clear();const active=['count','play'].includes(phase);
 $('h2').textContent=help?'玩法說明':'比賽暫停';$('#rules').hidden=!help;
 $('#back').textContent=active?'繼續比賽':'知道了';$('#exit').hidden=$('#again').hidden=!active;
 if(active&&practice){
  if(!help)$('h2').textContent='練習暫停';
  $('#back').textContent='繼續練習'
 }
 panel.showModal();panel.scrollTop=0;
}
function autoPause(){if(!panel.open&&['count','play'].includes(phase))openPanel(false)}
addEventListener('blur',autoPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});
$('#help').onclick=()=>openPanel(true);$('#pause').onclick=autoPause;
$('#start').onclick=begin;
$('#close').onclick=$('#back').onclick=()=>panel.close();
$('#again').onclick=()=>{panel.close();begin()};
panel.onclose=()=>last=performance.now();
$('#sound').onclick=()=>{
 sound=!sound;$('#soundMark').setAttribute('d',sound?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 10l5 5m0-5-5 5');wake();note(555,900,.14)
};
$('#full').hidden=!document.fullscreenEnabled;
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
};
function selectMode(cpu,level=difficulty,training=false){
 if(phase!=='title')return;
 practice=training;solo=cpu||training;difficulty=level;
 $('#app').classList.toggle('solo',solo);
 $('#single').setAttribute('aria-pressed',solo&&!practice);
 $('#practice').setAttribute('aria-pressed',practice);
 $('#local').setAttribute('aria-pressed',!solo);
 $('#levels').hidden=!solo||practice;
 all('#levels button').forEach((b,i)=>b.setAttribute('aria-pressed',i===difficulty));
 $('.right .badge').textContent=practice?'陪練':solo?'CPU':'P2';
 $('.pad.right').hidden=solo;
 $('.right .stats').dataset.level=solo&&!practice?levels[difficulty].name:'';
 $('#subtitle').textContent=practice?'組合技練習':solo?'挑戰電腦':'雙人格鬥';
 $('#mode').hidden=solo;
 $('#start span').textContent=practice?'開始練習':'開始對戰';
}
function title(){
 if(panel.open)panel.close();
 $('#dojo').hidden=true;$('#app').classList.remove('training');
 clearCalls();clear();resetBot();resetProps();phase='title';round=1;remaining=45;timer=0;
 shake=0;hitStop=0;winner='';setMessage('');
 for(const p of hands){
  place(p);p.wins=0;p.x=-p.side*2.37;plantFeet(p)
 }
 for(const s of particles){s.life=0;s.m.visible=false}
 popup.length=0;$('#pop').replaceChildren();
 $('#logo').hidden=$('#central').hidden=$('#options').hidden=false;
 $('#home').hidden=$('#pause').hidden=$('#guide').hidden=true;
 $('#full').hidden=!document.fullscreenEnabled;
 $('#mode').textContent='三戰兩勝　·　隨機道具';
 selectMode(solo,difficulty,practice);hud();paint()
}
$('#options').addEventListener('click',e=>{
 if(e.detail)e.target.closest('button')?.blur()
});
$('#practice').onclick=()=>selectMode(true,difficulty,true);
$('#single').onclick=()=>selectMode(true);
$('#local').onclick=()=>selectMode(false);
all('#levels button').forEach((b,i)=>b.onclick=()=>selectMode(true,i));
$('#home').onclick=$('#exit').onclick=title;
title();
if(practice)begin();
function frame(ms){
 const elapsed=max(0,(ms-last)/1000);last=ms;
 if(!panel.open){
  if(!low&&time>.24){
   framesSlow=elapsed>.052?framesSlow+1:Math.max(0,framesSlow-1);
   if(framesSlow>=7){low=true;resize()}
  }
  let dt=min(.15,elapsed);
  while(dt>.000001){const d=min(1/100,dt);update(d);dt-=d}
  if(phase==='play'){
   music();
   if(+$('#clock span').textContent!==Math.ceil(remaining))hud();
   $('#guide').hidden=practice||remaining<40;
   if(remaining<42.8)$('#guide').textContent=solo?'升空追擊　踢 G › 戳 F › 踢 G　·　靠近後連按':'試試 戳 › 戳 › 踢　·　滿能量時長按戳再放開'
  }
  paint()
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame);

