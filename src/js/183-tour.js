/* ---------- the walk-through, once for a new manager (look in 200-tour.css) ----------
   It goes through the real site: the page is dimmed but for the thing to press, and a small box says what it is. Doing it
   goes on to the next step, and so does "Nästa". Until it is over only the lit thing answers. The header menu has it too.
   A step: the page it is on (none: the one you are on), what is lit, the words, what may be pressed, and when it is done. */
const TOUR_K = "of-tour";
const trAt = (s) => [...document.querySelectorAll(s)].find((e) => e.getClientRects().length);
const trCard = () => trAt("#view .sq-b .sqc[data-card]") || trAt("#view .sq-a .sqc[data-card]");
const TOUR = [
  {
    el: () => trAt('nav [data-tab="team"]'),
    h: "Välkommen!",
    p: "Börja med att öppna Lag.",
    skip: () => tab === "team",
    done: () => tab === "team",
  },
  {
    tab: "team",
    el: () => (trAt("#mrows [data-add]:not([disabled])") || trAt("#mrows [data-prof]"))?.closest("tr"),
    at: ".mk-act .btn",
    ok: "#mrows [data-add],#mrows",
    h: "Köp en löpare",
    p: `Du har ${fm(D.budget)} till ${D.squad} löpare.`,
    was: () => plan.squad.length,
    done: (n) => plan.squad.length > n,
  },
  {
    tab: "team",
    el: () => trAt("#view [data-autofill]")?.closest(".sqc-slot"),
    at: "[data-autofill]",
    ok: "[data-autofill]",
    h: "Fyll resten",
    p: "Autofyll väljer åt dig. Du kan byta löpare när du vill.",
    skip: () => !trAt("#view [data-autofill]"),
    done: () => plan.squad.length === D.squad,
  },
  {
    tab: "team",
    el: () => trCard()?.querySelector(".sqc-sh"),
    to: () => trAt(trCard()?.closest(".sq-a") ? "#view .sq-b>*" : "#view .sq-a>:last-child"),
    ok: "#view .sqc-sh",
    hold: true,
    h: "Håll in och dra",
    p: () => (trCard()?.closest(".sq-a") ? "Lag 1 får dubbla poäng. Prova att flytta kortet." : "Lag 1 får dubbla poäng. Dra kortet dit."),
    skip: () => !trAt("#view .sqc [data-cmenu]"),
    was: () => String(plan.a),
    done: (a) => String(plan.a) !== a,
  },
  {
    tab: "team",
    el: () => trAt("#cardMenu [data-boost]:not(:disabled)") || trAt("#view .sq-a .sqc:not(.boosted) .sqc-sh"),
    ok: "#view .sqc-sh,#cardMenu [data-boost]",
    h: "Boosta en löpare",
    p: () => (trAt("#cardMenu") ? "Dubbla poäng en gång till. En löpare per omgång." : "Tryck på kortet. Där flyttar och säljer du också."),
    was: () => plan.captain,
    done: (i) => plan.captain !== i,
  },
  { tab: "team", el: () => trAt("#hero .lag-cd"), h: "Då låses laget", p: "Kl 20:00 kvällen före veckans första stora tävling." },
  {
    el: () => trAt('nav [data-tab="leagues"]'),
    h: "Tävla mot kompisar",
    p: "Öppna Ligor.",
    skip: () => tab === "leagues",
    done: () => tab === "leagues",
  },
  {
    tab: "leagues",
    el: () => trAt("#view #joinCode")?.closest(".lg-f") || trAt("[data-newlg]"),
    at: "#joinCode",
    ok: "#view .lg-f,[data-newlg]",
    h: "Gå med i en liga",
    p: "Skriv koden du fått av en kompis, eller starta en egen.",
    done: () => document.activeElement?.id === "joinCode",
  },
];
let tourOn = null;
function tourStart() {
  if (tourOn) return;
  sheetAway();
  const box = document.createElement("div");
  box.id = "tour";
  box.innerHTML = `<i class="tr-hole"></i><i class="tr-f"></i><div class="tr-box" role="dialog" aria-live="polite" aria-labelledby="trH" tabindex="-1"><h2 id="trH"></h2><p></p><div class="tr-n"><button type="button" class="tr-x">Hoppa över</button><span class="tr-d" aria-hidden="true">${"<i></i>".repeat(TOUR.length)}</span><button type="button" class="btn go tr-go"></button></div></div>`;
  document.body.append(box);
  const q = (s) => box.querySelector(s),
    hole = q(".tr-hole"),
    tip = q(".tr-box"),
    dot = q(".tr-f"),
    ev = ["click", "pointerdown"];
  let k = -1,
    was,
    raf = 0,
    t0 = 0,
    from = null,
    cur = null,
    next = 0,
    gone = 0,
    lit0 = null /* what was lit in the last frame, and in which step */,
    litIn = {};
  const end = () => {
    if (!tourOn) return;
    tourOn = null;
    cancelAnimationFrame(raf);
    clearTimeout(next);
    ev.forEach((n) => removeEventListener(n, guard, true));
    removeEventListener("keydown", key, true);
    box.classList.add("out");
    setTimeout(() => box.remove(), RM ? 0 : 260);
  };
  /* the lit thing in the middle of the page; what is fixed to the screen stays where it is */
  const centre = (s) => {
    const el = s.el();
    if (!el || el.closest("nav,.tabbar")) return;
    let { top, bottom } = el.getBoundingClientRect();
    if (s.to && s.to()) {
      const b = s.to().getBoundingClientRect();
      top = Math.min(top, b.top);
      bottom = Math.max(bottom, b.bottom);
    }
    scrollTo({ top: Math.max(0, scrollY + (top + bottom) / 2 - innerHeight * 0.42), behavior: RM ? "instant" : "smooth" });
  };
  const words = (s) => {
    const t = typeof s.p === "function" ? s.p() : s.p;
    if (q("p").textContent !== t) q("p").textContent = t;
  };
  const go = (n) => {
    clearTimeout(next);
    next = 0;
    while (TOUR[n] && TOUR[n].skip && (!TOUR[n].tab || TOUR[n].tab === tab) && TOUR[n].skip()) n++;
    const s = TOUR[n];
    if (!s) return end();
    if (s.tab && s.tab !== tab)
      nav(() => {
        tab = s.tab;
      });
    if (s.skip && s.skip()) return go(n + 1);
    k = n;
    was = s.was && s.was();
    from = cur;
    t0 = performance.now();
    gone = 0;
    box.classList.remove("did");
    q("h2").textContent = s.h;
    words(s);
    q(".tr-go").textContent = n < TOUR.length - 1 ? "Nästa" : "Klar";
    q(".tr-x").hidden = n === TOUR.length - 1;
    box.querySelectorAll(".tr-d i").forEach((d, j) => d.classList.toggle("on", j === n));
    dot.className = "tr-f" + (s.to ? " drag" : s.done ? "" : " none");
    if (!RM)
      tip.animate(
        [
          { opacity: 0, transform: "translateY(10px) scale(.97)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 380, easing: "cubic-bezier(.2,1.2,.4,1)" },
      );
    centre(s);
    tip.focus({ preventScroll: true });
  };
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const s = TOUR[k],
      now = performance.now(),
      el = s.el();
    if (!next && s.done && s.done(was)) {
      /* done: a moment to see what it did */
      buzz("ok");
      box.classList.add("did");
      next = setTimeout(() => go(k + 1), s.at || s.to ? 900 : 350);
    }
    if (!el) {
      /* it was pressed and has gone, or this page does not have it */
      if (!next && (gone = gone || now) < now - 1500) go(k + 1);
      return;
    }
    gone = 0;
    /* the step can have two things after one another: the card, then the button in its menu */
    if (el !== lit0 && lit0 && lit0.isConnected && lit0 === litIn[k]) {
      from = cur;
      t0 = now;
      words(s);
    }
    litIn = { [k]: (lit0 = el) };
    const b = el.getBoundingClientRect(),
      m = 8,
      to = [Math.max(4, b.left - m), b.top - m, Math.min(innerWidth - 4, b.right + m), b.bottom + m],
      e = RM || !from ? 1 : 1 - Math.pow(1 - Math.min(1, (now - t0) / 520), 4);
    cur = from ? to.map((x, j) => from[j] + (x - from[j]) * e) : to;
    const [l, t, r, d] = cur;
    hole.style.cssText = `transform:translate(${l.toFixed(1)}px,${t.toFixed(1)}px);width:${(r - l).toFixed(1)}px;height:${(d - t).toFixed(1)}px`;
    /* the box stands under the lit thing (and the place a card goes to), or over it where there is no room */
    let top = to[1],
      low = to[3];
    const p = s.to && s.to(),
      a = p && p.getBoundingClientRect(),
      w = tip.offsetWidth,
      h = tip.offsetHeight;
    if (a) {
      top = Math.min(top, a.top);
      low = Math.max(low, a.bottom);
    }
    const y = low + 14 + h < innerHeight - 8 ? low + 14 : top - 14 - h > 8 ? top - 14 - h : innerHeight - h - 12,
      x = Math.max(12, Math.min(innerWidth - w - 12, (to[0] + to[2] - w) / 2));
    tip.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    const c = ((s.at && el.querySelector(s.at)) || el).getBoundingClientRect();
    dot.style.cssText = `left:${c.left + c.width / 2}px;top:${c.top + c.height / 2}px;${a ? `--x:${a.left + a.width / 2 - c.left - c.width / 2}px;--y:${a.top + a.height / 2 - c.top - c.height / 2}px` : ""}`;
  };
  /* only the box and the lit thing answer; anything else gives the box a nudge */
  const guard = (e) => {
    const s = TOUR[k],
      t = e.target;
    if (!t.closest || tip.contains(t)) return;
    const el = s.el(),
      ok = s.ok
        ? t.closest(s.ok) && (!t.closest("[data-prof],[data-sell]") || (s.hold && e.type === "pointerdown"))
        : s.done && el && el.contains(t);
    if (ok && !next) return;
    e.stopImmediatePropagation();
    if (e.type !== "click") return;
    e.preventDefault();
    if (!RM && !next) tip.animate([{ scale: 1 }, { scale: 1.035 }, { scale: 1 }], { duration: 240, easing: "ease-out" });
  };
  const key = (e) => {
    if (e.key === "Escape") {
      e.stopImmediatePropagation();
      end();
    } else if (e.key === "Tab") {
      /* the keyboard goes round in the box and the lit thing */
      const lit = TOUR[k].done && !next ? TOUR[k].el() : null,
        all = [
          ...(lit ? (lit.matches("button") ? [lit] : lit.querySelectorAll("button:not([data-prof]),input")) : []),
          ...tip.querySelectorAll("button:not([hidden])"),
        ],
        i = all.indexOf(document.activeElement);
      e.preventDefault();
      all[(i + (e.shiftKey ? (i < 0 ? 0 : all.length - 1) : 1)) % all.length].focus({ preventScroll: true });
    }
  };
  q(".tr-x").addEventListener("click", end);
  q(".tr-go").addEventListener("click", () => go(k + 1));
  ev.forEach((n) => addEventListener(n, guard, true));
  addEventListener("keydown", key, true);
  tourOn = { end };
  go(0);
  if (tourOn) frame();
}
/* a new manager: signed in, the names are chosen, no runner bought yet and nothing else open. Asked after every render() */
let tourT = 0;
function tourMaybe() {
  const ask = () => {
    if (tourOn || !cloud.ready || !dbOk || !myTeam.trim() || myFlag || pendingJoin || plan.squad.length || state.log.length) return false;
    if (document.querySelector("#modal .modal")) return false;
    try {
      return !localStorage.getItem(TOUR_K);
    } catch (e) {
      return false;
    }
  };
  clearTimeout(tourT);
  if (!ask()) return;
  tourT = setTimeout(() => {
    if (!ask()) return;
    try {
      localStorage.setItem(TOUR_K, "1");
    } catch (e) {}
    tourStart();
  }, 900);
}
