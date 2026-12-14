"""Spot checks against 1,500 explicit steps and graph/driver integrity tests."""
from experiment import *
def verify(root):
    folder=root/str(seeds[0])
    checks={'pairs':['sum0','fit0'],'pop':['packed256']}
    combined={}
    for name,tags in checks.items():
        plan=json.loads((folder/name/'plan.json').read_text())
        combined.update({tag:plan[tag]for tag in tags})
    replay(folder,combined,'reference',mode='full')
    for name,tags in checks.items():
        for tag in tags:
            for ext in ['.txt','.csv']:
                assert (folder/name/(tag+ext)).read_bytes()==(folder/'reference'/(tag+ext)).read_bytes()
    print('Reference events and transmissions agree for all three commands')
if __name__=='__main__':verify(Path(sys.argv[1]))
