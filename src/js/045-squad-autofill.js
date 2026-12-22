/* ---------- team ---------- */
/* the runner's last six race weeks: what they scored for you in each of them */
function spark(i, r) {
  const wk = E.weeks(i, r)
    .filter((x) => x.races)
    .slice(-6);
  if (!wk.length) return `<span class="note">inga lopp</span>`;
  const h = wk.map((x) => x.pts);
  const w = 60,
    ht = 24,
    bw = w / 6;
  return `<svg class="spark" width="${w}" height="${ht}" viewBox="0 0 ${w} ${ht}" aria-hidden="true"><line x1="0" x2="${w}" y1="${ht - 0.5}" y2="${ht - 0.5}"/>${h
    .map((p, k) => {
      const v = Math.max(0, Math.min(1, p / 450)),
        bh = Math.max(1.5, v * (ht - 3));
      return `<rect style="--k:${k}" ${p <= 0 ? 'class="z" ' : ""}x="${(k + (6 - h.length)) * bw + 1}" y="${ht - 1 - bh}" width="${bw - 2}" height="${bh}" rx="1"/>`;
    })
    .join("")}</svg>`;
}
const SWAP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4v16M7 4 3 8M7 4l4 4M17 20V4M17 20l-4-4M17 20l4-4"/></svg>`;
/* which runners a chip changes: they get the effect animation and a glowing edge */
function chipHits(i, team, show) {
  const c = show.chip;
  return (
    c === "wc" ||
    (c === "tc" && show.captain === i) ||
    (c === "ax" && team === "A") ||
    (c === "bb" && team === "B") ||
    (c === "yo" && E.youth(i))
  );
}
function squadCard(i, k, show, locked, team) {
  const r = pr(),
    s = E.stats(i, r, LIVE),
    on = show.captain === i,
    m = show.chip === "tc" ? 3 : 2;
  const sq = ordered(show),
    mult = multOf(i, sq, show.chip, show.captain),
    hit = chipHits(i, team, show),
    other = swapSel !== null && swapSel !== i && plan.a.includes(swapSel) !== (team === "A");
  /* the same FIFA card as the week board: class and multiplier up top, price och poäng per week big at the bottom */
  return `<div class="sqc ${other ? "tgt" : ""} ${on ? "boosted" : ""} ${justAdded === i ? "pop" : ""} ${justBoosted === i ? "zap" : ""} ${swapSel === i ? "sel" : ""} ${hit && show.chip ? "chipped" : ""} ${hit && justChip ? "hit" : ""}" style="--i:${k}" data-card="${i}">
   <div class="sqc-sh"><span class="lc-shd" aria-hidden="true"></span><button class="lc ${MAP ? "pc " : ""}fifa-${TIERS[tierOf(i, r)][0]} ${on ? "cap" : ""}" style="--k:${k % 5}" data-prof="${i}" aria-label="${esc(nameOf(i))}">${
     MAP
       ? mapCard(i, {
           sub: [D.runners[i].k],
           mult: "×" + mult,
           hi: mult > (team === "A" ? 2 : 1),
           boost: on,
           r,
           tags: idleTag(i) + entTag(i),
         })
       : `
    <span class="lc-rate"><b>${D.runners[i].k}</b><small class="${mult > (team === "A" ? 2 : 1) ? "hi" : ""}" title="Löparens poäng räknas ×${mult} den här omgången">×${mult}</small></span>
    <span class="lc-ph"><span class="avw">${avatar(i, "lg")}${idleTag(i)}${entTag(i)}</span></span>
    ${on ? `<span class="lc-cap"><i>Boost${DX ? "" : " ×" + m}</i></span>` : ""}
    <b class="lc-name">${esc(surname(nameOf(i)))}</b>
    <span class="lc-st"><span><b>${kSuf(fm(E.price(i, r)))}</b><i>Pris</i></span><span><b>${fp(s.perWeek)}</b><i>P / v</i></span></span>
    <span class="lc-club">${esc(clubOf(i))}</span>
    <span class="lc-club">${esc(clubOf(i))}</span>`
   }</button>${other ? `<button class="swapto sw-tgt" data-swapwith="${i}" aria-label="Byt plats mellan ${esc(nameOf(swapSel))} och ${esc(nameOf(i))}"><span>${SWAP}Byt hit</span></button>` : ""}</div>
   <div class="sqc-ctl"><button class="boost ${on ? "on" : ""}" data-boost="${i}" ${locked ? "disabled" : ""} aria-pressed="${on}" aria-label="${on ? esc(nameOf(i)) + " är boostad" : "Boosta " + esc(nameOf(i))}" title="${on ? "Boostad " + m + "x" : "Boosta"}">${BOLT}<span>Boost</span></button>${locked ? "" : `<button class="sw" data-swap="${i}" title="Byt mellan A och B" aria-label="Flytta ${esc(nameOf(i))} till det andra laget">${SWAP}</button><button class="rm" data-sell="${i}" title="Ta bort ur truppen" aria-label="Ta bort ${esc(nameOf(i))}">&times;</button>`}</div>
</div>`;
}
/* auto-pick: fills the empty places with a whole team that uses the budget. Each runner is valued on recent form (points
   per game week over the last five weeks they raced, the last three a little more), the price (it follows the class
   rating, so it is the best guess for runners with few races) and a lift for runners entered this week. The money is
   spread over the places left, then the cheapest new picks are swapped up while the budget allows. Picks you made
   stay, and the club limit holds. */
function autoScore(i, r) {
  const s = E.stats(i, r);
  let v = s.perWeek * 0.6 + s.form * 0.4 + E.price(i, r) * 0.35;
  if (entOf(i, R()).length) v *= 1.3;
  return v;
}
function autoFill() {
  const r = pr(),
    need = D.squad - plan.squad.length;
  if (need <= 0) return 0;
  const pool = [];
  for (let i = 0; i < E.N; i++) {
    if (!D.runners[i].p || plan.squad.includes(i)) continue;
    pool.push({ i, p: E.price(i, r), v: autoScore(i, r) });
  }
  pool.sort((a, b) => b.v - a.v || a.p - b.p);
  const mine = new Set(plan.squad),
    bank = () => E.bankAfter(state, plan.squad),
    okClub = (i, sq) => sq.filter((j) => clubOf(j) === clubOf(i)).length < D.clubMax;
  const cheapest = pool.map((x) => x.p).sort((a, b) => a - b);
  let added = 0;
  /* 1: spread the money: each place aims at its share of what is left */
  for (let k = 0; k < need; k++) {
    const left = need - k - 1,
      b = bank(),
      reserve = cheapest.slice(0, left).reduce((a, x) => a + x, 0),
      cap = b - reserve,
      share = b / (left + 1);
    const fits = (x) => !plan.squad.includes(x.i) && x.p <= cap && okClub(x.i, plan.squad);
    const c = pool.find((x) => fits(x) && x.p >= share * 0.6 && x.p <= share * 1.4) || pool.find(fits);
    if (!c) break;
    plan.squad.push(c.i);
    const ci = cheapest.indexOf(c.p);
    if (ci >= 0) cheapest.splice(ci, 1);
    added++;
  }
  /* 2: spend what is left: swap a new pick for a better runner the money now allows, best gain first */

  for (let n = 0; n < 60; n++) {
    let best = null;
    const b = bank();
    for (const i of plan.squad) {
      if (mine.has(i)) continue;
      const pi = E.price(i, r),
        vi = autoScore(i, r),
        rest = plan.squad.filter((j) => j !== i);
      for (const x of pool) {
        if (x.v <= vi) break;
        if (plan.squad.includes(x.i) || x.p > pi + b || !okClub(x.i, rest)) continue;
        const g = x.v - vi;
        if (!best || g > best.g) best = { i, x, g };
        break;
      }
    }
    if (!best) break;
    plan.squad[plan.squad.indexOf(best.i)] = best.x.i;
  }
  /* the best of the new runners fill the free A places; the boost goes to the best runner if none is chosen */
  if (!Array.isArray(plan.a)) plan.a = [];
  plan.a = plan.a.filter((i) => plan.squad.includes(i));
  const byV = plan.squad.slice().sort((a, b) => autoScore(b, r) - autoScore(a, r));
  for (const i of byV) {
    if (plan.a.length >= AS) break;
    if (!plan.a.includes(i)) plan.a.push(i);
  }
  if (!plan.squad.includes(plan.captain)) plan.captain = byV[0];
  fixLeaders();
  return added;
}
const errTxt = (x) => (x === "Över budget" ? "Över budget med " + fm(-E.bankAfter(state, plan.squad)) : x);
function canAddReason(i) {
  if (plan.squad.length >= D.squad) return "Truppen är full";
  if (clubCount(plan.squad, i) >= D.clubMax) return "Max " + D.clubMax + " från en klubb";
  if (E.bankAfter(state, [...plan.squad, i]) < 0) return "Inte råd";
  return "";
}
