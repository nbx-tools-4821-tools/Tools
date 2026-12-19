import sherpa_onnx, soundfile as sf, json, sys, glob
M=glob.glob('/home/user/asr/sherpa-onnx-nemo*')[0]
r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f'{M}/encoder.int8.onnx',decoder=f'{M}/decoder.int8.onnx',joiner=f'{M}/joiner.int8.onnx',tokens=f'{M}/tokens.txt',model_type='nemo_transducer',num_threads=4)
a,sr=sf.read(sys.argv[1],dtype='float32')
# chunk at ~20s windows with overlap-free split at given boundaries to be safe
words=[]
CH=20.0;i=0;N=len(a)
starts=[0]
while starts[-1]+CH*sr<N: starts.append(int(starts[-1]+CH*sr))
for k,s0 in enumerate(starts):
    s1=min(N,s0+int(CH*sr))
    st=r.create_stream(); st.accept_waveform(sr,a[s0:s1]); r.decode_stream(st)
    res=st.result; off=s0/sr
    cur=None
    for tok,t in zip(res.tokens,res.timestamps):
        if tok.startswith(' ') or cur is None:
            if cur: words.append(cur)
            cur={'w':tok.strip(),'t':round(t+off,3)}
        else: cur['w']+=tok
    if cur: words.append(cur)
json.dump(words,open(sys.argv[2],'w'),indent=0)
print(' '.join(f"{w['w']}@{w['t']:.2f}" for w in words))
