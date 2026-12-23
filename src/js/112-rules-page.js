/* ---------- the rules page (look in 180-rules.css) ----------
   The rules are a course: six controls in the order a week is played, each with a small drawing. Under it a calculator with
   the real formula: move the place and the field and see what the runner scores, and what the A team and the boost do. */
const RL_ILL = {
  teams: () =>
    [
      [34, 1, "1", "×2"],
      [84, 0, "2", "×1"],
    ]
      .map(
        ([y, a, t, x]) =>
          `<g class="${a ? "y" : "w"}"><text x="10" y="${y + 6}" class="t">${t}</text>${[0, 1, 2, 3, 4].map((k) => `<circle class="pop" style="--k:${k + (a ? 0 : 5)}" cx="${36 + k * 20}" cy="${y}" r="8"/>`).join("")}<text x="150" y="${y + 6}" class="t" text-anchor="end">${x}</text></g>`,
      )
      .join(""),
  boost: () =>
    `<path class="y pop" style="--k:1" d="M88 8 44 68h28l-8 44 50-66H82z"/><g class="w"><text x="22" y="66" class="n" text-anchor="middle">28</text></g><g class="y"><text x="136" y="66" class="n" text-anchor="middle">56</text></g>`,
  lock: () =>
    `<path class="ln shk" d="M60 54V38a20 20 0 0 1 40 0v16" stroke-width="8"/><rect class="y" x="42" y="52" width="76" height="54" rx="13"/><text x="80" y="87" class="n dk" text-anchor="middle">20:00</text>`,
  podium: () =>
    [
      [22, 62, "2", "w"],
      [61, 38, "1", "y"],
      [100, 74, "3", "w"],
    ]
      .map(
        ([x, y, n, c], k) =>
          `<g class="${c} up" style="--k:${[1, 0, 2][k]}"><rect x="${x}" y="${y}" width="38" height="${120 - y}" rx="6"/><text x="${x + 19}" y="${y + 27}" class="n dk" text-anchor="middle">${n}</text></g>`,
      )
      .join(""),
  form: () =>
    `<path class="ln dr" pathLength="1" d="M12 96 42 82 66 88 98 50 142 26" stroke-width="6"/><circle class="y pop" style="--k:5" cx="142" cy="26" r="9"/>`,
};
const rlIll = (k) => `<svg viewBox="0 0 160 120" aria-hidden="true">${RL_ILL[k]()}</svg>`;
function rulesPage() {
  const steps = [
    [
      `Välj ${D.squad} löpare`,
      `Från D och H 16 till 21, för ${fm(D.budget)}. Högst ${D.clubMax} från samma klubb.`,
      `<span class="rl-fan">${adCard("silver", 1, "Silver")}${adCard("gold", 0, "Guld")}${adCard("bronze", 0, "Brons")}</span>`,
    ],
    ["Dela upp laget", "Förstalaget är fem löpare och får dubbla poäng. Andralaget får vanliga poäng.", rlIll("teams")],
    ["Boosta en löpare", "En per omgång. Då dubblas löparens poäng en gång till.", rlIll("boost")],
    ["Laget låses", "Kl 20:00 kvällen före veckans första stora tävling. En omgång är en vecka.", rlIll("lock")],
    ["Löparna tävlar", "Riktiga resultat ger poäng. En bra vecka för ett helt lag är runt 100.", rlIll("podium")],
    [
      "Byt och väx",
      `${D.freeTransfers} fria byten per omgång, varje extra byte kostar ${D.penalty / 10} poäng. Stiger dina löpare i pris får du mer att handla för, sjunker de får du mindre.`,
      rlIll("form"),
    ],
  ];
  const more = [
    ["points", "sum", "Så räknas poängen", "Varje del av formeln"],
    ["more", "chip", "Chips, nivåer och ligor", "Fem chips och resten av reglerna"],
    ["data", "data", "Om datan", `${D.events.length.toLocaleString("sv-SE")} lopp och hur priset sätts`],
  ];
  return `<h2 style="margin-top:0">Så funkar det</h2>
  <ol class="rl-course">${steps.map(([h, p, v], k) => `<li class="card rl-c"><div class="rl-t"><i aria-hidden="true">${k + 1}</i><h3>${h}</h3><p>${p}</p></div><div class="rl-v" aria-hidden="true">${v}</div></li>`).join("")}</ol>
  ${rlCalc()}
  <div class="rl-more">${more.map(([k, ic, h, p]) => `<button type="button" class="rl-l" data-info="${k}">${infoIc(ic)}<span><b>${h}</b><small>${p}</small></span>${goAr()}</button>`).join("")}</div>`;
}

/* ---------- the calculator ----------
   p place, n runners who finish, t how strong the field is, w the weight of the race, a in the A team, b boosted. The
   formula is the one in build_dataset.py; how strong each beaten runner is and the time behind the winner are typical
   values, set against the real results, so the answer is "about". */
const rlS = { p: 3, n: 40, t: 1, w: 0, a: true, b: true };
const RL_T = [
  ["Svagt", 0.45],
  ["Vanligt", 0.75],
  ["Starkt", 0.95],
];
const RL_W = [
  ["Vanligt", 1],
  ["Swedish<br>League, DM", 1.2],
  ["Ungdoms-SM", 1.4],
];
function rlCount() {
  const { p, n } = rlS,
    t = RL_T[rlS.t][1],
    w = RL_W[rlS.w][1] * 0.11,
    k = (0.75 + 0.75 * t) * Math.min(1, 0.4 + (0.6 * (n - 3)) / 17);
  let beat = 0;
  for (let j = p + 1; j <= n; j++) beat += 0.1 + 1.9 * (t * (1 - (0.75 * (j - 1)) / (n - 1))) ** 3;
  const part = [2, Math.min(35, beat), Math.max(0, 18 - 80 * ((0.62 * (p - 1)) / (n - 1))) * k, ([0, 12, 7, 4][p] || 0) * k].map(
      (x) => x * w,
    ),
    race = Math.max(1, Math.round(part.reduce((x, y) => x + y, 0)));
  return { part, race, all: race * (rlS.a ? 2 : 1) * (rlS.b ? 2 : 1) };
}
const RL_PART = ["Målgång", "Slagna löpare", "Fart", "Pallplats"];
const rlDec = (x) => x.toFixed(1).replace(".", ",");
const rlSum = (c) => `Loppet ${c.race}${rlS.a ? " × 2 i förstalaget" : ""}${rlS.b ? " × 2 med boost" : ""}`;
const rlFill = (k) => (k === "p" ? (rlS.p - 1) / (rlS.n - 1) : (rlS.n - 3) / 97).toFixed(3);
function rlCalc() {
  const c = rlCount(),
    top = Math.max(...c.part);
  const range = (k, l, lo, hi) =>
      `<label class="rl-r"><span>${l}<b id="rlv-${k}">${rlS[k]}</b></span><input type="range" id="rl-${k}" min="${lo}" max="${hi}" value="${rlS[k]}" style="--v:${rlFill(k)}"></label>`,
    seg = (k, l, o) =>
      `<div class="rl-s" role="group" aria-label="${l}"><span>${l}</span><div style="--on:${rlS[k]}">${o.map(([x], j) => `<button type="button" data-rl="${k}${j}" aria-pressed="${rlS[k] === j}">${x}</button>`).join("")}</div></div>`,
    sw = (k, l) => `<button type="button" class="rl-x" data-rl="${k}" aria-pressed="${rlS[k]}">${l}<b>×2</b></button>`;
  return `<section class="rl-calc" aria-label="Räkna ut poängen"><div class="rl-out"><h3>Räkna ut poängen</h3>
   <output for="rl-p rl-n"><b id="rlAll">${c.all}</b><span>poäng</span></output><p id="rlSum">${rlSum(c)}</p>
   <ul>${RL_PART.map((l, k) => `<li><span>${l}</span><i><em id="rlb-${k}" style="--w:${(c.part[k] / top).toFixed(3)}"></em></i><b id="rlp-${k}">${rlDec(c.part[k])}</b></li>`).join("")}</ul></div>
   <div class="rl-in">${range("p", "Placering", 1, rlS.n)}${range("n", "Löpare i mål", 3, 100)}${seg("t", "Startfält", RL_T)}${seg("w", "Lopp", RL_W)}
   <div class="rl-xs">${sw("a", "Förstalaget")}${sw("b", "Boost")}</div><p class="rl-n">Ungefär. Tiden efter vinnaren och startfältet är typiska värden.</p></div></section>`;
}
/* only what changed is written, so the finger keeps its hold of the slider; the big number runs to its new value */
let rlSpr = null;
function rlDraw() {
  const $id = (x) => document.getElementById(x),
    out = $id("rlAll");
  if (!out) return;
  const c = rlCount(),
    top = Math.max(...c.part);
  for (const k of ["p", "n"]) {
    const e = $id("rl-" + k);
    if (k === "p") e.max = rlS.n;
    e.value = rlS[k];
    e.style.setProperty("--v", rlFill(k));
    $id("rlv-" + k).textContent = rlS[k];
  }
  c.part.forEach((x, k) => {
    $id("rlb-" + k).style.setProperty("--w", (x / top).toFixed(3));
    $id("rlp-" + k).textContent = rlDec(x);
  });
  $id("rlSum").textContent = rlSum(c);
  document.querySelectorAll("[data-rl]").forEach((b) => {
    const [k, j] = b.dataset.rl;
    b.setAttribute("aria-pressed", j === undefined ? rlS[k] : rlS[k] === +j);
    if (j !== undefined) b.parentNode.style.setProperty("--on", rlS[k]);
  });
  if (RM) return void (out.textContent = c.all);
  if (rlSpr) rlSpr.stop();
  rlSpr = spring([+out.textContent || 0], 20, 1, ([x]) => {
    const e = $id("rlAll");
    if (e) e.textContent = Math.round(x);
  });
  rlSpr.to([c.all]);
}
document.addEventListener("input", (e) => {
  const k = /^rl-([pn])$/.exec(e.target.id || "");
  if (!k) return;
  rlS[k[1]] = +e.target.value;
  rlS.p = Math.min(rlS.p, rlS.n);
  rlDraw();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-rl]");
  if (!b) return;
  const [k, j] = b.dataset.rl;
  rlS[k] = j === undefined ? !rlS[k] : +j;
  rlDraw();
});
