# DeadSearch

**by Mohammad Zare (Mozare) · study, version 0.1 · [Experience the work](https://mozareeduge.github.io/deadsearch/)**

A browser-native relational sculpture: the reconstructed entity–relationship model of `DeadSearch`, the software module behind the public grave search of سامانه بهشت زهرا (`/bzo`), drawn as ten thin transparent volumes joined by nine relations. The diagram is the artwork — names, identifiers, numbers and structure are found, not written for the piece — and five calculated indices (Betweenness, Degree, PageRank, Harmonic, K-core) re-form the same object without changing it. Nothing is simulated and no personal records are shown; the only coordinate reproduced is the single example string quoted in the source study.

**Status:** study, first browser edition, version 0.1. The model was reconstructed from observed code on 13 Dec 2026; see [DESIGN.md](DESIGN.md) §1.

**How to cite:** Zare, M. (2026). *DeadSearch* (Study, v0.1) [Electronic literature / browser artwork]. https://mozareeduge.github.io/deadsearch/

**Rights:** All rights reserved; the source is visible for reading, study and citation only. See [RIGHTS.md](RIGHTS.md). Typeface: Noto Naskh Arabic (OFL), embedded for Persian; Latin, code and numerals in monospace.

---

## How to encounter it

The page opens on the field: the whole model on drafting-film ground, `DeadSearch` top left, nothing selected and nothing moving by itself. Drag on empty film (or use the arrow keys) to orbit the model; seen from behind, depth recedes the other way and text never mirrors. The index line at bottom left — `Betweenness · Degree · PageRank · Harmonic · K-core` — re-forms the same entities and relations over 900 ms: Betweenness sets depth, Degree the number of parallel sheets, PageRank height, Harmonic the size of the face, and K-core, kept although it shows nothing, leaves ten identical volumes.

Click or press Enter on a volume to approach it: its identifier, Persian name, found strings and four numbers become readable, with only its direct neighbours around it. Clicking a neighbour traverses to it; clicking empty film or pressing `Escape` goes back one step, and `DeadSearch` returns to the field. The address bar keeps the position (`#BURIAL`), so a place in the model can be linked. `DECEASED` is a flat sheet at the edge of the model, and under `txtname` and `txtFamily` a thread leaves `txtFatherName` and simply stops — the father's name is a string, not an entity, and there is nowhere to go.

Three opened structures are reached from inside the model: `BURIAL` removed, leaving only `23/36` where the volume was and the model in three parts of 5, 3 and 1 entities; `routing(part)` unfolded from `SECTION` or `ROUTE_TARGET` into exactly 176 parallel lines, one carrying `add = "35.527031,51.381037"` on to `window.open`, with `default:` and empty space below; and ROW numbering, a number line to scale with 2, 148, 502, 648 and the مکرر strings under 502 and 648, which folds the distance away on click and back again.

## The research annex

The source line at bottom right, `/bzo · سامانه بهشت زهرا`, opens the research annex (`research/`). The artwork itself stays wordless; all explanation lives in the annex, the second half of the experience, where every number and every string can be verified. Every claim there carries its status — **observed**, **inferred**, or **unknown** — and the proposed normalised schema is kept there as our engineering, not as part of the found arrangement. The computed indices can be reproduced with `python centrality.py` in `research/source/`.

No personal records are shown: no names, dates or graves of real people. The page makes no network call and writes nothing — no analytics, cookies or storage.

## Relations to other works

An independent composition in conversation with the author's other browser-native works: *UNHAPPY Scenario* (found system language), *The Black Bird* (every source, name and relation has an address; a research annex with computed indices), and *Power Outage* (nothing is simulated). The working name for the whole is structural appropriation / found computational form: the artist does not add a statement about the material, but changes the conditions under which an existing structure becomes perceptible. See [DESIGN.md](DESIGN.md) for the full record.

## Files

```text
index.html              the work (self-contained; reads nothing at runtime)
DESIGN.md               design record: experience score, drawing system, ethics
research/index.html     research annex
research/source/        ERD.md, CENTRALITY.md, centrality.py (reproduce: python centrality.py)
data/                   model.json (the work's data), centrality.json/.csv (computed)
assets/fonts/           Noto Naskh Arabic (OFL)
tests/test_field.py     Playwright checks (desktop + mobile)
CHANGELOG.md            release history
CITATION.cff            formal citation record
RIGHTS.md               rights notice
sitemap.xml / robots.txt
.nojekyll
```

An HTML witness of the source page is held privately by the author; it is deliberately **not** in this public repository.

## Opening locally

Open `index.html` directly in a modern browser (`file://` works), or serve the folder:

```bash
python -m http.server 8000
# then http://localhost:8000/
```

No installation, build step or network access is needed. The work reads nothing at runtime, makes no network call and writes nothing.

## Tests

```bash
python tests/test_field.py   # requires Playwright + Chromium; set CHROMIUM_PATH if needed
```

## Citation

See `CITATION.cff`, or cite:

> Zare, Mohammad. *DeadSearch*. Study, version 0.1, 2026. https://mozareeduge.github.io/deadsearch/

## Rights

Copyright © 2026 Mohammad Zare. See `RIGHTS.md`.
