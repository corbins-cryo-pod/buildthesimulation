"""Recorded one-cell current-clamp and human organoid literature comparisons."""
import numpy as np,json,subprocess,sys
from pathlib import Path
def check(root,mode):
    sweeps={};lines=''
    for f in sorted(Path('public/models/cortex/validation').glob('sweep-*.json')):
        p=json.loads(f.read_text());s=p['sweep'];v=np.array(p['raw'])+p['offset'];times=[]
        for i in np.where((v[:-1]<-25)&(v[1:]>=-25))[0]:
            t=(i+(-25-v[i])/(v[i+1]-v[i]))*p['sampleMs']-p['start']
            if 0<=t<p['duration']+10 and (not times or t-times[-1]>=2):times.append(round(float(t),3))
        sweeps[s]=dict(amp=p['amp'],duration=p['duration'],recorded=len(times),times=times,predictions=[])
        lines+=' '.join(map(str,[s,p['start']*100,p['duration']*100,p['tail']*100,round(100*p['sampleMs']),p['bias'],p['amp']]))+'\n'
    stdout=subprocess.check_output([root/mode/'clamp'],input=lines,text=True)
    for line in stdout.splitlines():
        s,k,count,latency,base=line.split()
        sweeps[int(s)]['predictions'].append([int(count),float(latency),float(base)])
    for s,v in sweeps.items():print(mode,s,v['recorded'],sorted(set(p[0] for p in v['predictions'])))
    return sweeps
def summarize(root):
    a=np.loadtxt(root/'speeds.txt')
    gains=[]
    for g in np.unique(a[:,0]):
        group=a[a[:,0]==g];assert len(group)==15
        times=group[:,3::2];peaks=group[:,4::2];d=np.arange(16)*7.5
        speed=[float(.001/np.polyfit(d,t,1)[0])for t in times]
        r2=[float(np.corrcoef(d,t)[0,1]**2)for t in times]
        gains.append(dict(gain=float(g),speeds=speed,minPeak=group[:,2].tolist(),r2=r2,valid=int((group[:,2]>=0).sum()),mean=float(np.mean(speed))))
        print(g,round(np.mean(speed),4),np.min(r2),gains[-1]['valid'])
    eligible=[z for z in gains if z['valid']==15 and min(z['r2'])>.8]
    assert min(eligible,key=lambda z:abs(z['mean']-.41))['gain']==2.5
    data=dict(sweeps=check(root,'.'),alternative=check(root,'faster'),gains=gains)
    (root/'benchmark.json').write_text(json.dumps(data)+'\n')
if __name__=='__main__':summarize(Path(sys.argv[1]))
