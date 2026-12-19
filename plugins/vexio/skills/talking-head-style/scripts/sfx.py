import numpy as np, soundfile as sf
SR=48000; rng=np.random.default_rng(3)
def db(x): return 10**(x/20)
def env(n,a,d):  # attack s, exp decay tau s
    t=np.arange(n)/SR; e=1-np.exp(-t/max(a,1e-4)); return e*np.exp(-t/d)
def onepole(x,cut):  # cut: array or float Hz, lowpass
    c=np.broadcast_to(np.asarray(cut,float),x.shape); al=1-np.exp(-2*np.pi*c/SR)
    y=np.zeros_like(x); s=0.0
    for i in range(len(x)): s+=al[i]*(x[i]-s); y[i]=s
    return y
def hp(x,cut): return x-onepole(x,cut)
def norm(x): return x/ (np.max(np.abs(x))+1e-9)
def whoosh(dur=.6,f0=300,f1=2600,bright=1.0,rev=False):
    n=int(dur*SR); t=np.arange(n)/n
    nz=rng.normal(0,1,n)
    cut=f0+(f1-f0)*np.sin(np.pi*np.clip(t*1.4,0,1)/2)**1.5 if not rev else f1-(f1-f0)*t
    y=onepole(nz,cut*bright); y=hp(y,f0*0.6)
    e=(t/0.18)**1.5*(t<0.18)+(t>=0.18)*np.exp(-(t-0.18)*4.2) if not rev else np.sin(np.pi*t)**2
    return norm(y*e)
def pop(f=900,dur=.09):
    n=int(dur*SR); t=np.arange(n)/SR; fr=f*np.exp(-t*18)+f*.45
    ph=2*np.pi*np.cumsum(fr)/SR; y=np.sin(ph)*env(n,.002,.025)
    y+=0.3*hp(rng.normal(0,1,n),3000)*env(n,.0005,.004); return norm(y)
def tick(f=3200,dur=.03):
    n=int(dur*SR); t=np.arange(n)/SR
    y=np.sin(2*np.pi*f*t)*env(n,.0003,.006)+0.5*hp(rng.normal(0,1,n),4000)*env(n,.0002,.002); return norm(y)
def bell(f=1320,dur=1.2):
    n=int(dur*SR); t=np.arange(n)/SR; y=np.zeros(n)
    for r,a,d in ((1,1,.5),(2.76,.45,.25),(5.4,.25,.12),(1.5,.2,.4)): y+=a*np.sin(2*np.pi*f*r*t)*np.exp(-t/d)
    return norm(y*(1-np.exp(-t/.002)))
def thud(f=58,dur=.6):
    n=int(dur*SR); t=np.arange(n)/SR; fr=f*(1+1.5*np.exp(-t*25)); y=np.sin(2*np.pi*np.cumsum(fr)/SR)*env(n,.003,.16)
    y+=0.25*onepole(rng.normal(0,1,n),900)*env(n,.001,.03); return norm(y)
def sub(dur=1.0):
    n=int(dur*SR); t=np.arange(n)/SR; fr=48*(1+.8*np.exp(-t*10)); return norm(np.sin(2*np.pi*np.cumsum(fr)/SR)*env(n,.005,.35))
def error():
    out=np.zeros(int(.42*SR))
    for k,(f,st) in enumerate(((560,0),(410,.13))):
        n=int(.22*SR); t=np.arange(n)/SR; y=(np.sin(2*np.pi*f*t)+.3*np.sin(2*np.pi*f*2*t))*env(n,.004,.07)
        i=int(st*SR); out[i:i+n]+=y
    return norm(out)
def swipe(dur=.32): return whoosh(dur,1200,6500,1.0)
def riser(dur=.7,f0=380,f1=1400):
    n=int(dur*SR); t=np.arange(n)/SR; fr=f0*(f1/f0)**(t/dur); y=np.sin(2*np.pi*np.cumsum(fr)/SR)*(t/dur)**1.2*(1-np.exp(-(dur-t)/.03))
    return norm(y*(0.75+0.25*np.sin(2*np.pi*14*t)))
def shimmer(dur=.9):
    n=int(dur*SR); y=np.zeros(n)
    for k in range(9):
        f=2000*2**(k/7); st=int(k*dur/12*SR); b=bell(f,.5)*0.6; m=min(len(b),n-st); y[st:st+m]+=b[:m]
    return norm(y)
def coin(f=2600): return bell(f,.45)
# ---------- cue sheet ----------
cues=[]
def C(t,snd,g): cues.append((t,snd,g))
C(.08,whoosh(.55,350,3000),-27); C(.30,pop(1000),-30); C(.36,riser(.6,380,900),-37)
C(.97,error(),-28); C(.97,thud(70,.4),-27); C(.99,pop(700),-31); C(2.12,whoosh(.45,500,2500),-32)
C(2.36,whoosh(.6,300,2800),-27); C(2.58,pop(950),-32); C(2.68,pop(1150),-33)
C(3.42,swipe(.6),-31); C(3.42,tick(),-33); C(5.92,swipe(.55),-33); C(6.25,swipe(.45),-35); C(7.95,bell(1480),-28)
C(8.90,pop(1000),-31); C(9.95,swipe(.6),-30); C(9.95,tick(3500),-33)
C(10.74,whoosh(.8,250,4200),-24); C(10.80,thud(52,.5),-30)
for i in range(4): C(10.98+i*.09,tick(2400+i*350),-31)
for i,s in enumerate((11.77,12.17,12.57,12.97)): C(s,tick(2800,.03),-34)
C(13.22,pop(800),-28); C(13.24,riser(.4,700,1500),-35); C(13.62,bell(1568),-26); C(13.66,shimmer(.7),-33)
C(14.38,whoosh(.55,400,3200),-27)
C(16.40,pop(1000),-29); C(16.50,swipe(.5),-35)
C(18.02,whoosh(.7,600,5000),-32)
for i in range(1,12): C(18.12+i*.06,pop(900+i*60,.06),-37)
C(18.93,shimmer(1.0),-34); C(21.06,riser(.9,500,1600),-35); C(21.06,shimmer(.9),-35)
C(22.36,whoosh(.45,500,2400),-31)
C(22.92,thud(46,.9),-21); C(22.92,sub(1.0),-27)
C(24.64,whoosh(.45,300,4500),-25); C(24.73,sub(1.1),-22); C(24.73,thud(55,.5),-26)
C(25.46,whoosh(.4,800,4000,rev=True),-31)
for s in (26.55,27.36,28.09): C(s-.05,whoosh(.55,350,3000),-29); C(s+.15,pop(1000),-31)
for i in range(3): C(29.6+i*.1,tick(3000+i*300),-32)
for i in range(3): C(31.13+i*.1,coin(2400+i*200),-30)
C(31.95,whoosh(.5,400,2600),-31)
C(32.76,whoosh(.6,300,2600),-28); C(32.85,thud(64,.45),-30); C(34.36,whoosh(.4,500,2400),-33); C(33.93,thud(70,.35),-30)
C(34.44,whoosh(.8,250,4200),-25); C(34.50,thud(52,.5),-30)
C(35.00,pop(950),-31); C(35.30,swipe(.4),-34); C(35.45,pop(1100),-31)
tt=35.62
for i in range(16): tt+= .09*(0.94**i); C(tt,tick(2600+i*90,.025),-35)
C(36.05,swipe(.45),-33); C(36.15,pop(900),-31); C(36.25,pop(1150),-31)
for i in range(9): C(35.55+(i/14)*1.0*3+0.6 if False else 36.5+i*.11,coin(2300+(i%3)*250),-36)
C(37.55,whoosh(.55,300,4500),-26); C(37.62,sub(1.0),-25); C(37.66,bell(1320,1.6),-27); C(37.70,shimmer(1.0),-31)

def build(total):
    N=int(total*SR)+SR; bus=np.zeros(N)
    for t,s,g in cues:
        i=int(t*SR); m=min(len(s),N-i); bus[i:i+m]+=s[:m]*db(g)
    # simple room reverb on sfx bus
    L=int(.9*SR); ir=rng.normal(0,1,L)*np.exp(-np.arange(L)/SR/.22); ir=onepole(ir,5000); ir/=np.sqrt(np.sum(ir**2))
    wet=np.convolve(bus,ir)[:N]*0.22
    sfxL=bus+wet; sfxR=bus+np.roll(wet,int(.011*SR))
    # ambient pad
    t=np.arange(N)/SR; pad=np.zeros(N)
    for f,a in ((110,1),(110.6,.8),(164.8,.6),(220.3,.45),(261.6,.3),(329.6,.18)):
        pad+=a*np.sin(2*np.pi*f*t+rng.uniform(0,6))*(0.75+0.25*np.sin(2*np.pi*(0.07+f/5000)*t))
    pad=onepole(pad,900); pad=norm(pad)*db(-37)
    fade=np.clip(t/1.5,0,1)*np.clip((total+0.3-t)/1.2,0,1); pad*=fade
    return np.stack([sfxL+pad,sfxR+pad],1)
if __name__=='__main__':
    import sys; total=float(sys.argv[1]); out=build(total); sf.write('/home/user/th1/sfx.wav',out[:int(total*SR)],SR); print('ok',np.max(np.abs(out)))
