import json, sys, os, re, datetime as _dt
S = sys.argv[1]
D = json.load(open(f"{S}/data/dataset_full.json"))
events = D["events"]; pool = D["pool"]; ridx = {k: i for i, k in enumerate(pool)}
rounds = D["rounds"]
ev_round = {}
for r in rounds:
    for eid in r["events"]: ev_round[eid] = r["n"] - 1
KIND = {"F": 0, "DNF": 1, "MP": 2, "DSQ": 3}
# race points are scaled so one runner's really good week is about 10 and rounded to whole points (stored in tenths
# like everything else). A finish is always worth at least 1; a mispunch, DNF or DSQ is -1.
PSCALE = 0.11
def game_pts(s): return max(1, round(s["pts"] * PSCALE)) if s["k"] == "F" else round(s["pts"] * PSCALE)
out_events = []; res = []; evpos = {}
for i, e in enumerate(events):
    evpos[e["id"]] = i
    lr = int(m.group()) if (m := re.match(r"\d+", str(e["id"]))) else 0
    # results from Eventor link to the event in Eventor, results from liveresultat to liveresultat
    out_events.append({"name": e["name"], "date": e["date"], "tier": e["tier"], "n": e["n"], "c": e["cls"], **({"eo": e["eo"]} if e.get("eo") else {"lr": lr if lr < 9_000_000 else 0})})
    rows = []
    for k, s in e["scores"].items():
        if k not in ridx: continue
        rows.append([ridx[k], KIND[s["k"]], s.get("rank", 0), s.get("t", 0), int(round(s.get("gap", 0) * 10000)), game_pts(s) * 10, s.get("topb", 0)])
    rows.sort(key=lambda x: (x[1] != 0, x[2] if x[1] == 0 else 0, -x[5]))
    res.append(rows)
out_rounds = [{"n": r["n"], "start": r["start"], "end": r["end"], "ev": [evpos[x] for x in r["events"]], "final": 1 if r["final"] else 0,
               **({"skip": 1} if r.get("skip") else {}), **({"big": r["big"]} if r.get("big") is not None else {}),
               **({"pending": 1} if r.get("pending") else {}), **({"forced": r["forced"]} if r.get("forced") else {}),
               **({"beta": 1} if r.get("beta") else {}), **({"launch": 1} if r.get("launch") else {}), **({"wait": 1} if r.get("wait") else {}), **({"only": r["only"]} if r.get("only") else {}),
               **({"no": r["no"]} if r.get("no") is not None else {}), **({"pre": 1} if r.get("pre") else {}), **({"lock": r["lock"]} if r.get("lock") else {})} for r in rounds]
# prices only change with new results: rounds ahead all have today's prices, so only up to the next round is sent
_upto = next((i for i, r in enumerate(rounds) if r["start"] > _dt.date.today().isoformat()), len(rounds) - 1) + 1
prices = [[int(round(p[k] * 10)) for k in pool] for p in D["prices"][:max(1, _upto)]]
# ---- finished game weeks stay as they were ----
# Points and prices of a game week are locked once it is over (plus FREEZE_DAYS for late results and corrections):
# they are taken from the last published game data instead of being worked out again, so later races and
# rating updates never change a finished week. Prices are locked from the moment a week starts.
# NO_FREEZE=1 works everything out afresh, for an admin fix that has to reach old weeks.
FREEZE_DAYS = int(os.environ.get("FREEZE_DAYS", "3")); _today = _dt.date.today()
_prev = None
if os.environ.get("NO_FREEZE") != "1":
    try:
        # the published game data (game.json from the data branch, fetched by refresh.sh); older sites had it in the page
        if os.path.exists(f"{S}/data/published_game.json"):
            _prev = json.load(open(f"{S}/data/published_game.json"))
        else:
            _h = open(f"{S}/../index.html").read(); _i = _h.index("const D=") + 8
            _prev, _ = json.JSONDecoder().raw_decode(_h.replace("<\\/", "</"), _i)
    except Exception as _e:
        print("no published site to lock finished weeks from:", _e)
if _prev:
    _pid = [r["id"] for r in _prev["runners"]]
    _pkey = lambda e: (e["name"], e["date"])
    _prev_ev = {_pkey(e): k for k, e in enumerate(_prev["events"])}
    _prev_rd = {r["start"]: r for r in _prev["rounds"]}
    _fe = _fr = _fp = _fd = _fx = 0; _merged = set(D.get("distMerged", [])); _gone = set(D.get("removedLr", []))
    for rn, r in enumerate(out_rounds):
        pr_ = _prev_rd.get(r["start"])
        if not pr_: continue
        if _dt.date.fromisoformat(r["end"]) + _dt.timedelta(days=FREEZE_DAYS) < _today:
            # exactly the races and points the week had when it was locked
            evs = []
            for pk in pr_["ev"]:
                pe = _prev["events"][pk]; key = _pkey(pe)
                if pe.get("lr") in _gone: _fx += 1; continue   # an admin removed the race: it leaves the locked week too
                ei = next((x for x in r["ev"] if _pkey(out_events[x]) == key), None)
                if ei is None:   # a race since dropped from the data keeps its place in the locked week
                    ei = len(out_events); out_events.append(dict(pe)); res.append([])
                else:
                    out_events[ei] = dict(pe)
                fresh = res[ei]
                res[ei] = [[ridx[_pid[x[0]]], *x[1:]] for x in _prev["res"][pk] if _pid[x[0]] in ridx]
                # a district result (GM and the like) placed on its runner after the week was locked joins the week too
                have = {x[0] for x in res[ei]}
                add = [x for x in fresh if pool[x[0]] in _merged and x[0] not in have]
                if add: res[ei] = sorted(res[ei] + add, key=lambda x: (x[2] == 0, x[2])); _fd += len(add)
                evs.append(ei); _fe += 1
            r["ev"] = evs; r["final"] = 1; _fr += 1
        if rn < len(prices) and r["start"] <= _today.isoformat() and rn < len(_prev.get("prices", [])):
            old = {_pid[i]: v for i, v in enumerate(_prev["prices"][rn])}
            prices[rn] = [old.get(k, prices[rn][i]) for i, k in enumerate(pool)]; _fp += 1
    print("locked from the published site:", _fr, "finished weeks,", _fe, "races,", _fp, "weeks of prices;", _fd, "district results added;", _fx, "removed races dropped")
# ---- prices: what a runner scored over the last year, and per week ----
# A round's price comes from the runner's game points over the 52 weeks before it (played weeks only: weeks without play
# and the winter break do not count): half from the total over the year, half from the average per week raced (pulled
# towards the overall average when they have raced only a few weeks). The runners are ranked on that and priced from
# €2 000 for the best down to €250. Prices are kept in tens of euros (the site shows ×10: 172 is €1 720).
# Not racing: up to 3 played weeks without a race does not touch a price; from the 4th week it eases down, to 60 % of
# the price at 10 weeks and 50 % at 16 or more.
# From one round to the next a price rises at most PRICE_UP (€100), and a runner who has not raced since the last
# round keeps it (unless they have now been away for more than 3 played weeks). The season starts afresh: every round
# up to and including Sverigepremiären takes the new prices as they are, without those limits.
# Weeks whose prices are locked (finished, or started) keep them.
import math as _m, bisect as _bs
PRICE_UP, PRICE_MIN = 10, 25   # tens of euros
P_TAU, P_BETA, P_SHRINK, IDLE_FREE = 316, 0.875, 2, 3
_wp = [dict() for _ in out_rounds]   # round -> runner index -> points (whole points)
# Points from a younger class than the one a runner is in now count for less in the price: a runner who moves up to 18
# meets stronger fields, so points taken in 16 are worth 70 % and points taken in 18 by a runner now in 20 or 21 are
# worth 85 % (20 to 21 scores about the same). Only the price uses this; the points shown and scored are untouched.
_AGE = lambda c: (lambda a: 16 if a <= 16 else 18 if a <= 18 else 20 if a <= 20 else 21)(int(re.match(r"[DH](\d+)", c).group(1))) if c and re.match(r"[DH]\d+", c) else None
_STEP = {(16, 18): .7, (16, 20): .7, (16, 21): .7, (18, 20): .85, (18, 21): .85}
_now_age = [_AGE(D["cls"][k]) for k in pool]
_disc = 0
for rn, r in enumerate(out_rounds):
    for ei in r["ev"]:
        ea = _AGE(out_events[ei].get("c", ""))
        for row in res[ei]:
            v = row[5] / 10; f = _STEP.get((ea, _now_age[row[0]]), 1) if v > 0 else 1
            if f < 1: _disc += 1
            _wp[rn][row[0]] = _wp[rn].get(row[0], 0) + v * f
print("price: results from a younger class counted down", _disc)
def _idle_mult(idle):
    if idle <= IDLE_FREE: return 1.0
    if idle <= 10: return 1 - 0.4 * (idle - IDLE_FREE) / (10 - IDLE_FREE)
    return max(0.5, 0.6 - 0.1 * (idle - 10) / 6)
# O-Ringen: a runner with few weeks of racing in the game's classes is priced largely from how they did at the latest
# O-Ringen (scripts/oringen_ages.py, build_dataset.py "orsc"): ranked on that score and priced on the same curve. The
# O-Ringen price counts for 8/(8 + weeks raced in the last year), in every class: all of it with no racing (a 15-year-old
# coming up into 16 no longer starts at 2.5k), half after eight weeks, about a quarter after a full season. It only ever lifts a
# price: a runner whose racing in the game's classes says more keeps that price.
_orsc = D.get("orsc") or {}
_or_price = {}
if _orsc:
    _or_ix = sorted((ridx[k] for k in _orsc if k in ridx), key=lambda i: (-_orsc[pool[i]], i))
    _or_tau = P_TAU * len(_or_ix) / max(1, len(pool))
    for rank, i in enumerate(_or_ix):
        _or_price[i] = min(19.0, 2.5 + 17.5 * _m.exp(-(rank / _or_tau) ** P_BETA))
print("price: runners with an O-Ringen result", len(_or_price))
OR_W = 8
def model_prices(rn):
    cut = _dt.date.fromisoformat(out_rounds[rn]["start"]); lo = (cut - _dt.timedelta(days=365)).isoformat()
    played = [q for q in range(rn) if not out_rounds[q].get("skip") and out_rounds[q]["start"] >= lo]
    tot, wk, last = {}, {}, {}
    for q in played:
        for i, v in _wp[q].items(): tot[i] = tot.get(i, 0) + v; wk[i] = wk.get(i, 0) + 1; last[i] = q
    if not tot: return [max(PRICE_MIN, int(round(_or_price.get(i, 0) * 10))) for i in range(len(pool))], {}
    mean = sum(tot.values()) / sum(wk.values())
    per = {i: (tot[i] + P_SHRINK * mean) / (wk[i] + P_SHRINK) for i in tot}
    t_ref = sorted(tot.values())[int(len(tot) * .98)] or 1
    regular = sorted(per[i] for i in tot if wk[i] >= 3) or sorted(per.values()); p_ref = regular[int(len(regular) * .98)] or 1
    score = {i: .5 * min(1.3, max(0, tot[i]) / t_ref) + .5 * min(1.3, max(0, per[i]) / p_ref) for i in tot}
    out = [max(PRICE_MIN, int(round(_or_price.get(i, 0) * 10))) for i in range(len(pool))]; idle_of = {}
    for rank, i in enumerate(sorted(score, key=lambda i: (-score[i], i))):
        base = 2.5 + 17.5 * _m.exp(-(rank / P_TAU) ** P_BETA)
        idle = sum(1 for q in played if q > last[i]); idle_of[i] = idle
        v = 2.5 + (base - 2.5) * _idle_mult(idle)
        if i in _or_price: w = OR_W / (OR_W + wk[i]); v = max(v, w * _or_price[i] + (1 - w) * v)   # only ever lifts a price
        out[i] = max(PRICE_MIN, int(round(v * 10)))
    return out, idle_of
_locked_p = set()
if _prev:
    _locked_p = {rn for rn, r in enumerate(out_rounds) if rn < len(prices) and r["start"] <= _today.isoformat() and rn < len(_prev.get("prices", []))}
_launch = next((rn for rn, r in enumerate(out_rounds) if r.get("launch")), None)
_pk = _pu = _pf = 0
for rn in range(len(prices)):
    if rn in _locked_p: continue
    new, idle_of = model_prices(rn)
    fresh = _launch is not None and rn <= _launch   # the season starts afresh
    if rn == 0 or fresh: prices[rn] = new; _pf += 1; continue
    a, b = out_rounds[rn - 1]["start"], out_rounds[rn]["start"]
    raced = {row[0] for ei in out_rounds[rn - 1]["ev"] for row in res[ei]}
    skipwk = bool(out_rounds[rn].get("skip") or out_rounds[rn - 1].get("skip"))
    for i in range(len(pool)):
        prev, want = prices[rn - 1][i], new[i]
        if prev <= PRICE_MIN: prices[rn][i] = want; continue
        if skipwk and want < prev: prices[rn][i] = prev; _pk += 1; continue   # a skipped week never lowers a price
        if i not in raced and idle_of.get(i, 99) <= IDLE_FREE and want < prev: prices[rn][i] = prev; _pk += 1; continue
        if want > prev + PRICE_UP: prices[rn][i] = prev + PRICE_UP; _pu += 1; continue
        prices[rn][i] = want
_last = prices[-1]; _cnt = lambda th: sum(1 for v in _last if v >= th)
print("prices: fresh season rounds", _pf, "kept (short break)", _pk, "rises capped at €100", _pu,
      "| latest round: €1800+", _cnt(180), "€1600+", _cnt(160), "€900+", _cnt(90), "€700+", _cnt(70), "max", max(_last), "median", sorted(_last)[len(_last) // 2])
runners = [{"n": D["names"][k], "c": D["clubs"][k], "p": 1, "s": int(round(D["strength"].get(k, 0.05) * 100)), "k": D["cls"][k], "id": k} for k in pool]
# runner photos: photos.json maps a runner id ("name|H" or "name|D") to a file in data/photos, embedded so the page stays one file
import base64
_pp = f"{S}/data/photos.json"
if os.path.exists(_pp):
    _ix = {r["id"]: r for r in runners}
    # an old "name|H" key still works when exactly one runner has that name
    _legacy = {}
    for r in runners:
        n, *_, g = r["id"].split("|"); _legacy.setdefault(f"{n}|{g}", []).append(r["id"])
    for rid, fn in json.load(open(_pp, encoding="utf-8")).items():
        if rid not in _ix and len(_legacy.get(rid, [])) == 1: rid = _legacy[rid][0]
        if rid in _ix and os.path.exists(f"{S}/data/photos/{fn}"):
            _ix[rid]["ph"] = "data:image/jpeg;base64," + base64.b64encode(open(f"{S}/data/photos/{fn}", "rb").read()).decode()
        else:
            print("photo not used:", rid, fn)
ASOF = _dt.date.today().isoformat()
manual = []
_mp = f"{S}/data/manual_events.json"
# hand-entered races fill gaps on liveresultat; once Eventor's race list is in, it is the full schedule
if os.path.exists(_mp) and not any(u.get("eo") for u in D["upcoming"]):
    manual = [dict(m, id=0, manual=1) for m in json.load(open(_mp)) if m["date"] >= ASOF]
upcoming = sorted([u for u in D["upcoming"] if not any(m["date"] == u["date"] and m["name"].lower() == u["name"].lower() for m in manual)] + manual, key=lambda u: (u["date"], u["name"]))
# entries point at races in D["upcoming"]; that list is re-sorted here with manual races, so map them by identity
_old = D["upcoming"]; _pos = {id(u): i for i, u in enumerate(upcoming)}
entered = {}
for k, ixs in D.get("entered", {}).items():
    if k in ridx:
        js = sorted(_pos[id(_old[i])] for i in ixs if i < len(_old) and id(_old[i]) in _pos)
        if js: entered[str(ridx[k])] = js
LIVE_START_DATE = "2026-11-02"
live_start = next(i for i, r in enumerate(out_rounds) if r["start"] == LIVE_START_DATE)
data = {"runners": runners, "events": out_events, "rounds": out_rounds, "res": res, "prices": prices,
        "asof": ASOF, "upcoming": [dict({"name": u["name"], "date": u["date"]}, **({"lr": u["id"]} if u.get("id") else {}), **({"eo": u["eo"]} if u.get("eo") else {}), **({"big": 1} if u.get("big") else {})) for u in upcoming], "liveStart": live_start,
        # runner index -> the upcoming races (indexes into "upcoming") they have entered in Eventor
        "entered": entered,
        # set when the nightly job ran without Eventor: weeks, locks and big races are then judged from liveresultat
        **({"noEventor": 1} if D.get("noEventor") else {}),
        # the official launch: Sverigepremiären's dates (from Eventor when it has them)
        "launch": {k: v for k, v in (json.load(open(f"{S}/data/eventor/launch.json")) if os.path.exists(f"{S}/data/eventor/launch.json") else {"name": "Sverigepremiären", "dates": ["2027-03-05", "2027-03-06", "2027-03-07"], "guess": True}).items() if k in ("name", "dates", "guess")},
        # old runner keys (a joint relay club used to count as a club) -> runner index, so saved squads still load
        "alias": {a: ridx[k] for a, k in D.get("alias", {}).items() if k in ridx},
        # money is in tenths of a thousand (205 = 20.5k); ten runners, the first five are the A team and score double
        "budget": 1000, "squad": 10, "aSize": 5, "clubMax": 3, "freeTransfers": 2, "penalty": 80, "dnfPts": -30,
        # price tiers (lower bounds): gold from €1 600, silver from €900; the rest is bronze (the same runners as before
        # the prices went to €2 000 at the top)
        "tiers": [160, 90]}
json.dump(data, open(f"{S}/build/data.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("runners", len(runners), "events", len(out_events), "rounds", len(out_rounds), "bytes", os.path.getsize(f"{S}/build/data.json"), "upcoming", len(upcoming))
