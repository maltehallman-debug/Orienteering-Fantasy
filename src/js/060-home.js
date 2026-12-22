/* ---- Hem: the start page ---- */
/* news on the start page, newest first. Add a line here to post something new. */
const NEWS = [
  [
    "2026-12-10",
    "Testa demot",
    "Se hur en livevecka ser ut, med ett påhittat lag och en påhittad liga. Inget sparas. [Öppna demot](/?demo=live)",
  ],
  [
    "2026-11-02",
    "Betan är igång",
    "Den slutna betan har börjat. Välj tio löpare, dubbla ditt A-lag och se hur de står sig när helgens resultat kommer in.",
    "img/hem-kontroll",
  ],
  [
    "2026-11-02",
    "Medaljer på profilen",
    "Alla betatestare har fått betamedaljen. Välj under Profil → Medaljer om den ska synas bredvid ditt namn i ligorna.",
  ],
  [
    "2026-11-02",
    "Bjud in en kompis",
    "Spelet är i sluten beta. Vill du att någon ska vara med? Hör av dig så skickar vi en inbjudningskod.",
  ],
  ["2026-11-01", "SM-finalerna räknas", "A- och B-finaler från SM räknas nu som ett lopp, med B-finalen placerad efter A-finalen."],
];
/* news: kept in the database so admins can publish from the site; the list above is only the fallback until it loads */
let newsDb = null,
  newsF = { title: "", body: "", day: "" },
  newsBusy = false,
  newsMsg = "";
/* a news text can end with a button: [Öppna demot](/?demo=live). Only links within the site are turned into buttons */
const NEWS_BTN = /\[([^\]\n]{1,40})\]\((\/[^\s)]*)\)/g;
const newsBody = (x) => {
  const btns = [];
  const t = String(x || "")
    .replace(NEWS_BTN, (m, l, u) => {
      btns.push(`<a class="btn on hm-nbtn" href="${esc(u)}">${esc(l)} →</a>`);
      return "";
    })
    .trim();
  return `${t ? `<p>${esc(t)}</p>` : ""}${btns.join("")}`;
};
const newsAllDays = () => (newsDb ? newsDb.map((n) => [n.day, n.title, n.body, null, n.id]) : NEWS);
/* in the demo the invitation to try the demo is left out */
const newsList = () => (DX ? newsAllDays().filter((n) => !/demo=live/.test(n[2] || "")) : newsAllDays());
async function loadNews() {
  if (!cloud.sb) return;
  try {
    const q = await cloud.sb
      .from("news")
      .select("id,day,title,body")
      .order("day", { ascending: false })
      .order("id", { ascending: false })
      .limit(30);
    if (!q.error) {
      newsDb = q.data || [];
      if (tab === "home" || tab === "profile") render();
    }
  } catch (e) {}
}
async function publishNews() {
  if (newsBusy) return;
  const f = { title: newsF.title.trim(), body: newsF.body.trim(), day: newsF.day || D.asof || new Date().toISOString().slice(0, 10) };
  if (f.title.length < 2) {
    newsMsg = "Skriv en rubrik.";
    render();
    return;
  }
  newsBusy = true;
  newsMsg = "Publicerar…";
  render();
  const q = await cloud.sb.from("news").insert(f);
  newsBusy = false;
  if (q.error) {
    newsMsg = "Kunde inte publicera. Försök igen.";
  } else {
    newsF = { title: "", body: "", day: "" };
    newsMsg = "Publicerad. Den syns på startsidan direkt.";
    await loadNews();
  }
  render();
}
async function deleteNews(id) {
  const q = await cloud.sb.from("news").delete().eq("id", id);
  newsMsg = q.error ? "Kunde inte ta bort nyheten." : "Nyheten är borttagen.";
  await loadNews();
  render();
}
function adminNewsCard() {
  const today = new Date().toISOString().slice(0, 10);
  return `<div class="card admin"><h3>Admin · nyheter</h3>
   <p class="note" style="margin:0 0 12px">Publiceras direkt på startsidan för alla. Ingen datauppdatering behövs.</p>
   <div class="field"><label for="nwTitle">Rubrik</label><input class="name" id="nwTitle" maxlength="80" value="${esc(newsF.title)}" autocomplete="off"></div>
   <div class="field"><label for="nwBody">Text</label><textarea class="name" id="nwBody" maxlength="600" rows="3">${esc(newsF.body)}</textarea><span class="note" style="font-size:13px">Knapp sist i texten: [Öppna demot](/?demo=live)</span></div>
   <div class="field"><label for="nwDay">Datum</label><input class="name" type="date" id="nwDay" value="${esc(newsF.day || today)}"></div>
   <div class="row" style="margin-top:8px"><button class="btn on" id="nwSend" ${newsBusy ? "disabled" : ""}>Publicera</button>${newsMsg ? `<span class="note">${esc(newsMsg)}</span>` : ""}</div>
   <h4>Publicerade</h4><div class="adm-list">${(newsDb || []).map((n) => `<div class="adm-row"><div><b>${esc(n.title)}</b> <span class="sub">${esc(dshort(n.day))}</span></div><button class="btn quiet" data-newsdel="${n.id}">Ta bort</button></div>`).join("") || '<p class="note">Inga nyheter än.</p>'}</div></div>`;
}
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "nwTitle") newsF.title = t.value;
  else if (t.id === "nwBody") newsF.body = t.value;
  else if (t.id === "nwDay") newsF.day = t.value;
});
document.addEventListener("click", (e) => {
  const t = e.target.closest("#nwSend,[data-newsdel]");
  if (!t || !adminOn()) return;
  if (t.id === "nwSend") publishNews();
  else deleteNews(+t.dataset.newsdel);
});
/* the latest game week with any results */
/* only rounds of this season: the beta round and the weeks before the premiere do not show */
function lastScoredRound() {
  for (let r = E.R - 1; r >= LIVE; r--) {
    let any = false;
    for (let i = 0; i < E.N && !any; i++) if (E.starts[r][i]) any = true;
    if (any) return r;
  }
  return -1;
}
function seasonTop(k) {
  const last = lastScoredRound();
  if (last < LIVE) return [];
  const tot = new Float64Array(E.N);
  for (let r = LIVE; r <= last; r++) for (let i = 0; i < E.N; i++) tot[i] += E.pts[r][i];
  const a = [];
  for (let i = 0; i < E.N; i++) if (tot[i] > 0) a.push([i, tot[i]]);
  return a.sort((x, y) => y[1] - x[1]).slice(0, k);
}
function topList(L, empty) {
  return L.length
    ? `<ol class="hm-top">${L.map(([i, p], k) => `<li><span class="hm-n">${k + 1}</span>${avatar(i, "sm")}<span class="hm-who"><button class="who" data-prof="${i}">${esc(nameOf(i))}</button><span class="sub">${esc(clubOf(i))} · ${esc(D.runners[i].k || "")}</span></span><b class="hm-p">${fp(p)}<small>p</small></b></li>`).join("")}</ol>`
    : `<p class="note" style="margin:0">${empty}</p>`;
}
function nextPlayed(r) {
  for (let q = r + 1; q < D.rounds.length; q++) {
    const x = D.rounds[q];
    if (!x.skip && !x.wait) return q;
  }
  return -1;
}
/* the home page for visitors who are not signed in: every part of the game, shown with real runners. Headlines only,
   each with a live example from the game; the examples in a row are about the same height, so no card has a hole in it */
/* the welcome (map theme): what the game is in three steps, drawn as a course from the start to the finish */
function ghHow() {
  const mark = [
      '<path d="M22 7 37 33H7z"/>',
      '<circle cx="22" cy="22" r="15"/>',
      '<circle cx="22" cy="22" r="16"/><circle cx="22" cy="22" r="10"/>',
    ],
    li = (k, h, t) =>
      `<li style="--k:${k}"><svg viewBox="0 0 44 44" aria-hidden="true">${mark[k]}</svg><div><h3>${h}</h3><p>${t}</p></div></li>`;
  return `<section class="gh-how" aria-labelledby="howT"><h2 id="howT">Så funkar det</h2><ol>
   ${li(0, "Välj ditt lag", `Tio löpare för ${fm(D.budget)}. Favoriter, klubbkompisar eller rena chansningar.`)}
   ${li(1, "Följ loppen", "Dina löpare tävlar på riktigt. Går det bra för dem får du poäng.")}
   ${li(2, "Utmana dina vänner", "Starta en liga och se vem som leder när helgen är slut.")}
  </ol></section>`;
}
/* one line under the greeting: how it stands for you right now */
function hmLead(n) {
  const l = liveNow();
  if (l) return `Ditt lag är igång och har <b>${fp(l.tot)}p</b> hittills.`;
  if (!n) return `Kul att du är här. Börja med att välja dina tio löpare.`;
  if (n < D.squad) return `Du har ${n} av ${D.squad} löpare. Fyll på innan laget låses.`;
  return "Ditt lag är klart. Nu väntar vi på nästa lopp.";
}
function guestHome() {
  const r = pr(),
    q = R(),
    last = lastScoredRound(),
    yr = seasonTop(5);
  /* before the season's first points: the latest round that has any (the beta round), so the examples are real results */
  let lastAny = last;
  if (lastAny < 0)
    for (let x = Math.min(E.R, D.rounds.length) - 1; x >= 0 && lastAny < 0; x--) {
      for (let i = 0; i < E.N; i++)
        if (E.starts[x] && E.starts[x][i]) {
          lastAny = x;
          break;
        }
    }
  const wk = lastAny >= 0 ? E.roundBest(lastAny, 5) : [],
    wkT = last >= 0 || lastAny < 0 ? "Veckans högsta poäng" : `Högsta poäng, ${rdThe(D.rounds[lastAny])}`;
  const paid = [...Array(E.N).keys()].filter((i) => D.runners[i].p);
  const tot = (i) => E.stats(i, r, LIVE).total || 0,
    top = paid.slice().sort((a, b) => E.price(b, r) - E.price(a, r) || tot(b) - tot(a) || a - b),
    seen = {},
    stars = [];
  for (const i of top) {
    const c = D.runners[i].c;
    if (seen[c]) continue;
    seen[c] = 1;
    stars.push(i);
    if (stars.length === 3) break;
  }
  const cards = stars.map((i, k) => {
    const st = E.stats(i, r, LIVE),
      bo = k === 1,
      m = bo ? 4 : 2;
    return {
      i,
      m,
      boost: bo,
      boostX: 2,
      tier: TIERS[tierOf(i, r)][0],
      cls: D.runners[i].k,
      r,
      club: clubOf(i),
      name: surname(nameOf(i)),
      full: nameOf(i),
      pts: st.perWeek ? fp(st.perWeek * m) : "×" + m,
      price: fm(E.price(i, r)),
      avg: fp(st.perWeek),
    };
  });
  const risers =
    r > LIVE
      ? paid
          .map((i) => [i, E.price(i, r) - E.price(i, r - 1)])
          .filter((x) => x[1] > 0)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
      : [];
  let qe = null;
  for (let x = q; x < Math.min(E.R, q + 16) && qe == null; x++) if (top.some((i) => entOf(i, x).length)) qe = x;
  const ents = qe != null ? top.filter((i) => entOf(i, qe).length) : [];
  const liveRows = wk.slice(0, 3);
  const row = (i, right) =>
    `<li>${avatar(i, "sm")}<span class="hm-who"><button class="who" data-prof="${i}">${esc(nameOf(i))}</button><span class="sub">${esc(clubOf(i))} · ${esc(D.runners[i].k || "")}</span></span>${right}</li>`;
  const feat = (n, h, demo) =>
    `<article class="gh-f" style="--i:${n}"><span class="gh-n">${String(n).padStart(2, "0")}</span><h3>${h}</h3><div class="gh-demo">${demo}</div></article>`;
  const up = (t, go) => `<button class="btn ${go ? "go" : ""}" data-tab="profile" data-authmode="up">${t}</button>`,
    inB = `<button class="btn" data-tab="profile" data-authmode="in">Logga in</button>`;
  const ld = D.launch && D.launch.dates && D.launch.dates[0],
    pre = ld && TODAY < ld;
  const w = (t, i0) =>
    t
      .split(" ")
      .map((x, k) => `<span class="w" style="--i:${i0 + k}">${esc(x)}</span>`)
      .join(" ");
  /* the week: Monday to Sunday, the days with races in yellow and the lock on its evening */
  const wq = DX && D.rounds[LIVE + 1] && !D.rounds[LIVE + 1].skip ? LIVE + 1 : q,
    wd = D.rounds[wq];
  const lockD = wd && wd.lock ? String(wd.lock).slice(0, 10) : "",
    raceD = new Set(wd ? sched(wq).map((u) => u.date) : []);
  const days = wd
    ? [...Array(7).keys()].map((k) => {
        const d = new Date(wd.start + "T12:00:00");
        d.setDate(d.getDate() + k);
        return d.toLocaleDateString("sv-SE");
      })
    : [];
  const week = `<button class="gh-wk" data-week="${wq}" aria-label="Veckokalender">${days.map((d, k) => `<span class="${raceD.has(d) ? "race" : ""} ${d === lockD ? "lock" : ""}"><i>${["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"][k]}</i><b>${+d.slice(8)}</b></span>`).join("")}</button>`;
  const stack = `<div class="gh-stack">${top
    .slice(0, D.squad)
    .map((i) => avatar(i, "sm"))
    .join("")}</div>`;
  const lists = [[wkT, wk, "Inga resultat än den här veckan."]].concat(
    yr.length && JSON.stringify(wk) !== JSON.stringify(yr) ? [["Årets högsta poäng", yr, ""]] : [],
  );
  return `<div class="intro gh-intro"><div class="gh-ht">${pre ? `<span class="gh-eb">Premiär ${esc(launchDates())}</span>` : ""}${MAP ? `<p class="gh-hi">Välkommen till Fantasy Orientering</p>` : ""}
   <h1>${w("Ditt lag.", 0)}<br>${w("Riktiga lopp.", 2)}<br><em>${w("Varje helg.", 4)}</em></h1>${MAP ? `<p class="gh-lead">Välj tio orienterare och samla poäng när de tävlar på riktigt. Det är gratis att vara med.</p>` : ""}
   <div class="row gh-cta">${up("Skapa konto", 1)}${inB}</div></div>
   ${cards.length ? `<div class="gh-hc"><div class="lineup gh-lineup">${cards.map((c, k) => `<div class="lu-col" style="--c:${k};--d:${[10, 18, 13][k]}">${fifaCard(c, k)}</div>`).join("")}</div></div>` : ""}</div>
  <section class="gh-stats" aria-label="Spelet i siffror"><div style="--c:0"><b data-ghn="${E.N}">${E.N.toLocaleString("sv-SE")}</b><span>löpare</span></div><div style="--c:1"><b data-ghn="${D.budget}" data-f="m">${fm(D.budget)}</b><span>budget</span></div><div style="--c:2"><b data-ghn="${D.squad}">${D.squad}</b><span>i truppen</span></div><div style="--c:3"><b>0 kr</b><span>helt gratis</span></div></section>
  ${MAP ? ghHow() : ""}<section class="gh-grid" aria-label="Allt i spelet">
   ${feat(1, "Tio löpare för " + fm(D.budget), `${DX ? DX_ILL.bank : stack + `<div class="gh-pills"><span>max ${D.clubMax} per klubb</span><span>D och H 16–21</span></div>`}`)}
   ${feat(2, "Dina fem bästa får dubbla poäng", `${DX ? DX_ILL.teams : ""}<div class="gh-ab"><div class="a"><b>A</b><span>×2</span></div><div class="b"><b>B</b><span>×1</span></div></div>`)}
   ${feat(3, "Ett drag som vänder veckan", `${DX ? DX_ILL.boost : ""}<div class="gh-mv"><span class="y"><i>${BOLT}</i><b>Boost${DX ? "" : " ×4"}</b></span>${E.CHIPS.map((c) => `<span><i>${chipSvg(c)}</i><b>${CHIPSHORT[c]}</b></span>`).join("")}</div>`)}
   ${feat(4, "Poäng medan loppen pågår", liveRows.length ? `<ol class="hm-top gh-live">${liveRows.map(([i, pp]) => row(i, `<b class="gh-plus">+<span data-ghn="${Math.round(pp)}" data-f="p">${fp(pp)}</span></b>`)).join("")}</ol>` : `<div class="gh-ent">Poängen kommer in lopp för lopp</div>`)}
   ${feat(
     5,
     "Se vem som springer",
     ents.length
       ? `<ol class="hm-top gh-live">${ents
           .slice(0, 3)
           .map((i) => row(i, `<span class="entered gh-ck" aria-label="Anmäld">✓</span>`))
           .join("")}</ol>`
       : `${DX ? DX_ILL.entries : ""}<div class="gh-ent"><span class="entered" aria-hidden="true">✓</span><span>Anmälda löpare markeras i listan</span></div>`,
   )}
   ${feat(6, "Slå klubbkompisarna", `${DX ? DX_ILL.podium : ""}<div class="gh-lg"><div><span>1</span><b>Ditt lag</b><i>212p</i></div><div><span>2</span><b>Klubbkompisen</b><i>198p</i></div><div><span>3</span><b>Tränaren</b><i>187p</i></div></div>`)}
   ${feat(7, "Formen styr priset", risers.length ? `<ol class="hm-top gh-live">${risers.map(([i, d]) => row(i, `<b class="gh-up">▲ ${fmFull(d)}</b>`)).join("")}</ol>` : `${DX ? DX_ILL.form : ""}<div class="gh-pills gh-tiers"><span class="g">Guld</span><span class="s">Silver</span><span class="b">Brons</span></div>`)}
   ${feat(8, "Allt om varje löpare", stars[0] != null ? `${DX ? dxSpark(stars[0], r) : ""}<button class="gh-pf" data-prof="${stars[0]}">${avatar(stars[0], "sm")}<span><b>${esc(nameOf(stars[0]))}</b><i>${esc(clubOf(stars[0]))}</i></span><em>${fm(E.price(stars[0], r))}</em></button>` : "")}
   ${feat(9, "En omgång i veckan", DX ? week + dxWeekKey(days, lockD, raceD) : week)}
  </section>
  <section class="gh-fin${lists.length > 1 ? " three" : ""}" aria-label="Topplistor">
   ${lists.map(([h, L, e]) => `<div class="hm-card"><h3>${h}</h3>${topList(L, e)}</div>`).join("")}
   <div class="gh-end"><h3>${pre ? "Var med från start" : "Var med i år"}</h3><div class="hm-cta">${up("Skapa konto", 1)}${inB}</div></div>
  </section>`;
}
function homeView() {
  if (!inUI()) return guestHome();
  const r = R(),
    last = lastScoredRound(),
    wk = last >= 0 ? E.roundBest(last, 5) : [],
    yr = seasonTop(5);
  if (cloud.uid && !leagueRows.GLOBAL && !homeView.asked) {
    homeView.asked = true;
    fetchGlobal().then(() => {
      if (tab === "home") render();
    });
  }
  const st = leagueRows.GLOBAL && leagueRows.GLOBAL.length ? standings("GLOBAL") : null,
    top = st
      ? (() => {
          const all = st.rows.slice().sort((a, b) => a.rank - b.rank),
            t = all.slice(0, 5),
            me = all.find((m) => m.id === cloud.uid);
          return me && !t.includes(me) ? t.concat([me]) : t;
        })()
      : [];

  const first = (mgrName || "").trim().split(/\s+/)[0],
    rd = D.rounds[r],
    n = plan.squad.length;

  return `<section class="hm-hero" aria-labelledby="hmT">${MAP ? "" : `<picture class="hm-img"><source media="(min-width:700px)" srcset="img/hem-kontroll-2000.jpg"><img src="img/hem-kontroll-1100.jpg" alt="" decoding="async" fetchpriority="high"></picture>`}
   <div class="hm-txt"><span class="hm-k">${done() || rd.skip ? "Säsong 2027" : esc(rdName(rd)) + " · " + esc(dshort(rd.start)) + " – " + esc(dshort(rd.end))}</span><h2 id="hmT">${DX && first === "Du" ? hiWord() + "!" : first ? hiWord() + " " + esc(first) + "!" : "Välkommen!"}</h2>${MAP ? `<p class="hm-lead">${hmLead(n)}</p>` : ""}
    <div class="hm-cta">${inUI() ? `<button class="btn on" data-tab="team">${n < D.squad ? (rd.skip ? "Förbered din trupp" : "Välj din trupp") : "Till ditt lag"}</button><button class="btn" data-tab="rounds">Dina poäng</button>` : `<button class="btn on" data-tab="profile" data-authmode="in">Logga in</button><button class="btn" data-tab="profile" data-authmode="up">Skapa konto</button>`}</div></div></section>
  ${liveCard()}${recapCard()}
  <div class="card hm-news"><h3>Nyheter</h3>${newsList()
    .slice(0, newsAll ? 8 : 3)
    .map(([d, t, x]) => `<div class="hm-ni"><span class="hm-d">${dshort(d)}</span><div><b>${esc(t)}</b>${newsBody(x)}</div></div>`)
    .join(
      "",
    )}${newsList().length > 3 ? `<button class="btn more" data-newsall="1">${newsAll ? "Visa färre" : "Fler nyheter →"}</button>` : ""}</div>
  ${rivalCard()}
  <div class="card hm-lg"><div class="ev" style="border:0;padding:0 0 10px;align-items:center"><div><h3 style="margin:0">Årets manager</h3></div><button class="btn more" data-lgopen="GLOBAL">Hela tabellen →</button></div>
   ${top.length ? `<div class="lgl" role="table" aria-label="Årets manager, topp 5">${top.map((m, k) => `<div class="lgl-r ${m.id === cloud.uid ? "in" : ""}" role="row" style="--i:${k}" data-mgr="GLOBAL|${esc(m.id)}" tabindex="0"><span class="pl" role="cell">${m.rank}</span><span class="tm" role="cell">${mgrDot(m)}<span><b class="nmb"><span class="nmt">${esc(m.name)}</span>${featTag(m.id)}</b>${m.team && m.mgr !== m.name ? `<span class="sub">${esc(m.mgr)}</span>` : m.id === cloud.uid ? '<span class="sub">du</span>' : ""}</span></span><span class="n" role="cell"><b>${fp(m.t)}p</b></span></div>`).join("")}</div>` : `<p class="note" style="margin:0">Tabellen fylls på när den första omgången är spelad.</p>`}</div>
  <section class="hm-rail" aria-label="Topplistor">
   <div class="hm-card">${MAP ? "" : `<span class="eyebrow">${last >= 0 ? esc(rdName(D.rounds[last])) : "Veckans poäng"}</span>`}<h3>Veckans högsta poäng</h3>${topList(wk, "Inga resultat än den här veckan.")}</div>
   <div class="hm-card"><h3>Årets högsta poäng</h3>${topList(yr, "Säsongens första poäng kommer efter första spelveckan.")}</div>
  ${(() => {
    const d = ownData();
    if (!d || d.n < 3) return "";
    const top = (arr, n) =>
      Array.from(arr, (v, i) => [i, v])
        .filter((x) => x[1] > 0)
        .sort((a, b) => b[1] - a[1] || a[0] - b[0])
        .slice(0, n);
    const li = (L) =>
      `<ol class="hm-top">${L.map(([i, v], k) => `<li><span class="hm-n">${k + 1}</span>${avatar(i, "sm")}<span class="hm-who"><button class="who" data-prof="${i}">${esc(nameOf(i))}</button><span class="sub">${esc(clubOf(i))} · ${esc(D.runners[i].k || "")}</span></span><b class="hm-p">${Math.round((100 * v) / d.n)}<small>%</small></b></li>`).join("")}</ol>`;
    return `<div class="hm-card"><span class="eyebrow">${esc(rdName(D.rounds[d.r]))} · ${d.n} lag</span><h3>Mest valda löpare</h3>${li(top(d.own, 5))}</div>
      <div class="hm-card"><span class="eyebrow">${esc(rdName(D.rounds[d.r]))} · ${d.n} lag</span><h3>Mest boostade</h3>${li(top(d.boost, 5))}</div>`;
  })()}
  </section><div class="hm-dots" aria-hidden="true"></div>
`;
}
let newsAll = false;
