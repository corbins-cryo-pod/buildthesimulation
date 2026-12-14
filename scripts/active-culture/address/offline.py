"""Inline the same code, XYZ positions, measured events, fonts and notices."""
from pathlib import Path
import json,sys,re
base=Path('public/models/cortex/validation/culture')
page=Path('public/simulations/crystal-palace/validation/culture/active/steering/network/address/index.html')
def bundle():
    return '\n'.join(re.sub(r'^import .*?;\n','',(base/f).read_text(),flags=re.M).replace('export function ','function ') for f in
                     ['volume/geometry.js','address/model.js','address/render.js','address/app.js'])
def data(folder):
    study=json.loads((folder/'study.json').read_text())
    culture=json.loads((base/'volume/culture.json').read_text())
    narrow=culture['models']['narrow']
    culture['models']=dict(narrow={k:narrow[k] for k in ['width','thickness','bodies','sites']})
    return 'const studyData='+json.dumps(study,separators=(',',':'))+',cultureData='+json.dumps(culture,separators=(',',':'))+';\n'
if __name__=='__main__':
    s=page.read_text().split('<script type="module"')[0]
    s=re.sub('<a id="(?:prev|scaling)".*?</a>','',s)
    s=s.replace('@import url("/models/cortex/validation/culture/replay/fonts.css");',(base/'replay/fonts.css').read_text())
    s+='<script>\n"use strict";\n'+bundle()+'\n'+data(base/'address')
    s+='window.ready=Promise.resolve(start(studyData,cultureData));\n</script>\n'
    s+='<!-- '+(base/'replay/FONT-LICENSES.txt').read_text()+' -->\n</body></html>\n'
    Path(sys.argv[1]).write_text(s)
