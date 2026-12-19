# Temporal stabilization of per-frame person mattes: alpha = max over +-2 frames (same segment only),
# then 2px dilation + light feather. RGB always from the CURRENT plate, so extra coverage only shows background.
import sys, numpy as np, cv2
from PIL import Image
sys.path.insert(0,'/home/user/th1/scripts'); from plan import *
def seg_id(n):
    t=n/FPS; k=0
    for i,s in enumerate(SEGS):
        if t>=s['out0']-1e-6: k=i
    return k
def alpha(n):
    return np.array(Image.open(f'matte/{n:05d}.png').getchannel('A'),np.float32)/255
K=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))
for lo,hi in ((489,687),(792,976)):
    for n in range(lo,hi):
        sid=seg_id(n); a=alpha(n)
        for m in range(n-2,n+3):
            if m==n or m<lo or m>=hi or seg_id(m)!=sid: continue
            a=np.maximum(a,alpha(m))
        a=cv2.dilate(a,K); a=cv2.GaussianBlur(a,(0,0),1.2)
        rgb=np.array(Image.open(f'plate2/{n:05d}.jpg').convert('RGB'))
        Image.fromarray(np.dstack([rgb,(np.clip(a,0,1)*255).astype(np.uint8)])).save(f'matte_s/{n:05d}.png',compress_level=1)
print('done')
