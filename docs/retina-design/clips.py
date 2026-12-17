"""Decode the same square field of view at 25 Hz. No footage is fetched."""
import json,subprocess as sp
from pathlib import Path
ROOT=Path(__file__).resolve().parent
MEDIA=ROOT.parents[1]/'public/assets/vision-lab/v1/stimuli'
if not MEDIA.exists():MEDIA=ROOT.parent/'site/public/assets/vision-lab/v1/stimuli'
def export():
    here=ROOT/'work'
    here.mkdir(exist_ok=True)
    records=[]
    for it in json.loads((MEDIA/'manifest.json').read_text()):
        dest=here/(it['id']+'.rgb')
        cmd=['ffmpeg','-hide_banner','-loglevel','error','-threads','1','-i',str(MEDIA/it['src']),
             '-vf',"crop='min(iw,ih)':'min(iw,ih)',scale=240:240:flags=lanczos"+(',fps=25' if it['kind']=='video' else ''),
             '-frames:v','75','-filter_threads','1','-threads','1','-pix_fmt','rgb24','-f','rawvideo','-y',str(dest)]
        sp.run(cmd,check=True)
        n=dest.stat().st_size//(240*240*3)
        assert n>0
        records.append(dict(id=it['id'],title=it['title'],kind=it['kind'],frames=n))
    (here/'manifest.json').write_text(json.dumps(records,indent=2))
    print('Decoded',sum(i['frames'] for i in records),'samples in',len(records),'files.')
if __name__=='__main__':export()
