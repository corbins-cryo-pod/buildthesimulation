"""Optional browser smoke test for the standalone HTML or an Astro preview URL.

Requires Python Playwright and its Chromium browser. No server or website
credentials are needed for the local file. Downloads stay in the test context.
"""
import argparse
import csv
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(page, url):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(90000)
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_function(
        "()=>document.getElementById('cochlea-lab')?.shadowRoot?.getElementById('lcLoading')?.hidden"
    )
    root = "const r=document.getElementById('cochlea-lab').shadowRoot;const el=id=>r.getElementById('lc'+id);"

    def wait(condition):
        page.wait_for_function("()=>{" + root + "return " + condition + "}")

    def control(name):
        return page.locator("#lc" + name)

    def click(name):
        control(name).click()

    def pause():
        wait("el('Loading').hidden && parseFloat(el('Time').textContent)>.09")
        if "Pause" in control("Pause").inner_text():
            click("Pause")
        wait("el('Status').textContent.includes('Paused')")

    def download(name):
        with page.expect_download() as pending:
            click(name)
        with pending.value.path().open(encoding="utf-8", newline="") as file:
            return list(csv.reader(file))

    wait("parseFloat(el('Time').textContent)>.21")
    assert control("Style").input_value()=="ticks"
    assert page.locator("#nav").is_hidden()
    assert page.locator(".lc-study").count()==5
    assert control("Array").locator("option").count()==6
    pause()
    first = float(control("Time").text_content().split()[0])
    click("Step")
    wait(f"parseFloat(el('Time').textContent)>{first + 0.003}")
    assert abs(float(control("Time").text_content().split()[0]) - first - .005) < .0001
    for key in ["Organ", "Analog", "Scope"]:
        assert control(key).evaluate(
            """c=>{
              const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
              let n=0;
              for(let j=0;j<p.length;j+=16)if(p[j]>104)n++;
              return n>100;
            }"""
        ), key
    for width in (320, 390, 900, 1280):
        page.set_viewport_size({"width": width, "height": 800})
        wait("document.body.scrollWidth<=innerWidth")
        if width < 730:
            control("Mini").wait_for(state="visible")
    page.set_viewport_size({"width": 1380, "height": 900})
    data = download("All")
    assert len(data) == 31501 and data[1][2] == "G00001" and data[-1][2] == "G31500"
    start, stop = map(int, data[1][:2])
    assert all(sum(map(int, row[7:10])) == int(row[10]) for row in data[1:])
    raster = download("Events")
    assert len(raster) > 1 and all(start <= int(row[0]) < stop for row in raster[1:])
    print("Verified opening views, 31,500 rows, timebase and spike counts")

    control("ID").fill("27777")
    click("Find")
    assert "G27777" in control("Focus").text_content()
    click("Nearby")
    click("Add")
    click("Move")
    wait("el('Hit').textContent.includes('G27777')")
    control("Threshold").fill("-80")
    high = download("Export")
    control("Threshold").fill("-3")
    low = download("Export")
    assert all(a[1::2] == b[1::2] for a, b in zip(high, low))
    assert high != low and len(high[0]) == 7
    control("Style").select_option("sites")
    bank = download("Sites")
    assert len(bank[0]) == 65 and "G27777_uV" in bank[0]
    assert len(bank) == len(high)
    control("Style").select_option("ticks")
    click("Across")
    control("Signal").select_option("silence")
    control("Baseline").uncheck()
    pause()
    assert len(download("Events")) == 1
    assert all(int(row[10]) == 0 for row in download("All")[1:])
    print("Verified movable electrodes, threshold independence, 32 site voltages and silence")

    click("Single")
    wait("el('Loading').hidden&&el('Time').textContent==='0.113 s'")
    pause()
    assert control("Pitch").text_content() == "1 pulse"
    cohort = download("All")[1:]
    assert sum(int(row[9]) for row in cohort) > 0
    assert all(int(row[7]) == 0 and int(row[8]) == 0 for row in cohort)
    click("Take")
    wait("r.getElementById('chapters').value==='population'&&r.getElementById('busy').hidden")
    assert page.locator("#fiberNumber").input_value() == "27777"
    page.locator('#nav [data-id="live"]').click()
    wait("!r.getElementById('organLive').hidden")
    assert control("ID").input_value() == "27777"
    for view in ("atlas", "rows", "soma", "whole"):
        button = page.locator(f'#organLive [data-view="{view}"]')
        button.click()
        assert button.get_attribute("aria-pressed") == "true", view
    assert not errors, errors
    print("Verified single pulse, Nerve handoff and live return")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", help="Local HTML path or preview URL")
    parser.add_argument("--browser", default=None, help="Optional local Chromium executable")
    args = parser.parse_args()
    target = args.source if "://" in args.source else Path(args.source).resolve().as_uri()
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=args.browser, args=["--disable-webgl"])
        try:
            check(browser.new_page(viewport={"width": 1380, "height": 900}), target)
        finally:
            browser.close()
