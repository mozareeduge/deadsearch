# DeadSearch — sync model

Local build is the source of truth. GitHub Pages is a read-only mirror.

## Repo

`https://github.com/mozareeduge/deadsearch` (branch `main`)

The local Three.js build lives in `docs/` at repo root and is served by GitHub Pages from `main /docs`:

`https://mozareeduge.github.io/deadsearch/` → `docs/index.html`

## Deploy (push-to-deploy)

From this repo root, the source of truth is:

```
others/deadsearch-figma/local/
  index.html  main.js  style.css  geometry.js
```

To publish a change, copy `others/deadsearch-figma/local/` into `docs/` of the `deadsearch` repo, then:

```
git add docs
git commit -m "describe the change"
git push main
```

`git push main` rebuilds GitHub Pages (static deploy from `docs/`). Pages is read-only; local is source of truth.

## Offline use

No build step. Open `others/deadsearch-figma/local/index.html` directly in a browser,
or serve it locally:

```
python -m http.server 8000
# then open http://localhost:8000/others/deadsearch-figma/local/index.html
```

## Direction of sync

local `main` → GitHub Pages (one-way mirror). Pages is never edited directly;
Figma is cloud-only and not part of the local↔cloud sync.
