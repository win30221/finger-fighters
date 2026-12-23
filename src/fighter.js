// Written in the hand's neutral frame. One continuous mesh spans the palm,
// tucked ring and little fingers, extended index and middle, and thumb.
const colors=[0xff3b34,0x168bff],accent=[0xff7d37,0x3aeaff];
const bytes=Uint8Array.from(atob(packed),x=>x.charCodeAt(0));
const bind=new Int16Array(bytes.buffer,0,count*8),indexes=new Uint16Array(bytes.buffer,count*16);
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const ramp=(a,b,v)=>smooth((v-a)/(b-a));
function complexion(i,nail=false,grounded=false){
 const moving=!nail&&!grounded;
 return new T.ShaderMaterial({
  uniforms:{jointAxis:{value:Array.from({length:6},()=>vec())},bend:{value:[vec(),vec(),vec()]},spreadPalm:{value:0},tan:{value:i?.28:0},hit:{value:0},isNail:{value:nail?1:0}},
  vertexShader:`
   ${moving?backVertex:grounded?"attribute vec3 skinRest;":""}
   varying vec3 handPoint;
   attribute vec2 detail;
   attribute vec3 neutral;
   varying float above;varying vec3 norm,eye,coord;varying vec2 tone;
   void main(){
    vec3 surfacePoint=position,skinN=normal;tone=detail;
    ${moving?'tissue=skinRest;shapeSkin(tissue,surfacePoint,skinN);':''}
    vec4 mv=modelViewMatrix*vec4(surfacePoint,1.);
    handPoint=${grounded?"skinRest":"position"};
    above=(modelMatrix*vec4(position,1.)).y;eye=-mv.xyz;coord=neutral;norm=normalMatrix*skinN;
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   ${palmGLSL}
   ${moving?backFragment+nailGLSL:grounded?restingSkin:""}
   varying float above;varying vec3 norm,eye,coord;varying vec2 tone;
   uniform mat3 normalMatrix;
   uniform float tan,hit,isNail;
   float noise(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+31.32);return fract((p.x+p.y)*p.z);
   }
   void main(){
    vec3 n=normalize(norm),v=normalize(eye);
    vec2 shading=tone;
    // The web folds back across the heel. Shade both surfaces against the
    // same rounded thenar pad where they meet, fading to the digit normal.
    ${moving?`
    if(spreadPalm>0. && handPoint.x<-.1){
     vec3 p=handPoint;
     float pad=smoothstep(-.19,-.016,p.z)*(1.-smoothstep(.445,.56,p.z));
     pad*=smoothstep(-.92,-.72,p.x)*(1.-smoothstep(-.32,-.1,p.x));
     pad*=smoothstep(-.19,-.062,-p.y)*(1.-smoothstep(.29,.46,-p.y));
     float u=p.x-.19*p.y+.312+.18*p.z+1.51*p.z*p.z;
     float edge=smoothstep(.311,.51,p.z);
     float slope=.24*exp(-pow(abs((u+.09)/.132),2.));
     vec3 side=normalize(vec3(.072+slope,-1.,slope*(.56+1.9*p.z)-.06+edge*.78));
     n=normalize(mix(n,normalize(normalMatrix*side),spreadPalm*pad));
     shading=mix(tone,vec2(.16+.168*edge,.032),spreadPalm*pad);
    }`:''}
    vec3 l=normalize(vec3(-.35,.86,.5));
    float diffuse=dot(n,l);
    float light=smoothstep(-.73,1.,diffuse);
    vec3 albedo=mix(vec3(.935,.631,.453),vec3(1.,.735,.58),tan);
    vec3 color=mix(vec3(.46,.211,.177),albedo,light);
    color+=vec3(.092,.096,.112)*max(n.z,0.);
    color+=.18*vec3(.7,.74,1.)*max(-n.y,0.);
    color+=vec3(.058,-.032,-.014)*shading.y;
    float rim=pow(1.-clamp(dot(n,v),0.,1.),2.);
    color+=vec3(.115,.054,.041)*rim;
    color+=vec3(.2,.24,.3)*pow(max(dot(n,normalize(vec3(.46,.73,-.61))),0.),3.);
    float spec=pow(max(dot(n,normalize(l+v)),0.),25.);
    color+=spec*vec3(.115,.109,.105);
    color*=1.-.46*shading.x*(1.-isNail);
    color+=.015*(noise(floor(coord*170.))-.5);
    ${moving?"if(spreadPalm<1.&&tissue.x>-.99)color=dorsalDetail(color);":""}
    ${grounded?"color=restDetail(color,handPoint);":""}
    if(isNail>.5){
     float edge=smoothstep(.81,.87,tone.y);
     float base=1.-smoothstep(.07,.20,tone.y);
     color=mix(color*.67+vec3(.32,.25,.246),vec3(.99,.925,.866),.22*base+.76*edge);
     color-=.08*smoothstep(.78,1.,abs(tone.x));
     color+=.072*spec;
    }
    if(isNail<.5 && coord.z>.111 && coord.x>-.135 && coord.z<.49 && coord.y<-.34){
      float d=abs(coord.y+.855+.044*(coord.x-.095));
      float band=1.-smoothstep(.069,.083,d);
      vec3 tape=mix(vec3(1.,.966,.92),tan>.1?vec3(.06,.48,1.):vec3(.97,.116,.085),1.-smoothstep(.017,.032,d));
      color=mix(color,tape*(.48+.54*light+.042*noise(floor(coord*220.))),band);
    }
    if(spreadPalm>0.)color=palmarDetail(color,handPoint);
    ${moving?"if(spreadPalm>0.)color=palmContact(color,handPoint,tissue);":""}
    ${moving?"color=nailBed(color,tissue,n,v);":""}
    color=mix(color,vec3(1.,.335,.21),hit*.48);
    ${grounded?'color*=mix(vec3(.48,.35,.33),vec3(1.),smoothstep(.0,.136,above));':''}
    gl_FragColor=vec4(color,1.);
   }`
 })
}
function setAttrs(g,positions,normals,detail){
 g.setAttribute('position',new T.BufferAttribute(positions,3));
 g.setAttribute('skinRest',new T.BufferAttribute(positions.slice(),3));
 g.setAttribute('neutral',new T.BufferAttribute(positions.slice(),3));
 g.setAttribute('normal',new T.BufferAttribute(normals,3));
 g.setAttribute('detail',new T.BufferAttribute(detail,2));
}
function renderNail(parent,mat,j,radius=0){
 const geo=new T.BufferGeometry(),pos=[],uv=[],idx=[];
 // A thin, curved plate with rounded corners and a pale free edge.
 for(let k=0;k<=12;k++){
  const t=k/12;
  for(let a=0;a<=14;a++){
   const u=(a-7)/7;
   const width=(.101-.015*(1-t))*(.86+.14*sqrt(1-(2*t-1)**4));
   const y=(t-.5)*.214+(1-2*t)*.034*u*u;
   pos.push(u*width,y,.009-.042*u*u-.017*(2*t-1)**2);
   uv.push(u,t);
   if(k&&a){const b=k*15+a;idx.push(b-16,b-15,b,b-16,b,b-1)}
  }
 }
 setAttrs(geo,new Float32Array(pos),new Float32Array(pos.length),new Float32Array(uv));geo.setIndex(idx);geo.computeVertexNormals();
 const nail=mesh(parent,geo,mat);
 if(radius)nail.scale.set(radius/.147,radius/.141,radius/.141)
 function pose(origin,axis,up,opposition){
  const across=axis.clone().cross(up).normalize();
  const n=across.clone().cross(axis).normalize();
  nail.position.copy(origin).addScaledVector(axis,j===2?-.059:-.061).addScaledVector(n,radius?radius*.991:j===2?.16+.004*opposition:.141);
  nail.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across,axis,n));
  if(!radius&&j===2)nail.scale.set(1.146,1.02,1.12)
 }
 return pose
}
// Inverse kinematics, with the last joint flexing proportionally to the
// middle one. The position of the pad, not its rotation, controls contact.
function solve(hip,tip,lengths,flex,sign=1){
 const dx=tip.x-hip.x,dy=tip.y-hip.y;
 const [a,b,c]=lengths;
 const distance=Math.hypot(dx,dy);
 const angle=Math.atan2(dx,-dy);
 let curl=flex*clamp((a+b+c-distance)/.19);
 const compound=Math.hypot(b+c*cos(curl),c*sin(curl));
 const twist=Math.atan2(c*sin(curl),b+c*cos(curl));
 const len=clamp(distance,abs(a-compound)+.001,a+compound-.0001);
 const alpha=Math.acos(clamp((len*len+a*a-compound*compound)/(2*len*a),-1,1));
 const beta=Math.acos(clamp((len*len+compound*compound-a*a)/(2*len*compound),-1,1));
 const angles=[angle+sign*alpha,angle-sign*(beta-twist),angle-sign*(beta+curl-twist)];
 const pts=[hip];let acc=0;
 for(let j=0;j<3;j++){
   const l=lengths[j],u=angles[j];acc+=l;
   const v=pts[j].clone();v.x+=sin(u)*l*distance/len;v.y-=cos(u)*l*distance/len;v.z=mix(hip.z,tip.z,acc/(a+b+c));pts.push(v)
 }
 return pts
}
const oppositionOrigin=vec(-.864,-.03,.728),oppositionOffset=vec(.179,-.352,-.71);
function thumbWeight(x,z){
 const outer=ramp(-.61,-.35,x);
 return ramp(.512+.038*outer,.568-.001*outer,z)
}
function webWeight(x,y,z){
 return ramp(.066,.18,y)*ramp(.705,.55,z)*ramp(-.24,-.46,x)
}
const restX=cos(bindPitch),restY=sin(bindPitch);
function makeDigit(j,model){
 const isThumb=j===2,scale=j===1?1.057:1;
 const hip=isThumb?oppositionOrigin:vec(j?.067:.095,0,j?-.106:.311);
 const lengths=isThumb?[.187,.203,.282]:[.638*scale,.417*scale,.349*scale];
 const reachLengths=lengths.map(length=>length*(isThumb?thumbRatio:digitRatio));
 const bones=[0,1,2].map(()=>({side:vec(),axis:vec(),up:vec(),pivot:vec()}));

 const verts=[];
 const axisPos=[0,lengths[0],lengths[0]+lengths[1]];
 for(let k=0;k<count;k++){
  const i=k*3;
  const x=model.bind[i],y=model.bind[i+1],z=model.bind[i+2];
  const t=isThumb?x-hip.x:restX*(x-hip.x)-restY*y;
  const r=isThumb?-y+hip.y:restY*(x-hip.x)+restX*y;
  let w;
  if(isThumb)w=ramp(-.223,.181,t)*thumbWeight(x,z);
  else{
   if((z<.102)!==!!j)continue;
   w=ramp(-.24,.275,t)*ramp(-.164,.025,x)*ramp(.551,.498,z)*ramp(-.325,-.277,z);
   if(t>.25&&w>.58){
    const uv=model.uv;
    uv[i]=hip.x+r;uv[i+1]=-t
   }
  }
  if(w<.0001)continue;
  const gap=isThumb?.117:.151;
  const b0=ramp(axisPos[1]-gap,axisPos[1]+gap,t),b1=ramp(axisPos[2]-gap,axisPos[2]+gap,t);
  verts.push({i,t,web:isThumb?webWeight(x,y,z):0,u:isThumb?-r:r,l:z-hip.z,w,blend:[(1-b0)*w,(b0-b1)*w,b1*w],nx:isThumb?model.baseN[i+1]:restY*model.baseN[i]+restX*model.baseN[i+1],ny:isThumb?model.baseN[i]:restX*model.baseN[i]-restY*model.baseN[i+1],nz:model.baseN[i+2]})
 }
 function pose(tip,curl,roll,crossed,guard,oppose=0){
  const pts=isThumb?[hip.clone().addScaledVector(oppositionOffset,oppose)]:solve(hip,tip,reachLengths,curl,1);
  if(isThumb){
   // Swing each segment around its parent. Never stretch the distal
   // phalanx to reach an item or turn the last joint back on itself.
   for(let k=0;k<3;k++){
    const [down,depth]=tip[k],c=cos(depth);
    const dir=vec(c*cos(down),-c*sin(down),sin(depth));
    pts.push(pts[k].clone().addScaledVector(dir,reachLengths[k]))
   }
  }
  // Use an explicit contact pose for stopped palm strikes.
  if(crossed?.curlArc&&guard>0&&guard<1){
   // Interpolate each knuckle angle instead of shortening a folded digit.
   const start=pts.map(v=>v.clone());
   let prev=0;
   for(let k=0;k<3;k++){
    const d=start[k+1].clone().sub(start[k]);
    const goal=crossed[k].clone().sub(k?crossed[k-1]:hip);
    let pitch=Math.atan2(-d.y,d.x);
    pitch+=tau*Math.round((prev-pitch)/tau);prev=pitch;
    let to=Math.atan2(-goal.y,goal.x);
    if(to< -PI*.5)to+=tau;
    const a=mix(pitch,to,guard),z=mix(d.z,goal.z,guard);
    const len=mix(d.length(),goal.length(),guard);
    const radius=Math.sqrt(max(0,len*len-z*z));
    pts[k+1].copy(pts[k]).add(vec(cos(a)*radius,-sin(a)*radius,z))
   }
  }else if(crossed)for(let k=1;k<=3;k++)pts[k].lerp(crossed[k-1],guard);
  for(let b=0;b<3;b++){
   const bone=bones[b];
   bone.pivot.copy(pts[b]);bone.axis.subVectors(pts[b+1],pts[b]);
   const dir=bone.axis.clone().normalize();
   bone.axis.multiplyScalar(1/lengths[b]);
   const s=bone.side;
   s.set(0,0,1);
   if(oppose)s.lerp(vec(-.34,-1,.05),oppose);
   s.cross(dir).normalize();
   s.applyAxisAngle(dir,roll*(b+1)/3);
   bone.up.crossVectors(dir,s).normalize();
   bone.pivot.addScaledVector(bone.axis,-axisPos[b])
  }
  jointFlex(bones,model.flex[j],model.jointAxis,j);
  const p=model.pos,n=model.normal;
  for(const d of verts){
   const {i,w,blend,t,u,l,nx,ny,nz}=d;
   let px=0,py=0,pz=0,vx=0,vy=0,vz=0;
   for(let b=0;b<3;b++){
    const k=blend[b];if(!k)continue;
    const {axis:a,side:s,up:z,pivot:o}=bones[b];
    px+=k*(o.x+a.x*t+s.x*u+z.x*l);
    py+=k*(o.y+a.y*t+s.y*u+z.y*l);
    pz+=k*(o.z+a.z*t+s.z*u+z.z*l);
    vx+=k*(a.x*ny+s.x*nx+z.x*nz);
    vy+=k*(a.y*ny+s.y*nx+z.y*nz);
    vz+=k*(a.z*ny+s.z*nx+z.z*nz);
   }
   // The thenar web shares the outer rim with the proximal joint.
   // Leave its dorsal edge on the palm when the thumb folds across it.
   const retain=oppose*d.web;
   if(retain){
    px+=retain*(model.bind[i]*w-px);py+=retain*(model.bind[i+1]*w-py);pz+=retain*(model.bind[i+2]*w-pz);
    vx+=retain*(model.baseN[i]*w-vx);vy+=retain*(model.baseN[i+1]*w-vy);vz+=retain*(model.baseN[i+2]*w-vz)
   }
   p[i]=model.bind[i]*(1-w)+px;p[i+1]=model.bind[i+1]*(1-w)+py;p[i+2]=model.bind[i+2]*(1-w)+pz;
   n[i]=model.baseN[i]*(1-w)+vx;n[i+1]=model.baseN[i+1]*(1-w)+vy;n[i+2]=model.baseN[i+2]*(1-w)+vz;
  }
  return pts
 }
 return pose
}
// Let the tucked fingers close against the back of the prop. Their
// metacarpals stay put; the pads turn toward the thumb as it closes.
function counterGrip(model){
 const {bind,pos,normal,baseN}=model,patch=[];
 const angle=.58,c=cos(angle),s=sin(angle);
 for(let i=0;i<bind.length;i+=3){
  const x=bind[i],y=bind[i+1],z=bind[i+2];
  const w=ramp(-.135,-.48,x)*ramp(-.078,-.248,y)*ramp(-.10,-.264,z);
  if(!w)continue;
  const dx=x+.12,dz=z+.47;
  const nx=baseN[i],nz=baseN[i+2];
  patch.push({i,w,x:(c-1)*dx+s*dz-.276,y:-.268,z:-s*dx+(c-1)*dz+.101,
             nx:(c-1)*nx+s*nz,nz:-s*nx+(c-1)*nz})
 }
 return (strength,k)=>{
  // Let the last two digits cup the bead more deeply than the thin pencil.
  const lift=k==='pencil'?.107:k==='banana'?.053:k==='eraser'?.04:0;
  const depth=k==='pencil'?.104:k==='banana'?.097:k==='plane'?.06:0;
  for(const d of patch){
   const i=d.i,f=d.w*strength;
   pos[i]=bind[i]+d.x*f;pos[i+1]=bind[i+1]+(d.y+lift)*f;pos[i+2]=bind[i+2]+(d.z+depth)*f;
   normal[i]=baseN[i]+d.nx*f;normal[i+2]=baseN[i+2]+d.nz*f
  }
 }
}
function surface(parent,mat,i){
 const geo=new T.BufferGeometry(),pos=new Float32Array(count*3),normal=new Float32Array(count*3),details=new Float32Array(count*2);
 for(let q=0;q<count;q++){
  for(let k=0;k<3;k++){
   pos[q*3+k]=bind[q*8+k]/10000;
   normal[q*3+k]=bind[q*8+3+k]/32000;
  }
  details[q*2]=bind[q*8+6]/30000;details[q*2+1]=bind[q*8+7]/30000
 }
 setAttrs(geo,pos,normal,details);geo.setIndex(new T.BufferAttribute(indexes,1));
 mesh(parent,geo,mat).frustumCulled=false;
 const model={bind:pos.slice(),baseN:normal.slice(),pos,normal,uv:geo.attributes.neutral.array};
 model.flex=mat.uniforms.bend.value;
 model.jointAxis=mat.uniforms.jointAxis.value;
 const join=knuckles(model);
 const digits=[0,1,2].map(j=>makeDigit(j,model));
 // Blend the wrist into the forearm while the palm turns upwards.
 const wristVerts=[];
 for(let i=0;i<pos.length;i+=3)if(pos[i]<-.84)wristVerts.push([i,ramp(-.84,-1.38,pos[i])*(1-ramp(.365,.607,pos[i+2]))]);
 // The mound of the thumb rolls around the heel of the palm. Follow
 // the shaft at the thumb joint, tapering the motion into the palm.
 const mound=[],contactShade=[];
 const pivot=oppositionOrigin;
 const rest=pivot.clone().add(oppositionOffset);
 const turn=new T.Quaternion().setFromEuler(new T.Euler(1.84,-.014,.365,'ZXY'));
 for(let i=0;i<pos.length;i+=3){
  const v=vec().fromArray(pos,i),{x,y,z}=v;
  // The thumb casts a narrow contact shadow over the two folded fingers.
  if(z<-.20 && x<0 && y<-.06){
   const t=clamp((-.24-z)/.32);
   const gap=Math.hypot(x+.45-.05*t,y+.573-.08*t,z+.24+.32*t);
   const shade=ramp(.365,.135,gap);
   if(shade>0)contactShade.push({i:i/3*2,base:details[i/3*2],shade})
  }
  const weight=ramp(.15,.66,z)*ramp(-1.38,-.974,x)*ramp(.34,.031,y)*ramp(-.292,-.69,x);
  const shaft=ramp(-.223,.181,x-pivot.x)*thumbWeight(x,z)*(1-webWeight(x,y,z));
  const w=weight*(1-shaft);
  if(w<.0001)continue;
  const d=v.clone().sub(pivot).applyQuaternion(turn).add(rest).sub(v);
  const pad=ramp(-1.31,-1.04,x)*ramp(-.68,-1,x);
  d.z+=pad*.124;
  d.y-=pad*.085;
  const n=vec().fromArray(normal,i);
  const dn=n.clone().applyQuaternion(turn).sub(n);
  mound.push({i,w,d,dn})
 }
 // Relax the web of skin between the palm and thumb as the joint turns.
 const fan=new Map();
 for(let i=0;i<pos.length;i+=3){
  const x=pos[i],y=pos[i+1],z=pos[i+2];
  const w=ramp(-1.39,-1.05,x)*ramp(.38,.11,y)*ramp(.15,.438,z)*ramp(-.423,-.631,x);
  if(w>0)fan.set(i,{i,w,near:[],p:vec(),n:vec()})
 }
 for(let i=0;i<indexes.length;i+=3)for(let a=0;a<3;a++){
  fan.get(3*indexes[i+a])?.near.push(3*indexes[i+(a+1)%3])
 }
 const web=[...fan.values()];
 const padContact=[];
 for(let i=0;i<pos.length;i+=3){
  const x=pos[i],y=pos[i+1],z=pos[i+2];
  const w=-.078*ramp(-.094,-.493,x)*ramp(-.88,-.61,x)*ramp(.11,-.102,y)*ramp(.043,.35,z)*ramp(.59,.475,z);
  if(w<0)padContact.push({i,w})
 }
 function relax(close){
  for(let pass=0;pass<11;pass++){
   for(const v of web){
    const {near,p,n}=v;
    p.set(0,0,0);n.set(0,0,0);
    for(const i of near){
     p.x+=pos[i];p.y+=pos[i+1];p.z+=pos[i+2];
     n.x+=normal[i];n.y+=normal[i+1];n.z+=normal[i+2]
    }
    p.multiplyScalar(1/near.length);n.normalize()
   }
   for(const {i,w,p,n} of web){
    const f=.59*w*close;
    pos[i]+=f*(p.x-pos[i]);pos[i+1]+=f*(p.y-pos[i+1]);pos[i+2]+=f*(p.z-pos[i+2]);
    normal[i]+=f*(n.x-normal[i]);normal[i+1]+=f*(n.y-normal[i+1]);normal[i+2]+=f*(n.z-normal[i+2])
   }
  }
 }
 let shadow=0;
 function pressShadow(amount){
  if(shadow===amount)return;
  for(const {i,base,shade} of contactShade)details[i]=base+shade*.98*amount;
  geo.attributes.detail.needsUpdate=true;shadow=amount
 }
 let changed=false;
 function restore(){
  if(changed){pos.set(model.bind);normal.set(model.baseN);changed=false}
 }
 function bend(arm,close){
  changed=true;
  const d=vec(),n=vec();
  for(const {i,w,d:offset,dn} of mound){
   const f=w*close;
   pos[i]+=offset.x*f;pos[i+1]+=offset.y*f;pos[i+2]+=offset.z*f;
   normal[i]+=dn.x*f;normal[i+1]+=dn.y*f;normal[i+2]+=dn.z*f
  }
  for(const [i,w] of wristVerts){
   d.fromArray(pos,i).applyQuaternion(arm.quaternion).add(arm.position);
   n.fromArray(normal,i).applyQuaternion(arm.quaternion);
   pos[i]+=w*(d.x-pos[i]);pos[i+1]+=w*(d.y-pos[i+1]);pos[i+2]+=w*(d.z-pos[i+2]);
   normal[i]+=w*(n.x-normal[i]);normal[i+1]+=w*(n.y-normal[i+1]);normal[i+2]+=w*(n.z-normal[i+2])
  }
  if(close){
   // Fill the thenar mound on the inside of the rolling thumb.
   for(const {i,w} of padContact){
    pos[i+1]+=w*close;
    pos[i+2]-=w*close*.12;
    normal[i]-=w*close*2.3
   }
   relax(close)
  }
  pressShadow(ramp(.84,1,close));
 }
 return {digits,bend,restore,pressShadow,support:counterGrip(model),finish:(spread=0)=>{mat.uniforms.spreadPalm.value=spread;join(spread);changed=true;geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true}}
}
function forearm(parent,mat){
 const geo=new T.BufferGeometry(),pos=[],idx=[],uv=[];
 const rows=[[-16,.92,.79,.98],[-6.5,.47,.69,.76],[-4.3,.32,.596,.69],[-3.43,.245,.525,.619],[-2.78,.221,.435,.568],[-2.25,.198,.39,.535],[-2.02,.19,.367,.498],[-1.75,.187,.348,.469],[-1.5,.18,.329,.448]];
 for(let i=0;i<rows.length;i++){
  const [x,y,ry,rz]=rows[i];
  for(let j=0;j<36;j++){
   const a=j*tau/36,f=1+.024*cos(3*a+.15*x)+.009*sin(8*a-.32*x);
   pos.push(x,y+ry*cos(a)*f,rz*sin(a)*f);uv.push(i>6?.22:0,.03);
   if(i>0){const k=i*36+j,l=i*36+(j+1)%36;idx.push(k-36,l-36,k,k,l-36,l)}
  }
 }
 setAttrs(geo,new Float32Array(pos),new Float32Array(pos.length),new Float32Array(uv));geo.setIndex(idx);geo.computeVertexNormals();
 mesh(parent,geo,mat)
}
function buildHand(i){
 const base=group(),root=group(base),upper=group(root);
 const side=i?-1:1;base.scale.x=side;
 const skin=complexion(i),handSurface=surface(upper,skin,i);
 const [indexFinger,middleFinger,thumb]=handSurface.digits;
 const activeMeshes=upper.children.slice();
 let resting;
 const arm=group(upper);
 forearm(arm,skin);
 const fabric=tex(256,256,(c,w,h)=>{
  c.fillStyle='#fff';c.fillRect(0,0,w,h);
  for(let j=0;j<w;j+=3){c.fillStyle='#27284322';c.fillRect(j,0,1,h)}
  for(let j=0;j<h;j+=6){c.fillStyle='#11113313';c.fillRect(0,j,w,1)}
 });
 const band=lit(colors[i],{map:fabric}),stripe=lit(0xfff9e7),trim=lit(0x14223e);

 const wrist=group(arm);wrist.position.set(-1.58,.19,0);wrist.rotation.z=-.01;
 const cuff=(x,len,h,d,m)=>pipe(wrist,m,vec(x-len/2,0,0),vec(x+len/2,0,0),h,d,48);
 cuff(0,.72,.505,.495,trim);cuff(.01,.64,.518,.51,band);cuff(.225,.047,.52,.52,stripe);cuff(-.21,.046,.524,.524,stripe);
 const pin=group(wrist);pin.position.set(.015,.27,.456);pin.rotation.x=-.55;
 pipe(pin,trim,vec(0,0,0),vec(0,0,.062),.208,.198,24);
 pipe(pin,stripe,vec(0,0,.06),vec(0,0,.067),.173,.173,24);
 const bolt=new T.Shape([[-.004,.145],[.088,.145],[.026,.026],[.117,.028],[-.078,-.15],[-.018,-.018],[-.109,-.02]].map(([x,y])=>new T.Vector2(x,y)));
 mesh(pin,new T.ShapeGeometry(bolt),band,0,0,.073).material.side=T.DoubleSide;
 const shadeBase=group(),contact=[shade(shadeBase,.84,.53),shade(shadeBase,.84,.53)],soft=shade(shadeBase,3.6,1.26);
 soft.position.x=-.52;soft.position.z=.02;soft.material.opacity=.4;shadeBase.scale.x=side;shadeBase.rotation.y=side*.61;
 const swoosh=group(root);
 for(const r of [.91,1.065]){
  let stripe=mesh(swoosh,new T.TorusGeometry(r,.034,6,25,1.6),basic(r===.91?0xfff9c8:accent[i],{transparent:true,opacity:.92,depthWrite:false}));
  stripe.rotation.z=-1.12;
 }
 const hand={i,side,skin,base,root,shadeBase,band,upper,stripe};
 // Start at the last contact, even when the point was won in mid-air.
 const lastDigits=[];
 let lastThumb,finalPose;
 hand.finishPose=won=>{
  finalPose={won,at:time,pos:upper.position.clone().add(vec(side*base.position.x,base.position.y,0)),
    q:upper.quaternion.clone(),thumb:lastThumb,digits:lastDigits.slice()}
 };
 function celebrate(){
  const f=finalPose,won=f.won,t=time-f.at;
  if(!won){
   // Hold the hit pose briefly before the trailing fingers unroll.
   if(t<.052)return;
   if(!resting)resting=openHand(upper,skin,side,arm);
   for(const m of activeMeshes)m.visible=false;
   shadeBase.visible=swoosh.visible=false;
   skin.uniforms.hit.value=clamp((hand.hurt-time)/.25);
   base.position.set(0,0,.018);root.rotation.y=0;
   resting.drop(f,t);return
  }
  const slide=ramp(0,.57,t),rise=ramp(.115,.695,t);
  const wave=sin((t-.63)*4)*ramp(.63,1,t);
  const pop=sin(PI*ramp(.42,.88,t));
  const pos=vec(-3.00,1.482+.014*wave+.015*pop,-1.46);
  const orient=(roll,yaw,pitch)=>new T.Quaternion().setFromEuler(new T.Euler(roll,yaw,pitch,'ZXY'));
  const q=orient(-1.358,.016,1.507+.038*wave+.043*pop);
  const size=1-.154*rise;
  upper.scale.setScalar(size);
  pos.x-=max(0,ratio-1.7)*1.32;
  upper.quaternion.copy(f.q).slerp(q,rise);
  upper.position.copy(f.pos).lerp(pos,rise);
  upper.position.x=mix(f.pos.x,pos.x,slide);
  upper.position.y+=.23*sin(PI*rise);
  base.position.set(0,0,.018);
  root.rotation.y=0;swoosh.visible=false;
  skin.uniforms.hit.value=clamp((hand.hurt-time)/.25);
  // Articulate the cuff separately, pivoting at the heel of the palm.
  {
   const a=f.q.clone().slerp(orient(-.16,-.155,.202),rise);
   arm.quaternion.copy(upper.quaternion).invert().multiply(a);
   const heel=vec(-.916,.173,0);
   arm.position.copy(heel).sub(heel.clone().applyQuaternion(arm.quaternion));
  }
  const close=[[.56,-.478],[.65,-1.024],[-.4,-1.27]];
  const fingers=ramp(.205,.66,t);
  const tuck=ramp(.175,.598,t);
  thumb(f.thumb.map((v,k)=>v.map((x,j)=>mix(x,close[k][j],tuck))),0,-.105,null,0,tuck);
  handSurface.support(0);
  shadeBase.position.set(side*upper.position.x,.004,.018);
  soft.position.set(-.52,.018,upper.position.z);
  soft.material.opacity=.42-.175*rise;
  soft.scale.set(1,1+.39*rise,1);
  for(let j=0;j<2;j++){
   const old=f.digits[j],pts=[],scale=j?1.089:.967;
   let joint=old[0];
   for(let k=0;k<3;k++){
    const len=[.638,.417,.349][k]*scale*digitRatio;
    const spread=(j?[-.26,-.218,-.162][k]:[.504,.448,.365][k]);
    const down=(j?[.104,.042,.09]:[.115,.02,.077])[k];
    const dir=vec(cos(spread)*cos(down),-sin(down),sin(spread)*cos(down));
    const bone=old[k+1].clone().sub(old[k]);
    const length=mix(bone.length(),len,fingers);
    bone.normalize().lerp(dir,fingers).normalize();
    joint=joint.clone().addScaledVector(bone,length);pts.push(joint)
   }
   marks[j](joint,.1,.02,pts,1);
   const pad=joint.clone().multiplyScalar(size).applyQuaternion(upper.quaternion).add(upper.position);
   contact[j].position.set(pad.x-upper.position.x,.022,pad.z);
   contact[j].material.opacity=.93*clamp(1.24-2*pad.y)
  }
  handSurface.bend(arm,tuck);
  handSurface.finish(ramp(.46,1,fingers))
 }
 // Snapshot the actual contact pose, including weight transfer, at a cancel.
 // Sample at simulation time so a dropped render frame cannot change the pose.
 hand.capture=()=>{
  hand.pose();
  return {pos:upper.position.clone(),q:upper.quaternion.clone(),thumb:lastThumb,
   fingers:lastDigits.map(pts=>pts.map(pt=>pt.clone().applyQuaternion(upper.quaternion).add(upper.position)))}
 };
 const chargeFx=group(root);
 const gold=basic(0xffdb43,{transparent:true,depthWrite:false});
 const burst=group(root);
 const flash=basic(0xffec80,{transparent:true,depthWrite:false,side:T.DoubleSide});
 const hoops=[.38,.57].map(r=>mesh(burst,new T.RingGeometry(r-.026,r,44),flash));
 for(let k=0;k<10;k++){
  const ray=group(chargeFx);
  ray.rotation.z=k*tau/10;
  box(ray,gold,.291,0,0,k%2?.09:.16,.021,.018);
  const line=group(burst);
  line.rotation.z=k*tau/10+.18;
  box(line,flash,.65,0,0,k%2?.23:.42,.028,.028)
 }
 function specialEffects(p,t,wind,snap,tip){
  chargeFx.visible=wind>.35;
  if(chargeFx.visible){
   chargeFx.position.copy(tip).applyQuaternion(upper.quaternion).add(upper.position);
   chargeFx.position.z+=.22;
   chargeFx.rotation.z=time*2.7;
   chargeFx.scale.setScalar(.77+.36*wind+.087*sin(28*time));
   gold.opacity=ramp(.35,.99,wind)*(.88+.12*sin(36*time))
  }
  burst.visible=snap&&t>.084&&t<.395;
  if(burst.visible){
   const wave=ramp(.084,.395,t);
   burst.position.set(1.35,1.18,.32);
   burst.scale.setScalar(.29+wave*1.61);
   burst.rotation.z=.38*wave;
   flash.opacity=1-wave;
   hoops[1].scale.setScalar(.73+.52*wave)
  }
 }
 // Curl the middle fingertip onto the thumb pad. Open the first joint
 // before the distal one so the pad traces an arc as it flicks forward.
 function cockedFinger(u){
  const piv=vec(.067,0,-.106),pts=[];
  for(let k=0;k<3;k++){
   const s=ramp([0,.095,.196][k],1,u);
   const angle=mix([1.14,2.50,3.77][k],[.075,.011,-.072][k],s);
   const yaw=mix([.132,.413,.319][k],.126,s);
   const l=digitRatio*1.057*[.638,.417,.349][k];
   piv.addScaledVector(vec(cos(angle)*cos(yaw),-sin(angle)*cos(yaw),sin(yaw)),l);
   pts.push(piv.clone())
  }
  return pts
 }
 // A short fan of tapered streaks follows the hand in the fighter's local frame.
 const trails=group(base);
 const trailGeo=new T.BufferGeometry();
 trailGeo.setAttribute('position',new T.Float32BufferAttribute([
  0,0,0, -.15,.52,0, -1,0,0, -.15,-.52,0
 ],3));
 trailGeo.setIndex([0,1,2,0,2,3]);
 const inks=[0xffffff,accent[i]].map(c=>basic(c,{transparent:true,depthWrite:false,side:T.DoubleSide}));
 for(const [x,y,len,width,k] of [[-.21,1.37,1.22,.033,0],[-.05,1.27,1.61,.062,1],
   [-.6,1.16,1.23,.026,0],[-.26,.96,1.05,.041,0],[-.18,.89,1.54,.034,1],
   [-.14,.19,.86,.041,1],[-.28,.112,1.49,.035,0],[.05,.052,1.11,.054,1]]){
  const m=mesh(trails,trailGeo,inks[k],x,y,.81);
  m.scale.set(len,width,1);m.rotation.z=y>.5?-.08:.022
 }
 function drawDash(){
  const d=hand.dash;
  trails.visible=!!d&&time<d.end&&phase==='play';
  if(!trails.visible)return 0;
  const u=clamp((time-d.t)/d.duration),burst=sin(PI*u);
  trails.position.x=d.dir>0?-.31:.11;
  trails.scale.x=d.dir*(.28+.72*burst);
  inks[0].opacity=.84*burst;inks[1].opacity=.91*burst;
  return d.dir*burst
 }
 const marks=[indexFinger,middleFinger];
 hand.pose=()=>{
  const p=hand,dashing=drawDash();
  chargeFx.visible=burst.visible=false;
  if((phase==='end'||phase==='next')&&finalPose){
   // Preserve the last posed surface during the loser's brief impact hold.
   // Only the winner continues skinning the active mesh during results.
   if(finalPose.won)handSurface.restore();
   celebrate();return
  }
  handSurface.restore();
  if(finalPose){
   if(resting)resting.hide();
   for(const m of activeMeshes)m.visible=true;
   shadeBase.visible=true;
   handSurface.pressShadow(0);finalPose=null;upper.scale.setScalar(1);arm.quaternion.identity();arm.position.set(0,0,0);
   soft.scale.setScalar(1);soft.position.z=.02;
  }
  const rebound=p.recoil?.parried && time-p.recoil.t<.18;
  const a=rebound?p.recoil.parried:p.move;
  const elapsed=rebound?a.hit+.038+(a.duration-a.hit-.038)*(time-p.recoil.t)/.18:a?time-a.t:0,kind=a?.kind;
  const prep=a?clamp(elapsed/a.hit):0,returning=a&&kind!=='focus'?clamp((elapsed-a.hit-.038)/(a.duration-a.hit-.038)):0;
  const snap=kind==='snap',focusPose=kind==='focus',path=a?.path;
  const snapOut=snap?ramp(.013,.149,elapsed):0;
  const wind=focusPose?ramp(.045,.325,elapsed):snap?1-ramp(.004,.103,elapsed):0;
  const retract=isDashing(p)&&p.dash.from;
  const follow=a?.from,blendIn=follow?ramp(0,a.hit*.79,elapsed):1;
  const returnToStep=retract?ramp(0,.108,time-p.dash.t):1;
  const power=a?ramp(.3,1,prep)*(1-ramp(0,.82,returning)):0;
  const pull=a?sin(PI*clamp(prep/.73))**2:0;
  const load=a?sin(PI*clamp(prep/1.15))**2:0;
  const fold=a?.arm||snap||focusPose?0:a?sin(PI*ramp(.1,1,returning))*.45+sin(PI*prep)*.77:0;
  const poke=a?.arm?power:0,kick=a?.arm||snap?0:power,drive=kind==='drive'?power:0;
  const sweep=kind==='sweep'?power:0,slam=kind==='smash'?power:0,fly=kind==='fly'?power:0;
  const air=smooth(p.h/.69),out=p.hp<=0?smooth((time-p.fall)*3.65):0;
  const recoil=p.recoil?clamp((time-p.recoil.t)/.34):1;
  const pain=(1-smooth((recoil-.16)/.84))*smooth(recoil/.16)*(p.recoil?.amp||0);
  const hitFlash=clamp((p.hurt-time)/.25);
  const land=sin(PI*clamp((time-p.land+.185)/.185));
  const idle=sin(time*3.25+i*1.75),guard=smooth(p.guard);
  const press=clamp(((p.deflected||0)-time)/.18);
  const give=.094*sin(PI*press)*guard;
  // Only a clean, hard hit can knock the two feet momentarily past one another.
  const stagger=p.recoil?.heavy && !a && !out && !air ?
      (1-guard)*ramp(0,.23,recoil)*(1-ramp(.29,.88,recoil)):0;
  const tuckBack=hands[1-i].guard*.055*clamp((2.05-abs(hands[1].x-hands[0].x))/.48);
  const gap=hands[1].x-hands[0].x;
  const defended=a?.defended||(!a?.fired&&hands[1-i].block);
  const stop=defended?clamp(gap-.625,.916,1.54):2;
  const pressArm=defended?drive+slam:0;
  const jab=kind==='jab'?poke:0;
  const lead=a?.lead??p.lead;
  const rise=abs(p.weight);
  const amount=clamp((gap-1.36)/.54);
  const compression=clamp(1.5-stop);
  const reach=(.567+amount*.304-.24*compression)*(poke-jab)+.143*jab;
  const retreat=compression*((kick-sweep)*.94+.78*jab);
  // Lower the wrist over the planted pads. Lean into a strike to preserve
  // the mat-space contact point, including on a guarded hit.
  const shorter=1-digitRatio;
  const height=1.327-shorter*(1.37-.48*guard-.69*slam-.51*sweep-.62*out)+.028*idle-.075*rise-.105*air-.076*kick-.412*sweep-.615*slam-.13*pain-.847*out-.184*guard-.4*give-.16*poke-.112*load-.119*land;
  base.position.set(p.x,p.h,.018);
  root.rotation.y=0;
  upper.position.set(shorter*(1.49*kick+1.37*jab)-.037*kick+reach-retreat-.16*pull-.225*pain-.171*guard-.042*p.carry,height,.011+.063*p.weight);
  upper.rotation.order='YXZ';
  upper.rotation.y=.154+.025*idle+.155*p.weight-.18*poke+.105*drive-.09*kick;
  upper.rotation.z=-.058+.012*idle-.042*p.carry+.129*pain-.125*kick-.18*out+.149*guard+.147*poke-.175*slam-.073*pull+.054*land;
  upper.rotation.x=.024*sin(time*3+i)-.15*poke+.139*guard-.235*p.weight+.088*load+.126*fly;
  // A stopped palm strike bears on the proximal joint. A stopped
  // overhead keeps the palm above the mat instead of following through.
  if(pressArm>0){
   upper.position.x=mix(upper.position.x,stop-.722,pressArm);
   upper.position.y=mix(upper.position.y,1.054-shorter+.119*slam,pressArm)
  }
  upper.position.x-=guard*tuckBack+give;
  upper.rotation.y=mix(upper.rotation.y,(lead?-.31:.36)+.018*idle,guard);
  upper.rotation.z=mix(upper.rotation.z,-.179+.016*idle,guard);
  upper.rotation.x=mix(upper.rotation.x,-.04,guard);
  if(dashing){
   upper.position.x+=.183*dashing;
   upper.position.y-=.129*abs(dashing);
   upper.rotation.z-=.155*dashing;
   upper.rotation.y+=.092*dashing
  }
  if(retract){
   upper.position.lerp(retract.pos,1-returnToStep);
   upper.quaternion.slerp(retract.q,1-returnToStep)
  }
  if(follow){
   const swing=lead?1:-1;
   const spin=path==='JKK'||path==='BJ';
   const high=path==='KJ';
   const coil=sin(PI*prep);
   upper.rotation.x+=swing*(.162*power+.086*coil);
   upper.rotation.y+=swing*(spin?.59:high?.32:.235)*power;
   upper.rotation.z+=(high?.21:spin?-.134:.033)*power-.065*coil;
   upper.position.y+=high?.213*power-.24*coil:spin?-.067*coil:.026*power;
   upper.position.x+=.14*power-.075*coil;
   upper.position.lerp(follow.pos,1-blendIn);
   upper.quaternion.slerp(follow.q,1-blendIn)
  }
  if(p.tumble&&p.h&&!a){
   const fall=sin(PI*ramp(0,.54,time-p.tumble.t));
   upper.rotation.z+=fall*(p.tumble.high?.52:.32);
   upper.rotation.x-=fall*.27
  }
  if(focusPose||snap){
   const opened=snap?snapOut*(1-ramp(.168,.55,elapsed)):0;
   const drawn=focusPose?wind:1-snapOut;
   upper.position.x+=-.14*drawn+.29*opened;
   upper.position.y-=.077*drawn+.11*opened;
   upper.rotation.z+=-.037*drawn+.095*opened;
   upper.rotation.x+=.29*drawn-.14*opened;
   upper.rotation.y+=.224*drawn-.23*opened
  }
  const grip=gripThumb(p,guard+.38*kick+.27*rise,poke,idle);
  upper.rotation.y+=.163*grip.hold*(1-guard)*(1-poke);
  const handling=handleProp(p,upper);
  skin.uniforms.hit.value=hitFlash;
  shadeBase.position.set(p.x,.004,.018);soft.material.opacity=.45-air*.30;shadeBase.rotation.y=0;
  soft.position.x=upper.position.x-.43;
  const inverse=upper.quaternion.clone().invert();
  handSurface.support(grip.hold,grip.k);
  if(focusPose||snap){
   const pinch=[[.475,-.19],[.836,-.48],[.966,-.743]];
   const lift=snap?ramp(0,.1,elapsed)*(1-ramp(.126,.42,elapsed)):0;
   grip.angles=grip.angles.map((row,k)=>row.map((val,b)=>
     mix(mix(val,pinch[k][b],wind),raisedThumb[k][b],lift)))
  }
  if(follow)grip.angles=grip.angles.map((row,k)=>row.map((val,b)=>mix(follow.thumb[k][b],val,blendIn)));
  lastThumb=grip.angles;
  const pad=thumb(grip.angles,0,-.105)[3];
  if(grip.hold>0){
   const v=pad.clone().applyQuaternion(upper.quaternion).add(upper.position);
   models[grip.k].userData.contact.value.set(p.x+p.side*v.x,p.h+v.y,v.z+.018,grip.hold)
  }
  specialEffects(p,elapsed,wind,snap,pad);
  swoosh.visible=!snap&&power>.47&&!defended;
  swoosh.position.set(kick?.535:jab?.795:.46,kick?1.11-.65*sweep-.43*air:height,.49);
  swoosh.rotation.z=kick?-.62+.54*power:.12;
  swoosh.scale.setScalar(power*(kick?1.06-.42*sweep:.65));
  for(let j=0;j<2;j++){
   const foot=p.feet[j],front=j===lead;
   const z=j?-.126:.282;
   const pad=j?.157:.149;
   let point=vec(foot.x-p.x*p.side,pad+foot.lift,z+(j?-1:1)*foot.lift*.192);
   // Keep the front toe behind the opponent's planted toe at very short range.
   point.x=min(point.x,.5*gap-.238);
   point.lerp(front?vec(.666,.625,z):vec(-.857,.561,z),air);
   if(front){
    point.lerp(vec(.305,.686,z+.084),fold);
    const target=kind==='sweep'?vec(1.424,.243,z):kind==='fly'?vec(1.573,.58,z):vec(1.526,1.34-.28*compression,z);
    target.x=min(target.x,gap-.135,kind==="sweep"?2:stop);
    if(defended && (kind!=='sweep'||rebound)){
     target.x=stop;target.y=.653-p.h;
    }
    point.lerp(target,kick);

    if(poke){
     point.x=min(.5*gap-.265,point.x+.052*poke);
     point.lerp(vec(min(1.57,gap-.285,stop),defended?.655:.945,z+.027),jab)
    }
   }else{
    point.x-=.048*load;
    point.lerp(vec(-.446,pad,z),kick*(1-air));
    point.y+=(poke-jab)*(.126+.165*slam);
    point.x+=.43*(poke-jab)+.09*jab-.29*retreat;
   }
   if(follow){
    const swing=sin(PI*prep);
    if(front){
     // A short bent-knee pass keeps the two pads on separate tracks.
     point.y+=swing*(path==='KJ'?-.05:path==='JKK'?.185:.229);
     point.z+=swing*(j?-.082:.087);
     if(path==='KJ'&&!defended)point.y+=power*.615;
     if(path==='JKK'||path==='BJ')point.z+=.39*power*sin(PI*prep+.38);
     if(path==='KJUK')point.y+=.57*power;
     if(path==='AKK')point.y+=.34*power
    }else{
     if(path==='AKJ')point.lerp(vec(min(1.451,stop),.62,z),power);
     if(path==='AKK')point.lerp(vec(-.71,.85,z),power)
    }
    const previous=follow.fingers[j][3];
    const pass=ramp(0,a.hit*(front?.81:.78),elapsed);
    point.lerp(previous,1-pass);
    if(!front&&path!=='AKK'&&path!=='AKJ')point.x-=.142*sin(PI*pass)
   }
   if(!j&&(focusPose||snap)){
    const hold=focusPose?wind:1-ramp(.151,.48,elapsed);
    point.lerp(vec(.533,pad,.342),hold)
   }
   if(handling)point.lerp(handling.tips[j],handling.w);
   point.lerp(vec(front?1.18:-1.03,pad,z),out);
   
   // Lead with two knuckles. As the wrist drops, both pads curl back
   // under the hand; the leading digit never swaps sides in a block.
   if(guard>0){
    const toe=(front?.151:-.52)-tuckBack;
    point.lerp(vec(toe,pad,z),guard);
    point.y+=.06*sin(PI*guard);
   }
   if(stagger){
    point.lerp(vec(front?-.33:.36,front?.31:pad,z),stagger);
   }
   if(retract)point.lerp(retract.fingers[j][3],1-returnToStep);
   const target=point.clone().sub(upper.position).applyQuaternion(inverse);
   let cross=null,blend=0;
   if(pressArm&&front){
    cross=[vec(stop-.012,.696-.68*p.h,z),vec(stop-.245,.355-.29*p.h,z),vec(stop-.565,.182,z)];
    blend=pressArm;
    point.lerp(cross[2],blend);
    for(const joint of cross)joint.sub(upper.position).applyQuaternion(inverse);
   }
   if(j&&(focusPose||snap)){
    cross=cockedFinger(snapOut);
    cross.curlArc=true;
    blend=focusPose?wind:1-ramp(.191,.53,elapsed);
    point.lerp(cross[2].clone().applyQuaternion(upper.quaternion).add(upper.position),blend)
   }
   const flex=mix(.41+.61*foot.lift+.32*air+.36*fold-.18*kick,front?.942:.64,guard);
   lastDigits[j]=marks[j](target,handling?.flex??flex,j?.028:.062,cross,blend);
   contact[j].position.set(point.x,.022,point.z);contact[j].material.opacity=(1-air)*clamp(1.23-point.y*1.82)*.95;
  }
  handSurface.finish();
 };
 return hand;
}

