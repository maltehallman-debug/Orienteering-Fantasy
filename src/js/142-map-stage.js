/* ---------- the map stage ----------
   The site is an orienteering course and every page is a control on it: Hem is the start, Lag the week's
   races (1, 2 ...), then Poäng, Ligor and Profil, and the rules are the finish. One canvas behind the top of the page draws a living contour map. When the page
   changes, the camera runs along the course to the next control. The ground rises under the mouse, and a press
   is a stone dropped in water. The gate uses the same stage: each field you reach is a control.
   Shown where MAP is on (030-demo-design.js): the whole site.
   Drawn only while it is on screen; with reduced motion it is one still picture. */
/* the team page has one control for each place the week's races are held (dxStops), so the pages after it count on */
let STAGE_CTRL = [],
  STAGE_TAB = {},
  STAGE_GEO = [] /* where the races stand in the week's view (dxCourse), in the measure of the map of Sweden */,
  STAGE_KM = 1.7; /* how big that map is on the course */
function stageCourse() {
  const geo = dxStops().map((o) => o.q),
    n = Math.max(1, geo.length);
  if (STAGE_CTRL.length === n + 5 && geo.join() === STAGE_GEO.join()) return;
  STAGE_GEO = geo;
  STAGE_KM = 390 / dxCourse().W;
  /* the races lie as they do on the team page's map, on every page: that is what lets the land follow them */
  STAGE_CTRL = [
    [0, 0],
    [430, 250],
  ];
  geo.slice(1).forEach((q) => STAGE_CTRL.push([430 + (q[0] - geo[0][0]) * STAGE_KM, 250 + (q[1] - geo[0][1]) * STAGE_KM]));
  const more = STAGE_CTRL[n][0] - 430;
  [
    [980, 40],
    [1370, 390],
    [1900, 180],
    [2380, 470],
  ].forEach(([x, y]) => STAGE_CTRL.push([x + more, y]));
  STAGE_TAB = { home: 0, team: 1, rounds: n + 1, leagues: n + 2, profile: n + 3, rules: n + 4, ch: n + 4 };
}
/* the first box of the page: from just above it and STAGE_FADE px down, the map fades into the white page */
const STAGE_BOX = "#view .gh-how,#view .gh-f,#view .panel,#view .board,#view .card,#view .hm-card,#view .livecard,#view .lg-locked";
const STAGE_FADE = 190;
const STAGE_GLASS = ".facts>div,.gh-stats>div,.pf-hero~.kv>div,.hm-hero .btn,.gh-intro .gh-cta .btn,#hero .intro .btn";
const stage =
  MAP &&
  (() => {
    const box = document.createElement("div"),
      cv = document.createElement("canvas"),
      root = document.documentElement;
    box.id = "stage";
    box.style.setProperty("--fade", STAGE_FADE + "px");
    box.setAttribute("aria-hidden", "true");
    box.appendChild(cv);
    document.querySelector(".terrain").after(box);
    /* the same ground on the white page: one canvas somewhat taller than the screen, which moves with the page and is laid
       out again before its edge is reached. Both are drawn from the same lines, so the blue and the white are one map */
    const sheet = document.createElement("div"),
      pc = document.createElement("canvas"),
      pg = pc.getContext("2d");
    sheet.id = "paper";
    sheet.setAttribute("aria-hidden", "true");
    sheet.appendChild(pc);
    box.before(sheet);
    let P = 0 /* where on the page it starts */,
      PH = 0;
    const lay = () => {
      const h = innerHeight,
        far = Math.max(0, scrollY - P < h * 0.1 && P ? 1 : 0, P + PH - scrollY - h < h * 0.1 ? 1 : 0);
      if (far) P = Math.max(0, Math.floor((scrollY - h * 0.35) / 165) * 165);
      return far;
    };
    const g = cv.getContext("2d");
    let W = 0,
      H = 0,
      top = 0 /* where the first box starts */,
      wasLight = false /* the white page is behind the header */,
      p = 0 /* where the runner is on the course: 1.5 is halfway between control 1 and 2, -1 where the maps are */,
      v = 0,
      goal = 0,
      begun = 0 /* where this run started, */,
      tail = 0 /* and where its trail starts: glides there when a new run begins */,
      cut = null /* a run past other controls goes straight there, on a leg of its own: { a, b: from and to on p, from(L): the
                    place it left, was: how much of the course was run then } */,
      past = null /* the trail of the run before such a leg, until it has faded: { way, p, tail } */,
      lift = 1 /* the camera rises on such a leg: how much more of the map is seen */,
      hd = null /* the way the arrow points, */,
      hw = 0 /* the way it wants to, */,
      hv = 0 /* and how fast it turns */,
      first = true,
      raf = 0,
      last = 0,
      t = 0,
      seen = true,
      pins = null /* the team page: where on the stage the week's races are */,
      route = [] /* the controls still to run to */,
      sent = "",
      hit = false /* the control we stand at is punched */,
      wait = 0,
      names = [],
      shown = null /* what the last frame showed: every control's place, and the ground's offset last */,
      slip = null /* at a change of page: how far each of them was from its new place */,
      b = 0 /* how much of that is left, 1 to 0 */,
      bv = 0,
      gate = false,
      low = 400; /* the names of the races stay above this */
    const punched = {} /* control: when it was punched */,
      lamp = { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0 },
      waves = [];

    /* how far the runner has come on a leg of its own, 0 to 1; how much of the course is run; how far it is to control k */
    const part = (C, q) => Math.max(0, Math.min(1, (q - C.a) / (C.b - C.a))),
      ran = () => (cut ? cut.was + (cut.b - cut.was) * part(cut, p) : p),
      off = (k) => (!cut ? Math.abs(p - k) : k === cut.b ? 1 - part(cut, p) : Math.abs(cut.was - k) + part(cut, p));
    const at = (q) => {
      if (!STAGE_CTRL.length) stageCourse();
      if (cut) {
        const u = part(cut, q),
          a = cut.from(STAGE_CTRL),
          b = STAGE_CTRL[Math.min(cut.b, STAGE_CTRL.length - 1)];
        return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      }
      const k = Math.max(0, Math.min(STAGE_CTRL.length - 2, Math.floor(q))),
        f = q - k,
        a = STAGE_CTRL[k],
        b = STAGE_CTRL[k + 1];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    /* on the team page the camera stands still between the first and the last race, and only the runner moves */
    const races = () => STAGE_CTRL.length - 5,
      stay = () => Math.max(1, Math.min(races(), cut ? cut.b : p));
    const along = (L, q) => {
      const k = Math.max(0, Math.min(L.length - 1, Math.floor(q))),
        a = L[k],
        b = L[Math.min(k + 1, L.length - 1)];
      return [a[0] + (b[0] - a[0]) * (q - k), a[1] + (b[1] - a[1]) * (q - k)];
    };
    /* where the maps are handed out: a little before the start. On the course it is -1 */
    const maps = (L) => [L[0][0] - 112, L[0][1] - 12];
    /* the way the runner takes: a route choice that bends off the straight leg and meets it again at the controls */
    const way = (L, q, C = cut) => {
      const k = Math.max(-1, Math.min(L.length - 2, Math.floor(q))),
        u = C ? part(C, q) : Math.max(0, Math.min(1, q - k)),
        f = u * Math.PI,
        a = C ? C.from(L) : k < 0 ? maps(L) : L[k],
        b = L[C ? Math.min(C.b, L.length - 1) : k + 1],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        len = Math.hypot(dx, dy) || 1,
        o =
          (((C ? C.b : k) % 2 ? 1 : -1) *
            Math.min(len * 0.17, 50) *
            (0.75 * Math.sin(f) + 0.5 * Math.sin(2 * f) + 0.28 * Math.sin(3 * f))) /
          len;
      return [a[0] + dx * u - dy * o, a[1] + dy * u + dx * o];
    };
    /* every control's place where the races have places of their own: they stand still, the runner comes to them */
    const layout = (P) =>
      STAGE_CTRL.map(([x, y], k) => {
        const e = Math.max(1, Math.min(races(), k)),
          o = STAGE_CTRL[e],
          q = P[e - 1];
        return [q[0] + x - o[0], q[1] + y - o[1]];
      });
    /* where on the stage the current control stands: beside the text, never under it */
    const spot = () => {
      if (gate) return [W * 0.8, Math.min(H * 0.16, 130)];
      if (pins) return along(pins, stay() - 1);
      if (W < 700)
        return [
          W * 0.83,
          Math.max(
            document.querySelector("body>.container").offsetTop + 26,
            document.querySelector(".intro")
              ? 128
              : /* a long name on the profile runs under it */ document.querySelector(".pf-hero")
                ? 0
                : Math.min(top * 0.42 + 24, 190),
          ),
        ];
      /* the visitor's page has cards beside its title: the start is above them */
      if (document.querySelector(".gh-intro")) return [W * 0.74, 62];
      return document.querySelector(".pf-hero") ? [W * 0.86, 58] : [W * 0.74, Math.min(top * 0.46 + 33, 190)];
    };
    const ground = (x, y) =>
      Math.sin(x * 0.0058 + 1.4 * Math.sin(y * 0.0041 + t * 0.034)) +
      0.85 * Math.sin(y * 0.0083 + 1.2 * Math.sin(x * 0.0049 - t * 0.028)) +
      0.4 * Math.sin((x - y) * 0.0117 + t * 0.04);

    /* a stone in water: rings follow each other out from where it fell, further and further apart, and die away.
       `s` counts rings back from the front (0 is the first crest, -1 the next) */
    const crest = (w, s, d) => (w.a * Math.exp(-1.7 * w.t) * Math.exp(-((s + 1.3) ** 2) / 3)) / Math.sqrt(1 + d / 170);
    const swell = (w, d) => {
      const s = (d - w.r) / w.gap;
      return s > 0.6 || s < -5 ? 0 : crest(w, s, d) * Math.cos(s * 2 * Math.PI);
    };
    function rings() {
      for (const w of waves) {
        if (w.quiet) continue;
        for (let s = 0; s > -5; s--) {
          const R = w.r + s * w.gap;
          if (R < 2) break;
          const a = Math.min(1, crest(w, s, R) * 1.25);
          if (a < 0.02) continue;
          /* the light comes from the top left: that side of a crest shines, the trough behind it is dark */
          const l = g.createLinearGradient(w.x - R, w.y - R, w.x + R, w.y + R);
          l.addColorStop(0, `rgba(255,255,255,${0.75 * a})`);
          l.addColorStop(0.5, `rgba(176,216,246,${0.3 * a})`);
          l.addColorStop(1, `rgba(214,236,255,${0.55 * a})`);
          g.strokeStyle = l;
          g.lineWidth = 1 + 2.2 * a;
          g.beginPath();
          g.arc(w.x, w.y, R, 0, 7);
          g.stroke();
          const T = R - w.gap * 0.4;
          if (T < 1) continue;
          g.strokeStyle = `rgba(0,28,54,${0.34 * a})`;
          g.lineWidth = w.gap * 0.42;
          g.beginPath();
          g.arc(w.x, w.y, T, 0, 7);
          g.stroke();
        }
        /* the splash itself */
        const f = 1 - w.t / 0.32;
        if (f > 0) {
          const l = g.createRadialGradient(w.x, w.y, 0, w.x, w.y, 16);
          l.addColorStop(0, `rgba(255,255,255,${0.6 * f * w.a})`);
          l.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = l;
          g.fillRect(w.x - 16, w.y - 16, 32, 32);
        }
      }
    }

    /* where everything stands now: on its way from the places it had on the page before */
    function places() {
      const a = spot(),
        c = at(cut ? p : Math.max(0, p)),
        o = [c[0] - a[0], c[1] - a[1]],
        L = pins && pins.length === races() ? layout(pins) : STAGE_CTRL.map(([x, y]) => [x - o[0], y - o[1]]);
      return [...L, o];
    }
    /* Sweden, laid under the races: placed and sized from where they stand in this very frame, so it can never come apart
       from them. It belongs to the team page and fades as the runner leaves */
    let sweden = null;
    function land(pts) {
      const a = 1 - Math.min(1, (cut ? Math.min(...STAGE_GEO.map((_, k) => off(k + 1))) : Math.abs(p - stay())) * 1.25),
        n = STAGE_GEO.length;
      if (gate || a < 0.01 || !n || !dxCourse().sweden) return;
      sweden = sweden || new Path2D(DX_SWE.d);
      const u = STAGE_GEO[0],
        z = STAGE_GEO[n - 1],
        far = Math.hypot(z[0] - u[0], z[1] - u[1]),
        s = far > 1 ? Math.hypot(pts[n][0] - pts[1][0], pts[n][1] - pts[1][1]) / far : STAGE_KM;
      g.save();
      g.translate(pts[1][0] - u[0] * s, pts[1][1] - u[1] * s);
      g.scale(s, s);
      g.lineJoin = "round";
      g.fillStyle = `rgba(255,255,255,${0.1 * a})`;
      g.fill(sweden);
      g.lineWidth = 1.3 / s;
      g.strokeStyle = `rgba(255,255,255,${0.45 * a})`;
      g.stroke(sweden);
      g.restore();
    }
    function draw(keep) {
      if (!W || !H) return;
      const all = places();
      if (slip && b) all.forEach((q, k) => ((q[0] += slip[k][0] * b), (q[1] += slip[k][1] * b)));
      if (keep) shown = all.map((q) => [...q]);
      const [ox, oy] = all.pop(),
        [cx, cy] = way(all, p);
      if (lift > 1) all.forEach((q) => ((q[0] = cx + (q[0] - cx) / lift), (q[1] = cy + (q[1] - cy) / lift)));
      const G = W < 700 ? 11 : 15,
        y0 = gate ? 0 : P,
        nx = Math.ceil(W / G) + 1,
        ny = Math.ceil((gate ? H : PH) / G) + 1,
        h = new Float32Array(nx * ny);
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const x = i * G,
            y = y0 + j * G;
          /* seen through water: a passing ring bends the lines under it */
          let bx = 0,
            by = 0;
          for (const w of waves) {
            const d = Math.hypot(x - w.x, y - w.y) || 1,
              m = (swell(w, d) * 15) / d;
            bx += (x - w.x) * m;
            by += (y - w.y) * m;
          }
          let z = ground(cx + (x + bx - cx) * lift + ox, cy + (y + by - cy) * lift + oy);
          if (lamp.a > 0.01) {
            const d = (x - lamp.x) ** 2 + (y - lamp.y) ** 2;
            if (d < 90000) z += lamp.a * 1.15 * Math.exp(-d / 11000);
          }
          h[j * nx + i] = z;
        }
      /* the contour lines (marching squares), every fifth one bolder */
      const step = 0.2,
        thin = new Path2D(),
        bold = new Path2D();
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const a = h[j * nx + i],
            b = h[j * nx + i + 1],
            d = h[(j + 1) * nx + i + 1],
            e = h[(j + 1) * nx + i],
            lo = Math.ceil(Math.min(a, b, d, e) / step),
            hi = Math.floor(Math.max(a, b, d, e) / step);
          for (let L = lo; L <= hi; L++) {
            const z = L * step,
              q = [];
            if (a > z !== b > z) q.push((i + (z - a) / (b - a)) * G, y0 + j * G);
            if (b > z !== d > z) q.push((i + 1) * G, y0 + (j + (z - b) / (d - b)) * G);
            if (e > z !== d > z) q.push((i + (z - e) / (d - e)) * G, y0 + (j + 1) * G);
            if (a > z !== e > z) q.push(i * G, y0 + (j + (z - a) / (e - a)) * G);
            const to = L % 5 === 0 ? bold : thin;
            for (let k = 0; k + 3 < q.length; k += 4) {
              to.moveTo(q[k], q[k + 1]);
              to.lineTo(q[k + 2], q[k + 3]);
            }
          }
        }
      const dpr = cv.width / W;
      if (!gate) {
        pc.style.top = P + "px";
        pg.setTransform(dpr, 0, 0, dpr, 0, -P * dpr);
        pg.clearRect(0, P, W, PH);
        pg.lineWidth = 1;
        pg.strokeStyle = "rgba(0,60,104,.1)";
        pg.stroke(thin);
        pg.lineWidth = 1.7;
        pg.strokeStyle = "rgba(0,60,104,.17)";
        pg.stroke(bold);
        if (!seen) return card();
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const ink = (far, near) => {
        const l = g.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, 280);
        l.addColorStop(0, `rgba(255,236,150,${far + (near - far) * lamp.a})`);
        l.addColorStop(1, `rgba(168,208,240,${far})`);
        return l;
      };
      g.lineWidth = 1;
      g.strokeStyle = ink(0.15, 0.55);
      g.stroke(thin);
      g.lineWidth = 1.7;
      g.strokeStyle = ink(0.26, 0.8);
      g.stroke(bold);
      land(all);
      rings();
      course(g, W, H, all, "255,231,77", "255,255,255", "0,51,88", 1 - Math.min(1, b * 1.8), low);
      card();
    }
    /* from 1280px the map of Sweden is a white card beside the squad: the same course, in navy */
    function card() {
      const el = document.querySelector(".side .dxm-c");
      if (!el || !el.offsetWidth) return;
      const w = el.offsetWidth,
        h = el.offsetHeight,
        dpr = Math.min(devicePixelRatio || 1, 2),
        P = pinsOf(el.parentElement, el.parentElement);
      if (P.length !== races()) return;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      const c = el.getContext("2d"),
        dark = root.dataset.theme === "dark";
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      dark
        ? course(c, w, h, layout(P), "255,231,77", "255,255,255", "11,18,32")
        : course(c, w, h, layout(P), "0,60,104", "0,60,104", "255,255,255");
    }
    /* the middle of every place on a map of Sweden, measured from `from` */
    const pinsOf = (m, from) => {
      const b = m.getBoundingClientRect(),
        k = b.width ? m.offsetWidth / b.width : 1,
        x = m === from ? 0 : docLeft(m) - docLeft(from),
        y = m === from ? 0 : docTop(m) - docTop(from);
      return [...m.querySelectorAll(".dxm-pin")].map((e) => {
        const q = e.getBoundingClientRect();
        return [x + (q.left + q.width / 2 - b.left) * k, y + (q.top + q.height / 2 - b.top) * k];
      });
    };
    /* where the races' names go: a small sign under the ring if there is room, else beside or over it, clear of the other rings, their
       numbers and the names already placed. Without room it is left out (the race opens when it is pressed) */
    const TAG = "700 12px Montserrat,sans-serif";
    function tagsOf(g, W, floor, pts, R) {
      const L = pts.slice(1, races() + 1),
        full = L.flatMap(([x, y]) => [
          [x - R - 2, y - R - 2, x + R + 2, y + R + 2],
          [x + R, y - R - 14, x + R + 20, y - R + 6],
        ]),
        apart = (a, b) => a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1];
      g.font = TAG;
      return names.map((n, k) => {
        const t = n.length > 16 ? n.slice(0, 15).trim() + "…" : n,
          w = Math.ceil(g.measureText(t).width) + 18,
          h = 22,
          [x, y] = L[k] || [0, 0];
        for (const [a, b] of [
          [x - w / 2, y + R + 7],
          [x + R + 8, y - h / 2 + 4],
          [x - R - 8 - w, y - h / 2],
          [x - w + R, y + R + 7],
          [x - R, y + R + 7],
          [x - w / 2 - 14, y - R - 7 - h],
          [x + R + 25, y - R - h / 2 - 3],
          [x - R - w + 6, y - R - h + 2],
        ]) {
          const e = [a - 2, b - 2, a + w + 2, b + h + 2];
          if (e[3] > floor || (L.length > 1 && (e[0] < 4 || e[2] > W - 4)) || !full.every((q, i) => i === 2 * k || apart(e, q))) continue;
          full.push(e);
          return [a, b, w, h, t];
        }
        return null;
      });
    }
    /* the course: legs already run are solid, the ones ahead dashed; the control you are at is lit */
    function course(g, W, H, pts, Y, word, halo, say = 1, floor = H) {
      const R = W < 700 ? 17 : races() > 2 ? 18 : 22,
        n = pts.length,
        here = way(pts, p),
        own = names.length ? races() : 0,
        tags = own && say > 0 ? tagsOf(g, W, floor, pts, R) : [],
        /* the legs are clear near the runner and fade away from there, so they never compete with the text */
        leg = g.createRadialGradient(here[0], here[1], R, here[0], here[1], W < 700 ? 190 : 420);
      leg.addColorStop(0, `rgba(${Y},.8)`);
      leg.addColorStop(1, `rgba(${Y},.07)`);
      g.lineCap = "round";
      for (let k = 0; k < n - 1; k++) {
        const a = pts[k],
          b = pts[k + 1],
          len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          ux = (b[0] - a[0]) / len,
          uy = (b[1] - a[1]) / len,
          gap = R + 7,
          seg = (from, to, run) => {
            if (to <= from) return;
            g.setLineDash(run ? [] : [2, 9]);
            g.strokeStyle = leg;
            g.lineWidth = 2;
            g.globalAlpha = run ? 0.22 : 0.7;
            g.beginPath();
            g.moveTo(a[0] + ux * from, a[1] + uy * from);
            g.lineTo(a[0] + ux * to, a[1] + uy * to);
            g.stroke();
          },
          done = Math.max(0, Math.min(1, ran() - k)) * len;
        seg(gap, Math.min(done, len - gap), true);
        seg(Math.max(gap, done), len - gap, false);
      }
      /* from the maps to the start: a bar across the way, then the marked route */
      const m = maps(pts),
        mx = pts[0][0] - m[0],
        my = pts[0][1] - m[1],
        ml = Math.hypot(mx, my),
        to = 1 - (R * 1.2 + 5) / ml;
      g.strokeStyle = `rgba(${Y},${0.06 + 0.84 * (1 - Math.max(0, Math.min(1, ran())))})`;
      g.globalAlpha = 1;
      g.lineWidth = 2.5;
      g.setLineDash([7, 7]);
      g.beginPath();
      g.moveTo(...m);
      g.lineTo(m[0] + mx * to, m[1] + my * to);
      g.stroke();
      g.setLineDash([]);
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(m[0] - (my / ml) * 12, m[1] + (mx / ml) * 12);
      g.lineTo(m[0] + (my / ml) * 12, m[1] - (mx / ml) * 12);
      g.stroke();
      trail(g, pts, here, Y, halo, W < 700 ? 260 : 460);
      for (let k = 0; k < n; k++) {
        const [x, y] = pts[k],
          near = Math.max(0, 1 - off(k) * 2.2),
          race = k > 0 && k <= own,
          lit = race && punched[k] ? 1 : near,
          age = punched[k] ? t - punched[k] : 9;
        if (x < -90 || x > W + 90 || y < -90 || y > H + 90) continue;
        if (near > 0.01) {
          const l = g.createRadialGradient(x, y, 0, x, y, R * 3.4);
          l.addColorStop(0, `rgba(${Y},${0.3 * near})`);
          l.addColorStop(1, `rgba(${Y},0)`);
          g.fillStyle = l;
          g.fillRect(x - R * 4, y - R * 4, R * 8, R * 8);
        }
        /* the punch: the control gives a little, and small rings run out from it */
        for (let q = 0; q < 3; q++) {
          const u = (age - q * 0.13) / 0.85;
          if (u <= 0 || u >= 1) continue;
          g.strokeStyle = `rgba(${Y},${0.75 * (1 - u) ** 1.6 * (1 - q * 0.22)})`;
          g.lineWidth = 0.6 + 2 * (1 - u);
          g.beginPath();
          g.arc(x, y, R + (1 - (1 - u) ** 2.4) * R * 2.1, 0, 7);
          g.stroke();
        }
        const r = R * (age < 0.34 ? 1 - 0.2 * Math.sin((age / 0.34) * Math.PI) : 1);
        g.strokeStyle = `rgba(${Y},${0.45 + 0.55 * lit})`;
        g.lineWidth = 2 + lit;
        g.beginPath();
        if (k === 0) {
          const to = Math.atan2(pts[1][1] - y, pts[1][0] - x);
          for (let q = 0; q < 3; q++) {
            const f = to + (q * Math.PI * 2) / 3;
            g[q ? "lineTo" : "moveTo"](x + Math.cos(f) * r * 1.2, y + Math.sin(f) * r * 1.2);
          }
          g.closePath();
        } else {
          g.arc(x, y, r, 0, 7);
          if (k === n - 1) {
            g.moveTo(x + r * 0.62, y);
            g.arc(x, y, r * 0.62, 0, 7);
          }
        }
        g.stroke();
        if (k && k < n - 1) {
          /* up to the right of the ring; steeper when the next leg leaves that way */
          const out = Math.atan2(pts[k + 1][1] - y, pts[k + 1][0] - x),
            steep = out < -0.4 && out > -1.05;
          g.fillStyle = `rgba(${Y},${0.5 + 0.5 * lit})`;
          g.font = `800 ${W < 700 ? 17 : 21}px "Barlow Condensed",sans-serif`;
          g.fillText(k, x + (steep ? R * 0.45 : R + 7), y - R + (steep ? -7 : 4));
        }
        if (race && say > 0) {
          const q = tags[k - 1];
          if (!q) continue;
          const [a, b, w, h, name] = q;
          g.globalAlpha = say;
          g.fillStyle = `rgba(${halo},.82)`;
          g.strokeStyle = `rgba(${word},.2)`;
          g.lineWidth = 1;
          g.beginPath();
          g.roundRect(a, b, w, h, h / 2);
          g.fill();
          g.stroke();
          g.font = TAG;
          g.textAlign = "center";
          g.fillStyle = `rgb(${word})`;
          g.fillText(name, a + w / 2, b + h / 2 + 4.3);
          g.textAlign = "start";
          g.globalAlpha = 1;
        }
      }
      arrow(g, pts, here, Y, halo);
    }
    /* the trail behind the runner, as in a GPS replay: broad at the arrow, thinner and fainter the longer ago it ran there */
    function trail(g, pts, here, Y, halo, reach) {
      const L = [here],
        run = [0];
      let far = 0;
      const back = (f, p, tail) => {
        const d = tail - p,
          n = Math.ceil(Math.abs(d) * 40);
        for (let k = 1; k <= n && far < reach; k++) {
          const q = f(pts, p + (d * k) / n),
            o = L[L.length - 1],
            m = Math.hypot(q[0] - o[0], q[1] - o[1]);
          if (m < 0.3) continue;
          far += m;
          L.push(q);
          run.push(far);
        }
      };
      back(way, p, tail);
      if (past) back(past.way, past.p, past.tail);
      if (far < 2) return;
      const ribbon = (w0, w1) => {
          const l = [],
            r = [];
          L.forEach((q, k) => {
            const a = L[Math.max(0, k - 1)],
              b = L[Math.min(L.length - 1, k + 1)],
              m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
              w = w1 + (w0 - w1) * (1 - run[k] / reach) ** 1.4,
              e = w * Math.min(1, (far - run[k]) / 60); /* it starts as a point */
            l.push([q[0] - ((b[1] - a[1]) / m) * e, q[1] + ((b[0] - a[0]) / m) * e]);
            r.push([q[0] + ((b[1] - a[1]) / m) * e, q[1] - ((b[0] - a[0]) / m) * e]);
          });
          g.beginPath();
          l.concat(r.reverse()).forEach((q) => g.lineTo(...q));
          g.fill();
        },
        fade = (c, stops) => {
          const f = g.createRadialGradient(here[0], here[1], 0, here[0], here[1], reach);
          stops.forEach(([q, a]) => f.addColorStop(q, `rgba(${c},${a})`));
          return f;
        };
      g.fillStyle = fade(halo, [
        [0, 0.75],
        [0.6, 0.3],
        [1, 0],
      ]);
      ribbon(6, 2.2);
      g.fillStyle = fade(Y, [
        [0, 1],
        [0.45, 0.62],
        [1, 0],
      ]);
      ribbon(3.7, 0.8);
      g.fillStyle = fade("255,255,255", [
        [0, 0.85],
        [0.28, 0],
        [1, 0],
      ]);
      ribbon(1.3, 0.3);
    }
    /* where the arrow wants to point: the way it runs. At a control it keeps the way it came, until it runs on */
    function aim(pts) {
      const there = Math.abs(goal - p) < 0.03;
      if (there && hd !== null) return hw;
      let a = way(pts, cut ? p - 0.03 : Math.max(-1, p - 0.03)),
        b = way(pts, there ? p : cut ? p + 0.03 : Math.min(pts.length - 1, p + 0.03));
      if (goal < p - 0.001) [a, b] = [b, a];
      return Math.atan2(b[1] - a[1], b[0] - a[0]);
    }
    const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
    /* the runner: a thick arrow with a white edge, folded along the middle and lit from above, that leans into its turns. A
       headlamp shines ahead of it. It is a little larger while it runs */
    function arrow(g, pts, here, Y, halo) {
      const night = Y === "255,231,77",
        a = hd === null ? aim(pts) : hd,
        fast = Math.min(1, Math.abs(v) * 0.7),
        z = 1.12 + 0.3 * fast,
        lean = Math.max(-0.4, Math.min(0.4, hv * 0.07)),
        shape = (tip, wing, notch, back) => {
          g.beginPath();
          g.moveTo(tip, 0);
          g.lineTo(-back, wing * (1 - lean));
          g.lineTo(-notch, 0);
          g.lineTo(-back, -wing * (1 + lean));
          g.closePath();
        },
        put = (dy) => {
          g.save();
          g.translate(here[0], here[1] + dy);
          g.rotate(a);
          g.scale(z * (1 + 0.08 * fast), z);
        };
      g.lineJoin = "round";
      if (night) {
        put(0);
        const far = 62 + 26 * fast,
          c = g.createRadialGradient(8, 0, 0, 8, 0, far);
        c.addColorStop(0, "rgba(255,246,205,.21)");
        c.addColorStop(0.4, "rgba(255,246,205,.075)");
        c.addColorStop(1, "rgba(255,246,205,0)");
        g.fillStyle = c;
        for (const w of [0.5, 0.44, 0.38, 0.32, 0.26, 0.19]) {
          g.beginPath();
          g.moveTo(4, 0);
          g.arc(8, 0, far, -w, w);
          g.fill();
        }
        g.restore();
      }
      /* the shadow on the ground, the thickness, the white edge */
      put(7 + 3 * fast);
      g.fillStyle = g.strokeStyle = night ? "rgba(0,16,34,.36)" : "rgba(0,40,71,.2)";
      g.lineWidth = 4;
      shape(12, 8.6, 5, 9);
      g.fill();
      g.stroke();
      g.restore();
      for (const [dy, c] of [
        [2.6, night ? "#a9bccd" : "#b9c9d8"],
        [0, "#fff"],
      ]) {
        put(dy);
        g.fillStyle = g.strokeStyle = c;
        g.lineWidth = 4.6;
        shape(12, 8.6, 5, 9);
        g.fill();
        g.stroke();
        g.restore();
      }
      put(0);
      const [lo, hi] = night
          ? [
              [248, 196, 12],
              [255, 240, 130],
            ]
          : [
              [0, 43, 77],
              [24, 104, 166],
            ],
        side = (s) => {
          /* how much this half faces the light, which comes from above on the left */
          const f = 0.5 + 0.5 * Math.cos(a + (s * Math.PI) / 2 + 2.1);
          g.fillStyle = `rgb(${lo.map((q, k) => Math.round(q + (hi[k] - q) * f)).join()})`;
          g.beginPath();
          g.moveTo(12, 0);
          g.lineTo(-9, s * 8.6 * (1 - s * lean));
          g.lineTo(-5, 0);
          g.closePath();
          g.fill();
        };
      side(1);
      side(-1);
      g.restore();
    }

    const busy = () =>
      Math.abs(p - goal) > 0.0005 ||
      Math.abs(v) > 0.001 ||
      Math.abs(tail - begun) > 0.003 ||
      Math.abs(lamp.a - lamp.ta) > 0.01 ||
      lamp.ta > 0 ||
      waves.length ||
      route.length ||
      t - (punched[goal] || -9) < 1.3 ||
      past ||
      lift > 1.002 ||
      Math.abs(hv) > 0.02 ||
      (hd !== null && Math.abs(turn(hd, hw)) > 0.01);
    function frame(now) {
      raf = 0;
      if (document.hidden) return;
      /* full speed while something is going on, slower while the ground only breathes */
      if (!busy() && now - last < (seen ? 48 : 90)) return wake();
      const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
      last = now;
      t += dt;
      /* a critically damped spring: it can be sent somewhere else at any time and carries its speed with it */
      const w = cut ? 5.2 : route.length || (goal > 1 && goal <= races() && names.length) ? 4.6 + 0.8 * Math.max(0, races() - 2) : 6.4;
      v += (w * w * (goal - p) - 2 * w * v) * dt;
      p += v * dt;
      tail += (begun - tail) * (1 - Math.exp(-dt * 6));
      bv += (-49 * b - 14 * bv) * dt;
      b += bv * dt;
      /* on a leg of its own the view goes along with the runner, who never leaves the screen */
      const u = cut ? part(cut, p) : 1;
      if (cut && b) {
        b = 1 - u;
        bv = 0;
      }
      if (b < 0.0005) b = bv = 0;
      lift += ((cut ? 1 + cut.up * Math.sin(u * Math.PI) : 1) - lift) * (1 - Math.exp(-dt * 14));
      if (lift < 1.002) lift = 1;
      if (past && Math.abs((past.tail += (past.p - past.tail) * (1 - Math.exp(-dt * 6))) - past.p) < 0.01) past = null;
      /* the arrow turns with some weight: quickly while it runs, calmly where it stands */
      if (shown) {
        hw = aim(shown.slice(0, STAGE_CTRL.length));
        if (hd === null) hd = hw;
        const o = hit && !route.length ? 5.5 : 13;
        hv += (o * o * turn(hd, hw) - 2 * o * hv) * dt;
        hd += hv * dt;
      }
      /* there: punch, a short stop, and on to the next one */
      if (!hit && Math.abs(goal - p) < 0.02) {
        hit = true;
        punched[goal] = t;
        wait = t + (races() > 2 ? 0.18 : 0.32);
        const q = (shown && shown[goal]) || spot();
        waves.push({ x: q[0], y: q[1], a: 0.5, t: 0, r: 0, gap: 14, quiet: true });
      } else if (hit && route.length && t > wait) {
        goal = route.shift();
        leg();
        hit = false;
      }
      const k = 1 - Math.exp(-dt * 11);
      lamp.x += (lamp.tx - lamp.x) * k;
      lamp.y += (lamp.ty - lamp.y) * k;
      lamp.a += (lamp.ta - lamp.a) * (1 - Math.exp(-dt * 6));
      for (let q = waves.length; q--; ) {
        const wv = waves[q];
        wv.t += dt;
        wv.r += (52 + 80 * Math.exp(-wv.t * 2)) * dt;
        wv.gap = 14 + 8 * wv.t;
        if (wv.t > 1.7) waves.splice(q, 1);
      }
      draw(true);
      wake();
    }
    function wake() {
      if (!raf && !RM && !document.hidden) raf = requestAnimationFrame(frame);
    }
    const wave = (x, y, a) => {
      if (RM) return;
      if (waves.length > 5) waves.shift();
      waves.push({ x, y, a, t: 0, r: 0, gap: 14 });
      wake();
    };
    /* from the layout, not from the screen: a page that is still sliding in must not move the edge */
    const docLeft = (el) => {
      let x = 0;
      for (; el; el = el.offsetParent) x += el.offsetLeft;
      return x;
    };
    const docTop = (el) => {
      let y = 0;
      for (; el; el = el.offsetParent) y += el.offsetTop;
      return y;
    };
    /* what stands on the map is the same liquid glass as the tab bar: the lens (040-chrome.js) for every element the
       stylesheet marks with --lens; where the browser has no lens it keeps the stylesheet's clear glass */
    const ready = {};
    /* a new lens takes a moment to load, and shows nothing until then: the clear glass stays on that long */
    const lens = (w, h, rad) => {
      const id = lgMap(w, h, rad);
      if (ready[id] === undefined) {
        ready[id] = false;
        const im = new Image(),
          done = () => requestAnimationFrame(() => requestAnimationFrame(() => ((ready[id] = true), glass())));
        im.src = document.querySelector(`#${id} feImage`).getAttribute("href");
        im.decode().then(done, done);
      }
      return ready[id] && id;
    };
    /* the edge and the shadow of the tab bar (155-depth.css) */
    const rim = document.createElement("i");
    rim.className = "tb-rim";
    rim.setAttribute("aria-hidden", "true");
    function glass() {
      const bar = document.getElementById("tabbar");
      if (bar && bar.offsetHeight) {
        if (!rim.isConnected) bar.after(rim);
        rim.style.height = bar.offsetHeight + "px";
      }
      if (!lgOk) return;
      document.querySelectorAll(STAGE_GLASS).forEach((e) => {
        const c = getComputedStyle(e),
          w = Math.round(e.offsetWidth),
          h = Math.round(e.offsetHeight),
          id = w && h && c.getPropertyValue("--lens").trim() === "1" && lens(w, h, Math.min(parseFloat(c.borderTopLeftRadius) || 1, h / 2)),
          f = id ? `url("#${id}")` : "";
        if (e.style.backdropFilter !== f) e.style.backdropFilter = f;
      });
      /* the tab bar too, from the start and not from the first scroll */
      if (bar && bar.offsetWidth && lens(bar.offsetWidth, bar.offsetHeight)) lgBar();
    }
    function fit() {
      const on = root.classList.contains("gated"),
        host = on ? document.getElementById("gate") : document.body;
      if (host && box.parentElement !== host) on ? host.prepend(box) : document.querySelector(".terrain").after(box);
      gate = on;
      if (!on) {
        const b = document.querySelector(STAGE_BOX);
        top = Math.max(134, Math.min(b ? docTop(b) : 200, 1040));
        box.style.height = Math.round(top + STAGE_FADE - 12) + "px";
      } else box.style.height = "";
      const w = box.clientWidth,
        h = on ? box.clientHeight : parseInt(box.style.height, 10),
        dpr = Math.min(devicePixelRatio || 1, 2);
      /* on phones they are where the map of Sweden has them, on wide screens beside the title */
      const m = document.querySelector("#hero .dx-lmap"),
        n = races();
      pins = null;
      low = on ? h : top - 6;
      if (!on && m && m.offsetWidth) {
        pins = pinsOf(m, box);
        low = docTop(m) + m.offsetHeight - 20;
      } else if (!on && w >= 700 && tab === "team" && !document.querySelector(".intro") && dxStops().length) {
        /* their middle to the right of the title, a little smaller than on a phone */
        const L = STAGE_GEO,
          mid = (k) => (Math.min(...L.map((q) => q[k])) + Math.max(...L.map((q) => q[k]))) / 2,
          z = Math.min(330, w * 0.36) / dxCourse().W;
        pins = L.map((q) => [w * 0.8 + (q[0] - mid(0)) * z, Math.min(top * 0.44 + 24, 150) + (q[1] - mid(1)) * z]);
      }
      if (w && (w !== W || h !== H || !cv.width || PH < innerHeight * 1.3)) {
        W = w;
        H = h;
        PH = Math.max(PH, Math.ceil((innerHeight * 1.7) / 165) * 165);
        pc.width = Math.round(W * dpr);
        pc.height = Math.round(PH * dpr);
        pc.style.width = W + "px";
        pc.style.height = PH + "px";
        lay();
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
        cv.style.width = W + "px";
        cv.style.height = H + "px";
        if (!lamp.a) [lamp.x, lamp.y] = spot();
        draw();
      }
      glass();
      card();
      box.classList.add("on");
      edge();
      wake();
    }
    /* the phone header: scrolled, the name goes; when the white page is behind it, the menu turns navy, and so does the clock's colour */
    function edge() {
      root.classList.toggle("hd-off", !gate && scrollY >= 8);
      const light = !gate && innerWidth < 1100 && scrollY + 40 > top + STAGE_FADE * 0.45;
      if (root.classList.toggle("hd-light", light) !== wasLight) {
        wasLight = light;
        document.getElementById("themeColor").content = light ? "#ffffff" : "#003c68";
      }
      root.classList.toggle("low", scrollY > (root.scrollHeight - innerHeight) / 2 && scrollY > 8);
      /* the tab bar's icons: white while the map is behind them */
      root.classList.toggle("tb-dark", !gate && scrollY + innerHeight - 40 < top - 10);
      if (!gate && lay()) draw();
    }
    /* the way to `goal`: along the course to a neighbour, straight there past the others. After a leg of its own the next run
       starts anew too, from where the runner is */
    function leg() {
      const there = cut && Math.abs(p - cut.b) < 0.02,
        jump = Math.abs(goal - p) > 1.3;
      if (!cut && !jump) return;
      const C = cut,
        q = p,
        dir = Math.sign(goal - q) || 1,
        old = (L, x) => way(L, x, C);
      past = { way: old, p: q, tail };
      if (there && !jump) {
        cut = null;
        p = C.b;
        begun = tail = p;
        return;
      }
      const from = there ? (L) => L[Math.min(C.b, L.length - 1)] : (L) => old(L, q),
        a = from(STAGE_CTRL),
        z = STAGE_CTRL[goal];
      const was = ran();
      cut = { a: goal - dir * 1.6, b: goal, from, was, up: Math.max(0, Math.min(1.3, Math.hypot(z[0] - a[0], z[1] - a[1]) / 700 - 0.4)) };
      p = begun = tail = cut.a;
      v = dir * Math.min(Math.abs(v), 3);
    }
    /* run to a control, or to several in turn: each is punched on the way. `on` are the names of the week's races, on their page */
    function go(to, on = []) {
      const key = to.join() + on.join();
      if (to[0] === undefined || (key === sent && !first)) return;
      sent = key;
      names = on;
      /* back from a page further on: the races are run already, so only the last one is punched again */
      if (on.length && !first && p > on.length + 0.02) {
        to.forEach((k) => (punched[k] = -9));
        to = to.slice(-1);
      }
      route = to.slice(1);
      goal = to[0];
      hit = false;
      if (on.length) to.forEach((k) => (punched[k] = 0));
      if (first) {
        p = tail = goal ? goal - 0.6 : -1;
        v = 0;
      }
      begun = p;
      if (!first && !RM) leg();
      if (RM) {
        p = goal = to[to.length - 1];
        begun = tail = to[0] - 1;
        route = [];
        to.forEach((k) => (punched[k] = -9));
      }
      /* the course and the ground glide from where they were on the page before */
      if (!first && !RM && shown && W) {
        const now = places();
        slip = shown.length === now.length ? now.map((q, k) => [shown[k][0] - q[0], shown[k][1] - q[1]]) : null;
        b = slip ? 1 : 0;
        bv = 0;
      }
      first = false;
      draw(true);
      wake();
    }

    new IntersectionObserver((es) => {
      seen = es[es.length - 1].isIntersecting;
      if (seen) draw();
      wake();
    }).observe(box);
    document.addEventListener("visibilitychange", wake);
    addEventListener("scroll", edge, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(() => fit()).observe(document.querySelector("body>.container"));
    addEventListener("resize", fit, { passive: true });
    new MutationObserver(() => root.classList.contains("gated") !== gate && fit()).observe(root, {
      attributes: true,
      attributeFilter: ["class"],
    });
    /* a press makes rings only when it is meant for the map: nothing is open that it would close, and there is no button,
       link, race or box under it. A finger may be about to scroll, so its stone falls when it lifts */
    const forMap = (e) => {
      const el = e.target;
      if (!el.closest || document.querySelector("#modal .modal,#hmenu[aria-expanded=true]")) return false;
      if (el !== document.body && el !== root && !el.closest(scrollY < 8 ? "body>.container,header.nav,#gate" : "body>.container,#gate"))
        return false;
      return !el.closest("a,button,input,select,textarea,label,form,[role=button],[tabindex]," + STAGE_GLASS + "," + STAGE_BOX);
    };
    /* the mouse also carries a lamp over the ground; drawn over the map, a finger or a pressed mouse leaves smaller rings */
    let from = null,
      tap = false;
    const point = (e) => {
      const b = box.getBoundingClientRect(),
        x = e.clientX - b.left,
        y = e.clientY - b.top,
        inside = x >= 0 && y >= 0 && x <= b.width && y <= b.height,
        mouse = e.pointerType === "mouse";
      if (mouse) lamp.ta = inside ? 1 : 0;
      if (e.type === "pointerdown") {
        from = inside && forMap(e) ? [x, y] : null;
        tap = !!from && !mouse;
        if (from && mouse) wave(x, y, 0.8);
      } else if (e.type === "pointerup") {
        if (tap) wave(from[0], from[1], 0.8);
        from = null;
        tap = false;
      } else if (from && Math.hypot(x - from[0], y - from[1]) > 48) {
        if (inside) wave(x, y, 0.4);
        from = [x, y];
        tap = false;
      }
      if (!inside) return;
      if (mouse) {
        if (lamp.a < 0.03) {
          lamp.x = x;
          lamp.y = y;
        }
        lamp.tx = x;
        lamp.ty = y;
      }
      wake();
    };
    if (!RM) {
      /* before the page's own handlers, which may close what is open */
      ["pointermove", "pointerdown", "pointerup"].forEach((n) => addEventListener(n, point, { passive: true, capture: true }));
      addEventListener("pointercancel", () => ((from = null), (tap = false)), { passive: true });
      root.addEventListener("pointerleave", () => (lamp.ta = 0));
    }
    /* the gate: name, e-mail and password are controls, the button is the last one */
    document.addEventListener("focusin", (e) => {
      if (!gate) return;
      const k = { gCode: 1, gName: 1, gTeam: 1, gEmail: 2, gPw: 3, gGo: 4 }[e.target.id];
      if (k) go([k]);
    });
    return { fit, go, waves, punched };
  })();
/* boxes and rows already on screen when a page opens come up one after another. Further down the stylesheet moves them with
   the scroll; where the browser cannot do that (Firefox, older Safari), they come up here as they are reached */
const STAGE_RISE =
  "#view>.card,#view>.board,#view .hm-card,#view .hm-news,#view .hm-lg,#view .gh-f,#view .grid2 .card,#view .hm-ni,#view .hm-top li,#view .lgl-r,.bigpills>*";
const stageRise = (() => {
  if (!MAP || RM || !("IntersectionObserver" in window)) return () => {};
  const linked = CSS.supports("animation-timeline: view()"),
    met = new WeakMap();
  const io = new IntersectionObserver((es) => {
    let k = 0;
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      if (linked && performance.now() - met.get(e.target) > 400) return;
      e.target.animate([{ opacity: 0, translate: "0 24px" }, {}], {
        duration: 620,
        delay: Math.min(k++, 12) * 38,
        easing: "cubic-bezier(.23,1,.32,1)",
        fill: "backwards",
      });
    });
  });
  return () =>
    document.querySelectorAll(STAGE_RISE).forEach((e) => {
      if (met.has(e)) return;
      met.set(e, performance.now());
      io.observe(e);
    });
})();
/* after every render: the right height, and off to the page's control */
function stageSync() {
  stageCourse();
  stage.fit();
  stageRise();
  if (!document.documentElement.classList.contains("gated")) {
    /* the team page runs through all the week's races, one by one (a visitor sees it as one control) */
    const on = tab === "team" && !document.querySelector(".intro") ? dxStops().map((o) => o.id) : [];
    stage.go(on.length ? on.map((_, k) => k + 1) : [STAGE_TAB[tab]], on);
  }
}
