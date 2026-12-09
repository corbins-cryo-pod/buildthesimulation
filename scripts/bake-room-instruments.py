"""Build standalone resting equipment geometry from the pinned interactive exhibits."""
import argparse
import base64
import concurrent.futures
import functools
import gzip
import hashlib
import http.server
import json
from pathlib import Path
import re
import struct
import subprocess
import tempfile
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/simulations/crystal-palace/working-models'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('ids', nargs='*')
parser.add_argument('--browser', help='Chromium executable')
parser.add_argument('--jobs', type=int, default=3)
args = parser.parse_args()
OUT.mkdir(parents=True, exist_ok=True)
records = json.loads((ROOT / 'src/lib/crystal-palace/instrument-packages.json').read_text())


def expected_roots(equipment_id):
    # Some packages publish both inline and standalone copies of the same GLB.
    folder = ROOT / 'public/equipment-revised' / equipment_id
    hashes = {hashlib.sha256(path.read_bytes()).digest() for path in folder.rglob('*.glb')}
    for field in ('entry', 'script'):
        name = records[equipment_id].get(field)
        if name:
            source = (folder / name).read_bytes()
            for encoded in re.findall(rb'Z2xURg[A-Za-z0-9+/=]+', source):
                hashes.add(hashlib.sha256(base64.b64decode(encoded, validate=True)).digest())
    # A few exhibits assemble the binary payload programmatically.
    return max(1, len(hashes))


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def generate(ids, address):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.browser)
        for equipment_id in ids:
            page = browser.new_page()
            try:
                page.route('https://**/*', lambda route: route.abort())
                page.goto(address)
                encoded = page.evaluate("async args => (await import('/bake.js')).bake(...args)",
                                        [equipment_id, expected_roots(equipment_id)])
                data = base64.b64decode(encoded, validate=True)
                length = struct.unpack_from('<I', data, 12)[0]
                header = json.loads(data[20:20+length])
                assert header['scenes'][0]['extras']['equipmentBounds'] and header['meshes']
                compressed = gzip.compress(data, compresslevel=6, mtime=0)
                with tempfile.NamedTemporaryFile(dir=OUT, delete=False) as file:
                    file.write(compressed)
                Path(file.name).replace(OUT / (equipment_id + '.glb.gz'))
                print(equipment_id, len(compressed), flush=True)
            finally:
                page.close()
        browser.close()


with tempfile.TemporaryDirectory() as directory:
    base = Path(directory)
    (base / 'index.html').write_text('<!doctype html><title>Equipment model bake</title>')
    (base / 'equipment-revised').symlink_to(ROOT / 'public/equipment-revised')
    subprocess.run([ROOT / 'node_modules/.bin/esbuild', 'scripts/equipment/bake-room-instrument.mjs',
                    '--bundle', '--format=esm', '--outfile=' + str(base / 'bake.js')], cwd=ROOT, check=True)
    handler = functools.partial(Handler, directory=directory)
    ids = args.ids or list(records)
    jobs = min(args.jobs, len(ids))
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
        with concurrent.futures.ThreadPoolExecutor(max_workers=jobs) as pool:
            for future in [pool.submit(generate, ids[i::jobs], url) for i in range(jobs)]:
                future.result()
