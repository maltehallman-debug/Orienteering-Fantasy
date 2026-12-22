/* ---------- the tips in the boxes: a new one every time ----------
   Your photo on the card, the game as an app, a friend as a rival. A big box stands where a page has room to spare, a
   small one on the team page. Every time a page with a box is opened it shows the next tip, also from one visit to the
   next, and then it stays; a finger that pulls it sideways, or a dot, brings the others. What is already done (the app is
   installed, a rival is chosen) is not asked for again. */
const TIPS = {
  photo: {
    ok: () => !PHOTOS_OFF,
    box: () =>
      `<div class="ad-fan" aria-hidden="true">${adCard("silver", 1, "Kompis")}${adCard("gold", 0, "Du", 1)}${adCard("bronze", 0, "Kompis")}</div>${tipText("Sätt ditt ansikte på kortet", "Sök upp dig själv och lägg till en bild. Bakgrunden tas bort automatiskt.", ["adfind", "Hitta ditt kort"], ["adtell", "Tipsa en kompis"])}`,
    line: () => tipLine("adfind", `<i>${pcBust(1)}</i><i>${pcBust(0)}</i>`, "Din bild på kortet", "Sök upp dig och lägg till"),
  },
  rival: {
    ok: () => !rivalId(),
    box: () =>
      `<div class="ad-fan ad-duel" aria-hidden="true">${adCard("silver", 1, "Kompis")}${adCard("gold", 0, "Du")}<em>VS</em></div>${tipText("Utmana en kompis", "Välj en kompis som rival och följ er duell på Hem, omgång för omgång.", ["rivals", "Välj rival"], ["adtell", "Bjud in en kompis"])}`,
    line: () => tipLine("rivals", `<i>${pcBust(1)}</i><i>${pcBust(0)}</i><em>VS</em>`, "Utmana en kompis", "Välj din rival"),
  },
  app: {
    ok: () => !isApp(),
    box: () =>
      `<div class="ad-fan ad-phone" aria-hidden="true"><span>${"<i></i>".repeat(4)}<img src="icons/icon-192.png" width="192" height="192" alt="" draggable="false">${"<i></i>".repeat(4)}</span></div>${tipText("Ha spelet på hemskärmen", "Lägg till Fantasy Orientering som app, så är laget ett tryck bort.", ["install", "Lägg till appen"])}`,
    line: () =>
      tipLine(
        "install",
        `<img src="icons/icon-192.png" width="192" height="192" alt="" draggable="false">`,
        "Spelet som app",
        "Lägg på hemskärmen",
      ),
  },
};
const tipText = (h, p, ...b) =>
  `<div class="ad-t"><b>${h}</b><span>${p}</span><div class="ad-b">${b.map(([a, l], k) => `<button type="button" class="btn${k ? "" : " on"}" data-${a}="1">${l}</button>`).join("")}</div></div>`;
const tipLine = (a, pic, h, p) =>
  `<button type="button" class="ad-line ad-usl" data-${a}="1"><span class="ad-ph" aria-hidden="true">${pic}</span><span class="ad-t"><b>${h} ${goAr()}</b><span>${p}</span></span></button>`;

/* where each place is in its turn, in hundredths of a step. The count of each place is kept for the next visit */
const tipAt = {},
  TIPK = "of-tips",
  TIP_FIRST = { home: 0, team: 1, leagues: 2, rounds: 0, week: 2 };
let tipPage = null /* the page whose tip is up: a redraw of it keeps the tip */,
  tipKept = true;
const tipPlace = (w) => tipAt[w] || (tipAt[w] = { x: TIP_FIRST[w] * 100, goal: TIP_FIRST[w] * 100, s: null });
function tipCounts() {
  try {
    return JSON.parse(localStorage.getItem(TIPK)) || {};
  } catch (e) {
    return {};
  }
}
function tipKeep(w) {
  try {
    localStorage.setItem(TIPK, JSON.stringify({ ...tipCounts(), [w]: tipPlace(w).n }));
  } catch (e) {}
}
function tipNext(w) {
  const t = tipPlace(w),
    c = tipCounts()[w];
  if (t.s) t.s.stop();
  t.n = Number.isInteger(c) ? (c + 1) % 6 : TIP_FIRST[w]; /* six goes evenly round both two and three tips */
  t.x = t.goal = t.n * 100;
}
/* before every drawing of the page (render): a page that has just been opened gets its next tip. It counts as seen once
   the account is in: while the page starts it can stand on another tab for a moment */
function tipTurn() {
  if (!inUI()) return void (tipPage = null);
  if (tipPage !== tab && tab in TIP_FIRST) {
    tipNext(tab);
    tipKept = false;
  }
  tipPage = tab;
  if (dbOk && !tipKept) {
    tipKeep(tab);
    tipKept = true;
  }
}
/* how far a tip stands from the middle: 0 is in view, 1 the next one, -1 the one before. They go round */
function tipStyle(w, k, n) {
  let o = (((k - tipPlace(w).x / 100) % n) + n) % n;
  if (o > n / 2) o -= n;
  return Math.abs(o) < 0.995 ? `--x:${+o.toFixed(4)}` : "--x:1;visibility:hidden";
}
const tipOn = (w, n) => ((Math.round(tipPlace(w).goal / 100) % n) + n) % n;
/* kind: "box" or "line" */
function tips(w, kind) {
  const L = inUI() ? Object.keys(TIPS).filter((k) => TIPS[k].ok()) : [],
    n = L.length;
  if (!n) return "";
  const on = tipOn(w, n);
  return `<section class="ad-r ${kind === "box" ? "ad-us" : "ad-ln"}" data-tips="${w}" aria-label="Tips">${L.map((k, j) => `<div class="ad-s" style="${tipStyle(w, j, n)}"${j === on ? "" : " inert"}>${TIPS[k][kind]()}</div>`).join("")}${
    n > 1
      ? `<div class="ad-dots"${kind === "box" ? "" : ' aria-hidden="true"'}>${L.map((k, j) => (kind === "box" ? `<button type="button" data-tipto="${j}" aria-label="Tips ${j + 1} av ${n}" aria-current="${j === on}"></button>` : `<i aria-current="${j === on}"></i>`)).join("")}</div>`
      : ""
  }</section>`;
}
function tipDraw(w) {
  document.querySelectorAll(`[data-tips="${w}"]`).forEach((r) => {
    const S = r.querySelectorAll(".ad-s"),
      on = tipOn(w, S.length);
    S.forEach((s, k) => {
      s.setAttribute("style", tipStyle(w, k, S.length));
      s.inert = k !== on;
    });
    r.querySelectorAll(".ad-dots>*").forEach((d, k) => d.setAttribute("aria-current", k === on));
  });
}
/* to a step (counted on, so the last goes forward to the first), with the speed the finger had */
function tipGo(w, step, v) {
  const t = tipPlace(w);
  t.goal = step * 100;
  if (RM) {
    t.x = t.goal;
    return tipDraw(w);
  }
  if (t.s) t.s.stop();
  t.s = spring([t.x], 11, 1, ([x]) => {
    t.x = x;
    tipDraw(w);
  });
  t.s.to([t.goal], v ? [v] : undefined);
}
/* pulled sideways: it lies under the finger, and goes on the way it was sent when let go */
let tipDrag = null,
  tipDragged = 0;
document.addEventListener("pointerdown", (e) => {
  const r = e.isPrimary && !e.button && e.target.closest("[data-tips]");
  /* in a row of cards a pull moves the row; there the dots change the tip */
  if (!r || r.closest(".rail") || r.querySelectorAll(".ad-s").length < 2) return;
  const t = tipPlace(r.dataset.tips);
  tipDrag = { r, w: r.dataset.tips, id: e.pointerId, x: e.clientX, y: e.clientY, from: t.x, on: false, l: [[e.timeStamp, e.clientX]] };
});
document.addEventListener("pointermove", (e) => {
  const d = tipDrag;
  if (!d || e.pointerId !== d.id) return;
  const dx = e.clientX - d.x,
    t = tipPlace(d.w);
  if (!d.on) {
    if (Math.hypot(dx, e.clientY - d.y) < 8) return;
    if (Math.abs(dx) < Math.abs(e.clientY - d.y)) return void (tipDrag = null);
    d.on = true;
    d.x = e.clientX;
    if (t.s) t.s.stop();
    d.from = t.x;
    try {
      d.r.setPointerCapture(d.id);
    } catch (err) {}
    return;
  }
  d.l.push([e.timeStamp, e.clientX]);
  if (d.l.length > 5) d.l.shift();
  t.x = d.from - (dx / d.r.offsetWidth) * 100;
  tipDraw(d.w);
});
function tipDrop(e) {
  const d = tipDrag;
  if (!d || e.pointerId !== d.id) return;
  tipDrag = null;
  if (!d.on) return;
  tipDragged = Date.now();
  const [t0, x0] = d.l[0],
    dt = e.timeStamp - t0,
    v = e.type === "pointerup" && dt > 0 && dt < 200 ? (-(e.clientX - x0) / dt / d.r.offsetWidth) * 1e5 : 0,
    at = Math.round(d.from / 100),
    to = Math.round((tipPlace(d.w).x + v * 0.18) / 100);
  tipGo(d.w, Math.max(at - 1, Math.min(at + 1, to)), v);
}
document.addEventListener("pointerup", tipDrop);
document.addEventListener("pointercancel", tipDrop);
document.addEventListener(
  "click",
  (e) => {
    const r = e.target.closest("[data-tips]");
    if (!r) return;
    /* the end of a pull is not a press */
    if (Date.now() - tipDragged < 80) {
      e.preventDefault();
      return e.stopPropagation();
    }
    const b = e.target.closest("[data-tipto]");
    if (!b) return;
    const w = r.dataset.tips,
      n = r.querySelectorAll(".ad-s").length;
    let by = +b.dataset.tipto - tipOn(w, n);
    if (by > n / 2) by -= n;
    if (by < -n / 2) by += n;
    tipGo(w, Math.round(tipPlace(w).goal / 100) + by);
  },
  true,
);
