"""Create a portable, offline copy. Optionally include the preceding lab."""
from pathlib import Path
import sys,json,re,html,base64
base=Path('public/models/cortex/validation/culture')
page=Path('public/simulations/crystal-palace/validation/culture/active/steering/network/fabrication/index.html')
def offline(previous=None):
    source=page.read_text().split('<script type="module"')[0]
    source=re.sub('<nav>.*?</nav>','',source)
    source=source.replace('@import url("/models/cortex/validation/culture/replay/fonts.css");',(base/'replay/fonts.css').read_text())
    if previous:
        before=previous.read_text()
        assert '<title>Where should 256 contacts go?'in before
        older='<details><summary>Explore the earlier placement and field studies</summary><iframe title="Earlier studies" loading="lazy" style="width:100%;height:85vh;border:0" srcdoc="'+html.escape(before,quote=True)+'"></iframe></details>'
        source=source.replace('<footer>',older+'<footer>')
    d=base/'fabrication'
    source=source.replace('/models/cortex/validation/culture/fabrication/monitor.svg','data:image/svg+xml;base64,'+base64.b64encode((d/'monitor.svg').read_bytes()).decode())
    js='\n'.join(re.sub(r'^import .*?;\n','',(d/name).read_text(),flags=re.M).replace('export function ','function ').replace('export const ','const ')for name in ['model.js','view.js','app.js'])
    r=json.loads((base/'reach/study.json').read_text())
    reach=json.dumps(dict(cultures=[{k:c[k]for k in ('xyz','seed')}for c in r['cultures']]),separators=(',',':'))
    source+='<script>\n"use strict";\n'+js+'\nwindow.ready=Promise.resolve(start(connect('+(d/'results.json').read_text()+','+(d/'routes.json').read_text()+','+reach+')));\n</script>\n'
    return source+'<!-- '+(base/'replay/FONT-LICENSES.txt').read_text()+' -->\n</body></html>\n'
if __name__=='__main__':Path(sys.argv[1]).write_text(offline(Path(sys.argv[2])if len(sys.argv)>2 else None))
