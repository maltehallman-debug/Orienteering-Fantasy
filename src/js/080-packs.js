/* ---------- challenges and card packs: only in the demo (?demo=live&packs=1) for now ----------
   Every requirement and percentage comes from pipeline/config/packs.json (PXCFG, put in by assemble.py). Challenges
   count played rounds, not calendar weeks: skipped weeks never count, so there is no clock to beat. On the real site
   the nightly job works out progress and hands out packs, and the database draws the card when a pack is opened
   (px_open); a challenge pays out once per block of played rounds. In the demo the progress is made up and nothing
   is saved. ?pxtest=1 adds buttons that play the opening for each rarity without touching any collection. */
const PXCFG = /*PXCFG*/ null;
const PACKS_ON = !!PXCFG && !!window.__DEMO && /[?&]packs=1/.test(location.search);
const PX_TEST = PACKS_ON && /[?&]pxtest=1/.test(location.search);
const PX_RAR = ["vanlig", "sallsynt", "episk", "legendarisk"];
const PX_LOOK = { vanlig: "bronze", sallsynt: "silver", episk: "gold", legendarisk: "gold" };
const pxSvg = (p, w = 1.9, c = "") =>
  `<svg ${c ? `class="${c}"` : ""} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const PX_LOGO = `<svg viewBox="2.6 2.6 29.6 23.5" aria-hidden="true">${(document.querySelector("#gate .g-logo") || { innerHTML: "" }).innerHTML}</svg>`;
let px = { own: {}, order: [], packs: 1, got: {}, newIds: [] },
  pxSub = "ch",
  pxSort = "ord",
  pxPage = 0;
/* the rarity pool, the same split as the server's: everyone in the game by price, the dearest rarest */
let pxPools = null;
function pxPool() {
  if (pxPools) return pxPools;
  const P = PXCFG.pool,
    last = D.prices[D.prices.length - 1];
  const ids = D.runners
    .map((r, i) => i)
    .filter((i) => D.runners[i].p && last[i])
    .sort((a, b) => last[b] - last[a]);
  pxPools = { vanlig: [], sallsynt: [], episk: [], legendarisk: [], of: {} };
  ids.forEach((i, n) => {
    const r =
      n < P.legendarisk
        ? "legendarisk"
        : n < P.legendarisk + P.episk
          ? "episk"
          : n < P.legendarisk + P.episk + P.sallsynt
            ? "sallsynt"
            : "vanlig";
    pxPools[r].push(i);
    pxPools.of[i] = r;
  });
  return pxPools;
}
const pxRarOf = (i) => pxPool().of[i] || "vanlig";
/* demo progress: made up, the same every visit (the real numbers come from px_progress) */
function pxHave(c) {
  if (px.got[c.id]) return pxGoal(c);
  const f =
    { storvecka: 0.71, fyndet: 0.56, kaptensdrom: 1, segerraden: 0.45, formtopp: 0.38, helalaget: 0.67, jarnform: 0.34 }[c.id] || 0.5;
  const v = f * pxGoal(c);
  return c.kind === "streak" || c.kind === "wins" || c.kind === "allscore" ? Math.floor(v) : Math.round(v);
}
const pxGoal = (c) => (c.kind === "streak" ? c.weeks : c.goal);
const pxUnit = (c) =>
  ({ team: "p", total: "p", captain: "p", bargain: "p", wins: "segrar", allscore: "löpare", streak: "omg." })[c.kind] || "";
const PX_SPAN = { 1: "Varje spelad omgång", 3: "Tre spelade omgångar", 6: "Sex spelade omgångar" };
/* the game's own runner card; the rarity decides the metal: bronze, silver, gold, and gold with holo and a frame.
   o.flip adds the back: the runner's season in numbers, turned with a tap */
function pxCard(i, o = {}) {
  const ru = D.runners[i],
    rar = o.rar || pxRarOf(i),
    st = E.stats(i, pr()),
    n = px.own[i] || 0,
    tag = o.btn ? "button" : "div",
    lk = PX_LOOK[rar];
  const front = `<${tag} class="lc fifa-${lk}" style="--k:0" ${o.btn ? `type="button" data-pxcard="${i}"` : ""} aria-label="${esc(nameOf(i))}, ${PXCFG.rarities[rar]}">
   <span class="lc-rate"><b>${fp(st.perWeek)}</b><small>${esc(ru.k)}</small><small>P / v</small></span>
   <span class="lc-ph">${avatar(i, "lg")}</span>
   <b class="lc-name">${esc(surname(nameOf(i)))}</b>
   <span class="lc-st"><span><b>${kSuf(fm(E.price(i, pr())))}</b><i>Pris</i></span><span><b>${esc(String(ru.s))}</b><i>Klassbetyg</i></span></span>
   <span class="lc-club">${esc(clubOf(i))}</span>${rar === "episk" || rar === "legendarisk" ? '<span class="holo"></span>' : ""}</${tag}>`;
  const back = o.flip
    ? `<div class="px-bk fifa-${lk}" aria-hidden="true"><span class="px-bk-k">${PXCFG.rarities[rar]}</span><b class="px-bk-n">${esc(nameOf(i))}</b><span class="px-bk-c">${esc(clubOf(i))} · ${esc(ru.k)}</span>
   <span class="px-bk-g"><span><b>${fp(st.total)}</b><i>Poäng i år</i></span><span><b>${st.starts}</b><i>Lopp</i></span><span><b>${fp(st.perWeek)}</b><i>Poäng / vecka</i></span><span><b>${esc(String(ru.s))}</b><i>Klassbetyg</i></span></span>${PX_LOGO}</div>`
    : "";
  return `<span class="px-cw ${o.big ? "big" : ""} ${rar === "legendarisk" ? "px-leg" : ""} ${o.flip ? "px-fl" : ""}">${o.flip ? `<span class="px-fi">${front}${back}</span>` : front}
   ${o.cnt && n > 1 ? `<span class="cnt">×${n}</span>` : ""}</span>`;
}
/* one challenge: a line like the news on the home page, the progress on the right */
function pxRow(c) {
  const h = pxHave(c),
    g = pxGoal(c),
    done = h >= g,
    got = px.got[c.id];
  return `<div class="hm-ni px-ni ${got ? "got" : ""}"><div class="px-tx"><b>${esc(c.title)}</b><p>${esc(c.text)}</p>
   <div class="px-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${g}" aria-valuenow="${Math.min(h, g)}" aria-label="${esc(c.title)}"><i style="width:${Math.min(100, Math.round((h / g) * 100))}%"></i></div></div>
   <div class="px-rt">${got ? `<span class="px-ok">${pxSvg('<path d="M5 12l5 5 9-10"/>', 2.6)}Hämtad</span>` : done ? `<button class="btn on" type="button" data-pxclaim="${c.id}">Hämta</button>` : `<b>${Math.min(h, g)}<small>/${g} ${pxUnit(c)}</small></b>`}</div></div>`;
}
function challengesView() {
  const own = Object.keys(px.own).length,
    C = PXCFG.challenges,
    col = pxSub === "col",
    n = px.packs;
  let h = `<div class="px-hd"><h2>${col ? "Samling" : "Utmaningar"}</h2><button class="btn more" type="button" data-pxsub="${col ? "ch" : "col"}">${col ? "← Utmaningar" : `Samling · ${own} →`}</button></div>
   ${
     col && !n
       ? ""
       : `<div class="card px-shelf"><div class="px-mini ${n ? "" : "none"}" aria-hidden="true">${Array.from({ length: Math.max(1, Math.min(3, n)) }, () => '<span class="px-mp"><span class="px-foil"></span></span>').join("")}</div>
    <div class="px-sn"><b>${n}</b><span>${n === 1 ? "pack att öppna" : "pack att öppna"}</span></div>
    <button class="btn on" type="button" data-pxopen="1" ${n ? "" : "disabled"}>Öppna</button></div>`
   }`;
  if (!col) {
    if (PX_TEST)
      h += `<div class="card px-test"><span class="eyebrow">Testa öppningen</span><div>${PX_RAR.map((r) => `<button class="btn" type="button" data-pxtest="${r}">${PXCFG.rarities[r]}</button>`).join("")}<button class="btn" type="button" data-pxfill="1">Fyll albumet</button></div></div>`;
    const tier = (t) => {
      const l = C.filter((c) => c.tier === t);
      return l.length
        ? `<div class="card hm-news px-tier"><span class="eyebrow">${esc(PX_SPAN[l[0].weeks] || l[0].weeks + " spelade omgångar")}</span><h3>${esc(PXCFG.tiers[t])}</h3>${l.map(pxRow).join("")}</div>`
        : "";
    };
    h += `<div class="px-tiers">${tier("svar")}${tier("extrem")}${tier("legendarisk")}</div>`;
  } else {
    const P = pxPool(),
      L = px.order;
    h += `<div class="px-rars">${PX_RAR.slice()
      .reverse()
      .map((r) => `<span><b>${L.filter((i) => pxRarOf(i) === r).length}<small>/${P[r].length}</small></b>${PXCFG.rarities[r]}</span>`)
      .join("")}</div>`;
    h += pxBook();
  }
  return h;
}
/* ===== the album: pages of nine places, filled in the order the cards came; two pages side by side on a wide
   screen. Sorting fills the same pages in another order. A page turns around the spine like a real one. ===== */
const PX_PER = 9;
const pxTwoUp = () => innerWidth >= 900;
function pxList() {
  const L = px.order.slice(),
    pos = new Map(px.order.map((i, k) => [i, k]));
  if (pxSort === "rar") L.sort((a, b) => PX_RAR.indexOf(pxRarOf(b)) - PX_RAR.indexOf(pxRarOf(a)) || pos.get(a) - pos.get(b));
  else if (pxSort === "pris") L.sort((a, b) => E.price(b, pr()) - E.price(a, pr()));
  else if (pxSort === "namn") L.sort((a, b) => surname(nameOf(a)).localeCompare(surname(nameOf(b)), "sv"));
  else if (pxSort === "klubb")
    L.sort((a, b) => clubOf(a).localeCompare(clubOf(b), "sv") || surname(nameOf(a)).localeCompare(surname(nameOf(b)), "sv"));
  return L;
}
function pxPages(n) {
  const two = pxTwoUp();
  let P = Math.max(1, Math.ceil((n + 1) / PX_PER));
  if (two && P % 2) P++;
  return P;
}
function pxPageHtml(k, L) {
  if (k < 0 || k >= pxPages(L.length)) return '<div class="px-pp blank"></div>';
  let s = "";
  for (let x = k * PX_PER; x < (k + 1) * PX_PER; x++) {
    const i = L[x];
    s +=
      i === undefined
        ? `<div class="px-slot e" aria-hidden="true"><span>${pxSort === "ord" ? x + 1 : ""}</span></div>`
        : `<div class="px-slot ${px.newIds.includes(i) ? "new" : ""}">${pxCard(i, { btn: 1, cnt: 1 })}</div>`;
  }
  return `<div class="px-pp"><div class="px-slots">${s}</div><span class="px-no">${k + 1}</span></div>`;
}
function pxBook() {
  const L = pxList(),
    two = pxTwoUp(),
    P = pxPages(L.length),
    st = two ? 2 : 1;
  if (pxPage < 0) {
    const k = Math.floor(Math.max(0, px.order.length - 1) / PX_PER);
    pxPage = two ? k - (k % 2) : k;
  } // straight to the newest card
  pxPage = Math.max(0, Math.min(pxPage, P - st));
  if (two) pxPage -= pxPage % 2;
  const S = [
    ["ord", "I ordning"],
    ["rar", "Sällsynthet"],
    ["pris", "Pris"],
    ["namn", "Namn"],
    ["klubb", "Klubb"],
  ];
  return `<div class="px-sort" role="group" aria-label="Sortera">${S.map(([k, v]) => `<button class="btn" type="button" data-pxsort="${k}" aria-pressed="${pxSort === k}">${v}</button>`).join("")}</div>
   <div class="px-book ${two ? "two" : ""}" id="pxBook"><div class="px-leaf l">${pxPageHtml(pxPage, L)}</div>${two ? `<div class="px-leaf r">${pxPageHtml(pxPage + 1, L)}</div>` : ""}</div>
   <div class="px-nav"><button class="px-ib dk" type="button" data-pxturn="-1" aria-label="Föregående sida" ${pxPage ? "" : "disabled"}>${pxSvg('<path d="M15 6l-6 6 6 6"/>', 2.4)}</button>
    <span>${two ? `Sida ${pxPage + 1}–${pxPage + 2}` : `Sida ${pxPage + 1}`} av ${P}</span>
    <button class="px-ib dk" type="button" data-pxturn="1" aria-label="Nästa sida" ${pxPage + st < P ? "" : "disabled"}>${pxSvg('<path d="M9 6l6 6-6 6"/>', 2.4)}</button></div>`;
}
let pxTurning = false;
function pxTurn(dir) {
  const bk = document.getElementById("pxBook");
  if (!bk || pxTurning) return;
  const L = pxList(),
    two = pxTwoUp(),
    st = two ? 2 : 1,
    P = pxPages(L.length),
    np = pxPage + dir * st;
  if (np < 0 || np + st > P) return;
  const old = pxPage;
  pxPage = np;
  buzz("tap");
  const done = () => {
    pxTurning = false;
    const y = scrollY;
    render();
    scrollTo(0, y);
  };
  if (RM) {
    done();
    return;
  }
  pxTurning = true;
  const lf = bk.querySelector(".px-leaf.l"),
    rt = bk.querySelector(".px-leaf.r"),
    fl = document.createElement("div");
  fl.className = "px-flip " + (dir > 0 ? "fwd" : "bwd");
  if (two) {
    // forward: the right page turns over to the left, its back is the new left page; backward: the other way round
    if (dir > 0) {
      fl.innerHTML = `<div class="f">${pxPageHtml(old + 1, L)}</div><div class="b">${pxPageHtml(np, L)}</div>`;
      rt.innerHTML = pxPageHtml(np + 1, L);
    } else {
      fl.innerHTML = `<div class="f">${pxPageHtml(old, L)}</div><div class="b">${pxPageHtml(np + 1, L)}</div>`;
      lf.innerHTML = pxPageHtml(np, L);
    }
  } else {
    // one page: forward, the old page turns away to the left over the new one; backward, the new page turns in from the left
    if (dir > 0) {
      fl.innerHTML = `<div class="f">${pxPageHtml(old, L)}</div><div class="b"><div class="px-pp blank"></div></div>`;
      lf.innerHTML = pxPageHtml(np, L);
    } else {
      fl.className = "px-flip bwd one";
      fl.innerHTML = `<div class="f">${pxPageHtml(np, L)}</div><div class="b"><div class="px-pp blank"></div></div>`;
    }
  }
  bk.appendChild(fl);
  fl.getBoundingClientRect();
  fl.classList.add("go");
  let fin = false;
  const end = () => {
    if (fin) return;
    fin = true;
    done();
  };
  fl.addEventListener("transitionend", end);
  setTimeout(end, 900);
}
/* swipe to turn */
document.addEventListener("pointerdown", (e) => {
  const bk = e.target.closest && e.target.closest("#pxBook");
  if (!bk || e.pointerType === "mouse") return;
  const x0 = e.clientX,
    y0 = e.clientY;
  const up = (f) => {
    removeEventListener("pointerup", up);
    const dx = f.clientX - x0,
      dy = f.clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) pxTurn(dx < 0 ? 1 : -1);
  };
  addEventListener("pointerup", up);
});
function pxBadge() {
  if (!PACKS_ON) return;
  const n = px.packs;
  document.querySelectorAll('[data-tab="ch"]').forEach((b) => {
    b.classList.add("px-tb");
    let s = b.querySelector(".px-bd");
    if (!n) {
      if (s) s.remove();
      return;
    }
    if (!s) {
      s = document.createElement("span");
      s.className = "px-bd";
      b.appendChild(s);
    }
    s.textContent = n;
  });
}
/* the demo's draw (the real one is the database's): the odds from the config, then a runner of that rarity */
function pxDraw(force) {
  const O = PXCFG.odds,
    P = pxPool();
  let rar = force;
  if (!rar) {
    let x = Math.random() * PX_RAR.reduce((a, r) => a + O[r], 0);
    rar = "vanlig";
    for (const r of ["legendarisk", "episk", "sallsynt", "vanlig"]) {
      if (x < O[r]) {
        rar = r;
        break;
      }
      x -= O[r];
    }
  }
  const l = P[rar];
  return { i: l[Math.floor(Math.random() * l.length)], rar };
}

/* ===== the opening: a foil pack slides up, you tear the top off, the card rises out of it, a tap turns it.
   The pack is the same for every rarity; the colour of the light from inside is the first hint. ===== */
let pxMute = (() => {
  try {
    return localStorage.getItem("of-px-mute") === "1";
  } catch (e) {
    return false;
  }
})();
function pxAudio() {
  let ac = null,
    master = null;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = pxMute ? 0 : 0.9;
    master.connect(ac.destination);
  } catch (e) {}
  const noise = (s) => {
    const b = ac.createBuffer(1, Math.max(1, (ac.sampleRate * s) | 0), ac.sampleRate),
      d = b.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, 2);
    const n = ac.createBufferSource();
    n.buffer = b;
    return n;
  };
  const hit = (dur, f, q, gain, type = "bandpass", at = 0) => {
    if (!ac) return;
    const t = ac.currentTime + at,
      n = noise(dur),
      fl = ac.createBiquadFilter(),
      g = ac.createGain();
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q;
    g.gain.value = gain;
    n.connect(fl);
    fl.connect(g);
    g.connect(master);
    n.start(t);
  };
  const tone = (f, at, len, gain, type = "sine") => {
    if (!ac) return;
    const t = ac.currentTime + at,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + len + 0.05);
  };
  return {
    set mute(m) {
      if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ac.currentTime, 0.02);
    },
    // foil: short crackles
    crinkle() {
      for (let k = 0; k < 3; k++)
        hit(0.03 + Math.random() * 0.04, 2500 + Math.random() * 4500, 1.5, 0.35, "bandpass", k * 0.025 + Math.random() * 0.02);
    },
    // the tear: a long rip that rises
    rip() {
      if (!ac) return;
      const t = ac.currentTime,
        n = noise(0.45),
        fl = ac.createBiquadFilter(),
        g = ac.createGain();
      fl.type = "bandpass";
      fl.Q.value = 2;
      fl.frequency.setValueAtTime(1200, t);
      fl.frequency.exponentialRampToValueAtTime(7000, t + 0.35);
      g.gain.value = 0.8;
      n.connect(fl);
      fl.connect(g);
      g.connect(master);
      n.start(t);
      for (let k = 0; k < 6; k++) hit(0.03, 3000 + Math.random() * 5000, 2, 0.4, "bandpass", 0.05 + k * 0.05);
    },
    // the card coming out: a soft swell, a chord that grows with the rarity
    rise(p) {
      tone(196, 0, 0.9, 0.12, "triangle");
      const ch = [0, 4, 7, 12, 16, 19].slice(0, 3 + Math.round(p * 3));
      ch.forEach((s, k) => tone(392 * Math.pow(2, s / 12), 0.25 + k * 0.06, 1.4 + p, 0.06 + 0.05 * p));
    },
    flip() {
      hit(0.12, 900, 0.8, 0.5, "lowpass");
    },
    close() {
      try {
        ac && ac.close();
      } catch (e) {}
    },
  };
}
const PX_FX = {
  vanlig: { p: 0.1, n: 0, glow: "#f2b98a" },
  sallsynt: { p: 0.4, n: 40, glow: "#e3e8ef" },
  episk: { p: 0.7, n: 90, glow: "#f3d36b" },
  legendarisk: { p: 1, n: 160, glow: "#ffb8f0", rainbow: 1 },
};
const PX_ICO_ON = '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  PX_ICO_OFF = '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>';
function pxPlay(draw, onDone) {
  const { i, rar } = draw,
    fx = PX_FX[rar],
    DPR = Math.min(2, devicePixelRatio || 1),
    small = innerWidth < 700;
  const ov = document.createElement("div");
  ov.className = "px-ov";
  ov.dataset.phase = "pack";
  ov.dataset.rar = rar;
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", "Packöppning");
  ov.style.setProperty("--glow", fx.glow);
  ov.innerHTML = `<div class="px-bg" aria-hidden="true"><i></i><i></i><i></i></div><canvas class="px-cv" aria-hidden="true"></canvas>
   <div class="px-top"><button class="px-ib" type="button" data-m aria-pressed="${pxMute}" aria-label="Ljud av">${pxSvg(pxMute ? PX_ICO_OFF : PX_ICO_ON)}</button><button class="px-ib wide" type="button" data-s>Hoppa över</button></div>
   <div class="px-stage">
    <div class="px-pkb" aria-hidden="true"></div><div class="px-in" aria-hidden="true"></div>
    <div class="px-card">${pxCard(i, { rar, big: 1, flip: 1 })}</div>
    <div class="px-pkf" aria-hidden="true"><div class="px-foil"></div><div class="px-pt"><b>Ditt<br>nästa<br>kort</b><span class="px-pv">${PX_LOGO}<span>Fantasy Orientering</span></span></div></div>
    <button class="px-strip" type="button" aria-label="Riv upp packet"><span class="px-foil"></span><span class="px-perf"></span><span class="px-swp" aria-hidden="true"></span></button>
   </div>
   <p class="px-hint" aria-live="polite">Dra för att öppna</p>
   <div class="px-end"><span class="hm-k">${PXCFG.rarities[rar]}</span><h2>${esc(nameOf(i))}</h2><div class="px-foot"></div></div>`;
  document.body.appendChild(ov);
  document.documentElement.style.overflow = "hidden";
  const $ = (s) => ov.querySelector(s),
    stage = $(".px-stage"),
    strip = $(".px-strip"),
    card = $(".px-card"),
    hint = $(".px-hint"),
    cv = $(".px-cv"),
    cx = cv.getContext("2d"),
    flipEl = card.querySelector(".px-fi");
  const A = pxAudio();
  let phase = "pack",
    timers = [],
    raf = 0,
    ended = false;
  const at = (ms, f) => timers.push(setTimeout(f, ms));
  let W = 0,
    H = 0;
  const size = () => {
    W = innerWidth;
    H = innerHeight;
    cv.width = W * DPR;
    cv.height = H * DPR;
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  };
  size();
  addEventListener("resize", size);
  $("[data-m]").onclick = (e) => {
    pxMute = !pxMute;
    try {
      localStorage.setItem("of-px-mute", pxMute ? "1" : "0");
    } catch (x) {}
    A.mute = pxMute;
    const b = e.currentTarget;
    b.setAttribute("aria-pressed", pxMute);
    b.innerHTML = pxSvg(pxMute ? PX_ICO_OFF : PX_ICO_ON);
  };
  // the pack slides up from below
  requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("px-up")));
  at(RM ? 0 : 700, () => {
    hint.classList.add("on");
    if (!RM) strip.classList.add("px-nudge");
  });
  // tearing: drag across the strip (or anywhere on the pack); a tap or Enter tears it in one go
  let drag = null,
    lastCr = 0;
  const tearTo = (f) => {
    strip.style.setProperty("--t", f.toFixed(3));
    if (!RM) strip.style.transform = `rotate(${(-f * 6).toFixed(2)}deg) translateY(${(-f * 6).toFixed(1)}px)`;
    const n = performance.now();
    if (n - lastCr > 70 && f > 0) {
      lastCr = n;
      A.crinkle();
    }
  };
  const onDown = (e) => {
    if (phase !== "pack") return;
    strip.classList.remove("px-nudge");
    drag = { x: e.clientX, id: e.pointerId, w: stage.getBoundingClientRect().width, moved: 0 };
    try {
      stage.setPointerCapture(e.pointerId);
    } catch (x) {}
  };
  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = Math.abs(e.clientX - drag.x);
    drag.moved = Math.max(drag.moved, d);
    tearTo(Math.min(1, d / (drag.w * 0.75)));
    if (d > drag.w * 0.75) tear();
  };
  const onUp = (e) => {
    if (!drag) return;
    const d = drag.moved,
      w = drag.w;
    drag = null;
    if (phase !== "pack") return;
    if (d < 8 || d > w * 0.4) tear();
    else {
      strip.style.transform = "";
      tearTo(0);
    }
  };
  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", () => {
    drag = null;
    strip.style.transform = "";
    tearTo(0);
  });
  strip.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      tear();
    }
  });
  setTimeout(() => {
    try {
      strip.focus({ preventScroll: true });
    } catch (x) {}
  }, 50);
  // the light and the sparks: only for the rarer cards, and only once the card is out
  const P = [];
  function sparks() {
    const r = card.getBoundingClientRect(),
      x = r.left + r.width / 2,
      y = r.top + r.height * 0.45,
      n = Math.round(fx.n * (small ? 0.6 : 1));
    const cols = fx.rainbow ? ["#ff7ac8", "#ffe74d", "#78dcff", "#b48cff", "#ffffff"] : [fx.glow, "#ffffff"];
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2,
        v = 1.5 + Math.random() * (4 + 5 * fx.p);
      P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, l: 1, s: 1 + Math.random() * 2.5, c: cols[k % cols.length] });
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame() {
    cx.clearRect(0, 0, W, H);
    cx.globalCompositeOperation = "lighter";
    let live = 0;
    for (const p of P) {
      if (p.l <= 0) continue;
      live++;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.97;
      p.vy = p.vy * 0.97 + 0.06;
      p.l -= 0.012;
      cx.globalAlpha = p.l;
      cx.fillStyle = p.c;
      cx.beginPath();
      cx.arc(p.x, p.y, p.s, 0, 6.283);
      cx.fill();
    }
    cx.globalAlpha = 1;
    cx.globalCompositeOperation = "source-over";
    raf = live ? requestAnimationFrame(frame) : 0;
  }
  function tear() {
    if (phase !== "pack") return;
    phase = "torn";
    ov.dataset.phase = "torn";
    strip.style.transform = "";
    strip.disabled = true;
    hint.classList.remove("on");
    A.rip();
    buzz("tap");
    ov.classList.add("torn");
    at(RM ? 0 : 450, () => {
      phase = "rise";
      ov.dataset.phase = "rise";
      ov.classList.add("rise");
      A.rise(fx.p);
      buzz(rar === "vanlig" ? "tap" : "success");
    });
    at(RM ? 100 : 1500, () => {
      phase = "out";
      ov.dataset.phase = "reveal";
      ov.classList.add("out");
      if (!RM && fx.n) at(380, sparks);
    });
    at(RM ? 300 : 2300, finish);
  }
  function finish() {
    if (ended) return;
    ended = true;
    phase = "done";
    ov.dataset.phase = "done";
    ov.classList.add("torn", "rise", "out", "done");
    $("[data-s]").hidden = true;
    hint.classList.remove("on");
    onDone && onDone(ov, close, flip);
  }
  const flip = () => {
    if (phase !== "done") return;
    flipEl.classList.toggle("back");
    A.flip();
  };
  card.addEventListener("click", flip);
  ov.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && ended) {
      const c = ov.querySelector("[data-close]");
      c && c.click();
    }
  });
  function close() {
    timers.forEach(clearTimeout);
    cancelAnimationFrame(raf);
    A.close();
    removeEventListener("resize", size);
    ov.remove();
    document.documentElement.style.overflow = "";
  }
  $("[data-s]").onclick = () => {
    if (ended) return;
    timers.forEach(clearTimeout);
    timers = [];
    ov.classList.add("now");
    finish();
  };
}
/* opening one pack: the demo draws here; the real site would ask the database (px_open) */
function pxOpen(force) {
  if (!force) {
    if (!px.packs) return;
    px.packs--;
  }
  const d = pxDraw(force),
    isNew = !force && !px.own[d.i];
  if (!force) {
    px.own[d.i] = (px.own[d.i] || 0) + 1;
    if (isNew) px.order.push(d.i);
    px.newIds = [d.i];
    pxSort = "ord";
    pxPage = -1;
  }
  pxBadge();
  pxPlay(d, (ov, close, flip) => {
    const f = ov.querySelector(".px-foot"),
      k = ov.querySelector(".px-end .hm-k");
    if (!force) k.textContent += isNew ? " · Nytt kort" : " · Dubblett";
    f.innerHTML = `<button class="px-ib" type="button" data-flip aria-label="Vänd kortet">${pxSvg('<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/>')}</button>${!force && px.packs ? `<button class="btn on" type="button" data-again>Nästa pack</button>` : ""}<button class="btn ${!force && px.packs ? "" : "on"}" type="button" data-close>${force ? "Stäng" : "Klar"}</button>`;
    f.querySelector("[data-flip]").onclick = flip;
    setTimeout(() => {
      try {
        f.querySelector("[data-close]").focus({ preventScroll: true });
      } catch (e) {}
    }, 0);
    const c = f.querySelector("[data-close]");
    c.onclick = () => {
      close();
      if (!force) pxSub = "col";
      render();
    };
    const a = f.querySelector("[data-again]");
    if (a)
      a.onclick = () => {
        close();
        pxOpen();
      };
  });
}
/* a card from the collection, large: tilt it, tap to turn it */
function pxView(i) {
  const v = document.createElement("div");
  v.className = "px-view";
  v.innerHTML = pxCard(i, { cnt: 1, big: 1, flip: 1 }) + "";
  document.body.appendChild(v);
  const cd = v.querySelector(".px-cw"),
    fi = v.querySelector(".px-fi");
  v.onpointermove = (e) => {
    if (RM) return;
    const r = cd.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5;
    cd.style.transform = `rotateY(${(x * 16).toFixed(1)}deg) rotateX(${(-y * 16).toFixed(1)}deg)`;
    cd.style.setProperty("--hx", x * 100 + 50 + "%");
    cd.style.setProperty("--hy", y * 100 + 50 + "%");
  };
  v.onclick = (e) => {
    if (cd.contains(e.target)) fi.classList.toggle("back");
    else v.remove();
  };
}
if (PACKS_ON) {
  document.addEventListener(
    "click",
    (e) => {
      const b =
        e.target.closest &&
        e.target.closest("[data-pxsub],[data-pxclaim],[data-pxopen],[data-pxtest],[data-pxcard],[data-pxsort],[data-pxturn],[data-pxfill]");
      if (!b) return;
      const d = b.dataset;
      if (d.pxsub) {
        pxSub = d.pxsub;
        render();
      } else if (d.pxclaim) {
        if (!px.got[d.pxclaim]) {
          px.got[d.pxclaim] = 1;
          px.packs++;
          buzz("success");
        }
        render();
      } else if (d.pxopen) pxOpen();
      else if (d.pxtest) pxOpen(d.pxtest);
      else if (d.pxcard) pxView(+d.pxcard);
      else if (d.pxsort) {
        pxSort = d.pxsort;
        pxPage = 0;
        render();
      } else if (d.pxturn) pxTurn(+d.pxturn);
      else if (d.pxfill) {
        for (let k = 0; k < 23; k++) {
          const { i } = pxDraw();
          px.own[i] = (px.own[i] || 0) + 1;
          if (px.own[i] === 1) px.order.push(i);
        }
        pxSub = "col";
        pxPage = 0;
        render();
      }
    },
    true,
  );
  document.addEventListener("keydown", (e) => {
    if (
      pxSub !== "col" ||
      tab !== "ch" ||
      document.querySelector(".px-ov,.px-view") ||
      /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || "")
    )
      return;
    if (e.key === "ArrowRight") pxTurn(1);
    else if (e.key === "ArrowLeft") pxTurn(-1);
  });
  let pxTwo = null;
  addEventListener("resize", () => {
    const t2 = innerWidth >= 900;
    if (pxTwo !== null && t2 !== pxTwo && pxSub === "col" && tab === "ch") render();
    pxTwo = t2;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const v = document.querySelector(".px-view");
    if (v) v.remove();
  });
}
