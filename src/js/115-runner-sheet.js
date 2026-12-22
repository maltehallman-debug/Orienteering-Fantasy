/* cards glide from where they were to where they are now (swaps between A and B, adds, removals) */
let flipFrom = null;
function flipCapture() {
  if (RM || flipSkip || tab !== "team") return;
  flipFrom = new Map();
  document.querySelectorAll("#view [data-card]").forEach((el) => flipFrom.set(el.dataset.card, el.getBoundingClientRect()));
}
function flip() {
  const from = flipFrom;
  flipFrom = null;
  if (!from || RM) return;
  document.querySelectorAll("#view [data-card]").forEach((el) => {
    const a = from.get(el.dataset.card);
    if (!a) return;
    const b = el.getBoundingClientRect(),
      dx = a.left - b.left,
      dy = a.top - b.top;
    if (Math.abs(dx) + Math.abs(dy) < 2) return;
    el.animate(
      [
        { transform: `translate(${dx}px,${dy}px) scale(1.04)`, zIndex: 5 },
        { transform: "none", zIndex: 5 },
      ],
      { duration: 750, easing: "cubic-bezier(.16,1,.3,1)" },
    );
  });
}
let profileOpen = null;
/* the runner profile's look: one of four designs (?pv=1-4 to try the others) */
const PV = (() => {
  const m = location.search.match(/[?&]pv=([1-5])/);
  return m ? +m[1] : 5;
})();
function profile(i) {
  profileOpen = i;
  const ru = D.runners[i],
    vis = E.visible(i, R(), LIVE),
    s = E.stats(i, R(), LIVE),
    wk = E.weeks(i, R(), LIVE).filter((x) => !D.rounds[x.round].skip),
    first = wk.findIndex((x) => x.races),
    shownW = first < 0 ? [] : wk.slice(first);
  const r = pr(),
    p = ru.p ? E.price(i, r) : 0,
    dp = ru.p && r > LIVE ? p - E.price(i, r - 1) : 0,
    tier = TIERS[tierOf(i)],
    k = idle(i);
  const own = (() => {
    const d = ownData();
    return d && d.n ? Math.round((100 * d.own[i]) / d.n) : null;
  })();
  const ent = (() => {
    if (!Object.keys(ENT).length) return null;
    const q = R();
    return q < E.R ? entOf(i, q) : [];
  })();
  /* points per game week as bars, weeks without a race as a flat mark */
  const bars = shownW.length
    ? (() => {
        const mx = Math.max(...shownW.map((x) => Math.abs(x.pts)), 10);
        return `<section class="rp-sec"><h3>Poäng per spelvecka</h3><div class="rp-bars" role="img" aria-label="Poäng per spelvecka">${shownW.map((x) => `<span title="${rdName(D.rounds[x.round])}: ${x.races ? fp(x.pts) + " poäng, " + x.races + " lopp" : "inget lopp"}"><b>${x.races ? fp(x.pts) : ""}</b><i class="${x.races ? (x.pts < 0 ? "neg" : "") : "none"}" style="height:${x.races ? Math.max(4, Math.round((Math.abs(x.pts) / mx) * 64)) : 3}px"></i><small>${rdNo(D.rounds[x.round])}</small></span>`).join("")}</div></section>`;
      })()
    : "";
  const ev2r = new Map();
  D.rounds.forEach((rd, q) => rd.ev.forEach((e) => ev2r.set(e, q)));
  const groups = [];
  vis
    .slice()
    .reverse()
    .forEach((h) => {
      const q = ev2r.has(h.ev) ? ev2r.get(h.ev) : -1;
      let g = groups[groups.length - 1];
      if (!g || g.q !== q) {
        g = { q, list: [] };
        groups.push(g);
      }
      g.list.push(h);
    });
  /* one race as a row of the site's top lists: the place on the left, the race and its details, the points right */
  const race = (h) => {
    const e = D.events[h.ev],
      m = e.name.match(/^(.*?)\s*\(([^()]+)\)\s*$/),
      nm = m ? m[1] : e.name,
      cl = m ? m[2] : "";
    const meta = [dshort(e.date), cl, h.kind ? "" : "av " + e.n, e.tier > 1 ? "×" + e.tier : "", h.kind ? "" : tm(h.t)]
      .filter(Boolean)
      .join(" · ");
    return `<li><span class="hm-n rp-plc">${h.kind ? `<em>${["", "DNF", "MP", "DSQ"][h.kind]}</em>` : h.rank}</span><span class="hm-who"><span class="who">${esc(nm)}</span><span class="sub">${esc(meta)}</span></span><b class="hm-p ${h.pts < 0 ? "rp-neg" : h.pts > 0 ? "rp-pos" : ""}">${sg(h.pts)}<small>p</small></b></li>`;
  };
  const races = groups.length
    ? groups
        .map((g) => {
          const tot = g.list.reduce((a, h) => a + h.pts, 0),
            rd = g.q < 0 ? null : D.rounds[g.q];
          return `<div class="rp-grp"><div class="rp-gh"><span class="eyebrow">${rd ? esc(rdName(rd)) + " · " + dshort(rd.start) + " – " + dshort(rd.end) : "Utanför spelveckorna"}</span><b class="${tot < 0 ? "rp-neg" : "rp-pos"}">${sg(tot)}<small>p</small></b></div><ol class="hm-top">${g.list.map(race).join("")}</ol></div>`;
        })
        .join("")
    : `<p class="note" style="margin:0">Inga lopp den här säsongen än. Säsongen startar med Sverigepremiären${D.launch && D.launch.dates ? " " + esc(launchDates()) : ""}.</p>`;
  const later = (ENT[i] || []).map((x) => D.upcoming[x]).filter(Boolean);
  const entCard =
    ent === null && !later.length
      ? ""
      : `<div class="hm-card rp-c"><span class="eyebrow">Anmälan</span><h3>${ent && ent.length ? "Anmäld den här spelveckan" : "Inte anmäld den här spelveckan"}</h3>
    ${(ent && ent.length ? ent : later).length ? `<ol class="hm-top">${(ent && ent.length ? ent : later).map((u) => `<li><span class="hm-n rp-ck" aria-hidden="true">✓</span><span class="hm-who"><span class="who">${esc(compName(u.name))}</span><span class="sub">${dayName(u.date)} ${dshort(u.date)}</span></span></li>`).join("")}</ol>` : `<p class="note" style="margin:0">${D.rounds[R()] ? esc(rdName(D.rounds[R()])) + " · " + dshort(D.rounds[R()].start) + " – " + dshort(D.rounds[R()].end) : ""}</p>`}</div>`;
  const inS = plan.squad.includes(i),
    why = inS ? "" : canAddReason(i);
  const best = shownW.some((x) => x.races) ? Math.max(...shownW.filter((x) => x.races).map((x) => x.pts)) : null;
  const facts = `<div class="facts rp-facts">
    <div><span>Poäng</span><b>${fp(s.total)}</b></div><div><span>Per vecka</span><b>${fp(s.weeks ? s.perWeek : 0)}</b></div><div><span>Form</span><b>${s.weeks ? fp(s.form) : "–"}</b></div>
    <div><span>Starter</span><b>${s.starts}</b></div><div><span>Klassbetyg</span><b>${classRating(i)}</b></div>${own !== null ? `<div><span>Ägs av</span><b>${own}%</b></div>` : `<div><span>Bästa vecka</span><b>${best === null ? "–" : fp(best)}</b></div>`}</div>`;
  /* the numbers as one table: a label on the left, the value on the right */
  const trow = (l, v, x) => `<div><dt>${l}</dt><dd>${v}${x || ""}</dd></div>`;
  const stats = `<div class="hm-card rp-c rp-tc"><h3>Statistik</h3><dl class="rp-tbl">
    ${trow("Poäng", fp(s.total))}${trow("Poäng per vecka", fp(s.weeks ? s.perWeek : 0))}${trow("Form", s.weeks ? fp(s.form) : "–")}
    ${trow("Bästa vecka", best === null ? "–" : fp(best))}${trow("Starter", s.starts)}${trow("Klassbetyg", classRating(i))}${own !== null ? trow("Ägs av", own + "%") : ""}</dl></div>`;
  const X = `<button class="rp-x" data-close="1" aria-label="Stäng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>`;
  const eb = `${tier[1]} · ${esc(ru.k)}`,
    idleTxt = k
      ? `<span class="rp-idle ${k === 2 ? "r" : "y"}">${k === 2 ? "Inget lopp på 10 veckor" : "Inget lopp på 2 veckor"}</span>`
      : "";
  const pill = `<span class="rp-pill"><b>${ru.p ? fm(p) : "–"}</b></span>${dp ? `<span class="rp-dl ${dp > 0 ? "up" : "dn"}">${dp > 0 ? "▲" : "▼"} ${fm(Math.abs(dp))} sedan förra veckan</span>` : ""}`;
  const v = PV;
  /* four ways to draw the top; everything below it is the same */
  const fcard = `<div class="rp-fc" role="button" tabindex="0" aria-label="Visa kortet större"><div class="rp-fl"><span class="lc-shd"></span><div class="lc ${MAP ? "pc " : ""}fifa-${tier[0]}">${
    MAP
      ? mapCard(i, { sub: [esc(ru.k)], pv: 1 })
      : `
    <span class="lc-rate"><b>${esc(ru.k)}</b></span><span class="lc-ph"><span class="avw">${avatar(i, "lg")}</span></span>
    <b class="lc-name">${esc(surname(nameOf(i)))}</b>
    <span class="lc-st"><span><b>${ru.p ? kSuf(fm(p)) : "–"}</b><i>Pris</i></span><span><b>${fp(s.weeks ? s.perWeek : 0)}</b><i>P / v</i></span></span>
    <span class="lc-club">${esc(clubOf(i))}</span>`
  }</div></div><i class="rp-gl"></i></div>`;
  const top =
    v === 5
      ? `<header class="rp-hd">${X}${fcard}<div class="rp-id"><span class="next-k">${eb}</span><h2>${esc(nameOf(i))}</h2><span class="rp-club">${esc(clubOf(i))}</span><div class="rp-bigp"><b>${ru.p ? fmFull(p) : "–"}</b>${dp ? `<span class="rp-dl ${dp > 0 ? "up" : "dn"}">${dp > 0 ? "▲" : "▼"} ${fmFull(Math.abs(dp))}</span>` : ""}</div>${MAP && !PHOTOS_OFF && !runnerPhoto(i) && !(phForm && phForm.i === i) ? `<button type="button" class="rp-addph${adSeek() ? " pulse" : ""}" data-phopen="${i}">${PH_CAM}Lägg till foto</button>` : ""}${idleTxt}</div></header>`
      : v === 1
        ? `<header class="rp-hd">${X}<div class="rp-hrow">${avatar(i, "lg")}<div class="rp-hid"><span class="hm-k">${eb}</span><h2>${esc(nameOf(i))}</h2><span class="rp-club">${esc(clubOf(i))}</span></div></div><div class="rp-prow">${pill}</div>${idleTxt}</header>`
        : v === 2
          ? `<header class="rp-hd">${X}<div class="rp-hrow">${avatar(i, "lg")}<div class="rp-hid"><span class="next-k">${eb}</span><h2>${esc(nameOf(i))}</h2><span class="rp-club">${esc(clubOf(i))}</span></div></div><div class="rp-prow">${pill}</div>${idleTxt}</header>`
          : v === 3
            ? `<header class="rp-hd">${X}<picture class="rp-img"><img src="img/lag-skog-1100.jpg" alt="" decoding="async"></picture><div class="rp-htx">${avatar(i, "lg")}<span class="hm-k">${eb}</span><h2>${esc(nameOf(i))}</h2><span class="rp-club">${esc(clubOf(i))}</span><div class="rp-prow">${pill}</div>${idleTxt}</div></header>`
            : `<header class="rp-hd">${X}<div class="hm-card rp-idc">${avatar(i, "lg")}<div class="rp-hid"><span class="eyebrow">${eb}</span><h2>${esc(nameOf(i))}</h2><span class="rp-club">${esc(clubOf(i))}</span>${idleTxt}</div><div class="rp-pr"><span class="rp-prv"><b>${ru.p ? fm(p) : "–"}</b></span>${dp ? `<span class="rp-dl ${dp > 0 ? "up" : "dn"}">${dp > 0 ? "▲" : "▼"} ${fm(Math.abs(dp))} sedan förra veckan</span>` : ""}</div></div></header>`;
  const opens = !document.querySelector(`#modal .sheet[data-key="prof|${i}"]`);
  showSheet(
    "prof|" + i,
    nameOf(i),
    `<div class="rp rp3 ${v === 5 ? "rp-v2 rp-v5" : "rp-v" + v} rp-tg-${tier[0]}">
   ${top}
   <div class="rp-body">
   ${entCard}
   ${v === 5 ? "" : facts}
   <div class="hm-card rp-c"><h3>Lopp</h3>${races}</div>
   ${DX ? dxPrice(i) : ""}
   ${bars && !(DX && (bars.match(/<small>/g) || []).length < 2) ? `<div class="hm-card rp-c"><h3>Poäng per spelvecka</h3>${bars.replace(/^<section class="rp-sec"><h3>[^<]*<\/h3>/, "").replace(/<\/section>$/, "")}</div>` : ""}
   ${v === 5 ? stats : ""}
   ${photoSection(i)}
   <p class="note rmline"><button type="button" class="linkish" data-rmfor="${i}">Be om att bli borttagen</button></p>
   </div>
   ${ru.p ? `<div class="rp-buy">${inS ? `<button class="rp-act sell" data-sell="${i}">Sälj <span>${fm(p)}</span></button>` : `<button class="rp-act" data-add="${i}" ${why ? "disabled" : ""}>Köp <span>${fm(p)}</span></button>${why ? `<p>${esc(why)}</p>` : ""}`}</div>` : ""}</div>`,
  );
  fitName();
  if (opens) flyIn(i);
  requestAnimationFrame(fitName);
  setTimeout(fitName, 450); /* again once the sheet has settled and the fonts are in */
}
/* the name on one line at its full size: if the whole name does not fit, only the surname */
function fitName() {
  const h = document.querySelector("#modal .rp-v5 .rp-id h2");
  if (!h) return;
  const full = h.dataset.full || (h.dataset.full = h.textContent);
  h.textContent = full;
  const rg = document.createRange();
  rg.selectNodeContents(h);
  const over = () => rg.getBoundingClientRect().width > h.getBoundingClientRect().width - 0.5;
  if (over()) {
    h.title = full;
    h.textContent = surname(full);
    rg.selectNodeContents(h);
    if (over()) h.textContent = full.trim().split(/\s+/).pop();
  } else h.removeAttribute("title");
}
addEventListener("resize", () => fitName(), { passive: true });
if (document.fonts) {
  document.fonts.ready.then(() => fitName());
  document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", () => fitName());
}
