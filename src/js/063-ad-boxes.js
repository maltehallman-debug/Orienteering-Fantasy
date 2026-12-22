/* ---------- the tips in the boxes: they take turns ----------
   Your photo on the card, the game as an app, a friend as a rival. A big box stands where a page has room to spare, a
   small one on the team page. Each place has its own turn. They change by themselves while in view, follow a finger that
   pulls them sideways, and wait while someone points at them. What is already done (the app is installed, a rival is
   chosen) is not asked for again. */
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
        "Lägg till på hemskärmen",
      ),
  },
};
const tipText = (h, p, ...b) =>
  `<div class="ad-t"><b>${h}</b><span>${p}</span><div class="ad-b">${b.map(([a, l], k) => `<button type="button" class="btn${k ? "" : " on"}" data-${a}="1">${l}</button>`).join("")}</div></div>`;
const tipLine = (a, pic, h, p) =>
  `<button type="button" class="ad-line ad-usl" data-${a}="1"><span class="ad-ph" aria-hidden="true">${pic}</span><span class="ad-t"><b>${h} ${goAr()}</b><span>${p}</span></span></button>`;

/* where each place is in its turn, in hundredths of a step; the pages do not all begin with the same one */
const tipAt = {};
const TIP_FIRST = { home: 0, team: 0, week: 0, leagues: 1, rounds: 1, profile: 2 };
const TIP_MS = 7000;
function tipPlace(w) {
  if (!tipAt[w]) tipAt[w] = { x: TIP_FIRST[w] * 100, goal: TIP_FIRST[w] * 100, due: 0, s: null };
  return tipAt[w];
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
function tipGo(w, step, wait, v) {
  const t = tipPlace(w);
  t.goal = step * 100;
  t.due = Date.now() + (wait || TIP_MS);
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
if (!RM)
  setInterval(() => {
    if (document.hidden || tipDrag) return;
    const md = document.querySelector("#modal .modal");
    document.querySelectorAll("[data-tips]").forEach((r) => {
      const w = r.dataset.tips,
        t = tipPlace(w),
        b = r.getBoundingClientRect(),
        mid = b.top + b.height / 2,
        busy =
          r.querySelectorAll(".ad-s").length < 2 ||
          mid < 0 ||
          mid > innerHeight ||
          (md && !md.contains(r)) ||
          r.matches(":hover,:has(:focus-visible)");
      /* the time counts from when the box came into view */
      if (busy || !t.due) t.due = Math.max(t.due, Date.now() + (busy ? 3000 : TIP_MS));
      else if (Date.now() > t.due) tipGo(w, Math.round(t.goal / 100) + 1);
    });
  }, 500);
/* pulled sideways: it lies under the finger, and goes on the way it was sent when let go */
let tipDrag = null,
  tipDragged = 0;
document.addEventListener("pointerdown", (e) => {
  const r = e.isPrimary && !e.button && e.target.closest("[data-tips]");
  if (!r || r.querySelectorAll(".ad-s").length < 2) return;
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
  tipGo(d.w, Math.max(at - 1, Math.min(at + 1, to)), TIP_MS * 2, v);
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
    tipGo(w, Math.round(tipPlace(w).goal / 100) + by, TIP_MS * 2);
  },
  true,
);
