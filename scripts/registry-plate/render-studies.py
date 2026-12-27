"""Generate the study WebP previews from the same meshes as the inspector.
Requires the site's Node dependencies and Playwright for Python with Chromium.
Run from the project root, optionally passing model numbers to restrict the run.
BTS_CHROMIUM=/path/to/chrome python scripts/registry-plate/render-studies.py 225 265
"""
import base64
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/models/registry-plates"


def node(code, *args):
    return subprocess.check_output(["node", "--input-type=module", "-e", code, *args], cwd=ROOT)


def render(work):
    requested = {int(arg) for arg in sys.argv[1:]}
    records = json.loads(node("""
        import {studies} from './src/lib/registry-plate/study-records.js';
        console.log(JSON.stringify(Object.entries(studies).map(([id,r])=>[id,r.study,r.flat])))
    """))
    if unknown := requested.difference(n for _, n, _ in records):
        raise ValueError(f'Unrecognized models: {sorted(unknown)}')
    script = work / 'studio.js'
    node("""
        import {build} from 'esbuild';
        await build({entryPoints:['scripts/registry-plate/study-preview.js'],
          bundle:true,format:'iife',outfile:process.argv[1]})
    """, str(script))
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('BTS_CHROMIUM') or None,
            args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
        page = browser.new_page()
        page.add_script_tag(path=script)
        for device, number, flat in records:
            if requested and number not in requested:
                continue
            data = page.evaluate('([n,flat]) => draw(n,flat)', [number,flat])
            (work/(device+'.png')).write_bytes(base64.b64decode(data))
        browser.close()
    OUTPUT.mkdir(exist_ok=True, parents=True)
    node("""
        import fs from 'node:fs';
        import path from 'node:path';
        import sharp from 'sharp';
        const [work,out]=process.argv.slice(1);
        for(const name of fs.readdirSync(work).filter(f=>f.endsWith('.png'))){
          await sharp(path.join(work,name)).resize({width:1120}).webp({quality:91,effort:5})
            .toFile(path.join(out,path.parse(name).name+'.webp'));
        }
    """,str(work),str(OUTPUT))


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as directory:
        render(Path(directory))
