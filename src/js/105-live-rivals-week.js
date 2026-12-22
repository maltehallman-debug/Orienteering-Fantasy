/* head to head: your team and theirs side by side for one round, runner by runner with what each scored for the team.
   Runners in both teams are marked, so what decides it is what you picked differently. */
const RIVK = "of-rival";
const rivalId = () => {
  try {
    return localStorage.getItem(RIVK) || "";
  } catch (e) {
    return "";
  }
};
function h2h(me, m, r) {
  /* a week that is skipped scores nothing: compare the last round that counted */
  while (r >= LIVE && (D.rounds[r].skip || !me.by[r] || !m.by[r])) r--;
  if (r < LIVE) return "";
  const a = me.by[r],
    b = m.by[r],
    both = new Set(a.squad.filter((i) => b.squad.includes(i)));
  const side = (x, cls) =>
    x.squad
      .map((i, k) => {
        const mu = multOf(i, x.squad, x.chip, x.capLive),
          ran = E.starts[r][i] > 0,
          p = E.pts[r][i] * mu;
        return `${k === AS ? '<div class="h2h-sep">B-lag</div>' : ""}<div class="h2h-r ${both.has(i) ? "same" : ""}"><span class="h2h-n"><span class="h2h-nm"><span>${esc(nameOf(i))}</span>${i === x.captain ? '<i class="h2h-b" title="Boostad" aria-label="boostad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 3 6 13.5h5.5L10.5 21 18 10.5h-5.5z"/></svg></i>' : ""}</span><small>${esc(clubOf(i))}</small></span><b class="${ran ? (p < 0 ? "neg" : "pos") : "sub"}">${ran ? sg(p) : "–"}</b></div>`;
      })
      .join("");
  const ta = a.total,
    tb = b.total;
  const riv = rivalId() === m.id;
  return `<div class="card h2h" style="margin-top:14px"><div class="h2h-hd"><h3>Du mot ${esc(m.name)}</h3><span class="sub">${esc(rdName(D.rounds[r]))}</span></div>
   <div class="h2h-score"><div class="${ta >= tb ? "win" : ""}"><span>Du</span><b class="num">${fp(ta)}</b></div><i>–</i><div class="${tb > ta ? "win" : ""}"><span>${esc(m.name)}</span><b class="num">${fp(tb)}</b></div></div>
   <div class="h2h-cols"><div><div class="h2h-sep">A-lag</div>${side(a)}</div><div><div class="h2h-sep">A-lag</div>${side(b)}</div></div>
   <button class="btn ${riv ? "" : "on"}" data-rival="${riv ? "" : esc(m.id)}" style="margin-top:12px">${riv ? "Sluta följa som rival" : "Följ som rival på Hem"}</button></div>`;
}
/* your team in the week being run: every runner's races and points so far, and the total. null when none is on */
function liveNow() {
  if (!isLive()) return null;
  let r = -1;
  for (let q = LIVE; q < E.R; q++) if (hasStarted(q) && !isFinal(q) && !D.rounds[q].skip) r = q;
  if (r < 0) return null;
  const p = picks[r] || (lock && lock.round === r ? lock : null);
  if (!p || !p.squad || !p.squad.length) return null;
  const evs = new Set(D.rounds[r].ev),
    cap = E.starts[r][p.captain] > 0 ? p.captain : null;
  const rows = p.squad
    .map((i, k) => {
      const mu = multOf(i, p.squad, p.chip, cap),
        runs = E.hist[i].filter((h) => evs.has(h.ev)),
        wait = entOf(i, r).filter((u) => u.date >= TODAY && !runs.some((h) => D.events[h.ev].date === u.date));
      return { i, k, mu, runs, wait, pts: runs.reduce((a, h) => a + h.pts, 0) * mu };
    })
    .sort((a, b) => b.pts - a.pts || a.k - b.k);
  return { r, p, rows, tot: rows.reduce((a, x) => a + x.pts, 0) };
}
function liveCard() {
  const l = liveNow();
  if (!l) return "";
  const { r, p, rows, tot } = l;
  const BOLT =
    '<i class="h2h-b" title="Boostad" aria-label="boostad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 3 6 13.5h5.5L10.5 21 18 10.5h-5.5z"/></svg></i>';
  const show = liveAll ? rows : rows.slice(0, 5);
  return `<div class="card livecard lv2"><div class="lv-hd"><b class="lv-t">${esc(rdName(D.rounds[r]))}</b><span class="livedot lv-live">Live</span><span class="lc-tot num" data-livetot="${Math.round(tot / 10)}"><span class="lc-n">${liveCounted ? fp(tot) : 0}</span><small>p</small></span></div>
   <div class="lv-list">${show
     .map((x) => {
       return `<div class="lv-row"><div class="lv-m"><span class="lv-n"><button class="who" data-prof="${x.i}">${esc(nameOf(x.i))}</button>${x.i === p.captain ? BOLT : ""}</span><span class="lv-d">${D.runners[x.i].k} · ×${x.mu}</span></div><b class="lv-p num ${x.pts < 0 ? "neg" : x.runs.length ? "pos" : "sub"}">${x.runs.length ? sg(x.pts) : "–"}</b></div>`;
     })
     .join("")}</div>
   ${rows.length > 5 ? `<button type="button" class="lv-more" data-liveall="1">${liveAll ? "Visa färre" : "Visa hela laget"}</button>` : ""}</div>`;
}
let liveAll = false,
  liveCounted = false;
/* the live total counts up once when the page opens: fast at first, slowing to the end (ease-out); the element is looked
   up on every frame so a redraw during the count does not stop it */
function liveCount() {
  if (DX) {
    dxFly();
    return;
  }
  if (liveCounted) return;
  const first = document.querySelector(".lv2 .lc-tot");
  if (!first) return;
  liveCounted = true;
  const to = +first.dataset.livetot || 0;
  if (RM || to <= 0) {
    first.querySelector(".lc-n").textContent = to;
    return;
  }
  const t0 = performance.now(),
    dur = 1400;
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur),
      e = 1 - Math.pow(1 - k, 4),
      el = document.querySelector(".lv2 .lc-tot .lc-n");
    if (el) el.textContent = Math.round(to * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
document.addEventListener("click", (e) => {
  if (e.target.closest && e.target.closest("[data-liveall]")) {
    liveAll = !liveAll;
    render();
  }
});
/* the week in short, for a week after a round has finished: your points, your best and worst pick, where you placed
   among everyone that round, and a picture to share */
function recapCard() {
  if (!isLive() || !state.log.length) return "";
  const l = state.log[state.log.length - 1],
    r = l.round,
    rd = D.rounds[r];
  if (!isFinal(r) || !rd.end || (Date.parse(TODAY) - Date.parse(rd.end)) / 864e5 > 7) return "";
  const rows = l.squad.map((i, k) => {
    const mu = E.teamMult(i, k, l.chip) * (i === l.capLive ? (l.chip === "tc" ? 3 : 2) : 1);
    return { i, ran: E.starts[r][i] > 0, p: E.pts[r][i] * mu };
  });
  const ran = rows.filter((x) => x.ran).sort((a, b) => b.p - a.p),
    best = ran[0],
    worst = ran.length > 1 ? ran[ran.length - 1] : null,
    idle = rows.filter((x) => !x.ran).length;
  let rank = null,
    of = null;
  const G = leagueRows.GLOBAL;
  if (G && G.length) {
    const w = G.filter((m) => m.by[r])
      .map((m) => ({ id: m.id, t: m.by[r].total }))
      .sort((a, b) => b.t - a.t);
    of = w.length;
    const k = w.findIndex((x) => x.id === cloud.uid);
    if (k >= 0) rank = w.filter((x) => x.t > w[k].t).length + 1;
  }
  return `<div class="card recap"><span class="eyebrow">Din vecka · ${esc(rdName(rd))}</span>
   <div class="rc-top"><div><b class="num rc-big">${fp(l.total)}</b><span class="sub">poäng${rank ? ` · plats ${rank} av ${of}` : ""}</span></div><button class="btn on" data-recapshare="${r}">${shareBusy ? "Skapar bild…" : "Dela din vecka"}</button></div>
   <div class="rc-grid">${best ? `<div><span class="sub">Bästa val</span><b>${esc(nameOf(best.i))}</b><span class="pos">${sg(best.p)}</span></div>` : ""}${worst ? `<div><span class="sub">Sämsta val</span><b>${esc(nameOf(worst.i))}</b><span class="${worst.p < 0 ? "neg" : ""}">${sg(worst.p)}</span></div>` : ""}<div><span class="sub">Sprang inte</span><b>${idle} av ${rows.length}</b><span class="sub">${l.penalty ? "avdrag " + fp(l.penalty) : "inget avdrag"}</span></div></div>
   ${shareMsg ? `<p class="note" style="margin:10px 0 0">${esc(shareMsg)}</p>` : ""}</div>`;
}
let rivAsked = "";
function rivalCard() {
  const id = rivalId();
  if (!id) return "";
  const G = leagueRows.GLOBAL || [],
    me = G.find((x) => x.id === cloud.uid),
    rv = G.find((x) => x.id === id);
  const rs = me && rv ? startedRounds().filter((q) => !D.rounds[q].skip && me.by[q] && rv.by[q]) : [];
  if (!rs.length) {
    /* chosen, but no round played by both yet */
    const m =
        rv ||
        Object.values(leagueRows)
          .flat()
          .find((x) => x.id === id),
      nm = m ? m.name : (pfCache.get(id) || {}).team || (pfCache.get(id) || {}).name;
    if (!nm) {
      if (cloud.sb && rivAsked !== id) {
        rivAsked = id;
        profilesFor([id])
          .then(() => tab === "home" && render())
          .catch(() => {});
      }
      return "";
    }
    return `<div class="card rival wait"><div><h3>Du mot ${esc(nm)}</h3><p class="note">Duellen börjar när ni båda har spelat en omgång.</p></div><button type="button" class="btn" data-rivals="1">Byt rival</button></div>`;
  }
  const r = rs[rs.length - 1],
    a = me.by[r].total,
    b = rv.by[r].total,
    live = !isFinal(r);
  return `<div class="card rival" data-mgr="GLOBAL|${esc(id)}" tabindex="0"><span class="eyebrow">Din rival · ${esc(rdName(D.rounds[r]))}${live ? ' <span class="livedot">Live</span>' : ""}</span>
   <div class="h2h-score sm"><div class="${a >= b ? "win" : ""}"><span>Du</span><b class="num">${fp(a)}</b></div><i>–</i><div class="${b > a ? "win" : ""}"><span>${esc(rv.name)}</span><b class="num">${fp(b)}</b></div></div></div>`;
}
function managerSheet(code, id, view) {
  const m = (leagueRows[code] || []).find((x) => x.id === id);
  if (!m) return;
  mgrOpen = { code, id, view: view == null || isNaN(view) ? null : view };
  const src = { m, view: mgrOpen.view, rs: code === "DEMO" ? demoRs : null },
    b = boardData(src),
    me = (leagueRows[code] || []).find((x) => x.id === cloud.uid);
  const x = b && b.x,
    r = b && b.r;
  const extra = !x ? "" : `${me && me.id !== id && me.by[r] ? h2h(me, m, r) : ""}`;
  if (!(id in userBadges) && code !== "DEMO") {
    userBadges[id] = [];
    loadBadges(id).then((L) => {
      if (L.length && mgrOpen && mgrOpen.id === id) managerSheet(mgrOpen.code, id, mgrOpen.view);
    });
  }
  showSheet(
    "mgr|" + code + "|" + id,
    m.name,
    `
   ${badgeRow(userBadges[id], id)}${badgeAdmin(id)}
   <div class="mgr-top"><span></span><button class="btn" data-close="1">Stäng</button></div>
   ${b ? weekBoard(src) : `<p class="note">${esc(m.name)} har inget låst lag än.</p>`}
   ${extra}
`,
    true,
  );
}
function inviteBanner() {
  return pendingJoin && !myLeagues.includes(pendingJoin)
    ? `<div class="invite"><span class="next-k">Du är inbjuden</span><b>${esc(lgName(pendingJoin))}</b><span class="note">${dbOk ? "Går med i ligan…" : "Skapa ett konto eller logga in, så går du med i ligan automatiskt."}</span></div>`
    : "";
}
/* Veckans manager: everyone's points in one round, the top 20 (and you, if you are further down). Arrows step
   back through the rounds that have been played. */
let wmAll = false;
function weekCard() {
  const st = standings("GLOBAL");
  /* before any round has been played the card is still there, saying when it fills */
  if (!leagueRows.GLOBAL || st.cur === undefined)
    return `<div class="card global" style="margin-top:12px"><span class="eyebrow">Topp 20 i omgången</span><h3 style="margin:2px 0 6px">Veckans manager</h3><p class="note" style="margin:0">${!leagueRows.GLOBAL ? "Laddar topplistan…" : `De 20 managers som tar flest poäng i omgången. Listan fylls när ${rdThe(D.rounds[LIVE])} låses ${lockText(LIVE)}.`}</p></div>`;
  const r = st.cur,
    live = !isFinal(r);
  const all = st.rows
    .filter((m) => ptsOf(m, r) !== null)
    .map((m) => ({ m, p: ptsOf(m, r) }))
    .sort((a, b) => b.p - a.p || a.m.name.localeCompare(b.m.name, "sv"));
  all.forEach((x, k) => {
    x.rank = k > 0 && all[k - 1].p === x.p ? all[k - 1].rank : k + 1;
  });
  const me = all.find((x) => x.m.id === cloud.uid);
  let rows = all.slice(0, 5);
  if (me && !rows.includes(me)) rows = rows.concat([me]);
  return `<div class="card global" style="margin-top:12px"><div class="ev" style="border:0;padding:0"><div><h3 style="margin:0">Veckans manager</h3></div>${all.length ? `<button class="btn more" data-lgopen="GLOBAL" data-lgsortw="1">Hela tabellen →</button>` : ""}</div>
    ${
      all.length
        ? `<div class="lgl" role="table" aria-label="Veckans manager" style="--plw:${plW(rows.map((x) => [x.rank]))}px"><div class="lgl-h" role="row"><span role="columnheader"><span aria-label="Placering">#</span></span><span role="columnheader">Lag</span><span role="columnheader">Vecka${live ? ' <i class="lgl-live" title="Live"></i>' : ""}</span><span role="columnheader">Total</span></div>
    ${rows
      .map(
        (
          x,
          k,
        ) => `${k === 20 ? '<div class="lgl-gap" aria-hidden="true">⋯</div>' : ""}<div class="lgl-r ${x.m.id === cloud.uid ? "in" : ""}" role="row" style="--i:${k}" data-mgr="GLOBAL|${esc(x.m.id)}" tabindex="0">
      <span class="pl" role="cell">${x.rank}</span>
      <span class="tm" role="cell">${mgrDot(x.m)}<span><b class="nmb"><span class="nmt">${esc(x.m.name)}</span>${featTag(x.m.id)}</b>${x.m.team && x.m.mgr !== x.m.name ? `<span class="sub">${esc(x.m.mgr)}</span>` : x.m.id === cloud.uid ? '<span class="sub">du</span>' : ""}</span></span>
      <span class="n" role="cell"><b>${fp(x.p)}p</b></span><span class="n" role="cell">${fp(st.rows.find((y) => y.id === x.m.id).t)}p</span></div>`,
      )
      .join("")}
    </div>`
        : `<p class="note" style="margin:6px 0 0">Ingen hade en trupp den här omgången.</p>`
    }</div>`;
}
function globalCard() {
  const rows = leagueRows.GLOBAL || [],
    st = standings("GLOBAL");
  return `<div class="card global" style="margin-top:12px"><div class="ev" style="border:0;padding:0"><div><h3 style="margin:0">Årets manager</h3></div>${st.cur !== undefined && rows.length ? `<button class="btn more" data-lgopen="GLOBAL">Hela tabellen →</button>` : ""}</div>${leagueRows.GLOBAL && st.cur !== undefined && rows.length ? leagueTable("GLOBAL", 5) : leagueTable("GLOBAL")}</div>`;
}
