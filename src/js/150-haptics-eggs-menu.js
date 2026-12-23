/* haptics: a short tick on phones for the moments that matter (buy, sell, boost, chips, A/B swaps, tabs).
   Android uses the vibration API. iOS Safari has none, but toggling a hidden switch control gives the system's own
   tick (iOS 17.4+), so that is used there. Desktops and anything else simply do nothing. */
const buzz = (() => {
  const coarse = (() => {
    try {
      return matchMedia("(pointer:coarse)").matches;
    } catch (e) {
      return false;
    }
  })();
  const canVib = typeof navigator.vibrate === "function";
  let lab = null;
  const tick = () => {
    try {
      if (!lab) {
        lab = document.createElement("label");
        lab.setAttribute("aria-hidden", "true");
        lab.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0";
        const i = document.createElement("input");
        i.type = "checkbox";
        i.setAttribute("switch", "");
        i.tabIndex = -1;
        lab.appendChild(i);
        document.body.appendChild(lab);
      }
      lab.click();
    } catch (e) {}
  };
  const P = { tap: [8], ok: [12, 50, 16], big: [22, 40, 30], warn: [30, 60, 30] };
  return (kind) => {
    if (!coarse) return;
    const p = P[kind] || P.tap;
    if (canVib) {
      try {
        navigator.vibrate(p.length > 1 ? p : p[0]);
      } catch (e) {}
      return;
    }
    tick();
    if (p.length > 1) setTimeout(tick, p[0] + p[1]);
  };
})();

/* ---------- orienteering easter eggs: nothing shows until someone finds them ---------- */
const egg = (() => {
  let el = null,
    t = null;
  const toast = (msg, sub) => {
    if (!el) {
      el = document.createElement("div");
      el.className = "egg-toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.innerHTML = esc(msg) + (sub ? `<small>${esc(sub)}</small>` : "");
    el.classList.add("on");
    clearTimeout(t);
    t = setTimeout(() => el.classList.remove("on"), 3200);
  };
  /* 1: tap the compass O in the logo five times and the map is oriented: the needle swings to north */
  let taps = [];
  document.addEventListener(
    "click",
    (e) => {
      const o = e.target.closest && e.target.closest(".logo .ocw");
      if (!o) return;
      const now = Date.now();
      taps = taps.filter((x) => now - x < 2500);
      taps.push(now);
      if (taps.length >= 5) {
        taps = [];
        const lg = o.closest(".logo");
        if (lg.classList.contains("live")) {
          toast("Kartan är orienterad", "Nålen visar redan norr.");
          return;
        }
        lg.classList.remove("north");
        void lg.offsetWidth;
        lg.classList.add("north");
        toast("Kartan är orienterad", "Norr är uppåt. Nu kan du börja springa.");
        setTimeout(() => lg.classList.remove("north"), 6000);
      }
    },
    true,
  );
  /* the compass O is a real compass where the phone has one: the needle points north. Android sends the heading on its
     own; iOS asks for permission on a tap on the logo; a page loaded later in the same visit gets the answer without a
     tap, but only if it asks for it (ask()). Without a sensor the needle keeps its idle spin and rests leaning north-east, as it is drawn (35°), so it turns by -heading-35 to point north. */
  (() => {
    const ocn = () => document.querySelector(".logo .ocn");
    let target = null,
      cur = null,
      raf = 0,
      live = false;
    const scr = () => (screen.orientation ? screen.orientation.angle : window.orientation) || 0;
    /* where the top of the screen points, clockwise from the sensor's zero, however the phone is held: lying down it is the
       screen's upper edge that points, held up it is the back of the phone, in between both agree */
    const RAD = Math.PI / 180;
    const heading = (e, turn) => {
      const a = e.alpha * RAD,
        b = (e.beta || 0) * RAD,
        g = (e.gamma || 0) * RAD,
        t = turn * RAD,
        [sa, ca, sb, cb, sg, cg] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(g), Math.cos(g)],
        east = Math.sin(t) * (ca * cg - sa * sb * sg) - Math.cos(t) * cb * sa - (cg * sa * sb + ca * sg),
        north = Math.sin(t) * (sa * cg + ca * sb * sg) + Math.cos(t) * ca * cb - (sa * sg - ca * cg * sb);
      return Math.atan2(east, north) / RAD;
    };
    const turnTo = (from, to) => ((((to - from + 180) % 360) + 360) % 360) - 180;
    /* now and then the needle still spins a full turn and settles back on north, like the idle spin without a sensor */
    let spin0 = 0;
    const SPIN = 1500,
      back = (t) => {
        const c = 1.4;
        t -= 1;
        return 1 + (c + 1) * t * t * t + c * t * t;
      };
    const spinOff = () => {
      if (!spin0) return 0;
      const t = (performance.now() - spin0) / SPIN;
      if (t >= 1) {
        spin0 = 0;
        return 0;
      }
      return 360 * back(t);
    };
    const step = () => {
      raf = 0;
      const g = ocn();
      if (!g || target === null) return;
      if (cur === null) cur = target;
      const d = turnTo(cur, target);
      cur += Math.abs(d) < 0.3 ? d : d * 0.18;
      g.style.transform = `rotate(${(-cur - 35 + spinOff()).toFixed(1)}deg)`;
      if (Math.abs(d) >= 0.3 || spin0) raf = requestAnimationFrame(step);
    };
    let wait = 0;
    const later = () => {
      clearTimeout(wait);
      if (!live) return;
      wait = setTimeout(
        () => {
          if (live && !document.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
            spin0 = performance.now();
            if (!raf) raf = requestAnimationFrame(step);
          }
          later();
        },
        8000 + Math.random() * 9000,
      );
    };
    let heard = 0;
    const set = (h) => {
      if (!isFinite(h)) return;
      heard = performance.now();
      target = h;
      if (!live) {
        live = true;
        const lg = document.querySelector(".nav .logo");
        if (lg) {
          lg.classList.remove("north");
          lg.classList.add("live");
        }
        later();
      }
      if (!raf) raf = requestAnimationFrame(step);
    };
    /* iOS: the compass is only right when the phone does not stand up, and says -1 when it does not know. The gyro (alpha)
       is right however it is held but starts anywhere, so the compass only sets how far off the gyro is */
    let off = null,
      sure = false;
    const onIos = (e) => {
      const h = e.webkitCompassHeading;
      if (typeof h !== "number") {
        if (e.absolute === true) onAbs(e);
        return;
      }
      const known = h >= 0 && !(e.webkitCompassAccuracy < 0);
      if (typeof e.alpha !== "number") {
        if (known) set(h + scr());
        return;
      }
      const flat = Math.abs(e.beta) < 55 && Math.abs(e.gamma) < 45;
      if (known && (flat || !sure)) {
        const o = h - heading(e, 0);
        off = off === null || (flat && !sure) ? o : off + turnTo(off, o) * 0.08;
        sure = sure || flat;
      }
      if (off !== null) set(heading(e, scr()) + off);
    };
    const onAbs = (e) => {
      if (e.absolute !== false && typeof e.alpha === "number") set(heading(e, scr()));
    };
    if ("ondeviceorientationabsolute" in window) addEventListener("deviceorientationabsolute", onAbs);
    else addEventListener("deviceorientation", onIos);
    /* without a tap this never shows a question: it is a yes when the answer was yes before, otherwise an error */
    const ask = () => {
      const D = window.DeviceOrientationEvent;
      if (D && typeof D.requestPermission === "function") D.requestPermission().catch(() => {});
    };
    ask();
    document.addEventListener("click", (e) => !live && e.target.closest && e.target.closest(".nav .logo") && ask(), true);
    /* back from another app: start over from the compass, and if it stays silent do not leave the needle on an old answer */
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return;
      const t = performance.now();
      sure = false;
      ask();
      setTimeout(() => {
        if (!live || heard > t || document.hidden) return;
        live = false;
        cur = target = off = null;
        const g = ocn(),
          lg = document.querySelector(".nav .logo");
        if (g) g.style.transform = "";
        if (lg) lg.classList.remove("live");
      }, 3000);
    });
  })();
  /* 2: search for "pannlampa" or "natt" and it is a night race: the page goes dark, a head torch sweeps across, then the lights come back */
  let nightOn = false;
  const night = () => {
    if (nightOn) return;
    nightOn = true;
    const n = document.createElement("div");
    n.className = "egg-night";
    n.innerHTML = "<i></i>";
    document.body.appendChild(n);
    requestAnimationFrame(() => n.classList.add("on"));
    toast("Nattorientering", "Pannlampan är tänd.");
    setTimeout(() => {
      n.classList.remove("on");
      setTimeout(() => {
        n.remove();
        nightOn = false;
      }, 600);
    }, 4300);
  };
  return { toast, night };
})();

/* the header menu: every page, then rules and contact */
const HM_ITEMS = [
  ["home", "Hem"],
  ["team", "Lag"],
  ["rounds", "Poäng"],
  ["leagues", "Ligor"],
  ["profile", "Profil"],
];
const HM_ICON = {
  home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
  team: '<circle cx="12" cy="8.8" r="3.3"/><path d="M5.6 20.5c0-3.6 2.9-5.9 6.4-5.9s6.4 2.3 6.4 5.9"/>',
  rounds: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
  leagues: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 6h3v1a3 3 0 0 1-3 3M7 6H4v1a3 3 0 0 0 3 3"/>',
  profile: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.2-2 3.2-3 5.5-3s4.3 1 5.5 3"/>',
  rules: '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>',
  contact: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
};
if (DX)
  HM_ICON.team =
    '<circle cx="12" cy="8" r="3"/><path d="M6.8 19.5v-1.2a5.2 5.2 0 0 1 10.4 0v1.2"/><path d="M6.6 10.6a2.4 2.4 0 1 1 .9-4.4M17.4 10.6a2.4 2.4 0 1 0-.9-4.4M2.5 17.5c0-2 1-3.5 2.8-4M21.5 17.5c0-2-1-3.5-2.8-4"/>';
HM_ICON.out = '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 8l-4 4 4 4M6 12h10"/>';
HM_ICON.idea = PF_IC.idea;
const hmSvg = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${HM_ICON[k]}</svg>`;
function hmOpen(open) {
  const b = $("#hmenu"),
    p = $("#hmenuPop");
  if (!b || !p) return;
  if (open) {
    const nm = mgrName || (cloud.email || "").split("@")[0] || "",
      tm = myTeam || "";
    const row = (at, ic, l, cls) =>
      `<button type="button" role="menuitem"${cls ? ` class="${cls}"` : ""} ${at}><i class="hm-ic" aria-hidden="true">${hmSvg(ic)}</i>${l}</button>`;
    p.innerHTML =
      (dbOk
        ? `<button type="button" role="menuitem" class="hm-who" data-hmtab="profile"><span class="dot">${myAv ? `<img src="${esc(avPublic(myAv))}" alt="">` : esc((tm || nm || "?").slice(0, 1).toUpperCase())}</span><span><b>${esc(tm || nm)}</b>${tm ? `<small>${esc(nm)}</small>` : ""}</span></button>`
        : "") +
      `<div class="hm-l">${HM_ITEMS.map(([k, l]) => row(`data-hmtab="${k}" aria-current="${tab === k ? "page" : "false"}"`, k, l)).join("")}
      <hr>${dbOk ? row('data-hminfo="tips"', "idea", "Tipsa oss") : ""}${row('data-hminfo="menu"', "rules", "Regler och villkor")}${row('data-hminfo="contact"', "contact", "Kontakt")}
      ${dbOk ? `<hr>${row('data-hmout="1"', "out", "Logga ut", "hm-out")}` : ""}</div>`;
  }
  p.hidden = !open;
  b.setAttribute("aria-expanded", open ? "true" : "false");
}
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest && e.target.closest("#hmenu");
    if (b) {
      hmOpen($("#hmenuPop").hidden);
      return;
    }
    const it = e.target.closest && e.target.closest("#hmenuPop button");
    if (it) {
      hmOpen(false);
      if (it.dataset.hmtab) {
        const k = it.dataset.hmtab;
        if (k === "profile" && !dbOk) authMode = authMode || "in";
        if (tab !== k)
          nav(() => {
            tab = k;
            if (k === "leagues") lgOpen = null;
          });
        else toTop();
      } else if (it.dataset.hmout) {
        if (window.__DEMO) demoOut();
        else signOutAll();
      } else if (it.dataset.hminfo === "menu") infoMenu();
      else if (it.dataset.hminfo === "tips") {
        fbMsg = "";
        fbSheet();
      } else infoSheet("contact");
      return;
    }
    if (!e.target.closest || !e.target.closest("#hmenuPop")) hmOpen(false);
  },
  true,
);
document.getElementById("sbOut").addEventListener("click", () => {
  if (window.__DEMO) demoOut();
  else signOutAll();
});
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest && e.target.closest("[data-sblg]");
    if (!b) return;
    const c = b.dataset.sblg;
    if (tab === "leagues" && lgOpen === c) {
      toTop();
      return;
    }
    nav(() => {
      tab = "leagues";
      lgOpen = c;
    });
    if (typeof watchLeague === "function")
      try {
        watchLeague(c);
      } catch (e) {}
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("#hmenuPop") && !$("#hmenuPop").hidden) {
    hmOpen(false);
    $("#hmenu").focus();
  }
});

/* the footer buttons sit at the bottom of the screen: the page area is at least the screen minus the header above it
   (none beside the desktop sidebar) and the room kept for the bottom menu */
function fitFooter() {
  const c = document.querySelector("body>.container"),
    n = document.querySelector("header.nav");
  if (!c || !n) return;
  const side = matchMedia("(min-width:1100px)").matches,
    hh = side ? 0 : n.offsetHeight,
    pb = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
  c.style.setProperty("--fill-off", Math.round(hh + pb) + "px");
}
addEventListener("resize", fitFooter, { passive: true });
