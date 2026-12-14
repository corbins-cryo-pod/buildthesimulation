"""Build an offline architecture viewer. Embed the earlier field laboratory intact."""
from pathlib import Path
import sys,json,re,html,subprocess,tempfile,base64
base=Path('public/models/cortex/validation/culture')
page=Path('public/simulations/crystal-palace/validation/culture/active/steering/network/architecture/index.html')
def offline(previous,data):
    before=previous.read_text()
    assert '<title>What limits single-neuron selectivity?'in before
    source=page.read_text().split('<script type="module"')[0]
    source=re.sub('<nav>.*?</nav>','',source)
    source=source.replace('@import url("/models/cortex/validation/culture/replay/fonts.css");',(base/'replay/fonts.css').read_text())
    source=source.replace('/models/cortex/validation/culture/architecture/layout.svg','data:image/svg+xml;base64,'+base64.b64encode((base/'architecture/layout.svg').read_bytes()).decode('ascii'))
    older='<details><summary>Open Field Studies and the trial scorer</summary><iframe title="Field studies" loading="lazy" id="previous" srcdoc="'+html.escape(before,quote=True)+'"></iframe></details>'
    source=re.sub('<section id="archive">.*?</section>',lambda m:older,source)
    js='\n'.join(re.sub(r'^import .*?;\n','',(base/'architecture'/name).read_text(),flags=re.M).replace('export function ','function ').replace('export const ','const ')for name in ['study.js','view.js','app.js'])
    r=json.loads((base/'reach/study.json').read_text())
    reach=json.dumps(dict(layout=r['layout'],cultures=[{k:c[k]for k in ('xyz','omitted','seed')}for c in r['cultures']]),separators=(',',':'))
    source+='<script>\n"use strict";\n'+js+'\nwindow.ready=Promise.resolve(start(connect('+data.read_text()+','+reach+')));\n</script>\n'
    return source+'<!-- '+(base/'replay/FONT-LICENSES.txt').read_text()+' -->\n</body></html>\n'
if __name__=='__main__':
    with tempfile.TemporaryDirectory()as tmp:
        if len(sys.argv)>2:previous=Path(sys.argv[2])
        else:
            previous=Path(tmp)/'prior.html'
            subprocess.run([sys.executable,Path(__file__).resolve().parents[1]/'fields/offline.py',previous],check=True)
        text=offline(previous,Path(sys.argv[3])if len(sys.argv)>3 else base/'architecture/study.json')
        Path(sys.argv[1]).write_text(text)
