import sys
b='build/'
t=open(b+'game.template.html').read()
e=open(b+'engine.js').read()
# the data is published on its own (build/data.json, as game.json on the data branch); only the engine goes in the page
assert t.count('/*ENGINE*/')==1
t=t.replace('/*ENGINE*/',e.replace('</script','<\\/script'))
# challenges and packs: every requirement and percentage lives in config/packs.json (the server reads the same file)
import json as _j
if '/*PXCFG*/' in t:
    _c=_j.load(open('config/packs.json'))
    t=t.replace('/*PXCFG*/null',_j.dumps(_c,ensure_ascii=False).replace('</','<\\/'))
open(b+'index.html','w').write(t)
print(len(t))

# the terms and the privacy policy as plain pages (/villkor, /integritet), from the same text as the sheets in the game,
# so they can be linked from outside (Google's sign-in review asks for both) and read without the app or a login
import re, html as H, os
def legal(key):
    m = re.search(r'body\.' + key + r'=\(\)=>hd\("([^"]+)","[^"]*"\)\+`(.*?)`;', t, re.S)
    title, body = m.group(1), m.group(2)
    g = lambda n: re.search(r'const ' + n + r'="([^"]*)"', t).group(1)
    href = {"terms": "/villkor", "privacy": "/integritet", "contact": "/?info=contact"}
    body = body.replace("${CONTROLLER}", g("CONTROLLER")).replace("${LEGAL_DATE}", g("LEGAL_DATE"))
    body = re.sub(r'\$\{lk\("(\w+)","([^"]+)"\)\}', lambda x: f'<a href="{href[x.group(1)]}">{x.group(2)}</a>', body)
    assert "${" not in body, key
    return f'''<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · Fantasy Orientering</title><meta name="robots" content="index,follow"><link rel="icon" href="/icons/icon-192.png">
<style>body{{margin:0;background:#f4f6f8;color:#0b0f14;font:16px/1.6 -apple-system,Segoe UI,Roboto,Arial,sans-serif}}
main{{max-width:720px;margin:0 auto;padding:32px max(20px,env(safe-area-inset-right)) 64px max(20px,env(safe-area-inset-left))}}
header a{{color:#003c68;font-weight:800;text-decoration:none}}h1{{font-size:34px;line-height:1.1;margin:18px 0 8px;letter-spacing:-.02em}}
h3{{font-size:18px;margin:26px 0 6px}}p{{margin:0 0 12px}}.note{{color:#5b6773;font-size:14px}}a{{color:#003c68}}p a,li a{{text-decoration:none;font-weight:600}}p a::after,li a::after{{content:"\\00a0→"}}</style></head>
<body><main><header><a href="/">← Fantasy Orientering</a></header><h1>{title}</h1>{body}</main></body></html>
'''
root = os.path.join(os.path.dirname(os.path.abspath(b + 'x')), '..', '..')
for key, d in (("terms", "villkor"), ("privacy", "integritet")):
    os.makedirs(os.path.join(root, d), exist_ok=True)
    open(os.path.join(root, d, "index.html"), "w").write(legal(key))
