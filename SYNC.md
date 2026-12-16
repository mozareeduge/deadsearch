# DeadSearch on GitHub Pages

[Open the work](https://mozareeduge.github.io/deadsearch/) · [Research annex](https://mozareeduge.github.io/deadsearch/research/)

Pages serves the docs directory on main. Open docs/index.html directly for offline use.
The original SVG drawings are bundled in geometry.js. The browser uses native SVG and local fonts.
The repository root and others/deadsearch-figma/local are earlier editions.

Click an entity to approach it. Click empty space to return, or press Escape.
Drag the opening field to see its reverse. DeadSearch returns to the field.
Follow /bzo for research, sources and reproduction files.

Run the browser checks with Python and Playwright Chromium installed.

    python tests/pages.py
    git add docs
    git commit -m "Update DeadSearch"
    git push origin main
    python tests/pages.py https://mozareeduge.github.io/deadsearch/

