# Fantasy Orientering

Pick 10 orienteers for €10,000 (an A team of five that scores double and a B team of five), score on real results from
liveresultat.orientering.se. Live at [www.fantasyorientering.se](https://www.fantasyorientering.se/).

```
src/         the site's sources: page.html, css/, js/, engine.js (the scoring)
index.html   the built site (make build), with villkor/ and integritet/
pipeline/    nightly data: fetch results, score, price, publish game.json on the data branch
supabase/    database migrations and server functions (accounts, squads, leagues)
admin/       the admin dashboard
tests/       scoring rules, source checks, every page in a browser
```

`make build` builds, `make test` tests, `make data && make serve` runs it locally. [CLAUDE.md](CLAUDE.md) explains how
the parts fit together, the rules to follow and where everything is.
