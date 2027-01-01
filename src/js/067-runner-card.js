/* ---- the runner's card on the map theme (MAP): a player card with a metal frame, the rating big up in the corner and the
   runner large and free of any circle. One card everywhere: the team, the points page, the start page, the profile and the big card.
   It says six things: the points (or the class rating), the class, the name, the price, points per week and the club.
   Sizes come from the card's own width (cqw). o: top (the points, else the class rating), sub (small lines under it),
   boost, tags, pv (show the photo being chosen) ---- */
/* no photo yet: an orienteer with a headlamp, its cable and a harness, in the card's own colours */
/* D classes: a ponytail with a split end behind the head, and on the head the hair combed back from a parting to its tie */
const PC_HAIR = [
  `<path class="c" d="M36 17C30 12 23 14 20 21c-4 10 1 19-.500 29C18.500 58 16 63 11.500 67c5 .500 9-1.500 12-5.500-.500 5-2.500 9-5.500 12 7-2 11.500-8.500 12.500-17C31.500 46 27 40 28.500 32c.700-4 3.500-6 7.500-6.500z"/><path class="h2" d="M31 17.500c-5 .500-8 4-8.500 9.500-.500 8 3 15 1.500 24-.500 3.500-1.500 6-3 8.500M29.500 22c-3.500 3-4.500 7-3.500 12 1.500 7 2.500 13 1 21-.500 3-1.500 5.500-2.500 7.500"/>`,
  `<path class="c" d="M50 7C37.500 6.500 30.500 15 31.800 29c.400 7 1.700 12.500 4.200 17.500.600-5-.800-9.500 1-15C43 29.500 47.500 25 50 18.500 52.500 25 57 29.500 63 31.500c1.800 5.500.400 10 1 15 2.500-5 3.800-10.500 4.200-17.500C69.500 15 62.500 6.500 50 7z"/><path class="h2" d="M50 9.500c-6.500.500-11.500 3.500-14.500 9M50 13c-5 1-8.500 3-11.500 6.500M50 9.500c6.500.500 11.500 3.500 14.500 9M50 13c5 1 8.500 3 11.500 6.500M33.800 31c.300 4 .800 7 1.600 10M66.200 31c-.300 4-.800 7-1.600 10"/><ellipse class="t" cx="33.500" cy="21.500" rx="2.200" ry="4.600" transform="rotate(14 33.500 21.500)"/>`,
];
const pcBust = (d, cls = "") =>
  `<svg class="pc-bust${cls}" viewBox="0 0 100 100" aria-hidden="true"><path class="a" d="M41 44v15c0 6-5 8-15 11C12 74 5 83 3 104h94C95 83 88 74 74 70 64 67 59 65 59 59V44z"/>${d ? PC_HAIR[0] : ""}<path class="b" d="M41 51c5 7 13 7 18 0v8c0 3 1 5 4 6.500-7 8-19 8-26 0 3-1.500 4-3.500 4-6.500z"/><path class="a" d="M50 10c-11 0-17 7.500-17 18.500C33 42 40.500 53 50 53s17-11 17-24.500C67 17.500 61 10 50 10z"/><path class="b" d="M50 10c11 0 17 7.500 17 18.500C67 42 59.500 53 50 53c5-5 8-13 8-23 0-8-3-15-8-20z"/><path class="c" d="M32.500 31C30 14 38 6 51 6c12 0 19 8 16.500 25-1.500-7-4-10-7.500-12-7 3-15 3-21 .500-3.500 2.500-5.500 6-6.500 11.500z"/><path class="b" d="M74 70c14 4 21 13 23 34H79c1-13-1-24-5-34z"/><path class="l" d="M35 67.500c6 11 24 11 30 0"/>${d ? PC_HAIR[1] : ""}<path class="s" d="M27 71c1 12 4 22 10 33M73 71c-1 12-4 22-10 33M32 90h36"/><path class="w" d="M67 25c7 5 7 18 4 29-2 7-4 11-3 17"/><path class="s" d="M32.800 27.500C37 22.500 43 20.500 50 20.500s13 2 17.200 7"/><circle class="g" cx="50" cy="21" r="13"/><rect class="h" x="41.500" y="14.500" width="17" height="13" rx="4"/><circle class="i" cx="50" cy="21" r="4.600"/></svg>`;
/* the metal behind the runner: smooth, with two faint straight cuts across it */
const PC_ART = `<svg class="pc-art" viewBox="0 0 100 143" preserveAspectRatio="none" aria-hidden="true"><path class="w" d="M-2 88 102 6v34L-2 122z"/><path class="w" d="M-2 130 102 48v7L-2 137z"/></svg>`;
function mapCard(i, o) {
  const ru = D.runners[i],
    s = E.stats(i, pr(), LIVE),
    last = surname(nameOf(i)),
    fit = last.length > 10 ? Math.max(0.52, 10 / last.length) : 1;
  /* the profile shows the photo that is being chosen on the card at once */
  const ph = (o.pv && phForm && phForm.i === i && phForm.url) || runnerPhoto(i);
  const top = String(o.top || classRating(i)),
    club = clubOf(i)
      .replace(/Orienteringsklubb(en)?$/i, "OK")
      .replace(/Orienteringsförening$/i, "OF");
  return `<span class="pc-bg">${PC_ART}</span>
    ${ph ? `<span class="pc-face ${/^data:image\/(webp|png)|\.(webp|png)$/.test(ph) ? "pc-cut" : "pc-photo"}"><img src="${esc(ph)}" alt=""></span>` : `<span class="pc-face">${pcBust(ru.k[0] === "D")}</span>`}
    <span class="pc-top"><b${top.length > 2 ? ` class="l"` : ""}>${top}${o.top ? "<i>p</i>" : ""}</b>${o.sub.map((x) => `<small>${x}</small>`).join("")}</span>
    ${o.tags ? `<span class="pc-tags">${o.tags}</span>` : ""}${o.boost ? `<span class="pc-boost">${BOLT}Boost</span>` : ""}
    <b class="pc-name" style="--fit:${fit.toFixed(2)}">${esc(last)}</b>
    <span class="pc-pv"><b>${fm(E.price(i, pr()))}</b>${s.weeks ? `<span><b>${fp(s.perWeek)}</b><i>p/vecka</i></span>` : "<span><b>0p</b></span>"}</span>
    <span class="pc-club" style="--fit:${Math.max(0.88, Math.min(1, 18 / club.length)).toFixed(2)}">${esc(club)}</span>`;
}

/* The class rating as it is shown. ru.s is how large a share of all women or men a runner beats, beginners included, so
   one in ten has 90 or more. On the map theme it is the runner's place in the own class instead: the best has 99, about
   one in fifty 90 or more, the middle 56 and the last 40. Equal runners are told apart by price. Only for show: points
   are counted with ru.s. */
let crMade = null;
function classRating(i) {
  if (!MAP) return D.runners[i].s;
  if (!crMade || crMade.of !== D.runners) {
    const by = {},
      last = D.prices[D.prices.length - 1] || [],
      val = (k) => D.runners[k].s + (last[k] || 0) / 1000;
    D.runners.forEach((r, k) => (by[r.k] = by[r.k] || []).push(k));
    crMade = { of: D.runners, v: [] };
    for (const ks of Object.values(by))
      ks.sort((a, b) => val(b) - val(a)).forEach((k, n) => (crMade.v[k] = Math.round(99 - 59 * (n / Math.max(1, ks.length - 1)) ** 0.45)));
  }
  return crMade.v[i];
}
