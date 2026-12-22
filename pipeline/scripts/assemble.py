"""Builds the site from src/: index.html, and the legal texts as pages of their own (/villkor, /integritet).

Usage: python3 pipeline/scripts/assemble.py [--check]     (--check: only tell whether the built files are up to date)

src/page.html is the skeleton. A line {{path}} in it is replaced by that file, and {{dir/*.ext}} by every file in the
folder in name order (the numbers in the names are the order: later CSS wins, later JS may use what came before).
The game data is not part of the page: it is published on its own (build/data.json, as game.json on the data branch).
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
SRC = os.path.join(ROOT, "src")


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def include(m):
    files = sorted(glob.glob(os.path.join(SRC, m.group(1))))
    assert files, f"src/page.html: nothing matches {m.group(1)}"
    text = "".join(read(f) for f in files)
    # a script or style must not end early inside the page
    return re.sub(r"</(?=script|style)", r"<\\/", text)


def build_page():
    page = re.sub(r"^\{\{(.+?)\}\}\n", include, read(os.path.join(SRC, "page.html")), flags=re.M)
    # challenges and packs: every requirement and percentage lives in config/packs.json (the server reads the same file)
    packs = json.dumps(json.loads(read(os.path.join(ROOT, "pipeline/config/packs.json"))), ensure_ascii=False)
    page, n = re.subn(r"/\*PXCFG\*/ ?null", lambda m: packs.replace("</", "<\\/"), page)
    assert n == 1, "the place for config/packs.json (PXCFG) is missing in src/js"
    return page


LEGAL_CSS = """body{margin:0;background:#f4f6f8;color:#0b0f14;font:16px/1.6 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
main{max-width:720px;margin:0 auto;padding:32px max(20px,env(safe-area-inset-right)) 64px max(20px,env(safe-area-inset-left))}
header a{color:#003c68;font-weight:800;text-decoration:none}h1{font-size:34px;line-height:1.1;margin:18px 0 8px;letter-spacing:-.02em}
h3{font-size:18px;margin:26px 0 6px}p{margin:0 0 12px}.note{color:#5b6773;font-size:14px}a{color:#003c68}p a,li a{text-decoration:none;font-weight:600}p a::after,li a::after{content:"\\00a0→"}"""


def build_legal(page, key):
    """The terms or the privacy policy as a plain page, from the same text as the sheet in the game, so it can be
    linked from outside (Google's sign-in review asks for both) and read without the app or a login."""
    m = re.search(r'body\.' + key + r'\s*=\s*\(\)\s*=>\s*hd\("([^"]+)",\s*"[^"]*"\)\s*\+\s*`(.*?)`;', page, re.S)
    assert m, f"the text of the sheet '{key}' was not found in src/js"
    title, body = m.groups()
    const = lambda name: re.search(r'const ' + name + r'\s*=\s*"([^"]*)"', page).group(1)
    href = {"terms": "/villkor", "privacy": "/integritet", "contact": "/?info=contact"}
    for name in ("CONTROLLER", "LEGAL_DATE"):
        body = body.replace("${" + name + "}", const(name))
    body = re.sub(r'\$\{lk\("(\w+)",\s*"([^"]+)"\)\}', lambda x: f'<a href="{href[x.group(1)]}">{x.group(2)}</a>', body)
    assert "${" not in body, key
    return f'''<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · Fantasy Orientering</title><meta name="robots" content="index,follow"><link rel="icon" href="/icons/icon-192.png">
<style>{LEGAL_CSS}</style></head>
<body><main><header><a href="/">← Fantasy Orientering</a></header><h1>{title}</h1>{body}</main></body></html>
'''


def main():
    page = build_page()
    out = {"index.html": page, "villkor/index.html": build_legal(page, "terms"), "integritet/index.html": build_legal(page, "privacy")}
    stale = [p for p, text in out.items() if not os.path.exists(os.path.join(ROOT, p)) or read(os.path.join(ROOT, p)) != text]
    if "--check" in sys.argv:
        print("out of date, run make build: " + ", ".join(stale) if stale else "built files are up to date")
        sys.exit(1 if stale else 0)
    for p in stale:
        os.makedirs(os.path.dirname(os.path.join(ROOT, p)), exist_ok=True)
        with open(os.path.join(ROOT, p), "w", encoding="utf-8") as f:
            f.write(out[p])
    print("index.html", len(page), "characters; written:", ", ".join(stale) or "nothing new")


if __name__ == "__main__":
    main()
