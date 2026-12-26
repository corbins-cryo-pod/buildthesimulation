#!/usr/bin/env python3
"""Exercise the Astro route and its downloadable copy with Playwright Chromium."""
import argparse
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('origin', help='Site origin, e.g. http://localhost:4321')
args = parser.parse_args()
url = args.origin.rstrip('/') + '/simulations/optogenetics/'
offline = Path(__file__).resolve().parents[3] / 'public/downloads/optogenetics-laboratory.html.txt'


def ready(page):
    page.wait_for_function('window.OptoLab && window.OptoAdvanced && !document.getElementById("opto-start")')


def chapter(page, name):
    page.wait_for_selector(f'#tab-{name}[aria-pressed="true"]')
    assert page.locator('.lab-index [aria-pressed="true"]').count() == 1


def run_short_trial(page):
    page.evaluate('''() => {
        const c = OptoAdvanced.getConfig();
        Object.assign(c.experiment, { durationMs: 80, onsetMs: 20, trainDurationMs: 40, dtMs: .01 });
        c.drive.endMs = 75;
        OptoAdvanced.setConfig(c);
    }''')
    page.click('#adv-run')
    page.wait_for_function('!OptoAdvanced.isBusy()', timeout=90000)
    result = page.evaluate('OptoAdvanced.getResult()?.summaries[0]')
    assert result and result['illuminatedEvents'] == 0 and result['baselineEpochEvents'] == 2, result
    return result


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'))
    context = browser.new_context(color_scheme='light', reduced_motion='reduce')
    errors = []
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    ready(page)
    page.evaluate('document.fonts.ready')
    chapter(page, 'advanced')
    assert page.locator('h1').count() == 1
    assert page.locator('.lab-index button').count() == 5
    assert page.evaluate('''() => {
        const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
        return new Set(ids).size === ids.length &&
            [...document.querySelectorAll('.lab-sections-nav a')].every(a => ids.includes(a.hash.split('/')[1]));
    }''')
    page.click('[data-lab-guide]')
    page.keyboard.press('Escape')
    assert not page.locator('.lab-guide').is_visible()
    page.click('[data-lab-guide]')
    page.click('.lab-guide a[href="#neuron"]')
    chapter(page, 'neuron')
    page.click('a[href="#neuron/recordings"]')
    page.wait_for_selector('#recordings:focus')
    page.click('#tab-clamp')
    chapter(page, 'clamp')
    assert abs(page.locator('.lab-title').bounding_box()['y'] + page.locator('.lab-title').bounding_box()['height']) < 2
    page.go_back()
    chapter(page, 'neuron')
    page.wait_for_selector('#recordings:focus')
    page.go_forward()
    chapter(page, 'clamp')
    print('Chapter links, guide, focus, back and forward passed.')

    page.goto(url + '#advanced/adv-release-verification')
    page.reload()
    ready(page)
    page.wait_for_selector('#adv-release-verification[open]:focus')
    page.click('#tab-advanced')
    assert page.url.endswith('#advanced')
    for name in ('sweep', 'evidence', 'neuron', 'clamp', 'advanced'):
        page.click('#tab-' + name)
        chapter(page, name)
        for width in (1440, 900, 768, 390, 320):
            page.set_viewport_size({'width': width, 'height': 844})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (name, width)
    page.click('a[href="#advanced/array-controls"]')
    page.wait_for_selector('#array-toggle[aria-expanded=true]')
    assert page.locator('#array-controls summary').first.is_visible()
    page.click('#array-toggle')
    assert not page.locator('#array-controls summary').first.is_visible()
    page.click('#themeToggle')
    page.wait_for_selector('html[data-theme=dark]')
    print('Bookmarks, responsive controls and site theme passed.')

    calculated = run_short_trial(page)
    with page.expect_download() as download:
        page.click('a[download]')
    assert download.value.suggested_filename == 'Optogenetics-Laboratory.html', download.value.suggested_filename
    assert download.value.path().read_bytes() == offline.read_bytes()
    standalone = context.new_page()
    standalone.on('pageerror', lambda error: errors.append(str(error)))
    requests = []
    standalone.on('request', lambda req: requests.append(req.url))
    context.set_offline(True)
    standalone.set_content(offline.read_text(encoding='utf-8'))
    ready(standalone)
    assert run_short_trial(standalone) == calculated
    assert not [req for req in requests if req.startswith(('http:', 'https:'))]
    assert not errors, errors
    print('Hosted and offline calculations match. The download is self-contained.')
    browser.close()
