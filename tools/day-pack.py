"""Run after recording. Retain original takes. Manually auditioned boundaries in seconds."""
import wave, json
from pathlib import Path
import numpy as np

cuts = {"coco":[0,2.46,3.97,6.09,8.04,9.66,11.4,12.9,14.66,16.67,19.21,21.92,23.34,24.84,26.36,28.1,29.78,31.37,32.79,34.4,38.18,39.97,41.72,43.26],"pip":[0,2.02,5.41,8.22,11.44,14.02,16.14],"lumi":[0,6.2,13.01,18.19,23.28,31.26,38.46,42.75,47.72,51.7,56.18,60.14,65.8,70.52,76.64,82.54,91.84,95.52,103,107.66,111.4,117.8,123.48,131.01,135.85,138.19,144.69,153.83]}
dest = Path('public/day01')
dest.mkdir(exist_ok=True)
for actor, times in cuts.items():
    path = Path('output/gemini/day01-new', actor)
    ids = json.loads(path.with_suffix('.json').read_text())['ids']
    with wave.open(str(path.with_suffix('.wav'))) as w:
        rate = w.getframerate()
        assert rate == 24000 and w.getnchannels()==1 and len(times)==len(ids)
        x=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)
    times = times+[len(x)/rate]
    for key,a,b in zip(ids,times,times[1:]):
        raw=x[round(a*rate):round(b*rate)]
        env=np.sqrt(np.mean(raw[:len(raw)//120*120].reshape(-1,120)**2,axis=1))
        nz=np.where(env>85)[0]
        start=max(0,120*nz[0]-2400)
        end=120*nz[-1]+3600
        y=raw[start:end].copy()
        y*=min(4,27000/max(abs(y)),4300/np.sqrt(np.mean(y**2)))
        y[:60]*=np.linspace(0,1,60)
        y[-100:]*=np.linspace(1,0,100)
        print(key,round((a+start/rate),3),round(len(y)/rate,3),int(max(abs(y[-500:]))))
        with wave.open(str(dest/(key+'.wav')),'wb') as w:
            w.setparams((1,2,rate,0,'NONE','NONE'))
            w.writeframes(np.pad(y,(480,1200)).astype('<i2').tobytes())

