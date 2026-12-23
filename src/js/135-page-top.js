function reviewCard() {
  if (!adminOn()) return "";
  const byId = RI;
  return `<div class="card"><h3>Foton som väntar på godkännande (${pendingPhotos.length})</h3>
   <p class="note" style="margin:0 0 10px">Godkänn bara foton som tydligt visar löparen. För löpare i D/H 16 och 18 måste en förälder eller vårdnadshavare skicka fotot.</p>
   <div class="review">${
     pendingPhotos
       .map((x) => {
         const i = byId.get(x.runner_id);
         return `<div class="it"><img src="${esc(photoPublic(x.path))}" alt="">${x.cut ? `<img class="ct" src="${esc(photoPublic(x.cut))}" alt="På kortet">` : ""}<div><b>${esc(i !== undefined ? nameOf(i) : x.runner_id)}</b><div class="sub">${i !== undefined ? esc(D.runners[i].k + ", " + clubOf(i)) : "Löparen finns inte i nuvarande data"}</div><div class="sub">${{ self: "Skickat av löparen", guardian: "Skickat av en förälder eller vårdnadshavare", admin: "Tillagt av en admin" }[x.relation] || ""}, ${dshort(String(x.created_at).slice(0, 10))}</div></div>
     <div class="row"><button class="btn on" data-phok="${esc(x.id)}">Godkänn</button><button class="btn" data-phno="${esc(x.id)}">Neka</button></div></div>`;
       })
       .join("") || `<p class="note" style="margin:0">Inget att granska.</p>`
   }</div></div>${cutCard()}`;
}
/* admin: the photos on the cards, and taking the background away on those that were sent before that was done for new ones */
function cutCard() {
  if (!okPhotos.length) return "";
  const left = okPhotos.filter((x) => x.cut == null).length;
  return `<div class="card"><h3>Foton på korten (${okPhotos.length})</h3>
   <p class="note" style="margin:0 0 10px">Nya foton får bakgrunden borttagen när de skickas in. Blev ett kort fel kan du ta tillbaka bakgrunden här.</p>
   ${left ? `<button class="btn on" data-phcut="1" ${cutRun ? "disabled" : ""}>Ta bort bakgrunden på ${left} foto${left === 1 ? "" : "n"}</button>` : ""}
   ${cutMsg ? `<p class="note" role="status" style="margin:10px 0 0">${esc(cutMsg)}</p>` : ""}
   <details class="cutl" ${document.querySelector(".cutl[open]") ? "open" : ""}><summary>Visa alla foton</summary><div class="review">${okPhotos
     .map((x) => {
       const i = RI.get(x.runner_id);
       return `<div class="it"><img class="ct" loading="lazy" src="${esc(photoPublic(x.cut || x.path))}" alt=""><div><b>${esc(nameOf(i))}</b><div class="sub">${x.cut ? "Utan bakgrund" : "Med bakgrund"}</div></div><div class="row"><button class="btn" data-phwho="${esc(x.id)}" ${cutRun ? "disabled" : ""}>${cutWho === x.id ? "Stäng" : "Välj person"}</button><button class="btn" data-phbg="${esc(x.id)}" ${cutRun ? "disabled" : ""}>${x.cut ? "Visa bakgrunden" : "Ta bort bakgrunden"}</button></div>${cutWho === x.id ? pickView(photoPublic(x.path), null, !!cutRun, "Tryck på den som ska vara på kortet.") : ""}</div>`;
     })
     .join("")}</div></details></div>`;
}
function teamHero() {
  let r = R();
  if (D.rounds[r].skip && nextPlayed(r) >= 0) r = nextPlayed(r);
  const rd = D.rounds[r],
    ms = lockAt(r) - Date.now(),
    d = Math.floor(ms / 864e5),
    u = comps(r),
    first = u[0];
  const title = first
    ? esc(first.n.replace(/:.*/, "").replace(/,.*/, ""))
    : rd.launch
      ? "Sverigepremiären"
      : "Veckan från " + dshort(rd.start);
  const cd = isFinal(r) ? "Klar" : hasStarted(r) ? "Pågår" : ms < 864e5 ? Math.max(1, Math.ceil(ms / 36e5)) + " tim" : d + " dagar";
  /* the map theme says it shorter: "5 Dagar" and a padlock */
  const soon = !hasStarted(r) && !isFinal(r),
    left = MAP
      ? `<b>${cd.replace(/[a-z]/, (c) => c.toUpperCase())}</b>${soon ? `<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 10.5V7.6a4.5 4.5 0 0 1 9 0v2.9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="4.6" y="10" width="14.8" height="11" rx="3" fill="currentColor"/></svg><span class="sr"> till låsning</span>` : ""}`
      : `<b>${cd}</b>${soon ? " till låsning" : ""}`;
  return `<section class="hm-hero lag-hero" aria-labelledby="lagT">${(DX && dxMap("hm-img")) || (MAP && " ") || `<picture class="hm-img"><source media="(min-width:700px)" srcset="img/lag-skog-2000.jpg"><img src="img/lag-skog-1100.jpg" alt="" decoding="async"></picture>`}
   <div class="hm-txt"><span class="hm-k">${esc(rdName(rd))} · ${esc(dspan(rd.start, rd.end))}</span><h2 id="lagT">${title}</h2>
    <div class="lag-meta"><span class="lag-cd">${left}</span><button class="btn more" data-week="${r}">Veckokalender ${goAr()}</button></div></div></section>`;
}
function renderHero() {
  const show = tab === "team" && !inUI() && isLive();
  const w = (t, i0) =>
    t
      .split(" ")
      .map((x, k) => `<span class="w" style="--i:${i0 + k}">${esc(x)}</span>`)
      .join(" ");
  if (!show && tab === "team" && !done()) {
    setHTML($("#hero"), teamHero());
    return;
  }
  setHTML(
    $("#hero"),
    show
      ? `<div class="intro"><div><h1 style="margin-top:4px">${w("Välj tio.", 0)}<br>${w("Dubbla ditt förstalag.", 2)}<br><em>${w("Slå alla.", 6)}</em></h1>
   <div class="row"><button class="btn go" style="width:auto" data-tab="profile" data-authmode="in">Logga in</button><button class="btn" data-tab="profile" data-authmode="up">Skapa ett konto</button></div></div></div>`
      : "",
  );
}

function renderTicker() {}
