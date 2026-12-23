/* ---------- the share picture: drawn on a canvas in the look of the page, with the same cards ---------- */
let shareBusy = false,
  shareMsg = "";
const SHAREIC = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>`;
function loadImg(src) {
  return new Promise((res) => {
    if (!src) return res(null);
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}
/* the card's metals on a canvas, the same colours as in 160-runner-cards.css: frame, light spot, stock, the three of the bust, side */
const PC_METAL = {
  gold: {
    fr: ["#fff8d8", "#e9c04c", "#9c6b10", "#ffe99a", "#b9851d", "#fff0b4"],
    spot: "255,239,176",
    bg: ["#f0cd64", "#d9aa3c", "#c59029"],
    s: ["#8d6516", "#6b4a0b", "#4b3305"],
    side: "#7d560c",
  },
  silver: {
    fr: ["#ffffff", "#c9d2dc", "#6d7b8b", "#ffffff", "#94a2b2", "#f4f7fa"],
    spot: "253,254,255",
    bg: ["#dfe5ec", "#c0cad5", "#a9b5c2"],
    s: ["#6c7c8e", "#516173", "#364556"],
    side: "#5d6b7a",
  },
  bronze: {
    fr: ["#ffe6d0", "#d58b57", "#7a3d17", "#ffcfa8", "#a05a2c", "#ffdcc0"],
    spot: "255,217,186",
    bg: ["#e8aa7c", "#d18d5e", "#bf7b4c"],
    s: ["#8a4c26", "#6b3716", "#4a230a"],
    side: "#65310f",
  },
};
const PC_EDGE = [50, 0, 63, 3.4, 87, 1.4, 100, 8.5, 100, 81, 89, 87.5, 50, 100, 11, 87.5, 0, 81, 0, 8.5, 13, 1.4, 37, 3.4];
function cardPath(c, x, y, w, h) {
  c.beginPath();
  for (let k = 0; k < PC_EDGE.length; k += 2) c.lineTo(x + (PC_EDGE[k] / 100) * w, y + (PC_EDGE[k + 1] / 100) * h);
  c.closePath();
}
/* a linear gradient with CSS's angle and length; stops: [place, colour] */
function cssGrad(c, x, y, w, h, deg, stops) {
  const a = (deg * Math.PI) / 180,
    dx = Math.sin(a),
    dy = -Math.cos(a),
    l = (Math.abs(w * dx) + Math.abs(h * dy)) / 2,
    g = c.createLinearGradient(x + w / 2 - dx * l, y + h / 2 - dy * l, x + w / 2 + dx * l, y + h / 2 + dy * l);
  stops.forEach(([p, col]) => g.addColorStop(p, col));
  return g;
}
const svgImg = (svg, w, h) =>
  loadImg(
    "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(svg.replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"`)),
  );
/* the runner without a photo, in the card's metal (pcBust in 067-runner-card.js) */
function bustImg(d, s, w) {
  const st = `<style>.a{fill:${s[0]}}.b{fill:${s[1]}}.c{fill:${s[2]}}.l{fill:none;stroke:${s[2]};stroke-width:2}.s,.w{fill:none;stroke:${s[2]};stroke-width:4.4;stroke-linecap:round}.w{stroke-width:2}.h2{fill:none;stroke:${s[0]};stroke-width:1.1;stroke-linecap:round;opacity:.85}.t{fill:${s[0]}}.h{fill:${s[2]};stroke:rgba(255,255,255,.35);stroke-width:.8}.i{fill:#fffbe0}.g{fill:#fff6c2;opacity:.2}</style>`;
  return svgImg(pcBust(d).replace(/(<svg[^>]*>)/, "$1" + st), w, w);
}
/* the runner's card (mapCard) w wide with its corner at x,y; it is w / .7 high. q is one of its cqw */
async function drawCard(c, card, x, y, w) {
  const T = PC_METAL[card.tier] || PC_METAL.bronze,
    h = w / 0.7,
    q = w / 100,
    INK = "#002847",
    BC = '"Barlow Condensed",sans-serif',
    even = (a, at) => a.map((col, k) => [at[k], col]);
  /* its side and shadow */
  c.save();
  c.shadowColor = "rgba(0,20,42,.5)";
  c.shadowBlur = 12 * q;
  c.shadowOffsetY = 7 * q;
  cardPath(c, x, y + 2.6 * q, w, h);
  c.fillStyle = T.side;
  c.fill();
  c.restore();
  /* the frame, its light edge, the stock */
  cardPath(c, x, y, w, h);
  c.fillStyle = cssGrad(c, x, y, w, h, 150, even(T.fr, [0, 0.18, 0.38, 0.54, 0.74, 1]));
  c.fill();
  cardPath(c, x + 0.02 * w, y + 0.02 * h, 0.96 * w, 0.96 * h);
  c.fillStyle = "rgba(255,255,255,.6)";
  c.fill();
  const bx = x + 0.027 * w,
    by = y + 0.027 * h,
    bw = 0.946 * w,
    bh = 0.946 * h;
  c.save();
  cardPath(c, bx, by, bw, bh);
  c.clip();
  c.fillStyle = cssGrad(c, bx, by, bw, bh, 172, even(T.bg, [0, 0.58, 1]));
  c.fillRect(bx, by, bw, bh);
  c.save();
  c.translate(bx + 0.62 * bw, by + 0.3 * bh);
  c.scale(0.78 * bw, 0.5 * bh);
  const sp = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  sp.addColorStop(0, `rgba(${T.spot},1)`);
  sp.addColorStop(1, `rgba(${T.spot},0)`);
  c.fillStyle = sp;
  c.fillRect(-2, -2, 4, 4);
  c.restore();
  /* the two cuts across the metal */
  c.fillStyle = "rgba(255,255,255,.13)";
  for (const P of [
    [-2, 88, 102, 6, 102, 40, -2, 122],
    [-2, 130, 102, 48, 102, 55, -2, 137],
  ]) {
    c.beginPath();
    for (let k = 0; k < 8; k += 2) c.lineTo(bx + (P[k] / 100) * bw, by + (P[k + 1] / 143) * bh);
    c.fill();
  }
  /* the runner, on a sheet of its own so it can fade out at the bottom */
  const ph = runnerPhoto(card.i),
    im =
      ph &&
      ((await loadImg(ph)) ||
        (/^https?:/.test(ph) &&
          (await loadImg(
            ph + (ph.includes("?") ? "&" : "?") + "bild=1",
          )))) /* the browser may have kept a copy it won't let a canvas use */,
    cut = im && /^data:image\/(webp|png)|\.(webp|png)$/.test(ph),
    [fx, fy, fw, fh, solid, gone] = im
      ? cut
        ? [26, 7, 70, 70, 0.8, 0.99]
        : [20, 2.6, 77.5, 77.5, 0.66, 0.97]
      : [32, 12, 61, 64, 0.76, 0.99],
    pic = im || (await bustImg(D.runners[card.i].k[0] === "D", T.s, 600));
  if (pic) {
    const sh = document.createElement("canvas"),
      p = sh.getContext("2d");
    sh.width = Math.ceil(fw * q);
    sh.height = Math.ceil(fh * q);
    if (im) {
      const k = Math.max(sh.width / im.width, sh.height / im.height);
      if (cut) {
        p.shadowColor = "rgba(0,0,0,.35)";
        p.shadowBlur = 4 * q;
        p.shadowOffsetY = q;
      }
      p.drawImage(im, (sh.width - im.width * k) / 2, (sh.height - im.height * k) / 2, im.width * k, im.height * k);
      p.shadowColor = "transparent";
    } else p.drawImage(pic, 0, sh.height - sh.width, sh.width, sh.width);
    p.globalCompositeOperation = "destination-in";
    /* seen from the first place, gone at the second */
    const fade = (g, seen, none) => {
      g.addColorStop(seen, "#000");
      g.addColorStop(none, "rgba(0,0,0,0)");
      p.fillStyle = g;
      p.fillRect(0, 0, sh.width, sh.height);
    };
    fade(p.createLinearGradient(0, 0, 0, sh.height), solid, gone);
    if (im && !cut) fade(p.createLinearGradient(0, 0, sh.width, 0), 0.46, 0.14);
    c.drawImage(sh, x + fx * q, y + fy * q);
  }
  c.restore();
  /* the print. mid(): text whose middle lies at a height, as in a line box */
  const ls = (v) => {
    if ("letterSpacing" in c) c.letterSpacing = v + "px";
  };
  const mid = (t, tx, ty, font, al = "center") => {
    c.font = font;
    c.textAlign = al;
    const m = c.measureText("0");
    c.fillText(t, tx, ty + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  };
  c.fillStyle = INK;
  c.textBaseline = "alphabetic";
  const pts = card.pts === "–" ? "0" : String(card.pts),
    big = (pts.length > 2 ? 19 : 25) * q,
    small = big * 0.56;
  c.font = `700 ${big}px ${BC}`;
  const pw = c.measureText(pts).width;
  c.font = `700 ${small}px ${BC}`;
  const uw = c.measureText("p").width + 0.04 * big,
    px = x + 23.5 * q - (pw + uw) / 2,
    pm = y + 25.6 * q;
  mid(pts, px, pm, `700 ${big}px ${BC}`, "left");
  c.font = `700 ${big}px ${BC}`;
  const base = pm + c.measureText("0").actualBoundingBoxAscent / 2;
  c.font = `700 ${small}px ${BC}`;
  c.fillText("p", px + pw + 0.04 * big, base);
  mid(card.cls, x + 23.5 * q, y + 43.4 * q, `600 ${10 * q}px ${BC}`);
  if (card.boost) {
    const f = `700 ${8 * q}px ${BC}`;
    c.font = f;
    const tw = c.measureText("Boost").width,
      bW = tw + 15 * q,
      bX = x + 91 * q - bW,
      bY = y + 63 * q,
      z = (7 * q) / 24;
    c.save();
    c.shadowColor = "rgba(0,0,0,.4)";
    c.shadowBlur = 3 * q;
    c.shadowOffsetY = q;
    c.fillStyle = "#ffe74d";
    roundRect(c, bX, bY, bW, 11.6 * q, 5.8 * q);
    c.fill();
    c.restore();
    c.save();
    c.translate(bX + 3 * q, bY + 2.3 * q);
    c.scale(z, z);
    c.fill(new Path2D("M13.5 2 4 14h7l-1.5 8L19 10h-7z"));
    c.restore();
    mid("Boost", bX + 11 * q, bY + 5.8 * q, f, "left");
  }
  /* smaller until it fits */
  const fit = (t, weight, size, fam, max) => {
    for (c.font = `${weight} ${size}px ${fam}`; c.measureText(t).width > max && size > 6; ) c.font = `${weight} ${--size}px ${fam}`;
    return c.font;
  };
  ls(-0.3 * q);
  mid(card.name, x + w / 2, y + 84 * q, fit(card.name, 800, 12.6 * q, "Montserrat,sans-serif", 84 * q));
  ls(0);
  c.fillStyle = "rgba(0,40,71,.3)";
  c.fillRect(x + 19 * q, y + 95 * q, 62 * q, Math.max(1, 0.6 * q));
  c.fillStyle = INK;
  const nf = `700 ${12.6 * q}px ${BC}`,
    uf = `600 ${7.2 * q}px ${BC}`,
    unit = card.avg === "0" ? "" : "p/vecka",
    avg = unit ? card.avg : "0p";
  c.font = nf;
  const w1 = c.measureText(card.price).width,
    w2 = c.measureText(avg).width;
  c.font = uf;
  const w3 = unit ? c.measureText(unit).width + 1.4 * q : 0,
    lx = x + w / 2 - (w1 + 6.4 * q + w2 + w3) / 2,
    ly = y + 105 * q;
  mid(card.price, lx, ly, nf, "left");
  mid(avg, lx + w1 + 6.4 * q, ly, nf, "left");
  if (unit) {
    c.font = nf;
    const b2 = ly + c.measureText("0").actualBoundingBoxAscent / 2;
    c.font = uf;
    c.fillText(unit, lx + w1 + 7.8 * q + w2, b2);
  }
  c.fillStyle = "rgba(0,40,71,.3)";
  c.fillRect(lx + w1 + 3 * q, y + 100.5 * q, Math.max(1, 0.6 * q), 9 * q);
  c.fillStyle = INK;
  mid(card.club, x + w / 2, y + 120 * q, fit(card.club, 600, 7.4 * q, BC, 74 * q));
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
/* the page's contour lines (--map-lines), as a picture */
function linesImg(size) {
  const m = /^url\("data:image\/svg\+xml,(.*)"\)$/s.exec(getComputedStyle(document.documentElement).getPropertyValue("--map-lines").trim());
  return m ? loadImg("data:image/svg+xml," + m[1].replace("%3Csvg ", `%3Csvg width='${size}' height='${size}' `)) : null;
}
/* the share picture (1080 wide): the page itself, the blue map that fades into white. The points in a ring in the middle with
   the numbers of the season on both sides, the team's name, and the cards in the same three staggered columns as on the page */
async function makeShareImage(src) {
  const b = boardData(src);
  if (!b || !b.cards.length) throw new Error("inget lag");
  const F = "Montserrat,sans-serif",
    BC = '"Barlow Condensed",sans-serif',
    YEL = "#ffe74d",
    SOFT = "#c3d8ea";
  try {
    await Promise.all([800, 700, 600, 500].flatMap((w) => [F, BC].map((f) => document.fonts.load(`${w} 40px ${f}`, "Aå0€"))));
  } catch (e) {}
  const W = 1080,
    CW = 296,
    CH = CW / 0.7,
    GX = 20,
    GY = 24,
    TOP = 662,
    H = Math.round(TOP + 2 * CH + GY + 124),
    canvas = () => {
      const e = document.createElement("canvas");
      e.width = W;
      e.height = H;
      return [e, e.getContext("2d")];
    },
    [cv, c] = canvas();
  /* the white page, and on it the map with its fade; the contour lines go on from one to the other */
  c.fillStyle = "#fff";
  c.fillRect(0, 0, W, H);
  const li = await linesImg(1900),
    lines = (g) => li && g.drawImage(li, (W - 1900) / 2, 330 - 950, 1900, 1900);
  {
    const [e, g] = canvas();
    lines(g);
    lines(g);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "#003c68";
    g.fillRect(0, 0, W, H);
    c.globalAlpha = 0.4;
    c.drawImage(e, 0, 0);
    c.globalAlpha = 1;
  }
  {
    const [e, g] = canvas(),
      end = 1060;
    g.fillStyle = cssGrad(g, 0, 0, W, end, 180, [
      [0, "#003c68"],
      [0.5, "#003c68"],
      [1, "#0b5590"],
    ]);
    g.fillRect(0, 0, W, end);
    const l = g.createRadialGradient(W / 2, 330, 0, W / 2, 330, 640);
    l.addColorStop(0, "rgba(28,122,190,.8)");
    l.addColorStop(1, "rgba(28,122,190,0)");
    g.fillStyle = l;
    g.fillRect(0, 0, W, end);
    lines(g);
    g.globalCompositeOperation = "destination-in";
    const m = g.createLinearGradient(0, 640, 0, end);
    [1, 0.86, 0.5, 0.16, 0].forEach((a, k) => m.addColorStop([0, 0.18, 0.44, 0.72, 1][k], `rgba(0,0,0,${a})`));
    g.fillStyle = m;
    g.fillRect(0, 0, W, H);
    c.drawImage(e, 0, 0);
  }
  /* a line of text, smaller until it is at most max wide; its width */
  const txt = (t, x, y, weight, size, col, al = "center", max = 0, fam = F) => {
    c.fillStyle = col;
    c.textAlign = al;
    c.textBaseline = "alphabetic";
    if ("letterSpacing" in c) c.letterSpacing = (fam === F && size > 40 ? -0.025 * size : 0) + "px";
    c.font = `${weight} ${size}px ${fam}`;
    while (max && c.measureText(t).width > max && size > 20) c.font = `${weight} ${(size -= 2)}px ${fam}`;
    c.fillText(t, x, y);
    const w = c.measureText(t).width;
    if ("letterSpacing" in c) c.letterSpacing = "0px";
    return w;
  };
  const shade = (a, blur, dy, draw) => {
    c.save();
    c.shadowColor = `rgba(0,14,30,${a})`;
    c.shadowBlur = blur;
    c.shadowOffsetY = dy;
    draw();
    c.restore();
  };
  /* the logo and the game's name, in the middle */
  {
    const mk = document.querySelector(".logo .mark"),
      cl = mk && mk.cloneNode(true);
    if (cl) ["width", "height", "class"].forEach((a) => cl.removeAttribute(a));
    const im = cl && (await svgImg(cl.outerHTML.replace(/ xmlns="[^"]*"/, ""), 440, 350)),
      lw = im ? 110 : 0,
      gap = im ? 20 : 0;
    c.font = `500 40px ${F}`;
    const w1 = c.measureText("Fantasy ").width;
    c.font = `800 40px ${F}`;
    const x = (W - lw - gap - w1 - c.measureText("Orientering").width) / 2;
    if (im) c.drawImage(im, x, 46, 110, 87.5);
    shade(0.4, 6, 3, () => {
      txt("Fantasy", x + lw + gap, 106, 500, 40, "#fff", "left");
      txt("Orientering", x + lw + gap + w1, 106, 800, 40, "#fff", "left");
    });
  }
  /* the ring: a groove in the map, and in it how the points stand against the best of the week */
  const gx = W / 2,
    gy = 352,
    gr = 158,
    ring = (to, w, col) => {
      c.beginPath();
      c.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * to));
      c.lineWidth = w;
      c.strokeStyle = col;
      c.stroke();
    };
  c.lineCap = "round";
  ring(1, 30, "rgba(255,255,255,.3)");
  ring(1, 27, "#00294a");
  if (b.frac > 0) {
    shade(0.6, 10, 5, () => ring(b.frac, 19, "#c79f00"));
    c.save();
    c.translate(0, -2.5);
    ring(
      b.frac,
      17,
      cssGrad(c, gx - gr, gy - gr, 2 * gr, 2 * gr, 180, [
        [0, "#fff4a6"],
        [0.5, "#ffe74d"],
        [1, "#ffd81c"],
      ]),
    );
    c.restore();
  }
  /* the points and their p, together in the middle of the ring */
  shade(0.5, 14, 6, () => {
    const t = fp(b.score);
    let size = 166,
      w,
      u;
    do {
      size -= 4;
      c.font = `700 ${size}px ${BC}`;
      w = c.measureText(t).width;
      c.font = `700 ${size * 0.42}px ${BC}`;
      u = c.measureText("p").width + 5;
    } while (w + u > 236);
    const x = gx - (w + u) / 2,
      y = gy + size * 0.33;
    txt(t, x, y, 700, size, "#fff", "left", 0, BC);
    txt("p", x + w + 5, y, 700, size * 0.42, "#fff", "left", 0, BC);
  });
  txt(rdName(b.rd), gx, gy + 128, 700, 27, YEL, "center", 210);
  /* the numbers on both sides, on glass */
  [
    ["Byten", String(b.tr)],
    ["Spelare", b.players ? String(b.players) : "–"],
    ["Totalt", fp(b.total) + "p"],
    ["Högsta", b.best !== null ? fp(b.best) + "p" : "–"],
  ].forEach(([l, v], k) => {
    const w = 224,
      h = 134,
      x = k < 2 ? 76 : W - 76 - w,
      y = 208 + (k % 2) * (h + 20);
    shade(0.45, 24, 12, () => {
      roundRect(c, x, y, w, h, 30);
      c.fillStyle = cssGrad(c, x, y, w, h, 180, [
        [0, "#2a7fbe"],
        [0.4, "#13629f"],
        [1, "#0f5790"],
      ]);
      c.fill();
    });
    roundRect(c, x + 1, y + 1, w - 2, h - 2, 29);
    c.lineWidth = 2;
    c.strokeStyle = cssGrad(c, x, y, w, h, 180, [
      [0, "rgba(255,255,255,.75)"],
      [0.5, "rgba(255,255,255,.15)"],
      [1, "rgba(255,255,255,.35)"],
    ]);
    c.stroke();
    txt(l, x + w / 2, y + 45, 600, 24, "#d5e6f4");
    txt(v, x + w / 2, y + 109, 700, 66, YEL, "center", w - 30, BC);
  });
  /* the team */
  shade(0.4, 8, 4, () => txt(b.me, W / 2, 586, 800, 54, "#fff", "center", W - 150));
  txt([b.mgr, b.team === "B" ? "B-laget" : "A-laget"].filter(Boolean).join(" · "), W / 2, 628, 500, 28, SOFT, "center", W - 150);
  /* the cards: 0 and 3 to the left, 2 in the middle half a card lower, 1 and 4 to the right */
  const x0 = (W - 3 * CW - 2 * GX) / 2;
  for (const [k, card] of b.cards.entries()) {
    const [col, row] = [
      [0, 0],
      [2, 0],
      [1, 0.5],
      [0, 1],
      [2, 1],
    ][k];
    /* the price as on screen: today's */
    await drawCard(c, { ...card, price: fm(E.price(card.i, pr())) }, x0 + col * (CW + GX), TOP + row * (CH + GY), CW);
  }
  txt("fantasyorientering.se", W / 2, H - 44, 700, 28, "#003c68");
  return await new Promise((res, rej) => cv.toBlob((bl) => (bl ? res(bl) : rej(new Error("picture"))), "image/png"));
}
/* the share picture, of your own team or (src) a league-mate's, drawn the same way */
async function shareBoard(src) {
  const redraw = () => {
    if (src && mgrOpen && document.querySelector("#modal .sheet")) managerSheet(mgrOpen.code, mgrOpen.id, mgrOpen.view);
    else render();
  };
  if (shareBusy) return;
  shareBusy = true;
  shareMsg = "";
  redraw();
  try {
    const b = boardData(src),
      blob = await makeShareImage(src),
      name = `fantasy-orientering-${rdThe(b.rd).replace(/\s+/g, "-")}-${b.me.replace(/[^\wåäöÅÄÖ-]+/g, "-")}-${b.team}-lag.png`;
    const file = new File([blob], name, { type: "image/png" }),
      text = `${b.me}: ${b.x ? fp(b.score) + " poäng i " + rdThe(b.rd) : (src ? "laget för " : "mitt lag för ") + rdThe(b.rd)} · Fantasy Orientering`;
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Fantasy Orientering", text });
      } catch (e) {
        if (e && e.name !== "AbortError") throw e;
      }
    } else {
      const u = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = u;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
      shareMsg = "Bilden sparades i dina hämtade filer.";
    }
    window.__lastShare = { size: blob.size, name };
  } catch (e) {
    shareMsg = "Kunde inte skapa bilden. Försök igen.";
  }
  shareBusy = false;
  redraw();
}
