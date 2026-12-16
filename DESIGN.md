---
title: DeadSearch
artist: Mozare (Mohammad Zare)
version: 0.1
status: study, first browser edition
created: 2026-12-15
medium: browser-native relational sculpture; found computational form
---

# DeadSearch — design record

## 1. What the work is

`DeadSearch` is the real name of the software module behind the public grave search of سامانه بهشت زهرا, Tehran's Behesht-e Zahra cemetery (`/bzo`, DNN control `dnn$ctr1877$DeadSearch$…`). Nobody wrote it for this work. The work passes through that interface to how the machine models real things: its entity–relationship model, 10 entities and 9 relations, reconstructed from observed code on 13 Dec 2026.

**The diagram is the artwork.** It does not illustrate a story about the cemetery. Names, identifiers, numbers and structure are found, not written for the piece.

Five translations already happened before the artist arrived; the work adds the sixth and lets the others show:

1. reality → a data model (a person becomes `DECEASED`, a place becomes `SECTION`)
2. model → procedures (`myFunction()`, `routing(part)`)
3. procedures → an interface (the `/bzo` form)
4. the observed interface → a reconstructed model (`research/source/ERD.md`)
5. the model → calculated properties (`research/source/centrality.py`)
6. those → a space a visitor can enter (this work)

## 2. Technique (the practice this belongs to)

| Technique | In DeadSearch |
|---|---|
| Found language | `DeadSearch` as the title, capitals untouched; `txtname` keeps its small `n` |
| Found procedure | `routing(part)` with its 176 cases and its empty `default:` |
| Found structure | the reconstructed entity system itself |
| Analytical composition | the five indices change the form; the k-core result is kept although it shows nothing |

Working name for the whole: **structural appropriation / found computational form.** The artist does not add a statement about the material; the artist changes the conditions under which an existing structure becomes perceptible. Relations in the practice: *UNHAPPY Scenario* (found system language), *The Black Bird* (every source, name and relation has an address; research annex with computed indices), *Power Outage* (nothing is simulated).

## 3. The audience experience (score)

One page, no build, no network, no storage. Desktop and phone.

### 3.1 Threshold
The page opens on the **field**: the whole model, drafting-film ground, `DeadSearch` top left. Nothing is selected, nothing moves by itself, no instruction is written. The cursor and focus ring are the only invitation.

### 3.2 Field — the whole model
- Ten thin transparent volumes in real 3D (line drawing, oblique architectural projection). Relations are 1 px threads with a small open arrowhead, in FK direction.
- Each volume shows its identifier and, smaller, its Persian name.
- **Orbit:** drag on empty film (or arrow keys) turns the model; seen from behind, depth recedes the other way, text never mirrors.
- **Index line**, bottom left: `Betweenness · Degree · PageRank · Harmonic · K-core`. Choosing one re-forms the same object (900 ms, ease in-out). Entities and relations never change.

| Index | Acts on | What the visitor can find |
|---|---|---|
| Betweenness (opening) | depth of each volume = 160 px × value | `BURIAL` deepest; `DECEASED` and three others are flat sheets (0.000) |
| Degree | number of parallel sheets 1/2/3 | `SECTION` and `BURIAL` have three |
| PageRank | height: weight sinks | `CEMETERY_ORG` lies lowest — a known artefact of directed PageRank, kept |
| Harmonic | size of the face | `BURIAL` largest, `VISITOR` smallest |
| K-core | nothing | ten identical volumes; every value is 1. The empty result is the finding |

### 3.3 Approach — inside one entity
Click/Enter on a volume: the camera comes close (1100 ms). The front face grows, its inside becomes readable:
- identifier left, Persian name right;
- found strings, one per line (from `data/model.json`); **blank** for `GRAVE`, `MATCH`, `CEMETERY_ORG` — no fragment was observed, so nothing is written;
- four numbers: Degree, Betweenness, PageRank, Harmonic;
- around it only its direct neighbours, joined by their threads. Clicking a neighbour **traverses** to it. Clicking empty film or `Escape` goes back one step; `DeadSearch` returns to the field.
- The address bar keeps the position (`#BURIAL`), so a place in the model can be linked.

Suggested path the work does not announce: `DECEASED → BURIAL → GRAVE → ROW_IN_SECTION → SECTION → ROUTE_TARGET → routing unfolded`.

**`DECEASED`.** The person the search is for is a flat sheet at the edge of the model (betweenness 0.000, composite rank 9/10). Under `txtname` and `txtFamily`, a thread leaves `txtFatherName` and simply stops: no arrowhead, no box, no interaction. The father's name is a string, not an entity; the visitor cannot go there.

### 3.4 Opened structures
- **BURIAL removed** — from the fraction inside `BURIAL`. The volume disappears (no ghost). The model falls into three parts of 5, 3 and 1 entities, which drift apart; their cut threads point to where it was. In the empty place stands only `23/36`.
- **routing unfolded** — from `routing(part)` in `SECTION` or `ROUTE_TARGET`. The relation leaves the diagram and becomes code: `routing(part)` → `Loc = part.toString()` → exactly 176 parallel lines (unnumbered) → one line carries `add = "35.527031,51.381037"` on to `window.open` (nothing is opened). Below, apart, `default:` followed by empty space.
- **ROW numbering** — from a مکرر string. One number line to scale with 2, 148, 502, 648; two equal spans of 500. ۲ مکرر under 502, ۱۴۸ مکرر under 648; `خارج از ردیف‌های مصوب` low right. Click the line: the distance folds away (502 behind 2, 648 behind 148), and back.

### 3.5 Research layer
The source line bottom right, `/bzo · سامانه بهشت زهرا`, opens the **research annex** (`research/`). The artwork itself stays wordless; all explanation lives in the annex. The annex is the second half of the experience: a reader who wants to know *how* can verify every number and every string.

## 4. Drawing system

| Token | Value | Use |
|---|---|---|
| `film` | `#E2E7E6` | ground and face fill (88%) |
| `ink` | `#12181A` | names, found strings, numbers, faces, threads |
| `secondary` | `#566062` | Persian in the field, inactive indices, source line |
| `line` | `#8C9798` | depth edges, the 176 case lines; never text |
| `here` | `#1D36C9` | current position, hover, focus — the only colour |

Type: monospace for Latin/code/numerals (Fragment Mono if installed, else `ui-monospace, Consolas, monospace`); Noto Naskh Arabic (embedded, OFL) for Persian, RTL, no letter-spacing; in `۲ مکرر` the numeral sits on the right. One weight. No circles, glow, gradients, particles, shadows, rounded corners, icons, cards, sidebars, legends, tooltips. No imagery of death.

## 5. Ethics and evidence

- No personal records. No names, dates or graves of real people. The only coordinate shown is the single example string quoted in the source study; the other 175 are not reproduced.
- The page makes **no network call** and writes nothing (no analytics, cookies, storage).
- Every claim carries its status: **observed** (seen on the live page), **inferred**, **unknown**. Entity names are model terms; only the identifiers in ERD.md §0.5 belong to the page.
- The proposed normalised schema (ERD.md §5) is not in the artwork; it is our engineering, not the found arrangement.

## 6. Open (known unknowns)

Real table names and database engine; why codes are missing from the switch; whether the results-table row is the cemetery row; whether queries are logged. An HTML witness of the page is held privately, not in this repository.

## 7. Repository

```
index.html            the work (self-contained; reads nothing at runtime)
research/index.html   research annex
research/source/      ERD.md, CENTRALITY.md, centrality.py (reproduce: python centrality.py)
data/                 model.json (the work's data), centrality.json/.csv (computed)
assets/fonts/         Noto Naskh Arabic (OFL)
tests/                Playwright checks
```
