/* ---------- the card's flight ----------
   A runner's profile opens from the card, row or picture that was pressed: the card leaves its place there, turns in the
   air and lands in the profile. When the profile closes it flies home, if home is still on the screen.
   The two cards are not quite alike (their size, so their smallest texts, and their shadows). Both fly, one on the other,
   and one becomes the other in the air: at each end it looks exactly like the card that stands there. */
let flyHomeOf = null /* where the open profile's card came from: { i, el, r: its place then, small } */,
  flyPress = null;
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest && e.target.closest("[data-prof]");
    if (!b) return;
    const row = b.closest(".sqc,.lc-w,tr,li") || b,
      el = b.closest(".lc") || row.querySelector(".lc") || row.querySelector(".av") || b.querySelector(".av");
    flyPress = el && { i: +b.dataset.prof, el, r: el.getBoundingClientRect(), small: !el.matches(".lc"), t: performance.now() };
  },
  true,
);
const flyPose = (r, w) => [r.left + r.width / 2, r.top + r.height / 2, w];
const flyEase = (q, a, b) => {
  const k = Math.max(0, Math.min(1, (q - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/* `from` and `to` give a middle and a width in every frame, since both may move meanwhile; `el` is the card at home */
function flyCard(fc, el, from, to, home, done) {
  const w = fc.offsetWidth,
    g = document.createElement("div"),
    wa = flyHomeOf.small ? 0 : el.offsetWidth;
  g.className = "fly-card";
  g.setAttribute("aria-hidden", "true");
  g.style.width = w + "px";
  g.innerHTML =
    `<i class="fly-sh"></i>` +
    (wa ? `<span class="fly-a lc-w" style="width:${wa}px;scale:${(w / wa).toFixed(4)}">${el.parentNode.innerHTML}</span>` : "") +
    `<div class="fly-b">${fc.innerHTML}</div>`;
  g.querySelectorAll(".fly").forEach((x) => x.classList.remove("fly"));
  document.body.append(g);
  const h = g.offsetHeight,
    side = Math.sign(to()[0] - from()[0]) || 1,
    [sh, A, B] = [".fly-sh", ".fly-a", ".fly-b"].map((x) => g.querySelector(x));
  const draw = ([x]) => {
    const q = x / 100,
      a = from(),
      b = to(),
      air = Math.sin(Math.max(0, Math.min(1, q)) * Math.PI),
      mix = (k) => a[k] + (b[k] - a[k]) * q,
      there = home ? 1 - q : q; /* 0 at home, 1 in the profile */
    g.style.transform = `translate3d(${(mix(0) - w / 2).toFixed(2)}px,${(mix(1) - h / 2 - air * 26).toFixed(2)}px,0) perspective(900px) rotateY(${(side * air * 34).toFixed(2)}deg) rotateX(${(-air * 10).toFixed(2)}deg) rotate(${(-7 * there).toFixed(2)}deg) scale(${((mix(2) / w) * (1 + air * 0.1)).toFixed(4)})`;
    sh.style.opacity = (air * 0.5).toFixed(3);
    if (A) {
      B.style.opacity = flyEase(there, 0.15, 0.6).toFixed(3);
      A.style.opacity = (1 - flyEase(there, 0.6, 0.95)).toFixed(3);
    } else g.style.opacity = Math.max(0, Math.min(1, there * 3.4)).toFixed(2); /* a small picture: the card grows out of it */
  };
  draw([0]);
  const s = spring([0], home ? 15 : 12.5, home ? 0.95 : 0.8, draw, () => {
    done();
    /* the real card is drawn before this one goes: never a frame with neither, and never two shadows */
    g.classList.add("down");
    requestAnimationFrame(() => requestAnimationFrame(() => g.remove()));
  });
  s.to([100]);
}
function flyIn(i) {
  const p = flyPress;
  flyPress = null;
  flyHomeOf = null;
  const fc = document.querySelector("#modal .rp-fc"),
    fl = fc && fc.querySelector(".rp-fl");
  if (RM || !MAP || !fl || !p || p.i !== i || performance.now() - p.t > 700 || !p.r.width) return;
  flyHomeOf = p;
  fl.querySelector(".lc")
    .getAnimations()
    .forEach((a) => a.finish());
  fc.classList.add("fly");
  if (!p.small) p.el.classList.add("fly");
  const w = fc.offsetWidth;
  flyCard(
    fc,
    p.el,
    () => flyPose(p.r, p.r.width),
    () => flyPose(fl.isConnected ? fl.getBoundingClientRect() : p.r, w),
    false,
    () => {
      fc.classList.remove("fly");
      p.el.classList.remove("fly");
    },
  );
}
/* called when the profile starts to leave, however it is closed */
function flyOut() {
  const p = flyHomeOf,
    fc = document.querySelector("#modal .rp-fc:not(.fly)");
  if (!p || !fc || RM) return;
  const el = p.el.isConnected
    ? p.el
    : document.querySelector(p.small ? `#view tr[data-v="${p.i}"] .av` : `#view .sqc[data-card="${p.i}"] .lc`);
  if (!el) return;
  const r = el.getBoundingClientRect(),
    a = fc.getBoundingClientRect(),
    from = flyPose(a, fc.offsetWidth);
  if (!r.width || r.bottom < 60 || r.top > innerHeight - 60 || a.top > innerHeight) return;
  fc.classList.add("fly");
  if (!p.small) el.classList.add("fly");
  flyCard(
    fc,
    el,
    () => from,
    () => {
      const b = el.isConnected ? el.getBoundingClientRect() : r;
      return flyPose(b, b.width);
    },
    true,
    () => {
      el.classList.remove("fly");
      flyHomeOf = null;
    },
  );
}
