# make build   src/ -> index.html, villkor/, integritet/
# make test    quick checks, then every page in a browser (about a minute)
# make check   only the quick checks
# make serve   the site on http://localhost:8000 (game data: make data)
# make format  the project's code style for JavaScript
.PHONY: build check test serve data format

build:
	python3 pipeline/scripts/assemble.py

check: build
	node --test tests/source.test.js tests/engine.test.js

test: check
	node tests/site.js

data:
	mkdir -p pipeline/build && curl -fsS https://raw.githubusercontent.com/maltehallman-debug/Orienteering-Fantasy/data/game.json -o pipeline/build/data.json

serve: build
	python3 -m http.server 8000

format:
	npx --yes prettier@3 --write "src/js/*.js" src/engine.js "pipeline/scripts/*.js" "tests/*.js"
