/* opening titles: the first time the page is opened each day (not on a reload or a later visit that day), never when
   arriving from an email or invite link, never with reduced motion. A tap, scroll or key press sends them off early. */
let reelEnd = 0;
/* the opening: a compass on the terrain, the needle swings once to north, the name, then the compass flies straight
   into the compass O of "Orientering" in the header while the blue closes in around it. 1.9 s; any tap or key skips it */
(function reel() {
  const unc = () => document.documentElement.classList.remove("reel-pre");
  const today = new Date().toISOString().slice(0, 10);
  let seen = null;
  try {
    seen = localStorage.getItem("of-reel");
  } catch (e) {}
  /* not in the demo: its start page is the welcome */
  if (window.__DEMO || seen === today || RM || /access_token|error=|join=|sandbox=1|edit=1/.test(location.href)) {
    unc();
    return;
  }
  try {
    localStorage.setItem("of-reel", today);
  } catch (e) {}
  const cv = document.createElement("canvas");
  cv.id = "reel";
  cv.setAttribute("aria-hidden", "true");
  const g = cv.getContext("2d");
  if (!g) {
    unc();
    return;
  }
  let W = innerWidth,
    H = innerHeight;
  const dpr = Math.min(2, devicePixelRatio || 1);
  document.body.appendChild(cv);
  document.body.classList.add("reel-hold");
  document.documentElement.classList.remove("reel-pre");
  const T = document.getElementById("terrain"),
    vb = ((T && T.getAttribute("viewBox")) || "0 0 1600 1000").split(" ").map(Number);
  const TP = T
    ? [...T.querySelectorAll("path")]
        .filter((p) => !/veg|lake/.test(p.getAttribute("class") || ""))
        .map((p) => ({ p: new Path2D(p.getAttribute("d")), ix: /ix/.test(p.getAttribute("class") || "") }))
    : [];
  const NAVY = "#003c68",
    YEL = "#ffe74d",
    DUR = 2100,
    EX = 1450;
  const cl = (a, b, t) => Math.max(0, Math.min(1, (t - a) / (b - a))),
    eo = (t) => 1 - Math.pow(1 - t, 3),
    eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  /* the drawing follows the canvas's real size on screen: Safari on a phone can report a window height that differs
     from the box the canvas fills (the address bar), and a mismatch stretches everything. Measured again if it changes */
  let U, PORT, CX, R0, CY0;
  const fit = () => {
    const r = cv.getBoundingClientRect();
    W = Math.max(1, r.width || innerWidth);
    H = Math.max(1, r.height || innerHeight);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    U = Math.min(W, H) / 1080;
    PORT = H > W;
    CX = W / 2;
    R0 = 150 * U;
    CY0 = H / 2 - (PORT ? 150 : 120) * U;
  };
  fit();
  const FONT = '"Montserrat",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif';
  const word = (s, x, y, size, col, sp) => {
    g.font = `900 ${size}px ${FONT}`;
    g.fillStyle = col;
    g.textBaseline = "middle";
    g.textAlign = "left";
    let w = 0;
    for (const c of s) w += g.measureText(c).width + sp;
    w -= sp;
    let cx = x - w / 2;
    for (const c of s) {
      g.fillText(c, cx, y);
      cx += g.measureText(c).width + sp;
    }
  };
  /* where the compass O in "Orientering" in the header is: its centre and the ring's radius (ellipse 39.2/37.2 in an 88x84 box) */
  const oAt = () => {
    const o = document.querySelector(".nav .oc");
    const r = o && o.getBoundingClientRect();
    if (!r || !r.width || r.top > H || r.bottom < 0) return null;
    return { x: r.left + (r.width * 44) / 88, y: r.top + (r.height * 42) / 84, R: (r.width * 38.2) / 88, lw: (r.width * 9.6) / 88 };
  };
  let t0 = 0,
    gone = false,
    released = false,
    raf = 0;
  const frame = (now) => {
    if (gone) return;
    if (!t0) t0 = now;
    const t = (now - t0) / 1000;
    if (Math.abs(cv.clientWidth - W) > 1 || Math.abs(cv.clientHeight - H) > 1) fit();
    if (!released && t * 1000 >= EX) {
      released = true;
      document.body.classList.remove("reel-hold");
    }
    const O = oAt(),
      ex = eio(cl(EX / 1000, DUR / 1000, t));
    /* the compass flies straight into the O: the header's own compass, already drawn the same way */
    const tx = O ? O.x : CX,
      ty = O ? O.y : CY0,
      tR = O ? O.R : R0 * 0.2;
    const cx = CX + (tx - CX) * ex,
      cy = CY0 + (ty - CY0) * ex,
      R = R0 + (tR - R0) * ex,
      k = R / R0;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.save();
    if (ex > 0) {
      g.beginPath();
      g.arc(cx, cy, R * 1.4 + Math.hypot(W, H) * (1 - ex), 0, 7);
      g.clip();
    }
    g.fillStyle = NAVY;
    g.fillRect(0, 0, W, H);
    if (TP.length) {
      const sc = Math.max((W * 1.15) / vb[2], (H * 1.15) / vb[3]);
      g.save();
      g.translate(CX - (vb[2] * sc) / 2, H / 2 - (vb[3] * sc) / 2);
      g.scale(sc, sc);
      g.strokeStyle = `rgba(255,255,255,${0.09 * eo(cl(0, 0.35, t))})`;
      for (const { p, ix } of TP) {
        g.lineWidth = ((ix ? 2 : 1) * Math.max(1, 2.2 * U)) / sc;
        g.stroke(p);
      }
      g.restore();
    }
    g.globalAlpha = eo(cl(0, 0.25, t));
    // the ring: thin on the big compass, as thick as the header's O when it lands
    g.strokeStyle = "#fff";
    g.lineWidth = 5 * U * k * (1 - ex) + (O ? O.lw : 5 * U * k) * ex;
    g.beginPath();
    g.arc(cx, cy, R, 0, 7);
    g.stroke();
    // the tick marks and the centre dot fade on the way, the header's compass has neither
    g.save();
    g.globalAlpha *= 1 - ex;
    g.lineWidth = 5 * U * k;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        s = Math.sin(a),
        c = Math.cos(a);
      g.beginPath();
      g.moveTo(cx + s * (R - 6 * U * k), cy - c * (R - 6 * U * k));
      g.lineTo(cx + s * (R - 28 * U * k), cy - c * (R - 28 * U * k));
      g.stroke();
    }
    g.fillStyle = YEL;
    g.beginPath();
    g.arc(cx, cy, 10 * U * k, 0, 7);
    g.fill();
    g.restore();
    // the needle swings to north, then turns to the header needle's 35 degrees and its shape as it lands
    const q = cl(0.05, 0.75, t),
      ang = -1.2 * Math.exp(-q * 5) * Math.cos(q * 9),
      fa = ang + ((35 * Math.PI) / 180 - ang) * ex;
    const len = R * (0.8 + (0.7 - 0.8) * ex),
      hw = 18 * U * k * (1 - ex) + R * 0.209 * ex;
    g.save();
    g.translate(cx, cy);
    g.rotate(fa);
    g.fillStyle = "#e5484d";
    g.beginPath();
    g.moveTo(0, -len);
    g.lineTo(hw, 0);
    g.lineTo(-hw, 0);
    g.closePath();
    g.fill();
    g.fillStyle = "#fff";
    g.beginPath();
    g.moveTo(0, len);
    g.lineTo(hw, 0);
    g.lineTo(-hw, 0);
    g.closePath();
    g.fill();
    g.restore();
    /* the name rises in under the compass once the needle has found north, stays, and fades as the compass flies off */
    const a = eo(cl(0.3, 0.7, t)),
      b = eio(cl(1.3, 1.6, t)),
      w = a * (1 - b);
    if (w > 0) {
      g.globalAlpha = w;
      const dy = (1 - a) * 18 * U - b * 12 * U;
      word("FANTASY", CX, CY0 + R0 + (PORT ? 118 : 98) * U + dy, (PORT ? 122 : 108) * U, "#fff", 2 * U);
      word("ORIENTERING", CX, CY0 + R0 + (PORT ? 210 : 182) * U + dy, (PORT ? 66 : 58) * U, YEL, 9 * U);
    }
    g.restore();
    if (t * 1000 < DUR) {
      raf = requestAnimationFrame(frame);
    } else end();
  };
  const end = () => {
    if (gone) return;
    gone = true;
    cancelAnimationFrame(raf);
    off();
    reelEnd = performance.now();
    document.body.classList.remove("reel-hold");
    cv.remove();
  };
  const skip = () => {
    if (gone) return;
    gone = true;
    cancelAnimationFrame(raf);
    off();
    reelEnd = performance.now();
    document.body.classList.remove("reel-hold");
    cv.classList.add("skip");
    setTimeout(() => cv.remove(), 300);
  };
  const evs = ["pointerdown", "wheel", "keydown", "touchstart"],
    off = () => evs.forEach((e) => removeEventListener(e, skip, true));
  evs.forEach((e) => addEventListener(e, skip, { capture: true, passive: true }));
  /* the compass starts at once; the name only shows at 0.45 s, by when the face has loaded */
  try {
    document.fonts.load("900 60px Montserrat");
  } catch (e) {}
  reelEnd = performance.now() + DUR;
  raf = requestAnimationFrame(frame);
})();
