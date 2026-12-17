"""Supplementary S28 control. Match the central 67 apertures in each frame."""
import sys
sys.dont_write_bytecode=True
from camera import HERE, SPEC, D, field, work, neural, drives
from conductor import Kernel
from pixel import Pixel
from pixel.clip import PairMap, cycle
from scipy.integrate import simpson
import csv, json
import numpy as np

item='S28'
d=next(x for x in SPEC['designs'] if x['id']==item)
xy=np.load(field/(item+'-xy.npy'))
assert np.array_equal(xy,np.load(field/'binary'/(item+'-xy.npy')))
mask=(abs(xy[:,0])<=135)&(abs(xy[:,1])<=80)
assert mask.sum()==67
linear=np.load(field/(item+'-irradiance.npy')).astype(float)
binary=np.load(field/'binary'/(item+'-irradiance.npy')).astype(float)
gain=linear[:,mask].mean(axis=1)/binary[:,mask].mean(axis=1)
assert 0<gain.min()<=gain.max()<=1.
drive=binary*gain[:,None]
delta=abs(drive[:,mask].mean(axis=1)-linear[:,mask].mean(axis=1)).max()
assert delta<1e-10
k=Kernel(d,D)
p=Pixel(d,k.access)
op=PairMap(k,xy)
assert op.abs_bound<1 and op.check()<1e-7
out=work/'central'
out.mkdir(exist_ok=True)
waves=np.empty((75,82,len(xy)),dtype=np.float32)
mean,tol=cycle(p,op,drive,waves=waves)
avg=simpson(waves[:,:21].astype(float),dx=.05,axis=1)
err=np.max(abs(mean-avg))
assert err<1e-6
np.save(out/(item+'-motion.npy'),waves)
np.save(out/(item+'-xy.npy'),xy)
del op,k,p,waves,mean,avg
drives(item,d,'central',work)
neural(item+'-central',True,out)
trial=json.loads((out/(item+'-central-film.json')).read_text())
result={k:v for k,v in trial.items() if k not in ('events','segments')}
result.update(id=item,centralApertures=int(mask.sum()),gap_um=D,peakGainRange=[float(gain.min()),float(gain.max())],
              maxAbsCentralMeanError_mW_mm2=float(delta),meanWholeArray_mW_mm2=float(drive.mean()),
              meanCentral_mW_mm2=float(drive[:,mask].mean()),interpixelResidual_uA=tol,quadratureError_uA=float(err))
(HERE/'local-dose.json').write_text(json.dumps(result,indent=2)+'\n')
with (HERE/'local-dose.csv').open('w',newline='') as stream:
    writer=csv.writer(stream,lineterminator='\n')
    writer.writerow(['frame','gain','central_mean_mW_mm2','linear_central_mean_mW_mm2',
                     'whole_array_mean_mW_mm2','on_spikes','off_spikes','active_axons'])
    for f,seg in enumerate(trial['segments']):
        writer.writerow([f+1,gain[f],drive[f,mask].mean(),linear[f,mask].mean(),drive[f].mean(),*seg])
print(result)
