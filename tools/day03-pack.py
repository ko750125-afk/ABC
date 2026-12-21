import json,wave
from pathlib import Path
import numpy as np
cuts={"coco":[0,1.10,2.98,4.72,6.20,7.88,9.72,10.68,12.80,15.00,16.39],"pip":[0,1.04,2.90,4.42],"lumi":[0,4.12,9.78,15.20,20.15,24.96,31.22,34.56,38.65,42.73]}
out=Path("public/day03");out.mkdir(exist_ok=True)
for actor,positions in cuts.items():
 p=Path("output/gemini/day03-new")/actor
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



with wave.open("output/gemini/day03-new/alphabet.wav") as w:
 rate=w.getframerate()
 raw=w.readframes(w.getnframes())
for name,a,b in [("d3S",0,1.38),("d3P",1.38,None)]:
 samples=raw[round(a*rate)*2:(round(b*rate)*2 if b else None)]
 with wave.open(str(out/(name+".wav")),"wb") as w:
  w.setparams((1,2,rate,0,"NONE","NONE"))
  w.writeframes(samples)
