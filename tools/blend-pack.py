import wave,numpy as np
from pathlib import Path
cuts=[0,.66,1.92,3.02,5.12,6.56,7.72,8.77,10.25]
names=["blendK","blendA","blendT","blendCat","blendM","blendA2","blendT2","blendMat"]
with wave.open("output/gemini/blend/coco.wav") as w:
 rate=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),'<i2')
for n,a,b in zip(names,cuts,cuts[1:]):
 raw=x[int(a*rate):int(b*rate)]
 if max(abs(raw.astype(float)))<100:raise ValueError(n)
 with wave.open("public/day02/"+n+".wav","wb") as w:
  w.setparams((1,2,rate,0,'NONE','NONE'));w.writeframes(raw.tobytes())
 print(n,round(len(raw)/rate,3))
