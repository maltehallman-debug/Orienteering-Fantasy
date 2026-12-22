/* ===== leagues: table, rounds, every manager's team ===== */
let lgOpen = null;
/* weeks without play (skip) are left out as if they did not exist: the week shown is the last one actually played */
const startedRounds = () => {
  const o = openRound(),
    a = [];
  for (let r = LIVE; r < Math.min(o, E.R); r++) if (!D.rounds[r].skip) a.push(r);
  return a;
};
/* The demo league (admins only): eight made-up managers playing the last four weeks that have real results, with the
   game's own rules (budget, three per club, a couple of transfers a week, now and then a chip). You are one of them.
   It lives only in this page; nothing is saved or sent anywhere. */
const roundsOf = (code) => (code === "DEMO" ? demoRs || [] : startedRounds());
function buildDemo() {
  let end = -1;
  for (let r = 0; r < E.R; r++) if (D.rounds[r].start <= TODAY && D.rounds[r].ev.length) end = r;
  if (end < 0) return false;
  const rs = [];
  for (let r = Math.max(0, end - 3); r <= end; r++) rs.push(r);
  demoRs = rs;
  demoMap = new Map(rs.map((r, k) => [D.rounds[r], k + 1]));
  let seed = 20261102;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pick = (r) => {
    const pool = D.runners
      .map((x, i) => [i, E.price(i, r)])
      .filter((x) => x[1] > 0)
      .sort((a, b) => b[1] - a[1]);
    for (let t = 0; t < 400; t++) {
      const sq = [],
        clubs = {},
        left = pool.slice();
      let cost = 0;
      while (sq.length < D.squad && left.length) {
        const [i, pr] = left.splice(Math.floor(Math.pow(rnd(), 2.2) * left.length * 0.6), 1)[0],
          c = D.runners[i].c;
        if ((clubs[c] || 0) >= D.clubMax || cost + pr > D.budget - (D.squad - sq.length - 1) * 25) continue;
        sq.push(i);
        clubs[c] = (clubs[c] || 0) + 1;
        cost += pr;
      }
      if (sq.length === D.squad) return sq;
    }
    return null;
  };
  const people = [
    [cloud.uid || "me", mgrName || "Du", myTeam || "Ditt lag"],
    ["d1", "Ella", "Kurvlinjen FC"],
    ["d2", "Hugo", "Skogsmullarna"],
    ["d3", "Vera", "Vägvalet"],
    ["d4", "Oskar", "Felstämplarna"],
    ["d5", "Saga", "Höjdkurvan"],
    ["d6", "Liam", "Mossans hjältar"],
    ["d7", "Alva", "Kompassen"],
  ];
  leagueRows.DEMO = people.map(([id, mgr, team], n) => {
    const pk = {};
    let sq = null;
    rs.forEach((r, k) => {
      if (!sq) sq = pick(r);
      else {
        const fresh = pick(r) || [];
        const sw = Math.floor(rnd() * 3);
        for (let q = 0; q < sw; q++) {
          const nw = fresh.find((x) => !sq.includes(x));
          if (nw !== undefined) {
            sq = sq.slice();
            sq[AS + Math.floor(rnd() * (D.squad - AS))] = nw;
          }
        }
      }
      if (sq)
        pk[r] = {
          squad: sq.slice(),
          captain: sq[Math.floor(rnd() * AS)],
          chip: k === rs.length - 1 && n === 2 ? "tc" : k === rs.length - 2 && n === 4 ? "bb" : null,
        };
    });
    const sim = E.season(pk, rs[0], rs[rs.length - 1]),
      by = {};
    sim.rounds.forEach((x) => {
      by[x.round] = x;
    });
    return { id, name: team, mgr, team, av: id === cloud.uid ? myAv : null, sim, by, total: sim.state.total, demo: true };
  });
  return true;
}
const mgrHue = (id) => hsh(String(id)) % 360;
const mgrDot = (m, big) =>
  m.av
    ? `<span class="mdot ph${big ? " big" : ""}" aria-hidden="true"><img src="${esc(avPublic(m.av))}" alt="" loading="lazy" decoding="async"></span>`
    : `<span class="mdot t${mgrHue(m.id) % 4}${big ? " big" : ""}" aria-hidden="true">${esc((m.name || "M").slice(0, 1).toUpperCase())}</span>`;
const plW = (list) =>
  Math.ceil(Math.max(...list.map(([a, b]) => String(a).length * 10.2 + (b === undefined ? 0 : String(b).length * 8.2 + 10.5))) + 3);
const ptsOf = (m, r) => (m.by[r] ? m.by[r].total : null);
function standings(code) {
  const rows = (leagueRows[code] || []).slice(),
    rs = roundsOf(code),
    cur = rs[rs.length - 1],
    prev = rs[rs.length - 2];
  const tot = (m, upto) => rs.filter((r) => r <= upto).reduce((a, r) => a + (ptsOf(m, r) || 0), 0);
  rows.forEach((m) => {
    m.t = cur === undefined ? 0 : tot(m, cur);
    m.tp = prev === undefined ? 0 : tot(m, prev);
  });
  const rank = (arr, k) => {
    const s = arr.slice().sort((a, b) => b[k] - a[k] || a.name.localeCompare(b.name, "sv"));
    const out = {};
    s.forEach((m, i) => {
      out[m.id] = i > 0 && s[i - 1][k] === m[k] ? out[s[i - 1].id] : i + 1;
    });
    return out;
  };
  const now = rank(rows, "t"),
    before = rank(rows, "tp");
  rows.forEach((m) => {
    m.rank = now[m.id];
    m.move = prev === undefined ? 0 : before[m.id] - now[m.id];
  });
  rows.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, "sv"));
  return { rows, rs, cur, prev };
}
function leagueTable(code, top, corner) {
  const st = standings(code),
    { cur } = st;
  let rows = st.rows;
  const byWk = !top && cur !== undefined && lgSort === "w",
    wp = (m) => ptsOf(m, cur);
  if (byWk) rows = rows.slice().sort((a, b) => (wp(b) ?? -1e9) - (wp(a) ?? -1e9) || a.rank - b.rank);
  if (top) {
    const me = rows.find((m) => m.id === cloud.uid);
    rows = rows.slice(0, top);
    if (me && !rows.includes(me)) rows = rows.concat([me]);
  } else if (code === "GLOBAL") {
    if (!leagueRows.GLOBAL) return DX ? dxSkel(5) : `<p class="note">Laddar topplistan…</p>`;
    if (cur === undefined || !rows.length)
      return `<p class="note" style="margin:6px 0 0">Alla som spelar är med. Tabellen fylls när ${rdThe(D.rounds[LIVE])} låses ${lockText(LIVE)}.</p>`;
    const me = rows.find((m) => m.id === cloud.uid);
    rows = rows.slice(0, 20);
    if (me && !rows.includes(me)) rows = rows.concat([me]);
  }
  if (!rows.length) return DX ? dxSkel(4) : `<p class="note">Laddar medlemmar…</p>`;
  /* before the first week the table looks the same, everyone on 0. A manager's squad can always be opened, but it shows
     only squads from weeks that have locked, never changes made for the coming week */
  const open = cur !== undefined;
  /* placing overall, and in the week in brackets; the week's points, then the total */
  const live = open && !isFinal(cur),
    wk = st.rows.filter((m) => ptsOf(m, cur) !== null).sort((a, b) => ptsOf(b, cur) - ptsOf(a, cur)),
    wrank = {};
  wk.forEach((m, k) => {
    wrank[m.id] = k > 0 && ptsOf(wk[k - 1], cur) === ptsOf(m, cur) ? wrank[wk[k - 1].id] : k + 1;
  });
  const sortBtn =
    !top && open && code !== "GLOBAL"
      ? `<div class="lgt-sort" role="group" aria-label="Sortera"><button class="${byWk ? "" : "on"}" data-lgsort="t" aria-pressed="${!byWk}">Totalt</button><button class="${byWk ? "on" : ""}" data-lgsort="w" aria-pressed="${byWk}">Vecka</button></div>`
      : "";
  const head = sortBtn || corner ? `<div class="lgt-top">${corner || "<span></span>"}${sortBtn || ""}</div>` : "";
  return `${head}<div class="lgl ${byWk ? "bywk" : ""}" role="table" aria-label="Tabell" style="--plw:${plW(rows.map((m) => [byWk ? wrank[m.id] || "–" : m.rank]))}px">
   <div class="lgl-h" role="row"><span role="columnheader"><span aria-label="Placering">#</span></span><span role="columnheader">Lag</span><span role="columnheader">Vecka${live ? ' <i class="lgl-live" title="Live"></i>' : ""}</span><span role="columnheader">Total</span></div>
   ${rows
     .map(
       (
         m,
         k,
       ) => `${code === "GLOBAL" && k === 20 ? '<div class="lgl-gap" aria-hidden="true">⋯</div>' : ""}<div class="lgl-r ${m.id === cloud.uid ? "in" : ""}" role="row" style="--i:${k}" data-mgr="${esc(code)}|${esc(m.id)}" tabindex="0">
     <span class="pl" role="cell">${byWk ? wrank[m.id] || "–" : m.rank}${byWk ? "" : m.move > 0 ? `<i class="mv up" title="Upp ${m.move} plats${m.move > 1 ? "er" : ""}" aria-label="upp ${m.move}">▲</i>` : m.move < 0 ? `<i class="mv dn" title="Ner ${-m.move} plats${m.move < -1 ? "er" : ""}" aria-label="ner ${-m.move}">▼</i>` : ""}</span>
     <span class="tm" role="cell">${mgrDot(m)}<span><b class="nmb"><span class="nmt">${esc(m.name)}</span>${featTag(m.id)}</b>${m.team && m.mgr !== m.name ? `<span class="sub">${esc(m.mgr)}</span>` : m.id === cloud.uid ? '<span class="sub">du</span>' : ""}</span></span>
     <span class="n" role="cell">${open && ptsOf(m, cur) !== null ? fp(ptsOf(m, cur)) + "p" : "–"}</span><span class="n" role="cell"><b>${fp(m.t)}p</b></span></div>`,
     )
     .join("")}
  </div>`;
}
/* sharing a league: its code and invite link, to copy or send */
function shareSheet(code) {
  const u = inviteUrl(code);
  const CP =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/></svg>',
    OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    SH =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M8 11H6.5A2.5 2.5 0 0 0 4 13.5v5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-5a2.5 2.5 0 0 0-2.5-2.5H16"/></svg>';
  const cc = copied === "code:" + code,
    cl = copied === code;
  showSheet(
    "share|" + code,
    "Bjud in till " + lgName(code),
    `<div class="shr">
    <div class="hd"><div class="shr-t"><h2 style="margin:0">${esc(lgName(code))}</h2>${navigator.share ? `<button class="shr-ic" data-share="${esc(code)}" aria-label="Dela">${SH}</button>` : ""}</div><button class="btn" data-close="1">Stäng</button></div>
    <span class="eyebrow">Kod</span><div class="shr-row"><div class="shr-code">${esc(code)}</div><button class="shr-ic ${cc ? "ok" : ""}" data-copycode="${esc(code)}" aria-label="${cc ? "Koden kopierad" : "Kopiera kod"}">${cc ? OK : CP}</button></div>
    <span class="eyebrow">Länk</span><div class="shr-row"><div class="shr-link">${esc(u)}</div><button class="shr-ic ${cl ? "ok" : ""}" data-copy="${esc(code)}" aria-label="${cl ? "Länken kopierad" : "Kopiera länk"}">${cl ? OK : CP}</button></div>
  </div>`,
  );
}
function leagueDetail(code) {
  const st = standings(code);
  const head = `<div class="lghead"><button class="btn quiet" data-lgback="1">← Alla ligor</button>
   <div class="lgtitle"><h2 style="margin:0">${code === "GLOBAL" && lgSort === "w" ? "Veckans manager" : esc(lgName(code))}</h2>${myOwn[code] ? `<span class="host">Du är värd</span>` : ""}</div>
   ${code === "DEMO" ? `<p class="note" style="margin:6px 0 0"><span class="host">Admin</span> Påhittade managers med riktiga resultat från ${dshort(D.rounds[demoRs[0]].start)} till ${dshort(D.rounds[demoRs[demoRs.length - 1]].end)}. Syns bara för dig och sparas inte.</p>` : code === "GLOBAL" ? `${!DX && (leagueRows.GLOBAL || []).length ? `<p class="note" style="margin:6px 0 0">${leagueRows.GLOBAL.length} spelare</p>` : ""}` : ""}
   ${dbOk && !myTeam ? `<div class="nudge"><span><b>Ge ditt lag ett namn</b></span><button class="btn on" data-tab="profile" data-focus="teamName">Namnge ditt lag</button></div>` : ""}
</div>`;
  const priv = code !== "GLOBAL" && code !== "DEMO";
  const share = priv ? `<button class="btn on lgt-share" data-sharesheet="${esc(code)}">Dela ligan</button>` : "";
  const foot = priv
    ? `<div class="lg-foot2"><span></span><button class="btn danger" data-leave="${esc(code)}">Lämna ligan</button></div>`
    : "";
  return head + `<div class="card">${leagueTable(code, 0, share)}</div>` + foot;
}
/* a league-mate's team, shown the way your own is under Omgångar: the board with the score, the week's lineup and the
   arrows through the rounds; below it who came in and went out, and how they did against you */
let mgrOpen = null;
