"""Test the published Device Foundry and legacy links against a built site."""
import argparse
import os
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser()
parser.add_argument("base", help="HTTP origin serving the built site")
args = parser.parse_args()
home = args.base.rstrip("/") + "/simulations/foundry/"


def exercise(page, width):
    page.goto(home + "?probe=02&step=3")
    expect(page.locator("[data-preview]")).to_be_visible()
    expect(page.locator("[data-stage]")).to_have_value("3")
    expect(page.locator("#workspace")).to_be_visible()
    expect(page.locator("main")).to_have_count(1)
    expect(page.locator("h1")).to_have_count(1)
    expect(page.locator("#probe-index > details")).to_have_count(29)
    assert page.evaluate("""() => {
      const ids = Array.from(document.querySelectorAll('[id]'), n => n.id);
      return ids.length === new Set(ids).size;
    }""")
    page.evaluate("window.sameFoundry = true")

    def jump(section):
        page.locator('.sections a[href="#' + section + '"]').click()
        expect(page.locator("#" + section)).to_be_in_viewport()
        assert page.evaluate("window.sameFoundry")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), (width, section)

    page.locator("[data-next]").click()
    page.locator("[data-study]").click()
    expect(page.locator("#study-02[open] table")).to_have_count(2)
    jump("atlas")
    expect(page.locator("#detail-heading")).to_contain_text("Neuropixels 1.0")
    page.locator("#search").fill("BTSD-0004")
    expect(page.locator("#detail-heading")).to_contain_text("Neuropixels 1.0")
    page.locator("#variant-select").select_option("production")
    page.locator("#toggle-steps").click()
    open_steps = page.locator("details[data-step][open]").count()
    assert open_steps > 1
    jump("physics-guide")
    page.locator('#physics-guide a[href="#circuit"]').click()
    expect(page.locator("#circuit")).to_be_in_viewport()
    jump("atlas")
    expect(page.locator("#search")).to_have_value("BTSD-0004")
    expect(page.locator("#variant-select")).to_have_value("production")
    expect(page.locator("details[data-step][open]")).to_have_count(open_steps)
    with page.expect_download() as export:
        page.locator('[data-action="export"]').click()
    assert "si-np1" in export.value.path().read_text()
    jump("checks")
    expect(page.locator("[data-stage]")).to_have_value("4")
    jump("directory")
    expect(page.locator("#study-02")).to_have_attribute("open", "")
    jump("foundry-route")
    page.locator("[data-config]").select_option("10-narrow")
    expect(page.locator("#mobile-select")).to_have_value("74-ptnrgrid-platinum-nanorod-surface-arrays")
    page.locator("[data-study]").click()
    expect(page.locator("#study-10-narrow[open] table")).to_have_count(2)

    for old, new in [
        ("atlas/", "#atlas"),
        ("physics-guide/", "#physics-guide"),
        ("physics-guide/?probe=02#directory", "?probe=02#directory"),
        ("physics-guide/#circuit", "#circuit"),
        ("atlas/?probe=02#equipment=04-02", "?probe=02#equipment=04-02"),
        ("atlas/#profile=si-np1&variant=production", "#profile=si-np1&variant=production"),
        ("atlas/#device=04-neuropixels-probe&route=si-np1", "#device=04-neuropixels-probe&route=si-np1"),
    ]:
        page.goto(home + old, wait_until="commit")
        expect(page).to_have_url(home + new)
        expect(page.locator("[data-preview]")).to_be_visible()
        target = "#detail" if "=" in new.split("#")[1] else "#" + new.split("#")[1]
        expect(page.locator(target)).to_be_in_viewport()
        if "#equipment=" in new:
            expect(page.locator("#mode-equipment")).to_have_attribute("aria-pressed", "true")
        if new.startswith("#profile="):
            expect(page.locator("#variant-select")).to_have_value("production")
        if new.startswith("#device="):
            expect(page.locator("#detail-heading")).to_contain_text("Neuropixels 1.0")
    print(f"Passed at {width}px", flush=True)


with sync_playwright() as pw:
    expect.set_options(timeout=20000)
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), args=[
        "--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"
    ])
    for width in (1440, 390):
        page = browser.new_page(viewport={"width": width, "height": 900},
                                color_scheme="dark" if width == 390 else "light")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        exercise(page, width)
        assert not errors, errors
        page.close()
    browser.close()
