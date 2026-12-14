"""Self-contained, offline interactive replay with an optional preceding study."""
from pathlib import Path
import re,sys,html
base=Path('public/models/cortex/validation/culture')
page=Path('public/simulations/crystal-palace/validation/culture/active/steering/network/timing/index.html')
def offline(previous=None):
    source=page.read_text().split('<script type="module"')[0]
    source=re.sub('<nav>.*?</nav>','',source)
    source=source.replace('@import url("/models/cortex/validation/culture/replay/fonts.css");',(base/'replay/fonts.css').read_text())
    if previous:
        before=previous.read_text()
        assert '<title>What if every neuron had an electrode?'in before
        section='<details><summary>Open the earlier access, shank and field studies</summary><iframe title="Earlier studies" loading="lazy" style="width:100%;height:85vh;border:0" srcdoc="'+html.escape(before,quote=True)+'"></iframe></details>'
        source=source.replace('<footer>',section+'<footer>')
    folder=base/'timing'
    js='\n'.join(re.sub(r'^import .*?;\n','',(folder/file).read_text(),flags=re.M).replace('export function ','function ').replace('export const ','const ')for file in ['model.js','view.js','app.js'])
    data=','.join((folder/(k+'.json')).read_text()for k in 'ABC')
    source+='<script>\n"use strict";\n'+js+'\nwindow.ready=Promise.resolve(start(['+data+'].map(readCulture)));\n</script>\n'
    return source+'<!-- '+(base/'replay/FONT-LICENSES.txt').read_text()+' -->\n</body></html>\n'
if __name__=='__main__':Path(sys.argv[1]).write_text(offline(Path(sys.argv[2])if len(sys.argv)>2 else None))
