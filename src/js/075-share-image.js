/* ---------- the share picture: drawn on a canvas (1080x1350, 4:5) in the look of the page: the night map, the score
   and the same cards as on screen ---------- */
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
  c.shadowColor = "rgba(0,14,30,.6)";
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
/* the share picture: the team, the week's points large, the five cards and the season's numbers on the night map */
async function makeShareImage(src) {
  const b = boardData(src);
  if (!b || !b.cards.length) throw new Error("inget lag");
  try {
    await Promise.all(
      [
        "800 40px Montserrat",
        "700 40px Montserrat",
        "600 40px Montserrat",
        "500 40px Montserrat",
        '700 40px "Barlow Condensed"',
        '600 40px "Barlow Condensed"',
      ].map((f) => document.fonts.load(f, "Aå0€")),
    );
  } catch (e) {}
  const W = 1080,
    H = 1350,
    P = 64,
    cv = document.createElement("canvas"),
    c = cv.getContext("2d"),
    F = "Montserrat,sans-serif",
    YEL = "#ffe74d";
  cv.width = W;
  cv.height = H;
  /* the night map, lit behind the cards */
  c.fillStyle = cssGrad(c, 0, 0, W, H, 180, [
    [0, "#003c68"],
    [0.55, "#00335a"],
    [1, "#00233f"],
  ]);
  c.fillRect(0, 0, W, H);
  for (const [gx, gy, gr, a] of [
    [W * 0.86, 0, 780, 1],
    [W / 2, 720, 640, 0.75],
  ]) {
    const g = c.createRadialGradient(gx, gy, 0, gx, gy, gr);
    g.addColorStop(0, `rgba(20,110,175,${a})`);
    g.addColorStop(1, "rgba(20,110,175,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }
  const li = await linesImg(1700);
  if (li) c.drawImage(li, (W - 1700) / 2, 720 - 850, 1700, 1700);
  /* t: the text, smaller until it is at most max wide */
  const txt = (t, x, y, weight, size, col, al = "left", max = 0, fam = F) => {
    c.fillStyle = col;
    c.textAlign = al;
    c.textBaseline = "alphabetic";
    if ("letterSpacing" in c) c.letterSpacing = (fam === F && size > 40 ? -0.03 * size : 0) + "px";
    c.font = `${weight} ${size}px ${fam}`;
    while (max && c.measureText(t).width > max && size > 20) c.font = `${weight} ${(size -= 2)}px ${fam}`;
    c.fillText(t, x, y);
    const w = c.measureText(t).width;
    if ("letterSpacing" in c) c.letterSpacing = "0px";
    return w;
  };
  /* the logo and the game's name */
  const mk = document.querySelector(".logo .mark");
  let lx = P;
  if (mk) {
    const cl = mk.cloneNode(true);
    cl.removeAttribute("width");
    cl.removeAttribute("height");
    cl.removeAttribute("class");
    const im = await svgImg(cl.outerHTML.replace(/ xmlns="[^"]*"/, ""), 352, 280);
    if (im) {
      c.drawImage(im, P - 4, 50, 88, 70);
      lx = P + 100;
    }
  }
  lx += txt("Fantasy ", lx, 98, 500, 32, "#fff");
  txt("Orientering", lx, 98, 800, 32, "#fff");
  /* the round and the team on the left, the points on the right */
  const sc = b.x ? fp(b.score) : "";
  let sw = 0;
  if (sc) {
    const BC = '"Barlow Condensed",sans-serif';
    c.save();
    c.shadowColor = "rgba(0,14,30,.5)";
    c.shadowBlur = 18;
    c.shadowOffsetY = 8;
    const pw = txt("p", W - P, 268, 700, 84, YEL, "right", 0, BC);
    sw = pw + 6 + txt(sc, W - P - pw - 6, 268, 700, 190, YEL, "right", 0, BC);
    c.restore();
  }
  const room = W - 2 * P - (sw ? sw + 40 : 0);
  txt(`${rdName(b.rd)} · ${b.team === "B" ? "B-laget" : "A-laget"}`, P, 170, 700, 28, YEL, "left", room);
  txt(b.me, P, b.mgr ? 232 : 240, 800, 58, "#fff", "left", room);
  if (b.mgr) txt(b.mgr, P, 274, 500, 28, "#c3d8ea", "left", room);
  /* the cards: three and two */
  const CW = 268,
    CH = CW / 0.7,
    gx = 30,
    gy = 24,
    top = 318,
    rows = b.cards.length > 3 ? [b.cards.slice(0, 3), b.cards.slice(3)] : [b.cards];
  let y = top + (rows.length < 2 ? (CH + gy) / 2 : 0);
  for (const row of rows) {
    let x = (W - row.length * CW - (row.length - 1) * gx) / 2;
    for (const k of row) {
      await drawCard(c, { ...k, price: fm(E.price(k.i, pr())) }, x, y, CW); /* the price as on screen: today's */
      x += CW + gx;
    }
    y += CH + gy;
  }
  /* the season's numbers beside each other on glass */
  const S = [
      ["Totalt", fp(b.total) + "p"],
      ["Veckans högsta", b.best !== null ? fp(b.best) + "p" : "–"],
      ["Byten", String(b.tr)],
    ],
    ty = 1150,
    th = 112,
    tw = (W - 2 * P - 2 * 20) / 3;
  S.forEach(([l, v], k) => {
    const x = P + k * (tw + 20);
    c.save();
    c.shadowColor = "rgba(0,14,30,.4)";
    c.shadowBlur = 24;
    c.shadowOffsetY = 10;
    roundRect(c, x, ty, tw, th, 28);
    c.fillStyle = cssGrad(c, x, ty, tw, th, 180, [
      [0, "#1b70af"],
      [1, "#0f5790"],
    ]);
    c.fill();
    c.restore();
    c.lineWidth = 2;
    c.strokeStyle = cssGrad(c, x, ty, tw, th, 180, [
      [0, "rgba(255,255,255,.65)"],
      [0.5, "rgba(255,255,255,.15)"],
      [1, "rgba(255,255,255,.3)"],
    ]);
    roundRect(c, x + 1, ty + 1, tw - 2, th - 2, 27);
    c.stroke();
    txt(l, x + tw / 2, ty + 38, 600, 22, "#d5e6f4", "center");
    txt(v, x + tw / 2, ty + 91, 700, 54, YEL, "center", 0, '"Barlow Condensed",sans-serif');
  });
  txt("fantasyorientering.se", W / 2, H - 36, 600, 26, "#c3d8ea", "center");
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
