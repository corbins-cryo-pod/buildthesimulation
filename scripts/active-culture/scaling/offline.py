"""Build a self-contained version using the same code, geometry, events and fonts."""
from pathlib import Path
import json,re,sys
base=Path('public/models/cortex/validation/culture')
page=Path('public/simulations/crystal-palace/validation/culture/active/steering/network/scaling/index.html')
def bundle():
    return '\n'.join(re.sub(r'^import .*?;\n','',(base/f).read_text(),flags=re.M).replace('export function ','function ') for f in
                       ['volume/geometry.js','volume/draw.js','scaling/model.js','scaling/app.js'])
def data(src=base/'scaling/study.json'):
    culture=json.loads((base/'volume/culture.json').read_text())
    for k,d in culture['models'].items():
        stage='clear'if k=='plate'else'sparse'
        model={a:d[a]for a in ['width','thickness','bodies','sites']}
        model['states']={stage:d['states'][stage]}
        if k=='quad':model['states']['sheath']=d['states']['sheath']
        culture['models'][k]=model
    return 'const D='+src.read_text().strip()+',C='+json.dumps(culture,separators=(',',':'))+';\n'
if __name__=='__main__':
    html=re.sub('<nav>.*?</nav>','',page.read_text().split('<script type="module"')[0])
    html=html.replace('@import url("/models/cortex/validation/culture/replay/fonts.css");',(base/'replay/fonts.css').read_text())
    html+='<script>\n"use strict";\n'+bundle()+'\n'+data()
    html+='window.ready=Promise.resolve(start(D,C));\n</script>\n'
    html+='<!-- '+(base/'replay/FONT-LICENSES.txt').read_text()+' -->\n</body></html>\n'
    Path(sys.argv[1]).write_text(html)
