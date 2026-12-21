import json,wave
from pathlib import Path
import numpy as np
cuts={"coco":[0,1.67,3.89,5.97,7.62,10.09,12.54,14.29,16.95,19.5,21.36,23.1,24.82],"pip":[0,1.34,3.52,5.72],"lumi":[0,4.3,10.44,16.11,22.12,27.38,32.22,38.24,41.88,47.63,51.81,54.88,60.3]}
out=Path("public/day05");out.mkdir(exist_ok=True)
for actor,positions in cuts.items():
 p=Path("output/gemini/day05-new")/actor
 ids=json.loads(p.with_suffix(".json").read_text())["ids"]
 with wave.open(str(p.with_suffix(".wav"))) as w:
  rate=w.getframerate()
  x=np.frombuffer(w.readframes(w.getnframes()),dtype="<i2")
 positions=positions+[len(x)/rate]
 assert len(ids)==len(positions)-1
 for name,start,end in zip(ids,positions,positions[1:]):
  raw=x[int(start*rate):int(end*rate)].astype(float)
  energy=np.sqrt(np.mean(raw[:len(raw)//120*120].reshape(-1,120)**2,axis=1))
  v=np.where(energy>85)[0]
  if len(v)==0:raise ValueError(name)
  raw=raw[max(0,v[0]*120-2400):min(len(raw),v[-1]*120+3600)]
  raw*=min(3,26000/max(abs(raw)))
  with wave.open(str(out/(name+".wav")),"wb") as w:
   w.setparams((1,2,rate,0,"NONE","NONE"));w.writeframes(np.pad(raw,(480,1200)).astype("<i2").tobytes())
 print(actor,len(ids))
with wave.open("output/gemini/day05-new/alphabet.wav") as w:
 rate=w.getframerate();raw=w.readframes(w.getnframes())
for name,a,b in [("d5D",0,2.05),("d5O",2.05,None)]:
 samples=raw[round(a*rate)*2:(round(b*rate)*2 if b else None)]
 with wave.open(str(out/(name+".wav")),"wb") as w:
  w.setparams((1,2,rate,0,"NONE","NONE"));w.writeframes(samples)



with wave.open("output/gemini/day05-new/phonics.wav") as w:
 rate=w.getframerate();raw=w.readframes(w.getnframes())
for name,a,b in [("d5PhS",0,1.5),("d5PhP",1.5,3),("d5PhO",3,None)]:
 samples=raw[round(a*rate)*2:(round(b*rate)*2 if b else None)]
 with wave.open(str(out/(name+".wav")),"wb") as w:
  w.setparams((1,2,rate,0,"NONE","NONE"));w.writeframes(samples)
