# Fantasy Orientering

Fantasy game for Swedish orienteering: pick ten runners for €10,000 (the first team of five counts double, the second team of five; `A` and `B` in the code, "förstalag" and "andralag" on the site) and
score on real results. Live at www.fantasyorientering.se. The site's text is Swedish; code and comments are English.

## How it fits together

- **The site** is one static page. `src/` is assembled into `index.html` by `pipeline/scripts/assemble.py` (plain
  concatenation, no bundler, no npm packages). Vercel deploys every push to `main`.
- **The game data** (runners, results, prices, rounds) is not in the page. `.github/workflows/refresh.yml` runs
  `pipeline/refresh.sh` every night (and every 15 minutes on race days) and publishes `game.json` on the `data` branch.
- **Accounts, squads and leagues** are in Supabase (`supabase/`). The database checks every write.
- **The admin dashboard** is `admin/` (see `admin/README.md`). It shows the site in a frame.

## Commands

| | |
|---|---|
| `make build` | `src/` → `index.html`, `villkor/index.html`, `integritet/index.html` |
| `make check` | build, engine rules and source checks (seconds) |
| `make test` | the same, then every page, sheet and role in a browser (about a minute, needs Playwright) |
| `make data && make serve` | the site on http://localhost:8000 with today's game data |
| `make format` | the JavaScript code style (Prettier, 140 columns). CSS is one rule per line and is not reformatted |

Useful addresses: `?sandbox=1` (nothing saved, no login), `?demo=live` (made-up live week), `?demo=live&packs=1`
(challenges and card packs), `?demo=live&reklam=1` (ads for CourseCraft), `?data=<path>` (another data file).

## Rules

- **Never edit `index.html`, `villkor/` or `integritet/`.** Edit `src/`, run `make build`, commit both.
- **To see exactly what a change affects**, save before and compare after:
  `node tests/site.js --save /tmp/before`, make the change, `make build`, `node tests/site.js --compare /tmp/before`.
  It compares markup and computed styles in every state; a refactoring must report no change. `--shots DIR` saves
  screenshots (not together with `--compare`: taking them changes the markup), `--only phone-user-team` limits it.
- **All of `src/js` runs as one script**: every top-level name is shared by every file and must be unique. Functions can
  be used from anywhere; a top-level `const` or statement only from later files. Keep the numbers in the order.
- **Order is the cascade in `src/css/site`**: later files win. `090-design-system.css` has the tokens (`--ds-*`); use
  them. Change the rule that wins today instead of adding another override at the end.
- **Eight text sizes**: 11 (labels in capitals), 13, 15, 16, 18, 22, 28, 36; only big numbers, page titles and the runner cards have their own. Buttons are written like a sentence, never in capitals. A field is grey and sunk with its label above (`.field`, `.name`).
- **The map theme** (`MAP` in `030-demo-design.js`) is the whole site's look. Every rule is under `.map` (`150-map-stage.css`, `142-map-stage.js`): each page is a control on one course (the week's competitions are the first ones, however many, west to east: `dxCourse()`; a competition's place goes in `DX_PLACES`, without it the week has no map of Sweden), its title stands
  on the navy map, which fades into the white page from its first box down (`STAGE_BOX`); the contours go on over the white (`#paper`), drawn from the same lines. A new page needs a control in `STAGE_TAB`. What stands
  on the map uses `--map-*`. `155-depth.css` gives every element its thickness (`--d-*`, pressed = down by `--h`). Scroll motion uses view timelines: inside `overflow:hidden` they never run, use `clip`.
- `.dx`/`DX` (`src/css/demo.css`, `src/js/030-demo-design.js`) began in the demo and is on for everyone too. What only the demo may do asks for `window.__DEMO`.
- User text always goes through `esc()` before it becomes HTML.
- `src/engine.js` is also run by the nightly scripts (`pipeline/scripts/supabase.js`): scoring must give the same
  answer everywhere. Rule changes need a test in `tests/engine.test.js`.
- Points are stored in tenths and money in tens of euros (172 = €1,720). Saved games use runner ids, never indexes.
- Finished weeks are locked: `build_data.py` copies their points and prices from the published data.
- Eventor is paused (`pipeline/eventor.json`, `EV_LINKS` in `src/page.html`). Birth years never go into the repository.
- A new top-level file or folder that is not part of the site goes in `.vercelignore`.

## Where things are

`src/page.html` is the skeleton: head scripts, beta gate, header, footer, `{{includes}}`. `src/boot.html` + `src/css/boot.css` is the loading screen (gone as soon as
the game is drawn, `bootOff()`); `icons/start/` holds the same flat logo (also the one in the header) per iPhone and iPad size, shown before the page is there. `src/js`, in order:

| File | Contents |
|---|---|
| 005-core | `$`, `esc`, number and date formats, avatars |
| 010-theme-terrain, 020-motion | contour background, press effects |
| 022-spring | `spring()`, the weight of what a finger moves; cards that lean (look in `175-touch-motion.css`) |
| 025-state | saved game, `state`/`plan`/`picks`, round names and locks, prices, tiers |
| 030-demo-design | the `DX` look, the week's course and its places |
| 035-plan | A/B order, boost, auto-save |
| 036-chips | the chips: names, emblems (`chipSvg()`) and cards (`chipCard()`, look in `197-chip-cards.css`) |
| 040-chrome | tabs and their icons (`TAB_ICON`: lines and filled, look in `190-tab-icons.css`), number tiles, glass effect |
| 045-squad-autofill, 050-market, 065-team-view | runner cards, fill the team, runner list with its sorting and filters (look in `195-runner-list.css`; on a phone only whole columns are shown, the rest by scrolling), the team page |
| 055-races-launch | races of a week, launch and legal constants |
| 058-week-calendar | the week calendar: the days on a wheel that stops on whole weeks (`wkWheel()`), races, coming rounds (look in `170-week-calendar.css`) |
| 060-home | start page (visitor and player): the live card, the week's favourites, news (look in `215-home-leagues.css`, also for the leagues page) |
| 062-ads, 063-ad-boxes, 064-app-rival | the tips that take turns in the boxes (`tips(place, "box"/"line")`: photo, rival, app); installing the game, choosing a rival; the demo can show CourseCraft instead (`?demo=live&reklam=1`) |
| 066-saved-teams | named squads under the team (saved with the game, `sets` in `blob()`): save, load, rename |
| 067-runner-card | the runner's card on the map theme (`mapCard()`, look in `160-runner-cards.css`) |
| 070-rounds-board, 075-share-image | points page, share picture |
| 080-packs | challenges and card packs (demo only) |
| 085-profile, 165-welcome-names | profile page (look in `185-profile.css`; its lists are `pfRow()`), names and Google sign-up sheets |
| 090-season-sheets | opening, closing and redrawing sheets, big card, chips menu; `sheetBar()` keeps a sheet's title and ✕ at the top while it scrolls (look in `210-sheets.css`) |
| 096-league-edit | the pen on a league you made: rename it, take a member out, delete it (the rules are in `supabase/migrations/20261222_league_owner.sql`) |
| 095-leagues, 100-badges, 105-live-rivals-week, 110-leagues-rules-info | leagues (starting and joining: `leagueForms()`, in the sheet `newLeagueSheet()` once you have a league), medals, live card, head to head, rules, terms and info sheets |
| 112-rules-page | the rules page as a course, and the points calculator (look in `180-rules.css`, also for the rules and terms sheets in 110) |
| 117-card-flight | the card that flies into the team or the bank when a runner is bought or sold (`tradeFrom()`) |
| 116-price-scrub | drawing a finger along the price curve in the profile to read the price there |
| 115-runner-sheet, 118-photo-cutout, 120-photos-avatar | runner profile, removing a photo's background in the browser (`vendor/selfie-segmentation-*`, and `vendor/mediapipe-vision-*` for the one person who is pressed; stored next to the photo, `photo_submissions.cut`), photo upload |
| 125-admin, 130-admin-instagram | admin cards on the profile page, Instagram pictures |
| 135-page-top, 140-render | hero, `render()`, navigation, DOM morphing, history |
| 142-map-stage | the map behind the top of every page: contours, the course, the runner (an arrow with a trail), the camera |
| 145-site-config | settings from the dashboard, and the bridge to it |
| 150-haptics-eggs-menu, 155-demo-live | header menu, easter eggs, demo league |
| 160-events | the page's main click, key and input handlers (`data-*` attributes) |
| 162-card-drag | dragging a runner's card between the A and the B team (map theme) |
| 163-card-menu | the menu at a card you tap: profile, boost, other team, sell (look in `205-card-menu.css`) |
| 170-cloud, 175-gate, 180-auth-feedback | Supabase sync, beta gate, sign-in, passwords, feedback, joining leagues |
| 183-tour | "Så spelar du": the walk-through on the real pages, one lit thing at a time (`TOUR`), once for a new manager (`tourMaybe()`), from the header menu and from the i in the corner of "Din trupp" (look in `200-tour.css`) |
| 185-boot | start |

`pipeline/scripts`, in the order `refresh.sh` runs them: `parse_comps`, `classes`, `fetch_results` (liveresultat) →
`eventor`, `race_calendar`, `race_entries`, `startlists`, `oringen_ages` (other sources) → `build_dataset` (which races
count, who is who, strength, points) → `build_data` (locked weeks, prices, `build/data.json`) → `sync_locks`,
`award_week1`, `sync_packs` (to the database) → `assemble` (the page). Settings: `pipeline/config/packs.json`,
`pipeline/eventor.json`, `pipeline/lock_overrides.json`, `pipeline/data/*.json`.
