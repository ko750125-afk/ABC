import json,wave
from pathlib import Path
import numpy as np
cuts={"coco":[0,1.91,3.22,5.68,7.36,9.24,11.0,12.42,14.69,16.88,19.42,21.05,22.46],"pip":[0,1.22,3.64,5.67,8.12],"lumi":[0,5.95,13.83,21.58,27.32,33.15,36.72,43.44,50.02,55.46]}
out=Path("public/day04");out.mkdir(exist_ok=True)
for actor,positions in cuts.items():
 p=Path("output/gemini/day04-new")/actor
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
with wave.open("output/gemini/day04-new/vowels.wav") as w:
 rate=w.getframerate()
 raw=w.readframes(w.getnframes())
for name,a,b in [("d4vA",0,1.16),("d4vI",1.16,2.70),("d4panBlend",2.70,4.04),("d4pinBlend",4.04,None)]:
 samples=raw[round(a*rate)*2:(round(b*rate)*2 if b else None)]
 with wave.open(str(out/(name+".wav")),"wb") as w:
  w.setparams((1,2,rate,0,"NONE","NONE"));w.writeframes(samples)

with wave.open("output/gemini/day04-new/alphabet.wav") as w:
 rate=w.getframerate();raw=w.readframes(w.getnframes())
for name,a,b in [("d4I",0,1.96),("d4N",1.96,None)]:
 samples=raw[round(a*rate)*2:(round(b*rate)*2 if b else None)]
 with wave.open(str(out/(name+".wav")),"wb") as w:
  w.setparams((1,2,rate,0,"NONE","NONE"));w.writeframes(samples)
