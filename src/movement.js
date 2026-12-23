// Positions in a forward-facing mat frame. Anchors stay put through
// the support phase, independent of walking speed or render frame rate.
function plantFeet(p){
 p.tap=p.dash=null;p.nextDash=0;
 const pos=p.x*p.side;
 p.feet=[pos+.57,pos-.50].map(x=>({x,lift:0}));
 p.swing=null;p.weight=0;p.carry=0;p.settle=0;p.strides=0;p.lead=0;p.moving=false;
}
function soles(p,other,dt){
 const x=p.x*p.side,dx=(p.x-p.prev)*p.side;
 const gap=abs(other.x-p.x);
 const room=clamp(gap*.5-.28,.39,.64);
 const walking=abs(dx)>.0001&&abs(p.v)>.32&&!p.move&&p.stun<=time&&p.h===0;
 const dir=Math.sign(dx);
 const feet=p.feet;
 p.moving=walking;
 if(isDashing(p)){
  const d=p.dash,u=clamp((time-d.t)/d.duration),push=sin(PI*u);
  // Spring from the trailing pad, tuck it in and land on the leading one.
  for(let j=0;j<2;j++){
   const f=feet[j],front=j===p.lead,first=front===(d.dir>0);
   const step=sin(PI*clamp((u-(first?0:.18))/.82));
   const reach=(front?.50:-.46)+d.dir*(first?.27:-.29)*step;
   f.x=mix(f.x+dx,x+reach,1-Math.exp(-dt*42));
   f.lift=mix(f.lift,(first?.24:.35)*step*step,1-Math.exp(-dt*48))
  }
  p.swing=null;p.walk=push;p.weight=(p.lead?1:-1)*push*.29;
  p.carry=d.dir*push*.44;return
 }
 if(p.h>0||p.move||p.stun>time||abs(p.knock)>.28){
  // During recoil or a lunge, the stance travels with the body.
  for(let f of feet){f.x+=dx;f.lift*=Math.exp(-dt*17);
   if(p.move||p.h>0){
    const stance=p.feet[p.lead]===f?.466:-.46;
    f.x=mix(f.x,x+stance,1-Math.exp(-dt*14))
   }}
  p.swing=null;p.walk*=Math.exp(-dt*13);p.weight*=Math.exp(-dt*10);p.carry*=Math.exp(-dt*14);
  return
 }
 p.walk=mix(p.walk,walking?1:0,1-Math.exp(-dt*18));
 if(!p.swing){
  const front=feet[0].x>feet[1].x?0:1;
  const id=walking?(dir>0?1-front:front):
    (abs(feet[front].x-x-min(.54,room))>abs(feet[1-front].x-x+.49)?front:1-front);
  const side=walking?dir:(id===front?1:-1);
  const goal=x+(side===1?min(.54,room):-.49);
  if(walking||abs(feet[id].x-goal)>.115){
   p.swing={id,dir:side,x0:feet[id].x,lift:feet[id].lift,start:x,s:0,finishing:!walking,
    duration:walking?0:.145,goal,arc:walking?.59:.14};
  }
 }
 let weight=0,carry=0;
 if(p.swing){
  let a=p.swing,f=feet[a.id];
  if(!a.finishing&&(!walking||dir!==a.dir)){
   a.finishing=true;a.x0=f.x;a.lift=f.lift;
   a.goal=x+a.dir*(a.dir>0?min(.54,room):.49);
   a.duration=.10+.079*abs(a.goal-f.x);a.arc=.27*(1-a.s);a.s=0;
  }
  if(!a.finishing){
    const support=feet[1-a.id].x;
    // Advance by distance to the next transfer instead of restarting a sine at zero.
    const end=support+a.dir*.438;
    const ratio=(x-a.start)*a.dir/max(.32,(end-a.start)*a.dir);
    a.s=clamp(max(a.s,ratio));
    a.goal=end+(a.dir>0?min(.438,room):-.438);
  }else a.s=clamp(a.s+dt/a.duration);
  const t=a.s,travel=smooth((t-.045)/.91);
  f.x=mix(a.x0,a.goal,travel);
  f.lift=a.lift*(1-smooth(t))+a.arc*pow(sin(t*PI),1.27);
  weight=(a.id===0?-1:1)*f.lift;
  carry=f.lift*a.dir;
  if(t>=.999){
   f.lift=0;p.swing=null;
   if(!a.finishing){p.strides++;note(a.id?118:144,72,.052,.034,'sine')}
  }
 }
 p.lead=feet[0].x>feet[1].x?0:1;
 p.weight=mix(p.weight,weight,1-Math.exp(-dt*24));
 p.carry=mix(p.carry,carry,1-Math.exp(-dt*20));
}


let phase='title',time=0,shake=0,round=1;
const hands=[buildHand(0),buildHand(1)];
function place(p){
 p.recoil=null;p.deflected=0;p.energy=0;p.counter=0;p.tumble=null;
 Object.assign(p,{x:-2.1*p.side,h:0,v:0,vy:0,hp:100,knock:0,move:null,stun:0,hurt:0,queue:null,fall:0,cycle:0,walk:0,guard:0,block:false,parry:0,wasBack:false,guardReady:0,land:-1});plantFeet(p);
}
for(let p of hands){p.wins=0;place(p)}
let ratio=1,low=false,framesSlow=0;
function resize(){
 const w=innerWidth,h=innerHeight;
 ratio=w/h;cam.aspect=ratio;
 cam.fov=2*Math.atan(.264*max(1,1.63/ratio))*180/PI;
 cam.updateProjectionMatrix();
 renderer.setPixelRatio(min(1.6,Math.sqrt((low?680000:1950000)/w/h),devicePixelRatio));renderer.setSize(w,h,false)
}
addEventListener('resize',resize);resize();
function paint(){
 cam.position.set(shake*.42*sin(time*85),3.12+.198*cameraRoom+shake*.3*cos(time*67),9.85+cameraRoom);
 cam.rotation.x=-.196;
 cam.rotation.z=shake*.05*sin(time*80);
 $('#pulse').style.boxShadow=shake>0?'inset 0 0 10vw rgba(255,123,37,'+shake*3+')':'none';
 cam.updateMatrixWorld();renderProps();for(let p of hands)p.pose();
 renderer.render(scene,cam);
}
