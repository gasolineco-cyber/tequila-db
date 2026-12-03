#!/usr/bin/env python3
"""Build the standalone Tequila DB web app from a tequila-db-export.json.

usage: python3 build.py path/to/tequila-db-export.json [out_dir]

The export (made by the "アプリ用にデータを書き出す" button) holds:
  brands  - every brand as the page shows it
  photos  - {"/_blob/<id>": "data:image/jpeg;base64,..."}
  page    - the page's own HTML source
"""
import base64, json, re, shutil, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE / "src"


def die(msg):
    sys.exit("build: " + msg)


def main():
    if len(sys.argv) < 2:
        die(__doc__)
    exp = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    out = Path(sys.argv[2] if len(sys.argv) > 2 else HERE / "dist")
    if out.exists():
        shutil.rmtree(out)
    (out / "data").mkdir(parents=True)
    (out / "img").mkdir()
    (out / "icons").mkdir()

    # ---- photos -> img/<id>.<ext>
    photo_map = {}
    for url, durl in (exp.get("photos") or {}).items():
        m = re.match(r"data:image/(\w+);base64,(.*)", durl or "", re.S)
        if not m:
            continue
        ext = {"jpeg": "jpg"}.get(m.group(1), m.group(1))
        pid = url.rstrip("/").split("/")[-1]
        name = f"img/{pid}.{ext}"
        (out / name).write_bytes(base64.b64decode(m.group(2)))
        photo_map[url] = name

    # ---- brands -> data/brands.json (local photo paths, no account ids)
    brands = []
    for b in exp.get("brands") or []:
        b = dict(b)
        b.pop("addedBy", None)
        p = str(b.get("photo") or "")
        if p.startswith("/_blob/"):
            b["photo"] = photo_map.get(p, "")
        brands.append(b)
    if not brands:
        die("no brands in export")
    (out / "data" / "brands.json").write_text(json.dumps(brands, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # ---- page -> index.html
    page = exp.get("page") or ""
    if "const SEED" not in page:
        die("page source missing from export")
    page = re.sub(r"const SEED = \[.*?\];\s*\n(?=const REG)", "const SEED = [];\n", page, count=1, flags=re.S)
    if "const SEED = [];" not in page:
        die("could not replace SEED")
    # owner-only export UI is not part of the public app
    # (the div already carries `hidden`; just never un-hide it)
    page = page.replace('$("#expWrap").hidden = !(state.uid && cw!==false);', "")
    # platform runtime scripts (if the served page carried any) are not needed
    page = re.sub(r'<script[^>]+src="[^"]*(?:claude|anthropic)[^"]*"[^>]*>\s*</script>', "", page)
    head_add = (
        '<link rel="manifest" href="manifest.webmanifest">\n'
        '<meta name="theme-color" content="#1f6e66">\n'
        '<meta name="description" content="日本で買えるテキーラを、産地・蒸留所・NOM・熟成樽・味で引けるポケット図鑑。飲んだ記録も残せます。">\n'
        '<link rel="icon" href="icons/icon-192.png">\n'
        '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n'
        '<meta name="apple-mobile-web-app-capable" content="yes">\n'
        '<meta name="mobile-web-app-capable" content="yes">\n'
        '<meta name="apple-mobile-web-app-title" content="Tequila DB">\n'
    )
    if "</head>" in page:
        page = page.replace("</head>", "<title>Tequila DB</title>\n" + head_add + "</head>", 1)
    else:
        page = page.replace("<title>Tequila DB</title>", "<title>Tequila DB</title>\n" + head_add, 1)
    i = page.find("<script>\nconst SEED")
    if i < 0:
        i = page.find("<script>const SEED")
    if i < 0:
        die("main script not found")
    page = page[:i] + '<script src="local-shim.js"></script>\n' + page[i:]
    sw_reg = ('<script>if("serviceWorker" in navigator){addEventListener("load",()=>{'
              'navigator.serviceWorker.register("sw.js").catch(()=>{});});}</script>\n')
    note_tag = '<script src="note-links.js"></script>\n'
    page = page.replace("</body>", note_tag + sw_reg + "</body>", 1) if "</body>" in page else page + note_tag + sw_reg
    (out / "index.html").write_text(page, encoding="utf-8")

    shutil.copy(SRC / "local-shim.js", out / "local-shim.js")
    shutil.copy(SRC / "note-links.js", out / "note-links.js")

    # ---- icons
    for f in (SRC / "icons").glob("*.png"):
        shutil.copy(f, out / "icons" / f.name)

    # ---- manifest
    manifest = {
        "name": "Tequila DB｜テキーラ図鑑",
        "short_name": "Tequila DB",
        "description": "日本で買えるテキーラのポケット図鑑",
        "lang": "ja",
        "start_url": "./",
        "scope": "./",
        "display": "standalone",
        "background_color": "#ffffff",
        "theme_color": "#1f6e66",
        "icons": [
            {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    (out / "manifest.webmanifest").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    # ---- service worker
    shell = ["./", "index.html", "local-shim.js", "note-links.js", "data/brands.json", "manifest.webmanifest",
             "icons/icon-192.png", "icons/icon-512.png"] + sorted(photo_map.values())
    sw = (SRC / "sw.js").read_text(encoding="utf-8")
    sw = sw.replace("__BUILD__", time.strftime("%Y%m%d%H%M%S")).replace("__SHELL__", json.dumps(shell))
    (out / "sw.js").write_text(sw, encoding="utf-8")

    (out / ".nojekyll").write_text("")
    print(f"built {out}: {len(brands)} brands, {len(photo_map)} photos")


if __name__ == "__main__":
    main()
