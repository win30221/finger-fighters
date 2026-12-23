const keys=['KeyA','KeyD','KeyW','KeyF','KeyG','KeyS','ArrowLeft','ArrowRight','ArrowUp','KeyL','KeyK','ArrowDown'];
const labels=['A','D','W','F','G','S','←','→','↑','L','K','↓'];
for(const {i} of hands){
 all('.player')[i].innerHTML=`<div class="badge">P${i+1}</div><div class="stats"><div class="life"><div></div></div><div class="meta"><div class="hp">100</div><div class="power"><i></i><i></i></div></div></div>`;
 all('.pad')[i].innerHTML=['lt','rt','up','jab','kick','guard'].map((name,j)=>{
   const symbol=['左移','右移','跳','戳','踢','擋'][j],k=labels[i*6+j];
   const icon=j<2?`<svg viewBox="0 0 24 24"><path transform="rotate(${j?0:180} 12 12)" d="M3 12h18m-8-8 8 8-8 8"/></svg>`:`<b>${symbol}</b>`;
   return `<button class="action ${name} ${j<2?'dir':j===5?'block':j>2?'atk':''}" aria-label="P${i+1} ${symbol} ${k}">${icon}<kbd>${k}</kbd></button>`
 }).join('');
}
slots.forEach((b,i)=>all(".pad")[i].append(b));
paint();

let sound=true,audio,nextBeat=0,beat=0;
function wake(){
 if(!sound)return;
 try{audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch{}
}
function note(f,end,len,gain=.08,wave='sine',wait=0){
 if(!sound||!audio)return;
 const at=audio.currentTime+wait,osc=audio.createOscillator(),g=audio.createGain();
 osc.type=wave;osc.frequency.setValueAtTime(f,at);osc.frequency.exponentialRampToValueAtTime(end,at+len);
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(gain,at+.007);g.gain.exponentialRampToValueAtTime(.0001,at+len);
 osc.connect(g);g.connect(audio.destination);osc.start(at);osc.stop(at+len+.01)
}
function music(){
 if(time<nextBeat)return;
 nextBeat+=.25;
 if(nextBeat<time)nextBeat=time+.25;
 const bass=[110,110,146.83,164.81,98,98,130.81,146.83][(beat>>2)%8];
 if(beat%2===0){note(137,42,.183,.115);note(bass,bass,.33,.067,'triangle')}
 else note(3700,1700,.043,.012,'square');
 if(beat%8!==3){
   let m=[4,6,5,0,3,5,4,6,4,5,6,0,3,3,4,5][beat%16]*bass;
   note(m,m,.213,.032,'triangle')
 }
 beat++
}
const popup=[], particles=[],sparkColors=[0xffe540,0xffffff,0x00edff,0xff533a].map(v=>basic(v));
for(let i=0;i<52;i++){
 const m=mesh(scene,cube,sparkColors[i%4]);m.visible=false;
 particles.push({m,velocity:vec(),life:0})
}
let particleIndex=0;
function spark(x,h,count=18){
 for(let i=0;i<count;i++){
  let s=particles[particleIndex++%particles.length];s.life=.17+rand()*.3;
  s.m.visible=true;s.m.position.set(x,h,.2);s.m.rotation.set(rand()*tau,rand()*tau,rand()*tau);
  s.velocity.set((rand()-.5)*10,rand()*7-2,rand()*5-2);s.m.scale.set(.046,.086+rand()*.19,.034)
 }
}
function pop(p,txt,color='#fff'){
 const el=document.createElement('div');el.className='float';el.textContent=txt;el.style.color=color;$('#pop').append(el);
 const pt=vec(p.x-p.side*.22,2.05+min(.6,p.h),0).project(cam);
 el.style.left=clamp(50+pt.x*50,12,88)+'%';
 el.style.top=clamp(51-pt.y*50,26,56)+'%';
 popup.push({el,start:time});
}
function animateFx(dt){
 for(let i=popup.length-1;i>=0;i--){
  const f=popup[i],t=(time-f.start)/.78;
  if(t>1){f.el.remove();popup.splice(i,1);continue}
  f.el.style.translate='0 '+(-11*sqrt(t))+'dvh';
  f.el.style.scale=1+.2*sin(t*PI);
  f.el.style.opacity=clamp((1-t)*3.5)
 }
 for(let s of particles)if(s.life>0){
  s.life-=dt;s.m.visible=s.life>0;s.m.position.addScaledVector(s.velocity,dt);s.velocity.y-=dt*16;s.m.rotation.z+=dt*9;s.m.scale.y=max(.02,s.life*.57);
 }
}
const input=new Map(),buttons=all('.action'),panel=$('#panel');
let timer=0,remaining=45,winner='',last=0;
function clear(){
 input.clear();buttons.forEach(b=>b.classList.remove('held'));hands.forEach(p=>{p.queue=null;clearDashInput(p);if(p.move)p.move.keys="";releaseFocus(p,true)})
}
function setMessage(str){
 const msg=$('#message');if(str===msg.textContent)return;
 msg.textContent=str;if(str)msg.animate([{scale:.82},{scale:1.07},{scale:1}],{duration:220})
}
