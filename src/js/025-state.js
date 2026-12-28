/* saved squads use stable runner ids, never array positions: the data is rebuilt daily and positions shift */
const RI = new Map(D.runners.map((r, i) => [r.id, i]));
/* runners used to be "name|H"; now they are "name|club|H". An old id still finds its runner when only one runner has that name */
{
  const leg = new Map();
  D.runners.forEach((r, i) => {
    const p = r.id.split("|"),
      k = p[0] + "|" + p[p.length - 1];
    leg.set(k, leg.has(k) ? -1 : i);
  });
  leg.forEach((i, k) => {
    if (i >= 0 && !RI.has(k)) RI.set(k, i);
  });
}
/* keys saved before a joint relay club ("IFK Lidingö SOK / Täby OK") stopped counting as a club */
Object.entries(D.alias || {}).forEach(([k, i]) => {
  if (!RI.has(k)) RI.set(k, i);
});
const rk = (i) => (i == null ? null : D.runners[i].id),
  ri = (k) => (k == null ? null : RI.has(k) ? RI.get(k) : null);
const mapIds = (o, f) => {
  const g = (a) => (a || []).map(f).filter((x) => x !== null);
  return o && Object.assign({}, o, { squad: g(o.squad), captain: f(o.captain), vice: f(o.vice) }, o.a ? { a: g(o.a) } : {});
};
const packSt = (st) =>
  Object.assign(mapIds(st, rk), {
    log: st.log.map((l) => Object.assign(mapIds(l, rk), { capLive: rk(l.capLive), in: (l.in || []).map(rk), out: (l.out || []).map(rk) })),
  });
const unpackSt = (st) =>
  Object.assign(mapIds(st, ri), {
    log: st.log.map((l) =>
      Object.assign(mapIds(l, ri), {
        capLive: ri(l.capLive),
        in: (l.in || []).map(ri).filter((x) => x !== null),
        out: (l.out || []).map(ri).filter((x) => x !== null),
      }),
    ),
  });
const packPl = (p) => p && mapIds(p, rk),
  unpackPl = (p) => p && mapIds(p, ri);
const TODAY = (() => {
  try {
    return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
  } catch (e) {
    return D.asof;
  }
})();
/* the season starts at Sverigepremiären: everyone starts there with the full budget, and the beta round, the practice
   weeks and every result before it stay out of sight (they still set the prices). Until the launch week a beta test
   round still to come (or just played) is where the game starts instead: the next one, else the last one before the
   launch, so its results stay up until the season starts and every team starts afresh */
const LIVE = (() => {
  const k = D.rounds.findIndex((x) => x.launch);
  if (k < 0) return D.liveStart;
  if (window.__DEMO || TODAY >= D.rounds[k].start) return k;
  const b = D.rounds.map((x, i) => i).filter((i) => i < k && D.rounds[i].beta);
  if (!b.length) return k;
  const nx = b.find((i) => D.rounds[i].end >= TODAY);
  return nx != null ? nx : b[b.length - 1];
})();
/* everyone's team was wiped before the season (generation 1): a save from before keeps the name, team name and leagues
   but not the squad, the picks or the score */
const SAVE_GEN = 1;
let state = E.newState(LIVE),
  plan = { squad: [], captain: null, vice: null, chip: null };
let showAdmin = (() => {
  try {
    return localStorage.getItem("of-admin") === "1";
  } catch (e) {
    return false;
  }
})();
const adminOn = () => cloud.admin && showAdmin;
/* before the season has any points the list starts sorted by price (all points are 0), until a column is chosen */
const curSort = () => (sortKey === "total" && !sortChosen && lastScoredRound() < LIVE ? "price" : sortKey);
/* signed-out visitors start on the team page (once the beta gate is gone; while it stands they only see the gate) */
function startTab() {
  try {
    const h = document.documentElement;
    if (h.classList.contains("gated") || window.__DEMO || /access_token|[?&]code=|type=recovery/.test(location.href)) return "home";
    return "home";
  } catch (e) {
    return "home";
  }
}
let sortChosen = false,
  lock = null,
  tab = startTab(),
  viewRound = 0,
  sortKey = "total",
  sortDir = -1,
  clubF = "",
  clsF = "",
  afford = false,
  entF = false,
  shown = 12,
  confirmAuto = false,
  lgSort = "t",
  confirmReset = false,
  confirmMode = false,
  mgrName = "",
  myTeam = "",
  nameNew = {} /* {name, team}: typed on this device and not on the account yet; nothing else may change the account's names */,
  myAv = null,
  avBusy = false,
  avMsg = "",
  dbOk = false,
  localTs = 0,
  cloudTimer = null,
  cloudMsg = "",
  leagueRows = {},
  leagueUnsubs = {},
  leagueMsg = "",
  newLeague = "",
  joinCode = "";
let cloud = { sb: null, uid: null, email: "", canWrite: false, ready: false };
/* a saved login: draw the signed-in page from the start instead of the visitor page, until the session answers */
let authWait = (() => {
  try {
    return !window.__DEMO && Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k));
  } catch (e) {
    return false;
  }
})();
const inUI = () => dbOk || authWait;
if (authWait)
  setTimeout(() => {
    if (authWait) {
      authWait = false;
      try {
        render();
      } catch (e) {}
    }
  }, 8000);
let myLeagues = [],
  myLgn = {},
  myOwn = {};
const PJ = "orienteering-fantasy-join";
let pendingJoin = (() => {
  let c = "";
  try {
    c = new URLSearchParams(location.search).get("join") || "";
  } catch (e) {}
  c = c.trim().toUpperCase();
  if (/^[A-Z0-9ÅÄÖ_]{1,14}-[A-Z0-9]{4}$/.test(c)) {
    try {
      localStorage.setItem(PJ, c);
    } catch (e) {}
    try {
      history.replaceState(null, "", location.pathname + location.hash);
    } catch (e) {}
    return c;
  }
  try {
    return localStorage.getItem(PJ) || "";
  } catch (e) {
    return "";
  }
})();
if (pendingJoin) tab = "profile";
const inviteUrl = (c) => location.origin + location.pathname + "?join=" + encodeURIComponent(c);
function clearPending() {
  pendingJoin = "";
  try {
    localStorage.removeItem(PJ);
  } catch (e) {}
}
/* uid records which account a saved game belongs to, so a shared device never mixes two accounts */
let localUid = null;
/* saved teams (066-saved-teams.js), checked when a saved game is read. Here, because the save is read further down */
const SETS_MAX = 12;
const setName = (x) =>
  String(x || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24);
function cleanSets(a) {
  return (Array.isArray(a) ? a : [])
    .filter((s) => s && typeof s.id === "string" && Array.isArray(s.squad) && s.squad.length === D.squad)
    .slice(0, SETS_MAX)
    .map((s) => ({ id: s.id, name: setName(s.name) || "Mitt lag", squad: s.squad.map(String), captain: s.captain || null }));
}
/* live season: picks holds the squad locked for each round (runner indices); rounds without one carry the last squad over */
let picks = {},
  mySets = [] /* saved teams, see 066-saved-teams.js */,
  syncMsg = "";
const packPicks = () => {
  const o = {};
  Object.keys(picks).forEach((r) => {
    const p = picks[r];
    o[r] = { squad: p.squad.map(rk), captain: rk(p.captain), chip: p.chip || null };
  });
  return o;
};
function unpackPicks(o) {
  const out = {};
  Object.keys(o || {}).forEach((r) => {
    const p = o[r],
      sq = ((p && p.squad) || []).map(ri);
    if (sq.length === D.squad && !sq.includes(null) && +r >= 0 && +r < E.R) {
      const c = ri(p.captain);
      out[+r] = { squad: sq, captain: sq.includes(c) ? c : sq[0], chip: E.CHIPS.includes(p.chip) ? p.chip : null };
    }
  });
  return out;
}
/* a v4 save (six runners) cannot be played under the new rules: keep only the account, name and leagues */
try {
  if (!localStorage.getItem(KEY)) {
    const o = JSON.parse(localStorage.getItem("orienteering-fantasy-v4") || "null");
    if (o) {
      localUid = o.uid || null;
      mgrName = o.name || "";
      myLeagues = o.leagues || [];
      myLgn = o.lgn || {};
    }
  }
} catch (e) {}
try {
  const s = JSON.parse(localStorage.getItem(KEY) || "null");
  if (s && s.gen !== SAVE_GEN) {
    localUid = s.uid || null;
    mgrName = s.name || "";
    myTeam = s.team || "";
    myLeagues = s.leagues || [];
    myLgn = s.lgn || {};
  } else if (s && s.state && s.state.round <= E.R) {
    localUid = s.uid || null;
    picks = unpackPicks(s.picks);
    mySets = cleanSets(s.sets);
    state = unpackSt(s.state);
    plan = unpackPl(s.plan);
    lock = unpackPl(s.lock || null);
    mgrName = s.name || "";
    myTeam = s.team || "";
    localTs = s.ts || 0;
    nameNew = s.nameNew || {};
    myLeagues = s.leagues || [];
    myLgn = s.lgn || {};
    viewRound = Math.max(0, state.round - 1);
    if (state.start !== LIVE) {
      state = E.newState(LIVE);
      viewRound = 0;
    }
  }
} catch (e) {}
const blob = () => ({
  ver: 5,
  gen: SAVE_GEN,
  uid: cloud.uid || localUid,
  picks: packPicks(),
  state: packSt(state),
  plan: packPl(plan),
  lock: packPl(lock),
  name: mgrName,
  team: myTeam,
  ts: localTs,
  nameNew,
  leagues: myLeagues,
  lgn: myLgn,
  sets: mySets,
});
function resetLocal() {
  state = E.newState(LIVE);
  plan = { squad: [], a: [], captain: null, vice: null, chip: null };
  lock = null;
  picks = {};
  mySets = [];
  setDraft = setMode = "";
  setEdit = setUndo = null;
  syncMsg = "";
  mgrName = "";
  myTeam = "";
  nameNew = {};
  myAv = null;
  avMsg = "";
  myLeagues = [];
  myLgn = {};
  myOwn = {};
  leagueRows = {};
  localTs = 0;
  viewRound = 0;
}
const save = () => {
  autoSave();
  localTs = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(blob()));
  } catch (e) {}
  queueCloud();
};
const R = () => state.round,
  done = () => state.round >= E.R,
  pr = () => Math.min(state.round, E.R - 1);
/* Rounds are numbered from the official launch, Sverigepremiären = Omgång 1, and skipped weeks get no number
   ("no" comes from the build). The O-Event week is the beta test round; the replayable weeks before it are practice. */
/* while the demo league is open, its weeks are called Omgång 1 to 4, as they would be in the season */
let demoRs = null,
  demoMap = null;
const demoNo = (rd) => (demoMap && lgOpen === "DEMO" ? demoMap.get(rd) : undefined);
const rdName = (rd) =>
  !rd
    ? ""
    : demoNo(rd)
      ? "Omgång " + demoNo(rd)
      : rd.beta
        ? "Betatestrunda"
        : rd.no == null
          ? "Uppehåll"
          : (rd.pre ? "Övningsomgång " : "Omgång ") + rd.no;
/* in a sentence: "betatestrundan", "omgång 1" */
const rdThe = (rd) => (!rd ? "" : rd.beta ? "betatestrundan" : rdName(rd).toLowerCase());
const rdNo = (rd) => (!rd ? "" : demoNo(rd) ? String(demoNo(rd)) : rd.beta ? "B" : rd.no == null ? "–" : String(rd.no));
/* a round locks the evening before its week's first big race ("lock", from the build); otherwise Monday 00:00 */
const stoOff = (d) => {
  try {
    const h = +new Date(d + "T12:00:00Z").toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", hour: "2-digit", hour12: false });
    return h - 12;
  } catch (e) {
    return 1;
  }
};
const lockAt = (r) => {
  const rd = D.rounds[r];
  return rd.lock ? Date.parse(rd.lock) : Date.parse(rd.start + "T00:00:00Z") - stoOff(rd.start) * 36e5;
};
const lockText = (r) => {
  const t = new Date(lockAt(r));
  let d, h;
  try {
    d = t.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
    h = t.toLocaleTimeString("sv-SE", { timeZone: "Europe/Stockholm", hour: "2-digit", minute: "2-digit" });
  } catch (e) {
    d = D.rounds[r].start;
    h = "00:00";
  }
  return dayName(d) + " " + dshort(d) + " kl " + h;
};
const isFinal = (r) => r < E.R && !!D.rounds[r].final;
const hasStarted = (r) => r < E.R && Date.now() >= lockAt(r);
const isLive = () => state.start === LIVE;
/* a locked squad is scored automatically as soon as the round's results are in the data */
/* first live round that has not started yet: the one you can still change */
function openRound() {
  let r = LIVE;
  while (r < E.R && hasStarted(r)) r++;
  return r;
}
function liveSync() {
  const o = openRound(),
    sim = E.season(picks, LIVE, Math.min(o - 1, E.R - 1));
  state = sim.state;
  state.log = sim.rounds; /* round entries carry the "carried over" flag */
  const p = state.round < E.R ? picks[state.round] : null;
  lock = p ? { round: state.round, squad: p.squad.slice(), captain: p.captain, vice: null, chip: p.chip } : null;
  if (lock) plan = { squad: lock.squad.slice(), a: lock.squad.slice(0, AS), captain: lock.captain, vice: null, chip: lock.chip };
  else if (!plan.squad.length && state.squad.length) startRound();
  if (plan.chip && state.chips[plan.chip]) plan.chip = null;
  fixLeaders();
  viewRound = Math.max(0, state.log.length - 1);
}
function settle() {
  if (isLive()) {
    liveSync();
    return 0;
  }
  let n = 0;
  while (lock && !done() && lock.round === state.round && isFinal(state.round)) {
    try {
      const o = E.play(state, lock);
      state = o.state;
      plan = { squad: state.squad.slice(), a: state.squad.slice(0, AS), captain: state.captain, vice: null, chip: null };
      lock = null;
      n++;
    } catch (e) {
      lock = null;
    }
  }
  if (n) {
    viewRound = state.log.length - 1;
    save();
  }
  return n;
}
/* a beta round can count only some races (rd.only: Stockholm Indoor Cup): the week's other races are not listed for it */
const sched = (r) => {
  const rd = D.rounds[r],
    o = rd.only && rd.only.toLowerCase();
  return D.upcoming.filter((u) => u.date >= rd.start && u.date <= rd.end && (!o || u.name.toLowerCase().includes(o)));
};
const nameOf = (i) => D.runners[i].n,
  clubOf = (i) => D.runners[i].c;
const clubCount = (sq, i) => sq.filter((j) => clubOf(j) === clubOf(i)).length;
const AS = D.aSize || 5;
/* money is stored in tens of euros: 172 is €1 720, the budget 1000 is €10 000 (saved teams and banks keep these units) */
const fm = (x) => "€" + Math.round(x * 10).toLocaleString("sv-SE");
const fmFull = fm;
const fmd = (x) => (x > 0 ? "+" : x < 0 ? (/[?&]demo=live/.test(location.search) ? "−" : "-") : "") + fm(Math.abs(x));
const TIERS = [
  ["gold", "Guld"],
  ["silver", "Silver"],
  ["bronze", "Brons"],
];
const tierOf = (i, r) => {
  const p = E.price(i, r == null ? pr() : r),
    t = D.tiers || [140, 60];
  return p >= t[0] ? 0 : p >= t[1] ? 1 : 2;
};
