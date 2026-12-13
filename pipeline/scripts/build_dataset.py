import json, glob, collections, re, datetime as dt, math, sys, os, bisect
import numpy as np
S = sys.argv[1]
comps = {c["id"]: c for c in json.load(open(f"{S}/data/comps_clean.json"))}
MIN_FIN = 3
EXCLUDE = {36940, 36892, 40850, 37141, 37143, 40373, 40929}   # aggregates, chase duplicates, patrol, some foreign pilots, Natt-Njudung (small local night race)
# Eventor (official results, written by eventor.py when the nightly job has the key): competitions with ids from
# 9000000 are Eventor races, and the liveresultat copies of races Eventor has published are dropped
EV_OFFSET = 9_000_000
def _j(name, default):
    try: return json.load(open(f"{S}/data/{name}", encoding="utf-8"))
    except Exception: return default
EVMETA = _j("eventor_meta.json", {})
EXCLUDE |= set(_j("eventor_replaces.json", []))
# races an admin removed: an Eventor event id (all its races) or "lr:<liveresultat id>"
REMOVED_LR = set()
for o in _j("game_overrides.json", []):
    if o["kind"] == "race_remove":
        ref = str(o["ref"])
        if ref.startswith("lr:") and ref[3:].isdigit(): REMOVED_LR.add(int(ref[3:]))
        elif ref.isdigit(): REMOVED_LR |= {int(c) for c, m in EVMETA.items() if str(m.get("eid")) == ref}
EXCLUDE |= REMOVED_LR
print("eventor races", len(EVMETA), "liveresultat copies replaced", len(EXCLUDE) - 7)
SEASON_START = dt.date(2026, 5, 4)
TODAY = dt.date.today()
LAST_ROUND_START = dt.date(2027, 10, 25)   # the season runs to the end of October 2027
def norm(n): return re.sub(r"[\s_-]", "", n.upper())
def _pos(x):
    try: return int(x) > 0
    except Exception: return False
def finished(r): return r["status"] == 0 and _pos(r["result"])
def started(r): return finished(r) or r["status"] in (2, 3, 4)
def monday(d): return d - dt.timedelta(days=d.weekday())
def tier_of(c):
    if EVMETA.get(str(c["id"]), {}).get("cls") == 1: return max(1.2, _tier_name(c))   # Eventor: a championship
    return _tier_name(c)
def _tier_name(c):
    n = c["name"].lower()
    if "ungdoms-sm" in n: return 1.4
    if ("swedish league" in n or n.startswith("dm") or n.startswith("gm,") or "mästerskapen" in n
            or "unionsmatchen" in n or "jwoc" in n or "publiktävling sm" in n or "wcs spec" in n or "woc spect" in n):
        return 1.2
    return 1.0
# Only real competitions count: proper H/D15-21 classes (15 counts as 16) (plain or elite, not K/A/B/short variants),
# no other sports, no club-internal or training races, and at least two of the four age groups
# unless it is a championship (Ungdoms-SM and Unionsmatchen only have 16).
REAL = re.compile(r"^([DH])(15|16|18|20|21)(E|ELIT|ELITE)?$")
# a class name split into parts: relay legs ("H21-1"), heats ("D16-1", "D18E-2" at 25mannamedeln) or stages
PART = re.compile(r"^\s*([DH])\s*(15|16|18|20|21)\s*-?\s*(E|ELIT|ELITE)?\s*-\s*([1-9])\s*$", re.I)
# H15/D15 runners are in the game's youngest category, 16 (their races keep the real class in the label)
def cat(age): return "16" if age == "15" else age
# championship finals split by level: "D21A" is the A-final, "D21B" the B-final (SM). Scored as one race with the
# B-final placed after everyone who finished the A-final, as at the championship itself.
FINAL = re.compile(r"^([DH])(15|16|18|20|21)(E|ELIT|ELITE)?([ABC])$")
def age_of(n):
    m = REAL.match(norm(n)) or PART.match(n) or FINAL.match(norm(n))
    return cat(m.group(2)) if m else None
OTHER_SPORT = re.compile(r"mtbo|mtb-o|ol-skytte|skidorient|\bskid-?o\b|\bvtt\b|trail-?o\b|precision", re.I)
TRAINING = re.compile(r"\bkm\b|klubbmästerskap|klubbmatch|träning|^test\b|\btest \d|fasttest|testløb|ungdomsserie|u-serie|u-ringen|totalresultat", re.I)
_cl = json.load(open(f"{S}/data/classes.json"))
def clean_name(n): return re.sub(r"\s*\((lokal kopia|local copy)[^)]*\)?\s*$", "", n.strip(), flags=re.I).strip()
# Danish and Norwegian races: Swedish never writes ø or æ, and "stafet", "løb", "løp" are Danish/Norwegian words.
# (Eventor, once connected, decides this properly: only Swedish events count.)
FOREIGN = re.compile(r"[øæ]|\bstafet\b|\bløb|\bløp|bornholm|kolding|aarhus|århus|odense|aalborg|ålborg|esbjerg|silkeborg|horsens|vejle|herning|viborg|randers|roskilde|allerød|farum|tisvilde|københavn|copenhagen|danmark|denmark|oslo\b|bergen\b|trondheim|stavanger|kristiansand|drammen|lillehammer|tromsø|norge\b|norway", re.I)
def real_comp(c):
    if not c["name"].strip() or OTHER_SPORT.search(c["name"]) or TRAINING.search(c["name"]): return False
    if c["id"] < EV_OFFSET and FOREIGN.search(c["name"]): return False   # Eventor races are Swedish by their organiser
    ages = {age_of(n) for n in (_cl.get(str(c["id"])) or []) if age_of(n)}
    return len(ages) >= 2 or (len(ages) >= 1 and tier_of(c) > 1)
# Beta test rounds. The O-Event week was the first; the second is played on Stockholm Indoor Cup (6-7 February 2027),
# and only those races count in it. Indoor is another sport: its results score that round and nothing else (no
# strength, prices, classes or form), so they are read on their own and added to the races last. Indoor classes are
# named Herrar/Damer (open, as 21) and H17-20/D17-20, where the 18 and 20 runners race together. A race's class is
# only its label: every runner scores in their own class (an H18 runner in H17-20 counts as H18).
BETA_WEEKS = ["2026-11-02", "2027-02-01"]
BETA_ONLY = {"2027-02-01": {"name": "Stockholm Indoor Cup", "races": [("Stockholm Indoor Cup, dag 1", "2027-02-06", 59668), ("Stockholm Indoor Cup, dag 2", "2027-02-07", 59669)]}}   # name, date, Eventor id (its entries: race_entries.py)
SIDE = re.compile("|".join(re.escape(v["name"]) for v in BETA_ONLY.values()), re.I)
SIDE_CLS = {"HERRAR": "H21", "DAMER": "D21", "H1720": "H17-20", "D1720": "D17-20", "H16": "H16", "D16": "D16"}
def side_comp(c): return bool(SIDE.search(c["name"])) and not TRAINING.search(c["name"])
side = []

events = []
seen_ek = set()
parts = collections.defaultdict(dict)   # (competition, D/H, age, elite) -> {part number: result file}
finals = collections.defaultdict(dict)  # (competition, D/H, age, elite) -> {"A"/"B"/"C": result file}
for p in glob.glob(f"{S}/data/results/*.json"):
    j = json.load(open(p))
    cid = j["id"]; cn = norm(j.get("className", "H16"))
    if cid in EXCLUDE or cid not in comps: continue
    if side_comp(comps[cid]):
        c = comps[cid]; sc = SIDE_CLS.get(cn); d = dt.date.fromisoformat(c["date"])
        rows = [r for r in j["rows"] if r["name"] and r["name"].strip().lower() != "vacant"]; fin = [r for r in rows if finished(r)]
        if sc and len(fin) >= MIN_FIN and d <= TODAY and monday(d).isoformat() in BETA_ONLY and not any(x["id"] == f"{cid}:{sc}" for x in side):
            side.append({"id": f"{cid}:{sc}", "cid": cid, "eo": 0, "name": f'{clean_name(c["name"])} ({sc})', "date": c["date"], "d": d, "tier": 1.0,
                         "g": sc[0], "cls": sc, "rows": rows, "fin": fin, "side": True})
        continue
    pm = PART.match(j.get("className", ""))
    if pm and real_comp(comps[cid]) and dt.date.fromisoformat(comps[cid]["date"]) <= TODAY:
        parts[(cid, pm.group(1).upper(), pm.group(2), (pm.group(3) or "").upper())][int(pm.group(4))] = j
        continue
    fm = FINAL.match(cn)
    if fm and real_comp(comps[cid]) and dt.date.fromisoformat(comps[cid]["date"]) <= TODAY:
        finals[(cid, fm.group(1), fm.group(2), "E" if fm.group(3) else "")][fm.group(4)] = j
        continue
    m = REAL.match(cn)
    if not m or not real_comp(comps[cid]): continue
    ek = f"{cid}:{cn}"
    if ek in seen_ek: continue
    seen_ek.add(ek)
    c = comps[cid]
    rows = [r for r in j["rows"] if r["name"] and r["name"].strip().lower() != "vacant"]
    fin = [r for r in rows if finished(r)]
    if len(fin) < MIN_FIN: continue
    d = dt.date.fromisoformat(c["date"])
    if d > TODAY: continue   # today's races count as their results come in (live), tomorrow's not yet
    g, age = m.group(1), cat(m.group(2))
    # the label keeps the real class (H21 and H21E are different races in the same competition)
    events.append({"id": ek, "cid": cid, "eo": EVMETA.get(str(cid), {}).get("eid", 0), "name": f'{clean_name(c["name"])} ({cn})', "date": c["date"], "d": d, "tier": tier_of(c),
                   "g": g, "cls": g + age, "rows": rows, "fin": fin})
for (cid, g, age, el), F in finals.items():
    if "A" not in F: continue
    c = comps[cid]; rows = []; slow = 0
    if re.search(r"\bkval", c["name"], re.I):   # qualification heats named A/B/C: each heat is a race of its own
        for lv in sorted(F):
            rs = [r for r in F[lv]["rows"] if r["name"] and r["name"].strip().lower() != "vacant"]; fin = [r for r in rs if finished(r)]
            if len(fin) < MIN_FIN: continue
            cls = g + age + el
            events.append({"id": f"{cid}:{cls}-{lv}", "cid": cid, "eo": EVMETA.get(str(cid), {}).get("eid", 0), "name": f'{clean_name(c["name"])} ({cls}-{lv})', "date": c["date"],
                           "d": dt.date.fromisoformat(c["date"]), "tier": tier_of(c), "g": g, "cls": g + cat(age), "rows": rs, "fin": fin})
        continue
    for lv in sorted(F):
        rs = [dict(r) for r in F[lv]["rows"] if r["name"] and r["name"].strip().lower() != "vacant"]
        fin_t = [int(r["result"]) for r in rs if finished(r)]
        off = (slow - min(fin_t) + 1000) if fin_t and slow and min(fin_t) <= slow else 0   # B-final starts after the A-final's last
        for r in rs:
            if finished(r): r["result"] = str(int(r["result"]) + off)
        rows += rs
        if fin_t: slow = max(slow, max(fin_t) + off)
    fin = [r for r in rows if finished(r)]
    if len(fin) < MIN_FIN: continue
    cls = g + age + el
    events.append({"id": f"{cid}:{cls}:final", "cid": cid, "eo": EVMETA.get(str(cid), {}).get("eid", 0), "name": f'{clean_name(c["name"])} ({cls})', "date": c["date"],
                   "d": dt.date.fromisoformat(c["date"]), "tier": tier_of(c), "g": g, "cls": g + cat(age), "rows": rows, "fin": fin})
print("championship finals", sum(1 for e in events if e["id"].endswith(":final")))
# ---- split classes ----
# A relay lists each leg as its own class. The same numbered team names ("OK Linné 1") come back on every leg with a
# different runner each time, and the last leg holds the team's final place and total time. Heats and stages are
# scored like any race: heats have no team names in common, stages have the same runners in every part.
TEAMNO = re.compile(r"\s+\d{1,2}$")
RELAYNAME = re.compile(r"stafett|relay|relais|staffel|kavle|tiomila|jukola|venla|budkavle", re.I)
def _rows(j): return [r for r in j["rows"] if r["name"] and r["name"].strip().lower() != "vacant"]
for (cid, g, age, el), P in parts.items():
    c = comps[cid]; d = dt.date.fromisoformat(c["date"]); legs = sorted(P); cls = g + age + el; age = cat(age)
    relay = bool(EVMETA.get(str(cid), {}).get("relay"))
    if len(legs) >= 2 and not relay:
        a, b = _rows(P[legs[0]]), _rows(P[legs[1]])
        ca, cb = {r["club"] for r in a}, {r["club"] for r in b}
        na, nb = {r["name"].strip().lower() for r in a}, {r["name"].strip().lower() for r in b}
        numbered = sum(1 for r in a if TEAMNO.search(r["club"] or "")) / max(1, len(a))
        relay = len(ca & cb) >= .6 * max(1, min(len(ca), len(cb))) and len(na & nb) <= .2 * max(1, min(len(na), len(nb))) and (numbered >= .6 or bool(RELAYNAME.search(c["name"])))
    if not relay:
        for k in legs:
            rows = _rows(P[k]); fin = [r for r in rows if finished(r)]
            if len(fin) < MIN_FIN: continue
            events.append({"id": f"{cid}:{cls}-{k}", "cid": cid, "eo": EVMETA.get(str(cid), {}).get("eid", 0), "name": f'{clean_name(c["name"])} ({cls}-{k})', "date": c["date"], "d": d,
                           "tier": tier_of(c), "g": g, "cls": g + age, "rows": rows, "fin": fin})
        continue
    final = {r["club"]: r for r in _rows(P[legs[-1]])}
    rows = []
    for k in legs:
        for r in _rows(P[k]):
            t = final.get(r["club"])
            if not t: continue
            rows.append({"name": r["name"], "club": TEAMNO.sub("", r["club"] or ""), "team": r["club"], "leg": k, "own": r["status"],
                         "result": t["result"], "status": r["status"] if r["status"] in (2, 3, 4) else (0 if finished(t) else 2), "teamok": finished(t)})
    teams_fin = {r["team"] for r in rows if r["teamok"]}
    if len(teams_fin) < MIN_FIN: continue
    events.append({"id": f"{cid}:{cls}:relay", "cid": cid, "eo": EVMETA.get(str(cid), {}).get("eid", 0), "name": f'{clean_name(c["name"])} ({cls}, relay)', "date": c["date"], "d": d,
                   "tier": tier_of(c), "g": g, "cls": g + age, "rows": rows, "fin": [r for r in rows if r["teamok"] and finished(r)], "relay": True})
print("relays", sum(1 for e in events if e.get("relay")), "split heats/stages", sum(1 for e in events if not e.get("relay") and e["id"].count("-") and ":" in e["id"] and e["id"].split(":")[1][-2:-1] == "-"))
# some organisers publish the same race as two competitions: keep one copy per race, date and class
_best = {}
for e in events:
    k = (e["name"].lower(), e["date"])
    if k not in _best or (len(e["fin"]), -e["cid"]) > (len(_best[k]["fin"]), -_best[k]["cid"]): _best[k] = e
print("duplicate race copies dropped", len(events) - len(_best))
events = sorted(_best.values(), key=lambda e: (e["date"], e["id"]))
print("counted event-classes", len(events))
# one runner = same name, same club, same sex. Two people who share a name but run for different clubs stay apart.
# Results under a district association ("... OF"), a "förbund" or with no club go to the runner's real club when
# exactly one runner of that name has one; otherwise they stay a separate runner.
def nclub(c): return re.sub(r"\s+", " ", (c or "").strip()).lower()
NONCLUB = re.compile(r"^$|\bof$|orienteringsförbund|förbund$")
_real = collections.defaultdict(set)
def rawcls(e):   # the class as raced ("H15"), before 15 and 16 are counted as one
    m = re.match(r"[DH]\d+", str(e.get("id", "")).split(":", 1)[-1]); return m.group() if m else e.get("cls")
_realcls = collections.defaultdict(list)   # (name, sex) -> [(club, class, date)]: which class each club's runner ran, and when
for e in events:
    for r in e["rows"]:
        c = nclub(r["club"])
        if started(r) and not NONCLUB.search(c):
            _real[(r["name"].strip().lower(), e["g"])].add(c); _realcls[(r["name"].strip().lower(), e["g"])].append((c, rawcls(e), e["d"]))
# spellings of one club ("1900 Orientering" and "Aarhus 1900 Orientering"): a name that sits whole inside the other is the same club
# A joint relay team ("IFK Lidingö SOK / Täby OK") is never a runner's club: it maps to the part the runner also
# races for on their own, and a club name never maps into a joint name.
JOINT = re.compile(r"\s*/\s*|\s+&\s+")
_canon = {}
for nk, cs in _real.items():
    for c in cs:
        if JOINT.search(c):
            own = [x for x in JOINT.split(c) if x.strip() in cs]
            if len(own) == 1: _canon[(nk, c)] = own[0].strip()
            continue
        longer = [o for o in cs if o != c and len(c) >= 6 and not JOINT.search(o) and re.search(r"(^|\s)" + re.escape(c) + r"($|\s)", o)]
        if len(longer) == 1: _canon[(nk, c)] = longer[0]
for nk in list(_real): _real[nk] = {_canon.get((nk, c), c) for c in _real[nk]}
for nk in list(_realcls): _realcls[nk] = [(_canon.get((nk, c), c), k, d) for c, k, d in _realcls[nk]]
# A district result (GM, DM teams and the like) with several runners of that name in real clubs: it goes to the one who
# runs the same class, the nearest in time (within a year); failing that, to the one whose club is in that district;
# if neither settles it, it stays apart.
def _by_class(nk, cls, d):
    if not cls or d is None: return None
    near = collections.Counter()
    for c, k, dd in _realcls.get(nk, ()):
        if k == cls and abs((dd - d).days) <= 366: near[c] += 1
    if not near: return None
    top = near.most_common(2)
    return top[0][0] if len(top) == 1 or top[0][1] >= 3 * top[1][1] else None
# Which district each club belongs to, learnt from district results that could be placed: a club whose runners run for
# "Skånes OF" is a Skåne club. When the class does not settle it, the runner's club in that district is the one.
_clubdist = collections.Counter()
for e in events:
    for r in e["rows"]:
        dc = nclub(r["club"])
        if not dc or not NONCLUB.search(dc): continue
        nk = (r["name"].strip().lower(), e["g"]); real = _real.get(nk, ())
        m = next(iter(real)) if len(real) == 1 else (_by_class(nk, rawcls(e), e.get("d")) if real else None)
        if m: _clubdist[(dc, m)] += 1
def _by_district(nk, dc):
    c = [x for x in _real.get(nk, ()) if _clubdist[(dc, x)] >= 2]
    return c[0] if len(c) == 1 else None
_dist_moved = collections.Counter(); _dist_alias = {}; _dist_keys = set()
def rkey(r, e):
    n, c, g = r["name"].strip().lower(), nclub(r["club"]), e["g"]
    c = _canon.get(((n, g), c), c)
    if NONCLUB.search(c):
        real = _real.get((n, g), ())
        if len(real) == 1: c = next(iter(real))
        elif real:
            m = _by_class((n, g), rawcls(e), e.get("d")) or (_by_district((n, g), c) if c else None)
            if m: _dist_moved[c] += 1; _dist_alias.setdefault(f"{n}|{c}|{g}", f"{n}|{m}|{g}"); _dist_keys.add(f"{n}|{m}|{g}"); c = m
    return f"{n}|{c}|{g}"

# ---- strength ratings (field-adjusted log-time model), vectorised ----
keys_all = sorted({rkey(r, e) for e in events for r in e["fin"]})
kix = {k: i for i, k in enumerate(keys_all)}
ev_i, run_i, perf = [], [], []
for ei, e in enumerate(events):
    if e.get("relay"): continue
    lt = np.array([np.log(int(r["result"])) for r in e["fin"]])
    m = np.median(lt)
    for r, x in zip(e["fin"], lt):
        ev_i.append(ei); run_i.append(kix[rkey(r, e)]); perf.append(-(x - m))
ev_i = np.array(ev_i); run_i = np.array(run_i); perf = np.array(perf)
nR, nE = len(keys_all), len(events)
cnt = np.bincount(run_i, minlength=nR).astype(float)
evcnt = np.bincount(ev_i, minlength=nE).astype(float)
LAMBDA = 2.0
# Newer races count more: a race's weight halves every STR_HALF days (default 270), so the rating follows form.
# Each race is also scored with the ratings as they stood at the end of its own week (only races up to then), so a
# result is judged by what was known when it was run and later races do not change it.
STR_HALF = float(os.environ.get("STR_HALF", "270"))
perf_day = np.array([events[i]["d"].toordinal() for i in ev_i]) if len(ev_i) else np.zeros(0, int)
evcnt_all = np.bincount(ev_i, minlength=nE).astype(float)
gmask = {g: np.array([k.endswith("|" + g) for k in keys_all]) for g in "DH"}
def solve(cut, rating0, iters):
    m = perf_day <= cut
    ei, ri, pf, w = ev_i[m], run_i[m], perf[m], 0.5 ** ((cut - perf_day[m]) / STR_HALF)
    evc = np.maximum(np.bincount(ei, minlength=nE).astype(float), 1)
    cw = np.bincount(ri, weights=w, minlength=nR)
    r = rating0.copy()
    for _ in range(iters):
        fm = np.bincount(ei, weights=r[ri], minlength=nE) / evc
        r = np.bincount(ri, weights=w * (pf + fm[ei]), minlength=nR) / (cw + LAMBDA)
    return r, np.bincount(ri, minlength=nR)
def to_pct(r, n):
    # D and H never share a start list, so their rating scales are separate: percentiles are taken within each gender
    out = np.full(nR, 0.05)
    for g in "DH":
        pv = np.sort(r[(n >= 3) & gmask[g]])
        if len(pv):
            sel = gmask[g] & (n > 0); out[sel] = np.searchsorted(pv, r[sel]) / len(pv)
    return out
# ratings at the end of every week that has races (warm-started from the week before)
wk_of = lambda d: d.toordinal() - d.weekday()
weeks_with_races = sorted({wk_of(e["d"]) for e in events})
STRW, _r = {}, np.zeros(nR)
for k_, wk in enumerate(weeks_with_races):
    _r, _n = solve(wk + 6, _r, 40 if k_ == 0 else 12)
    STRW[wk] = to_pct(_r, _n)
print("strength ratings per week", len(STRW), "half-life", STR_HALF, "days")
# today's ratings: for deciding which coming races are big, and the runners' shown strength
_r, _n = solve(TODAY.toordinal(), _r, 25)
_now = to_pct(_r, _n)
STR = {k: float(_now[kix[k]]) for k in keys_all}
TOP = {k for k, v in STR.items() if v >= 0.85}
_cur = {"p": _now}
def str_now(k):
    i = kix.get(k)
    return 0.05 if i is None else float(_cur["p"][i])
def use_week(e): _cur["p"] = STRW.get(wk_of(e["d"]), _now)
def beat_w(s): return 0.1 + 1.9 * s ** 3

# ---- scoring ----
FIN, CAP_BEAT = 2.0, 35.0
def score_relay(e):
    # every runner gets the team's result: its place, the teams it beat (worth their runners' average class) and its
    # margin to the winning team as a share of the winning time, so 3 minutes behind in a 4-hour relay is close
    T = {}
    for r in e["rows"]:
        t = T.setdefault(r["team"], {"keys": [], "rows": [], "time": int(r["result"]) if _pos(r["result"]) else 0, "ok": r["teamok"]})
        t["keys"].append(rkey(r, e)); t["rows"].append(r)
    tstr = {n: sum(str_now(k) for k in t["keys"]) / len(t["keys"]) for n, t in T.items()}
    fin = sorted(((n, t["time"]) for n, t in T.items() if t["ok"]), key=lambda x: x[1])
    win = fin[0][1]; times = [x for _, x in fin]
    top10 = sorted((tstr[n] for n, _ in fin), reverse=True)[:10]
    qf = 0.75 + 0.75 * (sum(top10) / len(top10))
    sizef = min(1.0, 0.4 + 0.6 * (len(fin) - 3) / 17)
    out = {}
    for n, t in T.items():
        for r, key in zip(t["rows"], t["keys"]):
            if r["own"] in (2, 3, 4): out[key] = {"k": {2: "DNF", 3: "MP", 4: "DSQ"}[r["own"]], "pts": -5.0}; continue
            if not t["ok"]: out[key] = {"k": "DNF", "pts": 0.0}; continue   # a teammate did not finish: no points, no penalty
            rank = 1 + bisect.bisect_left(times, t["time"])
            beaten = [m for m, x in fin if x > t["time"]]
            wsum = sum(beat_w(tstr[m]) for m in beaten)
            gap = (t["time"] - win) / win
            speed = max(0.0, 18 - 80 * gap) * qf * sizef
            pod = {1: 12, 2: 7, 3: 4}.get(rank, 0) * qf * sizef
            raw = FIN + min(CAP_BEAT, wsum) + speed + pod
            out[key] = {"k": "F", "rank": rank, "beaten": len(beaten), "t": t["time"], "gap": round(gap, 4), "pts": round(raw * e["tier"], 1), "topb": 0}
    return out
def score_event(e):
    if e.get("relay"): return score_relay(e)
    fin = sorted(e["fin"], key=lambda r: int(r["result"]))
    win = int(fin[0]["result"])
    fk = [(rkey(r, e), int(r["result"])) for r in fin]
    top10 = sorted((str_now(k) for k, _ in fk), reverse=True)[:10]
    qf = 0.75 + 0.75 * (sum(top10) / len(top10))
    sizef = min(1.0, 0.4 + 0.6 * (len(fin) - 3) / 17)
    times = [x for _, x in fk]
    out = {}
    for r in e["rows"]:
        key = rkey(r, e)
        if not started(r): continue
        if finished(r):
            t = int(r["result"])
            rank = 1 + bisect.bisect_left(times, t)
            beaten_list = [k for k, x in fk if x > t]
            wsum = sum(beat_w(str_now(k)) for k in beaten_list)
            topb = sum(1 for k in beaten_list if str_now(k) >= 0.85)
            gap = (t - win) / win
            speed = max(0.0, 18 - 80 * gap) * qf * sizef
            pod = {1: 12, 2: 7, 3: 4}.get(rank, 0) * qf * sizef
            raw = FIN + min(CAP_BEAT, wsum) + speed + pod
            out[key] = {"k": "F", "rank": rank, "beaten": len(beaten_list), "t": t, "gap": round(gap, 4), "pts": round(raw * e["tier"], 1), "topb": topb}
        else:
            out[key] = {"k": {2: "DNF", 3: "MP", 4: "DSQ"}[r["status"]], "pts": -5.0}
    return out
for e in events:
    use_week(e); e["scores"] = score_event(e); e["n"] = len({r["team"] for r in e["fin"]}) if e.get("relay") else len(e["fin"])

# ---- runners ----
names = collections.defaultdict(collections.Counter)
clubs = collections.defaultdict(collections.Counter)
clsc = collections.defaultdict(collections.Counter)
clsy = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))   # key -> year -> class counts
series = collections.defaultdict(list)   # key -> [(date, pts)]
for e in events:
    for r in e["rows"]:
        if not started(r): continue
        k = rkey(r, e)
        names[k][r["name"].strip()] += 1
        clubs[k][(r["club"] or "").strip()] += 1
        clsc[k][e["cls"]] += 1
        clsy[k][int(e["date"][:4])][e["cls"]] += 1
for e in events:
    for k, s in e["scores"].items(): series[k].append((e["date"], s["pts"]))
def pick_club(cn):
    nondist = [(c, n) for c, n in cn.most_common() if c and not re.search(r"\bOF$|Orienteringsförbund|^\s*$", c)]
    own = [(c, n) for c, n in nondist if not JOINT.search(c)]   # a joint relay team is not the runner's club
    return (own or nondist or cn.most_common())[0][0]
starts = {k: len(series[k]) for k in names}
POOL_MIN = 3
pool = sorted([k for k in names if starts[k] >= POOL_MIN], key=lambda k: (names[k].most_common(1)[0][0], k))
print("runners total", len(names), "pool", len(pool))

# ---- rounds ----
# A live game week needs at least two big competitions. A big competition has at least 100 competitors (everyone
# entered, all classes, from Eventor; or at least 40 entered in D/H 15-21 when Eventor gives no total) and a good field: at least 5 of the game's top runners (top 15% by class
# rating) entered or racing in D/H 16-21. Admins can add or remove races and force a week on or off. A week is
# decided when it starts (from the data on its Monday morning) and then kept; until then it is shown as provisional.
LIVE_START = dt.date(2026, 11, 2)
EVINFO = _j("eventor_events.json", None)
OVR = _j("game_overrides.json", [])
WEEK_ON = {o["ref"] for o in OVR if o["kind"] == "week_on"}; WEEK_OFF = {o["ref"] for o in OVR if o["kind"] == "week_off"}
BIG_N, BIG_NY, BIG_TOP = 100, 40, 5   # BIG_NY: entries in D/H 15-21 only, when Eventor gives no total
EVWEEKS = None; EVBIG = {}
if EVINFO is not None:
    top_in = collections.defaultdict(set)
    for en in _j("eventor_entries.json", []):
        if en.get("side"): continue
        k = rkey({"name": en["name"], "club": en["club"]}, {"g": en["cls"][0]})
        if k in TOP: top_in[en["eid"]].add(k)
    for e in events:
        eid = EVMETA.get(str(e["cid"]), {}).get("eid")
        if eid: top_in[eid] |= {rkey(r, e) for r in e["fin"]} & TOP
    weeks_now = collections.defaultdict(set)
    for ev in EVINFO:
        big = ev.get("forced") or (((ev.get("n") or 0) >= BIG_N or (ev.get("ny") or 0) >= BIG_NY) and len(top_in.get(ev["eid"], ())) >= BIG_TOP)
        EVBIG[ev["eid"]] = {"big": bool(big), "n": ev.get("n"), "top": len(top_in.get(ev["eid"], ()))}
        if big:
            for d in ev["dates"]: weeks_now[monday(dt.date.fromisoformat(d)).isoformat()].add(ev["eid"])
    # a week that has started keeps what it was decided as
    fp = f"{S}/data/eventor/weeks_final.json"; final = _j("eventor/weeks_final.json", {})
    EVWEEKS = {}
    wk = SEASON_START
    while wk <= LAST_ROUND_START:
        k = wk.isoformat(); wk_started = wk <= TODAY
        if wk_started and k in final: EVWEEKS[k] = final[k]
        else:
            EVWEEKS[k] = {"big": len(weeks_now.get(k, ())), "final": wk_started}
            if wk_started: final[k] = EVWEEKS[k]
        wk += dt.timedelta(days=7)
    os.makedirs(os.path.dirname(fp), exist_ok=True); json.dump(final, open(fp, "w"))
    print("races ahead (name, date, competitors, top runners entered):", [(ev["name"], ev["dates"][0], EVBIG[ev["eid"]]["n"], EVBIG[ev["eid"]]["top"]) for ev in sorted(EVINFO, key=lambda x: x["dates"][0]) if ev["dates"] and ev["dates"][0] >= TODAY.isoformat()])
    print("big competitions:", sorted(((ev["name"], ev["dates"][0], EVBIG[ev["eid"]]["n"], EVBIG[ev["eid"]]["top"]) for ev in EVINFO if EVBIG[ev["eid"]]["big"]), key=lambda x: x[1]))
# ---- without Eventor ----
# The nightly job keeps a copy of Eventor's race list (data/eventor is cached between runs), added to night by night.
# When the key is missing the game carries on with what it has: liveresultat's races, that copy, hand-entered races and
# start lists, and it judges which races are big from what it knows (see guess_big). Weeks and locks then follow the
# same rules as with Eventor, only from those guesses; admins can still force anything.
SNAP_P = f"{S}/data/eventor/snapshot.json"
SNAP = _j("eventor/snapshot.json", {"events": {}, "upcoming": {}})
if EVINFO is not None:
    for ev in EVINFO:
        SNAP["events"][str(ev["eid"])] = {"name": ev.get("name", ""), "dates": ev.get("dates", []), "big": EVBIG.get(ev["eid"], {}).get("big", False)}
    for u in _j("eventor_upcoming.json", []):
        SNAP["upcoming"][str(u["eid"])] = u
    SNAP["asof"] = TODAY.isoformat()
    os.makedirs(os.path.dirname(SNAP_P), exist_ok=True); json.dump(SNAP, open(SNAP_P, "w"), ensure_ascii=False)
NO_EVENTOR = EVINFO is None
STARTLISTS = _j("lr_startlists.json", {})
CHAMP = re.compile(r"\bsm\b|\bsm[,:\s-]|ungdoms-sm|\busm\b|swedish league|sverigepremi|\bdm\b|distriktsmästerskap|o-ringen|25-?manna|tiomila|smålandskavlen|silva league|nationell", re.I)
def race_series(n):
    # one name for the same race year after year: no digits, no stage words, no punctuation
    n = re.sub(r"\d+|\b(dag|etapp|stage|day|del)\b|[^a-zåäöü ]", " ", clean_name(n).lower())
    return " ".join(n.split())
def same_race(x, y):
    # the same race under two spellings ("O-Event: Sprint by night, Borås" / "O-event, dag 1 - Sprint by Night"):
    # most of the words of the shorter name are in the longer one
    a, b = set(race_series(x).split()), set(race_series(y).split())
    if not a or not b: return False
    return len(a & b) >= 0.75 * min(len(a), len(b))
_cfin = collections.defaultdict(int); _ctop = collections.defaultdict(set)
for e in events:
    _cfin[e["cid"]] += len(e["fin"]); _ctop[e["cid"]] |= {rkey(r, e) for r in e["fin"]} & TOP
BIG_SERIES = {race_series(comps[c]["name"]) for c in _cfin if c in comps and _cfin[c] >= 40 and len(_ctop[c]) >= BIG_TOP}
def sl_top(cid):
    rows = STARTLISTS.get(str(cid), [])
    return len(rows), len({rkey({"name": r["name"], "club": r["club"]}, {"g": r["cls"][0]}) for r in rows} & TOP)
def guess_big(name, cid=None, known=None):
    if known: return True, "eventor"
    if CHAMP.search(name): return True, "namn"
    if race_series(name) in BIG_SERIES: return True, "tidigare"
    if cid:
        n, t = sl_top(cid)
        if n >= 40 and t >= BIG_TOP: return True, "startlista"
    return False, ""
AHEAD = []   # every race known from the week before today on: {"name", "date", "cid", "eo", "big"}
if NO_EVENTOR:
    _from = (monday(TODAY) - dt.timedelta(days=7)).isoformat()
    for c in comps.values():
        if c["date"] >= _from and c["id"] not in EXCLUDE and c["id"] < EV_OFFSET and real_comp(c):
            AHEAD.append({"name": clean_name(c["name"]), "date": c["date"], "cid": c["id"], "eo": 0})
    for eid, ev in SNAP.get("events", {}).items():
        for d in ev.get("dates", []):
            if d >= _from: AHEAD.append({"name": ev["name"], "date": d, "cid": None, "eo": int(eid), "snapbig": ev.get("big")})
    for m in _j("manual_events.json", []):
        if m["date"] >= _from: AHEAD.append({"name": m["name"], "date": m["date"], "cid": None, "eo": 0})
    # the public race calendar (scripts/race_calendar.py): championships count as big, the rest are judged like any race
    for m in _j("calendar_events.json", []):
        if m["date"] >= _from: AHEAD.append({"name": m["name"], "date": m["date"], "cid": None, "eo": int(m["eo"]), "snapbig": m.get("level") == 1, "cal": 1})
    _seen = []
    for a in AHEAD:
        b, why = guess_big(a["name"], a.get("cid"), a.get("snapbig"))
        a["big"], a["why"] = b, why
        # the same race from two sources (liveresultat, the calendar, a hand-entered race) is one race
        m = next((x for x in _seen if x["date"] == a["date"] and (race_series(x["name"]) == race_series(a["name"]) or same_race(x["name"], a["name"]))), None)
        if m:
            m["big"] = m["big"] or b; m["cid"] = m["cid"] or a["cid"]; m["eo"] = m["eo"] or a["eo"]; m["cal"] = m.get("cal") or a.get("cal")
            if a["eo"] and not m.get("cid"): m["name"] = a["name"]   # the calendar's spelling
        else: _seen.append(a)
    AHEAD = sorted(_seen, key=lambda a: (a["date"], a["name"]))
    weeks_big = collections.defaultdict(int); weeks_all = collections.defaultdict(int)
    for a in AHEAD:
        k = monday(dt.date.fromisoformat(a["date"])).isoformat(); weeks_all[k] += 1
        if a["big"]: weeks_big[k] += 1
    fp = f"{S}/data/eventor/weeks_final.json"; final = _j("eventor/weeks_final.json", {})
    EVWEEKS = {}
    wk = SEASON_START
    while wk <= LAST_ROUND_START:
        k = wk.isoformat(); wk_started = wk <= TODAY
        if wk_started and k in final: EVWEEKS[k] = final[k]
        elif wk >= monday(TODAY):
            # a week with no big race known but several races is played: better a round too many than one lost
            n = weeks_big.get(k, 0)
            EVWEEKS[k] = {"big": n if n >= 2 or weeks_all.get(k, 0) < 4 else 2, "final": wk_started, "guess": True}
            if wk_started: final[k] = EVWEEKS[k]
        wk += dt.timedelta(days=7)
    os.makedirs(os.path.dirname(fp), exist_ok=True); json.dump(final, open(fp, "w"))
    print("WITHOUT EVENTOR: races ahead", len(AHEAD), "judged big", [(a["date"], a["name"], a["why"]) for a in AHEAD if a["big"]][:40])
# The O-Event week is the beta test round. After it the game waits for the official launch, the week of
# Sverigepremiären (its dates come from Eventor; the week below is kept until they do): every week in between is
# skipped, the launch week is on.
BETA_WEEK = BETA_WEEKS[0]
LAUNCH = _j("eventor/launch.json", None) or {"name": "Sverigepremiären", "dates": ["2027-03-05", "2027-03-06", "2027-03-07"], "guess": True}
LAUNCH_WEEK = monday(dt.date.fromisoformat(LAUNCH["dates"][0])).isoformat()
# the year the coming season is played: classes and ages are for then (a D16 runner who turns 17 that year is in D18
# from the premiere, and a 14-year-old who turns 15 comes into the game)
SY = max(TODAY.year, int(LAUNCH["dates"][0][:4])) if str(TODAY) < LAUNCH["dates"][0] else TODAY.year
print("launch week", LAUNCH_WEEK, LAUNCH["dates"], "(not yet confirmed by Eventor)" if LAUNCH.get("guess") else "(from Eventor)")
# Each live week locks the evening before its first big race, at 20:00 Swedish time (the first race of any kind when
# the week has no big one known yet; Monday 00:00 when nothing is known). Only races after the lock count for the
# round. A lock that has passed is kept as it was, whatever the race list says later.
from zoneinfo import ZoneInfo
STO = ZoneInfo("Europe/Stockholm"); NOW = dt.datetime.now(STO)
first_big = {}
if EVINFO is not None:
    for ev in EVINFO:
        if EVBIG.get(ev["eid"], {}).get("big"):
            for d in ev["dates"]:
                k = monday(dt.date.fromisoformat(d)).isoformat()
                first_big[k] = min(first_big.get(k, d), d)
first_any = {}
for a in AHEAD:
    k = monday(dt.date.fromisoformat(a["date"])).isoformat()
    first_any[k] = min(first_any.get(k, a["date"]), a["date"])
    if a["big"]: first_big[k] = min(first_big.get(k, a["date"]), a["date"])
first_big[LAUNCH_WEEK] = min(first_big.get(LAUNCH_WEEK, LAUNCH["dates"][0]), LAUNCH["dates"][0])
lk_path = f"{S}/data/eventor/locks_final.json"; locks_final = _j("eventor/locks_final.json", {})
# an admin can move a week's deadline by hand: pipeline/lock_overrides.json {"<Monday>": "<ISO time>"} wins over everything
try: LOCK_OVR = json.load(open(f"{S}/lock_overrides.json"))
except Exception: LOCK_OVR = {}
def lock_of(wk, ids):
    k = wk.isoformat()
    if k in LOCK_OVR:
        if dt.datetime.fromisoformat(LOCK_OVR[k]) <= NOW: locks_final[k] = LOCK_OVR[k]
        return LOCK_OVR[k]
    if k in locks_final: return locks_final[k]
    first = first_big.get(k) or first_any.get(k) or min((e["d"].isoformat() for e in events if e["id"] in ids), default=None)
    if not first: return None
    t = dt.datetime.combine(dt.date.fromisoformat(first) - dt.timedelta(days=1), dt.time(20, 0), STO)
    if t <= NOW: locks_final[k] = t.isoformat()
    return t.isoformat()
_evday = {e["id"]: e["d"] for e in events + side}
rounds = []
wk = SEASON_START; i = 0
while wk <= LAST_ROUND_START:
    k = wk.isoformat()
    ids = [e["id"] for e in (side if k in BETA_ONLY else events) if monday(e["d"]) == wk]
    lock = lock_of(wk, ids) if wk >= LIVE_START else None
    if lock:   # races on days after the lock count (a lock at midnight counts that day's races)
        lday = (dt.datetime.fromisoformat(lock) - dt.timedelta(minutes=1)).date()
        ids = [x for x in ids if _evday[x] > lday]
    end = wk + dt.timedelta(days=6)
    w = EVWEEKS.get(wk.isoformat()) if EVWEEKS is not None else None
    big = w["big"] if w else None; decided = bool(w and w["final"])
    k = wk.isoformat()
    beta = k in BETA_WEEKS
    wait = BETA_WEEK < k < LAUNCH_WEEK and not beta
    skip = wait or (wk >= LIVE_START and k != LAUNCH_WEEK and not beta and (k in WEEK_OFF or (k not in WEEK_ON and w is not None and decided and big < 2)))
    pending = wk >= LIVE_START and not wait and not beta and k != LAUNCH_WEEK and w is not None and not decided and k not in WEEK_ON and k not in WEEK_OFF
    rounds.append({"n": i + 1, "start": k, "end": end.isoformat(), "events": [] if skip else ids, "final": end < TODAY, "big": big, "skip": skip,
                   "pending": pending, "forced": "on" if k in WEEK_ON or k == LAUNCH_WEEK or beta else "off" if k in WEEK_OFF or wait else None,
                   "beta": beta, **({"only": BETA_ONLY[k]["name"]} if k in BETA_ONLY else {}), "launch": k == LAUNCH_WEEK, "wait": wait, "lock": lock})
    wk += dt.timedelta(days=7); i += 1
os.makedirs(os.path.dirname(lk_path), exist_ok=True); json.dump(locks_final, open(lk_path, "w"))
# Numbers: Sverigepremiären is Omgång 1 and only weeks that are played count, so a skipped week takes no number.
# The weeks before the beta round are practice rounds (for replaying), numbered on their own.
_n = _p = 0
for r in rounds:
    if r["skip"] or r["beta"]: r["no"] = None
    elif r["start"] >= LAUNCH_WEEK: _n += 1; r["no"] = _n
    else: _p += 1; r["no"] = _p; r["pre"] = True
print("round numbers from the launch:", [(r["start"], r["no"], r["lock"]) for r in rounds if r["start"] >= BETA_WEEK][:8])
print("rounds", len(rounds), [len(r["events"]) for r in rounds])
print("skipped live weeks", [r["start"] for r in rounds if r.get("skip")], "big per live week", [(r["start"], r["big"]) for r in rounds if r["start"] >= LIVE_START.isoformat()])

# ---- prices ----
PTAU, PBETA = float(os.environ.get("PTAU", "37.6")), float(os.environ.get("PBETA", "0.816"))
# ---- each runner's class: the youngest one they really race in ----
# You can race up an age class but never down, so the youngest class someone races in is their class (the most common
# one put juniors who often run H21 into H21). A class counts when it is at least 2 starts or a third of them. Anyone
# seen in an H10-H14 class is young and goes in the game's youngest class, 16.
YOUNG = re.compile(r"^[DH](10|11|12|13|14)$")
# (name, sex) -> {club: the oldest they can be this year}. A runner in H12 in 2026 is at most 12 that year, 13 in 2027.
_young = collections.defaultdict(dict)
for p in glob.glob(f"{S}/data/results/*.json"):
    j = json.load(open(p)); cn = norm(j.get("className", ""))
    if not YOUNG.match(cn): continue
    yr = int((comps.get(j.get("id"), {}).get("date") or str(TODAY.year))[:4]); bound = int(cn[1:]) + SY - yr
    for r in j.get("rows", []):
        if r.get("name") and started(r):   # raced (an entry alone is not enough: some camps list everyone in any class)
            c = nclub(r.get("club")); d = _young[(r["name"].strip().lower(), cn[0])]
            for x in {c} | {x.strip() for x in JOINT.split(c)}: d[x] = min(d.get(x, 99), bound)
AGES = ["16", "18", "20", "21"]
def youth_bound(k):
    # the oldest a runner seen in a youth class can be this year (None when never seen in one)
    n, g = k.split("|")[0], k.rsplit("|", 1)[1]
    yc = _young.get((n, g)) or {}
    b = [yc[c] for c in {nclub(c) for c in clubs[k]} | {k.split("|")[1]} if c in yc]
    return min(b) if b else None
# Runners under 15 are not in the game, nor anyone an admin has hidden (a runner or parent asked to be left out)
HIDE = {o["ref"] for o in OVR if o["kind"] == "runner_hide"}
# ---- birth years and club countries from O-Ringen (scripts/oringen_ages.py) ----
# O-Ringen lists every runner's birth year, in every class, and the country of their club. A runner matched there by
# name and sex (and club, when the name is shared) gets an exact age class; a club O-Ringen knows the country of is
# Swedish or foreign by that, before the hand-kept list below.
_OR = _j("oringen_people.json", []) or []
# O-Ringen sometimes writes å, ä and ö as a letter plus a combining mark: written the way the result lists write them,
# or a runner matches nobody (and came in a second time from O-Ringen)
import unicodedata as _ud
for _p in _OR:
    for _f in ("n", "c"):
        if isinstance(_p.get(_f), str): _p[_f] = _ud.normalize("NFC", _p[_f])
_or_by = collections.defaultdict(list)
CLUB_CC = collections.defaultdict(collections.Counter)
for _p in _OR:
    _or_by[(_p["n"].strip().lower(), _p["g"])].append(_p)
    if _p.get("c") and _p.get("cc"): CLUB_CC[nclub(_p["c"])][_p["cc"]] += 1
def birth_year(k):
    n, g = k.split("|")[0], k.rsplit("|", 1)[1]
    cand = _or_by.get((n, g), [])
    if not cand: return None
    mine = {nclub(c) for c in clubs[k]} | {k.split("|")[1]}
    by_club = {p["b"] for p in cand if nclub(p.get("c", "")) in mine}
    if len(by_club) == 1: return by_club.pop()
    allb = {p["b"] for p in cand}
    return allb.pop() if len(allb) == 1 else None
BIRTH = {k: b for k in pool if (b := birth_year(k))}
# How a runner did at O-Ringen, for the price of runners with little racing in the game's own classes (the youngest
# coming up into 16 start with none). The latest O-Ringen within two years: the share of the class beaten on each stage
# read, weighted by how strong the class is (elite classes and 14-16 highest, short classes lower).
def _or_level(cl, shift=0):
    m = re.match(r"[DH](\d+)", cl or ""); a = int(m.group(1)) if m else 0
    if a <= 16 and "Elit" not in cl: a = min(16, a + shift)   # an older result: as if it were in last summer's class
    # a year on, 15 is the oldest year in 16 and 14 the youngest: the best in 15 are the best in 16 now, so 15 counts as
    # an elite class, 14 and 16 (now the youngest in 18) nearly so
    if "Elit" in cl: f = {21: 1.0, 20: .95, 18: .92}.get(a, .8)
    else: f = {21: .55, 20: .6, 18: .68, 17: .68, 16: .9, 15: 1.0, 14: .9, 13: .6}.get(a, .35)
    return f * (.5 if "Kort" in cl else 1)
def or_score(k):
    n, g = k.split("|")[0], k.rsplit("|", 1)[1]
    cand = [p for p in _or_by.get((n, g), []) if p.get("pl") and p.get("y", 0) >= SY - 3]
    if not cand: return None
    mine = {nclub(c) for c in clubs[k]} | {k.split("|")[1]}
    if len({p["b"] for p in cand}) > 1:   # a shared name: only the one from the runner's club
        cand = [p for p in cand if nclub(p.get("c", "")) in mine]
        if len({p["b"] for p in cand}) != 1: return None
    y = max(p["y"] for p in cand); best = None
    for p in cand:
        if p["y"] != y: continue
        beat = [1 - (pl - 1) / max(1, fin - 1) for pl, fin in p["pl"] if fin]
        if not beat: continue
        b = sum(beat) / len(beat)
        v = _or_level(p.get("cl", ""), SY - 1 - y) * (.2 + .8 * b * b)   # squared: the top of a class counts far more than the middle
        best = v if best is None else max(best, v)
    return None if best is None else round(best * {SY - 1: 1, SY: 1, SY - 2: .9}.get(y, .8), 4)
def age_class(k):
    b = BIRTH.get(k)
    if not b: return None
    a = SY - b; g = k.rsplit("|", 1)[1]
    return None if a < 15 else g + ("16" if a <= 16 else "18" if a <= 18 else "20" if a <= 20 else "21")
print("O-Ringen: people", len(_OR), "pool runners with a birth year", len(BIRTH), "of", len(pool), "clubs with a country", len(CLUB_CC))
_under = {k for k in pool if (youth_bound(k) or 99) <= 14 or (BIRTH.get(k) and SY - BIRTH[k] < 15)}
# Runners from clubs outside Sweden are not in the game (their results still count when others beat them): a runner
# is left out when every club they have raced for is in data/foreign_clubs.json or looks foreign by its name
_fc = _j("foreign_clubs.json", {"clubs": [], "patterns": []})
FOREIGN_CLUBS = set(_fc.get("clubs", [])); FOREIGN_PAT = [re.compile(x, re.I) for x in _fc.get("patterns", [])]
def foreign_club(c):
    cc = CLUB_CC.get(nclub(c))
    if cc: return cc.most_common(1)[0][0] != "SWE"   # O-Ringen knows the club's country
    return c in FOREIGN_CLUBS or any(x.search(c) for x in FOREIGN_PAT)
def foreign_runner(k):
    cs = [c for c in clubs[k] if c and not JOINT.search(c) and not re.search(r"\bOF$|Orienteringsförbund", c)] or [k.split("|")[1]]
    return all(foreign_club(c) for c in cs)
_foreign = {k for k in pool if foreign_runner(k)}
pool = [k for k in pool if k not in _under and k not in HIDE and k not in _foreign]
print("left out: under 15", len(_under), sorted(names[k].most_common(1)[0][0] for k in _under)[:15], "hidden by an admin", len(HIDE),
      "foreign clubs", len(_foreign), collections.Counter(pick_club(clubs[k]) for k in _foreign).most_common(8))
# The youngest coming up into 16 (15 or 16 this season) have few or no results in the game's classes yet: they come in
# from O-Ringen, any of the last three years (one who ran 13 two summers ago and skipped last summer is still there),
# Swedish clubs, regular classes (not the short ones). A runner already in the results with too few races is taken in
# under that key; anyone else gets a key of their own (name, club, sex), priced from O-Ringen alone until they race.
_pset = set(pool); _known = collections.defaultdict(list)
for _k in names: _known[(_k.split("|")[0], _k.rsplit("|", 1)[1])].append(_k)
_or_young = {}
for _p in _OR:
    _a = SY - _p.get("b", 0)
    if not (15 <= _a <= 16) or _p.get("y", 0) < SY - 3 or _p.get("cc") != "SWE" or "Kort" in _p.get("cl", ""): continue
    _id = (_p["n"].strip().lower(), _p["g"], _p["b"])
    if _id not in _or_young or _p["y"] > _or_young[_id]["y"]: _or_young[_id] = _p
_or_added = _or_taken = 0; _or_alias = {}
for (_n, _g, _b), _p in _or_young.items():
    _same = [k for k in _known.get((_n, _g), [])]
    _ok = f"{_n}|{nclub(_p.get('c', ''))}|{_g}"
    _inp = [k for k in _same if k in _pset]
    if _inp:   # racing in the game now: a squad that picked them from O-Ringen keeps them
        if len(_inp) == 1 and _ok != _inp[0]: _or_alias[_ok] = _inp[0]
        continue
    if len({_q["b"] for _q in _or_by.get((_n, _g), [])}) > 1 and len(_same) != 1: continue   # a shared name, unclear who
    if len(_same) == 1:
        k = _same[0]; _or_taken += 1
        if k != _ok: _or_alias[_ok] = k
    elif not _same:
        k = f"{_n}|{nclub(_p.get('c', ''))}|{_g}"; names[k][_p["n"].strip()] += 1; clubs[k][(_p.get("c") or "").strip()] += 1; starts[k] = 0
        _or_added += 1
    else: continue
    if k in HIDE or k in _pset: continue
    BIRTH[k] = _b; pool.append(k); _pset.add(k)
print("from O-Ringen, coming up into 16: in the results with too few races", _or_taken, "new", _or_added)
# This year's class: juniors move up a class at new year, but only half of a class does (D16 is 15 and 16, so the
# 16-year-olds become D18 and the 15-year-olds stay) and the results carry no birth years. So the class comes from
# what the runner does this year: the classes they have raced this year, else the classes they have entered for
# races this year (Eventor entries), else last year's class until they show up in one.
_evdate = {u.get("eid"): u.get("date", "") for u in _j("eventor_upcoming.json", []) or []}
_entcls = collections.defaultdict(collections.Counter)
_bynm = collections.defaultdict(list)
for _k in pool: _bynm[(_k.split("|")[0], _k.rsplit("|", 1)[1])].append(_k)
for _en in _j("eventor_entries.json", []) or []:
    if _en.get("side"): continue   # the beta round's indoor classes say nothing about a runner's class
    if not str(_evdate.get(_en.get("eid"), "")).startswith(str(SY)): continue
    _c = norm(_en.get("cls", ""))
    if not re.match(r"^[DH](15|16|17|18|19|20|21)", _c): continue
    try: _k = rkey({"name": _en["name"], "club": _en.get("club", "")}, {"g": _c[0], "cls": _c, "rawcls": _c})
    except Exception: _k = None
    if _k not in clsc:
        _m = _bynm.get((_en["name"].strip().lower(), _c[0]), [])
        if len(_m) != 1: continue
        _k = _m[0]
    _entcls[_k][_c[0] + {"15": "16", "17": "18", "19": "20"}.get(_c[1:3], _c[1:3])] += 1
# an admin can put a runner in a class by hand (game_overrides "runner_class", ref "runner key=H18"): that decides
CLS_SET = {}
for o in OVR:
    if o["kind"] == "runner_class" and "=" in o["ref"]:
        _k, _c = o["ref"].rsplit("=", 1)
        if re.fullmatch(r"[DH](16|18|20|21)", _c): CLS_SET[_k] = _c
def class_of(k):
    g = k.rsplit("|", 1)[1]
    if k in CLS_SET and CLS_SET[k][0] == g: return CLS_SET[k]
    ac = age_class(k)
    if ac: return ac   # an exact age from O-Ringen decides
    yb = youth_bound(k)
    if yb is not None and yb <= 16: return g + "16"   # seen in a youth class recently enough to be at most 16
    cc = clsy[k].get(SY) or _entcls.get(k) or clsy[k].get(SY - 1) or clsc[k]; tot = sum(cc.values())
    for a in AGES:
        x = cc.get(g + a, 0)
        if x >= 2 or (x and x * 3 >= tot): return g + a
    return cc.most_common(1)[0][0]
CLS = {k: class_of(k) for k in pool}
print("season year", SY, "class from O-Ringen birth year", sum(1 for k in pool if age_class(k)), "| class from the season year: raced", sum(1 for k in pool if clsy[k].get(SY)), "entered only", sum(1 for k in pool if not clsy[k].get(SY) and _entcls.get(k)), "the year before or earlier", sum(1 for k in pool if not clsy[k].get(SY) and not _entcls.get(k)))
# saved squads name runners by key; keys made from a joint relay club before it stopped counting as a club still work
ALIAS = dict(_or_alias)
for k in pool:
    n, g = k.split("|")[0], k.rsplit("|", 1)[1]
    for c in clubs[k]:
        if JOINT.search(c or ""): ALIAS.setdefault(f"{n}|{nclub(c)}|{g}", k)
for (n, g), cs in _real.items():
    for c in cs:
        if JOINT.search(c) and f"{n}|{c}|{g}" not in pool:
            for part in JOINT.split(c):
                k = f"{n}|{part.strip()}|{g}"
                if k in pool: ALIAS.setdefault(f"{n}|{c}|{g}", k); break
# a squad that picked the district copy of a runner keeps that runner: the old key points to the runner it now belongs to
for a, k in _dist_alias.items():
    if k in pool: ALIAS.setdefault(a, k)
ALIAS = {a: k for a, k in ALIAS.items() if a not in pool}
print("old keys kept as aliases", len(ALIAS))
print("district results placed on a runner by class", sum(_dist_moved.values()), _dist_moved.most_common(6))
_moved = [(names[k].most_common(1)[0][0], clsc[k].most_common(1)[0][0], CLS[k]) for k in pool if clsc[k] and CLS[k] != clsc[k].most_common(1)[0][0]]
print("runners in a younger class than their most common one", len(_moved), _moved[:12], "seen in youth classes", len(_young))
W0, DECAY = 2.0, 0.9
allpts = [s["pts"] for e in events for s in e["scores"].values()]
league_mean = sum(allpts) / len(allpts)
ser_sorted = {k: sorted(series[k]) for k in pool}
ser_dates = {k: [d for d, _ in ser_sorted[k]] for k in pool}
def prices_before(cutoff):
    cs = cutoff.isoformat()
    ratings = {}
    gm = [s["pts"] for e in events if e["date"] < cs for s in e["scores"].values()]
    m0 = sum(gm) / len(gm) if gm else league_mean
    for k in pool:
        n = bisect.bisect_left(ser_dates[k], cs)
        if not n: continue
        num = den = 0.0
        for age, (_, p) in enumerate(reversed(ser_sorted[k][:n])):
            w = DECAY ** age; num += w * p; den += w
        ratings[k] = (num + W0 * m0) / (den + W0)
    # prices in tens of euros (the site shows ×100: 20.0 is €2 000), set within each class (H16, D21, ...): the best runner €2 000, then down the class's order.
    # A bigger class has more good runners, so its scale is stretched by the square root of its size against the
    # middle-sized class: in a class of middle size about 8 runners cost €1 600 or more, 36 cost €900 or more; H21,
    # three to four times as big, has about twice as many at each price.
    out = {}
    by = collections.defaultdict(list)
    for k in ratings: by[CLS[k]].append(k)
    sizes = sorted(len(v) for v in by.values()); ref = sizes[len(sizes) // 2]
    for c, ks in by.items():
        order = sorted(ks, key=lambda k: -ratings[k]); tau = PTAU * math.sqrt(len(ks) / ref)
        for i, k in enumerate(order): out[k] = round(2.5 + 17.5 * math.exp(-(i / tau) ** PBETA), 1)
    return out
price_by_round = []
for r in rounds:
    pr = prices_before(dt.date.fromisoformat(r["start"]))
    price_by_round.append({k: pr.get(k, 2.5) for k in pool})
    r["rated"] = len(pr)

hc = {int(k) for k, v in _cl.items() if v and any(age_of(n) for n in v)}
done_cids = {e["cid"] for e in events}
upcoming = []
for c in comps.values():
    if TODAY.isoformat() <= c["date"] <= "2027-10-31" and c["id"] in hc and c["id"] not in EXCLUDE and real_comp(c):
        upcoming.append({"id": c["id"], "name": clean_name(c["name"]), "date": c["date"]})
upcoming.sort(key=lambda x: (x["date"], x["id"]))
_seen = set(); upcoming = [u for u in upcoming if not ((u["name"].lower(), u["date"]) in _seen or _seen.add((u["name"].lower(), u["date"])))]
EVUP = _j("eventor_upcoming.json", None)
if EVUP is not None:
    upcoming = [{"id": 0, "eo": u["eid"], "name": clean_name(u["name"]), "date": u["date"], "big": 1 if EVBIG.get(u["eid"], {}).get("big") else 0}
                for u in EVUP if (u["ages"] >= 2 or u["cls"] == 1) and not TRAINING.search(u["name"]) and not OTHER_SPORT.search(u["name"])]
    _seen = set(); upcoming = [u for u in upcoming if not ((u["name"].lower(), u["date"]) in _seen or _seen.add((u["name"].lower(), u["date"])))]
if NO_EVENTOR:
    _have = {(u["date"], race_series(u["name"])) for u in upcoming}
    for u in upcoming:
        a = next((a for a in AHEAD if a["date"] == u["date"] and same_race(a["name"], u["name"]) and (a.get("eo") or a["big"])), None) \
            or next((a for a in AHEAD if a["date"] == u["date"] and race_series(a["name"]) == race_series(u["name"])), None)
        if a and a["big"]: u["big"] = 1
        if a and a.get("eo"): u["eo"] = a["eo"]
    for a in AHEAD:
        if a["date"] >= TODAY.isoformat() and a["date"] <= "2027-10-31" and (a["date"], race_series(a["name"])) not in _have and not a.get("cid") \
                and not any(u["date"] == a["date"] and same_race(u["name"], a["name"]) for u in upcoming) \
                and not TRAINING.search(a["name"]) and not OTHER_SPORT.search(a["name"]):
            upcoming.append({"id": 0, "eo": a.get("eo") or 0, "name": clean_name(a["name"]), "date": a["date"], "big": 1 if a["big"] else 0}); _have.add((a["date"], race_series(a["name"])))
    upcoming.sort(key=lambda x: (x["date"], x["name"]))
    # as with Eventor: the list shows big races and the calendar's races (championship, national, regional), not
    # every local night cup and veterans' race
    if any(a.get("cal") for a in AHEAD):
        _cal = [a for a in AHEAD if a.get("cal")]
        upcoming = [u for u in upcoming if u.get("big") or any(a["date"] == u["date"] and (a["eo"] == u.get("eo") or same_race(a["name"], u["name"])) for a in _cal)]
print("upcoming races", len(upcoming), "(without Eventor)" if NO_EVENTOR else "")
# the beta round's indoor races, listed as that week's races ahead (before entries are matched: these index upcoming)
for wk_, v in BETA_ONLY.items():
    for nm, d, eo in v["races"]:
        if d < TODAY.isoformat(): continue
        have = next((u for u in upcoming if u["date"] == d and SIDE.search(u["name"])), None)
        if have: have["eo"] = have.get("eo") or eo; continue
        lr = next((c for c in comps.values() if c["date"] == d and side_comp(c)), None)
        upcoming.append({"id": lr["id"] if lr else 0, "eo": eo, "name": clean_name(lr["name"]) if lr else nm, "date": d, "big": 1})
upcoming.sort(key=lambda x: (x["date"], x["name"]))
# entries (Eventor): which pool runners have entered which upcoming race, matched like results (name, club, sex)
entered = collections.defaultdict(list)
_upix = {}
for i, u in enumerate(upcoming):
    if u.get("eo"): _upix.setdefault(u["eo"], []).append(i)
pset0 = set(pool)
# Eventor's club name is not always the one in the result lists ("IFK Göteborg" / "IFK Göteborg Orientering"),
# so a name and sex that fit exactly one runner in the pool is enough
_byname = collections.defaultdict(list)
for k in pool: _byname[(k.split("|")[0], k.rsplit("|", 1)[1])].append(k)
_miss = []
for en in _j("eventor_entries.json", []):
    k = rkey({"name": en["name"], "club": en["club"]}, {"g": en["cls"][0]})
    if k not in pset0:
        c = _byname.get((en["name"].strip().lower(), en["cls"][0]), [])
        if len(c) != 1: _miss.append((en["name"], en["club"], en["cls"])); continue
        k = c[0]
    for i in _upix.get(en["eid"], []):
        if i not in entered[k]: entered[k].append(i)
# start lists on liveresultat: runners set to start in the coming days count as entered too
_sl_n = 0
for cid, rows in STARTLISTS.items():
    c = comps.get(int(cid))
    if not c: continue
    ix = [i for i, u in enumerate(upcoming) if u.get("id") == int(cid) or (u["date"] == c["date"] and race_series(u["name"]) == race_series(c["name"]))]
    for r in rows:
        k = rkey({"name": r["name"], "club": r["club"]}, {"g": r["cls"][0]})
        if k not in pset0:
            cc = _byname.get((r["name"].strip().lower(), r["cls"][0]), [])
            if len(cc) != 1: continue
            k = cc[0]
        for i in ix:
            if i not in entered[k]: entered[k].append(i); _sl_n += 1
print("entries from liveresultat start lists", _sl_n)
print("pool runners with entries", len(entered), "entries not matched to a pool runner", len(_miss), _miss[:15])
# the beta round's indoor races: scored with today's ratings (they change none)
_cur["p"] = _now
for e in side: e["scores"] = score_event(e); e["n"] = len(e["fin"])
events += side
print("beta races (indoor, this round only):", [(e["name"], e["n"]) for e in side], [r["events"] for r in rounds if r["start"] in BETA_ONLY])
json.dump({"entered": entered, "upcoming": upcoming, "events": [{k: v for k, v in e.items() if k not in ("rows", "fin", "d")} for e in events],
           "rounds": rounds, "pool": pool, "noEventor": NO_EVENTOR, "removedLr": sorted(REMOVED_LR),
           "names": {k: names[k].most_common(1)[0][0] for k in pool},
           "clubs": {k: pick_club(clubs[k]) for k in pool},
           "cls": CLS, "alias": ALIAS, "distMerged": sorted(k for k in _dist_keys if k in set(pool)),
           "starts": {k: starts[k] for k in pool}, "strength": {k: round(STR.get(k, 0.05), 3) for k in pool},
           "prices": price_by_round, "raceDates": {k: ser_dates[k] for k in pool},
           "orsc": {k: v for k in pool if (v := or_score(k)) is not None}}, open(f"{S}/data/dataset_full.json", "w"), ensure_ascii=False)
pset = set(pool)
tot = collections.Counter()
for r in rounds:
    for eid in r["events"]:
        e = next(x for x in events if x["id"] == eid)
        for k, s in e["scores"].items():
            if k in pset: tot[k] += s["pts"]
print("league mean pts/start", round(league_mean, 2))
for k, v in tot.most_common(10):
    print(f"  {names[k].most_common(1)[0][0]:26s} {CLS[k]} starts={starts[k]:2d} pts={v:6.1f}")
