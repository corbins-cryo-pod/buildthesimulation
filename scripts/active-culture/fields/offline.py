"""Build one self-contained HTML report with local fonts and no network dependencies."""
from pathlib import Path
import json,re,sys
base=Path('public/models/cortex/validation/culture')
page=Path('public/simulations/crystal-palace/validation/culture/active/steering/network/fields/index.html')
def offline():
    html=re.sub('<nav>.*?</nav>','',page.read_text().split('<script type="module"')[0])
    html=html.replace('@import url("/models/cortex/validation/culture/replay/fonts.css");',(base/'replay/fonts.css').read_text())
    code='\n'.join(re.sub(r'^import .*?;\n','',(base/'fields'/f).read_text(),flags=re.M).replace('export function ','function ').replace('export const ','const ')for f in ['model.js','trials.js','app.js'])
    data=(base/'fields/results.json').read_text()
    r=json.loads((base/'reach/study.json').read_text())
    reach=json.dumps(dict(layout=r['layout'],cultures=[{k:c[k]for k in ('xyz','omitted','seed')}for c in r['cultures']]),separators=(',',':'))
    html+='<script>\n"use strict";\n'+code+'\nwindow.ready=Promise.resolve(start(attach('+data+','+reach+')));\n</script>\n'
    return html+'<!-- '+(base/'replay/FONT-LICENSES.txt').read_text()+' -->\n</body></html>\n'
if __name__=='__main__':Path(sys.argv[1]).write_text(offline())
