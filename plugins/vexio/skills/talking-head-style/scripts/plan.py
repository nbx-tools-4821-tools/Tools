# shared timeline: output time -> source time, framing
import json, numpy as np
FPS=30
SEGS=json.load(open('/home/user/th1/segs.json'))
DUR=SEGS[-1]['out0']+SEGS[-1]['src1']-SEGS[-1]['src0']
TAIL=0.5   # hold last frame under final title
TOTAL=DUR+TAIL
# Constant framing; only intentional eased zooms (start, end, from, to)
BASE=2.25
ZOOMS=[(22.94,24.15,2.25,2.85),(25.54,26.40,2.85,2.25),(32.35,33.55,2.25,2.62)]
HARD_CUTS=[2.31,22.94,25.54]   # no morph dissolve here (shot change / B&W switch)
def seg_at(t):
    for s in reversed(SEGS):
        if t>=s['out0']-1e-6: return s
    return SEGS[0]
def src_time(t):
    s=seg_at(t); d=min(t-s['out0'], s['src1']-s['src0']-1/FPS)
    return s['src0']+d, s['who']
def ease(x):  # in-out cubic bezier-ish (.65,0,.35,1) approx
    x=min(max(x,0),1); return x*x*x*(x*(x*6-15)+10)
def framing(t):
    s=BASE
    for a,b,f0,f1 in ZOOMS:
        if t>=a: s=f0+(f1-f0)*ease((t-a)/(b-a))
    return s
