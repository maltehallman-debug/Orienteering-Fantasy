/* ---- saved teams: whole squads the manager has given a name ("Medeldistans"), to bring back for a week they suit. They are
   part of the saved game (blob() in 025-state.js), so they follow the account. Loading one only changes the plan, as if
   every runner had been swapped by hand: transfers are counted against last week's squad and cost what they always do.
   { id, name, squad: runner ids with the A team first, captain: a runner id } ---- */
let setDraft = "",
  setMode = "" /* "" a tap loads, "edit" a tap opens the team's form, "new" the form that saves the squad */,
  setEdit = null /* the one being changed */,
  setMsg = "",
  setSig = "" /* the plan the message is about: it goes when the team is changed */,
  setUndo = null; /* the plan before a team was loaded */
/* the points a squad would cost in transfers this round */
const transferCost = (sq) =>
  plan.chip === "wc" || (D.rounds[R()] && D.rounds[R()].skip) || !state.squad.length
    ? 0
    : Math.max(0, E.transfersFor(state, sq).n - D.freeTransfers) * D.penalty;
const setRunners = (s) => s.squad.map(ri).filter((i, k, a) => i !== null && a.indexOf(i) === k);
const setNow = () => {
  const sq = ordered(plan);
  return { squad: sq.map(rk), captain: rk(plan.captain) };
};
/* the same runners in the same teams with the same boost */
function setInUse(s) {
  const sq = setRunners(s),
    a = sq.slice(0, AS);
  return (
    sq.length === D.squad &&
    plan.squad.length === D.squad &&
    sq.every((i) => plan.squad.includes(i)) &&
    a.every((i) => plan.a.includes(i)) &&
    ri(s.captain) === plan.captain
  );
}
/* what it means to load it now, in a few words: [text, "bad" when the squad could not be played as it is] */
function setInfo(s) {
  const sq = setRunners(s),
    gone = D.squad - sq.filter((i) => D.runners[i].p).length;
  if (gone) return [`${gone} saknas`, "bad"];
  const e = E.planErrors(state, { squad: sq, captain: sq[0], chip: null }, sq.length && sameAsSaved(sq) ? { budget: false } : undefined);
  if (e.length) return [e[0] === "Över budget" ? e[0] : "Går inte att spela", "bad"];
  if (setInUse(s)) return ["Används", "on"];
  const n = E.transfersFor(state, sq).n,
    c = transferCost(sq);
  if (!state.squad.length || !n) return ["Inga byten", ""];
  return [`${n} ${n === 1 ? "byte" : "byten"}${c ? ` −${fp(c)}p` : ""}`, c ? "cost" : ""];
}
/* small on purpose: four teams side by side, each one a button. Places not used yet save the squad */
function setsCard(locked) {
  const full = plan.squad.length === D.squad;
  if (locked || (!mySets.length && !full && !inUI())) return "";
  const said = setMsg && setSig === planSig(),
    ed = setMode === "edit",
    cur = ed && mySets.find((s) => s.id === setEdit);
  const tile = (s) => {
    const [txt, kind] = setInfo(s),
      on = setInUse(s);
    return `<li><button class="st-t ${on ? "on" : ""} ${cur === s ? "sel" : ""}" ${ed ? `data-stedit="${esc(s.id)}"` : `data-stload="${esc(s.id)}"`} aria-label="${ed ? "Ändra" : "Ladda"} ${esc(s.name)}, ${esc(txt)}" title="${esc(s.name)}"><b>${esc(s.name)}</b><small class="${kind}">${esc(txt)}</small></button></li>`;
  };
  const free = Array(Math.max(0, 4 - mySets.length))
    .fill(`<li><button class="st-t add" data-stmode="new" aria-label="Spara laget du har nu">+</button></li>`)
    .join("");
  return `<section class="card sets" aria-labelledby="setsT"><div class="st-h"><h3 id="setsT">Sparade lag</h3>${mySets.length >= 4 && mySets.length < SETS_MAX && !ed ? `<button class="st-b" data-stmode="new">Spara laget</button>` : ""}${mySets.length ? `<button class="st-b" data-stmode="edit" aria-pressed="${ed}">${ed ? "Klar" : "Ändra"}</button>` : ""}</div>
   <ul class="st-l">${mySets.map(tile).join("")}${ed ? "" : free}</ul>
   ${setMode === "new" ? `<form class="st-f" data-stnew="1"><input type="text" class="name" id="setNew" maxlength="24" placeholder="Namn, t.ex. Medeldistans" value="${esc(setDraft)}" aria-label="Namn på laget" autocomplete="off"><button class="btn on" type="submit">Spara</button></form>` : ""}
   ${
     cur
       ? `<form class="st-f" data-stform="${esc(cur.id)}"><input type="text" class="name" name="n" maxlength="24" value="${esc(cur.name)}" aria-label="Lagets namn" autocomplete="off"><button class="btn on" type="submit">Döp om</button></form>
      <div class="st-ed">${full && !setInUse(cur) ? `<button class="st-b" data-stover="${esc(cur.id)}">Byt till laget du har nu</button>` : ""}<button class="st-b" data-stdel="${esc(cur.id)}">Ta bort</button></div>`
       : ""
   }
   ${said ? `<p class="st-m" role="status">${esc(setMsg)}${setUndo ? ` <button class="st-undo" data-stundo="1">Ångra</button>` : ""}</p>` : ed && !cur ? `<p class="st-m">Välj laget du vill ändra.</p>` : !mySets.length && setMode !== "new" ? `<p class="st-m">Spara laget du har nu och ta tillbaka det en vecka då det passar.</p>` : ""}</section>`;
}
const planSig = () => ordered(plan).join() + "|" + plan.captain;
function setSay(msg) {
  setMsg = msg;
  setSig = planSig();
  render();
}
function setsDone(msg) {
  save();
  setSay(msg);
}
function setStore(name) {
  name = setName(name);
  if (plan.squad.length !== D.squad) return;
  if (!name) {
    setSay("Ge laget ett namn.");
    const f = document.getElementById("setNew");
    if (f) f.focus();
    return;
  }
  const old = mySets.find((s) => s.name.toLowerCase() === name.toLowerCase());
  if (old && !confirm(`Du har redan ett lag som heter ${old.name}. Byt ut det mot laget du har nu?`)) return;
  if (old) Object.assign(old, setNow(), { name });
  else if (mySets.length < SETS_MAX) mySets.push(Object.assign({ id: uuid(), name }, setNow()));
  setDraft = setMode = "";
  setUndo = null;
  buzz("ok");
  setsDone(""); /* the new tile says it */
}
function setLoad(id) {
  const s = mySets.find((x) => x.id === id);
  if (!s || setInUse(s) || hasStarted(R())) return;
  setMode = "";
  const sq = setRunners(s).filter((i) => D.runners[i].p),
    from = { squad: plan.squad.slice(), a: plan.a.slice(), captain: plan.captain };
  swapSel = null;
  plan.a = s.squad
    .slice(0, AS)
    .map(ri)
    .filter((i) => sq.includes(i));
  plan.squad = sq;
  plan.captain = ri(s.captain);
  fixLeaders();
  setUndo = from;
  const c = transferCost(plan.squad),
    e = E.planErrors(
      state,
      { squad: ordered(plan), captain: plan.captain, chip: plan.chip },
      sameAsSaved(ordered(plan)) ? { budget: false } : undefined,
    );
  buzz(e.length ? "warn" : "ok");
  setsDone(
    e.length
      ? `${s.name} är laddat men kan inte spela än: ${errTxt(e[0])}.${picks[R()] || state.squad.length ? " Ditt förra lag gäller tills det är löst." : ""}`
      : `${s.name} är laddat.${c ? ` Bytena kostar ${fp(c)} poäng.` : ""}`,
  );
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest && ev.target.closest("[data-stload],[data-stmode],[data-stedit],[data-stdel],[data-stover],[data-stundo]");
  if (!b) return;
  const d = b.dataset,
    s = mySets.find((x) => x.id === (d.stdel || d.stover));
  if (d.stload) return setLoad(d.stload);
  if (d.stmode === "new" && plan.squad.length !== D.squad) return setSay(`Välj ${D.squad} löpare först, sedan kan du spara laget.`);
  if (d.stmode || d.stedit) {
    if (d.stmode) setMode = setMode === d.stmode ? "" : d.stmode;
    setEdit = d.stedit && setEdit !== d.stedit ? d.stedit : null;
    setMsg = "";
    render();
    const f = document.getElementById("setNew");
    if (f) f.focus();
    return;
  }
  if (d.stundo && setUndo) {
    if (hasStarted(R())) return;
    Object.assign(plan, setUndo);
    setUndo = null;
    fixLeaders();
    return setsDone("Du har tillbaka laget du hade.");
  }
  if (!s) return;
  if (d.stdel && confirm(`Ta bort ${s.name}? Laget du spelar med ändras inte.`)) {
    mySets = mySets.filter((x) => x !== s);
    if (!mySets.length) setMode = "";
    setEdit = setUndo = null;
    setsDone(`${s.name} är borttaget.`);
  } else if (d.stover && plan.squad.length === D.squad && confirm(`Byt ut löparna i ${s.name} mot laget du har nu?`)) {
    Object.assign(s, setNow());
    setEdit = setUndo = null;
    setsDone(`${s.name} är uppdaterat.`);
  }
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "setNew") setDraft = ev.target.value;
});
document.addEventListener("submit", (ev) => {
  const f = ev.target,
    d = f.dataset || {};
  if (!d.stnew && !d.stform) return;
  ev.preventDefault();
  if (d.stnew) return setStore(f.querySelector("input").value);
  const s = mySets.find((x) => x.id === d.stform),
    n = setName(f.elements.n.value);
  if (!s || !n) return;
  if (mySets.some((x) => x !== s && x.name.toLowerCase() === n.toLowerCase())) {
    return setSay(`Du har redan ett lag som heter ${n}.`);
  }
  s.name = n;
  setUndo = null;
  setEdit = null;
  setsDone(`Laget heter nu ${n}.`);
});
