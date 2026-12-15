"""Matched stability and synapse controls at 3.5 micrometers."""
from arrange import *
import subprocess
def controls(root,s):
    f=root/str(s);g=f/'inward'
    for delta in [2,5]:subprocess.run([root/'fitlocal',g,'32',str(delta)],check=True)
    prior=(f/'plan.txt').read_text().splitlines()
    selected=[line for line in prior if line.split()[0].startswith(('m','d2_','d5_','r2_','r5_','off5000'))]
    assert len(selected)==160
    (g/'controls.txt').write_text('\n'.join(selected)+'\n')
    subprocess.run([root/'replay',g,g/'controls.txt'],check=True)
if __name__=='__main__':
    for s in seeds:controls(Path(sys.argv[1]),s)
