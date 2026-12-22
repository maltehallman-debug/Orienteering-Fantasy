/* ---- the runner's card on the map theme (MAP): a player card with a metal frame, cut facets, the rating big up in the corner and the
   runner large and free of any circle. One card everywhere: the team, the points page, the start page, the profile and the big card.
   Sizes come from the card's own width (cqw), a wide card shows more numbers (160-runner-cards.css).
   o: top (the big figure, else the class rating), sub (small lines under it), mult, hi (the multiplier is raised), boost,
   r (the week the price is from), tags, pv (show the photo being chosen) ---- */
const PC_KIND = ["", "DNF", "MP", "DSQ"];
/* no photo yet: an orienteer with a headlamp, its cable and a harness, in the card's own metal */
const PC_BUST = `<svg class="pc-bust" viewBox="0 0 100 100" aria-hidden="true"><path class="a" d="M41 44v15c0 6-5 8-15 11C12 74 5 83 3 104h94C95 83 88 74 74 70 64 67 59 65 59 59V44z"/><path class="b" d="M41 51c5 7 13 7 18 0v8c0 3 1 5 4 6.500-7 8-19 8-26 0 3-1.500 4-3.500 4-6.500z"/><path class="a" d="M50 10c-11 0-17 7.500-17 18.500C33 42 40.500 53 50 53s17-11 17-24.500C67 17.500 61 10 50 10z"/><path class="b" d="M50 10c11 0 17 7.500 17 18.500C67 42 59.500 53 50 53c5-5 8-13 8-23 0-8-3-15-8-20z"/><path class="c" d="M32.500 31C30 14 38 6 51 6c12 0 19 8 16.500 25-1.500-7-4-10-7.500-12-7 3-15 3-21 .500-3.500 2.500-5.500 6-6.500 11.500z"/><path class="b" d="M74 70c14 4 21 13 23 34H79c1-13-1-24-5-34z"/><path class="l" d="M35 67.500c6 11 24 11 30 0"/><path class="s" d="M27 71c1 12 4 22 10 33M73 71c-1 12-4 22-10 33M32 90h36"/><path class="w" d="M67 25c7 5 7 18 4 29-2 7-4 11-3 17"/><path class="s" d="M32.800 27.500C37 22.500 43 20.500 50 20.500s13 2 17.200 7"/><circle class="g" cx="50" cy="21" r="13"/><rect class="h" x="41.500" y="14.500" width="17" height="13" rx="4"/><circle class="i" cx="50" cy="21" r="4.600"/></svg>`;
/* the facets behind the runner: a few big cuts that catch the light differently */
const PC_ART = `<svg class="pc-art" viewBox="0 0 100 143" preserveAspectRatio="none" aria-hidden="true"><g class="w"><path d="M62 48 40-2h20z" opacity=".5"/><path d="M62 48 78-2h26v14z" opacity=".34"/><path d="M62 48 104 40v26z" opacity=".42"/><path d="M62 48-4 22V2z" opacity=".3"/><path d="M62 48-4 92V58z" opacity=".36"/><path d="M62 48 20 146h24z" opacity=".22"/></g><g class="k"><path d="M62 48 60-2h18z" opacity=".12"/><path d="M62 48 104 66v34z" opacity=".16"/><path d="M62 48-4 58V22z" opacity=".1"/><path d="M62 48-4 92v40z" opacity=".12"/><path d="M62 48 72 146h32v-30z" opacity=".12"/></g></svg>`;
function mapCard(i, o) {
  const ru = D.runners[i],
    r = o.r,
    s = E.stats(i, pr(), LIVE),
    price = E.price(i, r),
    dp = r > LIVE ? price - E.price(i, r - 1) : 0,
    lastRace = E.visible(i, pr(), LIVE).slice(-1)[0],
    wk = E.weeks(i, pr(), LIVE).filter((x) => x.races),
    last = surname(nameOf(i)),
    fit = last.length > 11 ? Math.max(0.58, 11 / last.length) : 1;
  /* the profile shows the photo that is being chosen on the card at once */
  const ph = (o.pv && phForm && phForm.i === i && phForm.url) || runnerPhoto(i);
  const top = String(o.top || ru.s);
  const st = (l, v) => `<span><b>${v}</b><i>${l}</i></span>`;
  return `<span class="pc-bg">${PC_ART}</span>
    ${ph ? `<span class="pc-face ${/^data:image\/(webp|png)|\.(webp|png)$/.test(ph) ? "pc-cut" : "pc-photo"}"><img src="${esc(ph)}" alt=""></span>` : `<span class="pc-face">${PC_BUST}</span>`}
    <span class="pc-top"><b${top.length > 2 ? ` class="l"` : ""}>${top}</b>${o.sub.map((x) => `<small>${x}</small>`).join("")}${o.mult ? `<small class="pc-x${o.hi ? " hi" : ""}">${o.mult}</small>` : ""}</span>
    ${o.tags ? `<span class="pc-tags">${o.tags}</span>` : ""}${o.boost ? `<span class="pc-boost">${BOLT}Boost</span>` : ""}
    <b class="pc-name" style="--fit:${fit.toFixed(2)}">${esc(last)}</b>
    <span class="pc-st">${st("Pris", (ru.p ? fm(price) : "–") + (dp ? `<u class="${dp > 0 ? "up" : "dn"}">${dp > 0 ? "▲" : "▼"}</u>` : ""))}${st("P / v", s.weeks ? fp(s.perWeek) : "–")}${st("Senast", lastRace ? (lastRace.kind ? PC_KIND[lastRace.kind] : "P" + lastRace.rank) : "–")}</span>
    <span class="pc-st pc-more">${st("Starter", s.starts)}${st("Form", s.weeks ? fp(s.form) : "–")}${st("Bäst", wk.length ? fp(Math.max(...wk.map((x) => x.pts))) : "–")}</span>
    <span class="pc-club">${esc(clubOf(i))}</span>`;
}
