import json,wave
from pathlib import Path
import numpy as np
cuts={"coco":[0,1.54,3.78,5.66,7.42,8.30,9.79,11.33,12.68,13.86,15.06],"pip":[0,2.60,5.96],"lumi":[0,5.74,11.24,18.14,23.80,31.18,36.40,40.72]}
out=Path("public/day02");out.mkdir(exist_ok=True)
for actor,positions in cuts.items():
 p=Path("output/gemini/day02-new")/actor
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

