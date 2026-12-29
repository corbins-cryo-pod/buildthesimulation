"""Check exact deployed atlas and teaching artifacts after a main-branch push."""
import argparse,concurrent.futures,hashlib,json,re,subprocess,time
from pathlib import Path
HOST='https://buildthesimulation.com'
ROOT=Path(__file__).resolve().parents[3]
p=argparse.ArgumentParser()
p.add_argument('--repo',type=Path,default=ROOT)
p.add_argument('--ref',help='Read deployment expectations from this local Git revision instead of the working tree')
p.add_argument('--dist',type=Path,help='Verify the compiled presentation edition rather than original teaching HTML')
p.add_argument('--attempts',type=int,default=1)
p.add_argument('--interval',type=float,default=15)
a=p.parse_args()
public=a.repo/'public'
def expected(path):
    if a.ref: return subprocess.check_output(['git','-C',str(a.repo),'show',a.ref+':'+path])
    if a.dist and path.startswith('public/'): return (a.dist/path.removeprefix('public/')).read_bytes()
    return (a.repo/path).read_bytes()
ledger='src/data/foundry-atlas/lab-releases.json'
apps=json.loads(expected(ledger)) if a.ref or (a.repo/ledger).exists() else {}
def digest(b):return hashlib.sha256(b).hexdigest()
hub='/simulations/foundry/'
def atlas_digest(html):
    payload=re.search(rb'<script[^>]*id="atlas-data"[^>]*>(.*?)</script>',html,re.S)
    assert payload, 'Missing workflow atlas data'
    return digest(payload[1])
atlas_expected=atlas_digest(expected('public'+hub+'index.html' if a.dist else 'src/data/foundry-atlas/atlas.html'))
if not a.dist and not a.ref and (a.repo/'scripts/technical-publication.mjs').is_file():
    p.error('--dist is required to verify the public technical presentation edition')
if a.dist and a.ref: p.error('Choose either --dist or --ref')
if a.dist:
    for route in apps.values(): route['sha256']=digest(expected('public'+route['url']+'index.html'))
def get(path):
    assert re.fullmatch(r'/simulations/(?:[a-z0-9-]+/)+(?:[A-Za-z0-9-]+\.(?:js|css|txt))?',path),path
    return subprocess.check_output(['curl','-fLsS','--max-time','15',HOST+path])
def verify():
    home=get(hub)
    assert atlas_digest(home)==atlas_expected,('Atlas data',atlas_digest(home),atlas_expected)
    for section in (b'atlas', b'physics-guide'):
        assert b'id="'+section+b'"' in home,section
    def check(x):
        url=x['url'];assert url.encode() in home,('hub link',url)
        b=get(url);digest_seen=digest(b)
        assert digest_seen==x['sha256'],(url,digest_seen,x['sha256'])
        return url,digest_seen
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as work:
        verified=list(work.map(check,apps.values()))
    modules=['cleanroom-player.js','cleanroom-player.css','cleanroom-models.js',
             'cleanroom-data.js','cleanroom-silicon.js','cleanroom-flex.js',
             'cleanroom-peripheral.js','cleanroom-retinal.js','cleanroom-gltf.js','cleanroom-buffer.js',
             'cleanroom-world-3d.js','cleanroom-decorator-3d.js','cleanroom-console-3d.js',
             'cleanroom-machines-3d.js','cleanroom-workpiece-3d.js','cleanroom-64d-artwork.js',
             'cleanroom-utah-3d.js','cleanroom-device-profiles-3d.js','cleanroom-retinal-3d.js']
    def check_asset(name):
        url=hub+name
        want=digest(expected('public'+url));seen=digest(get(url))
        assert seen==want,(url,seen,want)
        return name
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as work:
        verified_assets=list(work.map(check_asset,modules))
    print(json.dumps({'status':'PASS','atlas':hub+'#atlas','sha256':atlas_expected,'verifiedLabs':verified,'verifiedCleanroomAssets':verified_assets},indent=2))
for i in range(a.attempts):
    try:verify();break
    except (AssertionError,subprocess.CalledProcessError) as err:
        print(f'Attempt {i+1}: {err}',flush=True)
        if i+1==a.attempts:raise
        time.sleep(a.interval)
