/* ---- moving a runner between the A and the B team (the map theme): lift the card and drag it onto a card or an empty
   place in the other team. A finger holds the card for a moment first, so the page can still be scrolled from a card; a
   mouse just drags. The card you hover over glides to the place that is left, so you see the swap before you let go.
   The button under the card does the same with two taps (data-swap in 160-events.js). ---- */
let flipSkip = false /* the drag has moved the cards itself: no glide after the next render */,
  dragHinted = false;
/* the two changes: change places with a runner in the other team, or move to an empty place there */
function swapTeams(i, j) {
  const ia = plan.a.includes(i);
  if (i === j || ia === plan.a.includes(j)) return false;
  if (ia) plan.a[plan.a.indexOf(i)] = j;
  else plan.a[plan.a.indexOf(j)] = i;
  /* the B team stands in the squad's order, so they change places there too and each lands where the other was */
  if (MAP) plan.squad = plan.squad.map((k) => (k === i ? j : k === j ? i : k));
  save();
  return true;
}
const canMoveTo = (i, team) =>
  team === "A" ? !plan.a.includes(i) && plan.a.length < AS : plan.a.includes(i) && plan.squad.length - plan.a.length < D.squad - AS;
function moveToTeam(i, team) {
  if (!canMoveTo(i, team)) return false;
  if (team === "A") plan.a.push(i);
  else plan.a = plan.a.filter((x) => x !== i);
  fixLeaders();
  save();
  return true;
}
if (MAP) {
  const HOLD = 260,
    root = document.documentElement;
  let press = null /* a finger or the mouse is down on a card */,
    drag = null,
    quiet = 0; /* the click that follows a drag is not a click */
  const cardEl = (i) => document.querySelector(`#view .sqc[data-card="${i}"]`),
    mid = (r) => [r.left + r.width / 2, r.top + r.height / 2],
    hold = (e) => drag && e.cancelable && e.preventDefault();
  const targets = (i) => {
    const mine = plan.a.includes(i),
      box = document.querySelector(mine ? "#view .sq-b" : "#view .sq-a");
    if (!box) return [];
    const free = canMoveTo(i, mine ? "B" : "A");
    return [...box.children].filter((el) => el.dataset.card !== undefined || (free && el.matches(".sqc-e")));
  };
  function unpress() {
    if (!press) return;
    clearTimeout(press.t);
    press.el.removeEventListener("touchmove", hold);
    press = null;
  }
  function lift() {
    const { i, x, y } = press,
      src = cardEl(i),
      sh = src && src.querySelector(".sqc-sh");
    if (!sh || drag) return;
    const r = sh.getBoundingClientRect(),
      g = document.createElement("div");
    g.className = "sqc dg-card";
    g.setAttribute("aria-hidden", "true");
    g.append(sh.cloneNode(true));
    g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    document.body.append(g);
    src.classList.add("dg-src");
    const list = targets(i);
    list.forEach((el) => el.classList.add("dg-ok"));
    root.classList.add("dg-on");
    drag = { i, g, r, x0: x, y0: y, x, y, list, over: null, raf: 0, s: null };
    drag.s = spring([0, 0, 1], 24, 0.72, pose(drag));
    drag.s.to([0, 0, 1.12]);
    buzz("tap");
    drag.raf = requestAnimationFrame(step);
  }
  /* the lifted card trails the finger a little, and leans into the way it moves */
  const pose =
    (d) =>
    ([x, y, z]) => {
      const lim = (q, m) => Math.max(-m, Math.min(m, q)).toFixed(2),
        [vx, vy] = d.s ? d.s.v : [0, 0];
      d.g.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) perspective(700px) rotateY(${lim(vx * 0.022, 26)}deg) rotateX(${lim(-vy * 0.022, 22)}deg) rotate(${lim(vx * 0.007, 9)}deg) scale(${z.toFixed(3)})`;
    };
  /* the card you are over leaves its place for the one that is free */
  function hover(el) {
    const d = drag;
    if (d.over === el) return;
    if (d.over) {
      d.over.classList.remove("dg-over");
      const s = d.over.querySelector(".sqc-sh");
      if (s) s.style.translate = "";
    }
    d.over = el;
    if (!el) return;
    buzz("tap");
    el.classList.add("dg-over");
    const s = el.querySelector(".sqc-sh"),
      src = cardEl(d.i);
    if (s && src) {
      const a = src.getBoundingClientRect(),
        b = el.getBoundingClientRect();
      s.style.translate = `${a.left - b.left}px ${a.top - b.top}px`;
    }
  }
  function step() {
    const d = drag;
    if (!d) return;
    /* near the top or the bottom the page scrolls, so the other team can always be reached */
    const top = 130,
      low = innerHeight - 110,
      s = d.y < top ? (d.y - top) / 9 : d.y > low ? (d.y - low) / 9 : 0;
    if (s) scrollBy({ top: Math.max(-13, Math.min(13, s)), behavior: "instant" });
    d.s.to([d.x - d.x0, d.y - d.y0, 1.12]);
    const cx = d.r.left + d.r.width / 2 + d.x - d.x0,
      cy = d.r.top + d.r.height / 2 + d.y - d.y0;
    let best = null,
      near = d.r.width * 0.72;
    for (const el of d.list) {
      const [mx, my] = mid((el.querySelector(".sqc-slot") || el).getBoundingClientRect()),
        q = Math.hypot(mx - cx, (my - cy) * 0.75);
      if (q < near) {
        near = q;
        best = el;
      }
    }
    hover(best);
    d.raf = requestAnimationFrame(step);
  }
  function drop(cancel) {
    const d = drag;
    if (!d) return;
    cancelAnimationFrame(d.raf);
    drag = null;
    quiet = performance.now() + 400;
    const el = cancel ? null : d.over,
      j = el && el.dataset.card,
      team = el && el.closest(".sq-a") ? "A" : "B";
    document.querySelectorAll(".dg-ok,.dg-over,.dg-src").forEach((n) => n.classList.remove("dg-ok", "dg-over", "dg-src"));
    root.classList.remove("dg-on");
    if (d.over) {
      const s = d.over.querySelector(".sqc-sh");
      if (s) {
        /* a swap leaves it where it is: the page is drawn again with the two in each other's places */
        if (el) s.style.transition = "none";
        s.style.translate = "";
        if (el) requestAnimationFrame(() => (s.style.transition = ""));
      }
    }
    if (el) {
      flipSkip = true;
      if (j !== undefined ? swapTeams(d.i, +j) : moveToTeam(d.i, team)) buzz("ok");
      render();
      flipSkip = false;
    }
    /* the lifted card lands in its place, and the real one takes over */
    const home = cardEl(d.i),
      sh = home && home.querySelector(".sqc-sh");
    if (!sh || RM) {
      d.s.stop();
      return d.g.remove();
    }
    const b = sh.getBoundingClientRect();
    sh.style.visibility = "hidden";
    const end = () => {
      sh.style.visibility = "";
      d.g.remove();
    };
    /* on with the speed it has, down into its place */
    const land = spring([...d.s.x], 17, 0.78, pose(d), end);
    d.s.stop();
    land.v = [...d.s.v];
    d.s = land;
    land.to([b.left - d.r.left, b.top - d.r.top, 1]);
    d.g.classList.add("dg-down");
  }
  document.addEventListener("pointerdown", (e) => {
    if (drag || !e.isPrimary || e.button || swapSel !== null || tab !== "team") return;
    const c = e.target.closest && e.target.closest("#view .sqc-sh"),
      box = c && c.closest(".sqc[data-card]");
    if (!box || !box.querySelector(".sw:not([disabled])")) return;
    unpress();
    press = { i: +box.dataset.card, el: c, x: e.clientX, y: e.clientY, touch: e.pointerType !== "mouse", t: 0 };
    if (press.touch) {
      c.addEventListener("touchmove", hold, { passive: false });
      press.t = setTimeout(lift, HOLD);
    }
  });
  addEventListener("pointermove", (e) => {
    if (drag) {
      drag.x = e.clientX;
      drag.y = e.clientY;
    } else if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > (press.touch ? 9 : 6)) press.touch ? unpress() : lift();
  });
  addEventListener("pointerup", () => {
    drop();
    unpress();
  });
  ["pointercancel", "blur"].forEach((n) =>
    addEventListener(n, () => {
      drop(true);
      unpress();
    }),
  );
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (drag) drop(true);
    else if (swapSel !== null) {
      swapSel = null;
      render();
    }
  });
  /* no picture menu and no browser drag from a card that is held */
  document.addEventListener("contextmenu", (e) => press && e.preventDefault());
  document.addEventListener("dragstart", (e) => e.target.closest && e.target.closest(".sqc-sh") && e.preventDefault());
  addEventListener(
    "click",
    (e) => {
      if (performance.now() < quiet) {
        quiet = 0;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      /* with a card picked by its button, a tap anywhere else puts it down again */
      if (swapSel !== null && tab === "team" && !e.target.closest("[data-swap],[data-swapwith],[data-moveto]")) {
        e.preventDefault();
        e.stopPropagation();
        swapSel = null;
        render();
      }
    },
    true,
  );
}
