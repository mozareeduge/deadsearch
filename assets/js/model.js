window.MODEL = {
  "title": "DeadSearch",
  "source": {
    "system_fa": "سامانه بهشت زهرا",
    "path": "/bzo",
    "url": "https://beheshtezahra.tehran.ir/bzo",
    "module": "DeadSearch",
    "dnn_pattern": "dnn$ctr1877$DeadSearch$<name>",
    "inspected": "2026-12-13"
  },
  "indices": ["Betweenness", "Degree", "PageRank", "Harmonic", "K-core"],
  "entities": [
    {"id": "CEMETERY_ORG", "fa": "سازمان آرامستان", "degree": 1, "betweenness": 0.0, "pagerank": 0.206, "harmonic": 0.366, "kcore": 1, "pos": [-3.4, -1.7, -0.5], "found": [], "status": "conceptual"},
    {"id": "SECTION", "fa": "قطعه", "degree": 3, "betweenness": 0.417, "pagerank": 0.186, "harmonic": 0.522, "kcore": 1, "pos": [-2.15, -0.75, 0], "found": ["txtPart", "routing(part)", "Loc", "add"], "status": "conceptual; page says Part"},
    {"id": "ROW_IN_SECTION", "fa": "ردیف", "degree": 2, "betweenness": 0.5, "pagerank": 0.114, "harmonic": 0.513, "kcore": 1, "pos": [-1.2, 0.25, 0.3], "found": ["502|۲ مکرر", "648|۱۴۸ مکرر"], "status": "conceptual; مکرر observed in page text"},
    {"id": "GRAVE", "fa": "قبر", "degree": 2, "betweenness": 0.556, "pagerank": 0.077, "harmonic": 0.528, "kcore": 1, "pos": [-0.1, 0.7, 0.5], "found": [], "status": "inferred"},
    {"id": "BURIAL", "fa": "دفن", "degree": 3, "betweenness": 0.639, "pagerank": 0.069, "harmonic": 0.574, "kcore": 1, "pos": [1.0, 0.65, 0], "found": ["(5×3)+(5×1)+(3×1) / C(9,2) = 23/36"], "status": "conceptual junction; fraction is a calculation, not a found string"},
    {"id": "DECEASED", "fa": "متوفی", "degree": 1, "betweenness": 0.0, "pagerank": 0.077, "harmonic": 0.396, "kcore": 1, "pos": [2.45, 1.8, -0.25], "found": ["txtname", "txtFamily", "txtFatherName"], "status": "conceptual; fields observed"},
    {"id": "ROUTE_TARGET", "fa": "مقصد مسیر", "degree": 1, "betweenness": 0.0, "pagerank": 0.048, "harmonic": 0.366, "kcore": 1, "pos": [-2.7, 0.95, 1.1], "found": ["routing(part)", "window.open"], "status": "proxy for an observed function; not stored"},
    {"id": "MATCH", "fa": "تطبیق", "degree": 2, "betweenness": 0.389, "pagerank": 0.048, "harmonic": 0.498, "kcore": 1, "pos": [2.1, -0.5, 0.1], "found": [], "status": "conceptual; no join table observed"},
    {"id": "SEARCH_QUERY", "fa": "پرس‌وجو", "degree": 2, "betweenness": 0.222, "pagerank": 0.069, "harmonic": 0.439, "kcore": 1, "pos": [3.0, -1.5, 0.5], "found": ["myFunction()", "btnSearch"], "status": "conceptual; storage not established"},
    {"id": "VISITOR", "fa": "مراجعه‌کننده", "degree": 1, "betweenness": 0.0, "pagerank": 0.106, "harmonic": 0.332, "kcore": 1, "pos": [3.8, -0.5, -1.5], "found": ["/bzo"], "status": "anonymous; not stored"}
  ],
  "edges": [
    ["SECTION", "CEMETERY_ORG", "1:N"],
    ["ROW_IN_SECTION", "SECTION", "1:N"],
    ["GRAVE", "ROW_IN_SECTION", "1:N"],
    ["BURIAL", "GRAVE", "1:N"],
    ["BURIAL", "DECEASED", "1:N"],
    ["ROUTE_TARGET", "SECTION", "0..1"],
    ["SEARCH_QUERY", "VISITOR", "1:N"],
    ["MATCH", "SEARCH_QUERY", "0:N"],
    ["MATCH", "BURIAL", "0:N"]
  ],
  "burial_removed": {"components": [5, 3, 1], "pairs": 23, "of": 36, "value": 0.639},
  "routing": {
    "fn": "routing(part)",
    "lines": ["Loc = part.toString()", "add = \"35.527031,51.381037\"", "window.open"],
    "cases": 176,
    "default": "default:",
    "note": "case for add string is 504 per ERD.md §3b; the other 175 coordinates are not reproduced"
  },
  "repeat_rows": {"pairs": [[2, 502, "۲ مکرر"], [148, 648, "۱۴۸ مکرر"]], "caption_fa": "خارج از ردیف‌های مصوب"}
}
;
