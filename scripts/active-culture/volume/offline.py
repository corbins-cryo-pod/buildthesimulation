"""Assemble the same static site with no external data or font requests."""
import json, sys, re
from pathlib import Path
src=Path('public/models/cortex/validation/culture')
dest=src/'volume'
page=Path('public/simulations/crystal-palace/validation/culture/active/steering/network/volume/index.html')
out=Path(sys.argv[1]);assets=Path(sys.argv[2]) if len(sys.argv)>2 else dest
files={p.stem:json.loads(p.read_text()) for p in assets.glob('*.json')}
s=page.read_text().replace('@import url("/models/cortex/validation/culture/replay/fonts.css");',(src/'replay/fonts.css').read_text())
s=re.sub('<a id="(?:prev|address)".*?</a>', '', s)
s=s[:s.index('<script type="module"')]
js='\n'.join(re.sub(r'^import .*?;\n','', (dest/f).read_text(), flags=re.MULTILINE).replace('export function ','function ').replace('export async function ','async function ') for f in ['geometry.js','draw.js','player.js'])
s+='<script>\n"use strict";\n'+js+'\nconst FILES='+json.dumps(files,separators=(',',':'))+';\n'
s+='window.ready=start(FILES.culture,async key=>FILES[key]).catch(e=>{document.getElementById("progress").textContent=e.message;throw e;});\n</script>\n'
s+='<!-- '+(src/'replay/FONT-LICENSES.txt').read_text()+' -->\n</body></html>\n'
out.write_text(s)
