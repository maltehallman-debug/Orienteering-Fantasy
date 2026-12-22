/* ---------- course strip ---------- */
/* the course line over the points page is switched off */
function renderCourse() {
  setHTML($("#course"), "");
}

/* ---------- chrome ---------- */
/* the tab indicator: one bar (desktop) or pill (phone) that glides to the selected tab, transform only */
function placeInd() {
  ["#tabs", "#tabbar"].forEach((sel) => {
    const el = $(sel),
      ind = el && el.querySelector(".ind"),
      b = el && el.querySelector('[aria-selected="true"]');
    if (!ind || !b || !el.offsetWidth) return;
    if (sel === "#tabs") {
      ind.style.transform = `translateX(${b.offsetLeft + 13}px) scaleX(${Math.max(0, b.offsetWidth - 26)})`;
    } else {
      const x = b.offsetLeft + (b.offsetWidth - (ind.offsetWidth || 56)) / 2,
        o = ind._x;
      ind._x = x;
      ind.style.transform = `translateX(${x.toFixed(1)}px)`;
      /* the lens slides from tab to tab and stretches on the way, like iOS; reduced motion gets a short plain slide */
      if (o != null && Math.abs(o - x) > 1 && ind.classList.contains("on") && ind.animate) {
        if (ind._a) ind._a.cancel();
        const m = (o + x) / 2;
        ind._a = ind.animate(
          RM
            ? [{ transform: `translateX(${o}px)` }, { transform: `translateX(${x}px)` }]
            : [
                { transform: `translateX(${o}px) scale(1,1)` },
                { transform: `translateX(${m}px) scale(1.22,.9)`, offset: 0.4 },
                { transform: `translateX(${x}px) scale(1,1)` },
              ],
          { duration: RM ? 180 : 520, easing: RM ? "ease-out" : "cubic-bezier(.3,1.25,.5,1)" },
        );
      }
    }
    if (!ind.classList.contains("on")) requestAnimationFrame(() => ind.classList.add("on"));
  });
}
addEventListener("resize", () => placeInd(), { passive: true });
/* the tab bar: a finger pressed on it and slid sideways drags the glass lens (it lifts and follows); letting go over a
   tab opens it. A plain tap is an ordinary click. */
(() => {
  const bar = document.getElementById("tabbar");
  if (!bar || !window.PointerEvent) return;
  let d = null,
    skipUntil = 0;
  const tabAt = (x) =>
    [...bar.querySelectorAll("[data-tab]")].find((t) => {
      const r = t.getBoundingClientRect();
      return x >= r.left && x <= r.right;
    });
  bar.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const ind = bar.querySelector(".ind");
    if (!ind) return;
    d = { id: e.pointerId, x0: e.clientX, moved: false, ind, r: bar.getBoundingClientRect(), w: ind.offsetWidth };
  });
  bar.addEventListener("pointermove", (e) => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x0) < 8) return;
      d.moved = true;
      try {
        bar.setPointerCapture(e.pointerId);
      } catch (_) {}
      if (d.ind._a) d.ind._a.cancel();
      d.ind.classList.add("lift");
      bar.classList.add("dragging");
    }
    const x = Math.max(4, Math.min(d.r.width - d.w - 4, e.clientX - d.r.left - d.w / 2));
    d.x = x;
    d.ind.style.transform = `translateX(${x.toFixed(1)}px)`;
    const t = tabAt(e.clientX);
    bar.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("hov", b === t));
  });
  const end = (e) => {
    if (!d || e.pointerId !== d.id) return;
    const g = d;
    d = null;
    if (!g.moved) return;
    g.ind.classList.remove("lift");
    bar.classList.remove("dragging");
    bar.querySelectorAll(".hov").forEach((b) => b.classList.remove("hov"));
    g.ind._x = g.x;
    const t = e.type === "pointerup" && tabAt(e.clientX);
    skipUntil = Date.now() + 400;
    if (t) t.click();
    placeInd();
  };
  bar.addEventListener("pointerup", end);
  bar.addEventListener("pointercancel", end);
  /* the click the browser sends after a drag is not a tap */
  bar.addEventListener(
    "click",
    (e) => {
      if (e.isTrusted && Date.now() < skipUntil) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
})();
try {
  document.fonts.ready.then(() => placeInd());
} catch (e) {}
(() => {
  const bar = document.getElementById("tabbar");
  if (!bar) return;
  let last = scrollY,
    acc = 0;
  const set = (m) => {
    if (bar.classList.contains("tb-mini") === m) return;
    if (m) {
      const b = bar.querySelector('[aria-selected="true"]');
      if (b) bar.style.setProperty("--tbx", (30 - (b.offsetLeft + b.offsetWidth / 2)).toFixed(1) + "px");
    }
    bar.classList.toggle("tb-mini", m);
  };
  addEventListener(
    "scroll",
    () => {
      const y = scrollY,
        dy = y - last;
      last = y;
      if (Math.sign(dy) !== Math.sign(acc)) acc = 0;
      acc += dy;
      if (y < 80 || acc < -24) set(false);
      else if (acc > 36) set(true);
    },
    { passive: true },
  );
  bar.addEventListener(
    "click",
    (e) => {
      if (bar.classList.contains("tb-mini")) {
        e.preventDefault();
        e.stopPropagation();
        set(false);
      }
    },
    true,
  );
  window.tabbarOpen = () => set(false);
})();
function renderTabs() {
  const t = [
      ["home", "Hem"],
      ["team", "Lag"],
      ["rounds", "Poäng"],
      ["leagues", "Ligor"],
      ["profile", "Profil"],
    ],
    I = {
      home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
      team: '<circle cx="12" cy="8.8" r="3.3"/><path d="M5.6 20.5c0-3.6 2.9-5.9 6.4-5.9s6.4 2.3 6.4 5.9"/><circle cx="5.4" cy="7" r="2.4"/><path d="M1.6 16.4c0-2.6 1.7-4.3 3.9-4.3 1 0 1.9.3 2.6.9"/><circle cx="18.6" cy="7" r="2.4"/><path d="M22.4 16.4c0-2.6-1.7-4.3-3.9-4.3-1 0-1.9.3-2.6.9"/>',
      rounds: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
      leagues: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 6h3v1a3 3 0 0 1-3 3M7 6H4v1a3 3 0 0 0 3 3"/>',
      rules: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
      profile: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.2-2 3.2-3 5.5-3s4.3 1 5.5 3"/>',
    };
  if (PACKS_ON) {
    t[4] = ["ch", "Utmaningar"];
    I.ch = '<path d="M5 21V4M5 4h13l-3 4.5L18 13H5"/>';
  }
  const html = t
    .map(
      ([k, l]) =>
        `<button aria-current="${tab === k ? "page" : "false"}" aria-selected="${tab === k}" data-tab="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg><span>${l}</span></button>`,
    )
    .join("");
  /* the sidebar's live points during a round (desktop) */
  const sv = $("#sbLive");
  if (sv) {
    let r = -1;
    if (isLive()) for (let q = LIVE; q < E.R; q++) if (hasStarted(q) && !isFinal(q) && !D.rounds[q].skip) r = q;
    const e = r >= 0 ? state.log.find((l) => l.round === r) : null;
    sv.hidden = !e;
    const h = e
      ? `<span class="sb-lv-k"><i aria-hidden="true"></i>Live · ${esc(rdName(D.rounds[r]))}</span><b>${fp(e.total)}<small>p</small></b>`
      : "";
    if (sv.innerHTML !== h) sv.innerHTML = h;
  }
  {
    const so = $("#sbOut");
    if (so) so.hidden = !inUI();
  }
  /* the sidebar's list of my leagues (desktop) */
  const sl = $("#sbLeagues");
  if (sl) {
    const L = dbOk ? myLeagues.filter((c) => c !== "DEMO") : [];
    sl.hidden = !L.length;
    const h = L.length
      ? `<span class="sb-h">Dina ligor</span>` +
        L.map(
          (c) =>
            `<button type="button" data-sblg="${esc(c)}" aria-current="${tab === "leagues" && lgOpen === c ? "page" : "false"}"><i aria-hidden="true">${esc(lgName(c).slice(0, 1).toUpperCase())}</i><span>${esc(lgName(c))}</span></button>`,
        ).join("")
      : "";
    if (sl.innerHTML !== h) sl.innerHTML = h;
  }
  ["#tabs", "#tabbar"].forEach((sel) => {
    const el = $(sel);
    if (!el.querySelector("[data-tab]")) el.innerHTML = html + '<i class="ind" aria-hidden="true"></i>';
    el.querySelectorAll("[data-tab]").forEach((b) => {
      const on = b.dataset.tab === tab;
      b.setAttribute("aria-selected", on);
      b.setAttribute("aria-current", on ? "page" : "false");
    });
  });
  placeInd();
  pxBadge();
  const m = $("#mgr");
  if (inUI()) {
    const nm = mgrName || cloud.email.split("@")[0] || "Konto",
      tm = myTeam || "";
    m.className = "acct";
    setHTML(
      m,
      `<span class="who"><b>${esc(tm || nm)}</b>${PACKS_ON ? `<small class="px-pf">Din profil ›</small>` : tm ? `<small>${esc(nm)}</small>` : ""}</span>${myAv ? `<span class="dot ph"><img src="${esc(avPublic(myAv))}" alt=""></span>` : `<span class="dot">${esc((tm || nm).slice(0, 1).toUpperCase())}</span>`}${PACKS_ON ? '<span class="px-pl">Profil</span>' : ""}${adminOn() && pendingPhotos.length ? `<span class="badge" title="Foton som väntar på godkännande">${pendingPhotos.length}</span>` : ""}`,
    );
    m.title = "Din profil";
    m.setAttribute("aria-label", "Din profil: " + (tm ? tm + ", " : "") + nm);
  } else {
    m.className = "out";
    setHTML(m, "Logga in");
    m.title = "Logga in eller skapa ett konto";
    m.setAttribute("aria-label", "Logga in eller skapa ett konto");
  }
}
/* demo: Budget, Banken and Trupp roll from the old number to the new one when you buy or sell */
const dxNums = {};
function dxRoll() {
  document.querySelectorAll("#facts>div,#factsMini>div").forEach((d) => {
    const k = d.parentNode.id + (d.querySelector("span") || {}).textContent,
      b = d.querySelector("b");
    if (!b) return;
    const t = b.textContent,
      m = t.match(/^(€?)([−-]?)(\d[\d\s\u00a0]*)(.*)$/);
    if (!m) return;
    const to = +m[3].replace(/\D/g, ""),
      v = m[2] ? -to : to,
      from = dxNums[k];
    dxNums[k] = v;
    if (from === undefined || from === v || RM) return;
    const pre = m[1],
      suf = m[4],
      t0 = performance.now(),
      dur = Math.min(900, 520 + Math.abs(v - from) * 0.12),
      tok = (b._dxr = (b._dxr || 0) + 1);
    const fmt = (n) => {
      n = pre ? Math.round(n / 10) * 10 : Math.round(n);
      return pre + (n < 0 ? "−" : "") + Math.abs(n).toLocaleString("sv-SE");
    };
    const f = document.getElementById("facts");
    if (f) f.setAttribute("aria-busy", "true");
    const step = (n) => {
      if (!b.isConnected || b._dxr !== tok) return;
      const q = Math.min(1, (n - t0) / dur),
        e = 1 - Math.pow(1 - q, 3);
      b.textContent = q < 1 ? fmt(from + (v - from) * e) + suf : t;
      if (q < 1) requestAnimationFrame(step);
      else if (f) f.removeAttribute("aria-busy");
    };
    requestAnimationFrame(step);
  });
}
function renderFacts() {
  if (tab !== "team" || done()) {
    setHTML($("#facts"), "");
    return;
  }
  const bank = done() ? state.bank : E.bankAfter(state, plan.squad);

  /* the budget is what the last squad is worth after this week's price changes plus the bank: everyone starts with
     the same at Sverigepremiären, and from then on it grows or shrinks with the runners' prices */
  const budget = state.bank + state.squad.reduce((a, i) => a + E.price(i, pr()), 0);
  setHTML(
    $("#facts"),
    `<div><span>Poäng</span><b>${fp(state.total)}</b></div>
   <div><span>Budget</span><b>${fm(budget)}</b></div>
   <div><span>Banken</span><b class="${bank < 0 ? "dn" : ""}">${fm(bank)}</b></div>
   <div><span>Trupp</span><b>${plan.squad.length}/${D.squad}</b></div>`,
  );
  setHTML(
    $("#factsMini"),
    `<div><span>Poäng</span><b>${fp(state.total)}</b></div><div><span>Banken</span><b class="${bank < 0 ? "dn" : ""}">${fm(bank)}</b></div><div><span>Trupp</span><b>${plan.squad.length}/${D.squad}</b></div>`,
  );
  miniFacts();
  if (DX) dxRoll();
}
/* when the yellow numbers strip scrolls up under the menu, a slim copy with the three that matter slides out from
   under the menu and stays there; it goes again when the strip comes back into view */
function miniFacts() {
  const m = $("#factsMini"),
    f = $("#facts"),
    n = document.querySelector("header.nav");
  if (!m || !n) return;
  const nb = matchMedia("(min-width:1100px)").matches
    ? 0
    : Math.max(0, n.getBoundingClientRect().bottom); /* the sidebar has no bottom edge over the page */
  const show = tab === "team" && !!(f && f.firstChild) && f.getBoundingClientRect().bottom < nb + 4;
  if (show && m.style.top !== nb + "px") m.style.top = nb + "px";
  if (m.classList.contains("show") !== show) m.classList.toggle("show", show);
  if (show) lgPills();
  lgBar();
}
addEventListener(
  "scroll",
  () => {
    if (!miniFacts.raf)
      miniFacts.raf = requestAnimationFrame(() => {
        miniFacts.raf = 0;
        miniFacts();
      });
  },
  { passive: true },
);
addEventListener("resize", () => miniFacts(), { passive: true });
/* glass on the slim pills, in Blink: the page behind is bent toward the rim like a lens, with a touch of colour
   split, then lightly blurred. Safari and Firefox paint nothing for an SVG backdrop filter (and Safari still parses
   it, so it can't be feature-tested), so they keep the plain clear glass from the stylesheet. */
const lgOk = (() => {
  try {
    return "userAgentData" in navigator && !matchMedia("(prefers-reduced-transparency:reduce)").matches;
  } catch (e) {
    return false;
  }
})();
document.documentElement.classList.toggle("lg-css", !lgOk);
const lgMade = {};
/* the lens for a w × h box with rounded corners; without `rad` it is a capsule */
function lgMap(w, h, rad) {
  const r = Math.min(rad || h / 2, w / 2, h / 2),
    k = w + "x" + h + "x" + r;
  if (lgMade[k]) return lgMade[k];
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d"),
    im = g.createImageData(w, h),
    d = im.data;
  const band = Math.min(r * 0.75, 11);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const px = x + 0.5,
        py = y + 0.5,
        cx = Math.min(Math.max(px, r), w - r),
        cy = Math.min(Math.max(py, r), h - r);
      let dx = px - cx,
        dy = py - cy;
      /* in the straight middle part the nearest edge decides */
      const inner = !dx && !dy ? Math.min(cx, w - cx, cy, h - cy) : 0;
      if (inner) {
        if (inner === cy) dy = -1;
        else if (inner === h - cy) dy = 1;
        else dx = inner === cx ? -1 : 1;
      }
      const l = Math.hypot(dx, dy) || 1e-6;
      const dist = inner || r - l;
      let vx = 0,
        vy = 0;
      if (dist < band) {
        const t = 1 - Math.max(0, dist) / band,
          m = t * t * t;
        vx = (-dx / l) * m;
        vy = (-dy / l) * m;
      }
      const i = (y * w + x) * 4;
      d[i] = 128 + vx * 127;
      d[i + 1] = 128 + vy * 127;
      d[i + 2] = 128;
      d[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const id = "lg" + Object.keys(lgMade).length,
    url = c.toDataURL();
  const ch = (n, sc) =>
    `<feDisplacementMap in="b" in2="m" scale="${sc}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/>` +
    `<feColorMatrix in="d${n}" type="matrix" values="${n === "r" ? "1 0 0 0 0 0 0 0 0 0 0 0 0 0 0" : n === "g" ? "0 0 0 0 0 0 1 0 0 0 0 0 0 0 0" : "0 0 0 0 0 0 0 0 0 0 0 0 1 0 0"} 0 0 0 1 0" result="c${n}"/>`;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.style.position = "absolute";
  svg.innerHTML = `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
    <feImage href="${url}" x="0" y="0" width="${w}" height="${h}" result="m" preserveAspectRatio="none"/>
    <feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="b"/>
    ${ch("r", 22)}${ch("g", 19)}${ch("b", 16)}
    <feBlend in="cr" in2="cg" mode="screen" result="rg"/><feBlend in="rg" in2="cb" mode="screen"/>
    <feColorMatrix type="saturate" values="1.5"/></filter>`;
  document.body.appendChild(svg);
  return (lgMade[k] = id);
}
function lgPills() {
  if (!lgOk) return;
  const m = $("#factsMini");
  if (!m) return;
  for (const p of m.children) {
    const w = Math.round(p.offsetWidth),
      h = Math.round(p.offsetHeight);
    if (!w || !h) continue;
    const f = `url(#${lgMap(w, h)})`;
    if (p.style.backdropFilter !== f) {
      p.style.backdropFilter = f;
      p.classList.add("lg");
    }
  }
}
addEventListener(
  "resize",
  () => {
    clearTimeout(lgPills.t);
    lgPills.t = setTimeout(lgPills, 200);
  },
  { passive: true },
);
/* the bottom menu gets the same glass, in Blink; elsewhere it keeps the frosted glass from the stylesheet */
function lgBar() {
  const bar = document.getElementById("tabbar");
  if (!bar || !lgOk) return;
  const w = bar.offsetWidth,
    h = bar.offsetHeight,
    on = !!w && getComputedStyle(bar).display !== "none" && matchMedia("(max-width:760px)").matches;
  if (on) {
    const f = `url(#${lgMap(w, h)})`;
    if (bar.style.backdropFilter !== f) bar.style.backdropFilter = f;
  } else if (bar.style.backdropFilter) bar.style.backdropFilter = "";
}
