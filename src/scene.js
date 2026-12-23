import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const {sin,cos,PI,max,min,abs,sqrt,pow}=Math, tau=2*PI;
const clamp=(a,l=0,h=1)=>min(h,max(l,a)),mix=(a,b,n)=>a+(b-a)*n;
const vec=(...p)=>new T.Vector3(...p);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(49,1,.08,200);
const renderer=new T.WebGLRenderer({canvas:$('#view'),alpha:true,antialias:true,powerPreference:'high-performance'});

const sun=new T.DirectionalLight(0xfff0d3,2.07);sun.position.set(-7,12,5);
scene.add(sun,new T.HemisphereLight(0xfffaff,0xc1c6ff,1.94));
const basic=(color,o={})=>new T.MeshBasicMaterial({color,...o}),lit=(color,o={})=>new T.MeshLambertMaterial({color,...o});
const group=(parent=scene)=>{let g=new T.Group();parent.add(g);return g};
const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m};
const cube=new T.BoxGeometry(), globe=new T.SphereGeometry(1,18,12);
function box(g,m,x,y,z,a,b,c){let q=mesh(g,cube,m,x,y,z);q.scale.set(a,b,c);return q}
function ball(g,m,x,y,z,a,b=a,c=a){let q=mesh(g,globe,m,x,y,z);q.scale.set(a,b,c);return q}
function pipe(g,m,from,to,r,r2=r,steps=12){
 const dif=to.clone().sub(from);
 const q=mesh(g,new T.CylinderGeometry(r2,r,dif.length(),steps),m);
 q.position.copy(to).lerp(from,.5);q.quaternion.setFromUnitVectors(vec(0,1,0),dif.normalize());return q;
}
function tex(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function bake(g){
 const batches=new Map();
 for(let obj of g.children){
   const list=batches.get(obj.material)||[];obj.updateMatrix();
   const copy=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone();
   list.push(copy.applyMatrix4(obj.matrix));batches.set(obj.material,list);
 }
 g.clear();
 for(let [mat,pieces] of batches){mesh(g,mergeGeometries(pieces),mat);pieces.forEach(m=>m.dispose())}
}
let seed=237;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
// The stands are painted once. The mat, ropes, shadows and fighters share one 3D camera.
function stadium(){
 const canvas=$('#seats'),W=canvas.width=2048,H=canvas.height=1200,c=canvas.getContext('2d');
 function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
 function dot(x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()
 }
 function halo(x,y,r,rgb,a=1){
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,'rgba('+rgb+','+a+')');light.addColorStop(.22,'rgba('+rgb+','+(a*.57)+')');light.addColorStop(1,'rgba('+rgb+',0)');
  rect(x-r,y-r,r*2,r*2,light)
 }
 const night=c.createLinearGradient(0,0,0,H);
 night.addColorStop(0,'#080f2e');night.addColorStop(.52,'#293268');night.addColorStop(1,'#05122d');rect(0,0,W,H,night);
 for(let s of [-1,1]){
  c.save();c.translate(1024,0);c.scale(s,1);
  const tint=s<0?'#ff3355':'#008aff',pale=s<0?'#ff9f99':'#68ecff',glow=s<0?'255,27,76':'0,122,255';
  halo(780,376,815,glow,.76);
  for(let i=0;i<3;i++){
   const x=290+i*355;
   c.save();c.translate(x,-25);c.rotate(.48);
   const beam=c.createLinearGradient(0,0,0,620);
   beam.addColorStop(0,'#d6f5ff44');beam.addColorStop(1,'#abd7ff00');
   c.fillStyle=beam;c.beginPath();c.moveTo(0,0);c.lineTo(184,680);c.lineTo(-168,680);c.fill();c.restore()
  }
  for(let layer=0;layer<3;layer++){
   const base=316+layer*136;
   c.beginPath();c.moveTo(0,base);c.quadraticCurveTo(560,base-12,1030,base-96);c.lineTo(1030,base+350);c.lineTo(0,base+350);c.closePath();
   c.fillStyle='#091330';c.fill();
   for(let j=0;j<95;j++){
    const x=j*11,y=base-.000087*x*x;
    rect(x,y,10,12,'#1c2856');
    rect(x,y+14,11,5,tint);rect(x,y+20,11,2,pale);
    if(j%2===0)rect(x,y-5,15,4,j%14===0?'#ffffff':tint)
   }
   for(let row=0;row<5;row++)for(let j=0;j<80;j++){
    let x=rand()*1030,y=base-.000087*x*x+row*22+42+rand()*12;
    const shade=['#231c45','#303466','#151e40','#182951','#090f29'][Math.floor(rand()*5)];
    dot(x,y,8,shade);dot(x,y+15,12,shade);
    if(rand()<.64){
     const col=rand()<.72?tint:(rand()<.45?'#fff':pale);
     c.save();c.translate(x,y);c.rotate(rand()-.5);
     rect(-2,-12,4,rand()*13+6,col);
     c.restore()
    }
   }
  }
  halo(750,416,564,glow,.44);
  for(const [x,y,k] of [[674,219,1],[960,184,.63],[380,247,.58]]){
   c.save();c.translate(x,y);c.scale(k,k);c.rotate(-.17);
   rect(-134,-36,268,85,'#111a3f');rect(-130,-32,260,3,'#a9dafc');
   c.globalCompositeOperation='lighter';
   halo(0,0,264,s<0?'255,102,88':'60,138,255',.62);
   for(let i=-3;i<=3;i++)for(let row of [-1,1]){
    halo(i*36,row*17+5,63,'140,198,255',.55);
    dot(i*36,row*17+5,11,'#f8feff')
   }
   c.restore()
  }
  for(let k=0;k<15;k++){
    let x=rand()*1000,y=320+rand()*334-.00007*x*x;
    dot(x,y,2.6,'#fff');halo(x,y,20,'199,224,255',.83);
  }
  c.restore();
 }
}
stadium();
const matMap=tex(2048,1536,(c,w,h)=>{
 const surface=c.createLinearGradient(0,0,0,h);
 for(const [t,v] of [[0,'#5e77b3'],[.22,'#b4cdf3'],[.55,'#dbe9ff'],[.84,'#93aad9'],[1,'#47588c']])surface.addColorStop(t,v);
 c.fillStyle=surface;c.fillRect(0,0,w,h);
 for(let j=0;j<70000;j++){c.fillStyle=rand()>.5?'#334d860b':'#ffffff39';c.fillRect(rand()*w,rand()*h,rand()*3+1,2)}
 c.save();c.translate(1024,768);
 function circle(r,line,col){c.strokeStyle=col;c.lineWidth=line;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 circle(368,17,'#819ccb80');circle(332,6,'#95b3da9b');circle(291,7,'#f7fdffc9');
 c.fillStyle='#8da5d988';c.beginPath();c.moveTo(-40,-225);for(const [x,y] of [[134,-225],[29,-41],[173,-41],[-123,234],[-48,29],[-179,29]])c.lineTo(x,y);
 c.fill();
 for(let s of [-1,1]){
   c.save();c.scale(s,1);
   c.fillStyle=s===1?'#388cf8':'#ff5e64';c.fillRect(914,-764,110,1528);c.fillRect(885,-764,10,1528);
   c.fillStyle='#ffffffa0';c.fillRect(541,-185,12,370);
   for(let k=0;k<3;k++){
    let x=650+k*78;
    c.beginPath();c.moveTo(x,-84);c.lineTo(x+42,-84);c.lineTo(x-2,0);c.lineTo(x+42,84);c.lineTo(x,84);c.lineTo(x-44,0);
    c.fillStyle=s===1?'#177ddd80':'#ff415780';c.fill()
   }
   c.restore()
 }
 c.restore();
});
const mat=mesh(scene,new T.PlaneGeometry(16,12),basic(0xffffff,{map:matMap}));mat.rotation.x=-PI/2;
const posts=group(),ink=lit(0x122344),ropes=[lit(0x415488),lit(0xe1eafa),lit(0x283b6c)];
const bands=[lit(0xff3344),lit(0x158aff)];
for(let s of [-1,1]){
 const team=bands[s===-1?0:1];
 box(posts,ink,s*6.3,.9,-5.1,.39,1.9,.39);
 box(posts,team,s*6.3,1.07,-5.1,.49,1.65,.47);
 for(let k=0;k<3;k++){
  let y=.32+k*.46;
  pipe(posts,ropes[k],vec(0,y,-5.1),vec(s*6.15,y,-5.1),.046,.046);
  pipe(posts,team,vec(s*5.19,y,-5.1),vec(s*6.18,y,-5.1),.082);
  pipe(posts,ropes[k],vec(s*6.3,y,-5.1),vec(s*6.3,y,4),.046);
  for(let t of [.36,3.54,5.82])pipe(posts,ink,vec(s*t,y,-5.1),vec(s*(t+.084),y,-5.1),.056)
 }
}
bake(posts);

