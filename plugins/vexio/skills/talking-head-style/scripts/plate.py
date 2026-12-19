import cv2, numpy as np, json, sys, os
sys.path.insert(0,'/home/user/th1/scripts'); from plan import *
from scipy.ndimage import gaussian_filter1d
OUTD=sys.argv[3] if len(sys.argv)>3 else 'plate'
os.makedirs(OUTD,exist_ok=True)
tr=json.load(open('track_raw.json')); N=1419
idx=np.array([r[0] for r in tr]); X=np.array([r[1] for r in tr]); Y=np.array([r[2] for r in tr])
fx=np.zeros(N); fy=np.zeros(N)
for lo,hi in ((0,75),(75,N)):
    m=(idx>=lo)&(idx<hi); r=np.arange(lo,hi)
    fx[lo:hi]=gaussian_filter1d(np.interp(r,idx[m],X[m]),10,mode='nearest')
    fy[lo:hi]=gaussian_filter1d(np.interp(r,idx[m],Y[m]),16,mode='nearest')
CX0,CX1=142,1417; OW,OH=1080,1920
x=np.linspace(0,1,256); v=x**1.12; v=0.5+(v-0.5)*1.14; v=np.clip(v,0,1)
v=np.where(v>0.8,0.8+(v-0.8)*0.75,v); LUT=np.clip(0.03+v*0.95,0,1).astype(np.float32)
yy,xx=np.mgrid[0:OH,0:OW].astype(np.float32)
class Reader:  # forward-only decoding with a cache: no seeking -> no wrong frames
    def __init__(s): s.cap=cv2.VideoCapture('raw.mp4'); s.pos=-1; s.cache={}
    def get(s,i):
        i=min(i,N-1)
        if i in s.cache: return s.cache[i]
        while s.pos<i:
            if i-s.pos>45: s.cap.grab(); s.pos+=1; continue
            ok,f=s.cap.read(); s.pos+=1; s.cache[s.pos]=f
            for k in [k for k in s.cache if k<s.pos-45]: del s.cache[k]
        return s.cache.get(i, s.cache[max(s.cache)])
R=Reader()
def steady_cam(s,si):
    px,py=fx[si],fy[si]
    x0=np.clip(px-540/s,CX0,CX1-OW/s)
    y0=-(OH-720*s)/s if s<OH/720.-1e-3 else np.clip(py-700/s,0,720-OH/s)
    return x0,y0
def src_idx(t):
    st,_=src_time(min(t,DUR-1e-3)); return min(int(round(st*FPS)),N-1)
def camera(t,si):
    """Steady framing follows the (smoothed) face. Inside a zoom window the camera ignores
    the face track and moves on ONE straight eased path between the start and end framings
    (geometric scale interpolation) -> no wobble."""
    for a,b,f0,f1 in ZOOMS:
        if a-1e-6<=t<=b+1e-6:
            e=ease((t-a)/(b-a)); s=f0*(f1/f0)**e
            xa,ya=steady_cam(f0,src_idx(a)); xb,yb=steady_cam(f1,src_idx(b))
            ca=np.array([xa+540/f0,ya+960/f0]); cb=np.array([xb+540/f1,yb+960/f1])
            c=ca+(cb-ca)*e; x0=c[0]-540/s; y0=c[1]-960/s
            x0=np.clip(x0,CX0,CX1-OW/s); y0=min(y0,720-OH/s)
            return s,x0,y0
    s=framing(t); x0,y0=steady_cam(s,si); return s,x0,y0
def warp(frame,si,t):
    s,x0,y0=camera(t,si); px,py=fx[si],fy[si]
    M=np.float32([[s,0,-x0*s],[0,s,-y0*s]])
    out=cv2.warpAffine(frame,M,(OW,OH),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REFLECT)
    top=-y0*s
    if top>0.5:
        T=int(np.ceil(top))
        ext=cv2.GaussianBlur(out[:T+40],(0,0),22)
        g=np.linspace(0.18,0.8,T+40)[:,None,None]; bl=np.clip((np.arange(T+40)-T+40)/40.,0,1)[:,None,None]
        out[:T+40]=(ext*g*(1-bl)+out[:T+40]*bl).astype(np.uint8)
    return out,((px-x0)*s,(py-y0)*s),s
def grade(img,face,bw=False):
    f=LUT[img]
    l=(0.114*f[...,0]+0.587*f[...,1]+0.299*f[...,2])[...,None]
    hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV)
    skin=((hsv[...,0]<20)|(hsv[...,0]>170))&(hsv[...,1]>40)&(hsv[...,2]>60)
    skin=cv2.GaussianBlur(skin.astype(np.float32),(0,0),6)[...,None]
    f=l+(f-l)*(0.80+0.2*skin)
    sh=(1-l)**2; hi=l**2
    f=f+sh*np.array([0.022,0.012,-0.012],np.float32)+hi*np.array([-0.018,0.006,0.022],np.float32)
    cx,cy,rad=face
    d=np.sqrt(((xx-cx)/(rad*1.25))**2+((yy-cy-rad*0.9)/(rad*2.1))**2)
    m=np.clip((d-0.75)/0.9,0,1); f=f*(1-0.34*m[...,None]**1.3)
    vg=((xx-540)/760)**2+((yy-960)/1250)**2; f=f*(1-0.42*np.clip(vg,0,1.4)[...,None]**1.5)
    if bw:
        l=(0.114*f[...,0]+0.587*f[...,1]+0.299*f[...,2]); l=np.clip(0.5+(l-0.5)*1.25,0,1); f=np.repeat(l[...,None],3,2)
    return f
MD=0.0  # hard cuts only: morph dissolves ghost
CUTS=[s['out0'] for s in SEGS[1:] if all(abs(s['out0']-h)>0.01 for h in HARD_CUTS)]
BW=(22.94,25.54)
rng=np.random.default_rng(int(sys.argv[1]))
for n in range(int(sys.argv[1]),int(sys.argv[2])):
    t=n/FPS; tc=min(t,DUR-1e-3); s=framing(t)
    st,who=src_time(tc); si=int(round(st*FPS))
    blend=None
    for b in CUTS:
        if abs(t-b)<MD:
            sa=seg_at(b-1e-3); sb=seg_at(b+1e-3)
            ia=int(round((sa['src1']+(t-b))*FPS)); ib=int(round((sb['src0']+(t-b))*FPS))
            w=(t-b+MD)/(2*MD); w=w*w*(3-2*w); blend=(ia,ib,w)
    if blend:
        ia,ib,w=blend
        fa=R.get(ia).copy(); fb=R.get(ib)
        oa,(axc,ayc),s=warp(fa,ia,t); ob,(bxc,byc),s=warp(fb,ib,t)
        out=cv2.addWeighted(oa,1-w,ob,w,0); fcx=axc*(1-w)+bxc*w; fcy=ayc*(1-w)+byc*w
    else:
        out,(fcx,fcy),s=warp(R.get(si),si,t)
    bl=cv2.GaussianBlur(out,(0,0),1.6); out=cv2.addWeighted(out,1.7,bl,-0.7,0)
    g=grade(out,(fcx,fcy,125*s),BW[0]<=t<BW[1])
    g+=rng.normal(0,0.006,(OH,OW,1)).astype(np.float32)
    cv2.imwrite(f'{OUTD}/{n:05d}.jpg',np.clip(g*255,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,94])
    with open(f'{OUTD}/face_{n:05d}.txt','w') as fh: fh.write(f'{fcx:.1f} {fcy:.1f} {s:.3f}')
