"""Build the neutral hand surface, with occlusion, joint folds and knuckle tint."""
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from skimage.measure import marching_cubes
import fast_simplification as fs,base64
step=.016
origin=np.array([-1.84,-1.32,-1.08])
x,y,z=[a.astype('f') for a in np.ogrid[-1.84:1.65:step,-1.32:.85:step,-1.08:1.1:step]]
def smooth(a,b,k):
    return np.minimum(a,b)-(.25/k)*np.maximum(k-np.abs(a-b),0)**2
def egg(mx,my,mz,a,b,c,tilt=0):
    return (( ((x-mx)/a)**2+((y-my-tilt*(x-mx))/b)**2+((z-mz)/c)**2 )**.5-1)*min(a,b,c)
def add(f,k=.08):
    global surface
    surface=smooth(surface,f,k)
def rod(p,q,r,s):
    u,v,w=np.subtract(q,p).astype('f')
    X,Y,Z=x-p[0],y-p[1],z-p[2]
    t=np.clip((X*u+Y*v+Z*w)/(u*u+v*v+w*w),0,1)
    return ((X-u*t)**2+(Y-v*t)**2+(Z-w*t)**2)**.5-r-t*(s-r)
def gauss(d,s):
    return np.exp(-((d/s)**2))
# Flat wrist, thenar and hypothenar pads, four separate metacarpals.
surface=egg(-1.38,.177,-.012,.85,.334,.468,-.03)
add(egg(-.625,.149,-.063,.74,.31,.596,-.018),.115)
add(egg(-.64,.093,.276,.53,.297,.254,-.06))
add(egg(-.52,.055,-.415,.51,.22,.254,.05))
for j,(px,pz) in enumerate([(.095,.311),(.067,-.106),(-.072,-.448),(-.249,-.725)]):
    if j<2:
        # The back of the hand slopes into the fingers. Keep the pads
        # beneath the joint and taper the tendon before the web.
        add(rod((-.96,.19,pz*.56),(px-.095,.071,pz),.224,.211),.137)
        add(rod((px-.28,.115,pz),(px+.058,-.04,pz),.188,.176),.116)
        add(rod((-.906,.411,pz*.47),(px-.155,.266,pz),.044,.028),.072)
        continue
    add(rod((-.95,.193,pz*.57),(px-.045,.084,pz),.204,.209-j*.008),.08)
    add(egg(px-.041,.079,pz,.252-j*.009,.223-j*.006,.198-j*.009),.055)
    add(rod((-.925,.422,pz*.49),(px-.104,.284,pz),.049,.038),.06)
# Folded ring and little fingers in the far plane
for joints in [
    [(-.065,.049,-.47,.169),(-.177,-.214,-.495,.149),(-.485,-.305,-.443,.14),(-.646,-.154,-.361,.13)],
    [(-.249,.064,-.724,.141),(-.351,-.163,-.70,.134),(-.617,-.232,-.641,.126),(-.759,-.116,-.564,.112)]]:
    # Compact the curled bones about the knuckle without thinning the pads.
    root=np.array(joints[0][:3])
    joints=[(*(root+.90*(np.array(p[:3])-root)),p[3]) for p in joints]
    for i,(a,b) in enumerate(zip(joints,joints[1:])):
        add(rod(a[:3],b[:3],a[-1],b[-1]),.075 if i==0 else .037)
# Continuous tapered fingers and a softly flattened nail bed.
# Open web at the distal edge of the palm, below the knuckle line.
pitch=.66
C,S=np.cos(pitch),np.sin(pitch)
add(egg(-.122,.033,.111,.318,.188,.256,-.41),.082)
def digit(along,front,lateral,scale,rad):
    t=along/scale
    # A single smooth envelope, rather than radii attached to each phalanx.
    # The fleshy pad sits on the palm side. Keep the lateral contour flowing
    # through the knuckle to the rounded-square end of the fingertip.
    r=rad*(1.085-.163*t-.052*t*t+.064*gauss(t-.025,.243)
           +.020*gauss(t-.612,.155)+.017*gauss(t-1.022,.122))
    pad=.012*gauss(t-.385,.184)+.012*gauss(t-.849,.135)+.022*gauss(t-1.318,.157)
    tip=gauss(t-1.399,.237)
    depth=r*(.954-.026*tip)+pad*.54
    width=r*(1.018+.028*tip)
    # Smooth ellipsoidal cap with a rounder profile in the plane of flexion.
    d=np.maximum(0,np.maximum(-t,t-1.372))*scale
    side=front+.64*pad+.003*tip
    return (np.sqrt((side/depth)**2+(lateral/width)**2+(d/.17)**2)-1)*rad
add(digit((x-.095)*C-y*S,(x-.095)*S+y*C,z-.311,1,.166),.058)
add(digit((x-.067)*C-y*S,(x-.067)*S+y*C,z+.106,1.057,.17),.058)
# The base of the thumb sits on the wrist side of the thenar eminence.
# Leave enough room for the proximal phalanx to move forward in opposition.
add(egg(-.844,.089,.412,.415,.258,.218,-.195),.084)
add(rod((-1.043,.097,.356),(-.864,-.03,.728),.203,.19),.103)
t=x+.864
r=.186-.046*t+.006*gauss(t-.396,.132)-.005*gauss(t-.205,.142)
add(np.sqrt(((y+.03)*.981)**2+((z-.728)*1.047)**2+np.maximum(0,np.maximum(-t,t-.672))**2)-r,.051)
surface=gaussian_filter(surface,.96)
v,f,_,_=marching_cubes(surface,0,gradient_direction="ascent",allow_degenerate=False)
v,f=fs.simplify(v*step+origin,f,target_count=25000)
v=np.asarray(v);f=np.array(f)
def sample(points):
    return map_coordinates(surface,((points-origin)/step).T,order=1,mode='nearest')
normal=np.stack([sample(v+dv)-sample(v-dv) for dv in np.eye(3)*.018],axis=1)
normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),.0001)
tri=v[f]
if np.mean(np.sum(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])*normal[f[:,0]],axis=1))<0:f=f[:,::-1]
# Soft occlusion between the digits and in palm folds
ao=np.zeros(len(v))
for d,w in [(.036,.22),(.094,.34),(.206,.26),(.35,.18)]:
    ao+=np.clip(1-sample(v+normal*d)/d,0,1)*w
x,y,z=v.T
warm=.38*gauss(x-.046,.23)*gauss(y-.112,.245)
crease=0
for j,(mx,mz,length) in enumerate([(.095,.311,1),(.067,-.106,1.057),(-.864,.728,1)]):
    if j<2:
        mask=(np.abs(z-mz)<.181)&(x>-.145)
        t=((x-mx)*C-y*S)/length;u=(z-mz);front=(x-mx)*S+y*C;wrinkles=[.638,1.055];end=1.37
    else:
        mask=(z>.533);t=x+.864;u=y+.03;front=z-.728;wrinkles=[.372];end=.636
    warm+=mask*.65*gauss(t-end,.19)
    for k in wrinkles:
        warm+=mask*.27*gauss(t-k,.119)
        # Finger flexion lines are drawn once in the pose-aware skin shader.
crease+=.49*gauss(x+.85-.21*z+.26*y,.013)*gauss(z,.41)*gauss(y+.11,.15)
out=np.empty((len(v),8),dtype='<i2')
out[:,:3]=np.rint(v*10000)
out[:,3:6]=np.rint(normal*32000)
out[:,6]=np.rint(np.clip(ao+.23*crease,0,1)*30000)
out[:,7]=np.rint(np.clip(warm+.4*crease,0,1)*30000)
data=out.tobytes()+f.astype('<u2').tobytes()
Path("surface.js").write_text("const bindPitch=%.3f,count=%s, packed='%s';\n"%(pitch,len(v),base64.b64encode(data).decode()))
print(len(v),len(f),len(data))

