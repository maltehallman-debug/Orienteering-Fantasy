/* ---- a runner photo without its background (MAP): a small model finds the person, here in the browser, so the photo is not sent
   anywhere for it. It is fetched only when someone picks a photo. Whatever goes wrong, the plain photo is used and fades into the card ---- */
const CUT_DIR = "vendor/selfie-segmentation-0.1.1675465747/";
let cutModel = null;
const cutWait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("slow")), ms))]);
function cutLoad() {
  if (!cutModel)
    cutModel = new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = CUT_DIR + "selfie_segmentation.js";
      s.onload = () => {
        const m = new SelfieSegmentation({ locateFile: (f) => CUT_DIR + f });
        m.setOptions({ modelSelection: 0 });
        m.initialize().then(() => ok(m), no);
      };
      s.onerror = () => no(new Error("load"));
      document.head.appendChild(s);
    }).catch((e) => {
      cutModel = null;
      throw e;
    });
  return cutModel;
}
/* a second model finds the one person at a place in the photo, also when people hold on to each other. Without it (an old
   browser, a slow line) the photo has everybody in it that hangs together */
const PICK_DIR = "./vendor/mediapipe-vision-0.10.21/";
let pickModel = null;
function pickLoad() {
  if (!pickModel)
    pickModel = import(PICK_DIR + "vision_bundle.mjs")
      .then((v) =>
        v.InteractiveSegmenter.createFromOptions(
          { wasmLoaderPath: PICK_DIR + "vision_wasm_internal.js", wasmBinaryPath: PICK_DIR + "vision_wasm_internal.wasm" },
          {
            baseOptions: { modelAssetPath: PICK_DIR + "magic_touch.tflite", delegate: "CPU" },
            outputConfidenceMasks: true,
            outputCategoryMask: false,
          },
        ),
      )
      .catch((e) => {
        pickModel = null;
        throw e;
      });
  return pickModel;
}
/* the mask (0 to 1) of the person at `at` ({x, y}, shares of the picture) */
async function pickPerson(c, at) {
  const m = await cutWait(pickLoad(), 40000),
    r = m.segment(c, { keypoint: at }),
    k = r.confidenceMasks[0],
    a = Float32Array.from(k.getAsFloat32Array());
  r.close();
  if (a.length !== c.width * c.height) throw new Error("mask");
  return a;
}
/* where to press when nobody has: the thickest place of the biggest figure, a little rather in the middle of the photo */
function pickSpot(m, w, h) {
  const d = new Float32Array(w * h);
  let best = 0,
    at = null;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (m[k] < 0.5) continue;
      d[k] = 1 + (x && y ? Math.min(d[k - 1], d[k - w], d[k - w - 1]) : 0);
      /* d is the side of the biggest filled square that ends here */
      const cx = x - d[k] / 2,
        v = d[k] * (1 - 0.5 * Math.abs(cx / w - 0.5));
      if (v > best) {
        best = v;
        at = { x: cx / w, y: (y - d[k] / 2) / h };
      }
    }
  return at;
}
/* the mean of every (2r+1)² square, in two passes */
function cutBox(a, w, h, r) {
  const t = new Float32Array(a.length),
    o = new Float32Array(a.length);
  for (let y = 0; y < h; y++) {
    let s = 0;
    const L = y * w;
    for (let x = -r; x < w; x++) {
      if (x + r < w) s += a[L + x + r];
      if (x - r - 1 >= 0) s -= a[L + x - r - 1];
      if (x >= 0) t[L + x] = s / (Math.min(w - 1, x + r) - Math.max(0, x - r) + 1);
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y < h; y++) {
      if (y + r < h) s += t[(y + r) * w + x];
      if (y - r - 1 >= 0) s -= t[(y - r - 1) * w + x];
      if (y >= 0) o[y * w + x] = s / (Math.min(h - 1, y + r) - Math.max(0, y - r) + 1);
    }
  }
  return o;
}
/* the model's mask is coarse: a guided filter pulls its edge to the edges in the photo */
function cutRefine(px, m, w, h) {
  const n = w * h,
    g = new Float32Array(n),
    gg = new Float32Array(n),
    gm = new Float32Array(n),
    r = Math.max(3, Math.round(w / 90));
  for (let k = 0; k < n; k++) {
    g[k] = (px[k * 4] * 0.3 + px[k * 4 + 1] * 0.59 + px[k * 4 + 2] * 0.11) / 255;
    gg[k] = g[k] * g[k];
    gm[k] = g[k] * m[k];
  }
  const mg = cutBox(g, w, h, r),
    mm = cutBox(m, w, h, r),
    vg = cutBox(gg, w, h, r),
    cv = cutBox(gm, w, h, r),
    a = new Float32Array(n),
    b = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    a[k] = (cv[k] - mg[k] * mm[k]) / (vg[k] - mg[k] * mg[k] + 0.0008);
    b[k] = mm[k] - a[k] * mg[k];
  }
  const ma = cutBox(a, w, h, r),
    mb = cutBox(b, w, h, r),
    o = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const v = Math.max(0, Math.min(1, (ma[k] * g[k] + mb[k] - 0.4) / 0.45));
    o[k] = v * v * (3 - 2 * v);
  }
  return o;
}
/* bits of other people at the side go: what does not hang together with the biggest figure is cleared, unless it is
   a good part of its size (people next to each other) */
function cutAlone(al, w, h) {
  const id = new Int32Array(w * h),
    size = [0],
    st = [];
  for (let k = 0; k < id.length; k++) {
    if (id[k] || al[k] < 0.5) continue;
    const n = size.length;
    size.push(0);
    id[k] = n;
    st.push(k);
    while (st.length) {
      const q = st.pop(),
        x = q % w;
      size[n]++;
      for (const t of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w])
        if (t >= 0 && t < id.length && !id[t] && al[t] >= 0.5) {
          id[t] = n;
          st.push(t);
        }
    }
  }
  const min = Math.max(...size) * 0.35,
    r = Math.max(2, Math.round(w / 120)),
    keep = cutBox(
      Float32Array.from(id, (n) => (n && size[n] >= min ? 1 : 0)),
      w,
      h,
      r,
    ); /* with the soft edge round it */
  for (let k = 0; k < al.length; k++) if (keep[k] <= 0 || (id[k] && size[id[k]] < min)) al[k] = 0;
}
/* a file in, and maybe the place of the person in it; a square picture of that person out: { cut, url } with a see-through background, the head
   near the top, and { blob, full }, the same square with the background left in (a file, and small for the lists) */
async function cutPhoto(file, at) {
  const m = await cutWait(cutLoad(), 25000);
  const u = URL.createObjectURL(file),
    img = new Image();
  try {
    img.src = u;
    await img.decode();
    const f = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight)),
      w = Math.round(img.naturalWidth * f),
      h = Math.round(img.naturalHeight * f),
      c = document.createElement("canvas"),
      q = document.createElement("canvas");
    c.width = q.width = w;
    c.height = q.height = h;
    const g = c.getContext("2d", { willReadFrequently: true }),
      qg = q.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    await cutWait(
      new Promise((ok, no) => {
        m.onResults((r) => {
          qg.drawImage(r.segmentationMask, 0, 0, w, h);
          ok();
        });
        m.send({ image: c }).catch(no);
      }),
      15000,
    );
    const D0 = g.getImageData(0, 0, w, h),
      M = qg.getImageData(0, 0, w, h).data,
      raw = new Float32Array(w * h);
    for (let k = 0; k < raw.length; k++) raw[k] = M[k * 4 + 3] / 255;
    const spot = at || pickSpot(raw, w, h);
    let one = null;
    if (spot)
      try {
        one = await pickPerson(c, spot);
      } catch (e) {
        if (at) throw new Error("pick"); /* somebody was chosen, so never everybody instead */
      }
    if (one) {
      /* the first mask has the better edge and hair, the second says whose it is */
      const near = cutBox(
        Float32Array.from(one, (v) => (v > 0.3 ? 1 : 0)),
        w,
        h,
        Math.max(3, Math.round(w / 100)),
      );
      for (let k = 0; k < raw.length; k++) raw[k] = one[k] > 0.9 ? 1 : raw[k] * Math.min(1, near[k] * 2);
    }
    const al = cutRefine(D0.data, raw, w, h);
    cutAlone(al, w, h);
    /* where the person is: rows and columns with enough of them in */
    let x0 = w,
      x1 = 0,
      y0 = h,
      y1 = 0,
      sum = 0;
    const col = new Float32Array(w);
    for (let y = 0; y < h; y++) {
      let s = 0;
      for (let x = 0; x < w; x++) {
        const v = al[y * w + x];
        s += v;
        col[x] += v;
        D0.data[(y * w + x) * 4 + 3] = v * 255;
      }
      sum += s;
      if (s > w * 0.015) {
        y0 = Math.min(y0, y);
        y1 = y;
      }
    }
    for (let x = 0; x < w; x++)
      if (col[x] > h * 0.015) {
        x0 = Math.min(x0, x);
        x1 = x;
      }
    if (sum < w * h * (at ? 0.004 : 0.04) || y1 - y0 < (at ? 30 : 60)) throw new Error("nobody");
    g.putImageData(D0, 0, 0);
    const pw = x1 - x0,
      ph = y1 - y0,
      /* a whole figure is cut at the waist, a portrait keeps all it has */
      side = Math.min(ph, ph > pw * 1.8 ? ph * 0.42 : Math.max(pw * 0.92, ph * 0.7)) / 0.95,
      /* centred on the head: the middle of the top part of the person */
      hh = Math.max(8, Math.round(side * 0.3));
    let hx = 0,
      hs = 0;
    for (let y = y0; y < Math.min(h, y0 + hh); y++)
      for (let x = 0; x < w; x++) {
        const v = al[y * w + x];
        hx += v * x;
        hs += v;
      }
    const cx = hs ? hx / hs : (x0 + x1) / 2,
      o = document.createElement("canvas");
    /* Safari cannot write WebP: it gives PNG instead, which is see-through too but bigger, so it may have to be smaller to
       fit in the photo store (400 kB) */
    let cut = null;
    for (const Z of [512, 400, 300]) {
      o.width = o.height = Z;
      o.getContext("2d").drawImage(c, cx - side / 2, y0 - side * 0.05, side, side, 0, 0, Z, Z);
      cut = await new Promise((ok) => o.toBlob(ok, "image/webp", 0.88));
      if (!cut) throw new Error("encode");
      if (cut.size < 390000) break;
    }
    if (cut.size >= 390000) throw new Error("size");
    /* the same part of the photo with its background, for the small round pictures */
    const n = Math.min(side, w, h),
      z = img.naturalWidth / w,
      bg = document.createElement("canvas");
    bg.width = bg.height = 512;
    bg.getContext("2d").drawImage(
      img,
      Math.max(0, Math.min(w - n, cx - n / 2)) * z,
      Math.max(0, Math.min(h - n, y0 - side * 0.05)) * z,
      n * z,
      n * z,
      0,
      0,
      512,
      512,
    );
    const blob = await new Promise((ok) => bg.toBlob(ok, "image/jpeg", 0.86));
    if (!blob) throw new Error("encode");
    return { at: spot, cut, url: o.toDataURL("image/webp", 0.88), blob, full: bg.toDataURL("image/jpeg", 0.86) };
  } finally {
    URL.revokeObjectURL(u);
  }
}
