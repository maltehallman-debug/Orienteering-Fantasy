/* ---------- the week calendar (a sheet; look in 170-week-calendar.css) ----------
   On top: the round, its seven days on a wheel, and when it locks. The wheel holds every day from this week to the
   end of the season; it turns with a finger and stops on whole weeks. A day with races is a control on a course.
   Below: the races day by day, with the own runners who have entered, and the rounds that come next. */
const WK_LOCK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';
const wkCap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const stoDay = (ms) => new Date(ms).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
/* how long it is to the lock, in words */
function wkLeft(r) {
  const h = (lockAt(r) - Date.now()) / 36e5;
  if (h <= 0) return "Låst";
  const d = Math.round((Date.parse(stoDay(lockAt(r))) - Date.parse(stoDay(Date.now()))) / 864e5);
  return d > 1 ? "om " + d + " dagar" : d === 1 ? "i morgon" : h >= 1 ? "om " + Math.floor(h) + " tim" : "om " + Math.ceil(h * 60) + " min";
}
/* the days the week's races are on. The premiere's are known before its races are listed */
function wkDays(r) {
  const rd = D.rounds[r],
    c = comps(r);
  if (c.length) return [...new Set(c.map((x) => x.date))];
  return rd.launch && D.launch ? (D.launch.dates || []).filter((d) => d >= rd.start && d <= rd.end) : [];
}
/* who in the own team has entered a race */
const wkMine = (x, r) =>
  inUI() && plan.squad
    ? plan.squad.filter((i) => entOf(i, r).some((u) => u.date === x.date && compName(u.name).toLowerCase() === x.n.toLowerCase()))
    : [];
function wkRace(x, r) {
  const n = entCount(x),
    me = wkMine(x, r),
    pl = dxPlace(x.n),
    sub = [pl ? pl[1] : "", n ? n + " anmälda" : ""].filter(Boolean).join(" · "),
    name = x.lr
      ? `<a href="https://liveresultat.orientering.se/followfull.php?comp=${x.lr}" target="_blank" rel="noopener">${esc(x.n)} ↗</a>`
      : esc(x.n);
  return `<li><div><b>${name}${x.tier > 1 ? `<i class="wkc-x">×${x.tier}</i>` : ""}</b>${sub ? `<span>${sub}</span>` : ""}</div>${
    me.length
      ? `<span class="wkc-me" role="img" aria-label="${me.length} av dina löpare är anmälda">${me
          .slice(0, 3)
          .map((i) => avatar(i, "sm"))
          .join("")}${me.length > 3 ? `<i>+${me.length - 3}</i>` : ""}</span>`
      : ""
  }</li>`;
}
/* what a week without listed races says; a week that is not played has the tips instead */
function wkEmpty(r) {
  const rd = D.rounds[r];
  if (rd.skip) {
    if (!document.querySelector('#modal .sheet[data-key="week"]')) {
      tipNext("week");
      tipKeep("week");
    }
    return tips("week", "line");
  }
  return `<div class="wkc-no"><b>${rd.launch ? "Säsongen börjar här" : "Inga lopp än"}</b><span>${rd.launch ? "Loppen visas så fort de är inlagda." : "Loppen dyker upp här några dagar innan."}</span></div>`;
}
/* the rounds that are played after the one shown */
function wkNext(r) {
  const L = [];
  for (let q = r + 1; q < E.R && L.length < 4; q++) if (!D.rounds[q].skip) L.push(q);
  if (!L.length) return "";
  return `<h3 class="wkc-h">Kommande omgångar</h3><div class="wkc-l">${L.map((q) => {
    const rd = D.rounds[q];
    return `<button type="button" data-week="${q}"><b>${rd.launch ? "Sverigepremiären" : rdName(rd)}</b><span>${rd.launch && D.launch ? launchDates() : dspan(rd.start, rd.end)}</span></button>`;
  }).join("")}</div>`;
}
/* the races of the week, one slab for each day */
function wkBody(r) {
  const c = comps(r);
  return `${
    c.length
      ? [...new Set(c.map((x) => x.date))]
          .map(
            (d) =>
              `<section class="wkc-day" id="wkd-${d}"><h3 aria-label="${wkCap(dayName(d))} ${dshort(d)}"><span>${wkCap(dayName(d)).slice(0, 3)}</span><b>${+d.slice(8)}</b></h3><ul>${c
                .filter((x) => x.date === d)
                .map((x) => wkRace(x, r))
                .join("")}</ul></section>`,
          )
          .join("")
      : wkEmpty(r)
  }${wkNext(r)}`;
}
const wkTitle = (r) => {
  const rd = D.rounds[r];
  return `<h2>${rd.launch ? "Sverigepremiären" : rdName(rd)}</h2><span>${dspan(rd.start, rd.end)}</span>`;
};
const wkLock = (r) =>
  D.rounds[r].skip
    ? ""
    : `${WK_LOCK}<span>${hasStarted(r) ? "Lagen är låsta" : `Låses ${lockText(r).replace(/ \d+ \S+ kl/, " kl")} <b>${wkLeft(r)}</b>`}</span>`;
/* the seven days of a week on the wheel */
function wkStrip(r) {
  const rd = D.rounds[r],
    on = wkDays(r),
    lockD = rd.skip ? "" : stoDay(lockAt(r)),
    today = stoDay(Date.now());
  let h = "";
  for (let t = Date.parse(rd.start + "T12:00:00Z"); t <= Date.parse(rd.end + "T12:00:00Z"); t += 864e5) {
    const d = new Date(t).toISOString().slice(0, 10),
      lk = d === lockD,
      /* the line runs from the first control to the last one */
      leg = on.length && d > on[0] && d <= on[on.length - 1];
    h += `<div class="wkc-d ${on.includes(d) ? "race" : ""} ${lk ? "lock" : ""} ${d === today ? "now" : ""} ${leg ? "leg" : ""}" data-d="${d}"><i>${wkCap(dayName(d)).slice(0, 3)}</i><b>${+d.slice(8)}</b>${lk ? `<em>${WK_LOCK}</em>` : ""}</div>`;
  }
  return `<div class="wkc-wk" data-r="${r}">${h}</div>`;
}
const WK_DOTS = 8; /* the most that are seen at once; one more, yellow, stands still in the middle */
let wkTo = null; /* turns the wheel of the open calendar to a round */
function weekSheet(r) {
  /* only this week and the ones ahead: weeks that are over are not shown */
  const lo = Math.min(R(), E.R - 1);
  if (r === undefined || r === null) r = R();
  r = Math.max(lo, Math.min(E.R - 1, r));
  if (document.querySelector('#modal .sheet[data-key="week"]') && wkTo) return wkTo(r);
  let weeks = "";
  for (let q = lo; q < E.R; q++) weeks += wkStrip(q);
  showSheet(
    "week",
    "Veckokalender",
    `<div class="wkc"><header class="wkc-top"><div class="hd"><div class="wkc-t" aria-live="polite">${wkTitle(r)}</div><button class="btn" data-close="1">Stäng</button></div>
   <div class="wkc-w"><div class="wkc-c" tabindex="0" role="group" aria-label="Veckor, bläddra med pilarna">${weeks}</div><div class="wkc-dots" aria-hidden="true">${"<i></i>".repeat(WK_DOTS + 1)}</div></div>
   <p class="wkc-lk">${wkLock(r)}</p></header>
   <div class="wkc-body">${wkBody(r)}</div></div>`,
  );
  wkWheel(lo, r);
}
/* the wheel: the browser scrolls and stops on a week, this bends the row of days around a drum. A day lies as far along the
   drum's edge as it would on a flat row, so seven of them face you and the next ones are on their way round */
const WK_R = 5.6; /* the drum's radius, in days */
function wkWheel(lo, r) {
  const el = document.querySelector("#modal .wkc-c");
  if (!el) return;
  const days = [...el.querySelectorAll(".wkc-d")],
    dots = [...document.querySelectorAll("#modal .wkc-dots i")].slice(1),
    $w = (q) => document.querySelector("#modal " + q);
  let W = el.clientWidth,
    at = r,
    spin = 0 /* how many days the drum is turned beyond the scroll, when it rolls in */,
    seen = [0, -1],
    raf = 0,
    late = 0;
  const draw = () => {
    raf = 0;
    if (!W) return;
    const pos = el.scrollLeft / W,
      first = Math.ceil(pos - WK_DOTS / 2 + 0.001);
    dots.forEach((e, k) => {
      const q = first + k,
        x = q - pos,
        n = Math.abs(x);
      e.style.transform = `translateX(${(x * 15).toFixed(1)}px) scale(${Math.max(0, 1 - n * 0.17).toFixed(2)})`;
      e.style.opacity = q < 0 || q > E.R - 1 - lo ? 0 : (0.5 * Math.min(1, n * 1.6) * Math.min(1, Math.max(0, WK_DOTS / 2 - n))).toFixed(2);
    });
    if (RM) return;
    const u = W / 7,
      mid = el.scrollLeft / u + 3.5 + spin,
      a = Math.max(0, Math.floor(mid - 8)),
      b = Math.min(days.length - 1, Math.ceil(mid + 7));
    for (let k = seen[0]; k <= seen[1]; k++) if (k < a || k > b) days[k].style.cssText = "";
    for (let k = a; k <= b; k++) {
      const x = k + 0.5 - mid,
        t = x / WK_R,
        flat = k + 0.5 - el.scrollLeft / u - 3.5,
        st = days[k].style;
      if (Math.abs(t) > 1.3) {
        st.opacity = 0;
        continue;
      }
      st.transform = `translateX(${((Math.sin(t) * WK_R - flat) * u).toFixed(2)}px) perspective(700px) translateZ(${((Math.cos(t) - 1) * WK_R * u).toFixed(1)}px) rotateY(${t.toFixed(3)}rad)`;
      st.opacity = Math.max(0, Math.min(1, 2 - 1.6 * Math.abs(t))).toFixed(2);
    }
    seen = [a, b];
  };
  const body = () => {
    const b = $w(".wkc-body");
    if (!b) return;
    b.innerHTML = wkBody(at);
    if (!RM) b.animate([{ opacity: 0, transform: "translateY(10px)" }, {}], { duration: 260, easing: "cubic-bezier(.2,.9,.3,1)" });
  };
  const week = () => {
    const q = Math.max(lo, Math.min(E.R - 1, lo + Math.round(el.scrollLeft / W)));
    if (q === at || !$w(".wkc-t")) return;
    const dir = q > at ? 1 : -1;
    at = q;
    const t = $w(".wkc-t"),
      l = $w(".wkc-lk");
    t.innerHTML = wkTitle(q);
    l.innerHTML = wkLock(q);
    if (!RM)
      for (const e of [t, l])
        e.animate([{ opacity: 0, transform: `translateX(${dir * 22}px)` }, {}], { duration: 260, easing: "cubic-bezier(.2,.9,.3,1)" });
    buzz("tick");
    /* the races wait until the wheel is about to stop */
    clearTimeout(late);
    late = setTimeout(body, 140);
  };
  el.addEventListener(
    "scroll",
    () => {
      if (!raf) raf = requestAnimationFrame(draw);
      week();
    },
    { passive: true },
  );
  wkTo = (q, now) => el.scrollTo({ left: (q - lo) * W, behavior: now || RM ? "instant" : "smooth" });
  new ResizeObserver(() => {
    if (!el.clientWidth || el.clientWidth === W) return;
    W = el.clientWidth;
    wkTo(at, 1);
    draw();
  }).observe(el);
  /* the mouse takes hold of the wheel as a finger does */
  let g = null,
    held = 0;
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button) return;
    g = { x: e.clientX, l: el.scrollLeft, v: 0, px: e.clientX, t: e.timeStamp, on: false };
  });
  el.addEventListener("pointermove", (e) => {
    if (!g) return;
    if (!g.on) {
      if (Math.abs(e.clientX - g.x) < 5) return;
      g.on = true;
      el.setPointerCapture(e.pointerId);
      el.classList.add("held");
    }
    const dt = Math.max(1, e.timeStamp - g.t);
    g.v = 0.7 * ((g.px - e.clientX) / dt) + 0.3 * g.v;
    g.px = e.clientX;
    g.t = e.timeStamp;
    el.scrollLeft = g.l + g.x - e.clientX;
  });
  const drop = (e) => {
    const h = g;
    g = null;
    if (!h || !h.on) return;
    held = performance.now();
    const v = e.timeStamp - h.t > 90 ? 0 : h.v,
      q = Math.max(0, Math.min(E.R - 1 - lo, Math.round((el.scrollLeft + v * 260) / W)));
    wkTo(lo + q);
    const free = () => {
      if (g) return;
      if (Math.abs(el.scrollLeft - q * W) < 1 || performance.now() - held > 1200) el.classList.remove("held");
      else requestAnimationFrame(free);
    };
    requestAnimationFrame(free);
  };
  el.addEventListener("pointerup", drop);
  el.addEventListener("pointercancel", drop);
  el.addEventListener("keydown", (e) => {
    const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!k) return;
    e.preventDefault();
    wkTo(Math.max(lo, Math.min(E.R - 1, at + k)));
  });
  /* a day in the week shown brings its races into view, a day further round turns the wheel to its week */
  el.addEventListener("click", (e) => {
    const d = e.target.closest(".wkc-d");
    if (!d || performance.now() - held < 300) return;
    const q = +d.parentNode.dataset.r;
    if (q === at) wkShow(d.dataset.d);
    else wkTo(q);
  });
  wkTo(r, 1);
  if (!RM) {
    /* it rolls in from the week after and settles */
    spin = r < E.R - 1 ? 5 : -5;
    spring(
      [spin],
      8,
      0.82,
      ([x]) => {
        spin = x;
        if (el.isConnected) draw();
      },
      () => {
        spin = 0;
        draw();
      },
    ).to([0]);
  }
  draw();
}
/* a day pressed on the wheel: its races come into view and light up */
function wkShow(d) {
  const e = document.getElementById("wkd-" + d);
  if (!e) return;
  e.scrollIntoView({ block: "center", behavior: RM ? "auto" : "smooth" });
  e.classList.remove("hit");
  void e.offsetWidth;
  e.classList.add("hit");
}
