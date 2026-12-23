const GEM = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9z" fill="currentColor"/></svg>`;
/* the last game week that is over: in the live season the latest round that has ended, in a replay the round before */
const lastWeek = () => {
  if (!isLive()) return Math.min(R(), E.R) - 1;
  let w = -1;
  for (let r = 0; r < E.R; r++) if (D.rounds[r].end < TODAY) w = r;
  return w;
};
/* 0 raced last game week, 1 did not (yellow), 2 no race in the last 10 game weeks (red) */
/* 0: ran in one of the last two game weeks; 1 (yellow): not in the last two; 2 (red): not in the last ten */
function idle(i) {
  const lw = lastWeek();
  if (lw < LIVE) return 0;
  if (E.starts[lw][i] || (lw > 0 && E.starts[lw - 1][i])) return 0;
  for (let r = Math.max(0, lw - 9); r < lw - 1; r++) if (E.starts[r][i]) return 1;
  return 2;
}
const idleTag = (i) => {
  const k = idle(i);
  if (!k) return "";
  const t = k === 2 ? "Inget lopp de senaste 10 spelveckorna" : "Inget lopp de senaste 2 spelveckorna";
  return `<span class="idle ${k === 2 ? "r" : "y"}" title="${t}" aria-label="${t}" role="img">!</span>`;
};
const tierTag = (i, r) => {
  const t = tierOf(i, r);
  return `<span class="tier t-${TIERS[t][0]}" title="${TIERS[t][1]}">${GEM}<span class="tier-l">${TIERS[t][1]}</span></span>`;
};
/* the A team is plan.a (up to five runners), the rest of plan.squad is the B team; ordered squads put the A team first */
const ordered = (p) => {
  const a = (p.a || []).filter((i) => p.squad.includes(i));
  return [...a, ...p.squad.filter((i) => !a.includes(i))];
};
const CHIPINFO = {
  wc: ["Vägval", "Fria byten den här omgången"],
  tc: ["Spurt", "Boostad löpare får tredubbla poäng"],
  ax: ["Elitklass", "Förstalaget får ×2 extra"],
  bb: ["Stafett", "Andralaget får ×2"],
  yo: ["USM", "D/H16-löpare får dubbla poäng"],
};
if (DX) CHIPINFO.tc[1] = "Boosten ger ×3 i stället för ×2";
/* orienteering marks: a route choice that forks, a sprint, the elite podium, a relay baton, a championship medal */
/* simple line icons, one idea each: the route splits, a bolt, a star, a handover, a medal */
const CHIPICON = {
  wc: '<path d="M12 21v-8M12 13 6.5 4.5M12 13l5.5-8.5"/>',
  tc: '<path d="M13.5 3 6 13.5h5.5L10.5 21 18 10.5h-5.5z"/>',
  ax: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  bb: '<path d="M4 9h14M14 5l4 4-4 4M20 15H6M10 11l-4 4 4 4"/>',
  yo: '<path d="M8.5 3 12 9.5 15.5 3"/><circle cx="12" cy="15.5" r="5"/>',
};
const CHIPSHORT = { wc: "Vägval", tc: "Spurt", ax: "Elitklass", bb: "Stafett", yo: "USM" };
const chipSvg = (c) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CHIPICON[c] || ""}</svg>`;
/* the multiplier a runner gets this round: their team, the chip, and the boost */
function multOf(i, squad, chip, cap) {
  const k = squad.indexOf(i);
  return E.teamMult(i, k, chip) * (i === cap ? (chip === "tc" ? 3 : 2) : 1);
}
/* plan.captain holds the boosted runner (the name is kept so saves from before the boost change still load) */
function fixLeaders() {
  const s = plan.squad;
  plan.vice = null;
  if (!Array.isArray(plan.a)) plan.a = s.slice(0, AS);
  plan.a = plan.a.filter((i, k, a) => s.includes(i) && a.indexOf(i) === k).slice(0, AS);
  /* the B team holds at most squad - A places; anyone beyond that moves up */
  for (const i of s) {
    if (s.length - plan.a.length <= D.squad - AS) break;
    if (!plan.a.includes(i)) plan.a.push(i);
  }
  if (!s.includes(plan.captain)) plan.captain = s.length ? s[0] : null;
}
function startRound() {
  const pr = D.rounds[state.round - 1],
    carry = plan && plan.chip && pr && pr.skip && !state.chips[plan.chip] ? plan.chip : null;
  plan = { squad: state.squad.slice(), a: state.squad.slice(0, AS), captain: state.captain, vice: null, chip: carry };
}
/* the live season saves itself: every valid change becomes the squad for the coming round, and it locks when the round starts */
let pubTimer = null;
function autoSave() {
  if (!isLive() || done() || hasStarted(R()) || !plan.squad.length) return;
  const sq = ordered(plan),
    p = { squad: sq, captain: plan.captain, chip: plan.chip || null };
  if (E.planErrors(state, p, sameAsSaved(sq) ? { budget: false } : undefined).length) return;
  const cur = picks[R()];
  if (cur && cur.squad.join() === sq.join() && cur.captain === p.captain && (cur.chip || null) === p.chip) return;
  picks[R()] = p;
  lock = { round: R(), squad: sq.slice(), captain: p.captain, vice: null, chip: p.chip };
  const r = R();
  clearTimeout(pubTimer);
  pubTimer = setTimeout(() => publishPick(r), 600);
}
/* the same ten runners as the squad already saved for this round (in any order): prices that rose since never stop
   you keeping them, or changing the boost or the chip */
const sameAsSaved = (sq) => {
  const p = picks[R()];
  return !!p && p.squad.length === sq.length && [...p.squad].sort().join() === [...sq].sort().join();
};
if (state.squad.length && !plan.squad.length) startRound();
fixLeaders();
if (lock) lock.vice = null;
/* saves from before per-round squads: a lock for the live season becomes that round's pick */
if (isLive() && lock && !picks[lock.round] && lock.squad.length === D.squad)
  picks[lock.round] = { squad: lock.squad.slice(), captain: lock.captain, chip: lock.chip || null };
settle();
let swapSel = null,
  justChip = null,
  chipSeen = true;
