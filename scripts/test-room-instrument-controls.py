"""Render and exercise the shared-room adapter for the whole register in Chromium."""
import argparse
import functools
import http.server
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('ids', nargs='*', help='Equipment IDs (all by default)')
parser.add_argument('--browser', help='Use an installed Chromium executable')
parser.add_argument('--assets', choices=['dist', 'public'], default='dist')
parser.add_argument('--sessions', action='store_true', help='Check multiple benches and restore their state across a reload')
parser.add_argument('--workflows', action='store_true', help='Check phase controls, view changes, reloading and run history')
args = parser.parse_args()


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with tempfile.TemporaryDirectory() as directory:
    base = Path(directory)
    (base / 'equipment-revised').symlink_to(ROOT / args.assets / 'equipment-revised')
    (base / 'simulations' / 'crystal-palace').mkdir(parents=True)
    (base / 'simulations' / 'crystal-palace' / 'working-models').symlink_to(
        ROOT / args.assets / 'simulations' / 'crystal-palace' / 'working-models')
    (base / 'index.html').write_text('<!doctype html><title>Instrument checks</title>')
    subprocess.run([ROOT / 'node_modules/.bin/esbuild', 'scripts/equipment/check-room-instrument.mjs',
                    '--bundle', '--format=esm', '--outfile=' + str(base / 'check.js')], cwd=ROOT, check=True)
    if args.workflows:
        subprocess.run([ROOT / 'node_modules/.bin/esbuild', 'scripts/equipment/check-station-workflows.mjs',
                        '--bundle', '--format=esm', '--outfile=' + str(base / 'workflows.js')], cwd=ROOT, check=True)
    handler = functools.partial(QuietHandler, directory=directory)
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as playwright:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = playwright.chromium.launch(executable_path=args.browser, args=['--enable-unsafe-swiftshader'])
        page = browser.new_page()
        page.route('https://**/*', lambda route: route.abort())
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        ids = page.evaluate("async()=>{window.fixture=await import('/check.js');return fixture.ids;}")
        failed = []
        if args.sessions:
            page.evaluate('()=>fixture.benchSessions(false)')
            page.reload()
            page.evaluate("async()=>{window.fixture=await import('/check.js');return fixture.benchSessions(true)}")
            print('Working detail, cabinet identity, distance transitions, concurrent operation, pause and reload passed.', flush=True)
        if args.workflows:
            for reloaded in [False, True]:
                page.reload()
                result = page.evaluate("async r=>(await import('/workflows.js')).verify(r)", reloaded)
                retained = result.pop('retainedRaw', None)
                if retained is not None:
                    # Actual browser navigation/back in the isolated profile.
                    # The JS fixture separately injects persisted lifecycle
                    # events to guarantee that the cancellation path runs.
                    page.goto('about:blank')
                    page.go_back()
                    if page.evaluate("localStorage.getItem('palace.pilot.1')") != retained:
                        raise RuntimeError('Browser Back lost the retained active run')
                    result['browserBackRetained'] = True
                    page.evaluate("async()=>{window.fixture=await import('/check.js');}")
                print('Workflow check', json.dumps(result), flush=True)
        for device in args.ids or ([] if args.sessions or args.workflows else ids):
            try:
                result = page.evaluate('id=>fixture.check(id)', device)
                print(device, json.dumps(result), flush=True)
            except Exception as error:
                failed.append(device)
                print(device, str(error), file=sys.stderr, flush=True)
        browser.close()
        if failed:
            sys.exit('Failed instruments: ' + ', '.join(failed))
