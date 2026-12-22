/* ---------- the share picture: drawn on a canvas (1080x1350, 4:5) from the same data, so it is sharp and exact ---------- */
let shareBusy = false,
  shareMsg = "";
const SHAREIC = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>`;
const FIFA = {
  gold: { stops: ["#fff6cf", "#f3d36b", "#c99a2e", "#f7e09a", "#a8781f"], rim: "#fff3c4", ink: "#3d2a00", soft: "rgba(61,42,0,.62)" },
  silver: { stops: ["#ffffff", "#e3e8ef", "#a7b2c1", "#f1f4f8", "#7f8a9b"], rim: "#ffffff", ink: "#111827", soft: "rgba(17,24,39,.6)" },
  bronze: { stops: ["#ffe4cc", "#e9a26a", "#b4642f", "#f2b98a", "#8a4520"], rim: "#ffe9d6", ink: "#2f1405", soft: "rgba(47,20,5,.62)" },
};
function shieldPath(c, x, y, w, h) {
  const P = [
    [0, 0.07],
    [0.13, 0.015],
    [0.33, 0.03],
    [0.5, 0],
    [0.67, 0.03],
    [0.87, 0.015],
    [1, 0.07],
    [1, 0.84],
    [0.5, 1],
    [0, 0.84],
  ];
  c.beginPath();
  P.forEach(([u, v], k) => {
    const X = x + u * w,
      Y = y + v * h;
    k ? c.lineTo(X, Y) : c.moveTo(X, Y);
  });
  c.closePath();
}
/* the no-photo silhouette as a picture for the share image (the torch off, as it shows by default) */
let _silImg = null;
const silImg = () =>
  _silImg ||
  (_silImg = loadImg(
    "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        SIL.replace('<svg class="silh"', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"')
          .replace(/<path class="sb"[^>]*\/>/, "")
          .replace('class="sl"', 'fill="#c9d1d9"'),
      ),
  ));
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
async function drawFifa(c, card, x, y, w, h, font) {
  const T = FIFA[card.tier] || FIFA.bronze;
  c.save();
  c.shadowColor = "rgba(0,0,0,.28)";
  c.shadowBlur = 26;
  c.shadowOffsetY = 12;
  shieldPath(c, x, y, w, h);
  c.fillStyle = T.rim;
  c.fill();
  c.restore();
  const g = c.createLinearGradient(x, y, x + w, y + h);
  T.stops.forEach((col, k) => g.addColorStop(k / (T.stops.length - 1), col));
  c.save();
  shieldPath(c, x + w * 0.035, y + h * 0.03, w * 0.93, h * 0.94);
  c.fillStyle = g;
  c.fill();
  c.clip();
  const sh = c.createLinearGradient(x, y, x + w, y + h * 0.6);
  sh.addColorStop(0.25, "rgba(255,255,255,0)");
  sh.addColorStop(0.42, "rgba(255,255,255,.55)");
  sh.addColorStop(0.55, "rgba(255,255,255,0)");
  c.fillStyle = sh;
  c.fillRect(x, y, w, h);
  c.restore();
  if (card.boost) {
    c.save();
    shieldPath(c, x, y, w, h);
    c.lineWidth = 7;
    c.strokeStyle = css("--accent");
    c.stroke();
    c.restore();
  }
  c.fillStyle = T.ink;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  const L = x + w * 0.2;
  c.font = `600 ${Math.round(h * 0.13)}px ${font}`;
  c.fillText(card.pts, L, y + h * 0.225);
  c.strokeStyle = T.soft;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(L - w * 0.07, y + h * 0.262);
  c.lineTo(L + w * 0.07, y + h * 0.262);
  c.stroke();
  c.font = `500 ${Math.round(h * 0.058)}px ${font}`;
  c.fillText(card.cls, L, y + h * 0.33);
  c.fillStyle = T.soft;
  c.font = `500 ${Math.round(h * 0.05)}px ${font}`;
  c.fillText("×" + card.m, L, y + h * 0.38);
  const cx = x + w * 0.62,
    cy = y + h * 0.25,
    R = w * 0.24,
    im = await loadImg(card.ph);
  c.save();
  c.beginPath();
  c.arc(cx, cy, R, 0, Math.PI * 2);
  c.closePath();
  if (im) {
    c.clip();
    const s = Math.max((2 * R) / im.width, (2 * R) / im.height);
    c.drawImage(im, cx - (im.width * s) / 2, cy - (im.height * s) / 2, im.width * s, im.height * s);
  } else {
    c.fillStyle = "#e3e8ee";
    c.fill();
    c.clip();
    const si = await silImg();
    if (si) c.drawImage(si, cx - R, cy - R, 2 * R, 2 * R);
  }
  c.restore();
  c.beginPath();
  c.arc(cx, cy, R, 0, Math.PI * 2);
  c.lineWidth = 5;
  c.strokeStyle = T.rim;
  c.stroke();
  if (card.boost) {
    const t = "BOOST ×" + card.boostX;
    c.font = `700 ${Math.round(h * 0.04)}px ${font}`;
    const tw = c.measureText(t).width + 28;
    c.fillStyle = css("--accent");
    roundRect(c, cx - tw / 2, cy + R - h * 0.03, tw, h * 0.06, h * 0.03);
    c.fill();
    c.fillStyle = css("--accent-ink");
    c.fillText(t, cx, cy + R + h * 0.012);
  }
  c.fillStyle = T.ink;
  let fs = Math.round(h * 0.085);
  c.font = `800 ${fs}px ${font}`;
  const nm = card.name.toUpperCase();
  while (c.measureText(nm).width > w * 0.82 && fs > 14) {
    fs--;
    c.font = `800 ${fs}px ${font}`;
  }
  c.fillText(nm, x + w / 2, y + h * 0.58);
  c.strokeStyle = T.soft;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x + w * 0.14, y + h * 0.61);
  c.lineTo(x + w * 0.86, y + h * 0.61);
  c.stroke();
  c.strokeStyle = T.soft;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x + w / 2, y + h * 0.625);
  c.lineTo(x + w / 2, y + h * 0.755);
  c.stroke();
  [
    [card.price, "PRIS"],
    [card.avg, "P / V"],
  ].forEach(([v, l], k) => {
    const sx = x + w * (0.31 + k * 0.38),
      big = Math.round(h * 0.08);
    c.fillStyle = T.ink;
    c.font = `600 ${big}px ${font}`;
    /* the number is centred on its own; a € hangs to its left */
    const eu = /^€/.test(v),
      num = eu ? v.slice(1) : v;
    c.textAlign = "center";
    c.fillText(num, sx, y + h * 0.695);
    if (eu) {
      const nw = c.measureText(num).width;
      c.textAlign = "right";
      c.font = `600 ${Math.round(big * 0.62)}px ${font}`;
      c.fillText("€", sx - nw / 2 - 2, y + h * 0.695);
    }
    c.textAlign = "center";
    c.fillStyle = T.soft;
    c.font = `500 ${Math.round(h * 0.04)}px ${font}`;
    c.fillText(l, sx, y + h * 0.735);
  });
  {
    c.textAlign = "center";
    c.fillStyle = T.soft;
    c.font = `500 ${Math.round(h * 0.045)}px ${font}`;
    let cl = card.club;
    while (c.measureText(cl).width > w * 0.6 && cl.length > 4) cl = cl.slice(0, -2) + "…";
    c.fillText(cl, x + w / 2, y + h * 0.825);
  }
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
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#059669";
/* the map behind the page, as a picture: the live contour SVG with its colours written in */
async function terrainImg(w, h) {
  try {
    const sv = document.getElementById("terrain");
    if (!sv || !sv.firstChild) return null;
    const cl = sv.cloneNode(true),
      vb = sv.getAttribute("viewBox");
    cl.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    cl.setAttribute("width", w);
    cl.setAttribute("height", h);
    cl.setAttribute("preserveAspectRatio", "xMidYMid slice");
    if (!vb) return null;
    const st = document.createElementNS("http://www.w3.org/2000/svg", "style");
    st.textContent = `path{fill:none;stroke:${css("--contour")};stroke-width:1.6}path.ix{stroke-width:3}`;
    cl.insertBefore(st, cl.firstChild);
    return await loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(cl)));
  } catch (e) {
    return null;
  }
}
/* the share picture (1080 wide, as tall as it needs): the board as it looks on screen, its header, round, team switch and the cards in the
   same three staggered columns, on the same contour map */
async function makeShareImage(src) {
  const b = boardData(src);
  if (!b || !b.cards.length) throw new Error("inget lag");
  try {
    await Promise.all(["800 40px", "700 40px", "600 40px", "500 40px"].map((f) => document.fonts.load(f + ' "Barlow Condensed"')));
    await document.fonts.ready;
  } catch (e) {}
  /* as tall as the board needs: the cards right under the team switch, the address under them */
  const W = 1080,
    CW = Math.round(W * 0.253),
    CH = Math.round(CW / 0.72),
    H = 690 + 2 * CH + 18 + 130,
    cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d");
  const font = getComputedStyle(document.body).fontFamily || "sans-serif",
    dfont = css("--display") || font,
    acc = css("--accent"),
    bg = css("--bg"),
    text = css("--text"),
    t2 = css("--text-2"),
    t3 = css("--text-3"),
    line = css("--line-2");
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  /* soft colour light, then the map, as behind the glass on the page */
  [
    [0.15, 0.1, "rgba(16,185,129,.16)"],
    [0.9, 0.35, "rgba(56,189,248,.14)"],
    [0.2, 0.85, "rgba(250,204,21,.12)"],
  ].forEach(([u, v, col]) => {
    const g = c.createRadialGradient(W * u, H * v, 0, W * u, H * v, W * 0.75);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  });
  const ti = await terrainImg(W, H);
  if (ti) {
    c.save();
    c.globalAlpha = 0.55;
    c.drawImage(ti, 0, 0, W, H);
    c.restore();
  }
  /* the glass board */
  const PX = 36,
    PY = 36,
    PW = W - 72,
    PH = H - 72;
  c.save();
  c.shadowColor = "rgba(15,23,42,.22)";
  c.shadowBlur = 60;
  c.shadowOffsetY = 24;
  roundRect(c, PX, PY, PW, PH, 56);
  c.fillStyle = "rgba(255,255,255,.72)";
  c.fill();
  c.restore();
  {
    const g = c.createLinearGradient(0, PY, 0, PY + PH);
    g.addColorStop(0, "rgba(255,255,255,.55)");
    g.addColorStop(0.3, "rgba(255,255,255,0)");
    c.save();
    roundRect(c, PX, PY, PW, PH, 56);
    c.clip();
    c.fillStyle = g;
    c.fillRect(PX, PY, PW, PH);
    c.restore();
  }
  c.save();
  roundRect(c, PX + 1, PY + 1, PW - 2, PH - 2, 55);
  c.lineWidth = 2;
  c.strokeStyle = "rgba(255,255,255,.95)";
  c.stroke();
  c.restore();
  /* header: the logo and the game's name centred; the score in the middle with swaps and players on its left and
     the total and the best on its right; the team's name and the manager under it, in the sizes the round had */
  const mk = document.querySelector(".logo .mark");
  let logoIm = null;
  if (mk) {
    const cl = mk.cloneNode(true);
    cl.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    cl.setAttribute("width", "176");
    cl.setAttribute("height", "140");
    logoIm = await loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(cl)));
  }
  c.textBaseline = "alphabetic";
  {
    const LW = logoIm ? 66 : 0,
      LG = logoIm ? 18 : 0;
    c.font = `800 46px ${dfont}`;
    const fw = c.measureText("Fantasy ").width,
      tw = c.measureText("Fantasy Orientering").width,
      x0 = W / 2 - (tw + LW + LG) / 2;
    if (logoIm) {
      c.save();
      roundRect(c, x0, 136 - 50, LW, LW, 18);
      c.fillStyle = "#003c68";
      c.fill();
      c.restore();
      const iw = LW * 0.86,
        ih = (iw * 140) / 176;
      c.drawImage(logoIm, x0 + (LW - iw) / 2, 136 - 50 + (LW - ih) / 2, iw, ih);
    }
    c.textAlign = "left";
    c.fillStyle = text;
    c.fillText("Fantasy", x0 + LW + LG, 136);
    c.fillStyle = acc;
    c.fillText("Orientering", x0 + LW + LG + fw, 136);
  }
  /* gauge and score: the board's own ring and number, scaled up (ring 150 px wide on the page, here 350) */
  const gx = W / 2,
    gy = 350,
    gr = 140,
    k = 350 / 150;
  c.lineCap = "round";
  c.lineWidth = (9 / 200) * 350;
  c.strokeStyle = line;
  c.beginPath();
  c.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * 2.25);
  c.stroke();
  if (b.frac > 0) {
    c.save();
    c.shadowColor = css("--accent-line");
    c.shadowBlur = 6 * k;
    c.strokeStyle = acc;
    c.beginPath();
    c.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * b.frac));
    c.stroke();
    c.restore();
  }
  const sc = fp(b.score);
  c.textAlign = "center";
  c.fillStyle = acc;
  c.font = `800 ${Math.round(60 * k)}px "Barlow Condensed",${font}`;
  try {
    c.letterSpacing = (-0.01 * 60 * k).toFixed(1) + "px";
  } catch (e) {}
  c.fillText(sc, gx, gy + Math.round(60 * k * 0.3));
  try {
    c.letterSpacing = "0px";
  } catch (e) {}
  c.fillStyle = t2;
  c.font = `500 ${Math.round(11 * k)}px ${font}`;
  c.fillText(b.x ? "poäng" : "", gx, gy + Math.round(60 * k * 0.3 + 11 * k * 1.5));
  const S = [
    ["BYTEN", String(b.tr), 0, 0],
    ["SPELARE", b.players ? String(b.players) : "–", 0, 1],
    ["TOTALT", fp(b.total), 1, 0],
    ["HÖGSTA", b.best !== null ? fp(b.best) : "–", 1, 1],
  ];
  S.forEach(([l, v, side, row]) => {
    const sx = side ? W - 100 : 100,
      sy = 262 + row * 150;
    c.textAlign = side ? "right" : "left";
    c.fillStyle = t3;
    c.font = `600 24px ${font}`;
    c.fillText(l, sx, sy);
    c.fillStyle = text;
    c.font = `800 72px ${dfont}`;
    c.fillText(v, sx, sy + 72);
  });
  /* the team's name and the manager, where the round and its date were */
  {
    c.textAlign = "center";
    c.fillStyle = text;
    let nm = b.me,
      f = 46;
    c.font = `800 ${f}px ${dfont}`;
    while (c.measureText(nm).width > PW - 120 && f > 30) {
      f -= 2;
      c.font = `800 ${f}px ${dfont}`;
    }
    c.fillText(nm, W / 2, 598);
    if (b.mgr) {
      c.fillStyle = t2;
      c.font = `500 32px ${font}`;
      c.fillText(b.mgr, W / 2, 644);
    }
  }
  /* the cards: three columns, the middle one sits half a card lower (cards 0 and 3 left, 2 middle, 1 and 4 right) */
  /* the same proportions as the board on screen: each card a quarter of the width, the same gaps and side margins */
  const gap = 18,
    cw = CW,
    ch = CH,
    y0 = 690,
    x0 = (W - (3 * cw + 2 * gap)) / 2,
    col = (k) => x0 + k * (cw + gap);
  const pos = [
    [col(0), y0],
    [col(2), y0],
    [col(1), y0 + (ch + gap) / 2],
    [col(0), y0 + ch + gap],
    [col(2), y0 + ch + gap],
  ];
  for (let k = 0; k < b.cards.length; k++) await drawFifa(c, b.cards[k], pos[k][0], pos[k][1], cw, ch, '"Barlow Condensed",sans-serif');
  c.textAlign = "center";
  c.fillStyle = t3;
  c.font = `500 26px ${font}`;
  c.fillText("fantasyorientering.se", W / 2, H - 70);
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
