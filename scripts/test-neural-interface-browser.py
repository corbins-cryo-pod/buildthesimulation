"""Smoke-test a served Astro build with real workers and the browser's JSON exports."""
import argparse
import json
import os
import shutil
from playwright.sync_api import sync_playwright, expect

args = argparse.ArgumentParser()
args.add_argument("--base", default="http://127.0.0.1:8766")
origin = args.parse_args().base.rstrip("/")
expect.set_options(timeout=180_000)

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.environ.get("CHROME_BIN", shutil.which("chromium")),
        args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
    )
    page = browser.new_page(viewport={"width": 1440, "height": 1030}, reduced_motion="reduce")
    page.set_default_timeout(180_000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("response", lambda r: errors.append(r.url) if r.url.startswith(origin) and r.status >= 400 else None)
    locate = page.locator
    bench = locate(".cx-controls")
    drive = bench.locator("select").first
    target = bench.locator("select").nth(1)
    run = bench.locator(".cx-primary")
    clock = locate(".cx-transport input")

    def change(value):
        drive.select_option(value)
        expect(drive).to_be_enabled()
        expect(drive).to_have_value(value)

    def stage(name):
        locate(".ni-steps nav").get_by_role("button", name=name, exact=True).click()

    def download(name):
        with page.expect_download() as event:
            page.get_by_role("button", name=name, exact=True).first.click()
        return json.loads(event.value.path().read_text())

    def seek(frame):
        clock.evaluate("""(input, frame) => {
            input.value = frame;
            input.dispatchEvent(new Event('input', {bubbles:true}));
        }""", frame)

    def mobile():
        page.set_viewport_size({"width": 390, "height": 870})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.set_viewport_size({"width": 1440, "height": 1030})

    page.goto(origin + "/cortex/", wait_until="domcontentloaded")
    expect(locate(".cx-recording")).to_be_visible()
    expect(page.get_by_role("button", name="Save window")).to_be_enabled()
    assert download("Save window")["backgroundNa"] == .3
    mobile()
    print("Continuous recording and default background drive passed", flush=True)

    page.goto(origin + "/simulations/crystal-palace/fields/?mode=selectivity", wait_until="domcontentloaded")
    expect(locate("[data-fields] [data-progress]")).to_contain_text("Complete")
    expect(drive).to_have_value("selectivity")
    expect(target).to_have_value("601927090")
    seek(120)
    expect(locate("[data-fields] [data-clock]")).to_have_text("3.025 ms")
    locate(".cx-transport button").click()
    page.wait_for_function("Number(document.querySelector('.cx-transport input').value)>120")
    locate(".cx-transport button").click()
    locate(".cx-observations-header").get_by_text("Pin response").click()
    bench.locator("select").last.select_option("2")
    locate(".ni-fields .cx-electrode button").first.click()
    tip, pads = download("Export traces")["observations"]
    assert len(pads["timeMs"]) == 480 and pads["count"] == 3
    assert tip["somaMv"] == pads["somaMv"] and tip["neuralUv"] != pads["neuralUv"]
    mobile()
    stage("Optimize")
    locate("[data-run=compare]").click()
    bench.get_by_text("Cancel").click()
    expect(drive).to_be_enabled()
    print("Pad replay, movable recording, reference and cancellation passed", flush=True)

    stage("Observe")
    expect(locate("[data-pad-live] .cx-recording")).to_be_visible()
    expect(page.get_by_role("button", name="Save window")).to_be_enabled()
    assert download("Save window")["padSetup"]["cell"] == "601927090"
    stage("Experiment")
    change("clamp")
    expect(target).to_have_value("601927090")
    run.click()
    expect(locate(".cx-conditions button")).to_have_count(2)
    patch, reference = download("Export traces")["observations"]
    assert patch["inputUnit"] == "nA" and reference["inputUnit"] == "µA"
    assert reference["somaMv"] == pads["somaMv"]
    change("disk")
    expect(locate("#disk-status")).to_contain_text("compartments supported")
    run.click()
    expect(locate(".cx-conditions button")).to_have_count(2)
    disk, reference = download("Export traces")["observations"]
    assert disk["kind"] == "disk" and disk["neuralUv"] is None
    assert reference["somaMv"] == pads["somaMv"]
    print("Live pad monitor and shared clamp, pad and disk pins passed", flush=True)

    change("record")
    target.select_option("retina")
    expect(drive).to_be_enabled()
    passive = download("Export traces")["observations"][0]
    assert passive["kind"] == "record" and len(passive["deltaMv"]) == 301
    assert "somaMv" not in passive and len(passive["neuralUv"]) == 301
    seek(240)
    expect(locate("[name=frame]")).to_have_value("240")
    mobile()
    change("stim")
    expect(locate("[data-fields] [data-kind]")).to_have_text("Passive")
    target.select_option("601927090")
    change("selectivity")
    stage("Verify")
    expect(locate("[data-phase1]")).to_be_visible()
    locate("[data-stage='2']").click()
    expect(locate("[data-phase2]")).to_be_visible()
    locate("[data-stage='1']").click()
    expect(locate("[data-phase1]")).to_be_visible()
    assert not errors, errors
    print("Passive preparation and verification transitions passed")
    browser.close()
