import sys, numpy as np, cv2
from rembg import new_session, remove
from PIL import Image
sess=new_session('u2net_human_seg')
for n in range(int(sys.argv[1]),int(sys.argv[2])):
    im=Image.open(f'plate2/{n:05d}.jpg').convert('RGB')
    small=im.resize((540,960))
    m=np.array(remove(small,session=sess,only_mask=True,post_process_mask=False)).astype(np.float32)/255
    m=cv2.resize(m,(1080,1920),interpolation=cv2.INTER_CUBIC)
    m=np.clip((m-0.35)/0.4,0,1); m=cv2.GaussianBlur(m,(0,0),2.2)
    rgba=np.dstack([np.array(im),(m*255).astype(np.uint8)])
    Image.fromarray(rgba).save(f'matte/{n:05d}.png',compress_level=1)
