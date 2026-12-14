"""Self-contained mobile and desktop copy of the site report."""
from pathlib import Path
import re,sys
base=Path('public/models/cortex/validation/culture')
page=Path('public/simulations/crystal-palace/validation/culture/active/steering/network/reach/index.html')
def build():
    html=re.sub('<nav>.*?</nav>','',page.read_text().split('<script type="module"')[0])
    html=html.replace('@import url("/models/cortex/validation/culture/replay/fonts.css");',(base/'replay/fonts.css').read_text())
    code='\n'.join(re.sub(r'^import .*?;\n','',(base/'reach'/f).read_text(),flags=re.M).replace('export function ','function ')for f in ('model.js','app.js'))
    data=(base/'reach/study.json').read_text()
    html+='<script>\n"use strict";\n'+code+'\nwindow.ready=Promise.resolve(start('+data+'));\n</script>\n'
    return html+'<!-- '+(base/'replay/FONT-LICENSES.txt').read_text()+' -->\n</body></html>\n'
if __name__=='__main__':Path(sys.argv[1]).write_text(build())
