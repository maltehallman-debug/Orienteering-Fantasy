/* how wide a team name is in the headings' font, in em */
const nameCtx = document.createElement("canvas").getContext("2d");
function nameEm(t) {
  nameCtx.font = "700 100px Montserrat, Arial";
  return (nameCtx.measureText(t).width / 100).toFixed(2);
}
/* measured with the wrong font if it was drawn before Montserrat came */
document.fonts.load("700 22px Montserrat", "Aå").then(() => tab === "team" && render());
function teamView() {
  if (done())
    return `<div class="card"><h2 style="margin-top:0">Säsongen är slut</h2><p>Du slutade på <b>${fp(state.total)}</b> poäng.</p><button class="btn on" data-tab="profile">Se din säsong</button></div>`;
  const r = R(),
    rd = D.rounds[r],
    locked = !isLive() && lock && lock.round === r;
  const show = locked ? Object.assign({ a: lock.squad.slice(0, AS) }, lock) : plan;
  const errs = plan.squad.length
    ? E.planErrors(
        state,
        { squad: ordered(plan), captain: plan.captain, chip: plan.chip },
        sameAsSaved(ordered(plan)) ? { budget: false } : undefined,
      )
    : ["Välj " + D.squad + " löpare för att börja"];
  const t = E.transfersFor(state, plan.squad),
    pen = transferCost(plan.squad);
  const A = (show.a || []).filter((i) => show.squad.includes(i)),
    B = show.squad.filter((i) => !A.includes(i));
  /* an empty place is as tall as a card with its buttons (an invisible copy of the buttons), so taking a runner out or
     putting one in never moves anything else. Auto-fill always sits in the first empty place, also with an empty team, so nothing above the team comes and goes. */
  let afDone = false;
  const slot = (k, team) => {
    const can = swapSel !== null && (team === "A" ? !plan.a.includes(swapSel) : plan.a.includes(swapSel));
    const af = !can && !afDone && !locked;
    if (af) afDone = true;
    return `<div class="sqc-e" style="--i:${k}"><div class="rc slot sqc-slot"><div><b>${k + 1}</b><span>${can || af ? "" : locked ? "Tom plats" : "Välj löpare"}</span>${can ? `<button class="swapto" data-moveto="${team}">Flytta ${esc(nameOf(swapSel).split(" ")[0])} hit</button>` : af ? `<button class="swapto af" data-autofill="1" aria-label="Fyll resten automatiskt">Autofyll</button>` : locked ? "" : `<button class="slot-add" data-gomkt="1" aria-label="Välj en löpare i listan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg></button>`}</div></div>
    <div class="sqc-ctl sqc-ghost" aria-hidden="true"><button class="boost" tabindex="-1" disabled>${BOLT}<span>Boost</span></button>${locked ? "" : `<button class="sw" tabindex="-1" disabled>${SWAP}</button><button class="rm" tabindex="-1" disabled>&times;</button>`}</div></div>`;
  };
  const teamRows = (list, n, team, off) => {
    const out = [];
    for (let k = 0; k < n; k++) out.push(list[k] !== undefined ? squadCard(list[k], off + k, show, locked, team) : slot(off + k, team));
    return out.join("");
  };
  const fin = isFinal(r);
  /* the player's own team name, numbered: 1 counts double. A long name gets smaller so the heading stays on one row */
  const tn = myTeam || "Ditt lag";
  const th = (n) =>
    `<span class="th-t" style="--w:${nameEm(tn + " 2")}"><b>${esc(tn)} ${n}</b><span class="x${n > 1 ? " b" : ""}">×${n > 1 ? 1 : 2}</span></span>`;

  return `<div class="two"><div class="sq-col"><div class="panel squad-panel">
   <h2 class="sq-h" style="margin-top:0">Din trupp<button type="button" class="sq-i" data-tour="1" aria-label="Så spelar du"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.6M12 7.4v.1"/></svg></button></h2>
   <div class="squadwrap">
   <div class="teamhead">${th(1)}</div>
   <div class="squad ab sq-a">${teamRows(A, AS, "A", 0)}</div>
   <div class="teamhead">${th(2)}</div>
   <div class="squad ab sq-b">${teamRows(B, D.squad - AS, "B", AS)}</div>
   ${justLocked && locked ? '<div class="stamp" aria-hidden="true">LÅST</div>' : ""}</div>
  </div>${setsCard(locked)}</div>
  <aside class="side">${DX ? dxMap("dxm-card") : ""}
   ${(() => {
     const c = comps(r);
     return c.length && !rd.skip
       ? `<div class="sd-blk"><span class="sd-l">${DX ? "Lopp i " + esc(rdThe(rd)) : "Lopp"}</span><div class="fixtures">${raceTags(r)}</div></div>`
       : "";
   })()}
   ${(() => {
     /* transfers against the free ones, the points they cost, and the chip: one row of three; the chip
     tile opens the chips menu */
     const free = !state.squad.length || rd.skip || plan.chip === "wc",
       F = D.freeTransfers;
     return `<div class="sd-tiles sd2 sd3"><div class="${free ? "free" : ""}"><span>Byten</span><b>${free ? "Fria" : `${t.n}<small>/${F}</small>`}</b></div>
       <div class="${pen ? "dn" : ""}"><span>Avdrag</span><b>${pen ? "−" + fp(pen) : "0"}<small>p</small></b></div>
       <button type="button" class="sd-chip ${plan.chip ? "on" : ""} ${justChip !== null ? "pop" : ""}" data-chipmenu="1" aria-haspopup="dialog"><span>Chip</span><b>${plan.chip ? `${chipSvg(plan.chip)}${CHIPINFO[plan.chip][0]}` : `<span class="sd-pick">Välj</span>`}</b><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>`;
   })()}
   ${(() => {
     /* the first problem shows in the save box below when there is one, so the list holds only the rest */
     const rest = errs;
     return rest.length && !locked && plan.squad.length === D.squad
       ? `<ul class="errs">${rest.map((x) => `<li>${esc(errTxt(x))}</li>`).join("")}</ul>`
       : "";
   })()}
   ${
     isLive()
       ? ""
       : `<button class="btn go" id="play" ${errs.length || (hasStarted(r) && !fin) ? "disabled" : ""}>Spela ${rdThe(rd)}</button>`
   }
   ${adLine()}
   ${isLive() && syncMsg ? `<p class="note" style="margin:0;color:var(--warn)">${esc(syncMsg)}</p>` : ""}
  </aside>${(() => {
    /* wide screens: beside the narrow panel, who scored most last week and this season */
    const last = lastScoredRound(),
      wk = last >= 0 ? E.roundBest(last, 5) : [],
      yr = seasonTop(5);
    return `<div class="side2"><div class="hm-card">${MAP ? "" : `<span class="eyebrow">${last >= 0 ? esc(rdName(D.rounds[last])) : "Veckans poäng"}</span>`}<h3>Veckans högsta poäng</h3>${topList(wk, "Inga resultat än den här veckan.")}</div>
      <div class="hm-card"><h3>Årets högsta poäng</h3>${topList(yr, "Säsongens första poäng kommer efter första spelveckan.")}</div></div>`;
  })()}</div>
  ${locked ? "" : marketHtml()}`;
}
