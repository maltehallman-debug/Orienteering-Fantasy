/* ---------- bought and sold ----------
   Bought: the card comes out of the row, up toward you, and goes into its place in the team, or into "Trupp" at the top when
   the place is not on the screen. Sold: the card leaves the same way and goes into "Banken". The money that went or came
   shows under "Banken". In the profile the big card itself turns round once, or bows.
   tradeFrom() is asked before the page is drawn again, and gives back what to do after. */
const flyPose = (r, w) => [r.left + r.width / 2, r.top + r.height / 2, w]; /* a middle and a width */
const flyEase = (q, a, b) => {
  const k = Math.max(0, Math.min(1, (q - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const factAt = (k) =>
  document.querySelector(`#factsMini.show>div:nth-child(${k})`) || document.querySelector(`#facts>div:nth-child(${k + 1})`);
const onScreen = (b) => b.width && b.bottom > 70 && b.top < innerHeight - 70;
function tradeFrom(i, t, sell) {
  if (RM || !MAP) return () => {};
  if (t.closest("#modal")) return () => tradeTurn(sell);
  const box = t.closest("tr,.sqc") || cardInTeam(i),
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
