// Opens the built index.html in Chromium and walks through every page, sheet and role on phone and desktop.
//   node tests/site.js                     smoke test: fails on JavaScript errors, empty pages or missing sheets
//   node tests/site.js --save DIR          the same, and saves every state (markup + computed styles) to DIR
//   node tests/site.js --compare DIR       the same, and compares every state with DIR: what did my change affect?
//   --shots DIR also writes screenshots; --root DIR tests another checkout; --only TEXT limits the states
// Nothing leaves the machine: the data comes from tests/.cache (fetched once from the data and demo branches) and
// every other outside request is refused. The clock and the random numbers are fixed, so two runs are identical.
const fs = require("fs"),
  path = require("path"),
  http = require("http"),
  zlib = require("zlib");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright");

const arg = (name) => {
  const i = process.argv.indexOf("--" + name);
  return i < 0 ? null : process.argv[i + 1];
};
const REPO = path.join(__dirname, ".."),
  ROOT = path.resolve(arg("root") || REPO),
  CACHE = path.join(__dirname, ".cache");
const SAVE = arg("save"),
  COMPARE = arg("compare"),
  SHOTS = arg("shots"),
  ONLY = arg("only");
const NOW = arg("now") || "2026-12-22T12:00:00+01:00";

// the published data, one copy per branch (delete tests/.cache to get fresh copies)
function cached(branch, file) {
  const to = path.join(CACHE, file);
  if (!fs.existsSync(to)) {
    fs.mkdirSync(CACHE, { recursive: true });
    execFileSync("git", ["fetch", "-q", "--depth", "1", "origin", branch], { cwd: REPO });
    fs.writeFileSync(to, execFileSync("git", ["show", "FETCH_HEAD:" + file], { cwd: REPO, maxBuffer: 1 << 28 }));
  }
  return to;
}
const DATA = { "game.json": cached("data", "game.json"), "live.json": cached("demo", "live.json") };

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const f = p === "/pipeline/build/data.json" ? DATA["game.json"] : path.join(ROOT, p);
  if ((!f.startsWith(ROOT) && !f.startsWith(CACHE)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(r);
});

// ---- the states: a page address, a role and what to do there (run inside the page, where the game's variables are) ----
const TABS = ["home", "team", "rounds", "leagues", "rules", "profile"];
const role = (r) =>
  `document.documentElement.classList.remove("gated");` +
  (r === "guest"
    ? `dbOk=false;cloud.uid=null;cloud.admin=false;showAdmin=false;mgrName="";myTeam="";`
    : `dbOk=true;cloud.uid="demo-user";cloud.email="demo@exempel.se";mgrName="Demo";myTeam="Demolaget";cloud.admin=showAdmin=${r === "admin"};if(plan.squad.length<D.squad)autoFill();`);
const page = (t) => `tab=${JSON.stringify(t)};render();scrollTo(0,0);`;
const SHEETS = {
  menu: "infoMenu()",
  points: `infoSheet("points")`,
  more: `infoSheet("more")`,
  data: `infoSheet("data")`,
  terms: `infoSheet("terms")`,
  privacy: `infoSheet("privacy")`,
  contact: `infoSheet("contact")`,
  runner: "profile(0)",
  chips: "chipSheet()",
  week: "weekSheet()",
  feedback: "fbSheet()",
  password: "pwSheet()",
};
const GROUPS = [
  { name: "gate", url: "/?sandbox=1", steps: { closed: `document.documentElement.classList.add("gated")` } },
  {
    name: "guest",
    url: "/?sandbox=1",
    setup: role("guest"),
    tabs: TABS,
    sheets: ["menu", "points", "more", "data", "terms", "privacy", "contact", "runner"],
  },
  {
    name: "user",
    url: "/?sandbox=1",
    setup: role("user"),
    tabs: TABS,
    sheets: ["runner", "chips", "week", "feedback", "password"],
  },
  { name: "admin", url: "/?sandbox=1", setup: role("admin"), tabs: ["home", "profile"] },
  {
    name: "tour",
    url: "/?sandbox=1",
    setup: role("user"),
    steps: Object.fromEntries(
      ["start", "buy", "move", "boost", "lock", "leagues", "join", "end"].map((s, k) => [
        s,
        k ? `document.querySelector("#tour .tr-go").click()` : "tourStart()",
      ]),
    ),
  },
  {
    name: "demo",
    url: "/?demo=live",
    tabs: TABS,
    sheets: ["menu", "points", "runner", "chips", "week"],
    steps: {
      card: `tab="team";render();document.querySelector("#view .sq-a [data-cmenu]").click()`,
      league: `tab="leagues";lgOpen="DEMO-LIGA";render()`,
      manager: `managerSheet("DEMO-LIGA","b",null)`,
      visitor: "demoOut()",
    },
  },
  { name: "motion", url: "/?sandbox=1", motion: true, setup: role("user"), tabs: ["home", "team", "rounds"], sheets: ["runner"] }, // with every animation on: only looked at for errors
  { name: "packs", url: "/?demo=live&packs=1", steps: { home: page("home"), packs: `tab="packs";render()`, team: page("team") } },
];
const DEVICES = { phone: { width: 390, height: 844 }, desktop: { width: 1280, height: 860 } };

// everything there is to see on the page: its markup, and the computed style of every element and its ::before/::after
function snapshot() {
  // whatever is still moving is moved to its end first (endless animations cannot be, and are the same every time)
  document.getAnimations().forEach((x) => {
    try {
      x.finish();
    } catch (e) {}
  });
  const seen = new Map(),
    styles = [],
    els = [],
    id = (s) => {
      if (!seen.has(s)) {
        seen.set(s, styles.length);
        styles.push(s);
      }
      return seen.get(s);
    };
  const css = (el, ps) => {
    const c = getComputedStyle(el, ps);
    if (ps && c.content === "none") return "";
    let s = "";
    for (const p of c) if (!p.startsWith("--")) s += p + ":" + c.getPropertyValue(p) + ";";
    return s;
  };
  for (const el of document.body.querySelectorAll("*")) {
    if (/^(SCRIPT|STYLE)$/.test(el.tagName)) continue;
    els.push([
      el.tagName.toLowerCase() +
        (el.id ? "#" + el.id : "") +
        (typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).join(".") : ""),
      id(css(el)),
      id(css(el, "::before")),
      id(css(el, "::after")),
    ]);
  }
  const b = document.body.cloneNode(true);
  b.querySelectorAll("script,style").forEach((x) => x.remove());
  return { html: b.innerHTML, els, styles };
}
function differences(a, b) {
  const out = [];
  if (a.html !== b.html) {
    let i = 0;
    while (a.html[i] === b.html[i]) i++;
    out.push(
      `markup differs at ${i}:\n      was ${JSON.stringify(a.html.slice(Math.max(0, i - 40), i + 100))}\n      now ${JSON.stringify(b.html.slice(Math.max(0, i - 40), i + 100))}`,
    );
  }
  if (a.els.length !== b.els.length) return out.concat(`${a.els.length} elements, now ${b.els.length}`);
  const props = (s) => new Map(s.split(/;(?=[a-z][a-z-]*:|$)/).map((x) => [x.slice(0, x.indexOf(":")), x.slice(x.indexOf(":") + 1)]));
  const found = new Map();
  a.els.forEach((x, k) =>
    [1, 2, 3].forEach((n) => {
      const s = a.styles[x[n]],
        t = b.styles[b.els[k][n]];
      if (s === t) return;
      const p = props(s),
        q = props(t),
        d = [...new Set([...p.keys(), ...q.keys()])].filter((z) => p.get(z) !== q.get(z)).map((z) => `${z}: ${p.get(z)} → ${q.get(z)}`);
      found.set(x[0] + ["", "", "::before", "::after"][n], d.slice(0, 5).join("; "));
    }),
  );
  [...found].slice(0, 8).forEach(([k, v]) => out.push(`style of ${k}: ${v}`));
  if (found.size > 8) out.push(`… and ${found.size - 8} more elements`);
  return out;
}

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  [SAVE, SHOTS].filter(Boolean).forEach((d) => fs.mkdirSync(d, { recursive: true }));
  const browser = await chromium.launch();
  let bad = 0,
    n = 0;
  const fail = (name, msg) => {
    bad++;
    console.log(`FAIL ${name}: ${msg}`);
  };
  const run = async (dev, viewport, g) => {
    const steps = Object.entries({
      ...Object.fromEntries((g.tabs || []).map((t) => [t, page(t)])),
      ...Object.fromEntries((g.sheets || []).map((s) => ["sheet-" + s, SHEETS[s]])),
      ...g.steps,
    }).filter(([s]) => !ONLY || `${dev}-${g.name}-${s}`.includes(ONLY));
    if (!steps.length) return;
    const ctx = await browser.newContext({
      viewport,
      reducedMotion: g.motion ? "no-preference" : "reduce",
      locale: "sv-SE",
      timezoneId: "Europe/Stockholm",
    });
    await ctx.clock.setFixedTime(new Date(NOW));
    await ctx.addInitScript(() => {
      let s = 1;
      Math.random = () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
      };
    });
    await ctx.route(
      (u) => u.origin !== base,
      (r) => {
        const f = /\/(game|live)\.json/.exec(r.request().url());
        return f ? r.fulfill({ path: DATA[f[1] + ".json"], headers: { "Access-Control-Allow-Origin": "*" } }) : r.abort();
      },
    );
    const p = await ctx.newPage();
    let errs = [];
    p.on("pageerror", (e) => errs.push(e.message + (/\n\s*at .*/.exec(e.stack || "") || [""])[0].trim()));
    await p.goto(base + g.url);
    await p.waitForFunction(() => {
      try {
        return typeof doAuth === "function" && document.getElementById("view").children.length > 0;
      } catch (e) {
        return false;
      }
    });
    if (g.setup) await p.evaluate(g.setup);
    for (const [step, code] of steps) {
      const name = `${dev}-${g.name}-${step}`;
      n++;
      await p.evaluate("closeModal()");
      await p.waitForTimeout(350); // a sheet leaves with an animation
      try {
        await p.evaluate(code);
      } catch (e) {
        fail(name, e.message.split("\n")[0]);
      }
      await p.waitForTimeout(500);
      if (errs.length) {
        fail(name, errs.join(" | "));
        errs = [];
      }
      const empty = await p.evaluate(
        (sheet) => !document.querySelector(sheet ? "#modal .sheet, #modal .modal" : "#view > *"),
        step.startsWith("sheet-") || step === "manager",
      );
      if (empty) fail(name, "nothing is shown");
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + ".png"), fullPage: !step.startsWith("sheet-") });
      if ((SAVE || COMPARE) && !g.motion) {
        const f = name + ".json.gz",
          shot = async () => {
            const s = await p.evaluate(snapshot);
            s.html = s.html.replaceAll(base, "");
            s.styles = s.styles.map((x) => x.replaceAll(base, ""));
            return s;
          };
        if (SAVE) fs.writeFileSync(path.join(SAVE, f), zlib.gzipSync(JSON.stringify(await shot()), { level: 1 }));
        if (COMPARE) {
          const o = path.join(COMPARE, f);
          if (!fs.existsSync(o)) fail(name, "not in the saved copy");
          else {
            const was = JSON.parse(zlib.gunzipSync(fs.readFileSync(o)));
            let d = differences(was, await shot());
            if (d.length) {
              await p.waitForTimeout(1200);
              d = differences(was, await shot());
            } // something may still have been moving
            if (d.length) fail(name, "changed\n    " + d.join("\n    "));
          }
        }
      }
    }
    await ctx.close();
  };
  const jobs = Object.entries(DEVICES).flatMap(([dev, v]) => GROUPS.map((g) => () => run(dev, v, g)));
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (jobs.length) await jobs.shift()();
    }),
  );
  await browser.close();
  server.close();
  console.log(bad ? `${bad} problems in ${n} states` : `${n} states OK${COMPARE ? ", identical to the saved copy" : ""}`);
  process.exit(bad ? 1 : 0);
})();
