/* search ignores case and accents (öberg finds Öberg, oberg too) and keeps exactly what was typed in the box */
const fold = (x) =>
  String(x)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
const HAY = D.runners.map((r) => fold(r.n + " " + r.c));
let qRaw = "",
  tierF = "",
  mkOpen = false,
  mkJust = false;
function marketRows() {
  const r = pr();
  let rows = [];
  const qq = fold(qRaw),
    terms = qq ? qq.split(" ") : [];
  for (let i = 0; i < E.N; i++) {
    if (!D.runners[i].p) continue;
    if (terms.length && !terms.every((t) => HAY[i].includes(t))) continue;
    if (tierF && TIERS[tierOf(i, r)][0] !== tierF) continue;
    if (clubF && clubOf(i) !== clubF) continue;
    if (clsF && !clsF.split(",").includes(D.runners[i].k)) continue;
    const s = E.stats(i, r, LIVE),
      p = E.price(i, r);
    if (afford && !plan.squad.includes(i) && E.bankAfter(state, [...plan.squad, i]) < 0) continue;
    if (entF && !entOf(i, R()).length) continue;
    rows.push({ i, s, p, d: r > 0 ? p - E.price(i, r - 1) : 0, n: nameOf(i), avg: s.perWeek });
  }
  const v = {
    price: (x) => x.p,
    form: (x) => x.s.form,
    total: (x) => x.s.total,
    avg: (x) => x.avg,
    starts: (x) => x.s.starts,
    name: (x) => x.n.toLowerCase(),
  }[curSort()];
  rows.sort((a, b) => {
    const x = v(a),
      y = v(b);
    return (x < y ? -1 : x > y ? 1 : 0) * sortDir || a.i - b.i;
  });
  return rows;
}
function marketBody(rows) {
  mRows = rows;
  if (rows.length) {
    [vA, vB] = vWin();
    return vHtml();
  }
  return `<tr><td colspan="10" class="note mk-none"><span>${entF && !(R() < E.R && D.runners.some((x, i) => entOf(i, R()).length)) ? "Ingen är anmäld den här spelveckan än." : "Inga löpare matchar. Rensa sökningen eller ett filter."}</span></td></tr>`;
}
/* the columns after the level. On a phone the one you sort by comes first: it is seen without scrolling sideways
   The price stands under the name, and has a column of its own only when it is what you sort by
   (mkCols is set with the head of the table, and the rows follow it) */
const MK_COL = {
  price: { td: (x) => `<td class="c-price">${fm(x.p)}</td>`, l: "Pris" },
  total: { td: (x) => `<td class="c-total">${fp(x.s.total)}</td>`, l: "Poäng" },
  starts: { td: (x) => `<td class="c-starts">${x.s.starts}</td>`, l: "Starter" },
  avg: { td: (x) => `<td class="c-avg">${x.s.weeks ? fp(x.avg) : "–"}</td>`, l: "P/vecka", t: "Snitt de senaste 5 tävlingsveckorna" },
  change: {
    td: (x) => `<td class="${x.d > 0 ? "up" : x.d < 0 ? "dn" : ""}">${x.d ? `<span class="mk-d">${fmd(x.d)}</span>` : "–"}</td>`,
    h: "<th>Ändring</th>",
  },
  form: { td: (x) => `<td class="c-form">${fp(x.s.form)}</td>`, l: "Form", t: "Snitt de senaste 3 tävlingsveckorna" },
  last: {
    td: (x) => `<td>${spark(x.i, pr())}</td>`,
    h: '<th title="Poäng de senaste 6 veckorna de tävlade"><span class="th-long">Senaste 6 tävlingsveckorna</span><span class="th-short">Senaste 6</span></th>',
  },
};
const MK_ORDER = Object.keys(MK_COL).filter((c) => c !== "price");
let mkCols = MK_ORDER;
/* how the list can be sorted, in the menu of the small pill under the search; a tap on a heading turns the order round */
const MK_SORTS = [
  ["total:-1", "Poäng"],
  ["price:-1", "Dyrast"],
  ["price:1", "Billigast"],
  ["form:-1", "Form"],
  ["avg:-1", "P/vecka"],
  ["starts:-1", "Starter"],
  ["name:1", "Namn"],
];
function rowHtml(x) {
  const inS = plan.squad.includes(x.i),
    why = inS ? "" : canAddReason(x.i);
  return `<tr class="tr-${TIERS[tierOf(x.i)][0]} ${inS ? "in" : ""} ${justAdded === x.i ? "pop" : ""}${revealIO ? (vSeen.has(x.i) ? " rv rv-in settled" : " rv") : ""}" data-v="${x.i}"><td><i class="glm" aria-hidden="true"></i><div class="who-wrap"><span class="avw">${avatar(x.i, "sm")}${idleTag(x.i)}</span><div><div class="nm"><button class="who" data-prof="${x.i}">${esc(x.n)}</button></div><div class="sub"><span class="mk-ps"><b class="mk-p">${fm(x.p)}</b> · </span>${D.runners[x.i].k}${(() => {
    const o = ownPct(x.i);
    return o ? ` · ägs av ${o}%` : "";
  })()}</div><div class="sub mk-club">${esc(clubOf(x.i))}</div></div></div></td><td>${tierTag(x.i)}</td>${mkCols.map((c) => MK_COL[c].td(x)).join("")}
   <td><span class="mk-act">${inS ? `<button class="btn" data-sell="${x.i}">${mkLbl("Sälj")}</button>` : `<button class="btn" data-add="${x.i}" ${why ? "disabled" : ""} title="${esc(why)}">${mkLbl("Köp")}</button>`}<span class="mk-mark">${entTag(x.i)}</span></span></td></tr>`;
}
/* the runner list is as long as all its runners, but only the rows near the screen are drawn, plus some above and
   below. Spacer rows keep the full height, so the page scrolls as if every row were there; the drawn rows follow the
   scroll. Rows are one height (names and clubs never wrap), measured from the drawn rows. */
let mRows = [],
  vA = 0,
  vB = 0,
  vH = 0,
  vHv = 0;
/* rows fade up as they scroll into view. The list is redrawn as you scroll, so it remembers which runners have
   already come in: those are drawn in place, and only the ones arriving at the edge of the screen fade up */
const vSeen = new Set();
let vFresh = true;
const moreBtn = () => "";
const VO = 12;
function vWin() {
  const t = document.getElementById("mrows"),
    h = vHv || vH || 62;
  let top = 0;
  if (t) {
    const r = t.getBoundingClientRect();
    top = Math.max(0, -r.top);
  }
  let a = Math.max(0, Math.floor(top / h) - VO);
  a -= a % 6;
  return [a, Math.min(mRows.length, a + Math.ceil(innerHeight / h) + 2 * VO + 6)];
}
const vSp = (n) =>
  n > 0 ? `<tr class="vsp" aria-hidden="true"><td colspan="10" style="height:${(n * (vH || 62)).toFixed(1)}px"></td></tr>` : "";
function vHtml() {
  return vSp(vA) + mRows.slice(vA, vB).map(rowHtml).join("") + vSp(mRows.length - vB);
}
/* scrolling: the rows that stay on screen are left alone (redrawing them made their photos blink on iPhone); only the
   rows that leave are taken out and the ones that arrive are put in, and the spacers take up the difference.
   Returns false when that doesn't fit (a jump past the whole window, a spacer appearing or going): then all is redrawn */
function vSlide(t, a, b) {
  const oa = vA,
    ob = vB,
    n = mRows.length;
  if (a >= ob || b <= oa) return false;
  const rows = [...t.children].filter((el) => el.dataset.v !== undefined);
  if (rows.length !== ob - oa) return false;
  const first = t.firstElementChild,
    last = t.lastElementChild,
    top = first && first.classList.contains("vsp") ? first : null,
    bot = last && last !== top && last.classList.contains("vsp") ? last : null;
  if (!!top !== oa > 0 || !!bot !== n - ob > 0 || !!top !== a > 0 || !!bot !== n - b > 0) return false;
  rows.forEach((el, k) => {
    const x = oa + k;
    if (x < a || x >= b) {
      if (revealIO) revealIO.unobserve(el);
      el.remove();
    }
  });
  const kept = [...t.children].filter((el) => el.dataset.v !== undefined),
    before = new Set(kept);
  if (a < oa) kept[0].insertAdjacentHTML("beforebegin", mRows.slice(a, oa).map(rowHtml).join(""));
  if (b > ob) kept[kept.length - 1].insertAdjacentHTML("afterend", mRows.slice(ob, b).map(rowHtml).join(""));
  if (top) top.firstElementChild.style.height = (a * (vH || 62)).toFixed(1) + "px";
  if (bot) bot.firstElementChild.style.height = ((n - b) * (vH || 62)).toFixed(1) + "px";
  vA = a;
  vB = b;
  if (revealIO)
    [...t.children].forEach((el) => {
      if (el.dataset.v !== undefined && !before.has(el)) revealIO.observe(el);
    });
  return true;
}
function vDraw(force) {
  const t = document.getElementById("mrows");
  if (!t || !mRows.length) return;
  const [a, b] = vWin();
  if (!force && a === vA && b === vB) return;
  if (!force && !vFresh && vSlide(t, a, b)) return;
  vA = a;
  vB = b;
  if (revealIO) t.querySelectorAll("tr[data-v]").forEach((el) => revealIO.unobserve(el));
  const arm = revealIO && vFresh,
    root = document.documentElement;
  if (arm) root.classList.add("rv-arm");
  /* redrawn in place: rows and photos that are the same stay the very same elements (a new image of the same photo
     can paint a frame late, and the list would blink) */
  const tmp = document.createElement("tbody");
  tmp.innerHTML = vHtml();
  morphRows(t, tmp);
  if (arm) requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("rv-arm")));
  if (revealIO)
    t.querySelectorAll("tr[data-v]").forEach((el) => {
      /* a new list (a search, a filter, another page): what is on screen is simply there */
      if (vFresh && !el.classList.contains("rv-in")) {
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight * 0.94 && r.bottom > 0) {
          el.classList.add("rv-in", "settled");
          vSeen.add(+el.dataset.v);
        }
      }
      revealIO.observe(el);
    });
  vFresh = false;
  vMeasure();
}
/* the height in the table's own units (the spacers) and on screen (the scroll maths): the list is drawn a little smaller */
function vMeasure() {
  const r = [...document.querySelectorAll("#mrows tr:not(.vsp)")];
  if (r.length < 3) return;
  const n = r.length - 1;
  const h = (r[n].offsetTop - r[0].offsetTop) / n,
    hv = (r[n].getBoundingClientRect().top - r[0].getBoundingClientRect().top) / n;
  if (h > 20 && (Math.abs(h - vH) > 0.3 || Math.abs(hv - vHv) > 0.3)) {
    vH = h;
    vHv = hv;
    vDraw(true);
  }
}
let vRaf = 0;
addEventListener(
  "scroll",
  () => {
    if (!vRaf)
      vRaf = requestAnimationFrame(() => {
        vRaf = 0;
        vDraw();
      });
  },
  { passive: true },
);
addEventListener("resize", () => vDraw(), { passive: true });
function vInit() {
  vSeen.clear();
  vFresh = true;
  vDraw(true);
  mkEdge();
  mkPeek();
}
/* the stats go on to the right of the screen: a fade and an arrow over the buttons say so (195-runner-list.css). The arrow takes
   you to the next columns and turns round at the end */
function mkEdge() {
  const t = document.querySelector(".tbl.mkt");
  if (!t) return;
  const left = t.scrollWidth - t.clientWidth - t.scrollLeft,
    more = left > 4,
    any = t.scrollWidth - t.clientWidth > 4;
  t.classList.toggle("mk-more", more);
  t.classList.toggle("mk-last", any && !more);
  t.querySelector(".mk-go")?.setAttribute("aria-label", more ? "Visa mer statistik" : "Tillbaka till första kolumnen");
}
document.addEventListener("scroll", (e) => e.target.classList?.contains("mkt") && mkEdge(), { passive: true, capture: true });
addEventListener("resize", mkEdge, { passive: true });
document.addEventListener("click", (e) => {
  const b = e.target.closest?.(".mk-go");
  if (!b) return;
  const t = b.closest(".mkt"),
    x = (e) => e.getBoundingClientRect(),
    [who, ...cols] = [...t.querySelectorAll("thead th")].filter((e) => e.offsetWidth),
    end = x(cols.pop()).left;
  /* the first column that is cut off comes to stand next to the names */
  const next = cols.find((e) => x(e).right > end + 2),
    k = x(t).width / t.clientWidth,
    to = next ? t.scrollLeft + (x(next).left - x(who).right) / k : 1e4;
  mkSeen = true;
  t.scrollTo({ left: t.classList.contains("mk-more") ? to : 0, behavior: RM ? "auto" : "smooth" });
});
/* the first time the list comes into view the stats slide a little to the side and back */
let mkSeen = false,
  mkEye = null;
function mkPeek() {
  const t = document.querySelector(".tbl.mkt");
  mkEye?.disconnect();
  if (!t || mkSeen || RM || !("IntersectionObserver" in window)) return;
  mkEye = new IntersectionObserver(
    ([x]) => {
      if (!x.isIntersecting || mkSeen) return;
      mkEye.disconnect();
      mkSeen = true;
      if (!t.classList.contains("mk-more") || t.scrollLeft) return;
      let stop = false;
      t.addEventListener("pointerdown", () => (stop = true), { once: true, passive: true });
      const t0 = performance.now() + 500,
        go = (now) => {
          const u = (now - t0) / 1100;
          if (stop || !t.isConnected) return;
          t.scrollLeft = u <= 0 || u >= 1 ? 0 : 54 * Math.sin(Math.PI * u) ** 2;
          if (u < 1) requestAnimationFrame(go);
        };
      requestAnimationFrame(go);
    },
    { rootMargin: "0px 0px -35% 0px" },
  );
  mkEye.observe(t.querySelector("thead"));
}
/* typing only redraws the list, never the search box: no lost spaces, capitals or å/ä/ö mid-composition */
function refreshMarket() {
  refreshMarket0();
  if (DX) dxRowsIn();
}
function refreshMarket0() {
  const rows = marketRows(),
    b = document.getElementById("mrows");
  if (b) b.innerHTML = marketBody(rows);
  vInit();
  const c = document.querySelector("#mkCount b");
  if (c) c.textContent = rows.length;
  const dn = document.getElementById("mkDone");
  if (dn) dn.textContent = "Visa " + rows.length + " löpare";
}
function marketHtml() {
  const rows = marketRows(),
    by = curSort();
  mkCols = by === "price" ? ["price", ...MK_ORDER] : MK_ORDER;
  if (matchMedia("(max-width:760px)").matches && MK_COL[by]) mkCols = [by, ...MK_ORDER.filter((c) => c !== by)];
  const clubs = [...new Set(D.runners.filter((x) => x.p && x.c && !/^\d/.test(x.c)).map((x) => x.c))].sort((a, b) =>
    a.localeCompare(b, "sv"),
  );
  const th = (k, l, t) =>
    `<th class="c-${k}${by === k ? " mk-by" : ""}"${t ? ` title="${t}"` : ""}><button data-sort="${k}">${l}${curSort() === k ? (sortDir < 0 ? "\u00a0↓" : "\u00a0↑") : ""}</button></th>`;
  return `<section class="panel mkt-panel"><h2 id="market">Löpare</h2>
  ${(() => {
    const CLS = [
      ["D16", "D18", "D20", "D21"],
      ["H16", "H18", "H20", "H21"],
    ];
    const nF = (tierF ? 1 : 0) + (clsF ? 1 : 0) + (clubF ? 1 : 0) + (afford ? 1 : 0) + (entF ? 1 : 0);
    const chip = (on, attr, l) => `<button type="button" class="mk-pill mk-c ${on ? "on" : ""}" ${attr} aria-pressed="${on}">${l}</button>`;
    const now = by + ":" + sortDir,
      sorts = MK_SORTS.some(([v]) => v === now) ? MK_SORTS : [[now, MK_SORTS.find(([v]) => v.startsWith(by))[1]], ...MK_SORTS],
      sortL = sorts.find(([v]) => v === now)[1] + (by === "price" ? "" : sortDir < 0 ? " ↓" : " ↑");
    const group = (l, h) => `<div class="mk-f" role="group" aria-label="${l}"><span class="mk-l">${l}</span>${h}</div>`;
    const inCls = clsF.split(",");
    const pills = [
      ...(tierF ? [["tier", TIERS.find((t) => t[0] === tierF)[1]]] : []),
      ...(clsF ? [["cls", clsF.split(",").join(", ")]] : []),
      ...(clubF ? [["club", clubF]] : []),
      ...(afford ? [["afford", "Har råd"]] : []),
      ...(entF ? [["ent", "Anmälda"]] : []),
    ];
    return `<div class="mk-search"><label class="mk-q"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><input type="search" id="q" placeholder="Sök löpare eller klubb" value="${esc(qRaw)}" aria-label="Sök löpare" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label>
    <button type="button" class="mk-fbtn ${mkOpen || nF ? "on" : ""}" id="mkFilter" aria-expanded="${mkOpen}" aria-controls="mkPanel" aria-label="Filtrera${nF ? ", " + nF + " filter aktiva" : ""}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>${nF ? `<b>${nF}</b>` : ""}</button></div>
    <div class="mk-bar"><label class="mk-pill mk-srt"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M4.5 15.5 8 19l3.5-3.5M16 19V5M12.5 8.5 16 5l3.5 3.5"/></svg><span aria-hidden="true">${sortL}</span><select id="mkSort" aria-label="Sortera">${sorts.map(([v, l], i) => `<option value="${v}" ${v === now ? "selected" : ""} ${sorts.length > MK_SORTS.length && !i ? "hidden" : ""}>${l}</option>`).join("")}</select></label>${mkOpen ? "" : pills.map(([k, l]) => `<button type="button" class="mk-pill on" data-fx="${esc(k)}" aria-label="Ta bort filtret ${esc(l)}">${esc(l)}<i aria-hidden="true">×</i></button>`).join("")}</div>
    <div class="mk-panel ${mkJust ? "mk-in" : ""}" id="mkPanel" ${mkOpen ? "" : "hidden"}>
     <div class="mk-ph"><b>Filtrera</b></div>
     <div class="mk-grid">
      ${group("Nivå", `<div class="mk-cs">${TIERS.map(([k, l]) => chip(tierF === k, `data-ftier="${k}"`, `<i class="mk-dot ${k}" aria-hidden="true"></i>` + l)).join("")}</div>`)}
      ${group("Klass", CLS.map((r) => `<div class="mk-cs">${r.map((c) => chip(inCls.includes(c), `data-fcls="${c}"`, c)).join("")}</div>`).join(""))}
      <label class="mk-f ${clubF ? "on" : ""}"><span class="mk-l">Klubb</span><span class="mk-fs"><select id="clubF">${[["", "Alla klubbar"], ...clubs.map((c) => [c, c])].map(([v, l]) => `<option value="${esc(v)}" ${v === clubF ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></span></label>
      ${group("Visa bara", `<div class="mk-cs">${chip(afford, 'data-ftog="afford"', "Jag har råd med")}${chip(entF, 'data-ftog="ent"', "Anmälda")}</div>`)}
     </div>
     <button type="button" class="mk-done" id="mkDone">Visa ${rows.length} löpare</button>
    </div>`;
  })()}

  <div class="tbl mkt"><table class="mk-s-${curSort()}"><thead><tr><th class="mk-who"><button data-sort="name">Löpare${sortKey === "name" ? (sortDir < 0 ? " ↓" : " ↑") : ""}</button>${by === "price" ? "" : `<span aria-hidden="true"> · </span><button data-sort="price">Pris</button>`}</th><th>Nivå</th>${mkCols.map((c) => MK_COL[c].h || th(c, MK_COL[c].l, MK_COL[c].t)).join("")}<th class="mk-end"><button type="button" class="mk-go" aria-label="Visa mer statistik"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button></th></tr></thead><tbody id="mrows">
  ${marketBody(rows)}
  </tbody></table></div>
  <p id="mmore">${moreBtn(rows)}</p></section>
`;
}
