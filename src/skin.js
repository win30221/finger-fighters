// Preserve the original skin coordinates for the bands, nails and creases.
const digitRatio=.90,thumbRatio=.92;
// One welded hand for the open position. Each digit bends through the
// metacarpophalangeal, proximal and distal joints as the palm goes down.
const openBuffer=Uint8Array.from(atob(openData),x=>x.charCodeAt(0)).buffer;
function openHand(parent,skin,side,arm){
 const hand=group(parent),shadow=group();
 shadow.scale.x=side;
 const geo=new T.BufferGeometry(),raw=new Int16Array(openBuffer,0,openCount*8);
 const pos=new Float32Array(openCount*3),normal=new Float32Array(pos.length),detail=new Float32Array(openCount*2);
 for(let k=0;k<openCount;k++){
  for(let a=0;a<3;a++){
   pos[3*k+a]=raw[8*k+a]/10000;
   normal[3*k+a]=raw[8*k+a+3]/32000
  }
  detail[2*k]=raw[8*k+6]/30000;detail[2*k+1]=raw[8*k+7]/30000
 }
 const rest=pos.slice(),norm=normal.slice();
 setAttrs(geo,pos,normal,detail);
 geo.setIndex(new T.BufferAttribute(new Uint16Array(openBuffer,openCount*16),1));
 const grounded=complexion(side===1?0:1,false,true);
 grounded.uniforms.hit=skin.uniforms.hit;
 mesh(hand,geo,grounded).frustumCulled=false;
 const neutral=geo.attributes.neutral.array;
 const nails=complexion(side===1?0:1,true);
 const fingers=openDigits.map(([x,y,z,angle,len,r,R],j)=>{
  const nail=renderNail(hand,nails,j===4?2:j===1?1:0,R);
  const ratio=j===4?thumbRatio:digitRatio;
  return {x,y,z,angle,len,r,R,j,nail,ratio,ax:cos(angle),az:sin(angle),verts:[],
          shade:shade(shadow,len*ratio*1.9,r*4.2),tip:shade(shadow,r*3.75,r*3.48)}
 });
 const palm=shade(shadow,2.99,2.63),wrist=shade(shadow,2.42,1.94);
 // Assign vertices in the spread plane, fading each rotation through
 // the web so that neither side of a knuckle detaches.
 for(let i=0;i<pos.length;i+=3){
  const x=pos[i],y=pos[i+1],z=pos[i+2];
  neutral[i+1]=0;
  let best=Infinity,pick;
  for(const f of fingers){
   const u=(x-f.x)*f.ax+(z-f.z)*f.az,v=(z-f.z)*f.ax-(x-f.x)*f.az;
   const d=Math.hypot(v,min(0,u),max(0,u-f.len))/f.r;
   if(d<best){best=d;pick={f,u,v}}
  }
  const {f,u,v}=pick,t=u/f.len;
  const w=ramp(-.108,.24,u)*(1-ramp(1.12,1.55,best));
  if(w<=0)continue;
  if(!f.j){
   neutral[i]=.095+y-f.y;neutral[i+1]=-1.404*t;neutral[i+2]=.311+v
  }
  const a=ramp(.37,.55,t),b=ramp(.67,.83,t);
  f.verts.push({i,u:u-clamp(u,0,f.len)*(1-f.ratio),v,h:y-f.y,w,weights:[1-a,a-b,b],
     nx:norm[i]*f.ax+norm[i+2]*f.az,ny:norm[i+1],nz:norm[i+2]*f.ax-norm[i]*f.az})
 }
 const curled=[[1,1.8,2.2],[1.7,2.3,2.7],[1.64,2.68,3.47],[1.69,2.72,3.49],[.54,1.10,1.78]];
 let settledRatio=0;
 const hide=()=>{hand.visible=shadow.visible=false;settledRatio=0};
 function drop(f,t){
  if(t>=.64&&settledRatio===ratio)return;
  settledRatio=t>=.64?ratio:0;
  hand.visible=shadow.visible=true;
  const turn=ramp(.045,.46,t),hit=ramp(.084,.479,t);
  const bounce=sin(PI*ramp(.479,.636,t));
  const yaw=-1.015;
  const compact=ratio>=.59&&ratio<=1.1;
  const size=1-(compact?.225:.093)*turn;
  parent.scale.setScalar(size);
  const goal=vec((compact?-2.675:-2.525)-max(0,ratio-1.7)*1.72,.294*size+.049*bounce,.22);
  parent.position.copy(f.pos).lerp(goal,hit);
  parent.position.x=mix(f.pos.x,goal.x,ramp(.025,.56,t));
  parent.position.y+=.21*sin(PI*hit);
  parent.quaternion.copy(f.q).slerp(new T.Quaternion().setFromEuler(new T.Euler(.012*bounce,yaw,-.012*bounce,'YXZ')),turn);
  // Turn the forearm about the heel of the hand while the fingers fan out.
  const pivotPoint=vec(-1.00,.12,0);
  arm.rotation.set(0,.49*turn,-.06*turn,'YXZ');
  arm.position.copy(pivotPoint).sub(pivotPoint.clone().applyQuaternion(arm.quaternion));
  const up=vec(0,1,0).applyQuaternion(parent.quaternion.clone().invert());
  const d=vec(),n=vec();
  for(let i=0;i<pos.length;i+=3){
   if(rest[i]>-.76)continue;
   const weight=ramp(-.76,-1.33,rest[i]);
   d.fromArray(rest,i).applyQuaternion(arm.quaternion).add(arm.position);
   n.fromArray(norm,i).applyQuaternion(arm.quaternion);
   pos[i]=mix(rest[i],d.x,weight);pos[i+1]=mix(rest[i+1],d.y,weight);pos[i+2]=mix(rest[i+2],d.z,weight);
   normal[i]=mix(norm[i],n.x,weight);normal[i+1]=mix(norm[i+1],n.y,weight);normal[i+2]=mix(norm[i+2],n.z,weight)
  }
  let floor=0;
  for(const a of fingers){
   const {x,y,z,j,r,R}=a;
   const len=a.len*a.ratio;
   const start=[.075,.087,.066,.082,.13][j],finish=[.42,.448,.412,.436,.473][j];
   const unfold=ramp(start,finish,t);
   const angle=mix(j===4?.245:a.angle*.41,a.angle,unfold);
   const ca=cos(angle),sa=sin(angle);
   const chain=[],p=vec(x,y,z);
   for(let k=0;k<3;k++){
    const delay=k*.012;
    const s=ramp(start+delay,finish+delay,t);
    let angle0=curled[j][k];
    if(j<2){
     const before=f.digits[j],e=before[k+1].clone().sub(before[k]);
     let from=Math.atan2(-e.y,e.x);
     if(from<-1.57)from+=tau;
     angle0=mix(clamp(from,-.45,3.48),angle0,ramp(.061,.238,t))
    }
    const d=angle0*(1-s);
    const c=cos(d),b=sin(d),u=[0,.46,.75][k]*len;
    const along=vec(c*ca,-b,c*sa),back=vec(b*ca,c,b*sa);
    const pivot=p.clone().addScaledVector(along,-u);
    chain.push({along,back,pivot});
    p.addScaledVector(along,[.46,.29,.25][k]*len)
   }
   for(const v of a.verts){
    const {i,u,h,w,weights,nx,ny,nz}=v;
    let px=-v.v*sa,py=0,pz=v.v*ca,mx=-nz*sa,my=0,mz=nz*ca;
    for(let b=0;b<3;b++){
     const blend=weights[b];if(!blend)continue;
     const {along:e,back:g,pivot:o}=chain[b];
     px+=blend*(o.x+u*e.x+h*g.x);py+=blend*(o.y+u*e.y+h*g.y);pz+=blend*(o.z+u*e.z+h*g.z);
     mx+=blend*(nx*e.x+ny*g.x);my+=blend*(nx*e.y+ny*g.y);mz+=blend*(nx*e.z+ny*g.z)
    }
    pos[i]=mix(rest[i],px,w);pos[i+1]=mix(rest[i+1],py,w);pos[i+2]=mix(rest[i+2],pz,w);
    normal[i]=mix(norm[i],mx,w);normal[i+1]=mix(norm[i+1],my,w);normal[i+2]=mix(norm[i+2],mz,w)
   }
   const last=chain[2];
   const tip=p.addScaledVector(last.back,-.350+R-y);
   const axis=last.along.clone().addScaledVector(last.back,(-.350+R-y+.079)/len).normalize();
   const top=last.back.clone().applyAxisAngle(axis,j===4?.44:.028*(1-j));
   a.nail(tip,axis,top,0);
   a.pad=tip.clone().applyQuaternion(parent.quaternion);
   a.base=vec(x,y,z).applyQuaternion(parent.quaternion)
  }
  for(let i=0;i<pos.length;i+=3){
   floor=min(floor,parent.position.y/size+up.x*pos[i]+up.y*pos[i+1]+up.z*pos[i+2])
  }
  parent.position.y+=size*max(0,-floor-.117);
  for(let i=0;i<pos.length;i+=3){
   const h=parent.position.y/size+up.x*pos[i]+up.y*pos[i+1]+up.z*pos[i+2];
   if(h<.029){
    const push=.001+.028*Math.exp((h-.029)/.028)-h;
    pos[i]+=push*up.x;pos[i+1]+=push*up.y;pos[i+2]+=push*up.z
   }
  }
  geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true;
  shadow.scale.set(size*side,1,size);
  shadow.position.set(parent.position.x*side,.001,parent.position.z+.018);
  function printShade(m,a,b,opacity){
   m.position.set((a.x+b.x)/2,.009,(a.z+b.z)/2);
   m.rotation.order='YXZ';m.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);
   m.material.opacity=opacity
  }
  const heel=vec(-1.35,0,0).applyQuaternion(parent.quaternion);
  printShade(palm,heel,vec(.19,0,0).applyQuaternion(parent.quaternion),.43+.48*hit);
  printShade(wrist,heel,heel.clone().multiplyScalar(1.57),.64*hit);
  for(const a of fingers){
   const near=clamp(1.36-2.25*(size*a.pad.y+parent.position.y));
   printShade(a.shade,a.base,a.pad,.9*near);
   printShade(a.tip,a.pad,a.pad,.98*near)
  }
 }
 return {hide,drop}
}

// Use the same five local finger frames as the spread mesh. Creases stay
// on their knuckles throughout the fall, including when the hand is mirrored.
const restingSkin= `
 float foldAcross(float u, float v, float seed){
  float d=u+.021*v*v+.008*v+.005*sin(4.5*v+seed);
  float seam=crease(d,.011);
  float small=crease(d+.039-.012*v+.005*cos(seed+2.*v),.008);
  float rim=crease(d-.034+.012*v*v+.004*sin(4.*v),.008);
  return taper(v,1.04)*seam+.31*taper(v+.13,.94)*small+.27*taper(v-.24,.91)*rim;
 }
 float restFinger(vec3 p, vec3 root, vec2 axis, float len, float r, bool thumb){
  vec3 q=p-root;
  float u=dot(q.xz,axis);
  float v=dot(q.xz,vec2(-axis.y,axis.x))/r;
  float t=u/len;
  float top=smoothstep(-.026,.105,q.y+.085*t);
  if(abs(v)>1.24 || t<-.21 || t>.88)return 0.;
  float f=(thumb?.38:.72)*foldAcross(u+.036,v,root.z*5.);
  if(thumb){
   f+=.93*foldAcross(u-len*.51,v,.65);
  }else{
   f+=foldAcross(u-len*.46,v,root.z*7.);
   f+=.76*foldAcross(u-len*.75,v*1.13,2.8);
  }
  return f*top;
 }
 vec3 restDetail(vec3 c,vec3 p){
  float f=0.;
  ${openDigits.map(([x,y,z,a,L,r],j)=>`f+=restFinger(p,vec3(${x},${y},${z}),vec2(${Math.cos(a)},${Math.sin(a)}),${L},${r},${j===4});`).join('\n')}
  return c-vec3(.046,.057,.045)*f;
 }`;
// Keep the web rounded while the proximal bones fan apart.
// Local X points along the fingers, -Y out of the palm, Z toward the thumb.
function openWeb(pos,nodes,amount){
 const hump=t=>Math.exp(-t*t);
 for(const {i,w} of nodes){
  const x=pos[i],y=pos[i+1],z=pos[i+2];
  const side=z-(.115+.108*x);
  const pull=hump(side/.185)*ramp(-.086,.339,x)*ramp(.71,.39,x);
  const f=w*amount;
  const height=x-.14*f*pull;
  pos[i]=height;
  pos[i+2]-=.142*f*side*pull;
  // Paired cushions just behind the flexion creases and a shallow central hollow.
  const a=z-.297-.31*height,b=z+.096+.18*height;
  const pads=.093*hump(a/.175)*hump((height-.05+.17*a)/.191)
            +.091*hump(b/.178)*hump((height-.045-.13*b)/.184);
  const hollow=.029*hump((height+.142)/.162)*hump((z-.076)/.188);
  const fan=.032*hump(side/.106)*hump((height-.145)/.146);
  // Round off each metacarpal pad and recess its distal lip at the base fold.
  const lip=.008*(hump(a/.156)*hump((height-.205+.31*a)/.089)
                 +hump(b/.157)*hump((height-.216-.19*b)/.094));
  pos[i+1]+=f*ramp(.038,-.142,y)*(hollow+fan+lip-pads)
 }
}

// Feather the flexion folds at both ends. The narrow lip catches light on
// one edge while the concavity has a warmer shadow. Widen at distance.
const palmGLSL=`
 uniform float spreadPalm;
 varying vec3 handPoint;
 float crease(float d,float width){
  float s=max(width,.64*fwidth(d));
  float a=d/s;
  return min(1.,width/s)*(exp(-a*a)+.23*exp(-a*a*.21)-.43*exp(-pow(abs(a-1.45),2.)));
 }
 float taper(float a,float radius){
  return 1.-smoothstep(.28*radius,radius,abs(a));
 }
 float flexion(vec2 p,vec2 joint,vec2 axis,float width){
  vec2 v=p-joint;
  float u=dot(v,vec2(-axis.y,axis.x));
  float d=dot(v,axis)-.81*u*u+.0025*sin(43.*u);
  float arc=taper(u+.011,.82*width);
  float secondary=taper(u-.028,.65*width);
  return .51*arc*crease(d,.010)+.13*secondary*crease(d+.042-.10*u,.007);
 }
 // Use the unposed phalanx coordinate so each crease stays over its joint
 // through the V gesture, independent of finger length and viewing angle.
 vec3 innerJoint(vec3 c,vec3 rest){
  bool mid=rest.z<.102;
  float a=rest.x-(mid?.067:.095);
  vec2 axis=vec2(${Math.cos(bindPitch).toFixed(7)},-${Math.sin(bindPitch).toFixed(7)});
  float t=dot(vec2(a,rest.y),axis)/(mid?1.057:1.);
  float inner=dot(vec2(a,rest.y),vec2(axis.y,-axis.x));
  float side=rest.z-(mid?-.106:.311);
  bool distal=t>.845;
  float center=distal?1.055:.638;
  float u=side/(distal?.138:.155);
  float d=t-center-.021*u*u+(mid?-.012:.014)*u+.003*sin(4.5*u);
  float gate=smoothstep(.016,.113,inner)*taper(u+.063,.96);
  float fold=crease(d,.01)+.31*taper(u-.11,.77)*crease(d+.046-.013*u,.009);
  fold+=.12*taper(u+.27,.66)*crease(d-.037+.021*u,.007);
  float hollow=exp(-pow(abs(d/.048),2.));
  float blush=exp(-pow(abs(d/.126),2.));
  return c+spreadPalm*gate*(distal?.82:1.)*(blush*vec3(.018,-.003,-.002)
         -hollow*vec3(.013,.012,.01)-fold*vec3(.051,.063,.048));

 }
 // Soft occlusion from the opposing thumb, plus two short folds on
 // the exposed knuckles. Anchor folds to rest space and shadow to contact.
 vec3 palmContact(vec3 c,vec3 p,vec3 rest){
  vec3 tint=vec3(0.);
  if(p.x<.04){
   float z=p.z;
   vec3 a=vec3(-.65,-.423,.101);
   vec3 b=vec3(-.463,-.513,-.23);
   vec3 d=vec3(-.405,-.49,-.485);
   vec3 ba=b-a,db=d-b;
   float t=clamp(dot(p-a,ba)/dot(ba,ba),0.,1.);
   float k=clamp(dot(p-b,db)/dot(db,db),0.,1.);
   float dist=min(length(p-a-ba*t),length(p-b-db*k));
   float occlusion=(1.-smoothstep(.13,.395,dist))*smoothstep(.03,.184,-p.y);
   tint-=vec3(.123,.112,.087)*occlusion*(1.-smoothstep(.313,.43,-p.y)*smoothstep(.48,.60,rest.z));
   float pad=smoothstep(.06,.246,-p.y);
   if(rest.z<-.294){
    float little=smoothstep(.52,.62,-rest.z);
    float u=(rest.z+mix(.495,.702,little))/.145;
    float bend=rest.x+mix(.13,.31,little)-.031*u*u+.016*u;
    float lines=crease(bend,.008)+.47*crease(bend+.038+.009*u,.007);
    tint-=pad*taper(u,1.)*lines*vec3(.044,.054,.042);
    float groove=rest.z+.593+.025*rest.x;
    tint-=vec3(.122,.107,.088)*exp(-pow(abs(groove/.041),2.))*smoothstep(.038,.17,-p.y);
   }
  }
  if(rest.z>.71 && rest.x>-.662 && rest.x<-.37){
   float s=(rest.y+.03)/.17;
   float d=rest.x+.476-.014*s+.017*s*s;
   float lines=crease(d,.008)+.58*crease(d-.037+.014*s,.007)+.38*crease(d+.032,.006);
   tint-=taper(s,1.02)*lines*vec3(.038,.045,.035);
  }
  // The thenar crease bends around the thumb as its pad settles.
  if(p.z>-.01&&p.x<-.06){
   float d=p.x-.19*p.y+.265+.16*p.z+1.56*p.z*p.z;
   float inside=smoothstep(.08,.19,-p.y)*(1.-smoothstep(.303,.43,-p.y));
   tint-=taper(p.z-.207,.184)*inside*vec3(.035,.043,.035)*crease(d,.013);
   tint+=taper(p.z-.247,.164)*inside*exp(-pow(abs((d+.086)/.134),2.))*vec3(.068,.045,.042);
  }
  if(rest.x>.34){
   c=innerJoint(c,rest);
   float u=(rest.x-(rest.z<.102?.067:.095))*.79-rest.y*.613;
   float tip=smoothstep(1.1,1.49,u);
   tint+=vec3(.029,-.011,-.009)*tip;
  }
  return c+spreadPalm*tint;
 }
 vec3 palmarDetail(vec3 c,vec3 p){
  vec2 q=p.xz;
  float x=q.x,z=q.y;
  float h=0.;
  if(x<.38){
   // Separate, slightly bowed folds at the two finger bases.
   h+=.99*flexion(q,vec2(.205,.385),vec2(.949,.316),.166);
   h+=1.07*flexion(q,vec2(.211,-.135),vec2(.985,-.174),.174);
   // Distal transverse crease, a small fork, and the arc at the thumb pad.
   float upper=x+.088-.27*z+.42*z*z+.006*sin(17.*z);
   h+=.63*taper(z+.027,.383)*crease(upper,.009);
   h+=.39*taper(z-.144,.161)*crease(upper-.32*(z-.046),.007);
   float lower=x+.248-.54*z+.23*z*z-.005*sin(21.*z);
   h+=.52*taper(z-.128,.373)*crease(lower,.009);
   h+=.48*taper(z-.327,.207)*crease(x+.365-2.18*(z-.124)*(z-.124),.013);
   h+=.33*taper(z-.231,.123)*crease(lower+.041+.083*z,.006);
  }
  float mask=smoothstep(.036,.154,-p.y)*(1.-smoothstep(.29,.39,-p.y));
  mask*=smoothstep(-.375,-.26,x)*smoothstep(-.548,-.42,z);
  float base=smoothstep(.025,.155,x);
  return c-spreadPalm*mask*h*(1.+.17*base)*vec3(.091,.106,.084);
 }`;

// The web and the two knuckle pads share one surface. Diffuse their
// displacements across the triangle fan, including both sides of the web.
function knuckles(model){
 const {pos,normal,bind}=model;
 const patch=new Map();
 for(let i=0;i<pos.length;i+=3){
  const x=bind[i],y=bind[i+1],z=bind[i+2];
  const w=ramp(-.391,-.088,x)*ramp(.673,.334,x)*ramp(.55,.45,z)*ramp(-.385,-.266,z)*ramp(-.53,-.22,y);
  if(w>0)patch.set(i,{i,w,ring:[],next:vec(),norm:vec()})
 }
 for(let k=0;k<indexes.length;k+=3)for(let a=0;a<3;a++){
  const v=patch.get(3*indexes[k+a]);
  if(v)v.ring.push(3*indexes[k+(a+1)%3],3*indexes[k+(a+2)%3])
 }
 const nodes=Array.from(patch.values());
 const u=vec(),v=vec(),o=vec();
 return spread=>{
  for(let pass=0;pass<6;pass++){
   for(const {i,ring,next} of nodes){
    next.set(0,0,0);
    for(let k=0;k<ring.length;k+=2){
     const j=ring[k];
     next.x+=pos[j];next.y+=pos[j+1];next.z+=pos[j+2]
    }
    next.multiplyScalar(2/ring.length)
   }
   for(const {i,w,next} of nodes){
    const a=w*.52;
    pos[i]+=a*(next.x-pos[i]);pos[i+1]+=a*(next.y-pos[i+1]);pos[i+2]+=a*(next.z-pos[i+2])
   }
  }
  if(spread>0)openWeb(pos,nodes,spread);
  // Re-light from the moving surface instead of the closed hand normals.
  for(const {i,ring,w,norm} of nodes){
   o.fromArray(pos,i);norm.set(0,0,0);
   for(let k=0;k<ring.length;k+=2){
    u.fromArray(pos,ring[k]).sub(o);v.fromArray(pos,ring[k+1]).sub(o);
    norm.add(u.cross(v))
   }
   norm.normalize();
   const a=.79*w;
   normal[i]+=a*(norm.x-normal[i]);normal[i+1]+=a*(norm.y-normal[i+1]);normal[i+2]+=a*(norm.z-normal[i+2])
  }
 }
}
// Joint angles follow the final pose, including crossed guards and prop poses.
// A zero angle is a straight phalanx. Normalise over the useful flexion range.
function jointFlex(bones,out,axes,j){
 const a=bones[0].axis,b=bones[1].axis,c=bones[2].axis;
 const invLength=1/Math.max(b.length(),1e-6);
 axes[2*j].copy(a).normalize().addScaledVector(b,invLength).normalize();
 axes[2*j+1].copy(c).normalize().addScaledVector(b,invLength).normalize();
 out.set(ramp(.06,1.54,a.angleTo(forwardAxis)),
         ramp(.055,1.55,a.angleTo(b)),ramp(.045,1.08,b.angleTo(c)))
}
const forwardAxis=vec(1,0,0);

// Use the untouched bind coordinates, before the UV remapping of the tape.
// Displacing the skinned surface keeps the knuckles attached to each digit.
const backVertex=`
 attribute vec3 skinRest;
 varying vec3 tissue;
 uniform vec3 bend[3];
 uniform vec3 jointAxis[6];
 uniform float spreadPalm;
 float hill(float a){return exp(-a*a);}
 // Each lobe contributes its height and the two derivatives in the back plane.
 vec3 lobe(float x,float z,float a,float b,float height){
  float h=height*hill(x/a)*hill(z/b);
  return vec3(h,-2.*h*x/(a*a),-2.*h*z/(b*b));
 }
 vec3 ray(vec3 p,float base,float endZ,float size,float tension){
  float x=p.x-base;
  float z=p.z-endZ*(1.+.39*min(0.,x));
  vec3 crest=lobe(x+.046,z-.019,.186,.17,.052+.031*tension);
  vec3 line=lobe(x+.542,z+.011,.358,.077,.017);
  vec3 shoulder=lobe(x+.315,z+.008,.416,.156,.014);
  vec3 r=size*(crest+line+shoulder);
  r.y-=endZ*.39*(line.z+shoulder.z);
  return r;
 }
 vec2 ridge(float d,float radius,float height){
  float h=height*hill(d/radius);
  return vec2(h,-2.*d*h/(radius*radius));
 }
 // Tilt each normal along the moving joint bisector. Smooth gradients
 // remain stable even on the compressed inside of a tightly flexed finger.
 void shapeSkin(vec3 p,inout vec3 pt,inout vec3 n){
  float x=p.x,y=p.y,z=p.z;
  float h=0.;
  vec3 slope=vec3(0.);
  if(x> -1.36 && x<.48 && y>-.046){
   float top=smoothstep(-.046,.224,y);
   vec3 b=top*(ray(p,.078,.332,1.,bend[0].x)+ray(p,.054,-.107,1.,bend[1].x)
      +ray(p,-.083,-.45,.82,.6)+ray(p,-.248,-.715,.61,.7));
   b*=1.-spreadPalm;
   h=b.x;
   slope=vec3(b.y,0.,b.z);
  }
  if(x>.22){
   bool mid=z<.102;
   int k=mid?2:0;
   vec3 f=mid?bend[1]:bend[0];
   float t=(${Math.cos(bindPitch).toFixed(7)}*(x-(mid?.067:.095))-${Math.sin(bindPitch).toFixed(7)}*y)/(mid?1.057:1.);
   float mask=smoothstep(.22,.37,x);
   // Broader lateral condyles and soft pads on each side of the inside fold.
   float inner=-${Math.sin(bindPitch).toFixed(7)}*(x-(mid?.067:.095))-${Math.cos(bindPitch).toFixed(7)}*y;
   // Widen the sides of the knuckle more than the front. Offset each
   // condyle slightly along the shaft so the highlight never forms a ring.
   float side=(z-(mid?-.106:.311))*(mid?-1.:1.);
   float lateral=smoothstep(.024,.16,abs(side));
   float palm=smoothstep(-.02,.131,inner);
   float flex=smoothstep(.0,.92,f.y);
   float at=t+.14*side;
   vec2 m=ridge(at-.626,.158,.014+.021*lateral+.005*flex)
         +ridge(at-.382,.153,-.009);
   vec2 d=ridge(t-.1*side-1.042,.13,.009+.014*lateral+.003*f.z)
         +ridge(t-.849,.146,-.008);
   // Broad pads carry the palm contour through the fold, even when extended.
   m+=palm*(ridge(at-.615,.123,-.017)+ridge(t-.773,.155,.017)+ridge(t-.409,.164,.016));
   d+=palm*(ridge(t-1.055,.118,-.013)+ridge(t-1.20,.143,.014)+ridge(t-.918,.118,.011));
   m*=mask;d*=mask;
   h+=m.x+d.x;
   slope+=jointAxis[k]*m.y+jointAxis[k+1]*d.y;
  }else if(z>.56){
   float mask=smoothstep(.56,.72,z)*(1.-.45*spreadPalm);
   vec2 m=mask*ridge(x+.474,.137,.02+.007*bend[2].z);
   vec2 d=mask*ridge(x+.705,.129,.016);
   h+=m.x+d.x;
   slope+=jointAxis[5]*m.y+jointAxis[4]*d.y;
  }
  pt+=n*h;
  n=normalize(n-1.03*(slope-n*dot(slope,n)));
 }`;
const backFragment=`
 varying vec3 tissue;
 uniform vec3 bend[3];
 // Short, slightly staggered curved folds that taper into the side of the joint.
 float pleat(float d,float s,float flex,float width){
  float c=d+.022*s+.023*s*s+.004*sin(5.7*s);
  float w=.009+.002*flex;
  float a=crease(c,w);
  float b=crease(c-.032+.012*s*s+.004*s,w*.77);
  float e=crease(c+.033-.008*s*s+.004*sin(4.*s),w*.81);
  return (.44+.56*flex)*taper(s,width)*(a+.44*b*taper(s+.23,1.28)+.33*e*taper(s-.19,1.17));
 }
 vec3 dorsalDetail(vec3 color){
  vec3 p=tissue;
  float x=p.x,y=p.y,z=p.z;
  float line=0.;
  float blush=0.;
  if(x>.226){
   bool mid=z<.102;
   vec3 f=mid?bend[1]:bend[0];
   float a=x-(mid?.067:.095);
   float t=(a*${Math.cos(bindPitch).toFixed(7)}-y*${Math.sin(bindPitch).toFixed(7)})/(mid?1.057:1.);
   float side=a*${Math.sin(bindPitch).toFixed(7)}+y*${Math.cos(bindPitch).toFixed(7)};
   float lateral=z-(mid?-.106:.311);
   // The fine dorsal wrinkles wrap onto the sides, the inner pair is shorter.
   float arc=atan(lateral,side);
   float s=arc/1.57;
   float inner=abs(arc)-3.14159;
   if(abs(t-.638)<.134 || abs(t-1.055)<.134){
    bool distal=t>.83;
    float u=distal?t-1.055:t-.638;
    float r=distal?f.z:f.y;
    line=pleat(u,s,r,1.06)+.48*pleat(u,inner*.77,r,.76);
    blush=exp(-110.*u*u)*(.57+.43*r);
   }
  }else if(z>.552){
   float a=(y+.03)/.179;
   line=.75*pleat(x+.476,a,bend[2].z,1.04)+.48*pleat(x+.693,a,bend[2].y,.94);
   line*=smoothstep(.554,.734,z);
   blush=.57*exp(-75.*(x+.474)*(x+.474));
  }
  if(y>.009 && x>-1.04 && x<.304 && z<.552){
   bool index=z>.103;
   float base=index?.095:(z>-.275?.067:(z>-.59?-.072:-.249));
   float center=index?.311:(z>-.275?-.106:(z>-.59?-.448:-.725));
   float u=x-base+.032;
   float v=(z-center)/.221;
   float f=index?bend[0].x:bend[1].x;
   float top=smoothstep(.009,.185,y);
   float mask=top*taper(v,1.);
   // Thin highlights over the extensor tendons, fading toward the cuff.
   float path=(z-center*(1.+.39*min(0.,u))+.017)*9.;
   float ridgeLight=exp(-path*path)-.49*exp(-.41*(path-1.46)*(path-1.46));
   float highlight=smoothstep(-.99,-.81,x)*top*exp(-6.*(u+.523)*(u+.523))*ridgeLight;
   color+=highlight*(1.-spreadPalm)*vec3(.028,.027,.018);
   float c=u+.045*v*v+.016*v+.006*sin(5.*v);
   line+=mask*(.53+.43*f)*(crease(c,.01)+.57*crease(c+.045-.019*v,.008)+.44*crease(c-.04,.009));
   blush+=mask*1.11*exp(-39.*u*u);
  }
  return color+(1.-spreadPalm)*(vec3(.024,-.015,-.016)*blush-vec3(.047,.057,.046)*line);
 }`;
// Shade the nail bed on the skinned surface, in each digit's rest frame.
// Its cuticle, narrow side walls and free edge follow the pad even on bends.
const nailGLSL=`
 vec3 nailBed(vec3 color,vec3 p,vec3 n,vec3 view){
  float t,u,depth,halfWidth,halfLength;
  if(p.z>.693&&p.x>-.44){
   vec2 r=p.yz-vec2(-.03,.728);
   t=p.x+.864-.605;
   u=dot(r,vec2(.974,-.226));
   depth=dot(r,vec2(.226,.974));
   halfWidth=.106;halfLength=.103;
  }else if(p.x>.84){
   bool middle=p.z<.102;
   vec2 d=p.xy-vec2(middle?.067:.095,0.);
   t=dot(d,vec2(.789992,-.613117))/(middle?1.057:1.)-1.335;
   vec2 r=vec2(dot(d,vec2(.613117,.789992)),p.z-(middle?-.106:.311));
   vec2 axis=middle?vec2(.981,.196):vec2(.950,.312);
   u=dot(r,vec2(-axis.y,axis.x));
   depth=dot(r,axis);
   halfWidth=middle?.090:.087;halfLength=.113;
  }else return color;
  if(depth<.024||abs(t)>.16)return color;
  float x=u/(halfWidth*(1.+.31*t));
  float y=(t+.016*x*x)/halfLength;
  vec2 q=abs(vec2(x,y));
  float d=pow(pow(q.x,2.75)+pow(q.y,2.75),.36364)-1.;
  float aa=clamp(.72*fwidth(d),.04,.35);
  float coat=1.-smoothstep(-aa,aa,d);
  float groove=exp(-72.*(d-.05)*(d-.05));
  float cuticle=exp(-95.*(d-.17)*(d-.17));
  color+=cuticle*vec3(.031,.024,.016)-groove*vec3(.079,.068,.046);
  vec3 pink=color*vec3(.82,.66,.71)+vec3(.18,.26,.255);
  float moon=1.-smoothstep(-.86,-.74,y+.46*x*x);
  float edge=smoothstep(.76-aa,.84+aa,y-.17*x*x);
  pink=mix(pink,vec3(1.,.93,.83),.28*moon+.71*edge);
  pink+=vec3(.062,.056,.05)*exp(-12.*(x+.32)*(x+.32))*(1.-y*y);
  float sheen=pow(max(dot(n,normalize(view+vec3(-.52,.8,.52))),0.),43.);
  pink+=vec3(.22,.22,.19)*sheen;
  return mix(color,pink,coat);
 }`;
