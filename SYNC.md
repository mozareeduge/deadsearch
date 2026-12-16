# DeadSearch — sync model

Local build is the source of truth. GitHub Pages is a read-only mirror.

## Deploy

From the repo root:

```
git add others/deadsearch-figma/local .github SYNC.md
git commit -m "describe the change"
git push main
```

`git push main` triggers the GitHub Actions workflow (`.github/workflows/pages.yml`),
which copies `others/deadsearch-figma/local/` and deploys it to GitHub Pages.

## Pages URL

`https://mozareeduge.github.io/deadsearch/`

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
