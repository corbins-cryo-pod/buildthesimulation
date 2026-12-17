"""Check phase interpolation at held-out times and compare local light budgets."""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
from run import HERE, DESIGN
from film import names
import csv
import numpy as np
from scipy.interpolate import CubicSpline

def check(item):
    design,_,mode=item.partition('-')
    folder=DESIGN/'pixel'/'work'/mode
    xy=np.load(folder/(design+'-xy.npy'))
    selected=(np.abs(xy[:,0])<=135)&(np.abs(xy[:,1])<=80)
    irradiance=np.load(folder/(design+'-irradiance.npy')).astype(float)
    control=np.load(DESIGN/'pixel'/'work'/(design+'-irradiance.npy')).astype(float)
    assert 0<=irradiance.min() and irradiance.max()<=2.
    global_delta=(irradiance-control).mean(axis=1)
    local_delta=(irradiance-control)[:,selected].mean(axis=1)
    # Compare interpolants fitted only at the even samples against the
    # retained odd samples of each DOP853 dense-output waveform.
    wave=np.load(folder/(design+'-motion.npy'),mmap_mode='r')
    stats=[]
    for phase in (wave[:,:21],wave[:,21:]):
        n=(phase.shape[1]+1)//2
        op=CubicSpline(np.arange(n),np.eye(n))(np.arange(n-1)+.5)
        largest=error=norm=0.
        for frame in phase:
            exact=frame[1::2].astype(float)
            residual=op@frame[::2]-exact
            largest=max(largest,np.max(abs(residual)))
            error+=np.sum(residual**2)
            norm+=np.sum(exact**2)
        stats.extend([largest,np.sqrt(error/norm)])
    row=[design,mode or 'linear',len(xy),selected.sum(),irradiance.mean(),irradiance[:,selected].mean(),
         np.max(abs(global_delta)),np.max(abs(local_delta)),*stats]
    print(*row,flush=True)
    return row

if __name__=='__main__':
    with (HERE/'camera-checks.csv').open('w',newline='') as stream:
        out=csv.writer(stream,lineterminator='\n')
        out.writerow(['design','encoder','sites','central_sites','all_mean_mW_mm2','central_mean_mW_mm2',
                'max_abs_frame_change_vs_linear_all_mW_mm2','max_abs_frame_change_vs_linear_central_mW_mm2',
                'flash_heldout_peak_uA','flash_heldout_relativeRMS','recovery_heldout_peak_uA','recovery_heldout_relativeRMS'])
        for item in names:out.writerow(check(item))
