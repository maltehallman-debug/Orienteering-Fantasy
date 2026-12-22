/* ---------- the map stage ----------
   The site is an orienteering course and every page is a control on it: Hem is the start, Lag the week's
   races (1, 2 ...), then Poäng, Ligor and Profil, and the rules are the finish. One canvas behind the top of the page draws a living contour map. When the page
   changes, the camera runs along the course to the next control. The ground rises under the mouse, and a press
   is a stone dropped in water. The gate uses the same stage: each field you reach is a control.
   Shown where MAP is on (030-demo-design.js): the demo for now.
   Drawn only while it is on screen; with reduced motion it is one still picture. */
/* the team page has one control for each place the week's races are held (dxStops), so the pages after it count on */
let STAGE_CTRL = [],
  STAGE_TAB = {};
function stageCourse() {
  const n = Math.max(1, dxStops().length);
  if (STAGE_CTRL.length === n + 5) return;
  const more = (n - 1) * 170;
  STAGE_CTRL = [[0, 0]];
  for (let k = 0; k < n; k++) STAGE_CTRL.push([430 + k * 170, 250 - (k % 2) * 46]);
  [
    [980, 40],
    [1370, 390],
    [1900, 180],
    [2380, 470],
  ].forEach(([x, y]) => STAGE_CTRL.push([x + more, y]));
  STAGE_TAB = { home: 0, team: 1, rounds: n + 1, leagues: n + 2, profile: n + 3, rules: n + 4, ch: n + 4 };
}
/* the first box of the page: from just above it and STAGE_FADE px down, the map fades into the white page */
const STAGE_BOX = "#view .gh-f,#view .panel,#view .board,#view .card,#view .hm-card,#view .livecard,#view .lg-locked";
const STAGE_FADE = 190;
const STAGE_GLASS = ".facts>div,.gh-stats>div,.pf-hero~.kv>div,.hm-hero .btn,#hero .intro .btn,.bigpills>*";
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
    const g = cv.getContext("2d");
    let W = 0,
      H = 0,
      top = 0 /* where the first box starts */,
      p = 0 /* where the runner is on the course: 1.5 is halfway between control 1 and 2 */,
      v = 0,
      goal = 0,
      first = true,
      raf = 0,
      last = 0,
      t = 0,
      seen = true,
      sweden = false /* the phone's team page: the course runs on its map of Sweden instead (dxMap) */,
      gate = false;
    const lamp = { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0 },
      waves = [];

    const at = (q) => {
      if (!STAGE_CTRL.length) stageCourse();
      const k = Math.max(0, Math.min(STAGE_CTRL.length - 2, Math.floor(q))),
        f = q - k,
        a = STAGE_CTRL[k],
        b = STAGE_CTRL[k + 1];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    /* where on the stage the current control stands: beside the text, never under it */
    const spot = () => {
      if (gate) return [W * 0.8, Math.min(H * 0.16, 130)];
      if (W < 700)
        return [
          W * 0.83,
          Math.max(
            document.querySelector("body>.container").offsetTop + 26,
            document.querySelector(".intro") ? 128 : Math.min(top * 0.42 + 24, 190),
          ),
        ];
      return document.querySelector(".pf-hero") ? [W * 0.86, 58] : [W * 0.74, Math.min(top * 0.46 + 33, 190)];
    };
    const ground = (x, y) =>
      Math.sin(x * 0.0058 + 1.4 * Math.sin(y * 0.0041 + t * 0.11)) +
      0.85 * Math.sin(y * 0.0083 + 1.2 * Math.sin(x * 0.0049 - t * 0.09)) +
      0.4 * Math.sin((x - y) * 0.0117 + t * 0.13);

    /* a stone in water: rings follow each other out from where it fell, further and further apart, and die away.
       `s` counts rings back from the front (0 is the first crest, -1 the next) */
    const crest = (w, s, d) => (w.a * Math.exp(-1.15 * w.t) * Math.exp(-((s + 1.3) ** 2) / 3)) / Math.sqrt(1 + d / 170);
    const swell = (w, d) => {
      const s = (d - w.r) / w.gap;
      return s > 0.6 || s < -5 ? 0 : crest(w, s, d) * Math.cos(s * 2 * Math.PI);
    };
    function rings() {
      for (const w of waves) {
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
          const l = g.createRadialGradient(w.x, w.y, 0, w.x, w.y, 26);
          l.addColorStop(0, `rgba(255,255,255,${0.6 * f * w.a})`);
          l.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = l;
          g.fillRect(w.x - 26, w.y - 26, 52, 52);
        }
      }
    }

    function draw() {
      if (!W || !H) return;
      const [ax, ay] = spot(),
        c = at(p),
        ox = c[0] - ax,
        oy = c[1] - ay,
        G = W < 700 ? 11 : 15,
        nx = Math.ceil(W / G) + 1,
        ny = Math.ceil(H / G) + 1,
        h = new Float32Array(nx * ny);
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const x = i * G,
            y = j * G;
          /* seen through water: a passing ring bends the lines under it */
          let bx = 0,
            by = 0;
          for (const w of waves) {
            const d = Math.hypot(x - w.x, y - w.y) || 1,
              m = (swell(w, d) * 15) / d;
            bx += (x - w.x) * m;
            by += (y - w.y) * m;
          }
          let z = ground(x + ox + bx, y + oy + by);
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
            if (a > z !== b > z) q.push((i + (z - a) / (b - a)) * G, j * G);
            if (b > z !== d > z) q.push((i + 1) * G, (j + (z - b) / (d - b)) * G);
            if (e > z !== d > z) q.push((i + (z - e) / (d - e)) * G, (j + 1) * G);
            if (a > z !== e > z) q.push(i * G, (j + (z - a) / (e - a)) * G);
            const P = L % 5 === 0 ? bold : thin;
            for (let k = 0; k + 3 < q.length; k += 4) {
              P.moveTo(q[k], q[k + 1]);
              P.lineTo(q[k + 2], q[k + 3]);
            }
          }
        }
      const dpr = cv.width / W;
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
      rings();
      if (!sweden) course(ox, oy);
    }
    /* the course: legs already run are solid, the ones ahead dashed; the control you are at is lit */
    function course(ox, oy) {
      const R = W < 700 ? 17 : 22,
        n = STAGE_CTRL.length,
        Y = "255,231,77",
        here = at(p),
        /* the legs are clear near the runner and fade away from there, so they never compete with the text */
        leg = g.createRadialGradient(here[0] - ox, here[1] - oy, R, here[0] - ox, here[1] - oy, W < 700 ? 190 : 420);
      leg.addColorStop(0, `rgba(${Y},.8)`);
      leg.addColorStop(1, `rgba(${Y},.07)`);
      g.lineCap = "round";
      g.lineWidth = 2;
      for (let k = 0; k < n - 1; k++) {
        const a = STAGE_CTRL[k],
          b = STAGE_CTRL[k + 1],
          len = Math.hypot(b[0] - a[0], b[1] - a[1]),
          ux = (b[0] - a[0]) / len,
          uy = (b[1] - a[1]) / len,
          gap = R + 7,
          seg = (from, to, run) => {
            if (to <= from) return;
            g.setLineDash(run ? [] : [2, 9]);
            g.strokeStyle = leg;
            g.globalAlpha = run ? 1 : 0.7;
            g.beginPath();
            g.moveTo(a[0] - ox + ux * from, a[1] - oy + uy * from);
            g.lineTo(a[0] - ox + ux * to, a[1] - oy + uy * to);
            g.stroke();
          },
          done = Math.max(0, Math.min(1, p - k)) * len;
        seg(gap, Math.min(done, len - gap), true);
        seg(Math.max(gap, done), len - gap, false);
      }
      g.setLineDash([]);
      g.globalAlpha = 1;
      for (let k = 0; k < n; k++) {
        const x = STAGE_CTRL[k][0] - ox,
          y = STAGE_CTRL[k][1] - oy,
          near = Math.max(0, 1 - Math.abs(p - k) * 2.2);
        if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
        g.strokeStyle = `rgba(${Y},${0.45 + 0.55 * near})`;
        g.lineWidth = 2 + near;
        if (near > 0.01) {
          const l = g.createRadialGradient(x, y, 0, x, y, R * 3.4);
          l.addColorStop(0, `rgba(${Y},${0.3 * near})`);
          l.addColorStop(1, `rgba(${Y},0)`);
          g.fillStyle = l;
          g.fillRect(x - R * 4, y - R * 4, R * 8, R * 8);
        }
        g.beginPath();
        if (k === 0) {
          const r = R * 1.2,
            to = Math.atan2(STAGE_CTRL[1][1], STAGE_CTRL[1][0]);
          for (let q = 0; q < 3; q++) {
            const f = to + (q * Math.PI * 2) / 3;
            g[q ? "lineTo" : "moveTo"](x + Math.cos(f) * r, y + Math.sin(f) * r);
          }
          g.closePath();
        } else {
          g.arc(x, y, R, 0, 7);
          if (k === n - 1) {
            g.moveTo(x + R * 0.62, y);
            g.arc(x, y, R * 0.62, 0, 7);
          }
        }
        g.stroke();
        if (k && k < n - 1) {
          g.fillStyle = `rgba(${Y},${0.5 + 0.5 * near})`;
          g.font = `800 ${W < 700 ? 17 : 21}px "Barlow Condensed",sans-serif`;
          g.fillText(k, x + R + 7, y - R + 4);
        }
      }
      if (Math.abs(p - goal) > 0.004) {
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(here[0] - ox, here[1] - oy, 5, 0, 7);
        g.fill();
      }
    }

    const busy = () =>
      Math.abs(p - goal) > 0.0005 || Math.abs(v) > 0.001 || Math.abs(lamp.a - lamp.ta) > 0.01 || lamp.ta > 0 || waves.length;
    function frame(now) {
      raf = 0;
      if (!seen || document.hidden) return;
      /* full speed while something is going on, half speed while the ground only breathes */
      if (!busy() && now - last < 32) return wake();
      const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
      last = now;
      t += dt;
      /* a critically damped spring: it can be sent somewhere else at any time and carries its speed with it */
      const w = 6.4;
      v += (w * w * (goal - p) - 2 * w * v) * dt;
      p += v * dt;
      const k = 1 - Math.exp(-dt * 11);
      lamp.x += (lamp.tx - lamp.x) * k;
      lamp.y += (lamp.ty - lamp.y) * k;
      lamp.a += (lamp.ta - lamp.a) * (1 - Math.exp(-dt * 6));
      for (let q = waves.length; q--; ) {
        const wv = waves[q];
        wv.t += dt;
        wv.r += (150 + 130 * Math.exp(-wv.t * 1.6)) * dt;
        wv.gap = 21 + 11 * wv.t;
        if (wv.t > 3.2) waves.splice(q, 1);
      }
      draw();
      wake();
    }
    function wake() {
      if (!raf && !RM && seen && !document.hidden) raf = requestAnimationFrame(frame);
    }
    const wave = (x, y, a) => {
      if (RM) return;
      if (waves.length > 5) waves.shift();
      waves.push({ x, y, a, t: 0, r: 0, gap: 21 });
      wake();
    };
    /* from the layout, not from the screen: a page that is still sliding in must not move the edge */
    const docTop = (el) => {
      let y = 0;
      for (; el; el = el.offsetParent) y += el.offsetTop;
      return y;
    };
    /* what stands on the map is the same liquid glass as the tab bar: the lens (040-chrome.js) for every element the
       stylesheet marks with --lens; where the browser has no lens it keeps the stylesheet's clear glass */
    function glass() {
      if (!lgOk) return;
      document.querySelectorAll(STAGE_GLASS).forEach((e) => {
        const c = getComputedStyle(e),
          w = Math.round(e.offsetWidth),
          h = Math.round(e.offsetHeight),
          on = w && h && c.getPropertyValue("--lens").trim() === "1",
          f = on ? `url("#${lgMap(w, h, Math.min(parseFloat(c.borderTopLeftRadius) || 1, h / 2))}")` : "";
        if (e.style.backdropFilter !== f) e.style.backdropFilter = f;
      });
    }
    function fit() {
      const on = root.classList.contains("gated"),
        host = on ? document.getElementById("gate") : document.body;
      if (host && box.parentElement !== host) on ? host.prepend(box) : document.querySelector(".terrain").after(box);
      gate = on;
      const m = document.querySelector("#hero .dx-lmap");
      sweden = !!m && m.offsetWidth > 0;
      if (!on) {
        const b = document.querySelector(STAGE_BOX);
        top = Math.max(134, Math.min(b ? docTop(b) : 200, 1040));
        box.style.height = Math.round(top + STAGE_FADE - 12) + "px";
      } else box.style.height = "";
      const w = box.clientWidth,
        h = on ? box.clientHeight : parseInt(box.style.height, 10),
        dpr = Math.min(devicePixelRatio || 1, 2);
      if (w && (w !== W || h !== H || !cv.width)) {
        W = w;
        H = h;
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
        cv.style.width = W + "px";
        cv.style.height = H + "px";
        if (!lamp.a) [lamp.x, lamp.y] = spot();
        draw();
      }
      glass();
      box.classList.add("on");
      edge();
      wake();
    }
    /* the phone header is part of the map at the top of the page and turns to glass as soon as anything slides under it */
    function edge() {
      root.classList.toggle("on-map", !gate && scrollY < 8);
      /* the tab bar's icons: white while the map or the bottom band is behind them */
      const y = scrollY + innerHeight - 40,
        band = document.querySelector(".bigpills");
      root.classList.toggle("tb-dark", !gate && (y < top - 10 || (!!band && y > docTop(band) + 78)));
    }
    function go(k) {
      if (k === undefined || (k === goal && !first)) return;
      goal = k;
      if (first || RM) {
        p = RM ? k : Math.max(0, k - 0.6);
        v = 0;
      }
      first = false;
      draw();
      wake();
    }

    new IntersectionObserver((es) => {
      seen = es[es.length - 1].isIntersecting;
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
    /* the mouse carries a lamp over the ground; a press drops a stone, and a finger drawn over the map leaves small ones */
    let from = null;
    const point = (e, press) => {
      const b = box.getBoundingClientRect(),
        x = e.clientX - b.left,
        y = e.clientY - b.top,
        inside = x >= 0 && y >= 0 && x <= b.width && y <= b.height,
        mouse = e.pointerType === "mouse";
      if (mouse) lamp.ta = inside ? 1 : 0;
      if (!inside) return;
      if (mouse) {
        if (lamp.a < 0.03) {
          lamp.x = x;
          lamp.y = y;
        }
        lamp.tx = x;
        lamp.ty = y;
      }
      if (press || (from && Math.hypot(x - from[0], y - from[1]) > 64)) {
        wave(x, y, press ? 1 : 0.4);
        from = [x, y];
      }
      wake();
    };
    if (!RM) {
      addEventListener("pointermove", (e) => point(e, false), { passive: true });
      addEventListener("pointerdown", (e) => point(e, true), { passive: true });
      ["pointerup", "pointercancel"].forEach((n) => addEventListener(n, () => (from = null), { passive: true }));
      root.addEventListener("pointerleave", () => (lamp.ta = 0));
    }
    /* the gate: name, e-mail and password are controls, the button is the last one */
    document.addEventListener("focusin", (e) => {
      if (!gate) return;
      const k = { gCode: 1, gName: 1, gTeam: 1, gEmail: 2, gPw: 3, gGo: 4 }[e.target.id];
      if (k) go(k);
    });
    return { fit, go };
  })();
/* after every render: the right height, and off to the page's control */
function stageSync() {
  stageCourse();
  stage.fit();
  if (!document.documentElement.classList.contains("gated")) stage.go(STAGE_TAB[tab]);
}
