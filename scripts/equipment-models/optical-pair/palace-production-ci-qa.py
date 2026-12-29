"""Evidence-only QA for the exact reviewed optical native product tree.
Run after the normal, successful static publication build; no product mutation,
no mirror of raw public files and no weakening of immutable source integrity.
The negative gate is a successful fail-closed test but a failed production gate.
"""
import argparse
import base64
import hashlib
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
from threading import Lock, Thread
import traceback
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit, unquote
from urllib.request import build_opener, ProxyHandler

PRODUCT_TREE = "955fc75c3b12ded017232b1ff45f3fa1cc4e322e"
BASE = "5c71df3872d1d2c7a6e4b26d1f86c7b07ca5f60e"
DONOR = "equipment-prototypes/11-07/index.html"
LED_HTML_SHA = "f4953a40b23d787daaa0cd4d4aa3a5d3b1530a422a3384e36ec8ea11c7524f3a"
LED_GLB_SHA = "3436a444c99284dd91c41f161f82d1e9d9c66f92d0db2dfe0056e196ed369ee0"
METER = "equipment-prototypes/11-05/current/instrument.glb"
METER_SHA = "41916fac0a83ae24f4591b6e09e3def6d8541bb70aa18ed3f20192bcac2e7d33"
PALACE = "simulations/crystal-palace/index.html"
COVERAGE = "viewer-theme-coverage.json"
LEDGER = "technical-publication.json"
SOURCE_KEY = "bts.instrument.11-07.session.v1"
METER_KEY = "bts.instrument.11-05.optical.v1"
# Actual reviewed original source+native source SHA256 and Git blob IDs.
PRODUCT_FILES = {'docs/equipment-development/11-07.md': {'bytes': 9245, 'sha256': '9ae661611d7017715ed7a8bb4ca86e5db920996afe662b380ecff6d35f35e863', 'gitBlob': 'fe63ad38ee49bc940df89cf270b0f1b976909d58'}, 'docs/equipment-development/optical-pair-host-research.md': {'bytes': 6811, 'sha256': '7236f933900246ae2b973315e9f59c2fbfb983267c7b0fcfeed2b66c1cf72956', 'gitBlob': '1d6d6799e703e620f7342eea88b14e48d7662b12'}, 'docs/equipment-development/optical-pair-palace-native.md': {'bytes': 7462, 'sha256': 'f97f207ddef012b4f9523339fe409496d55dc3e2d68ad84bc8796fbe8b0bde0a', 'gitBlob': '3024f33baf4f01f206a5bd020707c352be93dd21'}, 'public/equipment-prototypes/11-05/current/README.md': {'bytes': 8748, 'sha256': 'ee516f5b97fc293bcddc9ed57bc615980d7937150be0186a9831c34ac24e7f3c', 'gitBlob': '265f86e9907a0a762a369fe1d5b722b2a2160384'}, 'public/equipment-prototypes/11-05/current/app.mjs': {'bytes': 13682, 'sha256': 'fcadd4d7bcfc21c116ab0f9a3dbdf88058ed98cc7843e1991632f27012e50950', 'gitBlob': '508e4ac4011e0b1abec331e0f80ad64970a16708'}, 'public/equipment-prototypes/11-05/current/index.html': {'bytes': 7842, 'sha256': '9718ff5f349298496c39615a3ddbbc13033a27031c2fafca9fee49b1e5a2561f', 'gitBlob': '4d7f66ddded6aff5dfa8d3e0c74217b0843d5c3e'}, 'public/equipment-prototypes/11-05/current/instrument.glb': {'bytes': 1767328, 'sha256': '41916fac0a83ae24f4591b6e09e3def6d8541bb70aa18ed3f20192bcac2e7d33', 'gitBlob': 'af35682685e27437c3da96e274e10f3b23709dbc'}, 'public/equipment-prototypes/11-05/current/rig.mjs': {'bytes': 8429, 'sha256': '94c622a2f75601086c580baf426cd0ee556c216e79b5216783599b652f639069', 'gitBlob': 'c9e19c6327603dede1b380f2fd26d71422822952'}, 'public/equipment-prototypes/11-05/current/state.mjs': {'bytes': 13815, 'sha256': '0f692b9f13ed9759170672bbe7a09f13e8c39c8ec806889a0d25da13cd831dab', 'gitBlob': 'c441d6193c4287c6cfb940d3dd02dab9724a0c4a'}, 'public/equipment-prototypes/11-05/current/station.css': {'bytes': 4797, 'sha256': '23429b85a29ab2f6346e750e2b010e5b91136b687635986f0aa6c17270b86e22', 'gitBlob': '097558f797122918990c8db9f0b90eb4064f5c0a'}, 'public/equipment-prototypes/11-07/current/app.mjs': {'bytes': 11445, 'sha256': '93aaa9f45ce20de980e1a756e939eab5f4d6b75123cb96a548dd980935ba0965', 'gitBlob': '3b2033640710a6e9e57552c5450641cb55c4c20f'}, 'public/equipment-prototypes/11-07/current/index.html': {'bytes': 8202, 'sha256': 'f3959c260abe24007714cd4558f84f71348fd25e39e0d214c0a4966120619c4e', 'gitBlob': '3d02cf706221b51e2fd22f3673f3b27da71e910b'}, 'public/equipment-prototypes/11-07/current/rig.mjs': {'bytes': 12247, 'sha256': '254a9e574600bfa805cff3d6ca6109921cf25f841bbbc98c61fa588d04a12652', 'gitBlob': '0c4b7fafa81869366444bbc5955a169d77c7ffe9'}, 'public/equipment-prototypes/11-07/current/state.mjs': {'bytes': 9374, 'sha256': '051e3e961c430873a3ec1989c1218d194b05600944495968d4e14b3c10edd5fb', 'gitBlob': '47ef70930c04abca108ee347020ccb865b6de521'}, 'public/equipment-prototypes/11-07/current/station.css': {'bytes': 3492, 'sha256': '9438fdb80b5b580b446f7111ba701ad254db9ad85a14e23ea6108b68290ff413', 'gitBlob': '836c227132123c2f7797d6165c4fbc23deb1a94a'}, 'public/equipment-prototypes/optical-pair-lab/app.mjs': {'bytes': 13270, 'sha256': 'a151866509cfc569f9691c0e7d8a6a22c1aa6a9d940c7512f4cf88d321047069', 'gitBlob': 'a0b05b7c67b322b488c69f29ad084af830a3ff5f'}, 'public/equipment-prototypes/optical-pair-lab/authority.mjs': {'bytes': 1396, 'sha256': 'a06388a9d0a7bb47fc496769f57feb115e6d44460e346e0370a65771549000c5', 'gitBlob': '7fac242ff936320df90b4dcc706a3cd8107d1426'}, 'public/equipment-prototypes/optical-pair-lab/bench.css': {'bytes': 1718, 'sha256': 'd542d919593cecda211ed476b2e9df3dd7334750d41e711b95e5d74bf88488e9', 'gitBlob': '15bb66af07c79f958045291ec975885cb4d8d15b'}, 'public/equipment-prototypes/optical-pair-lab/handoff.mjs': {'bytes': 4022, 'sha256': '92db0cf18a568017d1f8c2805048140d82b64781ce9eba240949d9e2c8bbcc96', 'gitBlob': 'deba9d2cd80141140ffd151effa3c7c19bf75f21'}, 'public/equipment-prototypes/optical-pair-lab/index.html': {'bytes': 5698, 'sha256': '9b04264218a681992b26b2ab476332643b91937fff1c7b37333d248d302c1da6', 'gitBlob': '2ac4693bbbf5ec7629d77fe5a8f7cc28abea92ac'}, 'public/equipment-prototypes/optical-pair-lab/led-controller.mjs': {'bytes': 4342, 'sha256': '3974517373d31d14806c9ac057ce622f65d3bae80202d012c6a7b5bb8dc5a3bd', 'gitBlob': 'e26724937bb8b0f434782d85fb56f992bef542e1'}, 'public/equipment-prototypes/optical-pair-lab/meter-controller.mjs': {'bytes': 5134, 'sha256': '76d7a084cf1cbc3ef7506b3aec5c0e1ab2d88c6a1841b3d1c2ba30d2c3601931', 'gitBlob': 'bb6da67101ed6a1b797dea979aa90a2ca8b2f529'}, 'public/equipment-prototypes/optical-pair-lab/mount.mjs': {'bytes': 6161, 'sha256': 'b56b08849e448bf0034e888393e74bc4a02b517f3208be3df7459d065b56c65c', 'gitBlob': 'c6df1e7d74e1182886f93ac844fb01b3e6b5c339'}, 'public/equipment-prototypes/optical-pair-lab/source-rigs.mjs': {'bytes': 1659, 'sha256': '13e146c273453fa83a508ac7f6b5aaecbf7841e7ced77f2f9e1fbd03a4c42a04', 'gitBlob': 'bc2232572e4f3b2e226cdd9730d5514b1a0ea1db'}, 'scripts/equipment-models/11-05/browser-qa.py': {'bytes': 11032, 'sha256': '5303c4505de62a1b82c9ae8b25fca5426f4c0929d109c8fdffa55509a94cecf3', 'gitBlob': '6bf45ded8b2d268816d24e0a6380e8bc4c565fc0'}, 'scripts/equipment-models/optical-pair/browser-qa.py': {'bytes': 16290, 'sha256': '6a300055d4ce3f3c83baac4259c954cdd29c7be922e16d7c7a056143ea3cddf1', 'gitBlob': '0910924ac2532516caa1b3d3c2b10898bf1a5249'}, 'scripts/equipment-models/optical-pair/palace-browser-qa.py': {'bytes': 13689, 'sha256': '6218991eb7756e8fd1f7dba01742f59d38e896f5f47c78f433d406d321dd393b', 'gitBlob': 'f8457097501dcde263656800ca0e45826814f307'}, 'src/lib/crystal-palace/instrument-room.js': {'bytes': 27349, 'sha256': '9ec0e2cd15f9f57009d70b01b18ca8a463ca574c21269b9bbc979d890439efa2', 'gitBlob': 'a84c229af5ee1c1aa5a53980670413ecf2a0daa3'}, 'src/lib/crystal-palace/native-optical-pair.css': {'bytes': 999, 'sha256': '9dceec42b2723fcaeb58aa3d0e465529dd701b67ffbe1b8b7f551e4b15137946', 'gitBlob': '5304a469d69295507cae923c430c78998926cfd4'}, 'src/lib/crystal-palace/native-optical-pair.js': {'bytes': 21963, 'sha256': '0e103f0104e9078a466480529dfbd39d250fea61a9aef387a9a44bffc7588482', 'gitBlob': '8a401763550bfaf83fc700be1d9ba8aea4d938e8'}, 'src/lib/crystal-palace/palace-vr.js': {'bytes': 129761, 'sha256': '1fde36565ed360bc5d07b2dbe0536e7762816e3749bac7ebe2a6be109067fbb7', 'gitBlob': 'eaf1dd9a318d28008e578f2f5b06801f427d2a1c'}, 'tests/equipment-11-05-current.mjs': {'bytes': 9112, 'sha256': 'b12b381d6d38c2d86c1747887ec667915e7b0e1e862a5a94ff038b06b8cc026f', 'gitBlob': 'ea09e5c0fb1aaa33e322699f8cca7f9b56f8c475'}, 'tests/equipment-11-07-current.mjs': {'bytes': 4668, 'sha256': 'fdfd97816a31077b93ce5e3ceda87318dd95de5efc7942421c312726c0b5509d', 'gitBlob': '86d8aa571ee6fb8b90adc9e720e2bb1335b70eea'}, 'tests/equipment-optical-pair-integration.mjs': {'bytes': 7538, 'sha256': '888cbee2ff964b8c01dc3785994142a2432854b8177806ea38a64636277da7ab', 'gitBlob': '3c31812fe6337c331e2ef0b4f2badebfe6638149'}, 'tests/palace-native-optical-placement.mjs': {'bytes': 3232, 'sha256': 'a4352f6fbd1d853ddd9d599b63da06ba8a9028dcb66ebba325c21cf49d1d56b2', 'gitBlob': '3edbd0444eafd757f0f35b5070bd6559ed05715b'}}

BASE_INPUT_BLOBS = {
    "package.json": "c3109483c0897da0f2bc01db2f3a02d8dbb5a10b",
    "package-lock.json": "f09f076f9778c7792deb19a8e391138474a8f319",
    "astro.config.mjs": "8cc659952d6fcb86efb788749df697c3abd08407",
    "scripts/viewer-publication.mjs": "92c5d50cf7681f42f104b8e3082eb6132abdffaf",
    "scripts/technical-publication.mjs": "bfdf72c0c8eb0caf0a78fb2a58e14974e866e3b8",
    "public/" + DONOR: "7fa818f00d1c8f8f05e464d118d8cd50be65c331",
    "public/vendor/three/three.module.js": "08dd84044224ad57e10b3edbe7dcaf3a99c89341",
    "public/vendor/three/three.core.js": "7116812350e046ca1bdbcd4cfc1db831446980ca",
    "public/vendor/three/OrbitControls.js": "26fa6c874463439ff90d211fd91d1882af7286fe",
    "public/styles/viewer-theme.css": "7499b77c6046f66c9f8eb7da74b131be8eb7b02b",
    "public/scripts/viewer-theme.js": "672f4c6c1284474c5ccd99e40e187baecc88e3af",
}
# Presentation HTML/CSS/vendor may intentionally be transformed; exact typed
# source/rig/controller MJS and immutable GLB pins may not be substituted.
CRITICAL = sorted(p.removeprefix("public/") for p in PRODUCT_FILES
                  if p.startswith("public/equipment-prototypes/") and
                  (p.endswith(".mjs") or p == "public/" + METER))
PEERS = ["equipment-prototypes/11-07/current/index.html",
         "equipment-prototypes/11-05/current/index.html"]
VENDOR = ["vendor/three/three.module.js", "vendor/three/three.core.js",
          "vendor/three/OrbitControls.js", "styles/viewer-theme.css",
          "scripts/viewer-theme.js"]
PUBLIC_AUDIT = sorted(set([DONOR, METER, *PEERS, *VENDOR, *CRITICAL,
                           "equipment-prototypes/optical-pair-lab/index.html"]))
OUTPUT_AUDIT = sorted(set(PUBLIC_AUDIT + [PALACE, COVERAGE, LEDGER]))
POSITIVE_HARNESS = "scripts/equipment-models/optical-pair/palace-browser-qa.py"


def sha(b):
    return hashlib.sha256(b).hexdigest()


def blob(b):
    return hashlib.sha1(b"blob " + str(len(b)).encode() + b"\0" + b).hexdigest()


def describe(p):
    if not p.is_file():
        return {"exists": False}
    b = p.read_bytes()
    return {"exists": True, "bytes": len(b), "sha256": sha(b)}


def write_json(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=2) + "\n", encoding="utf-8")


def git(repo, *args):
    return subprocess.check_output(["git", *args], cwd=repo, text=True).strip()


def completed(out):
    p = out / "standard-build-complete.json"
    if not p.is_file():
        return False
    j = json.loads(p.read_text())
    return j.get("productTree") == PRODUCT_TREE and j.get("standardBuildExit") == 0


def collect(repo, out):
    # Only selected relevant artifacts, never an unbounded copy of the site.
    # If the build was interrupted, distinguish pre-hook raw copies from final.
    final = completed(out)
    rows = []
    for label, base, paths in [
        ("raw-public", repo / "public", PUBLIC_AUDIT),
        ("published-dist" if final else "partial-dist-not-final", repo / "dist", OUTPUT_AUDIT),
    ]:
        for rel in paths:
            f = base / rel
            row = {"kind": label, "path": rel, **describe(f)}
            rows.append(row)
            if f.is_file():
                target = out / "byte-artifacts" / label / rel
                target.parent.mkdir(parents=True, exist_ok=True)
                if not target.is_file() or sha(target.read_bytes()) != row["sha256"]:
                    shutil.copyfile(f, target)
                assert sha(target.read_bytes()) == row["sha256"]
    write_json(out / "byte-artifact-manifest.json",
               {"standardBuildCompleted": final, "artifacts": rows})
    return final


def verify_product(repo, out):
    assert git(repo, "rev-parse", "HEAD^{tree}") == PRODUCT_TREE
    assert not git(repo, "status", "--porcelain", "--untracked-files=no")
    changes = git(repo, "diff", "--name-only", BASE, "HEAD").splitlines()
    assert set(changes) == set(PRODUCT_FILES) and len(changes) == 35
    rows = []
    for rel, expect in PRODUCT_FILES.items():
        b = (repo / rel).read_bytes()
        actual = {"bytes": len(b), "sha256": sha(b), "gitBlob": blob(b)}
        assert actual == expect, rel
        assert git(repo, "rev-parse", "HEAD:" + rel) == expect["gitBlob"], rel
        rows.append({"path": rel, **actual})
    inputs = []
    for rel, expect in BASE_INPUT_BLOBS.items():
        b = (repo / rel).read_bytes()
        assert blob(b) == expect and git(repo, "rev-parse", "HEAD:" + rel) == expect
        inputs.append({"path": rel, "bytes": len(b), "sha256": sha(b), "gitBlob": blob(b)})
    write_json(out / "actual-product-source-attestation.json",
               {"commit": git(repo, "rev-parse", "HEAD"), "tree": PRODUCT_TREE,
                "changedFiles": rows, "immutableBuildAndPublicSources": inputs})


def extract_glb(b):
    # Count the exact immutable data element; never reconstruct geometry.
    hits = re.findall(rb'<script\b[^>]*\bid\s*=\s*["\']glb["\'][^>]*>(.*?)</script\s*>',
                      b, flags=re.S | re.I)
    if len(hits) != 1:
        return {"exists": False, "elementCount": len(hits)}, None
    try:
        value = base64.b64decode(re.sub(rb"\s+", b"", hits[0]), validate=True)
    except Exception as e:
        return {"exists": False, "elementCount": 1, "decodeError": str(e)}, None
    return {"exists": True, "elementCount": 1, "bytes": len(value),
            "sha256": sha(value), "glbMagic": value[:4] == b"glTF"}, value


def audit(repo, out):
    assert completed(out), "No successful standard-build final marker."
    verify_product(repo, out)
    public, dist = repo / "public", repo / "dist"
    orig, published = (public / DONOR).read_bytes(), (dist / DONOR).read_bytes()
    raw_glb, raw_binary = extract_glb(orig)
    built_glb, built_binary = extract_glb(published)
    assert sha(orig) == LED_HTML_SHA
    assert raw_glb.get("sha256") == LED_GLB_SHA and raw_glb.get("bytes") == 2122488
    assert raw_glb.get("glbMagic") is True
    assert sha((public / METER).read_bytes()) == METER_SHA
    rows = []
    for rel in PUBLIC_AUDIT:
        r, d = describe(public / rel), describe(dist / rel)
        rows.append({"path": rel, "raw": r, "published": d, "byteExact": r == d and r.get("exists")})
    by_rel = {r["path"]: r for r in rows}
    ledger = json.loads((dist / LEDGER).read_text())
    coverage = json.loads((dist / COVERAGE).read_text())
    ledger_digest = ledger.get("/" + DONOR)
    result = {
        "standardBuildCompleted": True,
        "productTree": PRODUCT_TREE,
        "rawHistoricalHTML": {"bytes": len(orig), "sha256": sha(orig)},
        "publishedHistoricalHTML": {"bytes": len(published), "sha256": sha(published)},
        "historicalHTMLPinAccepted": sha(published) == LED_HTML_SHA,
        "rawEmbeddedGLB": raw_glb, "publishedEmbeddedGLB": built_glb,
        "embeddedGLBPinAccepted": built_glb.get("sha256") == LED_GLB_SHA
            and built_glb.get("bytes") == 2122488 and built_glb.get("glbMagic") is True,
        "embeddedGLBByteExact": raw_binary == built_binary,
        "meterGLBPinAccepted": by_rel[METER]["published"].get("sha256") == METER_SHA,
        "criticalSourceModulesExact": all(by_rel[p]["byteExact"] for p in CRITICAL),
        "technicalPublicationLedger": {"path": LEDGER, **describe(dist / LEDGER),
            "key": "/" + DONOR, "digest": ledger_digest, "matchesActualPublishedHTML": ledger_digest == sha(published)},
        "viewerThemeCoverage": {"path": COVERAGE, **describe(dist / COVERAGE),
            "counts": coverage.get("counts"), "matchingHistoricalHTMLRows":
                [r for r in coverage.get("changed", []) if r.get("file") == DONOR]},
        "builtPalaceEntry": {"path": PALACE, **describe(dist / PALACE)},
        "rawVsPublishedFiles": rows,
    }
    write_json(out / "built-byte-audit.json", result)
    return result


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "script" and a.get("src"):
            self.paths.add(a["src"])
        if tag == "link" and a.get("href") and a.get("rel") in ("modulepreload", "stylesheet"):
            self.paths.add(a["href"])


class StaticServer:
    def __init__(self, root, out):
        self.root = root.resolve()
        self.out = out
        self.log_lock = Lock()
        self.opener = build_opener(ProxyHandler({}))  # exact loopback, never a proxy
        log = out / "static-http.log"
        lock = self.log_lock

        class Handler(SimpleHTTPRequestHandler):
            def __init__(self, *args, **kwargs):
                super().__init__(*args, directory=str(root), **kwargs)

            def log_message(self, fmt, *args):
                with lock, log.open("a", encoding="utf-8") as f:
                    f.write(fmt % args + "\n")

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.server.daemon_threads = True
        self.base = f"http://127.0.0.1:{self.server.server_port}"
        self.thread = Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def close(self):
        self.server.shutdown()
        self.server.server_close()

    def fetch(self, path):
        # Only same-origin actual static HTTP requests. No public-site fetches.
        url = urljoin(self.base + "/", path)
        u = urlsplit(url)
        assert u.scheme == "http" and u.netloc == urlsplit(self.base).netloc, url
        local = (self.root / unquote(u.path).lstrip("/")).resolve()
        assert local == self.root or self.root in local.parents
        if local.is_dir():
            local = local / "index.html"
        try:
            with self.opener.open(url, timeout=15) as response:
                body = response.read()
                assert urlsplit(response.geturl()).netloc == urlsplit(self.base).netloc
                result = {"url": url, "status": response.status, "bytes": len(body),
                          "sha256": sha(body), "contentType": response.headers.get("Content-Type"),
                          "matchesDistBytes": local.is_file() and sha(local.read_bytes()) == sha(body)}
        except HTTPError as e:
            result = {"url": url, "status": e.code, "matchesDistBytes": False}
        return result


def served_audit(repo, out, server, built):
    initial = ["/" + p for p in OUTPUT_AUDIT]
    parser = References()
    parser.feed((repo / "dist" / PALACE).read_text(encoding="utf-8"))
    for raw in sorted(parser.paths):
        u = urlsplit(urljoin(server.base + "/simulations/crystal-palace/", raw))
        if u.scheme == "http" and u.netloc == urlsplit(server.base).netloc:
            initial.append(u.geturl())
    initial.append("/simulations/crystal-palace/")
    rows = []
    for url in dict.fromkeys(initial):
        row = server.fetch(url)
        rows.append(row)
        # Critical actual static HTTP response bodies must be the final dist.
        print("STATIC", row["status"], row.get("sha256"), row["url"], flush=True)
        write_json(out / "served-artifact-audit.json", rows)
    by_path = {urlsplit(r["url"]).path: r for r in rows}
    required = [DONOR, METER, PALACE, COVERAGE, LEDGER, *PEERS, *VENDOR, *CRITICAL]
    gaps = sorted(set(p for p in required if by_path["/" + p]["status"] != 200
                      or not by_path["/" + p]["matchesDistBytes"]))
    write_json(out / "served-artifact-gaps.json", gaps)
    # The negative donor gate still needs the real source and Palace entry.
    # Preserve unrelated peer/vendor gaps instead of hiding the source failure.
    for p in [DONOR, PALACE, COVERAGE, LEDGER]:
        assert p not in gaps, p
    assert by_path["/" + DONOR]["sha256"] == built["publishedHistoricalHTML"]["sha256"]
    assert by_path["/" + PALACE]["sha256"] == built["builtPalaceEntry"]["sha256"]
    pretty = by_path["/simulations/crystal-palace/"]
    assert pretty["status"] == 200 and pretty["matchesDistBytes"] and pretty["sha256"] == built["builtPalaceEntry"]["sha256"]
    assert by_path["/" + LEDGER]["sha256"] == built["technicalPublicationLedger"]["sha256"]
    assert by_path["/" + COVERAGE]["sha256"] == built["viewerThemeCoverage"]["sha256"]
    return rows, gaps


def actual_module_responses(server, out, responses):
    # Real browser-observed URL paths only. Build chunks need not equal raw JS.
    rows = []
    unique = sorted({r["url"] for r in responses if r["status"] == 200 and
                     re.search(r"\.(?:m?js|css|html)$", urlsplit(r["url"]).path) and
                     urlsplit(r["url"]).netloc == urlsplit(server.base).netloc})
    for url in unique:
        row = server.fetch(url)
        rows.append(row)
    write_json(out / "actual-browser-served-module-bodies.json", rows)
    # Retain every observed response; a mismatch is an actual served-byte gap.
    assert all(r["status"] == 200 and r["matchesDistBytes"] for r in rows)


def fail_closed_browser(server, out, chrome, built):
    from playwright.sync_api import sync_playwright
    result = {"scope": "actual final published static Palace negative integrity gate; no measurement, physical or headset claim",
              "softwareDevicePixelRatioRequested": .5, "cssViewport": [1200, 900],
              "checks": [], "requests": [], "errors": [], "warnings": [], "announcements": [],
              "failure": None, "waitingStage": None, "productionBlocked": True}
    path = out / "negative-browser-result.json"

    def checkpoint():
        write_json(path, result)

    def ck(name, value):
        result["checks"].append({"name": name, "pass": bool(value)})
        print(("PASS NEGATIVE " if value else "FAIL NEGATIVE ") + name, flush=True)
        checkpoint()
        if not value:
            raise AssertionError(name)

    expected = "Original prototype integrity mismatch" if not built["historicalHTMLPinAccepted"] else "Authored GLB integrity mismatch"
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=chrome, args=[
            "--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        ctx = browser.new_context(viewport={"width": 1200, "height": 900}, device_scale_factor=.5,
                                  reduced_motion="reduce")
        # Record actual operator-facing DOM changes only; don't alter input,
        # geometry, source, storage or authority. Capture transient status.
        ctx.add_init_script("""(()=>{const rows=[];Object.defineProperty(window,'__opticalQADomAnnouncements',{value:rows});
        let prev='';const push=t=>{if(t&&t!==prev){prev=t;rows.push(t)}};
        const record=rs=>{if(Array.isArray(rs))for(const r of rs){const t=r.target.nodeType===1?r.target:r.target.parentElement;
        if(t?.classList?.contains('palace-status'))for(const n of [...r.removedNodes,...r.addedNodes])push(n.textContent||'')}
        push(document.querySelector('.palace-status')?.textContent||'')};
        new MutationObserver(record).observe(document,{subtree:true,childList:true,characterData:true});
        document.addEventListener('DOMContentLoaded',()=>record([]))})()""")
        page = ctx.new_page()
        page.on("pageerror", lambda e: result["errors"].append(str(e)))
        page.on("console", lambda e: result["warnings"].append({"type": e.type, "text": e.text})
                if e.type in ("warning", "error") else None)
        page.on("response", lambda r: result["requests"].append({"status": r.status, "url": r.url}))
        try:
            result["waitingStage"] = "actual built Palace entry"
            checkpoint()
            page.goto(server.base + "/simulations/crystal-palace/?location=instrument-11-07&optical-evidence=1&hour=12",
                      wait_until="domcontentloaded", timeout=180000)
            page.locator(".palace-stage").scroll_into_view_if_needed(timeout=60000)
            result["waitingStage"] = "actual immutable donor refusal announcement"
            checkpoint()
            page.wait_for_function("(failure)=>window.__opticalQADomAnnouncements?.some(x=>x.includes(failure))",
                                   arg=expected, polling=100, timeout=180000)
            result["announcements"] = page.evaluate("window.__opticalQADomAnnouncements")
            ck("actual built route reports exact native source integrity refusal",
               any("11-07 native source unavailable: " + expected in a for a in result["announcements"]))
            ck("actual published donor HTML requested HTTP200, not missing asset",
               any(r["status"] == 200 and urlsplit(r["url"]).path == "/" + DONOR for r in result["requests"]))
            evidence = page.evaluate("""async ([sk,mk])=>{
              const c=document.querySelector('.palace-stage canvas');
              return {source:localStorage.getItem(sk),meter:localStorage.getItem(mk),
              locksSupported:!!navigator.locks?.query,
              locks:navigator.locks?.query?await navigator.locks.query():null,
              nativeReady:!!document.querySelector('.palace-optical-panel[data-station="11-07"][data-ready="true"]'),
              nativeWriter:!!document.querySelector('.palace-optical-panel[data-station="11-07"][data-writer="true"]'),
              legacyIframe:!!document.querySelector('iframe[data-instrument="11-07"]'),
              actualDPR:devicePixelRatio,actualCanvasDimensions:c?{width:c.width,height:c.height,clientWidth:c.clientWidth,clientHeight:c.clientHeight}:null}
            }""", [SOURCE_KEY, METER_KEY])
            result["actualAuthority"] = evidence
            ck("actual integrity refusal writes neither original optical station journal",
               evidence["source"] is None and evidence["meter"] is None)
            ck("actual integrity refusal acquires neither station lock", evidence["locksSupported"] and
               not any(x["name"] in (SOURCE_KEY, METER_KEY)
                       for x in evidence["locks"]["held"] + evidence["locks"]["pending"]))
            ck("actual source not native ready/writer and no same-ID legacy fallback iframe",
               not evidence["nativeReady"] and not evidence["nativeWriter"] and not evidence["legacyIframe"])
            result["waitingStage"] = "negative source integrity gate completed; positive peer/GL/narrow not run"
        except Exception as e:
            result["failure"] = str(e)
            traceback.print_exc()
            try:
                result["announcements"] = page.evaluate("window.__opticalQADomAnnouncements")
            except Exception:
                pass
        finally:
            checkpoint()
            browser.close()
    actual_module_responses(server, out, result["requests"])
    return result


def replay_positive(repo, out, logs):
    # Independent exact original reducers: meter's built-in SAMPLE is not
    # handoff proof. Source actual receipt, selected SHA, receiver input and
    # byte-exact raw replay must all agree. Never synthesize a missing record.
    if not all((logs / f).is_file() for f in ("source-recorded.json", "meter-confirmed.json", "selection.json")):
        return False
    code = """
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {strict as a} from 'node:assert';import * as L from './public/equipment-prototypes/11-07/current/state.mjs';
import * as M from './public/equipment-prototypes/11-05/current/state.mjs';
const d=process.argv[1],read=f=>readFileSync(d+'/'+f,'utf8'),sha=s=>createHash('sha256').update(s).digest('hex');
const lr=read('source-recorded.json'),mr=read('meter-confirmed.json'),l=L.parse(lr),m=M.restore(mr);
const chosen=JSON.parse(read('selection.json'));a.equal(L.serialize(l.events),lr);a.equal(M.serialized(m),mr);
a.equal(L.canonical(l.snapshot.last),M.canonical(m.state.input));a.equal(chosen.sha256,sha(M.canonical(m.state.input)));
a.equal(chosen.sampleId,l.snapshot.last.sampleId);a.equal(chosen.revision,l.snapshot.last.revision);
a.equal(chosen.sampleId,'SPECTRUM-TRI-01');a.equal(chosen.revision,10);a.equal(l.snapshot.revision,10);
a.equal(chosen.sha256,'12f44a48f312bffcdaa120652b8e95a5b33a4d12137940b3e1d4e1199bd14714');
a.equal(chosen.synthetic,true);a.equal(chosen.measured,false);a.equal(chosen.calibrated,false);
a.equal(m.events.length,4);a.equal(m.events.at(-1).action.type,'input');
console.log(JSON.stringify({sourceRawSHA256:sha(lr),meterRawSHA256:sha(mr),sourceRevision:l.snapshot.revision,
sourceEvents:l.events.length,meterEvents:m.events.length,receiptMatchesBoth:true,selection:chosen,
idealReading:M.reading(m.state),rawByteExact:true,priorSourceRawSame:sha(lr)==='5f5e51fb2a0e7e54fe07e29163746efb79418b49ff921818896e906c37169a37',
priorMeterRawSame:sha(mr)==='81090bca3b2acc6060d79b3b5ac9597a6202224ea7ca15f4a206af1e20dc6af6'},null,2));
"""
    run = subprocess.run(["node", "--input-type=module", "-e", code, str(logs.resolve())], cwd=repo,
                         stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    (out / "positive-independent-replay.log").write_bytes(run.stdout)
    return run.returncode == 0


def positive_browser(repo, server, out, chrome):
    # Reuse the exact independently reconstructed prior actual behavior harness;
    # no extra generic retries, timeout increase or separate capture attempt.
    logs = out / "positive-browser"
    logs.mkdir(exist_ok=True)
    path = repo / POSITIVE_HARNESS
    assert sha(path.read_bytes()) == PRODUCT_FILES[POSITIVE_HARNESS]["sha256"]
    command = [sys.executable, str(path), "--base", server.base, "--chrome", chrome,
               "--out", str(logs), "--dpr", ".5"]
    with (out / "positive-browser-console.log").open("w", encoding="utf-8") as f:
        proc = subprocess.Popen(command, cwd=repo, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                text=True, bufsize=1)
        for line in proc.stdout:
            f.write(line)
            f.flush()
            print(line, end="", flush=True)
        code = proc.wait()
    result_path = logs / "result.json"
    if not result_path.is_file():
        result_path = logs / "result-progress.json"
    result = json.loads(result_path.read_text()) if result_path.is_file() else {}
    actual_module_responses(server, out, result.get("requests", []))
    replay = replay_positive(repo, out, logs)
    return {"exitCode": code, "resultPresent": result_path.is_file(),
            "checks": result.get("checks", []), "failure": result.get("failure"),
            "waitingStage": result.get("waitingStage"), "independentRawReplay": replay,
            "softwareXRTested": False, "physicalHeadsetTested": False}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--chrome")
    parser.add_argument("--collect-only", action="store_true")
    parser.add_argument("--prebuild", action="store_true")
    args = parser.parse_args()
    repo, out = args.repo.resolve(), args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    if args.prebuild:
        pre = out / "prebuild"
        pre.mkdir(exist_ok=True)
        assert not completed(out), "prebuild must precede actual standard build completion"
        verify_product(repo, pre)
        raw = (repo / "public" / DONOR).read_bytes()
        geometry, _ = extract_glb(raw)
        meter = describe(repo / "public" / METER)
        assert sha(raw) == LED_HTML_SHA and geometry.get("sha256") == LED_GLB_SHA
        assert geometry.get("bytes") == 2122488 and geometry.get("glbMagic")
        assert meter["sha256"] == METER_SHA
        write_json(pre / "immutable-prebuild-pins.json",
                   {"historicalHTML": {"sha256": sha(raw), "bytes": len(raw)},
                    "embeddedGLB": geometry, "meterDonor": meter})
        collect(repo, pre)
        return 0
    final = collect(repo, out)
    if args.collect_only:
        return 0
    server = None
    result = {"productTree": PRODUCT_TREE, "scope": "actual standard built static local loopback QA",
              "productionCompatible": False, "fullClearance": False,
              "physicalHeadsetTested": False, "softwareXRTested": False,
              "visualClaim": "none; no extra render, no composed screenshot or viewport claim",
              "sourceOutsideRegisterFootprint": "known LED authored cable-only overhang; supported plinth is not full clearance",
              "waitingStage": "final built-source attestation"}
    try:
        assert final, "actual successful standard build marker missing"
        assert args.chrome and Path(args.chrome).is_file()
        built = audit(repo, out)
        server = StaticServer(repo / "dist", out)
        result["waitingStage"] = "actual served final artifact bytes"
        _, served_gaps = served_audit(repo, out, server, built)
        result["servedArtifactGaps"] = served_gaps
        if not built["historicalHTMLPinAccepted"] or not built["embeddedGLBPinAccepted"]:
            # Exactly one actual negative source-gate observation. Do not
            # attempt positive peer/GL or use a raw public mirror afterward.
            result["waitingStage"] = "actual published-source negative integrity test"
            negative = fail_closed_browser(server, out, args.chrome, built)
            result.update({"blocked": "published historical source integrity pin mismatch",
                           "negativeGate": {"checks": negative["checks"], "failure": negative["failure"],
                                            "waitingStage": negative["waitingStage"]},
                           "positivePeerGLNarrow": "not run; incompatible published source"})
            return 20
        if served_gaps:
            result["blocked"] = "required served final artifact byte gap"
            return 25
        if not built["meterGLBPinAccepted"] or not built["criticalSourceModulesExact"]:
            result["blocked"] = "published meter immutable donor or critical source byte mismatch"
            return 21
        if not built["technicalPublicationLedger"]["matchesActualPublishedHTML"]:
            result["blocked"] = "served publication ledger lacks or disagrees with actual final donor HTML"
            return 22
        result["waitingStage"] = "actual built positive core/peer/loss/narrow"
        positive = positive_browser(repo, server, out, args.chrome)
        result["positiveBrowser"] = positive
        result["productionCompatible"] = positive["exitCode"] == 0 and positive["independentRawReplay"]
        return 0 if result["productionCompatible"] else 23
    except Exception as e:
        result["failure"] = str(e)
        traceback.print_exc()
        return 24
    finally:
        write_json(out / "production-gate-result.json", result)
        if server is not None:
            server.close()
        collect(repo, out)


if __name__ == "__main__":
    raise SystemExit(main())
