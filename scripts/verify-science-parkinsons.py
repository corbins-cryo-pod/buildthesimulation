"""Read-only production test. Set SITE_ORIGIN to test a local Astro preview."""
import os
import shutil
import time
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

origin = os.getenv("SITE_ORIGIN", "https://buildthesimulation.com").rstrip("/")
slug = "220-science-biohybrid-parkinsons"
route = f"/devices/{slug}/"


def check_page(page):
    page.wait_for_function("document.querySelector('[data-rise]')?.textContent === '225 ms'")
    assert page.locator("[data-fraction]").inner_text() == "97.0%"
    assert page.locator("#engineering-datasheet table").count() >= 10
    assert not page.locator("#engineering-datasheet td:empty").count()
    assert page.locator("[data-gl]").is_visible()
    print("Sheet and WebGL rendered at", page.url, flush=True)
    page.locator("[data-cut]").click()
    assert page.locator("[data-cut]").get_attribute("aria-pressed") == "true"
    with TemporaryDirectory() as temp:
        for button, filename in [("save", "segment.glb"), ("csv", "response.csv")]:
            with page.expect_download() as event:
                page.locator(f"[data-{button}]").click()
            event.value.save_as(Path(temp) / filename)
        assert (Path(temp) / "segment.glb").read_bytes()[:4] == b"glTF"
        assert len((Path(temp) / "response.csv").read_text().splitlines()) == 1052
    page.locator("[data-mode=late]").click()
    assert page.locator("[data-fraction]").inner_text() == "0.0%"
    page.locator("[data-mode=passive]").click()
    assert page.locator("[data-fraction]").inner_text() == "—"
    page.locator("[data-reset]").click()
    for width in (1366, 375):
        page.set_viewport_size({"width": width, "height": 900})
        for view in ("mesh", "cell", "map"):
            page.locator(f"[data-view={view}]").click()
            assert page.locator("[data-gl]" if view == "mesh" else "[data-art]").is_visible()
            assert page.locator("#instrument-plate").evaluate("p => p.scrollWidth <= p.clientWidth + 1")
        assert "5.6%" in page.locator("[data-geometry]").inner_text()
        print("Three views, territory overlap and layout passed at", width, flush=True)
    print("GLB, CSV, timed, late and passive trials passed", flush=True)


with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    try:
        page = browser.new_page()
        page.set_default_timeout(20000)
        page.on("pageerror", lambda error: print("Page error:", error, flush=True))
        # Navigate with Chrome so the page runs in the same session as the checks.
        # The custom domain and Pages preview are the two hosts listed in README.
        local = "SITE_ORIGIN" in os.environ
        targets = [origin] if local else [origin, "https://buildthesimulation.pages.dev"]
        for origin in targets:
            for attempt in range(1 if local else 9):
                response = page.goto(origin + route, wait_until="domcontentloaded")
                print("Device response", response.status, page.url, page.title(), flush=True)
                if not local and response.status == 403:
                    print(f"::warning::Browser access denied at {origin}. This host is unverified.", flush=True)
                    break
                if response.ok and page.locator('script[src*="science-parkinsons/viewer.mjs"]').count():
                    check_page(page)
                    for path in ("/devices/?q=Parkinson&models=1", "/devices/models/",
                                 "/companies/06-science-corporation-company-brief/", "/"):
                        page.goto(origin + path, wait_until="domcontentloaded")
                        page.locator(f'a[href^="{route}"]').first.wait_for(state="attached")
                        print("Catalog link found on", page.url, flush=True)
                    break
                if not local:
                    time.sleep(15)
            else:
                raise RuntimeError(f"{origin} did not serve the Parkinson’s viewer")
    finally:
        browser.close()
