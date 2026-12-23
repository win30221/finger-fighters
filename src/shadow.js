const shadowTexture=tex(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#42222df0');g.addColorStop(.55,'#4629317a');g.addColorStop(1,'#4e313500');c.fillStyle=g;c.fillRect(0,0,128,128)});
function shade(group,w,d){
 let m=mesh(group,new T.PlaneGeometry(w,d),basic(0xffffff,{map:shadowTexture,transparent:true,depthWrite:false}));
 m.rotation.x=-PI/2;m.position.y=.018;return m
}
