// Quick checks of the sources, no browser needed:  node --test tests/source.test.js
const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("fs"),
  path = require("path"),
  vm = require("vm"),
  { spawnSync } = require("child_process");
const ROOT = path.join(__dirname, ".."),
  files = (dir) =>
    fs
      .readdirSync(path.join(ROOT, dir))
      .sort()
      .map((f) => path.join(dir, f)),
  read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const JS = files("src/js"),
  CSS = [...files("src/css/site"), "src/css/fonts.css", "src/css/gate.css", "src/css/demo.css"];

test("every script file is complete on its own, and all of them together make one valid script", () => {
  JS.forEach((f) => new vm.Script(read(f), { filename: f }));
  // also finds a name declared in two files
  new vm.Script(["const D={};", read("src/engine.js"), ...JS.map(read)].join("\n"), { filename: "all of src/js" });
});
test("braces match in every style file (one too many makes the browser skip the next rule)", () => {
  for (const f of CSS) {
    const css = read(f).replace(/\/\*[\s\S]*?\*\/|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, (m) => m.replace(/[^\n]/g, " "));
    let depth = 0;
    [...css].forEach((c, i) => {
      depth += c === "{" ? 1 : c === "}" ? -1 : 0;
      assert.ok(depth >= 0, `${f}:${css.slice(0, i).split("\n").length}: one } too many`);
    });
    assert.equal(depth, 0, `${f}: a } is missing`);
  }
});
test("the pictures and fonts the page uses exist", () => {
  for (const f of ["src/page.html", ...CSS, ...JS])
    for (const [, p] of read(f).matchAll(/((?:maps|img|icons|fonts|vendor)\/[\w.-]+\.(?:jpg|png|woff2|js))/g))
      assert.ok(fs.existsSync(path.join(ROOT, p)), `${f}: ${p}`);
});
test("index.html and the legal pages are built from the current sources", () => {
  const r = spawnSync("python3", ["pipeline/scripts/assemble.py", "--check"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
