/* ---------- the game as an app ----------
   Chrome and Edge offer their own question (kept by the head script in page.html); elsewhere the steps are shown. */
const isApp = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches || window.__app === true;
async function appAdd() {
  const q = window.__inst;
  if (!q) return appSheet();
  window.__inst = null; /* it can be asked once */
  try {
    await q.prompt();
    if ((await q.userChoice).outcome === "accepted") window.__app = true;
  } catch (e) {
    return appSheet();
  }
  render();
}
addEventListener("appinstalled", () => {
  window.__app = true;
  render();
});
const APP_IC = {
  share: '<path d="M12 15V3.5M8 7l4-4 4 4M7 11H5.5v9.5h13V11H17"/>',
  add: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  more: '<path d="M12 5.5h.01M12 12h.01M12 18.5h.01" stroke-width="3.4"/>',
  open: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
};
function appSteps() {
  const ua = navigator.userAgent,
    ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
    inside = /Instagram|FBAN|FBAV|Snapchat|TikTok|musical_ly/.test(ua);
  if (ios)
    return [
      ...(inside ? [["open", "Öppna sidan i Safari", "Tryck på ••• och välj att öppna i webbläsaren."]] : []),
      ["share", "Tryck på Dela", "Knappen med en pil upp. Syns den inte ligger den under •••."],
      ["add", "Välj Lägg till på hemskärmen", "Dra listan uppåt om du inte ser det."],
      ["ok", "Tryck på Lägg till", "Öppna spelet från hemskärmen och logga in en gång."],
    ];
  if (/Android/.test(ua))
    return [
      ...(inside ? [["open", "Öppna sidan i Chrome", "Tryck på menyn och välj att öppna i webbläsaren."]] : []),
      ["more", "Öppna webbläsarens meny", "De tre prickarna, oftast uppe till höger."],
      ["add", "Välj Lägg till på startskärmen", "Det kan också heta Installera app."],
      ["ok", "Tryck på Installera", "Spelet lägger sig bland dina appar."],
    ];
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua))
    return [
      ["share", "Tryck på Dela i Safari", "Uppe till höger."],
      ["add", "Välj Lägg till i Dock", "Klicka sedan på Lägg till."],
    ];
  return [
    ["more", "Öppna webbläsarens meny", "Uppe till höger i Chrome eller Edge."],
    ["add", "Välj att installera sidan som app", "I Chrome ligger det under Casta, spara och dela."],
  ];
}
function appSheet() {
  showSheet(
    "app",
    "Lägg till appen",
    `<header class="ih"><div class="hd"><span class="wkc-k">Fantasy Orientering</span><button class="btn" data-close="1">Stäng</button></div><h2>Lägg till appen</h2></header>
   <ol class="aps">${appSteps()
     .map(
       ([ic, h, p]) =>
         `<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${APP_IC[ic]}</svg><span><b>${h}</b><span>${p}</span></span></li>`,
     )
     .join("")}</ol>`,
  );
}

/* ---------- choosing a rival ----------
   Everyone in your own leagues, then those the top list has names for. The rival is kept in this browser (RIVK), and the
   duel is the card on the start page (rivalCard). */
function rivalPool() {
  const L = [],
    seen = new Set([cloud.uid]),
    add = (code) =>
      (leagueRows[code] || []).forEach((m) => {
        if (seen.has(m.id) || (code === "GLOBAL" && !window.__DEMO && !pfCache.has(m.id))) return;
        seen.add(m.id);
        L.push({ m, of: lgName(code) });
      });
  myLeagues.forEach(add);
  add("GLOBAL");
  return L.sort((a, b) => a.m.name.localeCompare(b.m.name, "sv"));
}
let rivWait = false;
function rivalSheet() {
  const L = rivalPool(),
    id = rivalId(),
    miss = cloud.sb ? myLeagues.filter((c) => !leagueRows[c]) : [];
  if (miss.length && !rivWait) {
    rivWait = true;
    Promise.all(miss.map(fetchLeague)).then(() => {
      if (document.querySelector('#modal .sheet[data-key="rival"]')) rivalSheet();
      rivWait = false;
    });
  }
  const list = L.map(
      ({ m, of }) =>
        `<li data-name="${esc((m.name + " " + m.mgr).toLowerCase())}"><button type="button" data-rivpick="${esc(m.id)}" aria-pressed="${m.id === id}">${mgrDot(m)}<span><b>${esc(m.name)}</b><small>${esc(m.mgr !== m.name ? m.mgr + " · " + of : of)}</small></span><em>${m.id === id ? "Din rival" : "Välj"}</em></button></li>`,
    ).join(""),
    none =
      miss.length && rivWait
        ? `<p class="riv-no">Hämtar dina ligor…</p>`
        : `<div class="riv-no"><b>Börja med en liga ihop</b><p>När ni är med i samma liga kan du välja kompisen här.</p><div class="row"><button type="button" class="btn on" data-rivlg="1">Till ligorna</button><button type="button" class="btn" data-adtell="1">Bjud in en kompis</button></div></div>`;
  showSheet(
    "rival",
    "Välj din rival",
    `<header class="ih"><div class="hd"><span class="wkc-k">Duell</span><button class="btn" data-close="1">Stäng</button></div><h2>Välj din rival</h2></header>
   <div class="riv">${L.length > 7 ? `<label class="mk-q"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><input type="search" id="rivQ" placeholder="Sök lag eller manager" aria-label="Sök lag eller manager" autocomplete="off" autocorrect="off"></label>` : ""}${L.length ? `<ul>${list}</ul>` : none}</div>`,
  );
}
document.addEventListener("input", (e) => {
  if (e.target.id !== "rivQ") return;
  const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll(".riv li").forEach((x) => (x.hidden = !x.dataset.name.includes(q)));
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-install],[data-rivals],[data-rivpick],[data-rivlg]");
  if (!b) return;
  const d = b.dataset;
  if (d.install) return void appAdd();
  if (d.rivals) return rivalSheet();
  if (d.rivlg) {
    sheetAway();
    if (tab !== "leagues" || lgOpen)
      nav(() => {
        tab = "leagues";
        lgOpen = null;
      });
    return;
  }
  const off = d.rivpick === rivalId();
  try {
    off ? localStorage.removeItem(RIVK) : localStorage.setItem(RIVK, d.rivpick);
  } catch (err) {}
  if (!off) setSay("Duellen syns på Hem");
  const q = document.getElementById("rivQ"),
    was = q && q.value;
  rivalSheet();
  render();
  if (was) {
    document.getElementById("rivQ").value = was;
    document.getElementById("rivQ").dispatchEvent(new Event("input", { bubbles: true }));
  }
});
