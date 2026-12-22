/* ---------- changing a league: the pen, for the one who made it ----------
   A new name, a member taken out, the league deleted. The database lets only the owner do it. */
const PEN =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.5L16 4.5a2 2 0 0 1 3 0l.5.5a2 2 0 0 1 0 3L8.5 19z"/><path d="M14 6.5l3.5 3.5"/></svg>';
const lgPen = (c) =>
  myOwn[c] ? `<button type="button" class="lg-pen" data-lgedit="${esc(c)}" aria-label="Ändra ${esc(lgName(c))}">${PEN}</button>` : "";
/* ask: the member (or "*", the league) whose button has been pressed once */
let lgEd = null;
/* the league leaves this page: left, deleted, or its owner took you out */
function dropLeague(c) {
  myLeagues = myLeagues.filter((x) => x !== c);
  delete myLgn[c];
  delete myOwn[c];
  delete leagueRows[c];
  if (lgOpen === c) lgOpen = null;
  if (leagueUnsubs[c]) leagueUnsubs[c]();
  delete leagueUnsubs[c];
  save();
}
function lgEditSheet() {
  const { code, name, ask, msg, busy } = lgEd,
    others = (leagueRows[code] || []).filter((m) => m.id !== cloud.uid).sort((a, b) => a.name.localeCompare(b.name, "sv")),
    off = busy ? " disabled" : "";
  showSheet(
    "lgedit",
    "Ändra ligan",
    `<header class="ih"><div class="hd"><span class="wkc-k">Din liga</span><button class="btn" data-close="1">Stäng</button></div><h2>Ändra ligan</h2></header>
   <div class="lge"><label for="lgeName">Namn</label><div class="lg-f"><input class="name" id="lgeName" maxlength="24" value="${esc(name)}" autocomplete="off"><button type="button" class="btn on" data-lge="name"${off}>Spara</button></div>
   ${msg ? `<p class="lge-m" role="status">${esc(msg)}</p>` : ""}
   <h3>Medlemmar</h3>${
     others.length
       ? `<ul>${others
           .map(
             (m) =>
               `<li>${mgrDot(m)}<span><b>${esc(m.name)}</b>${m.mgr !== m.name ? `<small>${esc(m.mgr)}</small>` : ""}</span><button type="button" class="btn${ask === m.id ? " danger" : ""}" data-lge="kick" data-who="${esc(m.id)}" aria-label="${ask === m.id ? "Ja, ta bort" : "Ta bort"} ${esc(m.name)}"${off}>${ask === m.id ? "Säker?" : "Ta bort"}</button></li>`,
           )
           .join("")}</ul>`
       : `<p class="note">Det är bara du här än.</p>`
   }
   <div class="lge-d">${ask === "*" ? `<p><b>Radera ligan för alla?</b> Det går inte att ångra.</p><div class="row"><button type="button" class="btn danger" data-lge="del"${off}>Ja, radera</button><button type="button" class="btn" data-lge="no">Avbryt</button></div>` : `<button type="button" class="btn danger" data-lge="del"${off}>Radera ligan</button>`}</div></div>`,
  );
}
/* a write the rules refuse gives no error, only no rows */
async function lgWrite(q) {
  if (!cloud.sb) return true;
  try {
    const r = await q(cloud.sb);
    return !r.error && r.data.length > 0;
  } catch (e) {
    return false;
  }
}
async function lgEditDo(what, who) {
  const e = lgEd,
    c = e.code,
    name = e.name.trim();
  e.msg = "";
  if (what === "no") e.ask = null;
  else if (what === "name" && !name) e.msg = "Ge ligan ett namn först.";
  else if ((what === "kick" && e.ask !== who) || (what === "del" && e.ask !== "*")) e.ask = what === "del" ? "*" : who;
  else {
    e.busy = true;
    lgEditSheet();
    const ok = await lgWrite((sb) =>
      what === "name"
        ? sb.from("leagues").update({ name }).eq("code", c).select("code")
        : what === "kick"
          ? sb.from("league_members").delete().eq("code", c).eq("user_id", who).select("user_id")
          : sb.from("leagues").delete().eq("code", c).select("code"),
    );
    e.busy = false;
    e.ask = null;
    if (!ok) e.msg = "Det gick inte. Försök igen.";
    else if (what === "name") {
      myLgn[c] = name;
      e.msg = "Namnet är sparat.";
      save();
    } else if (what === "kick") leagueRows[c] = (leagueRows[c] || []).filter((m) => m.id !== who);
    else {
      if (lgEd === e && document.querySelector('#modal .sheet[data-key="lgedit"]')) sheetAway();
      dropLeague(c);
      lgEd = null;
      render();
      return;
    }
    render();
  }
  if (lgEd === e && document.querySelector('#modal .sheet[data-key="lgedit"]')) lgEditSheet();
}
document.addEventListener("input", (e) => {
  if (e.target.id === "lgeName" && lgEd) lgEd.name = e.target.value;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.id === "lgeName" && lgEd && !lgEd.busy) lgEditDo("name");
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-lgedit],[data-lge]");
  if (!b) return;
  if (b.dataset.lge) return void (lgEd && !lgEd.busy && lgEditDo(b.dataset.lge, b.dataset.who));
  const code = b.dataset.lgedit;
  lgEd = { code, name: lgName(code), ask: null, msg: "", busy: false };
  lgEditSheet();
});
