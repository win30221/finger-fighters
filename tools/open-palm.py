"""Build the neutral hand surface, with occlusion, joint folds and knuckle tint."""
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from skimage.measure import marching_cubes
import fast_simplification as fs,base64
step=.019
origin=np.array([-1.88,-.56,-1.58])
x,y,z=[a.astype('f') for a in np.ogrid[-1.88:1.98:step,-.56:.76:step,-1.58:1.84:step]]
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
import json
# Neutral dorsal surface in the final mat plane, y=-.345.
# x, y, z, spread angle, distance to pad, radius at base, pad radius
digits=[
 [.08,-.099,.368,.225,1.376,.178,.143],
 [.099,-.092,-.034,-.018,1.535,.183,.149],
 [-.021,-.137,-.421,-.162,1.425,.171,.138],
 [-.192,-.167,-.755,-.407,1.146,.148,.12],
 [-.821,-.126,.582,.919,1.091,.202,.159]]
surface=egg(-1.46,.16,-.018,.80,.335,.477,-.043)
add(egg(-.671,-.034,-.104,.789,.327,.699,-.166),.115)
add(egg(-.770,-.081,.287,.53,.278,.336,-.07),.116)
add(egg(-.707,-.112,-.47,.541,.232,.36,-.132),.103)
for j,(u,h,w,a,L,r,R) in enumerate(digits[:4]):
    # Each metacarpal tapers into the first phalanx on its own axis.
    ca,sa=np.cos(a),np.sin(a)
    head=(u-.086*ca,h+.019,w-.086*sa)
    add(rod((-1.08,.03,w*.523),head,.211,.197-.011*j),.122)
    add(rod(head,(u+.168*ca,h-.006,w+.168*sa),r+.022,r-.007),.068)
    # Let the extensor tendon disappear under the crest of the joint.
    add(rod((-1.18,.349,w*.5),(u-.123*ca,h+r+.016,w-.123*sa),.041,.028),.061)
# Web, thumb saddle and pad at the base of the thumb.
add(rod((-.76,-.08,.388),(-.12,-.115,.52),.204,.105),.1)
add(rod((-.96,-.077,.338),(-.694,-.135,.773),.221,.177),.13)
def local(x,z,u,w,a):
    return (x-u)*np.cos(a)+(z-w)*np.sin(a), (z-w)*np.cos(a)-(x-u)*np.sin(a)
def center(t,h,R):
    return h+(-.350+R-h)*t-.012*np.sin(t*np.pi)+.003*gauss(t-.46,.112)
for j,(u,h,w,a,L,r,R) in enumerate(digits):
    ax,b=local(x,z,u,w,a)
    s=np.clip(ax/L,0,1)
    # A relaxed outer pair eases down to the pads without dipping
    # between the knuckle and the first joint.
    outer=j in (2,3)
    y0=h+(-.350+R-h)*s+.005*np.sin(s*np.pi) if outer else center(s,h,R)
    # Keep the side profile smooth, with a little more volume over the joints.
    radius=(1-s)*r+s*R
    if j==4:
        radius+=.011*gauss(s-.50,.134)-.006*gauss(s-.78,.095)
    elif outer:
        radius+=.010*gauss(s-.46,.122)+.006*gauss(s-.75,.097)-.003*gauss(s-.89,.08)
    else:
        radius+=.013*gauss(s-.46,.097)+.008*gauss(s-.75,.083)-.004*gauss(s-.887,.068)
    ell=(y-y0)*1.025
    d=np.sqrt(ell**2+(b*.983)**2+(ax-s*L)**2)-radius
    add(d,.033+.061*gauss(s,.22))
surface=gaussian_filter(surface,1.09)
v,f,_,_=marching_cubes(surface,0,gradient_direction="ascent",allow_degenerate=False)
v,f=fs.simplify(v*step+origin,f,target_count=25800)
v=np.array(v);f=np.asarray(f)
def sample(points):
    return map_coordinates(surface,((points-origin)/step).T,order=1,mode='nearest')
normal=np.stack([sample(v+dv)-sample(v-dv) for dv in np.eye(3)*.017],axis=1)
normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),.0001)
tri=v[f]
if np.mean(np.sum(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])*normal[f[:,0]],axis=1))<0:f=f[:,::-1]
ao=np.zeros(len(v))
for d,wt in [(.045,.18),(.095,.34),(.21,.28),(.36,.2)]:
    ao+=np.clip(1-sample(v+normal*d)/d,0,1)*wt
x,y,z=v.T
warm=gauss(x+.08,.22)*gauss(y-.07,.12)*.33
crease=np.zeros(len(v))
for j,(u,h,w,a,L,r,R) in enumerate(digits):
    ax,b=local(x,z,u,w,a)
    s=ax/L
    mask=(ax>-.03)&(abs(b)<r+.01)
    warm+=mask*.77*gauss(s-1,.101)
    for k in ([.46,.75] if j!=4 else [.51]):
        warm+=mask*.48*gauss(s-k,.068)
        for d,amount in [(-.029,.28),(0,.82),(.026,.36)]:
            crease+=amount*mask*gauss(ax-k*L-d+.57*b*b+.006*np.sin(26*b),.009)*gauss(b,.092)
    crease+=mask*.54*gauss(ax-.025+.32*b*b,.018)*gauss(b,.108)
# Model the back as low, continuous elevations. Transport the smooth
# normals through the same height field. Keep the palmar surface intact.
def relief(x,y,z):
    ridge=0
    for j,(u,h,w,a,L,r,R) in enumerate(digits):
        along,side=local(x,z,u,w,a)
        t=along/L
        top=np.clip((y-h+.076*t+.035)/.159,0,1)
        top=top*top*(3-2*top)
        ridge+=top*.062*gauss(along+.061+.12*side,.19)*gauss(side,.164)
        if j<4:
            # Keep the pads on the mat and lift only the dorsal crest.
            ridge+=top*gauss(side,.156)*(.024*gauss(t-.449+.1*side,.103)+.015*gauss(t-.74-.084*side,.082))
            tendon=z-w*(1+np.minimum(0,x-u)*.392)
            ridge+=top*gauss(x-u+.512,.388)*(.021*gauss(tendon,.079)+.013*gauss(tendon,.152))
        else:
            ridge+=top*.028*gauss(t-.48,.14)*gauss(side,.169)
    return ridge
slope=np.stack([(relief(*(v+d).T)-relief(*(v-d).T))/.016 for d in np.eye(3)*.008],axis=1)
normal-=slope*normal[:,1:2]/(1+slope[:,1:2])
normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),.0001)
v[:,1]+=relief(x,y,z)
out=np.empty((len(v),8),dtype='<i2')
out[:,:3]=np.rint(v*10000)
out[:,3:6]=np.rint(normal*32000)
out[:,6]=np.rint(np.clip(ao+.018*crease+.26*gauss(y+.35,.084),0,1)*30000)
out[:,7]=np.rint(np.clip(warm+.13*crease,0,1)*30000)
data=out.tobytes()+f.astype('<u2').tobytes()
Path("open-mesh.js").write_text("const openDigits=%s, openCount=%d, openData='%s';\n"%(json.dumps(digits),len(v),base64.b64encode(data).decode()))
print(len(v),len(f),len(data))
