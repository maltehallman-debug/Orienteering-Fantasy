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


LEGAL_CSS = """@font-face{font-family:Montserrat;font-weight:400 800;font-display:swap;src:url(/fonts/Montserrat-latin-e56e84.woff2) format("woff2")}
body{margin:0;background:#f2f5f8;color:#1d2a36;font:500 17px/1.6 Montserrat,-apple-system,Segoe UI,Roboto,Arial,sans-serif}
header{color:#fff;background:radial-gradient(90% 120% at 78% 0%,#0f629e,rgba(13,89,144,0) 70%),linear-gradient(180deg,#003c68,#002c50);padding:22px 20px 92px}
header>*{display:block;max-width:760px;margin:0 auto}header a{width:fit-content;margin-left:max(0px,calc(50% - 380px));color:#ffe74d;font-weight:700;text-decoration:none}
h1{margin-top:26px!important;font-size:clamp(32px,6vw,46px);line-height:1.08;letter-spacing:-.03em}
main{box-sizing:border-box;max-width:800px;margin:-60px auto 60px;padding:26px max(20px,env(safe-area-inset-right)) 34px max(20px,env(safe-area-inset-left));border-radius:26px;background:#fff;box-shadow:0 5px 0 #b4c2d0,0 30px 46px -20px rgba(0,34,62,.34)}
@media (min-width:860px){main{padding:40px 52px 48px}}
h3{font-size:20px;line-height:1.25;letter-spacing:-.02em;color:#002847;margin:32px 0 8px}p{max-width:68ch;margin:0 0 12px}b{color:#002847}
.note{color:#4d5a67;font-size:15px;font-weight:600}a{color:#003c68}p a{font-weight:700;text-underline-offset:3px}a:focus-visible{outline:3px solid #ffe74d;outline-offset:3px}"""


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
<body><header><a href="/">← Fantasy Orientering</a><h1>{title}</h1></header><main>{body}</main></body></html>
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
