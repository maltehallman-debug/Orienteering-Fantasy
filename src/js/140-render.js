let enterUntil = 0,
  animNext = true,
  justAdded = null,
  justBoosted = null,
  enterTimer = null,
  justLocked = false;
const shown0 = {};
function countUp() {
  document.querySelectorAll("[data-count]").forEach((el) => {
    const to = +el.dataset.count,
      key = el.dataset.key,
      suf = el.dataset.suf || "",
      from = shown0[key];
    shown0[key] = to;
    if (RM || document.body.classList.contains("navx") || (from === undefined && !document.body.classList.contains("enter")) || from === to)
      return;
    const a = from === undefined ? 0 : from,
      t0 = performance.now(),
      dur = 1600;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur),
        e = 1 - Math.pow(1 - k, 4);
      if (!el.isConnected) return;
      el.textContent = (a + (to - a) * e).toFixed(suf === "k" ? 1 : 0) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = a.toFixed(suf === "k" ? 1 : 0) + suf;
    requestAnimationFrame(step);
  });
}
/* page changes follow the tab order: the page you leave slides away from where you are going and out of focus
   (240ms, ease-out), then the new one is built and its parts come in from that side.
   Plain animations on the content (not the View Transitions API, which hides the new page until it is complete). */
let leaving = false,
  navNext = false;
/* after a page change the new page is shown as it is: every entrance animation and transition on it jumps to its end.
   Those that follow the scroll are left alone: finish() would move their start and freeze them for good */
const PAGE_SEL = "#view,#hero,#facts,#course,.bigpills,.fanline";
function settlePage() {
  try {
    document.getAnimations().forEach((a) => {
      if (a.timeline !== document.timeline) return;
      const t = a.effect && a.effect.target;
      if (!t || !t.closest || !t.closest(PAGE_SEL) || a.animationName === "ghLine" || (DX && /^dxM/.test(a.animationName || a.id || "")))
        return;
      const it = a.effect.getTiming().iterations;
      if (it === Infinity) return;
      try {
        a.finish();
      } catch (e) {}
    });
  } catch (e) {}
}
let blinkQ = 0;
function syncBlink() {
  try {
    document.getAnimations().forEach((a) => {
      if (a.animationName === "blink" && a.startTime !== 0) a.startTime = 0;
    });
  } catch (e) {}
}
try {
  new MutationObserver(() => {
    if (!blinkQ) {
      blinkQ = 1;
      requestAnimationFrame(() => {
        blinkQ = 0;
        syncBlink();
      });
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
} catch (e) {}
function signOutAll() {
  if (!cloud.sb) return;
  cloud.ready = false;
  resetLocal();
  sqStore = {};
  sqMem = {};
  pfCache.clear();
  try {
    localStorage.removeItem(SQK);
  } catch (e) {}
  localUid = null;
  try {
    localStorage.removeItem(KEY);
  } catch (e) {}
  tab = "profile";
  /* never wait on Supabase alone: in some browsers signOut can hang on its storage lock. Give it a moment, then drop the
     saved session ourselves and start the page afresh (signed out, so the beta gate shows) */
  const done = () => {
    try {
      Object.keys(localStorage)
        .filter((k) => /^sb-.*-auth-token/.test(k))
        .forEach((k) => localStorage.removeItem(k));
    } catch (e) {}
    location.replace(location.origin + location.pathname);
  };
  Promise.race([cloud.sb.auth.signOut({ scope: "local" }).catch(() => {}), new Promise((r) => setTimeout(r, 1500))]).then(done, done);
}
let navved = false; /* the player has moved between pages since the start */
function nav(apply) {
  navved = true;
  const from = STAGE_TAB[lastTab];
  /* the old page stays on screen while the new one is built (no fade-out, so never a blank screen), then the new one
     is swapped in and fades up as one block */
  apply();
  animNext = true;
  navNext = !RM;
  try {
    window.scrollTo(0, 0);
  } catch (e) {}
  render();
  settlePage();
  pageFrom(from, STAGE_TAB[tab]);
  requestAnimationFrame(() => {
    settlePage();
    requestAnimationFrame(settlePage);
  });
  setTimeout(settlePage, 120);
}
/* the new page comes in from where the runner on the map is heading: its boxes one after another, the title a little further.
   They only slide, so glass and photos show from the first frame ("dxM": settlePage leaves them alone) */
function pageFrom(from, to) {
  if (RM || !MAP || from === undefined || to === undefined || from === to) return;
  const dir = to > from ? 1 : -1,
    wide = innerWidth > 760 ? 54 : 34;
  const slide = (el, d, k) =>
    el.animate([{ transform: `translate3d(${dir * d}px,0,0)` }, { transform: "none" }], {
      id: "dxMpage",
      duration: 640,
      delay: Math.min(k, 6) * 42,
      easing: "cubic-bezier(.16,1,.3,1)",
      fill: "backwards",
      composite: "add",
    });
  document.querySelectorAll("#hero h1,#view>h2").forEach((el) => slide(el, wide * 1.5, 0));
  let k = 0;
  for (const el of document.querySelectorAll("#facts>div,#view>*:not(h2),#view .hm-side>*")) {
    const r = el.getBoundingClientRect();
    if (r.height && r.top < innerHeight) slide(el, wide, k++);
  }
}
/* the parts above the page (intro, numbers, course, account button) are redrawn on every render, and many renders come
   in the first seconds (the login, photos, leagues answering). Writing them only when they changed, and then patching
   them in place, keeps their entrance animations from starting over; a fresh page (a new tab, the first paint) still
   builds them anew so they play once. */
let freshPaint = true;
function setHTML(el, html) {
  if (!el) return;
  if (!freshPaint && el._h === html) return;
  const had = el._h !== undefined && el.firstChild;
  el._h = html;
  if (freshPaint || !had) {
    el.innerHTML = html;
    return;
  }
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  morphKids(el, tmp);
}
/* a small DOM morph: keeps every node that is still there, changes only what differs */
let lastTab = null;
const KEEPCLS = ["rv", "rv-in", "rv-up", "settled", "tilt", "lean", "fly", "ok"]; /* "ok": a photo that has loaded */
function morphNode(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || (a.nodeType === 1 && (a.dataset.card || "") !== (b.dataset.card || ""))) {
    a.replaceWith(b);
    return;
  }
  if (a.nodeType !== 1) {
    if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue;
    return;
  }
  for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
  for (const at of [...b.attributes]) {
    let v = at.value;
    if (at.name === "class") {
      const keep = KEEPCLS.filter((c) => a.classList.contains(c));
      if (keep.length) v = (v + " " + keep.join(" ")).trim();
    }
    if (a.getAttribute(at.name) !== v) a.setAttribute(at.name, v);
  }
  if ((a.tagName === "INPUT" || a.tagName === "TEXTAREA") && a !== document.activeElement && a.value !== b.value) a.value = b.value;
  if (a.tagName === "INPUT" && a.checked !== b.checked) a.checked = b.checked;
  /* read before its options are moved over */
  const sel = a.tagName === "SELECT" ? b.value : null;
  morphKids(a, b);
  if (sel !== null && a.value !== sel) a.value = sel;
}
/* the runner list: rows are matched by runner, not by place, and a row that stays is never moved or replaced (Safari
   repaints a moved photo a frame late, so the list would blink). New rows are put in where they belong. */
function morphRows(a, b) {
  const old = new Map();
  for (const n of a.children) if (n.dataset.v !== undefined) old.set(n.dataset.v, n);
  const want = [...b.children].map((n) => {
    const o = n.dataset.v !== undefined && old.get(n.dataset.v);
    if (o) {
      old.delete(n.dataset.v);
      morphNode(o, n);
      return o;
    }
    return n;
  });
  [...a.children].forEach((n) => {
    if (!want.includes(n)) n.remove();
  });
  let cur = a.firstElementChild;
  for (const n of want) {
    if (n === cur) {
      cur = cur.nextElementSibling;
      continue;
    }
    if (n.parentNode === a && n.dataset.v === undefined) {
      a.insertBefore(n, cur);
      continue;
    }
    if (n.parentNode === a) {
      /* an old row out of order: put the rows before it in instead of moving it */ a.insertBefore(n, cur);
      continue;
    }
    a.insertBefore(n, cur);
  }
}
function morphKids(a, b) {
  if (a.id === "mrows") {
    morphRows(a, b);
    return;
  }
  const na = [...a.childNodes],
    nb = [...b.childNodes];
  for (let k = 0; k < nb.length; k++) {
    if (k < na.length) morphNode(na[k], nb[k]);
    else a.appendChild(nb[k]);
  }
  for (let k = nb.length; k < na.length; k++) na[k].remove();
}
/* browser history: every tab (and an open league) is a step in the browser's history, and an open sheet is one more,
   so swiping back from the left edge, the back button or Android's back gesture goes back one step inside the site
   instead of leaving it. The address stays the same. */
let histPop = false,
  histCur = null;
const histKey = () => tab + "|" + (tab === "leagues" && lgOpen ? lgOpen : "");
function histSync() {
  if (histPop) return;
  const k = histKey(),
    st = history.state || {};
  try {
    if (histCur === null) {
      histCur = k;
      history.replaceState({ fo: k }, "");
      return;
    }
    if (st.sheet && !document.querySelector("#modal .modal")) {
      histPop = true;
      history.back();
      setTimeout(() => {
        histPop = false;
        histSync();
      }, 60);
      return;
    } /* a sheet closed without going back */
    if (k !== histCur) {
      histCur = k;
      if (st.sheet) history.replaceState({ fo: k }, "");
      else history.pushState({ fo: k }, "");
    }
  } catch (e) {}
}
addEventListener("popstate", (e) => {
  const st = e.state || {};
  if (document.querySelector("#modal .modal") && !st.sheet) {
    closeModal(true);
    profileOpen = null;
    phForm = null;
    phMsg = "";
  }
  if (!st.fo || histPop) return;
  if (st.fo !== histKey()) {
    const [t, l] = st.fo.split("|");
    histPop = true;
    histCur = st.fo;
    try {
      nav(() => {
        tab = t;
        lgOpen = l || null;
      });
    } finally {
      histPop = false;
    }
  } else histCur = st.fo;
});
/* the guest start page: its numbers count up the first time they come into view, and on a computer with a mouse the
   three cards in the hero lean toward the pointer (each column at its own depth) */
let ghPar = null;
function ghFx() {
  const v = document.getElementById("view"),
    hero = v && v.querySelector(".gh-intro");
  if (!hero) {
    if (ghPar) {
      removeEventListener("pointermove", ghPar);
      ghPar = null;
    }
    return;
  }
  if (RM) return;
  const nums = [...v.querySelectorAll("[data-ghn]:not([data-ghd])")];
  const run = (el) => {
    el.dataset.ghd = 1;
    const to = +el.dataset.ghn,
      t0 = performance.now(),
      dur = 1400;
    const fmt = el.dataset.f,
      f = (n) => ((n = Math.round(n)), fmt === "m" ? fm(n) : fmt === "p" ? fp(n) : n.toLocaleString("sv-SE"));
    const step = (t) => {
      if (!el.isConnected) return;
      const k = Math.min(1, (t - t0) / dur),
        e = 1 - Math.pow(1 - k, 4);
      el.textContent = f(to * e);
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = f(0);
    requestAnimationFrame(step);
  };
  if (nums.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            io.unobserve(e.target);
            run(e.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    nums.forEach((el) => {
      el.dataset.ghd = 1;
      io.observe(el);
    });
  }
  if (ghPar || !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  let raf = 0,
    px = 0,
    py = 0;
  ghPar = (e) => {
    px = e.clientX / innerWidth - 0.5;
    py = e.clientY / innerHeight - 0.5;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const h = document.querySelector("#view .gh-hc");
      if (!h) return;
      const r = h.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      h.style.setProperty("--pry", (px * 10).toFixed(2) + "deg");
      h.style.setProperty("--prx", (-py * 8).toFixed(2) + "deg");
      h.style.setProperty("--ppx", (px * 1.4).toFixed(3));
      h.style.setProperty("--ppy", (py * 1.4).toFixed(3));
    });
  };
  addEventListener("pointermove", ghPar, { passive: true });
}
function render() {
  if (leaving) return;
  histSync();
  tipTurn();
  fitFooter();
  setTimeout(liveCount, 0); /* the page change will draw the latest state when it lands */
  flipCapture();
  const now = performance.now();
  const opening = animNext && !RM;
  const viaNav = opening && navNext;
  navNext = false;
  document.body.classList.toggle("navx", viaNav);
  if (opening) {
    const len = viaNav ? 1300 : 2600;
    enterUntil = now + len;
    clearTimeout(enterTimer);
    enterTimer = setTimeout(() => {
      document.body.classList.remove("enter", "navx");
      document.body.style.removeProperty("--dx");
      document.body.style.removeProperty("--dy");
    }, len + 50);
  }
  freshPaint = opening || lastTab !== tab;
  animNext = false;
  document.body.classList.toggle("enter", now < enterUntil);
  renderHero();
  renderTicker();
  renderCourse();
  renderTabs();
  renderFacts();
  /* after a page change the intro is simply there (it slides in with the page); it plays its own entrance on the first load */
  if (opening) $("#hero").classList.toggle("still", viaNav);
  if (tab === "season") tab = "profile";
  const html =
    tab === "home"
      ? homeView()
      : tab === "team"
        ? teamView()
        : tab === "rounds"
          ? (MAP ? `<h2 style="margin-top:0">Poäng</h2>` : "") + roundsView()
          : tab === "leagues"
            ? leaguesView()
            : tab === "profile"
              ? profileView()
              : tab === "ch" && PACKS_ON
                ? challengesView()
                : rulesPage();
  /* on the same tab, patch the page in place: the cards stay painted (and their photos loaded) instead of being rebuilt,
     which phones showed as the cards blinking out for a moment after a tap */
  const v = $("#view"),
    same = tab === lastTab && !opening && v.firstChild,
    rails = same ? [...v.querySelectorAll(".rail,.hm-rail")].map((x) => x.scrollLeft) : [];
  if (same) {
    const t = document.createElement("div");
    t.innerHTML = html;
    morphKids(v, t);
  } else v.innerHTML = html;
  lastTab = tab;
  if (rails.length)
    v.querySelectorAll(".rail,.hm-rail").forEach((x, k) => {
      if (rails[k] !== undefined && Math.abs(x.scrollLeft - rails[k]) > 1) x.scrollLeft = rails[k];
    });
  freshPaint = false;
  justAdded = null;
  justBoosted = null;
  justLocked = false;
  justChip = null;
  countUp();
  flip();
  armReveals();
  vInit();
  ghFx();
  if (DX) dxAfter();
  if (MAP) stageSync();
  tourMaybe();
}
