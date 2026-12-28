/* ---------- the card's flight ----------
   A runner's profile opens from the card, row or picture that was pressed: the card leaves its place there, turns in the
   air and lands in the profile. When the profile closes it flies home, if home is still on the screen.
   The two cards are not quite alike (their size, so their smallest texts, and their shadows). Both fly, one on the other,
   and one becomes the other in the air: at each end it looks exactly like the card that stands there. */
let flyHomeOf = null /* where the open profile's card came from: { i, el, r: its place then, small } */,
  flyPress = null,
  flyBack = null; /* turns the card round while it is on its way into the profile */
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
function flyCard(fc, el, from, to, home, done, turn = 0) {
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
    way = Math.hypot(to()[0] - from()[0], to()[1] - from()[1]),
    far = Math.max(0.3, Math.min(1, way / 420)) /* a short way is a small hop, a long one a flight */,
    side = Math.sign(to()[0] - from()[0]) || 1,
    [sh, A, B] = [".fly-sh", ".fly-a", ".fly-b"].map((x) => g.querySelector(x));
  const draw = ([x]) => {
    const q = x / 100,
      a = from(),
      b = to(),
      air = Math.sin(Math.max(0, Math.min(1, q)) * Math.PI),
      mix = (k) => a[k] + (b[k] - a[k]) * q,
      there = home ? 1 - q : q /* 0 at home, 1 in the profile */,
      lift = air * far;
    /* it leaves over the sheet, and comes home under the menu and the header, where its place is */
    if (home) g.style.zIndex = q > 0.5 && !document.querySelector("#modal .modal") ? 39 : "";
    g.style.transform = `translate3d(${(mix(0) - w / 2).toFixed(2)}px,${(mix(1) - h / 2 - lift * 40).toFixed(2)}px,0) perspective(900px) rotateY(${(side * lift * 30).toFixed(2)}deg) rotateX(${(-lift * 12).toFixed(2)}deg) rotate(${(turn * (1 - Math.min(1, q))).toFixed(2)}deg) scale(${((mix(2) / w) * (1 + lift * 0.12)).toFixed(4)})`;
    sh.style.opacity = (air * 0.5).toFixed(3);
    if (A) {
      B.style.opacity = flyEase(there, 0.15, 0.6).toFixed(3);
      A.style.opacity = (1 - flyEase(there, 0.6, 0.95)).toFixed(3);
    } else g.style.opacity = Math.max(0, Math.min(1, there * 3.4)).toFixed(2); /* a small picture: the card grows out of it */
  };
  draw([0]);
  const s = spring([0], home ? 13.5 : 12.5, home ? 0.84 : 0.8, draw, () => {
    done();
    /* the real card is drawn before this one goes: never a frame with neither, and never two shadows */
    g.classList.add("down");
    requestAnimationFrame(() => requestAnimationFrame(() => g.remove()));
  });
  s.to([100]);
  return () => s.to([0]);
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
  let there = flyPose(p.r, w),
    turned = false;
  const back = flyCard(
    fc,
    p.el,
    () => flyPose(p.r, p.r.width),
    () => (fl.isConnected && !turned ? (there = flyPose(fl.getBoundingClientRect(), w)) : there),
    false,
    () => {
      flyBack = null;
      fc.classList.remove("fly");
      p.el.classList.remove("fly");
    },
  );
  flyBack = () => {
    turned = true;
    flyBack = flyHomeOf = null;
    back();
  };
}
/* called when the profile starts to leave, however it is closed */
function flyOut() {
  if (flyBack) return flyBack();
  const p = flyHomeOf,
    fc = document.querySelector("#modal .rp-fc:not(.fly)");
  if (!p || !fc || RM) return;
  const el = p.el.isConnected
    ? p.el
    : document.querySelector(p.small ? `#view tr[data-v="${p.i}"] .av` : `#view .sqc[data-card="${p.i}"] .lc`);
  if (!el) return;
  /* the card hangs and sways in the profile: it leaves from exactly there */
  const fl = fc.querySelector(".rp-fl"),
    m = new DOMMatrix(getComputedStyle(fl).transform),
    r = el.getBoundingClientRect(),
    a = fl.getBoundingClientRect(),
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
    (Math.atan2(m.b, m.a) * 180) / Math.PI,
  );
}
/* ---------- bought and sold ----------
   Bought: the card comes out of the row, up toward you, and goes into its place in the team, or into "Trupp" at the top when
   the place is not on the screen. Sold: the card leaves the same way and goes into "Banken". The money that went or came
   shows under "Banken". In the profile the big card itself turns round once, or bows.
   tradeFrom() is asked before the page is drawn again, and gives back what to do after. */
const factAt = (k) =>
  document.querySelector(`#factsMini.show>div:nth-child(${k})`) || document.querySelector(`#facts>div:nth-child(${k + 1})`);
const onScreen = (b) => b.width && b.bottom > 70 && b.top < innerHeight - 70;
function tradeFrom(i, t, sell) {
  if (RM || !MAP) return () => {};
  if (t.closest("#modal")) return () => tradeTurn(sell);
  const box = t.closest("tr,.sqc"),
    el = box && (box.querySelector(".lc") || box.querySelector(".av")),
    r = el && el.getBoundingClientRect(),
    small = el && !el.matches(".lc"),
    cost = E.price(i, pr());
  if (!r || !r.width) return () => {};
  return () => {
    const mine = document.querySelector(`#view .sqc[data-card="${i}"] .sqc-sh`),
      place = !sell && mine && onScreen(mine.getBoundingClientRect()) ? mine : null,
      fact = () => factAt(sell ? 2 : 3),
      goal = place || fact();
    if (!goal || !onScreen({ width: 1, top: goal.getBoundingClientRect().top + 60, bottom: goal.getBoundingClientRect().bottom + 60 }))
      return;
    if (place) {
      place.style.visibility = "hidden";
      place.closest(".sqc").style.animation = "none";
    }
    const g = document.createElement("div"),
      W = 118;
    g.className = "fly-card";
    g.setAttribute("aria-hidden", "true");
    g.style.width = W + "px";
    g.innerHTML = `<i class="fly-sh"></i><div class="fly-b"><div class="lc pc fifa-${TIERS[tierOf(i)][0]}">${mapCard(i, { sub: [D.runners[i].k] })}</div></div>`;
    document.body.append(g);
    const h = g.offsetHeight,
      sh = g.querySelector(".fly-sh"),
      a = flyPose(r, r.width);
    let paid = false;
    const draw = ([x]) => {
      const q = Math.max(0, Math.min(1, x / 100)),
        c = (place || fact() || g).getBoundingClientRect(),
        b = flyPose(c, place ? c.width : 26),
        air = Math.sin(Math.PI * Math.pow(q, 0.7)),
        go = flyEase(q, 0.12, 1) /* it lifts first, then it goes */,
        w = a[2] + (b[2] - a[2]) * go + air * (small ? 74 : 16),
        side = Math.sign(b[0] - a[0]) || 1;
      g.style.transform = `translate3d(${(a[0] + (b[0] - a[0]) * go - W / 2).toFixed(2)}px,${(a[1] + (b[1] - a[1]) * go - h / 2 - air * 22).toFixed(2)}px,0) perspective(900px) rotateY(${(side * air * 30).toFixed(2)}deg) rotateX(${(-air * 14).toFixed(2)}deg) rotate(${(side * air * (sell ? 9 : 4)).toFixed(2)}deg) scale(${(w / W).toFixed(4)})`;
      sh.style.opacity = (air * 0.5).toFixed(3);
      g.style.opacity = Math.min(small ? q * 9 : 1, place ? 1 : (1 - q) * 9).toFixed(3);
      if (q > 0.94 && !paid) {
        paid = true;
        tradePaid(sell, cost);
      }
    };
    draw([0]);
    spring([0], 8.5, 1, draw, () => {
      if (place) {
        place.style.visibility = "";
        place.animate([{ transform: "scale(1)" }, { transform: "scale(.965)" }, { transform: "scale(1)" }], {
          duration: 260,
          easing: "ease-out",
        });
        g.classList.add("down");
      }
      requestAnimationFrame(() => requestAnimationFrame(() => g.remove()));
    }).to([100]);
  };
}
/* the two numbers take it: they give a little, and the money shows */
function tradePaid(sell, cost) {
  const hit = [{ scale: 1 }, { scale: 1.1 }, { scale: 1 }],
    o = { duration: 420, easing: "cubic-bezier(.2,1.4,.4,1)" };
  (sell ? [2] : [2, 3]).forEach((k) => factAt(k)?.animate(hit, o));
  const bank = factAt(2);
  if (!bank) return;
  const b = bank.getBoundingClientRect(),
    m = document.createElement("b");
  m.className = "fly-pay" + (sell ? " in" : "");
  m.setAttribute("aria-hidden", "true");
  m.textContent = (sell ? "+" : "−") + fm(cost);
  m.style.left = b.left + b.width / 2 + "px";
  m.style.top = b.bottom + 8 + "px";
  document.body.append(m);
  m.animate(
    [
      { opacity: 0, transform: "translate(-50%,-14px) scale(.8)" },
      { opacity: 1, transform: "translate(-50%,0)", offset: 0.18 },
      { opacity: 1, transform: "translate(-50%,0)", offset: 0.75 },
      { opacity: 0, transform: "translate(-50%,-8px)" },
    ],
    { duration: 1500, easing: "cubic-bezier(.23,1,.32,1)" },
  ).onfinish = () => m.remove();
}
function tradeTurn(sell) {
  const c = document.querySelector("#modal .rp-fl"),
    b = document.querySelector("#modal .rp-act");
  if (!c) return;
  const p = (s) => ({ transform: "perspective(800px) " + s });
  c.animate(
    sell
      ? [p("none"), p("translateY(12px) rotateX(-24deg) scale(.88)"), p("none")]
      : [p("rotateY(0deg)"), p("translateY(-20px) rotateY(200deg) scale(1.14)"), p("rotateY(360deg) scale(.97)"), p("rotateY(360deg)")],
    { duration: sell ? 620 : 900, easing: "cubic-bezier(.35,0,.2,1)" },
  );
  b?.animate([{ scale: 0.95 }, { scale: 1.02 }, { scale: 1 }], { duration: 380, easing: "ease-out" });
}
