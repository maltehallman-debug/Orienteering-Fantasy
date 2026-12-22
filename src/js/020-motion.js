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

        /* a fast scroll can jump past something without it ever counting as on screen: whatever is above comes back from above, whatever is below from below */
        document.querySelectorAll("#view .rv:not(.rv-in)").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.bottom < 0) el.classList.add("rv-up");
          else if (r.top > innerHeight) el.classList.remove("rv-up");
        });
      });
    },
    { passive: true },
  );
}
/* things further down the page fade up out of focus when they scroll into view */
/* and fade out again as they leave, in whichever direction you scroll: below the fold they sink, above it they lift away */
const revealIO =
  !RM && "IntersectionObserver" in window
    ? new IntersectionObserver(
        (es) => {
          let k = 0;
          es.slice()
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
            .forEach((e) => {
              const el = e.target;
              if (e.isIntersecting) {
                if (el.classList.contains("rv-in")) return;
                /* things that arrive together come in one after another, top first */
                el.style.setProperty("--rd", Math.min(k++ * 0.07, 0.49).toFixed(2) + "s");
                el.classList.add("rv-in");
                if (el.dataset.v) vSeen.add(+el.dataset.v);
                clearTimeout(el._rv);
                el._rv = setTimeout(() => {
                  el.classList.add("settled");
                  el.style.removeProperty("--rd");
                }, 1700);
              }
              /* scrolling back up: a row leaving at the bottom sinks out again, and comes back in on the way down */
              else if (
                el.classList.contains("rv-in") &&
                e.boundingClientRect.top >= (e.rootBounds ? e.rootBounds.bottom : innerHeight) - 2
              ) {
                clearTimeout(el._rv);
                el.style.setProperty("--rd", "0s");
                el.classList.remove("rv-in", "settled");
                if (el.dataset.v) vSeen.delete(+el.dataset.v);
              }
            });
        },
        { rootMargin: "-3% 0px -6% 0px" },
      )
    : null;
/* the runner list, on every redraw: rows already on screen stay as they are, the ones below wait to be revealed */
/* only the runner list fades in as you scroll; everything else is simply there */
const REVEAL = "#mrows tr.rv-never"; /* the runner list draws only the rows in view: no reveal there */
function armReveals() {
  if (!revealIO) return;
  revealIO.disconnect();
  const root = document.documentElement;
  root.classList.add("rv-arm");
  document.querySelectorAll(REVEAL).forEach((el) => {
    if (!el.classList.contains("rv-in")) {
      const r = el.getBoundingClientRect(),
        seen = r.top < innerHeight * 0.94 && r.bottom > 0;
      el.classList.add("rv");
      if (seen) el.classList.add("rv-in", "settled");
    }
    revealIO.observe(el);
  });
  document.querySelectorAll("#mrows tr[data-v]").forEach((el) => revealIO.observe(el));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("rv-arm")));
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
        tcard.classList.remove("tilt");
        tcard.style.removeProperty("--rx");
        tcard.style.removeProperty("--ry");
      }
      tcard = c;
      if (!c) return;
      const b = c.getBoundingClientRect(),
        x = (e.clientX - b.left) / b.width,
        y = (e.clientY - b.top) / b.height,
        row = c.tagName === "TR";
      const fifa = c.matches(".sqc,.lineup .lc,.rp-fc,.rp-zc");
      c.classList.add("tilt");
      c.style.setProperty("--rx", ((0.5 - y) * (row ? 9 : fifa ? 16 : 10)).toFixed(2) + "deg");
      c.style.setProperty("--ry", ((x - 0.5) * (row ? 2.4 : fifa ? 20 : 12)).toFixed(2) + "deg");
      c.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () => {
    if (tcard) {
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
    c.classList.add("tilt");
    c.style.setProperty("--rx", ((0.5 - y) * 14).toFixed(2) + "deg");
    c.style.setProperty("--ry", ((x - 0.5) * 16).toFixed(2) + "deg");
    c.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
  };
  const off = () => {
    if (tc) {
      tc.classList.remove("tilt");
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
/* a control punch: two rings spreading from where you pressed */
function burst(x, y) {
  if (RM) return;
  for (const c of ["", "r2"]) {
    const d = document.createElement("i");
    d.className = "ripple " + c;
    d.style.left = x + "px";
    d.style.top = y + "px";
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 900);
  }
}
const centerOf = (el) => {
  const b = el.getBoundingClientRect();
  return [b.left + b.width / 2, b.top + b.height / 2];
};
