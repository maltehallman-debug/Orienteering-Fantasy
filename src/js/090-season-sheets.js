/* ---------- season ---------- */
function lgName(code) {
  if (code === "GLOBAL") return "Årets manager";
  if (code === "DEMO") return "Demoliga";
  return myLgn[code] || code.replace(/-[A-Z0-9]{4}$/, "").replace(/_/g, " ");
}
/* open a sheet, or swap its content in place when the same sheet is already open (no replayed animation) */
/* sheets leave the way they came, at once, from where they are (also half way in), then are removed */
function closeModal(fromPop) {
  const md = document.querySelector("#modal .modal");
  if (!md || md.classList.contains("closing")) return;
  const plain = RM || md.dataset.swiped || getComputedStyle(md).animationName === "none";
  if (!plain) leaveModal(md);
  /* closing steps back in the history; some phones scroll the page on that step, so the page is held where it was */
  if (!fromPop && (history.state || {}).sheet) {
    const y = scrollY,
      keep = () => {
        if (Math.abs(scrollY - y) > 2) window.scrollTo(0, y);
      };
    addEventListener(
      "popstate",
      () => {
        keep();
        requestAnimationFrame(keep);
        setTimeout(keep, 120);
        setTimeout(keep, 350);
      },
      { once: true },
    );
    try {
      history.back();
      return;
    } catch (e) {}
  }
  if (plain) $("#modal").innerHTML = "";
}
function leaveModal(md) {
  const sh = md.querySelector(".sheet"),
    now = getComputedStyle(sh);
  [sh.style.transform, sh.style.opacity, md.style.opacity] = [now.transform, now.opacity, getComputedStyle(md).opacity];
  md.classList.add("closing");
  const end = () => {
    if (md.isConnected && md.classList.contains("closing")) $("#modal").innerHTML = "";
  };
  md.addEventListener("animationend", (e) => {
    if (e.target === md.querySelector(".sheet")) end();
  });
  setTimeout(end, 460);
}
/* phones: pull a sheet down to close it. It follows the finger once the sheet is scrolled to its top; let go far
   enough down, or flick it, and it slides away, otherwise it springs back */
(() => {
  let g = null;
  const mob = matchMedia("(max-width:640px)");
  /* what lies between the sheet and the page, the dark and the blur: k is how much of it is left, 1 to 0 */
  const veil = (md, k) => {
    const b = `blur(${(4 * Math.max(0, 1.4 * k - 0.4)).toFixed(2)}px)`;
    md.style.backgroundColor = `rgba(15,23,42,${(+md.dataset.dark * k).toFixed(3)})`;
    md.style.setProperty("-webkit-backdrop-filter", b);
    md.style.setProperty("backdrop-filter", b);
  };
  const veilMs = (md, t) =>
    (md.style.transition = ["background-color", "-webkit-backdrop-filter", "backdrop-filter"].map((x) => `${x} ${t}`).join());
  const scrolledInside = (el, sh) => {
    for (let n = el; n && n !== sh; n = n.parentElement) if (n.scrollTop > 0) return true;
    return false;
  };
  addEventListener(
    "touchstart",
    (e) => {
      g = null;
      if (!mob.matches || e.touches.length !== 1) return;
      const sh = e.target.closest && e.target.closest("#modal .sheet");
      if (!sh) return;
      if (e.target.closest("input,textarea,select,[contenteditable]")) return;
      const t = e.touches[0];
      g = {
        sh,
        md: sh.closest(".modal"),
        x: t.clientX,
        y: t.clientY,
        dy: 0,
        on: null,
        pts: [[t.clientY, e.timeStamp]],
        inner: scrolledInside(e.target, sh),
      };
    },
    { passive: true },
  );
  addEventListener(
    "touchmove",
    (e) => {
      if (!g) return;
      const t = e.touches[0],
        dx = t.clientX - g.x,
        dy = t.clientY - g.y;
      if (g.on === null) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        g.on = dy > 0 && Math.abs(dy) > Math.abs(dx) && g.sh.scrollTop <= 0 && !g.inner;
        if (g.on) {
          g.y = t.clientY;
          g.sh.style.transition = "none";
          g.md.style.transition = "none";
          g.md.dataset.dark ||= (getComputedStyle(g.md).backgroundColor.match(/[\d.]+/g) || [])[3] || 0.45;
        }
      }
      if (!g.on) return;
      e.preventDefault();
      g.dy = Math.max(0, t.clientY - g.y);
      g.pts.push([t.clientY, e.timeStamp]);
      if (g.pts.length > 6) g.pts.shift();
      g.sh.style.transform = `translate3d(0,${g.dy}px,0)`;
      veil(g.md, Math.max(0, 1 - g.dy / (g.sh.offsetHeight || 600)));
    },
    { passive: false },
  );
  const end = () => {
    if (!g || !g.on) {
      g = null;
      return;
    }
    const { sh, md, dy, pts } = g;
    g = null;
    const a = pts[0],
      b = pts[pts.length - 1],
      v = b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) : 0; /* px per ms, downwards */
    const ease = "cubic-bezier(.32,.72,0,1)";
    if (dy > Math.min(140, sh.offsetHeight * 0.3) || (v > 0.5 && dy > 24)) {
      /* it leaves at the speed of the finger */
      const ms = Math.round(Math.max(130, Math.min(280, ((sh.offsetHeight - dy) / Math.max(v, 0.4)) * 1.4)));
      sh.style.transition = `transform ${ms}ms ${v > 0.5 ? "cubic-bezier(.2,.6,.4,1)" : ease}`;
      veilMs(md, ms + "ms ease-out");
      sh.style.transform = "translate3d(0,100%,0)";
      veil(md, 0);
      md.style.pointerEvents = "none";
      md.dataset.swiped = "1";
      setTimeout(() => {
        profileOpen = null;
        phForm = null;
        phMsg = "";
        md.style.visibility = "hidden"; /* stepping back in the history takes a moment */
        closeModal();
      }, ms);
    } else {
      /* let go too early: back up again, with the speed it had */
      sh.style.transform = "";
      veilMs(md, ".32s ease-out");
      veil(md, 1);
      const back = spring(
        [dy],
        19,
        1,
        ([y]) => (sh.style.transform = y > 0.3 ? `translate3d(0,${y.toFixed(1)}px,0)` : ""),
        () => (sh.style.transition = md.style.transition = ""),
      );
      sh.style.transform = `translate3d(0,${dy}px,0)`;
      back.to([0], [v * 1000]);
      sh.addEventListener("touchstart", back.stop, { once: true, passive: true });
    }
  };
  addEventListener("touchend", end, { passive: true });
  addEventListener("touchcancel", end, { passive: true });
})();
/* the runner's card, big: tap the card in the profile and it grows from where it is to the middle of the screen;
   a tap anywhere (or Escape) puts it back */
let czFrom = null;
function czGeom(fc, cc) {
  const a = fc.getBoundingClientRect(),
    b = cc.getBoundingClientRect(),
    s = fc.offsetWidth / cc.offsetWidth;
  return `translate(${(a.left + a.width / 2 - (b.left + b.width / 2)).toFixed(1)}px,${(a.top + a.height / 2 - (b.top + b.height / 2)).toFixed(1)}px) scale(${s.toFixed(3)})`;
}
function cardZoom(fc) {
  if (document.getElementById("cardZoom")) return;
  const lc = fc.querySelector(".lc");
  if (!lc) return;
  const ov = document.createElement("div");
  ov.id = "cardZoom";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", "Kortet i stort format");
  ov.tabIndex = -1;
  ov.innerHTML = `<div class="cz-bg"></div><div class="cz-card rp-zc"><div class="cz-fl">${lc.outerHTML}</div></div><p class="cz-hint">Tryck för att stänga</p>`;
  document.body.appendChild(ov);
  const cc = ov.querySelector(".cz-card");
  czFrom = fc;
  fc.style.opacity = "0";
  if (!RM) {
    const ease = "cubic-bezier(.32,.72,0,1)";
    cc.animate([{ transform: czGeom(fc, cc) }, { transform: "none" }], { duration: 480, easing: ease });
    ov.querySelector(".cz-bg").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
    ov.querySelector(".cz-hint").animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], {
      duration: 900,
      easing: "ease-out",
    });
  }
  try {
    ov.focus({ preventScroll: true });
  } catch (e) {}
}
function cardUnzoom() {
  const ov = document.getElementById("cardZoom");
  if (!ov || ov.dataset.closing) return;
  ov.dataset.closing = "1";
  /* the small card is shown again under the big one before the big one goes, so there is never a frame with neither
     (Safari can take a frame to paint a card that was hidden) */
  const fc = czFrom && czFrom.isConnected ? czFrom : null,
    done = () => {
      if (ov.dataset.done) return;
      ov.dataset.done = "1";
      czFrom = null;
      if (fc) {
        fc.style.opacity = "";
        try {
          fc.focus({ preventScroll: true });
        } catch (e) {}
      }
      requestAnimationFrame(() => requestAnimationFrame(() => ov.remove()));
    };
  if (RM || !fc) {
    done();
    return;
  }
  const cc = ov.querySelector(".cz-card"),
    ease = "cubic-bezier(.32,.72,0,1)";
  cc.classList.remove("tilt");
  /* the big card floats on its own beat: it settles into the small card's sway on the way back, so they meet exactly */
  const fl = ov.querySelector(".cz-fl"),
    sf = fc.querySelector(".rp-fl");
  if (fl && sf) {
    const sc = fc.offsetWidth / cc.offsetWidth,
      from = getComputedStyle(fl).transform;
    let to = getComputedStyle(sf).transform;
    const m = to.match(/^matrix\(([^)]+)\)$/);
    if (m) {
      const v = m[1].split(",").map(Number);
      v[4] /= sc;
      v[5] /= sc;
      to = `matrix(${v.join(",")})`;
    }
    fl.style.animation = "none";
    fl.animate([{ transform: from === "none" ? "none" : from }, { transform: to }], { duration: 340, easing: ease, fill: "forwards" });
  }
  ov.querySelector(".cz-bg").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-out", fill: "forwards" });
  ov.querySelector(".cz-hint").style.opacity = "0";
  cc.animate([{ transform: "none" }, { transform: czGeom(fc, cc) }], { duration: 340, easing: ease, fill: "forwards" }).finished.then(
    done,
    done,
  );
  setTimeout(() => {
    if (ov.isConnected) done();
  }, 600);
}
document.addEventListener("click", (e) => {
  const t = e.target;
  if (!t.closest) return;
  if (t.closest("#cardZoom")) {
    cardUnzoom();
    return;
  }
  const fc = t.closest("#modal .rp-fc");
  if (fc) cardZoom(fc);
});
document.addEventListener(
  "keydown",
  (e) => {
    if (document.getElementById("cardZoom")) {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        cardUnzoom();
      }
      return;
    }
    const fc = e.target.closest && e.target.closest("#modal .rp-fc");
    if (fc && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      cardZoom(fc);
    }
  },
  true,
);
/* the chips menu: every chip with what it does; one per round, each once a season */
function chipSheet() {
  const r = R(),
    rd = D.rounds[r],
    locked = !isLive() && lock && lock.round === r;
  showSheet(
    "chips",
    "Chips",
    `<header class="ih"><div class="hd"><button class="btn" data-close="1">Stäng</button></div><h2>Chips</h2><span class="wkc-k">${E.CHIPS.filter((c) => !state.chips[c]).length} av ${E.CHIPS.length} kvar</span></header>
   <div class="chm">${E.CHIPS.map((c) => {
     const used = state.chips[c],
       on = plan.chip === c,
       off = locked || used || rd.skip || (c === "wc" && !state.squad.length);
     return `<button class="cc ${on ? "on" : ""} ${used ? "used" : ""}" data-chip="${on ? "" : c}" aria-pressed="${on}" ${off ? "disabled" : ""}>${chipCard(c)}${used || on ? `<span class="cc-s">${used ? "Använt" : "Vald"}</span>` : ""}</button>`;
   }).join("")}</div>`,
  );
}
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-chipmenu]")) chipSheet();
});
/* the same sheet drawn again (after a buy, say): only the parts whose markup changed are replaced, so the card at the
   top, the photos and anything mid-animation stay as they are. Each element remembers the markup it was made from. */
const SM_DEPTH = 4;
function smTag(el, d) {
  for (const c of el.children) {
    c._h = c.outerHTML;
    if (d > 1) smTag(c, d - 1);
  }
}
function smKids(a, b, d) {
  const A = [...a.children],
    B = [...b.children];
  if (A.length !== B.length || A.some((x, k) => x.tagName !== B[k].tagName || x._h === undefined)) {
    a.innerHTML = b.innerHTML;
    smTag(a, d);
    return;
  }
  A.forEach((x, k) => {
    const y = B[k],
      h = y.outerHTML;
    if (x._h === h) return;
    if (d > 1 && y.children.length && x.className === y.className && x.getAttributeNames().join() === y.getAttributeNames().join()) {
      for (const n of y.getAttributeNames())
        if (x.getAttribute(n) !== y.getAttribute(n) && n !== "style") x.setAttribute(n, y.getAttribute(n));
      if (
        x.children.length === y.children.length &&
        [...x.childNodes]
          .filter((n) => n.nodeType === 3 && n.textContent.trim())
          .map((n) => n.textContent)
          .join() ===
          [...y.childNodes]
            .filter((n) => n.nodeType === 3 && n.textContent.trim())
            .map((n) => n.textContent)
            .join()
      ) {
        smKids(x, y, d - 1);
        x._h = h;
        return;
      }
    }
    y._h = h;
    smTag(y, d - 1);
    x.replaceWith(y);
  });
}
function sheetMorph(cur, inner) {
  const t = document.createElement("div");
  t.innerHTML = inner;
  smKids(cur, t, SM_DEPTH);
}
/* the heading of a long sheet: once its own heading has scrolled out at the top, a small one with the cross stands there */
const SHEET_BAR = `<div class="sh-bar" aria-hidden="true"><div><b></b><button type="button" class="rp-x" data-close="1" tabindex="-1"></button></div></div>`;
function sheetBar(sh) {
  const bar = sh.querySelector(".sh-bar"),
    h = bar && sh.querySelector("h2"),
    x = h && [...sh.querySelectorAll("button[data-close]")].find((b) => !bar.contains(b));
  if (!x) return;
  /* on a phone the sheet scrolls, on a computer the page round it; a sticky top counts from inside the padding */
  const box = getComputedStyle(sh).overflowY === "auto" ? sh : sh.parentElement,
    dbh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--dbh")) || 0,
    edge = box === sh ? 0 : dbh,
    on = x.getBoundingClientRect().top < box.getBoundingClientRect().top + edge + 4;
  bar.style.top = edge - parseFloat(getComputedStyle(box).paddingTop) + "px";
  if (on) bar.querySelector("b").textContent = h.textContent;
  bar.classList.toggle("on", on);
}
document.addEventListener(
  "scroll",
  (e) => {
    const sh = e.target.closest?.("#modal .modal")?.querySelector(".sheet");
    if (sh) sheetBar(sh);
  },
  { passive: true, capture: true },
);
function showSheet(key, label, inner, wide) {
  if (myFlag && key !== "rename") return renameSheet(); /* a flagged name comes first */
  if (key !== "rename") inner = SHEET_BAR + inner;
  const cur = document.querySelector("#modal .sheet");
  if (cur && cur.dataset.key === key) {
    sheetMorph(cur, inner);
    sheetBar(cur);
    return;
  }
  try {
    if (!(history.state || {}).sheet) history.pushState({ fo: histKey(), sheet: 1 }, "");
  } catch (e) {}
  $("#modal").innerHTML =
    `<div class="modal" data-close="1"><div class="sheet" data-key="${esc(key)}" role="dialog" aria-modal="true" aria-label="${esc(label)}"${wide ? ' style="max-width:820px"' : ""}>${inner}</div></div>`;
  /* measured from layout (offsets), not getBoundingClientRect: the zoom animation has already scaled the sheet */
  const md = document.querySelector("#modal .modal"),
    sh = md && md.querySelector(".sheet");
  if (sh) smTag(sh, SM_DEPTH);
  if (sh) {
    const m = md.getBoundingClientRect();
    sh.style.transformOrigin = `${(lastPX - m.left - sh.offsetLeft).toFixed(0)}px ${(lastPY - m.top - sh.offsetTop + md.scrollTop).toFixed(0)}px`;
  }
}
