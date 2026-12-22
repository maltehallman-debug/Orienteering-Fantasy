/* ---------- themes ---------- */
const THEMES = [
  ["light", "Ljust", "#003c68", ["#f5f7fa", "#cbd5e1", "#059669", "#0d9488"]],
  ["dark", "Mörkt", "#0b1120", ["#0b1120", "#334155", "#34d399", "#2dd4bf"]],
];
const curTheme = () => document.documentElement.dataset.theme || "light";
function setTheme(name, from) {
  const t = THEMES[0];
  const apply = () => {
    document.documentElement.dataset.theme = t[0];
    const m = document.getElementById("themeColor");
    if (m) m.content = t[2];
    try {
      localStorage.setItem("of-theme", t[0]);
    } catch (e) {}
    if (tab === "profile") render();
  };
  if (RM || !document.startViewTransition || !from) {
    apply();
    return;
  }
  const b = from.getBoundingClientRect(),
    x = b.left + b.width / 2,
    y = b.top + b.height / 2,
    r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = document.startViewTransition(apply);
  vt.ready
    .then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(.77,0,.175,1)", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => {});
}
{
  const t = THEMES.find((x) => x[0] === curTheme());
  const m = document.getElementById("themeColor");
  if (t && m) m.content = t[2];
}
/* ---------- the map behind the page: contour lines around a few hills, every fifth one an index contour ---------- */
function drawTerrain() {
  /* contour lines traced (marching squares) from one height field made of a few hills and gentle ridges, the way a
     real map works: lines of different heights can never cross. Every fifth line is an index contour. */
  const el = document.getElementById("terrain");
  if (!el) return;
  const W = 1600,
    H = 1000,
    G = 14,
    nx = Math.ceil(W / G) + 1,
    ny = Math.ceil(H / G) + 1,
    rnd = Math.random;
  const hills = [];
  for (let k = 0; k < 7; k++)
    hills.push({
      x: rnd() * W,
      y: rnd() * H,
      a: (rnd() < 0.8 ? 1 : -0.6) * (60 + rnd() * 90),
      sx: 140 + rnd() * 260,
      sy: 120 + rnd() * 220,
      r: rnd() * Math.PI,
    });
  const ph = [rnd() * 6, rnd() * 6];
  const h = new Float32Array(nx * ny);
  let lo = 1e9,
    hi = -1e9;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = i * G,
        y = j * G;
      let v = 12 * Math.sin(x / 430 + ph[0]) + 10 * Math.cos(y / 370 + ph[1]);
      for (const q of hills) {
        const c = Math.cos(q.r),
          s2 = Math.sin(q.r),
          dx = x - q.x,
          dy = y - q.y,
          u = (dx * c + dy * s2) / q.sx,
          w = (-dx * s2 + dy * c) / q.sy;
        v += q.a * Math.exp(-(u * u + w * w));
      }
      h[j * nx + i] = v;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  const step = (hi - lo) / 26;
  let out = "";
  for (let L = 1; L < 26; L++) {
    const z = lo + L * step,
      segs = [];
    const P = (i1, j1, i2, j2) => {
      const a = h[j1 * nx + i1],
        b = h[j2 * nx + i2],
        t = (z - a) / (b - a);
      return [(i1 + (i2 - i1) * t) * G, (j1 + (j2 - j1) * t) * G];
    };
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const a = h[j * nx + i] > z,
          b = h[j * nx + i + 1] > z,
          c = h[(j + 1) * nx + i + 1] > z,
          d = h[(j + 1) * nx + i] > z,
          k = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0);
        if (k === 0 || k === 15) continue;
        const T = () => P(i, j, i + 1, j),
          R = () => P(i + 1, j, i + 1, j + 1),
          B = () => P(i, j + 1, i + 1, j + 1),
          Lf = () => P(i, j, i, j + 1);
        switch (k) {
          case 1:
          case 14:
            segs.push([Lf(), B()]);
            break;
          case 2:
          case 13:
            segs.push([B(), R()]);
            break;
          case 3:
          case 12:
            segs.push([Lf(), R()]);
            break;
          case 4:
          case 11:
            segs.push([T(), R()]);
            break;
          case 6:
          case 9:
            segs.push([T(), B()]);
            break;
          case 7:
          case 8:
            segs.push([Lf(), T()]);
            break;
          case 5:
            segs.push([Lf(), T()], [B(), R()]);
            break;
          case 10:
            segs.push([T(), R()], [Lf(), B()]);
            break;
        }
      }
    /* join the little pieces into lines and draw them as smooth curves */
    const key = (p) => p[0].toFixed(1) + "," + p[1].toFixed(1),
      ends = new Map();
    segs.forEach((sg, n) => {
      for (const e of [0, 1]) {
        const kk = key(sg[e]);
        (ends.get(kk) || ends.set(kk, []).get(kk)).push(n);
      }
    });
    const used = new Uint8Array(segs.length);
    let d = "";
    for (let n = 0; n < segs.length; n++) {
      if (used[n]) continue;
      used[n] = 1;
      let line = [segs[n][0], segs[n][1]];
      for (const dir of [1, 0]) {
        let grow = true;
        while (grow) {
          grow = false;
          const endp = dir ? line[line.length - 1] : line[0];
          for (const m of ends.get(key(endp)) || []) {
            if (used[m]) continue;
            used[m] = 1;
            const sg = segs[m],
              nxt = key(sg[0]) === key(endp) ? sg[1] : sg[0];
            dir ? line.push(nxt) : line.unshift(nxt);
            grow = true;
            break;
          }
        }
      }
      if (line.length < 4) continue;
      d += "M" + line[0][0].toFixed(1) + " " + line[0][1].toFixed(1);
      for (let q = 1; q < line.length - 1; q++) {
        const m0 = (line[q][0] + line[q + 1][0]) / 2,
          m1 = (line[q][1] + line[q + 1][1]) / 2;
        d += "Q" + line[q][0].toFixed(1) + " " + line[q][1].toFixed(1) + " " + m0.toFixed(1) + " " + m1.toFixed(1);
      }
      d += "L" + line[line.length - 1][0].toFixed(1) + " " + line[line.length - 1][1].toFixed(1);
    }
    if (d) out += `<path class="${L % 5 === 0 ? "ix" : ""}" d="${d}"/>`;
  }
  el.setAttribute("viewBox", `0 0 ${W} ${H}`);
  el.innerHTML = out;
}
drawTerrain();
