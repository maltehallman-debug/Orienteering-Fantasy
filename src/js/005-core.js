const E = makeEngine(D);
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fp = (x) => String(Math.round(x / 10));
const sg = (x) => (x > 0 ? "+" : "") + (/[?&]demo=live/.test(location.search) ? fp(x).replace("-", "−") : fp(x));
const tm = (t) => {
  const s = t / 100,
    m = Math.floor(s / 60);
  return m + ":" + String(Math.floor(s % 60)).padStart(2, "0");
};
const MON = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const dshort = (d) => {
  const [, m, dd] = d.split("-");
  return +dd + " " + MON[+m - 1];
};
/* "1–7 feb", or "28 feb – 6 mar" over the end of a month */
const dspan = (a, b) => (a.slice(0, 7) === b.slice(0, 7) ? +a.slice(8) + "–" + dshort(b) : dshort(a) + " – " + dshort(b));
const KEY = "orienteering-fantasy-v5"; /* v5: ten runners, A and B teams, prices in thousands */
const RM = (() => {
  try {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {
    return true;
  }
})();
const hsh = (s) => {
  let h = 2166136261;
  for (let k = 0; k < s.length; k++) {
    h ^= s.charCodeAt(k);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
/* a photo when the runner sent one, otherwise their initials on their club's colour */
/* no photo: an orienteer with a head torch and battery harness; hovering the card turns it to night and lights the torch */
const SIL = `<svg class="silh" viewBox="0 0 100 100" aria-hidden="true"><path class="sb" d="M50 30L8 -4H92Z"/><path d="M8 108c0-26 19-42 42-42s42 16 42 42z" fill="#9aa6b2"/><path d="M33 69c1 8 3 14 9 20M67 69c-1 8-3 14-9 20" fill="none" stroke="#6f7c89" stroke-width="5" stroke-linecap="round"/><path d="M24 86h52" stroke="#6f7c89" stroke-width="3.4"/><rect x="25" y="83" width="7" height="6" rx="1.5" fill="#c9d1d9"/><rect x="68" y="83" width="7" height="6" rx="1.5" fill="#c9d1d9"/><rect x="38" y="83" width="24" height="19" rx="5" fill="#55616d"/><path d="M38 89h24" stroke="#46515c" stroke-width="1.6"/><rect x="40.5" y="85.5" width="19" height="14" rx="3.5" fill="none" stroke="#7d8a97" stroke-width=".9" stroke-dasharray="1.6 1.4"/><rect x="44" y="92" width="12" height="3.4" rx="1.4" fill="#8fd18f"/><circle cx="50" cy="40" r="19" fill="#9aa6b2"/><path d="M31.5 35.5c5-5.5 11.5-8 18.5-8s13.5 2.5 18.5 8" fill="none" stroke="#6f7c89" stroke-width="4.5"/><rect x="42" y="25" width="16" height="11" rx="3.5" fill="#55616d"/><circle class="sl" cx="50" cy="30.5" r="4.2"/><path d="M57 33c11 2 15 13 13 27c-2 12-8 20-12 23" fill="none" stroke="#55616d" stroke-width="2.2" stroke-linecap="round"/></svg>`;
/* tapping a ! or ✓ says what it means in a small bubble above it (the cards and rows under it don't open) */
(() => {
  let tip = null,
    hideT = 0;
  const hide = () => {
    if (tip && tip.classList.contains("on")) {
      tip.classList.remove("on");
      clearTimeout(hideT);
    }
  };
  document.addEventListener(
    "click",
    (e) => {
      const m = e.target.closest && e.target.closest(".idle,.entered");
      if (!m || m.closest(".entbox,.legend")) {
        hide();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (!tip) {
        tip = document.createElement("div");
        tip.className = "mtip";
        tip.setAttribute("role", "tooltip");
        document.body.appendChild(tip);
      }
      tip.textContent = m.getAttribute("aria-label") || m.title || "";
      tip.classList.remove("on", "below");
      const r = m.getBoundingClientRect(),
        w = tip.offsetWidth,
        h = tip.offsetHeight,
        cx = r.left + r.width / 2;
      const x = Math.max(12, Math.min(innerWidth - w - 12, cx - w / 2));
      let y = r.top - h - 8;
      if (y < 70) {
        y = r.bottom + 8;
        tip.classList.add("below");
      }
      tip.style.left = x + "px";
      tip.style.top = y + "px";
      tip.style.setProperty("--tx", cx - x + "px");
      requestAnimationFrame(() => tip.classList.add("on"));
      clearTimeout(hideT);
      hideT = setTimeout(hide, 3500);
    },
    true,
  );
  addEventListener("scroll", hide, { passive: true });
})();
const phSeen = new Set();
function avatar(i, cls) {
  /* the cut-out, where there is one: it stands close to the person, so the face fills the circle whatever the photo was */
  const ph = runnerPhoto(i),
    cut = ph && photoFull.has(D.runners[i].id) ? " cut" : "",
    fig = MAP ? pcBust(D.runners[i].k[0] === "D", " silh") : SIL; /* the same figure as on the card */
  /* no photo: a plain grey silhouette, head and shoulders, filling the circle (the circle clips the shoulders).
     A photo fades in over it once it has loaded. */
  if (ph)
    return `<div class="av sil ph${cut} ${cls || ""}" aria-hidden="true">${fig}<img class="pic${phSeen.has(ph) ? " ok seen" : ""}" src="${esc(ph)}" alt=""${phSeen.has(ph) ? "" : ` loading="lazy" decoding="async"`}></div>`;
  return `<div class="av sil ${cls || ""}" aria-hidden="true">${fig}</div>`;
}
/* photos runners sent themselves (or a parent did), shown once approved */
const photoUrl = new Map(),
  photoFull = new Map(); /* the same photo with its background, where the one on the card is a cut-out */
/* runner photos can be switched off (true): every runner then shows initials and the photo upload is hidden. */
const PHOTOS_OFF = false;
const runnerPhoto = (i) => (PHOTOS_OFF ? null : photoUrl.get(D.runners[i].id) || D.runners[i].ph || null);
/* the photo with its background: everywhere but on the card */
const photoPlain = (i) => (!PHOTOS_OFF && photoFull.get(D.runners[i].id)) || runnerPhoto(i);
let myPhotos = [],
  okPhotos = [] /* the approved photo of each runner, for the admin */,
  pendingPhotos = [],
  phForm = null,
  phMsg = "",
  phBusy = false;
const avPublic = (path) => SB_URL + "/storage/v1/object/public/avatars/" + path.split("/").map(encodeURIComponent).join("/");
const photoPublic = (path) => SB_URL + "/storage/v1/object/public/runner-photos/" + path.split("/").map(encodeURIComponent).join("/");
const youthCls = (i) => /^[DH](16|18)$/.test(D.runners[i].k);
