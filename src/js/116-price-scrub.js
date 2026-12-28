/* ---------- the price curve under the finger ----------
   Draw along the curve in a runner's profile and the big price over it says what the runner cost there; let go and both
   go back to today. The curve is drawn by dxPrice() (030-demo-design.js), look in demo.css. */
(() => {
  let on = null; /* the curve that is read right now */
  const dots = new WeakMap(),
    list = (g, n) => g.dataset[n].split(",").map(Number);
  /* the dot at x (0 the first week, 1 today): on the line, also between two weeks */
  const place = (g, x) => {
    const y = list(g, "y"),
      k = Math.max(0, Math.min(1, x)) * (y.length - 1),
      a = Math.floor(k),
      b = Math.min(y.length - 1, a + 1);
    g.style.setProperty("--x", (k / (y.length - 1)).toFixed(4));
    g.style.setProperty("--y", (y[a] + (y[b] - y[a]) * (k - a)).toFixed(2) + "%");
    return Math.round(k);
  };
  const say = (g, k) => {
    const v = list(g, "p")[k],
      el = g.parentElement.querySelector(".dxp-top b");
    g.setAttribute("aria-valuenow", k);
    g.setAttribute("aria-valuetext", fmFull(v));
    if (el.textContent !== fmFull(v)) el.textContent = fmFull(v);
  };
  const dot = (g) => {
    if (!dots.has(g)) {
      const s = spring([1], 20, 1, ([x]) => place(g, x));
      dots.set(g, s);
    }
    return dots.get(g);
  };
  const read = (g, clientX) => {
    const r = g.getBoundingClientRect(),
      x = Math.max(0, Math.min(1, (clientX - r.left - r.width * 0.0125) / (r.width * 0.975))),
      s = dot(g);
    on = g;
    g.parentElement.classList.add("reading");
    s.stop();
    s.x = [x];
    s.v = [0];
    say(g, place(g, x));
  };
  const leave = () => {
    if (!on) return;
    const g = on;
    on = null;
    g.parentElement.classList.remove("reading");
    say(g, list(g, "p").length - 1);
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) place(g, 1);
    else dot(g).to([1]);
  };
  const at = (e) => e.target.closest && e.target.closest(".dxp-g[data-p]");
  /* a finger may be on its way to scroll: it reads once it moves sideways or rests */
  let wait = null;
  const drop = () => {
    if (wait) clearTimeout(wait.t);
    wait = null;
  };
  document.addEventListener("pointerdown", (e) => {
    const g = at(e);
    if (!g || !e.isPrimary) return;
    if (e.pointerType === "mouse") return read(g, e.clientX);
    drop();
    wait = { g, x: e.clientX, id: e.pointerId };
    wait.t = setTimeout(() => {
      if (wait) read(wait.g, wait.x);
    }, 130);
  });
  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "mouse") {
        const g = e.buttons && on ? on : at(e);
        return g ? read(g, e.clientX) : leave();
      }
      if (!wait || e.pointerId !== wait.id) return;
      if (on || Math.abs(e.clientX - wait.x) > 4) read(wait.g, e.clientX);
    },
    { passive: true },
  );
  ["pointerup", "pointercancel"].forEach((n) =>
    document.addEventListener(n, (e) => {
      if (e.pointerType === "mouse" && at(e)) return;
      drop();
      leave();
    }),
  );
  document.addEventListener("keydown", (e) => {
    const g = at(e),
      step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!g || !step) return;
    e.preventDefault();
    const n = list(g, "p").length - 1,
      k = Math.max(0, Math.min(n, +g.getAttribute("aria-valuenow") + step));
    on = g;
    g.parentElement.classList.toggle("reading", k < n);
    dot(g).stop();
    dot(g).x = [k / n];
    place(g, k / n);
    say(g, k);
  });
  document.addEventListener("focusout", (e) => at(e) && leave());
})();
