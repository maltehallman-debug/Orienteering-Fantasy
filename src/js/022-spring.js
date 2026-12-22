/* ---------- springs ----------
   What a finger moves has weight: it starts from where it is, keeps the speed it has and can be sent somewhere else at any
   moment. spring() moves a few numbers together; `w` is how fast (about 12 calm, 26 quick), `z` how much it swings (1 none,
   .5 a lot). draw(x) gets the numbers every frame, rest() comes when they have stopped. */
function spring(x, w, z, draw, rest) {
  const s = { x: [...x], v: x.map(() => 0), goal: [...x], w, z, on: false };
  let last = 0;
  const frame = (now) => {
    if (!s.on) return;
    let left = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    for (; left > 0; left -= 0.008) {
      const dt = Math.min(0.008, left);
      s.x.forEach((q, k) => {
        s.v[k] += (s.w * s.w * (s.goal[k] - q) - 2 * s.z * s.w * s.v[k]) * dt;
        s.x[k] += s.v[k] * dt;
      });
    }
    if (s.x.every((q, k) => Math.abs(q - s.goal[k]) < 0.004 && Math.abs(s.v[k]) < 0.05)) {
      s.x = [...s.goal];
      s.v = s.v.map(() => 0);
      s.on = false;
      draw(s.x);
      if (rest) rest();
      return;
    }
    draw(s.x);
    requestAnimationFrame(frame);
  };
  s.to = (goal, v) => {
    s.goal = [...goal];
    if (v) s.v = [...v];
    if (s.on) return;
    s.on = true;
    last = performance.now();
    requestAnimationFrame(frame);
  };
  s.stop = () => (s.on = false);
  return s;
}
/* a runner's card under the pointer leans toward it and catches the light there; let go, it swings back.
   --rx/--ry how it leans, --mx/--my where the light is, --lf how far it is lifted (look in 175-touch-motion.css) */
const leans = new WeakMap();
function leanTo(c, x, y) {
  let s = leans.get(c);
  if (!s) {
    s = spring(
      [0, 0, 50, 20, 0],
      17,
      0.42,
      ([rx, ry, mx, my, lf]) => {
        c.classList.add("lean");
        const p = (n, v, u) => c.style.setProperty(n, v.toFixed(2) + u);
        p("--rx", rx, "deg");
        p("--ry", ry, "deg");
        p("--mx", mx, "%");
        p("--my", my, "%");
        p("--lf", Math.max(0, lf), "");
      },
      () => {
        if (s.goal[4]) return;
        c.classList.remove("lean");
        ["--rx", "--ry", "--mx", "--my", "--lf"].forEach((n) => c.style.removeProperty(n));
      },
    );
    leans.set(c, s);
  }
  s.to([(0.5 - y) * 22, (x - 0.5) * 26, x * 100, y * 100, 1]);
}
function leanOff(c) {
  const s = leans.get(c);
  if (s) s.to([0, 0, s.goal[2], s.goal[3], 0]);
}
