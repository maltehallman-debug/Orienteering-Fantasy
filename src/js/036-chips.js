/* ---------- the chips ----------
   One per round, each once a season. A chip is a card of its own (look in 197-chip-cards.css): navy enamel in a gold
   frame with the outline of the runner cards, and an emblem cut in gold. */
/* the name, and what it does in as few words as a card has room for */
const CHIPINFO = {
  wc: ["Vägval", "Fria byten"],
  tc: ["Spurt", "Boosten ger ×3"],
  ax: ["Elitklass", "Förstalaget ×2 extra"],
  bb: ["Stafett", "Andralaget ×2"],
  yo: ["USM", "D16 och H16 ×2"],
};
/* the emblems, in two tones like cut metal (.d is the side in shade): the route that splits, the sprint, the star of the
   elite, the baton, the youth championship's medal */
const CHIPICON = {
  wc: '<path d="M24 45h-4.600V30.500L11 20l-4.700 4L5 5l18 2.600-4.700 4.300L24 19z"/><path class="d" d="M24 45h4.600V30.500L37 20l4.700 4L43 5 25 7.600l4.700 4.300L24 19z"/>',
  tc: '<path d="M30 2 9 27h13l4-8z"/><path class="d" d="M26 19h13L17 46l5-19z"/>',
  ax: [0, 1, 2, 3, 4]
    .map((k) => {
      const at = (deg, r) =>
        `${(24 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)} ${(25.5 - r * Math.cos((deg * Math.PI) / 180)).toFixed(1)}`;
      return `<path d="M24 25.500 ${at(k * 72 - 36, 9.4)} ${at(k * 72, 22)}z"/><path class="d" d="M24 25.500 ${at(k * 72, 22)} ${at(k * 72 + 36, 9.4)}z"/>`;
    })
    .join(""),
  bb: '<g transform="rotate(-45 24 24)"><path d="M3 18h30v6H0c0-4 1-6 3-6z"/><path class="d" d="M0 24h33v6H3c-2 0-3-2-3-6z"/><path d="M35.500 18H42v12h-6.500z"/><ellipse cx="42" cy="24" rx="3.600" ry="6"/><ellipse class="d" cx="42.300" cy="24" rx="2" ry="3.800"/></g><path d="M5 17 17 5l3 3L8 20z"/><path class="d" d="m28 40 12-12 3 3-12 12z"/>',
  yo: '<path d="M11 2h9l4 9-5.500 6.500z"/><path class="d" d="M37 2h-9l-9 15.500 9.500.500z"/><path fill-rule="evenodd" d="M24 16.500a14.700 14.700 0 1 0 0 29.400 14.700 14.700 0 0 0 0-29.400zM16 26.400l4.300-2.700h2.300v15h-3.300V27.800l-3.300 1.700zM32.400 23.700h-3.600l-3.600 6.900a5 5 0 1 0 4-1.900zM28.700 31.700a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/>',
};
const chipSvg = (c) => `<svg class="chi" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${CHIPICON[c] || ""}</svg>`;
const chipCard = (c) =>
  `<span class="cc"><span class="cc-bg"></span>${chipSvg(c)}<b>${CHIPINFO[c][0]}</b><span class="cc-t">${CHIPINFO[c][1]}</span></span>`;
/* the chosen card leaves the menu, turns once in the air and lands in the team page's chip tile. `r` is its place then */
function chipFly(c, r) {
  if (!r || RM || !document.body.animate) return;
  const g = document.createElement("div"),
    w = Math.min(190, innerWidth * 0.46);
  g.className = "cc-fly";
  g.setAttribute("aria-hidden", "true");
  g.style.width = w + "px";
  g.innerHTML = `<div class="cc-w">${chipCard(c)}</div>`;
  document.body.append(g);
  const at = (q) => `translate(${q.left + q.width / 2 - w / 2}px,${q.top + q.height / 2 - w / 1.4}px)`,
    mid = `translate(${innerWidth / 2 - w / 2}px,${innerHeight * 0.42 - w / 1.4}px)`,
    turn = " perspective(900px) rotateY(";
  g.animate(
    [
      { transform: at(r) + turn + `0deg) scale(${r.width / w})`, easing: "cubic-bezier(.3,.7,.2,1)" },
      { transform: mid + turn + "360deg) scale(1)", offset: 0.55 },
      { transform: mid + turn + "360deg) scale(1.02)" },
    ],
    { duration: 1050, fill: "forwards" },
  ).onfinish = () => {
    /* the tile is looked up now: the page may have been drawn again or scrolled meanwhile */
    const el = document.querySelector(".sd-chip .chi"),
      q = el && el.getBoundingClientRect(),
      seen = q && q.bottom > 0 && q.top < innerHeight;
    g.animate(
      [
        { transform: mid + turn + "360deg) scale(1.02)", opacity: 1 },
        { opacity: 1, offset: 0.7 },
        { transform: (seen ? at(q) : mid) + turn + `360deg) scale(${seen ? q.width / w : 0.8})`, opacity: 0 },
      ],
      { duration: seen ? 420 : 260, easing: "cubic-bezier(.6,0,.8,.4)", fill: "forwards" },
    ).onfinish = () => {
      g.remove();
      if (seen && el.isConnected) {
        const [x, y] = centerOf(el);
        burst(x, y);
      }
    };
  };
}
