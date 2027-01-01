/* photos: shown once loaded (see avatar); a photo that fails keeps the initials */
/* a photo that has been shown once is drawn straight away next time, without fading in again: lists that are redrawn
   as you scroll would otherwise blink every photo back to the silhouette */
document.addEventListener(
  "load",
  (e) => {
    const x = e.target;
    if (x && x.tagName === "IMG" && x.parentElement && x.parentElement.classList.contains("av")) {
      x.classList.add("ok");
      phSeen.add(x.getAttribute("src"));
    }
  },
  true,
);
/* the map moves slower than the page: depth */
if (!RM) {
  let raf = 0;
  addEventListener(
    "scroll",
    () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const p = document.getElementById("par");
        if (p) p.style.transform = `translate3d(0,${(-scrollY * 0.18).toFixed(1)}px,0)`;
      });
    },
    { passive: true },
  );
}
/* tier cards lean towards the pointer and catch the light where it is */
if (!RM && matchMedia("(hover:hover) and (pointer:fine)").matches) {
  let tcard = null;
  /* runner cards and runner rows: rows are wide, so they lean less sideways */
  addEventListener(
    "pointermove",
    (e) => {
      let c = e.target.closest && e.target.closest(".rc:not(.slot),.sqc,.lineup .lc,.rp-fc,.rp-zc,#mrows tr,#view .grid2>.card");
      if (c && c.matches(".card") && !c.querySelector(".av")) c = null;
      if (tcard && tcard !== c) {
        leanOff(tcard);
        tcard.classList.remove("tilt");
        tcard.style.removeProperty("--rx");
        tcard.style.removeProperty("--ry");
      }
      tcard = c;
      if (!c) return;
      const fifa = c.matches(".sqc,.lineup .lc,.rp-fc,.rp-zc");
      const b = c.getBoundingClientRect(),
        x = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)),
        y = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)),
        row = c.tagName === "TR";
      if (fifa) return leanTo(c, x, y);
      c.classList.add("tilt");
      c.style.setProperty("--rx", ((0.5 - y) * (row ? 9 : 10)).toFixed(2) + "deg");
      c.style.setProperty("--ry", ((x - 0.5) * (row ? 2.4 : 12)).toFixed(2) + "deg");
      c.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () => {
    if (tcard) {
      leanOff(tcard);
      tcard.classList.remove("tilt");
      tcard = null;
    }
  });
  /* panels: a soft light follows the cursor across them */
  let sp = null;
  addEventListener(
    "pointermove",
    (e) => {
      const c = e.target.closest && e.target.closest(".card,.side,.board,.facts>div,.kv>div,.hl,.livestrip");
      if (sp && sp !== c) sp.classList.remove("lit");
      sp = c;
      if (!c) return;
      const b = c.getBoundingClientRect();
      c.classList.add("lit");
      c.style.setProperty("--sx", (e.clientX - b.left).toFixed(0) + "px");
      c.style.setProperty("--sy", (e.clientY - b.top).toFixed(0) + "px");
    },
    { passive: true },
  );
}
/* phones: a pressed card leans toward the finger and catches the light there, then springs back */
if (!RM) {
  let tc = null;
  const lean = (c, e) => {
    const b = c.getBoundingClientRect(),
      x = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)),
      y = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height));
    leanTo(c, x, y);
  };
  const off = () => {
    if (tc) {
      leanOff(tc);
      tc = null;
    }
  };
  addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "mouse") return;
      const c = e.target.closest && e.target.closest(".sqc-sh,.lineup .lc,.rp-fc,.rp-zc");
      if (!c) return;
      tc = c.matches(".sqc-sh") ? c.parentElement : c;
      lean(tc, e);
    },
    { passive: true },
  );
  addEventListener(
    "pointermove",
    (e) => {
      if (tc && e.pointerType !== "mouse") lean(tc, e);
    },
    { passive: true },
  );
  ["pointerup", "pointercancel", "scroll"].forEach((t) => addEventListener(t, off, { passive: true }));
}
let lastPX = innerWidth / 2,
  lastPY = innerHeight / 2;
addEventListener(
  "pointerdown",
  (e) => {
    lastPX = e.clientX;
    lastPY = e.clientY;
  },
  { passive: true, capture: true },
);
const BOLT = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4 14h7l-1.5 8L19 10h-7z" fill="currentColor"/></svg>`;
