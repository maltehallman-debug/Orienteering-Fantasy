/* ===================================================================================================================
   DEMO DESIGN PASS (only with ?demo=live). Everything here is off on the ordinary site:
     helgens karta    the home picture becomes a map of Sweden with the week's races and how many of your runners run them
     kortets baksida  a tap on a runner card turns it over: form, next race, price change, then the full profile
     poängen flyger   the live card's points fly up into the total; league tables replay the week into today's order
     teckningar       drawings that explain the rules (budget, three per club, price follows form)
     stämpeln         buying, selling and boosting answer with a punch and a note with the control flag
     scrollberättelse for visitors: a team is built step by step while they scroll
     app-känsla       rows give under the finger, loading shows grey rows in the right shape, sheets get a grabber
     levande data     the runner profile draws the year's price and shows where the runner sits between Brons and Guld
   =================================================================================================================== */
const DX = /[?&]demo=live/.test(location.search);
if (DX) document.documentElement.classList.add("dx");
/* the map theme (142-map-stage.js, css/site/150-map-stage.css): in the demo for now. `const MAP = true` gives it to the whole site */
const MAP = DX;
if (MAP) document.documentElement.classList.add("map");
/* Sweden, Natural Earth 1:50m, Mercator fitted to 200×440 (scale and offset kept to place the races) */
const DX_SWE = {
  d: "M120.9,373.5L119.7,374.1L119.0,376.1L118.0,376.4L117.1,377.1L116.7,383.2L118.4,385.5L117.5,385.8L116.6,386.5L116.0,387.5L115.4,389.7L113.0,391.0L112.1,391.9L110.8,393.9L110.1,396.9L108.8,398.1L107.2,398.4L108.1,396.0L109.3,394.0L108.2,392.7L107.5,390.5L106.6,388.9L107.3,387.1L107.0,384.1L107.1,381.2L108.1,379.6L109.2,378.4L111.0,375.6L113.0,373.6L115.7,372.7L116.9,373.5L117.4,371.7L118.3,371.3L119.1,371.7ZM83.5,415.2L82.7,416.6L82.0,416.5L81.6,414.7L81.5,410.1L81.7,407.9L85,399.6L86.4,398.9L88.4,393.8L88.9,391.6L89.8,389.5L90.3,387.7L90.8,386.9L91.7,387.3L92.1,387.6L91.1,388.7L91.2,390.1L91.2,390.7L88.7,396.7L88.0,400.6L87.1,401.5ZM7.9,339.7L9.1,343.4L10.2,343.8L11.7,342.9L12.7,340.3L13.3,336.3L13.9,332.5L13.2,328.4L12.3,324.8L12.2,323.7L14.5,320.7L15.2,318.2L15.9,315.8L16.8,315.0L18.0,314.8L19.4,314.4L21.2,312.8L22.8,310.6L24.1,308.7L24.5,304.8L24.5,302.8L25.0,301.4L25.5,298.5L25.1,295.7L23.4,291.4L21.5,285.2L21.2,281.9L22.1,281.3L23.8,280.7L27.0,280.6L27.3,280.2L27.6,278.7L28.3,276.7L29.1,275.2L29.6,273.1L29.8,271.2L28.0,268.4L25.6,265.4L24.1,264.5L21.2,262.0L19.2,259.9L20.3,251.9L21.2,245.9L21.4,244.5L21.4,242.2L18.6,232.5L18.7,230.3L19.0,228.3L18.7,224.9L18.5,221.9L19.0,221.0L20.1,219.3L19.0,216.7L18.9,216.5L16.9,209.9L20.0,203.3L19.4,199.9L21.4,197.3L24.7,191.6L26.6,188.4L27.0,187.9L28.5,186.4L31.4,184.7L34.6,183.9L36.0,183.9L41.5,185.1L45.7,185.9L46.3,185.1L47.2,183.2L48.4,180.6L48.4,177.6L48.1,173.3L47.4,170.7L44.4,169.0L41.1,166.7L45.2,159.3L48.0,154.1L51.5,146.3L52.6,143.0L53.4,141.7L54.4,129.5L55.1,126.1L55.6,124.3L55.6,122.4L55.3,119.3L54.3,112.1L59.8,111.2L61.6,110.8L63.3,109.9L66.5,107.7L68.1,105.7L67.2,99.0L69.2,96.7L74.0,88.6L79.2,80.9L81.6,77.9L81.9,76.4L82.1,74.1L81.0,70.4L79.8,68.1L77.5,63.8L78.5,60.8L80.2,60.2L82.4,59.0L84.1,56.3L84.3,56.0L87.2,45.6L92.9,40.4L95.2,37.5L98.7,39.6L103.8,42.9L106.2,38.1L106.9,36.3L107.7,33.6L107.4,29.0L107.2,23.0L107.5,20.6L109.6,19.5L110.7,19.2L116.4,21.7L117.9,21.7L120.6,22.0L123.6,23.1L129.9,26.0L132.6,27.2L134.1,27.5L135.3,26.1L138.0,22.6L134.0,20.0L136.6,17.4L138.0,14.7L139.2,11.5L139.6,7.6L139.4,5.6L138.6,4.1L136.2,0.6L141.7,0.1L143.6,0L147.6,2.3L147.8,2.8L147.8,4.0L148.0,5.3L151.9,8.5L153.0,10.1L155.4,12.7L156.0,14.0L158.2,15.6L159.8,17.3L161.7,18.7L163.8,20.9L166.7,22.6L169.2,23.2L175.4,26.1L176.4,27.0L178.2,29.1L180.0,31.4L181.2,36.2L183.3,36.4L183.8,38.1L185.5,40.9L188.0,43.3L187.9,44.1L186.0,46.4L185.7,49.5L185.9,53.4L186.5,56.5L186.4,57.5L186.0,58.6L185.4,60.3L185.2,61.8L185.3,62.5L185.4,62.9L186.5,62.9L188.3,63.2L189.3,63.9L190.0,67.5L189.8,68.2L188.2,69.8L187.8,71.1L187.7,73.0L188.0,75.0L188.5,77.4L189.7,79.8L191.4,82.4L192.4,84.5L192.9,86.0L193.1,87.0L192.4,88.3L191.7,90.9L191.6,93.8L191.3,95.8L189.9,98.4L188.9,99.3L188.6,100.7L188.4,103.0L188.8,105.8L188.9,107.6L189.2,109.0L189.6,109.9L191.9,111.5L193.2,114.6L194.0,117.2L195.5,123.8L191.7,124.6L188.7,123.0L187.3,123.8L184.7,123.9L181.8,124.5L180.8,125.8L180.1,126.3L177.4,124.5L174.8,121.5L173.0,123.8L171.8,124.2L170.7,122.1L169.8,121.8L169.2,122.5L168.8,124.3L168.1,125.8L167.9,126.7L167.8,130.4L167.6,131.3L165.2,130.8L165.3,131.8L165.8,132.2L166.1,132.9L165.2,133.7L162.7,133.5L162.5,134.4L163.2,135.8L162.6,136.9L162.1,137.4L159.2,138.2L157.5,138.0L157.0,138.7L156.9,139.7L157.2,140.7L157.9,141.2L158.2,141.8L158.1,143.1L157.5,143.3L155.7,141.0L155.2,141.1L155.6,142.4L156.6,143.7L157.2,145.1L157.7,146.6L157.6,147.9L155.4,151.8L153.5,154.3L152.0,156.5L151.2,158.9L152.2,160.1L153.3,161.8L154.1,165.1L154.9,168.0L156.8,170.7L156.4,172.3L156.0,173.6L152.9,176.3L149.4,180.4L145.7,190.8L144.4,192.2L141.1,193.9L139.9,195.7L137.5,197.7L133.2,199.4L131.2,201.8L130.4,204.2L129.4,204.4L128.4,203.4L127.2,202.7L127.0,204.3L127.1,205.5L125.0,203.8L124.0,205.4L123.3,208.0L120.3,211.6L117.1,211.0L116.7,211.6L117.6,212.1L117.7,212.6L117.1,212.9L116.2,212.9L114.9,213.6L114.0,213.5L113.6,215.2L112.9,217.3L111.1,218.2L110.1,218.3L109.7,219.5L112.5,219.7L112.3,220.7L112.2,221.6L111.9,222.7L108.7,224.2L108.2,225.4L107.6,226.1L106.2,226.1L106.2,225.4L106.4,224.7L104.4,224.7L103.7,223.0L103.3,223.4L103.5,224.8L104.1,226.2L104.7,228.3L104.2,229.7L103.7,230.3L104.1,230.9L105.2,231.4L105.6,232.2L104.3,232.9L102.6,235.3L100.9,235.4L99.9,236.9L98.8,236.9L97.9,235.9L96.4,235.1L96.0,236.6L95.9,237.7L96.7,240.6L98.2,242.9L99.7,243.9L98.7,244.5L97.9,245.9L97.0,250.5L96.4,252.3L95.9,255.3L96.2,258.0L96.5,259.3L97.2,261.0L95.3,260.8L93.3,259.8L93.6,261.9L92.3,264.4L92.5,266.5L92.8,268.0L92.4,270.3L93.0,271.1L93.3,272.5L92.8,273.5L93.0,274.4L93.1,277.5L93.5,282.4L93.4,283.4L94.5,287.6L94.2,289.2L94.1,291.0L95.7,292.8L97.1,292.8L98.5,292.8L99.1,293.2L99.7,294.5L100.1,296.0L101.3,295.9L103.2,294.6L104.4,294.3L105.3,296.7L107.5,299.8L108.8,301.2L111.0,301.9L113.3,304.3L112.9,307.3L113.9,308.3L116.6,309.5L117.6,311.1L118.1,312.4L118.8,313.5L119.7,316.9L119.3,318.9L118.2,319.7L115.6,321.9L114.5,323.5L113.6,324.5L111.0,326.7L110.0,327.1L109.1,328.2L108.3,328.7L107.5,328.4L104.6,330.5L104.8,331.4L107.0,331.7L108.2,331.3L109.1,330.3L110.0,330.0L110.9,330.2L111.8,329.4L112.6,329.1L113.3,329.5L114.2,331.4L112.4,332.4L111.2,332.5L110.6,335.7L109.8,337.0L109.3,337.7L106.5,339.0L104.7,340.7L102.6,342.1L101.6,341.8L100.2,343.2L97.1,344.8L95.5,347.1L91.9,349.0L90.1,350.6L85.1,350.7L80.3,350.3L78.8,351.1L80.3,351.3L81.4,352.1L82.7,351.8L85.7,352.2L87.3,352.6L89.3,355.2L87.8,356.1L85.3,356.8L86.2,360.5L87.0,363.0L86.0,364.5L85.9,371.2L84.5,371.3L83.8,374.1L84.3,375.5L84.3,378.8L84.6,380.8L85.3,382.7L85,384.6L82.7,389.1L82.7,391.2L83.2,392.5L83.5,394.4L82.4,398.2L81.7,401.5L80.8,404.1L78.9,407.3L77.9,409.7L75.6,417.0L74.5,418.5L73.2,419.6L71.6,418.6L70.2,418.0L68.5,418.1L65.8,418.9L61.7,418.4L57.8,418.6L56.8,419.4L57.4,422.0L55.9,422.4L54.5,421.6L53.3,422.5L52.2,423.5L50.1,425.9L49.4,427.3L49.3,430.0L50.3,432.4L51.3,435.2L48.9,438.6L47.5,438.7L43.5,437.8L36.3,440L29.9,438.2L30.7,436.4L30.7,435.1L31.0,433.1L31.2,430.9L31.2,429.5L30.7,428.0L29.2,426.0L25.6,419.3L24.6,416.4L23.8,415.2L24.4,415.2L27.3,416.7L28.0,416.5L28.7,415.9L27.8,413.8L27.1,412.8L26.5,411.3L28.3,410.9L29.5,411.0L30.4,409.3L29.9,406.6L28.5,405.7L27.4,405.4L25.3,401.0L23.1,398.8L19.1,390.2L17.7,384.2L16.3,384.7L15.7,382.1L15.2,379.6L15.1,377.8L13.0,376.7L12.9,375.4L12.5,369.7L10.3,368.9L8.8,365.6L8.5,359.4L7.1,358.3L5.9,358.7L5.9,357.1L6.2,355.6L5.5,349.9L5.3,344.6L4.7,343.0L4.4,341.1L4.6,339.5L5.1,338.5L6.5,338.3ZM122.1,371.1L121.8,372.8L121.0,372.7L120.3,371.4L121.8,369.4L123.9,369.5L124.6,370.0ZM111.2,339.9L110.6,340.2L110.2,340.1L110.6,338.8L110.9,338.3L111.9,337.7L112.2,337.8ZM113.8,327.3L113.5,328.2L113.1,327.1L113.3,326.8L113.5,325.7L114.2,325.1L115.3,325.4L115.3,325.7L114.3,326.7Z",
  s: 842.0678,
  t: [-159.414, 1420.852],
};
const dxXY = (lon, lat) => {
  const r = Math.PI / 180;
  return [DX_SWE.s * lon * r + DX_SWE.t[0], DX_SWE.t[1] - DX_SWE.s * Math.log(Math.tan(Math.PI / 4 + (lat * r) / 2))];
};
/* where the races are held: the organising club's home (checked race by race; a race not listed gets no pin) */
const DX_PLACES = [
  [/^o-event\b/i, "Borås", 12.94, 57.72],
  [/^novembertävlingarna/i, "Tullinge", 17.9, 59.2],
  [/^stockholm indoor cup/i, "Stockholm", 18.07, 59.33],
];
const dxPlace = (n) => {
  for (const p of DX_PLACES) if (p[0].test(n)) return p;
  return null;
};
function dxRound() {
  let x = -1;
  for (let q = LIVE; q < E.R; q++) if (hasStarted(q) && !isFinal(q) && !D.rounds[q].skip) x = q;
  return x >= 0 ? x : R();
}
/* the arrow after "Veckokalender": in the map theme it nudges */
const goAr = () => (MAP ? `<i class="go-ar" aria-hidden="true">→</i>` : "→");
/* a competition's own name, without its stages: "O-event, dag 1 - Sprint by Night" is O-event */
const dxBase = (n) =>
  n
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/(,\s| - |\s+(etapp|dag|e)\s*\d).*$/i, "")
    .trim() || n;
/* the week's competitions as controls, however many there are: one for each competition (all its stages, and others in the
   same place, together), from the westernmost to the easternmost. `q` is where it stands in the view, which zooms so that
   all of them fit; controls too close to each other are moved apart a little. If the place of any of them is not known the
   week is an ordinary course, in the order they are run, without the map of Sweden. At most DX_MAX, the biggest ones */
const DX_MAX = 6;
/* places this close (km) are one control, named after the biggest town there (this list, biggest first) or, away from
   those, after the biggest competition */
const DX_NEAR = 30;
const DX_TOWNS = [
  ["Stockholm", 18.07, 59.33],
  ["Göteborg", 11.97, 57.71],
  ["Malmö", 13.0, 55.6],
  ["Uppsala", 17.64, 59.86],
  ["Linköping", 15.62, 58.41],
  ["Örebro", 15.21, 59.27],
  ["Västerås", 16.55, 59.61],
  ["Helsingborg", 12.7, 56.05],
  ["Norrköping", 16.19, 58.59],
  ["Jönköping", 14.16, 57.78],
  ["Umeå", 20.26, 63.83],
  ["Borås", 12.94, 57.72],
  ["Sundsvall", 17.31, 62.39],
  ["Gävle", 17.14, 60.67],
  ["Växjö", 14.81, 56.88],
  ["Karlstad", 13.5, 59.38],
  ["Luleå", 22.15, 65.58],
];
const dxKm = (a, b) => Math.hypot((a[0] - b[0]) * 111.3 * Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180), (a[1] - b[1]) * 111.3);
let dxCourseMemo = null;
function dxCourse() {
  const all = comps(dxRound()),
    key = all.map((c) => c.n + c.date).join("|");
  if (dxCourseMemo && dxCourseMemo.key === key) return dxCourseMemo;
  const m = new Map();
  all.forEach((c) => {
    const p = dxPlace(c.n),
      id = p ? p[1] : dxBase(c.n),
      o = m.get(id) || { id, ll: p && [p[2], p[3]], ids: [id], races: [], size: 0 };
    o.races.push(c);
    o.size = Math.max(o.size, (c.big || 0) * 1e4 + (c.sz || 0));
    m.set(id, o);
  });
  let L = [];
  [...m.values()]
    .sort((a, b) => b.size - a.size)
    .forEach((o) => {
      const g = o.ll && L.find((q) => q.ll && dxKm(q.ll, o.ll) < DX_NEAR);
      if (!g) return L.push(o);
      g.ids.push(...o.ids);
      g.races = all.filter((c) => g.races.includes(c) || o.races.includes(c));
      const t = DX_TOWNS.find((q) => dxKm([q[1], q[2]], g.ll) < DX_NEAR && dxKm([q[1], q[2]], o.ll) < DX_NEAR);
      if (t) [g.id, g.ll] = [t[0], [t[1], t[2]]];
    });
  L.sort((a, b) => all.indexOf(a.races[0]) - all.indexOf(b.races[0]));
  L.forEach((o) => (o.at = o.ll && dxXY(...o.ll)));
  if (L.length > DX_MAX) {
    const keep = [...L].sort((a, b) => b.size - a.size).slice(0, DX_MAX);
    L = L.filter((o) => keep.includes(o));
  }
  const sweden = L.length > 0 && L.every((o) => o.at);
  let W = 232,
    H = 178,
    x0 = 0,
    y0 = 0;
  if (sweden) {
    L.sort((a, b) => a.at[0] - b.at[0]);
    const xs = L.map((o) => o.at[0]),
      ys = L.map((o) => o.at[1]),
      dx = Math.max(...xs) - Math.min(...xs),
      dy = Math.max(...ys) - Math.min(...ys);
    if (L.length > 1) W = Math.max(130, dx / 0.56, dy / 0.3);
    if (L.length === 2) W = Math.max(W, 232);
    H = W * 0.767;
    L.forEach((o) => (o.q = [...o.at]));
    /* apart, but never past each other: the one further east stays further to the right */
    for (let n = 0; n < 80; n++)
      L.forEach((a, i) =>
        L.slice(i + 1).forEach((b) => {
          const gap = W * 0.05 - (b.q[0] - a.q[0]);
          if (gap > 0) {
            a.q[0] -= gap / 2;
            b.q[0] += gap / 2;
          }
          const x = b.q[0] - a.q[0],
            y = b.q[1] - a.q[1] || 0.01,
            d = Math.hypot(x, y),
            f = (W * 0.16 - d) / d / 2;
          if (f <= 0) return;
          a.q = [a.q[0] - x * f, a.q[1] - y * f];
          b.q = [b.q[0] + x * f, b.q[1] + y * f];
        }),
      );
    const mid = (k) => (Math.min(...L.map((o) => o.q[k])) + Math.max(...L.map((o) => o.q[k]))) / 2;
    x0 = mid(0) - W / 2 + W * 0.04;
    y0 = mid(1) - H / 2;
  } else {
    const n = L.length,
      gap = Math.min(70, 172 / Math.max(1, n - 1));
    L.forEach((o, k) => (o.q = [W / 2 + (k - (n - 1) / 2) * gap, H * 0.5 + (n > 1 ? (k % 2 ? -1 : 1) * (n > 3 ? 24 : 14) : 0)]));
  }
  return (dxCourseMemo = { key, L, sweden, W, H, x0, y0 });
}
const dxStops = () => dxCourse().L;
function dxMap(cls) {
  const x = dxRound(),
    { L: ps, sweden, W, H, x0, y0 } = dxCourse();
  if (!ps.length) return "";
  /* the course is drawn by the map stage (142-map-stage.js), as on every page; at the top of the page the land is too, so
     only the places to press are left here. The card beside the squad has its own land */
  const pins = ps
    .map(
      (p, k) =>
        `<circle class="dxm-pin" role="button" tabindex="0" data-dxplace="${esc(p.id)}" aria-label="Kontroll ${k + 1}, ${esc(p.id)}: visa tävlingen" cx="${p.q[0].toFixed(1)}" cy="${p.q[1].toFixed(1)}" r="${(W * 0.073).toFixed(1)}"/>`,
    )
    .join("");
  const vb = `viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}" preserveAspectRatio="xMidYMid slice"`;
  return `<div class="${cls} dx-lmap"><span class="dxm-k">${hasStarted(x) ? "Helgens lopp" : "Veckans lopp"}</span>
   ${cls === "dxm-card" && sweden ? `<svg class="dxm-bg" ${vb} aria-hidden="true"><path class="dxm-land" d="${DX_SWE.d}"/></svg>` : ""}<svg ${vb} role="group" aria-label="Karta över ${hasStarted(x) ? "helgens" : "veckans"} lopp">${pins}</svg>${cls === "dxm-card" ? `<canvas class="dxm-c" aria-hidden="true"></canvas>` : ""}</div>`;
}
/* a place on the map opens its competition: the stages, when they run, and how your runners did there */
function dxPlaceSheet(name) {
  const x = dxRound(),
    p = dxStops().find((q) => q.id === name);
  if (!p) return;
  const st = p.races,
    here = (n) => p.ids.includes(p.at ? (dxPlace(n) || [])[1] : dxBase(compName(n))),
    many = new Set(st.map((c) => dxBase(c.n))).size > 1; /* several competitions at one control */
  const base = many ? name : dxBase(st[0].n),
    part = (n) => {
      if (many) return n;
      const t = n.slice(base.length).replace(/^[,\s-]+/, "");
      return t ? t.charAt(0).toUpperCase() + t.slice(1) : n;
    };
  const day = (d) => {
    const n = dayName(d);
    return n.charAt(0).toUpperCase() + n.slice(1);
  };
  const sq = (picks[x] && picks[x].squad) || plan.squad || [],
    evs = D.rounds[x].ev.filter((e) => here(D.events[e].name));
  const mine = sq
    .map((i) => {
      const runs = E.hist[i].filter((h) => evs.includes(h.ev)),
        ent = entOf(i, x).filter((u) => here(u.name) && !runs.some((h) => D.events[h.ev].date === u.date));
      return { i, runs, ent, pts: runs.reduce((a, h) => a + h.pts, 0) };
    })
    .filter((m) => m.runs.length || m.ent.length)
    .sort((a, b) => b.pts - a.pts);
  const tmr = new Date(Date.parse(TODAY + "T12:00:00Z") + 864e5).toISOString().slice(0, 10),
    when = (d) => (d < TODAY ? "Klar" : d === TODAY ? "Idag" : d === tmr ? "Imorgon" : "");
  showSheet(
    "dxplace",
    base,
    `<div class="dxp-hd"><span class="eyebrow">${p.at && !many ? esc(name) + " · " : ""}${hasStarted(x) ? "helgens lopp" : "veckans lopp"}</span><h2>${esc(base)}</h2><div class="sub">${esc(dshort(st[0].date))}${st.length > 1 ? " – " + esc(dshort(st[st.length - 1].date)) : ""} · ${st.length} ${st.length > 1 && !many ? "etapper" : "lopp"}</div></div>
   <ol class="dxp-st">${st.map((c, k) => `<li style="--k:${k}" class="${c.date < TODAY ? "done" : c.date === TODAY ? "now" : ""}"><i aria-hidden="true">${k + 1}</i><span><b>${esc(part(c.n))}</b><small>${esc(day(c.date))} ${esc(dshort(c.date))}${c.tier > 1 ? " · ×" + c.tier : ""}</small></span>${when(c.date) ? `<em>${when(c.date)}</em>` : ""}</li>`).join("")}</ol>
   ${sq.length ? `<h3 class="dxp-h">Dina löpare här</h3>${mine.length ? `<div class="dxp-my">${mine.map((m, k) => `<button class="dxp-r" style="--k:${k + st.length}" data-prof="${m.i}">${avatar(m.i, "sm")}<span><b>${esc(nameOf(m.i))}</b><small>${m.runs.length ? m.runs.length + (m.runs.length > 1 ? " lopp" : " lopp") + " klara" : ""}${m.runs.length && m.ent.length ? " · " : ""}${m.ent.length ? m.ent.length + " kvar" : ""}</small></span><em class="${m.pts < 0 ? "neg" : ""}">${m.runs.length ? sg(m.pts) + "<small>p</small>" : "Anmäld"}</em></button>`).join("")}</div>` : `<p class="note">Inga av dina löpare springer här.</p>`}` : ""}
   <button class="btn quiet dxp-wk" data-week="${x}">Hela veckokalendern →</button>`,
  );
}
if (DX) {
  const go = (e) => {
    const g = e.target.closest && e.target.closest("[data-dxplace]");
    if (!g) return false;
    e.preventDefault();
    e.stopPropagation();
    dxPlaceSheet(g.dataset.dxplace);
    return true;
  };
  document.addEventListener("click", go, true);
  /* a tap anywhere on a runner's row in the live list counts as a tap on the name */
  document.addEventListener("click", (e) => {
    const r = e.target.closest && !e.target.closest("button,a") && e.target.closest(".lv2 .lv-row"),
      b = r && r.querySelector("[data-prof]");
    if (b) b.click();
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest("[data-dxplace]")) go(e);
    },
    true,
  );
}
/* the live total and each runner's points count up together, once */
function dxFly() {
  if (liveCounted) return;
  const tot = document.querySelector(".lv2 .lc-tot");
  if (!tot) return;
  liveCounted = true;
  const to = +tot.dataset.livetot || 0,
    n = () => document.querySelector(".lv2 .lc-tot .lc-n");
  if (RM || to <= 0) {
    if (n()) n().textContent = to;
    return;
  }
  const rows = [...document.querySelectorAll(".lv2 .lv-row .lv-p")]
    .map((p) => {
      const t = p.firstChild && p.firstChild.nodeType === 3 ? p.firstChild : null,
        m = t && t.textContent.match(/^([+−-]?)(\d+)(.*)$/);
      return m ? { t, pre: m[1], v: +m[2], suf: m[3] } : null;
    })
    .filter(Boolean);
  const t0 = performance.now() + 150,
    dur = 1500;
  const step = (now) => {
    const q = Math.max(0, Math.min(1, (now - t0) / dur));
    const e = 1 - Math.pow(1 - q, 4),
      el = n();
    if (el) el.textContent = Math.round(to * e);
    rows.forEach((r, k) => {
      const qk = Math.max(0, Math.min(1, (now - t0 - k * 60) / (dur - 300))),
        ek = 1 - Math.pow(1 - qk, 4);
      if (r.t.isConnected) r.t.textContent = r.pre + Math.round(r.v * ek) + r.suf;
    });
    if (q < 1 || (rows.length && now - t0 - (rows.length - 1) * 60 < dur - 300)) requestAnimationFrame(step);
  };
  if (n()) n().textContent = 0;
  rows.forEach((r) => (r.t.textContent = r.pre + "0" + r.suf));
  requestAnimationFrame(step);
}
/* a league table replays the week once: it starts in the order before this week's points and glides into today's */
const dxReplayed = new Map(),
  DX_RP = 1500,
  DX_HOLD = 300; /* the glide, and the pause on last week's order before it */
function dxReplay() {
  document.querySelectorAll("#view .lgl:not(.bywk)").forEach((tb, ti) => {
    const rows = [...tb.querySelectorAll(":scope>.lgl-r")];
    if (rows.length < 3 || rows[0].children.length < 4) return;
    const key = tab + "|" + (lgOpen || "") + "|" + ti + "|" + rows.length;
    const now = performance.now();
    /* a redraw in the middle picks the replay up where it was; the page change must not cut it short (see settlePage) */
    if (rows[0]._dxr === key) return;
    if (!dxReplayed.has(key)) dxReplayed.set(key, now);
    const gone = now - dxReplayed.get(key);
    if (gone > DX_HOLD + DX_RP) return;
    rows.forEach((r) => (r._dxr = key));
    const num = (s) => parseFloat(String(s).replace(/\s/g, "").replace(",", ".")) || 0;
    const data = rows.map((r, k) => {
      const c = r.children,
        w = num(c[2].textContent),
        t = num(c[3].textContent);
      return { r, k, w, t, p: t - w, name: (r.querySelector(".nmt") || r).textContent };
    });
    if (!data.some((x) => x.w)) return;
    const prev = data.slice().sort((a, b) => b.p - a.p || a.name.localeCompare(b.name, "sv"));
    const h = rows[1].offsetTop - rows[0].offsetTop;
    if (!h || RM) return;
    const delay = DX_HOLD - gone;
    const ease = "cubic-bezier(.45,.05,.2,1)";
    data.forEach((x) => {
      const pi = prev.indexOf(x),
        b = x.r.children[3].querySelector("b") || x.r.children[3],
        fin = b.textContent;
      if (pi !== x.k)
        x.r.animate(
          [
            { transform: `translateY(${(pi - x.k) * h}px)`, position: "relative", zIndex: x.r.classList.contains("in") ? 2 : 1 },
            { transform: "none", position: "relative", zIndex: 1 },
          ],
          { id: "dxM-replay", duration: DX_RP, delay, easing: ease, fill: "backwards" },
        );
      const p0 = Math.round(x.p),
        p1 = Math.round(x.t),
        t0 = performance.now() + delay;
      b.textContent = p0 + "p";
      const cnt = (t) => {
        if (!b.isConnected) return;
        const u = Math.max(0, Math.min(1, (t - t0) / DX_RP)),
          e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        b.textContent = u >= 1 ? fin : Math.round(p0 + (p1 - p0) * e) + "p";
        if (u < 1) requestAnimationFrame(cnt);
      };
      requestAnimationFrame(cnt);
    });
  });
}
/* drawings that explain the rules, in the site's navy and yellow */
const DX_ILL = {
  bank: `<svg class="dx-ill i-bank" viewBox="0 0 160 110" aria-hidden="true"><rect x="34" y="58" width="92" height="40" rx="9" fill="#003c68"/><rect x="34" y="50" width="92" height="16" rx="7" fill="#0b4f86"/><text x="80" y="86" text-anchor="middle" fill="#ffe74d" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="21">€10 000</text>${[
    [60, 32],
    [80, 24],
    [100, 32],
  ]
    .map(
      ([x, y], k) =>
        `<g class="coin" style="--k:${k}"><circle cx="${x}" cy="${y}" r="12" fill="#ffe74d" stroke="#d6b400" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#003c68">€</text></g>`,
    )
    .join("")}</svg>`,
  club: `<svg class="dx-ill i-club" viewBox="0 0 160 110" aria-hidden="true">${[0, 1, 2].map((k) => `<g class="shirt" style="--k:${k}"><path transform="translate(${14 + k * 34},32)" d="M6 4l8-4h8l8 4 6 10-8 4v26H8V18L0 14z" fill="#003c68"/><text x="${32 + k * 34}" y="64" text-anchor="middle" fill="#ffe74d" font-size="11" font-weight="800">${k + 1}</text></g>`).join("")}<g class="no"><path transform="translate(116,32)" d="M6 4l8-4h8l8 4 6 10-8 4v26H8V18L0 14z" fill="#9fb3c6"/><circle cx="134" cy="54" r="17" fill="none" stroke="#d93a2b" stroke-width="3.5"/><path d="M122 66l24-24" stroke="#d93a2b" stroke-width="3.5"/></g></svg>`,
  form: `<svg class="dx-ill i-form" viewBox="0 0 160 110" aria-hidden="true"><path d="M16 94H146" stroke="#c6d6e5" stroke-width="2"/><path class="ln" d="M20 86L50 76 74 80 102 52 134 34" pathLength="1" fill="none" stroke="#003c68" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle class="dt" cx="134" cy="34" r="6" fill="#ffe74d" stroke="#003c68" stroke-width="2.5"/><g class="tag"><rect x="92" y="8" width="54" height="20" rx="6" fill="#ffe74d"/><text x="119" y="22" text-anchor="middle" font-size="11.5" font-weight="800" fill="#003c68">▲ €40</text></g></svg>`,
  teams: `<svg class="dx-ill i-teams" viewBox="0 0 160 84" aria-hidden="true">${[
    [8, "#003c68", 0],
    [48, "#cfe0ef", 4],
  ]
    .map(([y, c, o]) =>
      [0, 1, 2, 3, 4]
        .map((k) => {
          const x = 17 + k * 27;
          return `<path class="st" style="--k:${k + o}" d="M${x} ${y + 4}l9-4 9 4v15l-9 6-9-6z" fill="${c}"/>`;
        })
        .join(""),
    )
    .join("")}</svg>`,
  boost: `<svg class="dx-ill i-boost" viewBox="0 0 160 84" aria-hidden="true"><circle cx="36" cy="42" r="22" fill="#e9f0f6"/><text x="36" y="50" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="24" fill="#003c68">28</text><path class="ln" d="M64 42H88" pathLength="1" fill="none" stroke="#003c68" stroke-width="3" stroke-linecap="round"/><path d="M82 35l7 7-7 7" fill="none" stroke="#003c68" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="122" cy="42" r="28" fill="#ffe74d"/><text x="122" y="52" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="31" fill="#003c68">56</text></svg>`,
  entries: `<svg class="dx-ill i-ent" viewBox="0 0 160 84" aria-hidden="true">${[
    [1, 62],
    [1, 48],
    [0, 56],
  ]
    .map(
      ([on, w], k) =>
        `<g><circle cx="24" cy="${16 + k * 26}" r="9" fill="#cfe0ef"/><rect x="42" y="${12 + k * 26}" width="${w}" height="8" rx="4" fill="${on ? "#003c68" : "#cfe0ef"}"/><circle cx="136" cy="${16 + k * 26}" r="9" fill="${on ? "#1f9d55" : "#eef3f8"}"/>${on ? `<path d="M131.5 ${16 + k * 26}l3.2 3.2 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` : ""}</g>`,
    )
    .join("")}</svg>`,
  podium: `<svg class="dx-ill i-pod" viewBox="0 0 160 110" aria-hidden="true"><rect class="st" style="--k:1" x="22" y="58" width="38" height="40" rx="4" fill="#cfe0ef"/><rect class="st" style="--k:0" x="61" y="40" width="38" height="58" rx="4" fill="#003c68"/><rect class="st" style="--k:2" x="100" y="68" width="38" height="30" rx="4" fill="#cfe0ef"/><text x="41" y="82" text-anchor="middle" font-weight="800" font-size="16" fill="#003c68">2</text><text x="80" y="76" text-anchor="middle" font-weight="800" font-size="18" fill="#ffe74d">1</text><text x="119" y="88" text-anchor="middle" font-weight="800" font-size="15" fill="#003c68">3</text><path class="cup" d="M70 14h20v8a10 10 0 0 1-20 0zM80 32v4M74 36h12" fill="#ffe74d" stroke="#003c68" stroke-width="2.4" stroke-linejoin="round"/></svg>`,
};
function dxRulesArt() {
  return `<div class="dx-rart">${[
    ["bank", `Tio löpare för ${fm(D.budget)}`, "Dyra stjärnor eller många fynd. Du väljer."],
    ["club", `Högst ${D.clubMax} per klubb`, "Laget ska spegla hela Sverige, inte en klubb."],
    ["form", "Formen styr priset", "Springer löparen bra stiger priset varje vecka."],
  ]
    .map(([k, h, p]) => `<div class="hm-card dx-art">${DX_ILL[k]}<b>${h}</b><span>${p}</span></div>`)
    .join("")}</div>`;
}
/* the punch: buying, selling and boosting answer with a note carrying the control flag */
let dxToastT = 0;
function dxToast(msg) {
  let el = document.getElementById("dxToast");
  if (!el) {
    el = document.createElement("div");
    el.id = "dxToast";
    el.className = "dx-toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg><span class="sr">${msg}</span>`;
  el.classList.remove("on");
  void el.offsetWidth;
  el.classList.add("on");
  clearTimeout(dxToastT);
  dxToastT = setTimeout(() => el.classList.remove("on"), 1300);
}
if (DX) {
  document.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest && e.target.closest("[data-add],[data-sell],[data-boost]");
      if (!b || b.disabled) return;
      const d = b.dataset,
        i = +(d.add ?? d.sell ?? d.boost),
        had = plan.squad.includes(i),
        cap = plan.captain;
      setTimeout(() => {
        const nm = esc(surname(nameOf(i)));
        if (d.add !== undefined && !had && plan.squad.includes(i)) dxToast(`${nm} köpt`);
        else if (d.sell !== undefined && had && !plan.squad.includes(i)) dxToast(`${nm} såld`);
        else if (d.boost !== undefined && cap !== i && plan.captain === i) dxToast(`${nm} boostad`);
      }, 0);
    },
    true,
  );
}
/* the runner's price over the year, drawn in, and where it sits between Brons, Silver and Guld */
function dxPrice(i) {
  const r = pr(),
    pts = [];
  for (let q = 0; q <= r; q++) {
    const p = E.price(i, q);
    if (p > 0) pts.push([q, p]);
  }
  if (pts.length < 2) return "";
  const t = D.tiers || [140, 60],
    p = E.price(i, r),
    lo = Math.min(...pts.map((x) => x[1])),
    hi = Math.max(...pts.map((x) => x[1])),
    pad = Math.max(10, (hi - lo) * 0.15),
    a = lo - pad,
    b = hi + pad;
  const W = 320,
    H = 96,
    X = (k) => (4 + (k / (pts.length - 1)) * (W - 8)).toFixed(1),
    Y = (v) => (H - 6 - ((v - a) / (b - a)) * (H - 14)).toFixed(1);
  const d = pts.map(([q, v], k) => (k ? "L" : "M") + X(k) + "," + Y(v)).join(""),
    top = Math.max(t[0] * 1.45, p * 1.08),
    at = (v) => Math.min(100, (v / top) * 100).toFixed(1);
  const next = p < t[1] ? ["Silver", t[1] - p] : p < t[0] ? ["Guld", t[0] - p] : null;
  return `<div class="hm-card rp-c dx-price"><h3>Pris i år</h3><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Priset från ${fm(pts[0][1])} till ${fm(p)}"><path class="ar" d="${d}L${X(pts.length - 1)},${H}L${X(0)},${H}Z"/><path class="ln" d="${d}"/></svg>
   <div class="dxp-lim"><span>Säsongsstart ${fm(pts[0][1])}</span><span>Nu ${fm(p)}</span></div>
   <h3 style="margin-top:14px">Nivå</h3><div class="dxp-m" style="--b:${at(t[1])}%;--s:${at(t[0])}%"><i style="--p:${at(p)}%"></i></div>
   <div class="dxp-t"><span>Brons</span><span style="left:${at(t[1])}%">Silver ${fm(t[1])}</span><span style="left:${at(t[0])}%">Guld ${fm(t[0])}</span></div>
   ${next ? `<p class="note" style="margin:8px 0 0">${fm(next[1])} kvar till ${next[0]}.</p>` : `<p class="note" style="margin:8px 0 0">Högsta nivån.</p>`}</div>`;
}
const dxSkel = (n) => `<div class="dx-skel" aria-label="Laddar">${"<i></i>".repeat(n)}</div>`;
/* when the list changes (a search, a filter, a new order) the rows on screen settle in one after another; scrolling
   draws rows without any of this */
let dxMk = "";
function dxRowsIn() {
  const t = document.getElementById("mrows");
  if (!t) return;
  const rows = [...t.querySelectorAll("tr[data-v]")],
    key = rows
      .slice(0, 10)
      .map((r) => r.dataset.v)
      .join();
  if (key === dxMk) return;
  const first = !dxMk;
  dxMk = key;
  if (first || RM) return;
  let k = 0;
  rows.forEach((r) => {
    const b = r.getBoundingClientRect();
    if (b.bottom < 0 || b.top > innerHeight || k > 11) return;
    r.animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 280, delay: k++ * 24, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" },
    );
  });
}
function dxAfter() {
  dxRowsIn();
  dxReplay();
}
/* typography for the long texts: a real multiplication sign and minus, and spaced thousands */
function dxTypo(h) {
  return h
    .split(/(<[^>]*>)/)
    .map((t) =>
      t[0] === "<"
        ? t
        : t
            .replace(/(^|[\s(])x(\d)/g, "$1×$2")
            .replace(/(^|\s)-(\d)/g, "$1−$2")
            .replace(new RegExp("\\b" + D.events.length + "\\b", "g"), D.events.length.toLocaleString("sv-SE"))
            .replace("lopp i datan", "lopp vi räknar på"),
    )
    .join("");
}
/* the round in full: what every runner scored, times what, and what it became */
const dxOrd = (n) => n + ((n % 10 === 1 || n % 10 === 2) && n % 100 !== 11 && n % 100 !== 12 ? ":a" : ":e");
function dxSum(L) {
  const r = L.round,
    evs = new Set(D.rounds[r].ev);
  const rows = L.squad.map((i, k) => {
    const m = multOf(i, L.squad, L.chip, L.capLive),
      runs = E.hist[i].filter((h) => evs.has(h.ev));
    return { i, k, m, b: i === L.capLive, runs, p: E.pts[r][i] };
  });
  const li = (x) =>
    `<button type="button" class="dxr" data-prof="${x.i}">${avatar(x.i, "sm")}<span class="w"><b>${esc(nameOf(x.i))}${x.b ? `<i class="h2h-b" aria-label="boostad">${BOLT}</i>` : ""}</b><small>${x.runs.length ? x.runs.map((h) => (h.rank ? dxOrd(h.rank) : "ej godkänd")).join(" · ") : "Inget lopp"}</small></span><span class="q">${x.runs.length ? `${fp(x.p).replace("-", "−")} × ${x.m}` : ""}</span><em class="${x.p < 0 ? "neg" : ""}">${x.runs.length ? fp(x.p * x.m).replace("-", "−") : "–"}</em></button>`;
  const sum = (l) => l.reduce((a, x) => a + x.p * x.m, 0),
    A = rows.slice(0, AS),
    B = rows.slice(AS),
    off = L.total - sum(rows);
  const grp = (t, l) => `<div class="dxr-g"><span>${t}</span><b>${fp(sum(l))}p</b></div>${l.map(li).join("")}`;
  return `<section class="card dx-sum"><h3>Löpare för löpare</h3>${grp("A-lag", A)}${grp("B-lag", B)}${Math.round(off / 10) ? `<div class="dxr-g"><span>Avdrag för byten</span><b>${fp(off).replace("-", "−")}p</b></div>` : ""}<div class="dxr-t"><span>Totalt</span><b>${fp(L.total)}<small>p</small></b></div></section>`;
}
/* the coming rounds stand as empty places after the played ones, so one bar does not float alone */
function dxNextBars(L) {
  const last = L[L.length - 1].round,
    n = Math.max(0, 8 - L.length),
    nx = [];
  for (let q = last + 1; q < E.R && nx.length < n; q++) if (!D.rounds[q].skip && !D.rounds[q].wait) nx.push(q);
  const no = +rdNo(D.rounds[last]) || L.length;
  return nx.map((q, k) => `<span class="nx" aria-hidden="true"><i></i><span>${no + k + 1}</span></span>`).join("");
}
const dxFbCard = () =>
  `<div class="card dx-fbc"><h3>Hittat en bugg eller har en idé?</h3><button class="btn" id="fbOpen">Tipsa oss</button></div>`;
const dxFbIc = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${{ bug: '<rect x="7.5" y="8" width="9" height="11" rx="4.5"/><path d="M9 8a3 3 0 0 1 6 0M12 12v7M7.5 12H4M7.5 16l-3 2M16.5 12H20M16.5 16l3 2M9.5 5.5 8 3.5M14.5 5.5l1.5-2"/>', idea: '<path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.6.5.9 1.1.9 1.7V17.5h5.4V16c0-.6.3-1.2.9-1.7A6 6 0 0 0 12 3.5z"/>', other: '<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-7l-4.5 3.5V16H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5z"/>' }[k]}</svg>`;
/* the week: the days without races share one quiet line */
function dxWeek(days, by) {
  const out = [],
    nm = (d) => {
      const n = dayName(d);
      return n.charAt(0).toUpperCase() + n.slice(1);
    };
  let run = [];
  const flush = () => {
    if (run.length)
      out.push(
        `<div class="dxw-e"><b>${run.length > 1 ? nm(run[0]) + " till " + dayName(run[run.length - 1]) : nm(run[0])}</b><span>Inga lopp</span></div>`,
      );
    run = [];
  };
  days.forEach((d) => {
    if (!by[d]) {
      run.push(d);
      return;
    }
    flush();
    out.push(
      `<div class="wkd"><div class="wkh"><b>${nm(d)}</b><span class="sub">${dshort(d)}</span></div>${by[d].map((x) => `<div class="wkr">${x.lr ? `<a href="https://liveresultat.orientering.se/followfull.php?comp=${x.lr}" target="_blank" rel="noopener">${esc(x.n)}</a>` : `<span>${esc(x.n)}</span>`}${x.big ? `<span class="tag big" title="Minst 100 anmälda">Stor tävling</span>` : ""}${x.tier > 1 ? `<span class="tag w">×${x.tier}</span>` : ""}${entCount(x) ? `<span class="tag ent" title="Löpare i spelet som har anmält sig">${entCount(x)} anmälda</span>` : ""}</div>`).join("")}</div>`,
    );
  });
  flush();
  return `<div class="wk">${out.join("")}</div>`;
}
/* what the colours in the visitor's week mean */
function dxWeekKey(days, lock, race) {
  return `<div class="dx-key">${days.includes(lock) ? `<span><i class="l"></i>Laget låses</span>` : ""}${days.some((d) => race.has(d)) ? `<span><i class="r"></i>Lopp</span>` : ""}</div>`;
}
/* a runner's price over the year, small */
function dxSpark(i, r) {
  const v = [];
  for (let q = 0; q <= r; q++) {
    const p = E.price(i, q);
    if (p > 0) v.push(p);
  }
  if (v.length < 3 || Math.min(...v) === Math.max(...v)) return "";
  const lo = Math.min(...v),
    hi = Math.max(...v),
    d = v
      .map((p, k) => (k ? "L" : "M") + (4 + (k / (v.length - 1)) * 232).toFixed(1) + "," + (62 - ((p - lo) / (hi - lo)) * 50).toFixed(1))
      .join("");
  return `<svg class="dx-spk" viewBox="0 0 240 70" preserveAspectRatio="none" role="img" aria-label="Priset över säsongen"><path d="${d}L236,70L4,70Z" fill="#003c68" opacity=".08"/><path d="${d}" fill="none" stroke="#003c68" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}
/* the rules page: pictures first, short rules, and one example worked out from start to finish */
function dxRules() {
  return `<h2 style="margin-top:0">Så funkar det</h2>${dxRulesArt()}
  <div class="grid2 dx-rules"><div class="card"><h3>Ditt lag</h3><ul class="rules">
  <li>Välj ${D.squad} löpare från D och H 16 till 21 för ${fm(D.budget)}, högst ${D.clubMax} från samma klubb.</li>
  <li><b>A-laget</b> är dina första fem och får dubbla poäng. <b>B-laget</b> får vanliga poäng.</li>
  <li><b>Boosta</b> en löpare per omgång så dubblas poängen en gång till.</li>
  <li>${D.freeTransfers} fria byten per omgång. Varje extra byte kostar ${D.penalty / 10} poäng.</li>
  <li>Stiger dina löpare i pris får du mer att handla för. Sjunker de får du mindre.</li>
  <li>En omgång är en vecka. Laget låses kl 20:00 kvällen före veckans första stora tävling.</li></ul></div>
  <div class="card"><h3>Poängen i korthet</h3>
  <div class="dx-ex" role="img" aria-label="Exempel: 14 poäng blir 28 i A-laget och 56 med boost"><div><b>14</b><span>Löparen</span></div><i>×2</i><div><b>28</b><span>I A-laget</span></div><i>×2</i><div class="y"><b>56</b><span>Med boost</span></div></div>
  <ul class="rules"><li>Poäng för att gå i mål, för varje löpare du slår, för att vara nära vinnaren och för pallplats.</li>
  <li>Starka startfält och mästerskap ger mer. En felstämpling kostar lite.</li>
  <li>En bra vecka för ett helt lag är runt 100 poäng.</li></ul>
  <div class="dx-more"><button type="button" class="btn more" data-info="points">Så räknas poängen →</button><button type="button" class="btn more" data-info="more">Chips, nivåer och ligor →</button></div></div></div>`;
}
