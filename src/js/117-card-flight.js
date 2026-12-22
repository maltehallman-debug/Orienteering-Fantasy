/* ---------- the card's flight ----------
   A runner's profile opens from the card, row or picture that was pressed: the card leaves its place there, turns in the
   air and lands in the profile. When the profile closes it flies home, if home is still on the screen. */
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
/* `from` and `to` give a middle and a width in every frame, since both may move meanwhile */
function flyCard(fc, from, to, home, done) {
  const lc = fc.querySelector(".lc"),
    w = fc.offsetWidth,
    g = document.createElement("div");
  g.className = "fly-card rp-zc";
  g.setAttribute("aria-hidden", "true");
  g.style.width = w + "px";
  g.innerHTML = lc.outerHTML;
  document.body.append(g);
  const h = g.offsetHeight,
    side = Math.sign(to()[0] - from()[0]) || 1;
  const draw = ([q]) => {
    const a = from(),
      b = to(),
      air = Math.sin(Math.max(0, Math.min(1, q)) * Math.PI),
      mix = (k) => a[k] + (b[k] - a[k]) * q,
      tilt = home ? 1 - q : q;
    g.style.transform = `translate3d(${(mix(0) - w / 2).toFixed(1)}px,${(mix(1) - h / 2 - air * 26).toFixed(1)}px,0) perspective(900px) rotateY(${(side * air * 34).toFixed(1)}deg) rotateX(${(-air * 10).toFixed(1)}deg) rotate(${(-7 * tilt).toFixed(2)}deg) scale(${((mix(2) / w) * (1 + air * 0.1)).toFixed(3)})`;
    /* a card that comes from a small picture grows out of it */
    const small = home ? flyHomeOf && flyHomeOf.small && 1 - q : flyHomeOf && flyHomeOf.small && q;
    g.style.opacity = small === false || small === null ? 1 : Math.max(0, Math.min(1, small * 3.4)).toFixed(2);
  };
  draw([0]);
  const s = spring([0], home ? 15 : 12.5, home ? 0.95 : 0.8, draw, () => {
    done();
    /* the real card is drawn before this one goes: never a frame with neither */
    requestAnimationFrame(() => requestAnimationFrame(() => g.remove()));
  });
  s.to([1]);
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
