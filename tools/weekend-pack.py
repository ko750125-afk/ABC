import json,wave
from pathlib import Path
import numpy as np
cuts={"coco":[0,1.18,3.67,6.2,7.76,9.1,10.52,11.86,13.34,14.77,16.5,18.0,19.46],"pip":[0,1.34,4.04,6.08],"lumi":[0,7.66,14.92,22.74,28.77,37.13,45.17,53.0,58.33,64.22,71.3,78.66,85.94,90.97,98.26,104.78,109.77,115.04]}
out=Path("public/weekend");out.mkdir(exist_ok=True)
for actor,positions in cuts.items():
 p=Path("output/gemini/weekend-new")/actor
 ids=json.loads(p.with_suffix(".json").read_text(encoding="utf8"))["ids"]
 with wave.open(str(p.with_suffix(".wav"))) as w:
  rate=w.getframerate()
  x=np.frombuffer(w.readframes(w.getnframes()),dtype="<i2")
 positions=positions+[len(x)/rate]
 assert len(ids)==len(positions)-1,(actor,len(ids),len(positions))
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


# Reuse the previously verified Coco take for the same farewell.
from shutil import copyfile
copyfile('public/day05/d5bye.wav',str(out/'d7bye.wav'))
