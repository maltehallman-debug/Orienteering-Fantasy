function setStat(m) {
  cloudMsg = m;
  const e = document.getElementById("cloudstat");
  if (e) e.textContent = m;
}
async function pushCloud() {
  if (!cloud.sb || !cloud.uid || !cloud.ready) return;
  try {
    const rounds = {};
    if (isLive())
      state.log.forEach((l) => {
        if (l.round >= LIVE) rounds[l.round] = Math.round(l.total);
      });
    const a = await cloud.sb.from("saves").upsert({ user_id: cloud.uid, state: blob(), updated_at: new Date().toISOString() });
    if (a.error) throw a.error;
    const nm = (mgrName || "Manager").slice(0, 24),
      tm = myTeam.trim().slice(0, 30) || null,
      up = {};
    /* only a name that was typed here, or that the account lacks: a copy of the game with the old names must never write them over
       the new ones (on an iPhone the installed app and Safari are two copies) */
    if (nameOk(nm) && nm !== myPf.name && (nameNew.name || !myPf.name)) up.name = nm;
    if (nameOk(tm) && (tm || "") !== myPf.team && (nameNew.team || !myPf.team)) up.team = tm;
    if (Object.keys(up).length) {
      const p = await cloud.sb.from("profiles").update(up).eq("id", cloud.uid);
      if (p.error) throw p.error;
      if ("name" in up) myPf.name = up.name;
      if ("team" in up) myPf.team = up.team || "";
    }
    /* what the account has now is no longer new, unless it was changed again on the way */
    const had = Object.keys(nameNew).length;
    if ((mgrName || "Manager").slice(0, 24) === myPf.name) delete nameNew.name;
    if (myTeam.trim().slice(0, 30) === myPf.team) delete nameNew.team;
    if (had && !Object.keys(nameNew).length) localStorage.setItem(KEY, JSON.stringify(blob()));
    const rows = Object.entries(rounds).map(([k, v]) => ({ user_id: cloud.uid, round: +k, pts: v, updated_at: new Date().toISOString() }));
    if (rows.length) {
      const r = await cloud.sb.from("scores").upsert(rows);
      if (r.error) throw r.error;
    }
    setStat("Sparat på ditt konto");
  } catch (e) {
    setStat("Kunde inte spara på ditt konto. Dina framsteg finns kvar i den här webbläsaren.");
  }
}
const idsOf = (p) => ({ squad: p.squad.map(rk), captain: rk(p.captain), chip: p.chip || null });
async function publishPick(r) {
  if (!cloud.sb || !cloud.uid || !cloud.ready || !isLive()) return;
  try {
    const p = picks[r];
    const q = p
      ? await cloud.sb
          .from("squads")
          .upsert(Object.assign({ user_id: cloud.uid, round: r, updated_at: new Date().toISOString() }, idsOf(p)))
      : await cloud.sb.from("squads").delete().eq("user_id", cloud.uid).eq("round", r);
    if (q.error) throw q.error;
    syncMsg = "";
  } catch (e) {
    syncMsg = hasStarted(r)
      ? "Omgången har redan startat, så ändringen sparades inte. Ladda om sidan."
      : "Sparat på den här enheten men inte på ditt konto än. Det skickas igen nästa gång du låser eller laddar om.";
  }
  if (tab === "team") render();
}
/* squads for rounds that have started come from the account (they are fixed there); open rounds come from this device */
async function mergeLineups() {
  const q = await cloud.sb.from("squads").select("round,squad,captain,chip").eq("user_id", cloud.uid);
  if (q.error) throw q.error;
  const srv = {};
  (q.data || []).forEach((x) => {
    srv[x.round] = x;
  });
  const sp = unpackPicks(srv),
    o = openRound();
  Object.keys(picks).forEach((r) => {
    if (+r < o && !sp[r]) delete picks[r];
  });
  Object.keys(sp).forEach((r) => {
    if (+r < o || !picks[r]) picks[r] = sp[r];
  });
  const push = Object.keys(picks)
    .filter((r) => +r >= o)
    .map((r) => Object.assign({ user_id: cloud.uid, round: +r, updated_at: new Date().toISOString() }, idsOf(picks[r])));
  const drop = Object.keys(srv).filter((r) => +r >= o && !picks[r]);
  if (push.length) {
    const u = await cloud.sb.from("squads").upsert(push);
    if (u.error) syncMsg = "Din trupp är sparad på den här enheten men inte på ditt konto än.";
  }
  for (const r of drop) await cloud.sb.from("squads").delete().eq("user_id", cloud.uid).eq("round", +r);
}
/* ----- squads of rounds that have locked never change (the account refuses edits after the deadline), so every
   locked round is downloaded once per device, kept in browser storage in a compact form, and shared by the global
   board and every league. Runner ids are stored once per round and squads point into that list. ----- */
const SQK = "of-squads-v1|" + D.rounds[LIVE].start + "|" + D.rounds[E.R - 1].start;
let sqStore = (() => {
  try {
    const o = JSON.parse(localStorage.getItem(SQK) || "{}");
    return o && typeof o === "object" ? o : {};
  } catch (e) {
    return {};
  }
})();
let sqMem = {}; /* rounds fetched within an hour of their lock: used, but fetched again later in case of clock skew */
const sqSave = () => {
  try {
    localStorage.setItem(SQK, JSON.stringify(sqStore));
  } catch (e) {
    /* storage full: the copy in memory still works */
  }
};
try {
  Object.keys(localStorage).forEach((k) => {
    if (k.startsWith("of-squads-") && k !== SQK) localStorage.removeItem(k);
  });
} catch (e) {}
const sqGet = (r) => (sqStore[r] && sqStore[r].lk === String(D.rounds[r].lock) ? sqStore[r] : null) || sqMem[r];
const lockedAt = lockAt;
/* leagues and the board ask at the same time when the page opens: they share one download */
let sqBusy = null;
const ensureRounds = () =>
  sqBusy ||
  (sqBusy = loadRounds().finally(() => {
    sqBusy = null;
  }));
async function loadRounds() {
  const sb = cloud.sb,
    last = openRound() - 1;
  if (!sb) return false;
  sqMem = {};
  for (let r = LIVE; r <= last && r < E.R; r++) {
    /* a stored round is kept only while its deadline is the one it was stored under (a moved deadline lets later squads in) */
    if (sqStore[r] && sqStore[r].lk === String(D.rounds[r].lock)) continue;
    let all = [];
    for (let at = 0; ; at += 1000) {
      const q = await sb
        .from("squads")
        .select("user_id,squad,captain,chip")
        .eq("round", r)
        .order("user_id")
        .range(at, at + 999);
      if (q.error) return false;
      all = all.concat(q.data || []);
      if (!q.data || q.data.length < 1000) break;
    }
    const ids = [],
      ix = new Map(),
      k = (id) => {
        if (!ix.has(id)) {
          ix.set(id, ids.length);
          ids.push(id);
        }
        return ix.get(id);
      },
      rows = {};
    all.forEach((x) => {
      if (Array.isArray(x.squad)) rows[x.user_id] = [x.squad.map(k), k(x.captain), x.chip || 0];
    });
    const ent = { ids, rows, lk: String(D.rounds[r].lock) };
    if (Date.now() - lockedAt(r) > 36e5) {
      sqStore[r] = ent;
      sqSave();
    } else sqMem[r] = ent;
  }
  return true;
}
let ownCache = {};
const RIX = (() => {
  const m = new Map(D.runners.map((x, i) => [x.id, i]));
  Object.entries(D.alias || {}).forEach(([a, i]) => {
    if (!m.has(a)) m.set(a, i);
  });
  return m;
})();
function ownData() {
  let r = Math.min(openRound(), E.R) - 1;
  while (r >= LIVE && !(sqGet(r) && Object.keys(sqGet(r).rows).length)) r--;
  if (r < LIVE) return null;
  const e = sqGet(r);
  if (ownCache.r === r && ownCache.e === e) return ownCache;
  const own = new Int32Array(E.N),
    boost = new Int32Array(E.N);
  let n = 0;
  const ix = e.ids.map((k) => (RIX.has(k) ? RIX.get(k) : -1));
  Object.values(e.rows).forEach(([sq, cap]) => {
    n++;
    sq.forEach((k) => {
      const i = ix[k];
      if (i >= 0) own[i]++;
    });
    const c = ix[cap];
    if (c >= 0) boost[c]++;
  });
  ownCache = { r, e, n, own, boost };
  return ownCache;
}
const ownPct = (i) => {
  const d = ownData();
  return d && d.n ? Math.round((100 * d.own[i]) / d.n) : null;
};
function squadsOf(uid) {
  const out = {};
  for (let r = LIVE; r < openRound() && r < E.R; r++) {
    const e = sqGet(r),
      x = e && e.rows[uid];
    if (x) out[r] = { squad: x[0].map((k) => e.ids[k]), captain: e.ids[x[1]], chip: x[2] || null };
  }
  return out;
}
const sqUsers = () => {
  const u = new Set();
  for (let r = LIVE; r < openRound() && r < E.R; r++) {
    const e = sqGet(r);
    if (e) Object.keys(e.rows).forEach((id) => u.add(id));
  }
  return [...u];
};
/* names, team names and pictures: fetched only for the people on screen, kept for ten minutes */
const pfCache = new Map();
async function profilesFor(ids) {
  loadFeatured(ids)
    .then(() => {
      if (tab === "leagues") render();
    })
    .catch(() => {});
  const sb = cloud.sb,
    now = Date.now(),
    need = ids.filter((id) => id !== cloud.uid && (!pfCache.has(id) || now - pfCache.get(id).t > 6e5));
  for (let k = 0; k < need.length; k += 200) {
    const q = await sb
      .from("profiles")
      .select("id,name,team,avatar,name_flag")
      .in("id", need.slice(k, k + 200));
    if (q.error) return false;
    (q.data || []).forEach((p) => {
      const f = p.name_flag;
      pfCache.set(p.id, {
        t: now,
        name: f === "name" || f === "both" ? "Manager" : p.name,
        team: f === "team" || f === "both" ? null : p.team,
        avatar: p.avatar,
      });
    });
  }
  return true;
}
function buildRows(ids) {
  const last = openRound() - 1;
  return ids.map((id) => {
    const mine = id === cloud.uid,
      p = pfCache.get(id) || {},
      nm = String((mine ? mgrName : p.name) || "Manager").slice(0, 24),
      tm = String((mine ? myTeam : p.team) || "").slice(0, 30),
      av = mine ? myAv : typeof p.avatar === "string" && p.avatar.startsWith(id + "/") ? p.avatar : null;
    const pk = unpackPicks(squadsOf(id)); /* only rounds that have locked count */
    const sim = E.season(pk, LIVE, Math.min(last, E.R - 1)),
      by = {};
    sim.rounds.forEach((x) => {
      by[x.round] = x;
    });
    return { id, name: tm || nm, mgr: nm, team: tm, av, sim, by, total: sim.state.total, nextLocked: mine ? !!picks[openRound()] : null };
  });
}
/* the global top 20: everyone who has a squad in a locked round */
async function fetchGlobal() {
  if (!cloud.sb || !cloud.uid) return;
  try {
    if (openRound() - 1 < LIVE) {
      leagueRows.GLOBAL = [];
      return;
    }
    if (!(await ensureRounds())) return;
    const rows = buildRows(sqUsers()).sort((a, b) => b.total - a.total);
    /* names only for the top 20, anyone level with 20th, your rival and you */
    const cut = rows.length > 20 ? rows[19].total : -Infinity,
      rv = rivalId(),
      show = rows.filter((m, k) => k < 20 || m.total === cut || m.id === cloud.uid || m.id === rv).map((m) => m.id);
    if (!(await profilesFor(show))) return;
    leagueRows.GLOBAL = buildRows(rows.map((m) => m.id));
    if (tab === "leagues" && !(document.activeElement && document.activeElement.matches("input"))) render();
  } catch (e) {}
}
async function fetchLeague(code) {
  if (code === "GLOBAL") return fetchGlobal();
  const sb = cloud.sb;
  if (!sb) return;
  try {
    const [m, lg] = await Promise.all([
      sb.from("league_members").select("user_id").eq("code", code).limit(500),
      sb.from("leagues").select("name,owner").eq("code", code).maybeSingle(),
    ]);
    if (m.error) return;
    const ids = m.data.map((x) => x.user_id);
    /* deleted, or its owner took you out */
    if (!lg.error && myLeagues.includes(code) && ids.length < 500 && !ids.includes(cloud.uid)) {
      leagueMsg = "Du är inte längre med i " + lgName(code) + ".";
      dropLeague(code);
      render();
      return;
    }
    if (lg.data && lg.data.name) myLgn[code] = String(lg.data.name).slice(0, 24);
    if (lg.data) myOwn[code] = lg.data.owner === cloud.uid;
    if (!ids.length) {
      leagueRows[code] = [];
      return;
    }
    if (!(await ensureRounds()) || !(await profilesFor(ids))) return;
    leagueRows[code] = buildRows(ids);
    if (tab === "leagues" && !(document.activeElement && document.activeElement.matches("input"))) render();
  } catch (e) {}
}
function watchLeague(code) {
  if (leagueUnsubs[code] || !cloud.sb) return;
  fetchLeague(code);
  /* every 5 minutes: new members and, after a deadline, the round that just locked; locked squads come from the stored copy */
  const iv = setInterval(() => {
    if (!document.hidden) fetchLeague(code);
  }, 300000);
  leagueUnsubs[code] = () => clearInterval(iv);
}
let startSet = false;
/* a page that has been open in the background shows the names the account has now */
async function freshNames() {
  try {
    const q = await cloud.sb.from("profiles").select("name,team").eq("id", cloud.uid).maybeSingle(),
      p = q.data;
    if (q.error || !p || !cloud.ready) return;
    myPf = { name: p.name || "", team: p.team || "" };
    const nm = nameNew.name ? mgrName : p.name || mgrName,
      tm = nameNew.team ? myTeam : p.team || myTeam;
    if (nm === mgrName && tm === myTeam) return;
    mgrName = nm;
    myTeam = tm;
    localStorage.setItem(KEY, JSON.stringify(blob()));
    render();
  } catch (e) {}
}
async function onSession(session) {
  authWait = false;
  if (session && session.user && cloud.ready && cloud.uid === session.user.id) {
    render();
    freshNames();
    return;
  } /* back on the page or a new token: same account, already loaded */
  Object.keys(leagueUnsubs).forEach((c) => {
    try {
      leagueUnsubs[c]();
    } catch (e) {}
    delete leagueUnsubs[c];
  });
  document.documentElement.classList.toggle("gated", !(session && session.user));
  if (!startSet) {
    startSet = true;
    const want = session && session.user ? "home" : document.documentElement.classList.contains("gated") ? null : "home";
    if (want && !navved && !pendingJoin && tab !== want && (tab === "home" || tab === "team")) tab = want;
  }
  if (!session || !session.user) {
    myBadges = [];
    userBadges = {};
    cloud.uid = null;
    cloud.email = "";
    cloud.canWrite = false;
    cloud.ready = false;
    cloud.admin = false;
    dbOk = false;
    myPhotos = [];
    pendingPhotos = [];
    phForm = null;
    loadPhotos();
    render();
    return;
  }
  cloud.ready = false;
  const mine = localUid === session.user.id;
  if (localUid && !mine) resetLocal(); /* this device's game belongs to another account */
  cloud.uid = session.user.id;
  cloud.email = session.user.email || "";
  {
    const gi = (session.user.identities || []).find((i) => i.provider === "google");
    cloud.google = gi ? (gi.identity_data || {}).email || "ditt Google-konto" : "";
  }
  dbOk = true;
  cloud.canWrite = true;
  localUid = cloud.uid;
  let loaded = false;
  try {
    const [sv, pf, mb] = await Promise.all([
      cloud.sb.from("saves").select("state").eq("user_id", cloud.uid).maybeSingle(),
      cloud.sb.from("profiles").select("name,team,avatar,name_flag").eq("id", cloud.uid).maybeSingle(),
      cloud.sb.from("league_members").select("code").eq("user_id", cloud.uid),
    ]);
    if (sv.error || pf.error || mb.error) throw new Error("load");
    const v = sv.data && sv.data.state,
      typed = nameNew.name ? mgrName : ""; /* v.name below would hide it */
    /* the account's save wins over a game played signed out; between two copies of the same account's game, the newer one wins */
    if (v && v.ver !== 5) {
      mgrName = v.name || mgrName;
      (v.leagues || []).forEach((c) => {
        if (!myLeagues.includes(c)) myLeagues.push(c);
      });
      Object.assign(myLgn, v.lgn || {});
    }
    if (v && v.ver === 5 && v.gen !== SAVE_GEN) {
      mgrName = v.name || mgrName;
      (v.leagues || []).forEach((c) => {
        if (!myLeagues.includes(c)) myLeagues.push(c);
      });
      Object.assign(myLgn, v.lgn || {});
    } else if (v && v.ver === 5 && v.state && v.state.round <= E.R && (!mine || (v.ts || 0) > localTs)) {
      state = unpackSt(JSON.parse(JSON.stringify(v.state)));
      if (state.start !== LIVE) state = E.newState(LIVE);
      plan = unpackPl(JSON.parse(JSON.stringify(v.plan || packPl(plan))));
      lock = unpackPl(v.lock || null);
      mgrName = v.name || mgrName;
      picks = unpackPicks(v.picks || {});
      if (v.sets) mySets = cleanSets(v.sets); /* a save from an older page has none: keep the ones here */
      myLeagues = v.leagues || [];
      myLgn = v.lgn || {};
      localTs = v.ts;
      viewRound = Math.max(0, state.log.length - 1);
      if (state.squad.length && !plan.squad.length) startRound();
      fixLeaders();
      if (lock) lock.vice = null;
    }
    if (!mgrName && pf.data && pf.data.name) mgrName = pf.data.name;
    if (pf.data) {
      myFlag = pf.data.name_flag || null;
      myPf = { name: pf.data.name || "", team: pf.data.team || "" };
      /* the names on the account count, unless they were typed here and have not got there yet */
      mgrName = typed || pf.data.name || mgrName;
      if (!nameNew.team) myTeam = pf.data.team || myTeam;
      if (!myTeam && pf.data.team) myTeam = pf.data.team;
      if (!myTeam && session.user.user_metadata && session.user.user_metadata.team)
        myTeam = String(session.user.user_metadata.team).slice(0, 30);
      myAv = typeof pf.data.avatar === "string" && pf.data.avatar.startsWith(cloud.uid + "/") ? pf.data.avatar : null;
    }
    try {
      await mergeLineups();
    } catch (e) {
      throw new Error("lineups");
    }
    if (isLive()) liveSync();
    /* the memberships are the truth: a league may have been deleted, or its owner may have taken you out */
    myLeagues = myLeagues.filter((c) => mb.data.some((r) => r.code === c));
    mb.data.forEach((r) => {
      if (!myLeagues.includes(r.code)) myLeagues.push(r.code);
    });
    try {
      localStorage.setItem(KEY, JSON.stringify(blob()));
    } catch (e) {}
    loaded = true;
  } catch (e) {}
  /* never push before the account's own save has loaded: that could overwrite it */
  if (!loaded) {
    cloudMsg = "Kunde inte ladda ditt konto. Ladda om sidan och försök igen. Inget skrevs över.";
    render();
    return;
  }
  cloud.ready = true;
  settle();
  pushCloud();
  myLeagues.forEach(watchLeague);
  watchLeague("GLOBAL");
  try {
    const a = await cloud.sb.rpc("is_admin");
    cloud.admin = a.data === true;
  } catch (e) {
    cloud.admin = false;
  }
  loadBadges(cloud.uid)
    .then(() => {
      if (tab === "profile") render();
    })
    .catch(() => {});
  if (cloud.admin) loadBadgeDefs().catch(() => {});
  loadPhotos();
  loadOvr();
  if (pendingJoin) {
    const c = pendingJoin;
    if (myLeagues.includes(c)) {
      clearPending();
      leagueMsg = "Du är redan med i " + lgName(c) + ".";
    } else {
      const ok = await joinLeague(c, "");
      if (ok || /No league has that code|look right/.test(leagueMsg)) clearPending();
    }
    tab = "leagues";
  }
  render();
  if (googleNew(session.user)) {
    let pre = null;
    try {
      pre = JSON.parse(sessionStorage.getItem("of-gsignup") || "null");
      sessionStorage.removeItem("of-gsignup");
    } catch (e) {}
    googleSheet();
    if (pre && pre.name && pre.team) {
      $("#gsName").value = pre.name;
      $("#gsTeam").value = pre.team;
      $("#gsAgree").checked = true;
      saveGoogleSheet();
    }
    return;
  }
  if (myFlag) {
    renameSheet();
    return;
  }
  if (!myTeam.trim()) {
    teamSheet();
    return;
  }
  let oa = false,
    lk = false;
  try {
    const v = sessionStorage.getItem("of-oauth");
    oa = !!v;
    lk = v === "link";
    sessionStorage.removeItem("of-oauth");
  } catch (e) {}
  if (lk && AUTH_BACK.ok) {
    glMsg = "";
    if (tab !== "profile")
      nav(() => {
        tab = "profile";
      });
  }
  if (oa || AUTH_BACK.oauth) welcomed = true; /* back from Google: no "email confirmed" sheet, on this or a second session event */
  if (AUTH_BACK.ok && !welcomed && !oa) {
    welcomed = true;
    if (AUTH_BACK.type === "recovery") pwSheet();
    else welcomeSheet("ok");
  }
}
async function initCloud() {
  try {
    if (!window.supabase || !window.supabase.createClient) {
      authMsg = "Kunde inte ladda inloggningen. Ladda om sidan.";
      return;
    }
    /* the login's own lock, kept to this tab: the browser-wide lock supabase-js uses by default can get stuck,
       most of all on phones after switching to the mail app and back, and then saving a new password waits forever */
    let lockQ = Promise.resolve();
    const tabLock = (name, timeout, fn) => {
      const r = lockQ.then(() => fn());
      lockQ = r.catch(() => {});
      return r;
    };
    cloud.sb = window.supabase.createClient(SB_URL, SB_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, lock: tabLock },
    });
    cloud.sb.auth.onAuthStateChange((ev, session) => {
      setTimeout(() => onSession(session), 0);
      if (ev === "PASSWORD_RECOVERY" && !pwOpen) {
        welcomed = true;
        setTimeout(pwSheet, 0);
      }
    });
    loadPhotos();
    loadNews();
    loadSiteCfg();
  } catch (e) {}
}
