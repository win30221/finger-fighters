import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const gear={
 pencil:{name:'鉛筆',verb:'揮',rest:.105,hit:.43,duration:.83,damage:20,force:8.4,range:2.58,icon:'<path fill="#ffbe1b" d="M3 22L5 15 17 3 22 8 10 20Z"/><path fill="#ff8e92" d="M15 5L18 2 23 7 20 10Z"/><path fill="#fff2ce" d="M4 16L9 21 2 23Z"/>'},
 marble:{name:'彈珠',verb:'彈',rest:.211,hit:.58,duration:.89,damage:13,force:6.3,speed:7.9,icon:'<circle fill="#16bbf5" cx="12" cy="12" r="10"/><path fill="#64ffbe" d="M3 10Q15 19 19 5Q14 27 3 10Z"/><circle fill="white" stroke="none" cx="9" cy="7" r="3"/>'},
 eraser:{name:'橡皮擦',verb:'踢',rest:.19,hit:.635,duration:1.0,damage:16,force:10.6,speed:5.65,icon:'<g transform="rotate(-30 12 12)"><rect x="1" y="5.5" width="22" height="13" rx="3" fill="#ff757e"/><path fill="#4f66db" d="M8 5H17V19H8Z"/><path stroke="white" d="M11 8V16"/></g>'},
 plane:{name:'紙飛機',verb:'投',rest:.26,hit:.56,duration:.87,damage:12,force:5,speed:5.3,icon:'<path fill="#fff" d="M1 9L23 3 14 22 10 14 6 18 7 12Z"/><path fill="#81b8ed" d="M6 18L7 12 23 3 10 14Z"/>'},
 banana:{name:'香蕉皮',verb:'丟',rest:.092,hit:.55,duration:.91,damage:8,force:5.9,icon:'<path fill="#ffdf25" d="M10 2L14 2Q12 14 23 17Q19 20 14 16L9 22Q6 20 10 15Q4 19 1 16Q11 12 10 2Z"/>'}
};
const art=k=>'<svg viewBox="0 0 25 25" fill="none" stroke="#152641" stroke-width="1.55" stroke-linejoin="round">'+gear[k].icon+'</svg>';
function makeProp(k){
 const g=group();g.visible=false;
 const gold=lit(0xffbd09),dark=lit(0x29213b),silver=lit(0xcbd5ec),rose=lit(0xff5867),cream=lit(0xfff4ac);
 function round(x,y,z,w,h,d,r,m){return mesh(g,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)}
 if(k==='pencil'){
  function rod(a,b,r,m,end=r){pipe(g,m,vec(a,0,0),vec(b,0,0),r,end,8)}
  rod(-.64,.601,.096,gold);rod(.601,.839,.097,lit(0xf4c183),.029);rod(.839,.923,.03,dark,.003);
  rod(-.714,-.61,.099,silver);rod(-.86,-.711,.096,rose);
  for(const x of [-.707,-.635])rod(x,x+.016,.103,dark);
  box(g,lit(0xe06909),-.002,-.034,.082,1.192,.032,.009);
  for(let n=0;n<3;n++)box(g,dark,-.41+.074*n,.02,.092,.043,.046,.005);
 }else if(k==='marble'){
  ball(g,new T.MeshPhongMaterial({color:0x0075dd,specular:0xccffff,shininess:36}),0,0,0,.209);
  const swoop=new T.CatmullRomCurve3([vec(-.183,.079,.035),vec(-.1,-.071,.141),vec(.018,-.059,.180),vec(.129,.089,.104),vec(.133,.134,-.01)]);
  mesh(g,new T.TubeGeometry(swoop,25,.031,10,false),basic(0x4fffe1));
  ball(g,basic(0xffffff),-.083,.098,.164,.042,.043,.019);
  ball(g,basic(0xc9ffff),-.027,.13,.157,.017);
 }else if(k==='eraser'){
  round(0,0,0,.84,.358,.29,.066,rose);
  round(.018,0,0,.46,.376,.304,.026,lit(0x313791));
  round(.017,.024,0,.462,.206,.306,.022,lit(0xfffaff));
  for(let n=0;n<3;n++)box(g,lit(0x2944bb),n*.082-.06,.025,.155,.047,.105,.012).rotation.z=-.24;
 }else if(k==='plane'){
  const nose=[.68,0,0],tail=[-.38,.068,0];
  function face(a,b,c,color){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));
   mesh(g,geo,basic(color,{side:T.DoubleSide}))
  }
  for(const side of [-1,1]){
   const wing=[-.52,.21,side*.395],fold=[-.335,.052,side*.071];
   face(nose,fold,wing,side>0?0xf8fcff:0x8accff);
   face(nose,fold,[-.3,-.23,0],side>0?0x64a2ff:0x3456ac);
   face(nose,wing,[-.485,.184,side*.33],0x2973fa);
  }
  pipe(g,lit(0x21428c),vec(...nose),vec(...tail),.01);
 }else{
  for(let j=0;j<4;j++){
   const a=j*PI/2+.32;
   const p=(r,y)=>vec(cos(a)*r,y,sin(a)*r);
   const curve=new T.CatmullRomCurve3([p(.01,.215),p(.16,.07),p(.329,.016),p(.48,.094)]);
   mesh(g,new T.TubeGeometry(curve,22,.085,10,false),gold);
   mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3([p(.01,.264),p(.16,.131),p(.329,.081),p(.48,.14)]),22,.046,8,false),cream);
   ball(g,lit(0x74371a),...p(.492,.102).toArray(),.056,.045,.05)
  }
  pipe(g,gold,vec(0,.15,0),vec(.045,.47,0),.147,.061);
  pipe(g,dark,vec(.045,.468,0),vec(.052,.526,0),.066,.062);
 }
 // A small soft contact shadow follows the thumb pad across the folded
 // paper, curved glass, and other surfaces, fading as the thumb opens.
 const contact=g.userData.contact={value:new T.Vector4(0,0,0,0)};
 g.traverse(child=>{
  if(!child.isMesh)return;
  child.material.onBeforeCompile=shader=>{
   shader.uniforms.padContact=contact;
   shader.vertexShader='varying vec3 gripWorld;\n'+shader.vertexShader.replace(
    '#include <project_vertex>', '#include <project_vertex>\n gripWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
   shader.fragmentShader='varying vec3 gripWorld; uniform vec4 padContact;\n'+shader.fragmentShader.replace(
    '#include <opaque_fragment>', 'outgoingLight*=1.-.55*padContact.w*(1.-smoothstep(.133,.286,distance(gripWorld,padContact.xyz)));\n #include <opaque_fragment>');
  }
 });
 return g
}
const models=Object.fromEntries(Object.keys(gear).map(k=>[k,makeProp(k)]));
const halo=group();
for(const r of [.49,.57]){
 const ring=mesh(halo,new T.RingGeometry(r-.037,r,52),basic(0xffca16,{side:T.DoubleSide,transparent:true,opacity:.94}));
 ring.rotation.x=-PI/2
}
const groundShadow=mesh(halo,new T.PlaneGeometry(1.2,.78),basic(0x693300,{transparent:true,map:shadowTexture,opacity:.53,depthWrite:false}));groundShadow.rotation.x=-PI/2;
function exhibit(k,x,y,z,rot,size=1,side=1){
 const obj=models[k];obj.visible=size>.003;obj.position.set(x,y,z);
 obj.scale.set(side*size,size,size);obj.rotation.set(k==='plane'?-.43:0,0,side*rot,'ZXY')
}
const lootLabel=document.createElement('div');lootLabel.className='lootTag';lootLabel.hidden=true;$('#app').append(lootLabel);
const slotKeys=['KeyH','KeyJ'];
const slots=hands.map((p,i)=>{
 const btn=document.createElement('button');btn.className='slot';btn.hidden=true;
 btn.onpointerdown=e=>{if(e.button===0&&(!solo||!i)){e.preventDefault();useProp(p)}};
 btn.onclick=e=>{if(e.detail===0&&(!solo||!i))useProp(p)};
 return btn
});
function syncSlot(p){
 const b=slots[p.i],k=p.item;b.hidden=!k;
 if(!k)return;
 const key=p.i?'J':'H';
 b.innerHTML=art(k)+'<b>'+gear[k].verb+gear[k].name+'</b><kbd>'+key+'</kbd>';
 b.setAttribute('aria-label','P'+(p.i+1)+' 使用'+gear[k].name+' '+key)
}
let drop=null,nextDrop=0,bag=[],shots=[];
function resetProps(){
 drop=null;shots=[];loose=[];cameraRoom=0;nextDrop=1.05;
 for(const p of hands){p.heldPose=p.item=p.pick=p.using=p.slip=null;p.useNext=false;syncSlot(p)}
}
function spawnProp(k,x){
 drop={k,x,y:4.06,v:-.35,b:0,age:0,angle:(Math.random()-.5)*1.65};
 lootLabel.innerHTML=art(k)+gear[k].name;
 note(615,1080,.163,.05,'triangle')
}
function chooseProp(){
 const available=k=>!loose.some(d=>d.k===k)&&!hands.some(p=>p.item===k||p.using?.k===k)&&!shots.some(s=>s.k===k);
 if(!bag.some(available)){
  bag=Object.keys(gear);
  for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
 }
 const index=bag.findIndex(available);if(index<0)return;
 const [l,r]=hands;
 const fraction=l.item?.79:r.item?.21:.25+Math.random()*.5;
 spawnProp(bag.splice(index,1)[0],mix(l.x,r.x,fraction))
}
function renderProps(){
 for(const m of Object.values(models)){m.visible=false;m.userData.contact.value.w=0}
 showLoose();halo.visible=!!drop;lootLabel.hidden=!drop;
 if(drop){
  const {k,x,y,age,angle}=drop;
  exhibit(k,x,y,.33,angle);
  halo.position.set(x,.033,.33);halo.scale.setScalar(1+.07*sin(time*7));
  const pos=vec(x,y+(k==='banana'?.96:.73)+.039*sin(time*6),.34).project(cam);
  lootLabel.style.left=clamp(50+pos.x*50,12,88)+'%';lootLabel.style.top=(50-pos.y*50)+'%';
  lootLabel.hidden=pos.y>.59;
 }
 for(const s of shots)exhibit(s.k,s.x,s.y,.36,s.angle,s.age>s.ttl-.24?clamp((s.ttl-s.age)/.24):1,s.owner.side)
}


// Drive the fingers and projectile from one rate so release stays in
// sync. Picking up loot, melee attacks and grounded traps use real time.
const throwSpeed=1.25;
const useElapsed=a=>(time-a.t)*a.rate;
function useProp(p){
 if(phase!=='play'||panel.open||!p.item||p.using||p.stun>time)return;
 if(p.pick||p.move||isDashing(p)||p.h||guardHeld(p)){p.useNext=time+.71;return}
 cancelDash(p);
 const k=p.item;
 const rate=k==='pencil'?1:throwSpeed;
 p.using={k,t:time,rate,end:time+gear[k].duration/rate,fired:false,lead:p.lead};p.item=null;p.v=0;
 p.block=false;p.guard=0;p.useNext=false;p.queue=null;syncSlot(p);
 note(180,430,.17,.062,'triangle')
}
function cancelProp(p){
 if(p.using&&!p.using.fired){p.item=p.using.k;syncSlot(p)}
 p.using=p.pick=null;p.useNext=false
}
function propUpdate(p){
 if(p.pick&&time-p.pick.t>=.61)p.pick=null;
 if(p.using&&time>=p.using.end)p.using=null;
 if(p.useNext&&p.useNext>time&&!p.pick&&!p.move&&!p.h&&!guardHeld(p))useProp(p)
}
function catchDrop(p,d){
 const {k,x}=d;
 p.item=k;p.pick={k,x,t:time,fromSide:d.side||1,side:Math.sign((x-p.x)*p.side)||1};
 syncSlot(p);if(d===drop){drop=null;
 nextDrop=4+Math.random()*2;}
 note(580,1170,.14,.087,'triangle');note(1020,1330,.13,.054,'sine',.104)
}
function tickDrops(dt){
 if(!drop){
  if(!hands.every(p=>p.item||p.using)&&(nextDrop-=dt)<=0)chooseProp();
  return
 }
 const d=drop,floor=gear[d.k].rest;
 d.age+=dt;
 if(d.b<2){
  d.v-=13.5*dt;d.y+=d.v*dt;
  d.angle*=Math.exp(-dt*(d.b?16:3));
  if(d.y<=floor){
   d.y=floor;d.b++;d.v*=-.215;d.angle=0;
   note(370/d.b,90,.094,.063);
   if(d.b===1)spark(d.x,.095,4)
  }
 }
 if(d.b){
  const winner=claimant(d);
  if(winner)catchDrop(winner,d);
  else if(d.age>7.6){drop=null;nextDrop=.65}
 }
}
function launch(p,a){
 const k=a.k,other=hands[1-p.i],data=gear[k],gap=abs(p.x-other.x);
 a.fired=true;
 const move={kind:k,prop:true,damage:data.damage,force:data.force,fired:true};
 if(k==='pencil'){
  note(740,89,.16,.14,'triangle');
  if(gap<data.range&&other.h<1.03)resolve(p,move,false);
  return
 }
 const x=p.x+p.side*(k==='marble'?.762:k==='eraser'?.89:k==='plane'?.84:.59);
 const y=k==='marble'?.254:k==='eraser'?.245:k==='plane'?1.16:1.12;
 const s={k,owner:p,x,y,angle:0,age:0,ttl:2.4,vx:p.side*data.speed*throwSpeed,move};
 if(k==='banana'){
  s.ttl=5.6;s.origin=x;s.dest=other.x+other.side*.24;s.fly=(.34+.055*gap)/throwSpeed;
 }
 shots.push(s);
 note(k==='marble'?1480:610,k==='eraser'?70:380,.176,.112,k==='plane'?'sine':'triangle')
}
function tickShots(dt){
 for(let n=shots.length-1;n>=0;n--){
  const s=shots[n],p=s.owner,q=hands[1-p.i],age=s.age+=dt;
  if(age>s.ttl||abs(s.x)>5.05){shots.splice(n,1);continue}
  if(s.k==='banana'){
   if(s.skid){
    const r=clamp((age-s.skid)/.51);
    s.x=s.dest-p.side*r*1.59;s.angle=-r*5.92;s.y=.092+.52*sin(PI*r);continue
   }
   const t=clamp(age/s.fly);
   s.x=mix(s.origin,s.dest,t);s.y=mix(1.12,.092,t)+2.91*t*(1-t);s.angle=tau*(t-1);
   if(t<1)continue;
   if(!s.landed){s.landed=true;spark(s.x,.08,6);note(420,106,.125)}
   if(q.h>.16||abs(q.x-s.x)>.58)continue;
   breakChain(q);landed(p,s.move,q,false);q.hp=max(0,q.hp-gear.banana.damage);q.slip=time;q.move=null;q.queue=null;
   q.guard=0;q.block=false;q.stun=time+.715;q.knock=5.9*p.side;
   q.hurt=time+.19;cancelProp(q);
   spark(q.x,.15,12);pop(q,'滑倒！ −8','#ffe454');shake=.078;note(1120,98,.39,.124,'triangle');hud();
   s.skid=age;s.ttl=age+.51;continue
  }
  const flight=age*throwSpeed;
  s.x+=s.vx*dt;
  if(s.k==='plane'){
   s.y=1.16+.115*sin(flight*7)-min(.68,flight*.51);s.angle=-.079+.11*cos(flight*7)
  }else if(s.k==='eraser'){
   s.angle=-flight*10;s.y=.235+.278*abs(sin(flight*10))*Math.exp(-flight*1.4)
  }else{s.angle=-flight*18;s.y=.241+.077*abs(sin(flight*15))}
  const delta=(q.x-s.x)*p.side;
  if(delta<-.24||delta>(s.k==='plane'?.737:s.k==='eraser'?.565:.472)||q.h>s.y+.06)continue;
  if(q.block&&time<q.parry){
   q.guard=1;q.deflected=time+.18;q.parry=0;
   s.owner=q;s.vx=-s.vx*1.12;s.age=0;
   s.x=q.x+q.side*.69;shake=.045;hitStop=.063;
   earn(q,23);hud();pop(q,'反彈！','#84ffff');spark(s.x,s.y,13);note(750,1560,.24,.13,'triangle');continue
  }
  resolve(p,{...s.move,projectile:true,level:s.y},false);shots.splice(n,1)
 }
}
function stepProps(dt){
 tickLoose(dt);tickDrops(dt);
 for(const p of hands){
  const a=p.using;
  if(a&&!a.fired&&useElapsed(a)>=gear[a.k].hit)launch(p,a)
 }
 tickShots(dt);frameItems(dt)
}

// A single object per prop passes from ground to fingers to its carrying
// point. All the poses below are expressed in the same forward-facing frame.
const mounts={
 pencil:[-.541,-.347,.144,-.215,.88],
 marble:[-.649,-.487,.167,.12,1.077],
 eraser:[-.557,-.384,.145,-.287,.961],
 plane:[-.594,-.439,.189,-.133,1.025],
 banana:[-.561,-.688,.18,-.023,.931]
};
function anchor(p,k){
 const [x,y,z,angle,size]=mounts[k];
 // Move the mount with the thumb pad while keeping the object full size.
 const local=vec(x,y,z);
 for(let b=0;b<3;b++){
  const [bend,depth]=grips[k][b],delta=(thumbRatio-1)*[.187,.203,.282][b];
  local.addScaledVector(vec(cos(depth)*cos(bend),-cos(depth)*sin(bend),sin(depth)),delta)
 }
 let spin=angle;
 if(k==='banana'){
  // Keep the stalk fixed against the thumb as the peel sways.
  spin+=.022*sin(5*time+p.i)+.09*p.weight-.019*p.v*p.side;
  local.x+=.325*(sin(spin)-sin(angle));local.y+=.325*(cos(angle)-cos(spin))
 }
 const q=p.upper.quaternion;
 const turn=q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(k==='plane'?-.51:0,0,spin,'ZXY')));
 if(k==='banana')turn.multiply(new T.Quaternion().setFromAxisAngle(vec(0,1,0),.62));
 const pos=local.applyQuaternion(q).add(p.upper.position);
 return {pos,turn,size}
}
function placeAtGrip(p,k,stored,grip){
 const m=models[k],a=anchor(p,k);
 let {pos,turn,size}=a;
 if(grip){
  const arc=sin(PI*stored);
  pos.lerp(vec(grip.x,grip.y,grip.z??.294),1-stored);
  pos.z+=arc*(groundProp(k)?.063:palmThrow(k)?.109:.224);
  pos.y+=arc*(groundProp(k)?-.014:palmThrow(k)?-.099:-.071);
  turn.slerp(new T.Quaternion().setFromEuler(new T.Euler(k==='plane'?-.43:0,0,grip.angle,'ZXY')),1-stored);
  if(p.pick&&p.pick.fromSide!==p.side&&(k==='plane'||k==='pencil')){
   const yaw=PI*(1-ramp(.18,.45,time-p.pick.t));
   turn.multiply(new T.Quaternion().setFromAxisAngle(vec(0,1,0),yaw))
  }
  size=mix(grip.size,size,stored);
 }
 m.visible=size>.004;
 m.position.set(p.x+p.side*pos.x,p.h+pos.y,pos.z+.018);
 m.quaternion.set(turn.x,p.side*turn.y,p.side*turn.z,turn.w);
 m.scale.set(p.side*size,size,size);
 p.heldPose={k,x:p.x,y:p.h,position:m.position.clone(),quaternion:m.quaternion.clone(),size,at:time};
 return {pos,turn,size}
}
function storedAmount(p){
 return p.pick?ramp(.367,.61,time-p.pick.t):p.using?1-ramp(0,.156,useElapsed(p.using)):p.item?1:0
}
// Each pair is the downward angle and depth angle in the palm frame.
// The thumb rolls outward to let the other digits take the prop.
const grips={
 pencil:[[.355,-.086],[.747,-.371],[1.472,-1.118]],
 marble:[[.36,.109],[.65,-.229],[1.424,-.95]],
 plane:[[.406,-.037],[.763,-.273],[1.51,-1.064]],
 eraser:[[.382,.048],[.725,-.302],[1.46,-1.01]],
 banana:[[.423,-.091],[.81,-.32],[1.51,-1.122]]
};
const raisedThumb=[[.254,.358],[.367,.097],[.54,-.32]];
function gripThumb(p,tuck,poke,idle){
 const k=p.item||p.using?.k;
 const rest=[[.397+.022*idle,-.092],[.728+.046*tuck,-.601],[.85-.105*poke,-1.209-.055*tuck]];
 if(!k)return {angles:rest,hold:0};
 const t=p.pick?time-p.pick.t:p.using?useElapsed(p.using):0;
 const release=k==='pencil'?.036:.206;
 const hold=p.pick?ramp(.427,.568,t):p.using?1-ramp(release,release+.116,t):1;
 const active=p.pick?ramp(.201,.376,t):p.using?1-ramp(release+.158,release+.338,t):1;
 const angles=rest.map((row,i)=>row.map((a,j)=>mix(a,mix(raisedThumb[i][j],grips[k][i][j],hold),active)));
 return {angles,hold,k}
}
// Losses are independent of the regular drop, including simultaneous hits.
const lossChance=.4;
let loose=[],cameraRoom=0;
function disarm(p,attacker){
 const k=p.item;
 if(!k||p.hp<=0||Math.random()>=lossChance)return false;
 let start=p.heldPose;
 if(!start||start.k!==k||time-start.at>.1){
  placeAtGrip(p,k,1);
  start=p.heldPose
 }
 const from=start.position.clone();
 from.x+=p.x-start.x;from.y+=p.h-start.y;
 const dir=p.side;
 const distance=abs(attacker.x-p.x);
 const dest=p.x+dir*min(distance-.66,2.72);
 // Remove the mirror transform before spinning in the owner’s frame.
 const q=start.quaternion.clone();
 if(p.side<0){q.y=-q.y;q.z=-q.z}
 loose.push({k,former:p.i,from,q,size:start.size,side:p.side,age:0,
  x:from.x,y:from.y,z:from.z,dest,b:0,duration:.49+min(.19,distance*.031)});
 p.item=p.heldPose=null;p.useNext=false;syncSlot(p);
 note(890,240,.27,.065,'triangle');
 return true
}
function tickLoose(dt){
 for(let i=loose.length-1;i>=0;i--){
  const d=loose[i],floor=gear[d.k].rest;
  d.age+=dt;
  const t=clamp(d.age/d.duration),ground=d.age-d.duration;
  d.x=mix(d.from.x,d.dest,t);
  d.y=mix(d.from.y,floor,t)+3.68*t*(1-t);
  d.z=mix(d.from.z,.346,t)+.46*sin(t*PI);
  if(t<1)continue;
  if(!d.b){d.b=1;spark(d.x,.095,6);note(246,82,.116,.066)}
  d.y+=.112*sin(PI*clamp(ground/.165));
  if(ground<.16)continue;
  const winner=claimant(d,ground<1.12?d.former:-1);
  if(winner){
   catchDrop(winner,d);
   if(winner.i!==d.former)pop(winner,'搶到'+gear[d.k].name+'！','#ffea53');
   loose.splice(i,1);
  }else if(ground>6.5)loose.splice(i,1)
 }
}
function claimant(d,exclude=-1){
 const candidates=hands.filter(p=>{
  const dx=(d.x-p.x)*p.side;
  return p.i!==exclude&&!p.item&&!p.using&&!p.move&&!isDashing(p)&&!p.h&&!p.block&&p.stun<=time&&dx>=-.59&&dx<=.92
 });
 if(candidates.length<2)return candidates[0];
 const delta=abs(d.x-hands[0].x)-abs(d.x-hands[1].x);
 return hands[abs(delta)<.01?Math.floor(Math.random()*2):Number(delta>0)]
}
function frameItems(dt){
 // Keep a loaded wrist in frame near a corner, without zooming on each step.
 let limit=0;
 for(const p of hands){
  const k=p.item||p.using?.k;
  const end=k==='plane'?1.35:k==='banana'?1.30:k==='pencil'?1.59:k?1.23:0;
  limit=max(limit,-p.x*p.side+end)
 }
 const view=.264*max(1.63,ratio);
 const target=clamp(limit/view-9.30,0,4.16);
 cameraRoom=mix(cameraRoom,target,1-Math.exp(-dt*(target>cameraRoom?10:4)))
}
const spareMarkers=[];
function showLoose(){
 for(const pair of spareMarkers){pair.ring.visible=false;pair.tag.hidden=true}
 loose.forEach((d,i)=>{
  const t=clamp(d.age/d.duration);
  const obj=models[d.k];obj.visible=true;
  obj.position.set(d.x,d.y,d.z);
  const size=mix(d.size,1,t);
  obj.scale.set(size*d.side,size,size);
  obj.quaternion.copy(d.q).slerp(new T.Quaternion().setFromEuler(new T.Euler(d.k==='plane'?-.43:0,0,0)),t);
  obj.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(vec(0,0,1),-tau*t));
  if(d.side<0){obj.quaternion.y*=-1;obj.quaternion.z*=-1}
  if(!spareMarkers[i]){
   const tag=lootLabel.cloneNode(false);tag.removeAttribute('id');tag.className='lootTag';$('#app').append(tag);
   spareMarkers.push({ring:halo.clone(),tag});scene.add(spareMarkers[i].ring);
  }
  const {ring,tag}=spareMarkers[i];ring.visible=true;ring.position.set(d.dest,.034,.342);
  ring.scale.setScalar(.89+.094*sin(time*11));
  const text=gear[d.k].name;
  if(tag.dataset.kind!==d.k){tag.innerHTML=art(d.k)+text;tag.dataset.kind=d.k}
  tag.hidden=!d.b;
  if(!tag.hidden){
   const pos=vec(d.x,d.y+(d.k==='banana'?1.025:.814),d.z).project(cam);
   tag.style.left=clamp(50+50*pos.x,12,88)+'%';
   tag.style.top=(50-50*pos.y)+'%';
  }
 })
}

// Both throws start with the same three-point handoff. The fingertips
// follow the actual fold or stalk while the thumb lifts off the paper/peel.
function palmThrow(k){return k==='plane'||k==='banana'}
function palmPads(k,pose,open){
 const plane=k==='plane';
 const pinch=vec(plane?.212:.051,plane?-.079:.24,0)
  .multiplyScalar(pose.size).applyQuaternion(pose.turn).add(pose.pos);
 return [vec(.041+.08*open,-.014-.091*open,(plane?.169:.25)+.104*open).add(pinch),
         vec(-.077-.08*open,.027-.049*open,-.164-.092*open).add(pinch)]
}
function toss(p,k,t,d){
 const plane=k==='plane',a=p.using;
 const reach=ramp(0,.196,t),lift=ramp(.17,.38,t),draw=ramp(.226,.408,t);
 const swing=ramp(.38,d.hit,t),open=ramp(d.hit-.012,d.hit+.105,t);
 const recover=1-ramp(d.hit+.046,d.duration,t);
 const wind=lift*(1-swing);
 const up=p.upper;
 up.position.x+=recover*(-.419*wind-.057*swing);
 up.position.y+=recover*(.413*lift-.097*wind+.099*swing);
 up.rotation.z+=recover*(.076*wind-.026*swing);
 up.rotation.y+=recover*(.108*wind-.19*swing);
 // Pull down to clear the curled fingers, then flick forward.
 const angle=plane?mix(.129,.031,swing):-.67*(1-swing);
 const u=clamp((t-.38)/(d.hit-.38)),tail=(d.hit-.38)*u*u*(u-1);
 const grip={x:mix(-.206,plane?.84:.59,swing)+(plane?5.3:4.2)*tail,
             y:mix(plane?.744:.509,plane?1.16:1.12,swing)+(plane?.294:3.5)*tail,
             z:mix(.504,.342,swing),angle,size:1};
 const pose=a.fired?{pos:vec(grip.x,grip.y,grip.z),turn:new T.Quaternion().setFromEuler(new T.Euler(plane?-.43:0,0,angle,'ZXY')),size:1}
                    :placeAtGrip(p,k,1-draw,grip);
 const tips=palmPads(k,pose,1-ramp(.128,.222,t));
 for(const [j,pt] of tips.entries()){
  pt.y-=(plane?.143:.087)*sin(PI*reach);
  pt.x+=.135*sin(PI*reach);
  pt.x+=(j?.04:.34)*open;pt.y-=(j?.28:.101)*open
 }
 return {w:reach*recover,tips,flex:mix(.46,1.02,reach)*(1-.56*swing)}
}

// Roll the pads around the rim while lowering the prop. The near finger
// ends up on the striking side and the far finger can plant behind it.
function groundProp(k){return k==='marble'||k==='eraser'}
function groundPads(k,pose,turn,spread){
 const ball=k==='marble',offset=ball?.31:.24;
 return [1,-1].map(side=>{
  const a=mix(.70,2.53,turn);
  const x=ball?offset*cos(a):mix(.249,-.238,turn);
  const z=ball?offset*sin(a):.27;
  const y=ball?mix(-.149,.012,turn):mix(-.072,.042,turn);
  const relative=vec(side*(x+.09*spread),y-.072*spread,side*(z+.075*spread));
  if(!ball)relative.applyQuaternion(pose.turn);
  return relative.add(pose.pos)
 })
}
function setAndStrike(p,k,t,d){
 const ball=k==='marble',up=p.upper;
 const reach=ramp(0,.19,t),draw=ramp(.211,.454,t);
 const set=ramp(.335,.477,t),letGo=ramp(.426,.53,t);
 const drive=clamp((t-(ball?.506:.525))/(ball?.074:.11));
 const hit=drive*drive;
 const follow=ramp(d.hit,d.hit+.106,t),returning=ramp(d.hit+.08,d.duration,t);
 const wind=ramp(.39,.537,t),load=wind*(1-hit),weight=1-returning;
 const rise=ramp(.523,d.hit,t);
 up.position.x+=weight*(-.124*draw-.342*wind+.055*hit+.331*follow);
 up.position.y+=weight*(.084*ramp(.106,.266,t)-.244*set+.22*rise-.139*follow);
 up.rotation.z+=weight*(.099*draw-.126*set-.034*hit);
 // Move from the thumb to a stable point on the mat, with a slight
 // forward roll when the bottom edge of the eraser touches down.
 const endX=ball?.762:.89, endY=ball?.22:.199;
 const grip={x:endX,y:endY,z:.342,angle:ball?-1.02*(1-set):-.32*(1-set),size:1};
 const pose=p.using.fired?{pos:vec(endX,endY,.342),turn:new T.Quaternion()}
                         :placeAtGrip(p,k,1-draw,grip);
 const [it,mt]=groundPads(k,pose,ramp(.24,.446,t),1-ramp(.105,.199,t));
 for(const tip of [it,mt]){
  tip.y-=.116*sin(PI*reach);tip.x+=.086*sin(PI*reach)
 }
 // The middle finger steps back while the index coils, then snaps
 // straight for the marble or swings through the end of the eraser.
 const toe=ball?.421:.335;
 const sweep=clamp((t-d.hit)/.111);
 const ix=mix(ball?.045:-.249,toe,hit)+(ball?.528:.643)*(1-(1-sweep)**1.55);
 const iy=mix(ball?.396:.451,ball?.228:.221,hit)+.137*follow;
 it.lerp(vec(ix,iy,.349+.146*(1-hit)),letGo);
 mt.lerp(vec(-.354,.16,-.113),ramp(.373,.535,t));
 return {w:reach*weight,tips:[it,mt],flex:.455+.544*reach*(1-set)+.33*load}
}
// Pose tools in the fighter's forward frame. The two pad targets and the
// prop share their pivot from contact up to the instant of release.
// Pose tools in the fighter's forward frame. The two pad targets and the
// prop share their pivot from contact up to the instant of release.
function handleProp(p,upper){
 const a=p.pick||p.using,slip=p.slip!==null&&time-p.slip<.72;
 if(!slip&&!a&&p.item)placeAtGrip(p,p.item,1);
 if(!a&&!slip)return null;
 if(slip){
  const t=(time-p.slip)/.72,w=ramp(0,.19,t)*(1-ramp(.55,1,t));
  upper.position.y-=.739*w;upper.rotation.z-=.39*w;
  if(p.item)placeAtGrip(p,p.item,1);
  const swing=sin(t*PI*4)*.12;
  return {w,tips:[vec(1.15,.21+.68*sin(t*PI)**2,.4),vec(-1.07,.177+swing*.28,-.08)]}
 }
 const k=a.k,d=gear[k],t=p.pick?time-a.t:useElapsed(a);
 if(!p.pick&&groundProp(k))return setAndStrike(p,k,t,d);
 if(!p.pick&&palmThrow(k))return toss(p,k,t,d);
 let x=.45,y=d.rest,angle=0,size=1,w=0,dy=0,dx=0,roll=0;
 let iz=.538,mz=.033;
 let it,mt;
 const hold=(cx,cy,spread=.12,tilt=0)=>{
  it=vec(cx+spread,cy+tilt,iz);
  mt=vec(cx-spread,cy-tilt,mz)
 };
 if(p.pick){
  const close=ramp(.074,.223,t),rise=ramp(.214,.503,t);
  const enter=ramp(0,.18,t);
  w=enter*(1-ramp(.444,.61,t));
  x=mix(clamp((a.x-p.x)*p.side,-.62,.96),.194,rise);
  y+=rise*.851;
  angle=(k==='pencil'?.48:k==='plane'?.215:k==='banana'?-.34:.23)*rise;
  size=1-.08*rise;
  dx=x*.59-.124;dy=-.36+.619*rise;roll=-.12+.19*rise;
  if(k==='pencil'){
   const center=x-.204*cos(angle);
   hold(center,max(.153,y-.204*sin(angle)),.067+.24*(1-close),.023)
  }else if(k==='marble'){
   iz=.411;mz=.167;hold(x,y+.036,.28+.185*(1-close),0)
  }else if(k==='eraser'){
   hold(x,max(.22,y),.13+.296*(1-close),-.02)
  }else if(k==='banana'){
   hold(x-.32*sin(angle),y+.344,.068+.228*(1-close),.016)
  }else{
   hold(x-.086,y+.037,.12+.213*(1-close),.063)
  }
 }else{
  const u=t/d.hit,load=sin(PI*clamp(u/.86)),recover=ramp(d.hit+.048,d.duration,t);
  size=1;w=ramp(0,.134,t)*(1-recover);
  if(k==='pencil'){
   const swing=ramp(.42,1.04,u),follow=ramp(.43,.57,t);
   angle=.58+.688*load-.54*swing-.36*follow+.6*recover;
   const reach=abs(hands[1].x-hands[0].x);
   const grip=mix(.23-.22*load,min(1.025,max(.24,reach-1.64)),swing);
   const cy=.624+.394*load+.273*swing-.22*follow;
   dx=(grip-.71)*swing-.15*load;dy=.13*load-.148*swing;roll=.18*load-.165*swing;
   x=grip+.401*cos(angle);y=cy+.401*sin(angle);
   hold(grip,cy,.121*cos(angle),.119*sin(angle));
   size*=1.094*(1-ramp(.55,.766,t))
  }
 }

 upper.position.x+=w*dx;upper.position.y+=w*dy;upper.rotation.z+=roll*w;
 if(p.pick||!a.fired||k==='pencil'){
  const stored=storedAmount(p);
  const pose=placeAtGrip(p,k,stored,{x,y,angle,size});
  if(palmThrow(k)||groundProp(k)){
   const pads=groundProp(k)?groundPads(k,pose,1-ramp(.364,.55,t),0):palmPads(k,pose,0);
   const follow=ramp(.215,.37,t);
   it.lerp(pads[0],follow);mt.lerp(pads[1],follow);
   return {w:ramp(0,.18,t)*(1-ramp(.494,.61,t)),tips:[it,mt]}
  }
  const pass=.67*sin(PI*stored);
  if(pass>0){
   const pivot=anchor(p,k).pos;
   for(const [j,pt] of [it,mt].entries()){
    pt.x=mix(pt.x,max(-.78,pivot.x),pass);
    pt.y=mix(pt.y,min(1.22,pivot.y),pass);
    pt.z+=pass*(j?.13:.23)
   }
  }
 }
 return {w,tips:[it,mt]}
}
