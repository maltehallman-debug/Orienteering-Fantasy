/* ---------- rounds ---------- */
/* ---------- the week board: score, numbers and your five, made to screenshot ---------- */
let lpTeam = "A";
const surname = (n) => {
  const w = n.trim().split(/\s+/);
  return w.length > 1 ? w.slice(1).join(" ") : w[0];
};
const shortRace = (e) => {
  const n = compName(e.name)
    .replace(/\((?:[DH]\d\d[^)]*|[^)]*relay)\)/g, "")
    .replace(/^(DM|GM|SM)[, ]+/i, "$1 ")
    .split(/[,:–-]/)[0]
    .trim();
  return n.length > 14 ? n.slice(0, 13) + "…" : n;
};
/* everything the board shows, worked out once: the page and the share picture are drawn from the same numbers */
function boardData(src) {
  const own = !src,
    L = own ? state.log : src.m.sim.rounds.filter((x) => (src.rs || startedRounds()).includes(x.round)),
    weeks = L.map((x, k) => ({ k, x, r: x.round })).filter((w) => !D.rounds[w.r].skip);
  if (own && !done()) {
    const nx = D.rounds[R()].skip ? nextPlayed(R()) : R();
    weeks.push({ k: L.length, x: null, r: nx >= 0 ? nx : R() });
  }
  if (!weeks.length) return null;
  const view = own ? viewRound : src.view === null ? Infinity : src.view;
  let wi = 0;
  weeks.forEach((v, k) => {
    if (v.k <= view) wi = k;
  });
  const w = weeks[wi],
    x = w.x,
    r = w.r,
    rd = D.rounds[r],
    prevW = weeks[wi - 1],
    nextW = weeks[wi + 1];
  const sq = x ? x.squad.slice() : picks[r] && isLive() ? picks[r].squad.slice() : ordered(plan);
  const cap = x ? x.capLive : picks[r] && isLive() ? picks[r].captain : plan.captain,
    chip = x ? x.chip : picks[r] && isLive() ? picks[r].chip : plan.chip;
  const total = x ? L.slice(0, w.k + 1).reduce((a, l) => a + l.total, 0) : state.total;
  const tr = x ? x.transfers : state.squad.length ? E.transfersFor(state, sq).n : 0;
  const G = isLive() && r >= LIVE ? leagueRows.GLOBAL || [] : [],
    gs = G.map((m) => (m.by[r] ? m.by[r].total : null)).filter((v) => v !== null);
  const best = gs.length ? Math.max(...gs) : null,
    score = x ? x.total : 0;
  const when = isFinal(r) ? "Slutade söndag " + dshort(rd.end) : "";
  const team = sq.length === D.squad ? (lpTeam === "B" ? sq.slice(AS) : sq.slice(0, AS)) : [];
  const cards = team.map((i) => {
    const m = multOf(i, sq, chip, cap),
      played = !!x,
      st = E.stats(i, pr(), LIVE),
      races = played ? E.hist[i].filter((h) => rd.ev.includes(h.ev)) : [];
    const ph = runnerPhoto(i);
    return {
      i,
      m,
      boost: i === cap && (!x || E.starts[r][i] > 0),
      boostX: chip === "tc" ? 3 : 2,
      tier: TIERS[tierOf(i, r)][0],
      cls: D.runners[i].k,
      r: Math.min(r, E.R - 1),
      club: clubOf(i),
      name: surname(nameOf(i)),
      full: nameOf(i),
      pts: played ? (E.starts[r][i] ? fp(E.pts[r][i] * m) : "0") : "–",
      price: fm(E.price(i, Math.min(r, E.R - 1))),
      nraces: played ? String(races.length) : "–",
      form: fp(st.form),
      avg: fp(st.perWeek),
      race: played
        ? races.length
          ? shortRace(D.events[races[0].ev]) + " " + (races[0].kind ? ["", "DNF", "MP", "DSQ"][races[0].kind] : fp(races[0].pts * m) + "p")
          : "Inget lopp"
        : "Inte tävlat än",
      ph,
      ini: nameOf(i)
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0])
        .filter((c, k, a) => k === 0 || k === a.length - 1)
        .join("")
        .toUpperCase(),
      hue: hsh(D.runners[i].c) % 360,
    };
  });
  const me = own ? myTeam || mgrName || "Mitt lag" : src.m.name,
    mgr = own ? (myTeam && mgrName ? mgrName : "") : src.m.team && src.m.mgr !== src.m.name ? src.m.mgr : "";
  return {
    own,
    src,
    w,
    weeks,
    prevW,
    nextW,
    x,
    r,
    rd,
    sq,
    cap,
    chip,
    total,
    tr,
    players: G.length,
    best,
    score,
    frac: Math.max(0, Math.min(1, score / Math.max(best || 0, 1000))),
    when,
    cards,
    me,
    mgr,
    av: own ? myAv : src.m.av || null,
    team: lpTeam === "B" ? "B" : "A",
  };
}
/* in the boxes the number is centred on its own and the € hangs outside it, to the left */
const kSuf = (v) => {
  const m = /^€(.*)$/.exec(String(v));
  return m ? `<x-eu><small>€</small>${m[1]}</x-eu>` : String(v);
};
function fifaCard(c, k) {
  if (MAP) {
    const x = c.pts[0] === "×";
    return `<span class="lc-w"><span class="lc-shd" aria-hidden="true"></span><button class="lc pc fifa-${c.tier} ${c.boost ? "cap" : ""}" style="--k:${k}" data-prof="${c.i}" aria-label="${esc(c.full)}">${mapCard(c.i, { top: x || c.pts === "–" ? "" : c.pts, sub: x || c.pts === "–" ? [c.cls] : ["poäng", c.cls], mult: x ? c.pts : "×" + c.m, hi: c.boost, boost: c.boost, r: c.r })}</button></span>`;
  }
  return `<span class="lc-w"><span class="lc-shd" aria-hidden="true"></span><button class="lc fifa-${c.tier} ${c.boost ? "cap" : ""}" style="--k:${k}" data-prof="${c.i}" aria-label="${esc(c.full)}">
    <span class="lc-rate"><b>${c.pts}</b><small>${c.cls}</small>${DX && c.pts[0] === "×" ? "" : `<small>×${c.m}</small>`}</span>
    <span class="lc-ph">${avatar(c.i, "lg")}</span>
    ${c.boost ? `<span class="lc-cap"><i>Boost${DX ? "" : " ×" + c.boostX}</i></span>` : ""}
    <b class="lc-name">${esc(c.name)}</b>
    <span class="lc-st"><span><b>${kSuf(c.price)}</b><i>Pris</i></span><span><b>${DX && c.avg === "0" ? "–" : c.avg}</b><i>P / v</i></span></span><span class="lc-club">${esc(c.club)}</span></button></span>`;
}
function weekBoard(src) {
  const b = boardData(src);
  if (!b) return "";
  const { prevW, nextW, x, r, rd } = b,
    arr = b.own ? "data-round" : "data-mround";
  return `<section class="board" aria-label="${rdName(rd)}">
   <div class="bd-head"><span class="bd-brand">Fantasy<em>Orientering</em></span></div>
   <div class="bd-top"><div class="bd-gauge"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="g0" cx="100" cy="100" r="80" pathLength="100"/>${b.frac > 0 ? `<circle class="g1" cx="100" cy="100" r="80" pathLength="100" style="--f:${(b.frac * 75).toFixed(2)}"/>` : ""}</svg>
    <div class="bd-score"><b class="score" ${x ? `data-count="${b.score / 10}" data-key="board${r}"` : ""}>${x ? fp(b.score) : "–"}</b>${x ? `<span>poäng</span>` : ""}</div></div>
   <div class="bd-stats"><div><span>Byten</span><b>${b.tr}</b></div><div><span>Totalt</span><b>${fp(b.total)}</b></div><div><span>Spelare</span><b>${b.players || "–"}</b></div><div><span>Högsta</span><b>${b.best !== null ? fp(b.best) : "–"}</b></div></div></div>
   <div class="bd-week"><button class="bd-arr" ${arr}="${prevW ? prevW.k : ""}" ${prevW ? "" : "disabled"} aria-label="Föregående omgång">‹</button><div><b>${rdName(rd)}</b><span>${[b.when, x && x.chip ? esc(CHIPINFO[x.chip][0]) : "", x && x.carried ? "förra truppen spelade" : ""].filter(Boolean).join(" · ")}</span></div><button class="bd-arr" ${arr}="${nextW ? nextW.k : ""}" ${nextW ? "" : "disabled"} aria-label="Nästa omgång">›</button></div>
   <div class="bd-tabs"><button data-lteam="A" class="${lpTeam !== "B" ? "on" : ""}">A-lag <small>×2</small></button><button data-lteam="B" class="${lpTeam === "B" ? "on" : ""}">B-lag <small>×1</small></button></div>
   ${
     b.cards.length
       ? `<div class="lineup">${[[0, 3], [2], [1, 4]]
           .map(
             (col) =>
               `<div class="lu-col">${col
                 .filter((k) => b.cards[k])
                 .map((k) => fifaCard(b.cards[k], k))
                 .join("")}</div>`,
           )
           .join("")}</div>`
       : `<p class="bd-empty">${x ? "" : "Välj alla " + D.squad + " löpare under Lag så syns de här."}</p>${DX && !x && b.own ? `<div class="dx-bdgo"><button class="btn on" data-tab="team">Välj dina löpare</button></div>` : ""}`
   }
  </section>
  ${b.cards.length ? `<div class="bd-share"><button class="btn on" ${b.own ? 'id="shareBoard"' : 'data-sharemgr="1"'} ${shareBusy ? "disabled" : ""}>${SHAREIC}${shareBusy ? "Skapar bilden…" : "Dela " + (b.team === "B" ? "B-laget" : "A-laget") + " och poäng"}</button>${shareMsg ? `<span class="note">${esc(shareMsg)}</span>` : ""}</div>` : ""}`;
}
/* the greeting follows the clock: good morning 05–10, good evening 18–23, otherwise a plain hello */
function hiWord() {
  const h = new Date().getHours();
  return h >= 5 && h < 10 ? "God morgon" : h >= 18 ? "God kväll" : "Hej";
}
function roundsView() {
  const board = weekBoard();
  if (!state.log.length) return board || `<div class="card">Inga spelade omgångar än.</div>`;
  let li = Math.min(viewRound, state.log.length - 1);
  while (li > 0 && D.rounds[state.log[li].round].skip) li--;
  const L = state.log[li],
    rd = L.round;
  if (viewRound >= state.log.length || D.rounds[rd].skip) return board;
  /* the board shows the week; only a note when the squad from the week before played, and the way to the next week */
  if (DX)
    return `<div class="dx-rnd"><div class="dx-rb">${board}${L.carried ? `<p class="note" style="margin:12px 0 0">Förra omgångens trupp spelade.</p>` : ""}</div>${dxSum(L)}</div>`;
  return `${board}${L.carried ? `<p class="note" style="margin:12px 0 0">Förra omgångens trupp spelade.</p>` : ""}
  `;
}
