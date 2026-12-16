(function () {
  'use strict';

  var SVGNS_HREF = '#';

  function scene() {
    return document.getElementById('scene');
  }

  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function entityOf(id) {
    try { return DS.entity(id) || {}; } catch (e) { return {}; }
  }

  function pick(obj, keys) {
    if (!obj) return undefined;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (obj[k] !== undefined && obj[k] !== null) return obj[k];
    }
    return undefined;
  }

  function metric(ent, id, kind) {
    var containers = [
      ent && ent.metrics, ent && ent.values, ent && ent.indices,
      ent && ent.scores, ent && ent.index, ent
    ];
    var keys = {
      degree: ['degree', 'Degree', 'deg', 'd'],
      betweenness: ['betweenness', 'Betweenness', 'betw', 'betweennessCentrality'],
      pagerank: ['pagerank', 'pageRank', 'PageRank', 'pr', 'page_rank'],
      harmonic: ['harmonic', 'Harmonic', 'harm', 'harmonicCentrality']
    }[kind] || [kind];

    var i, v;
    for (i = 0; i < containers.length; i++) {
      v = pick(containers[i], keys);
      if (v !== undefined) return Number(v) || 0;
    }
    // MODEL-level maps, if present
    var maps = [MODEL && MODEL.metrics, MODEL && MODEL.values, MODEL && MODEL.scores, MODEL && MODEL.indices];
    for (i = 0; i < maps.length; i++) {
      if (maps[i] && maps[i][id]) {
        v = pick(maps[i][id], keys);
        if (v !== undefined) return Number(v) || 0;
        if (typeof maps[i][id] === 'number' && kind === 'degree') return maps[i][id];
      }
    }
    return 0;
  }

  function faName(ent) {
    return pick(ent, ['fa', 'persian', 'name_fa', 'nameFa', 'label_fa', 'fa_name', 'name_fa_IR']) || '';
  }

  function foundList(ent) {
    var f = pick(ent, ['found', 'found_strings', 'foundStrings', 'strings', 'fragments', 'observed']);
    if (!f) return [];
    if (typeof f === 'string') return f ? [f] : [];
    return f.slice();
  }

  function edgesList() {
    if (!MODEL) return [];
    return MODEL.edges || MODEL.relations || MODEL.threads || MODEL.links || [];
  }

  function edgeEnds(e) {
    if (!e) return [null, null];
    if (Array.isArray(e)) return [e[0], e[1]];
    var from = pick(e, ['from', 'source', 'referencing', 'referrer', 'a', 'start']);
    var to = pick(e, ['to', 'target', 'referenced', 'reference', 'b', 'end']);
    return [from, to];
  }

  function fmt(n) {
    var v = Number(n) || 0;
    return (Number.isInteger(v) && v >= 1) ? String(v) : v.toFixed(3);
  }

  function textEl(parent, attrs, txt, cls) {
    var a = {};
    for (var k in attrs) a[k] = attrs[k];
    if (cls) a['class'] = cls;
    return DS.el('text', a, txt);
  }

  // Title returns to the field (guarded so re-renders do not stack listeners).
  function bindTitle() {
    var t = document.getElementById('title');
    if (!t || t.dataset.dsApproachBound) return;
    t.dataset.dsApproachBound = '1';
    t.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (DS.state.view === 'field' && !location.hash) return;
      DS.go('#');
    });
  }

  DS.views.approach = function () {
    bindTitle();

    var g = scene();
    if (!g) return;
    var id = DS.state.focus;
    if (!id) return;
    var ent = entityOf(id);
    var fa = faName(ent);
    var found = foundList(ent);

    var betweenness = metric(ent, id, 'betweenness');
    var depth = betweenness * 160 * 2;

    // --- neighbours, classified by true FK direction ---
    var nIds = [];
    try { nIds = (DS.neighbours(id) || []).slice(); } catch (e) { nIds = []; }

    var edges = edgesList();
    var left = [], right = [];
    nIds.forEach(function (nid, idx) {
      var dir = 0; // 1: focus -> nid, -1: nid -> focus
      for (var i = 0; i < edges.length; i++) {
        var ends = edgeEnds(edges[i]);
        if (ends[0] === id && ends[1] === nid) { dir = 1; break; }
        if (ends[0] === nid && ends[1] === id) { dir = -1; break; }
      }
      if (dir < 0) left.push({ id: nid, dir: dir });
      else if (dir > 0) right.push({ id: nid, dir: dir });
      else if (idx % 2 === 0) left.push({ id: nid, dir: 1 });
      else right.push({ id: nid, dir: 1 });
    });

    function spread(list) {
      var top = 210, bottom = 870;
      list.forEach(function (item, i) {
        if (list.length === 1) item.cy = 540;
        else item.cy = top + (bottom - top) * (i / (list.length - 1));
      });
    }
    spread(left); spread(right);

    var BIG = { x: 600, y: 324, w: 720, h: 432, cx: 960, cy: 540 };
    var M = window.innerWidth < 750;
    if (M) { // phone: neighbours above (left list) and below (right list) the face
      [[left, BIG.y - 110], [right, BIG.y + BIG.h + 110]].forEach(function (pair) {
        var arr = pair[0];
        arr.forEach(function (it, i) {
          it.mx = arr.length === 1 ? BIG.cx : BIG.x + 90 + (BIG.w - 180) * (i / (arr.length - 1));
          it.my = pair[1];
        });
      });
    }

    // --- threads first, so faces sit on top ---
    function threadFor(item, side) {
      var nx = side === 'left' ? 120 + 160 : 1640; // near edge of neighbour face
      var bx = side === 'left' ? BIG.x : BIG.x + BIG.w;
      var y1 = item.cy, y2 = item.cy;
      // clamp big-face end to its vertical span
      y2 = Math.max(BIG.y + 24, Math.min(BIG.y + BIG.h - 24, item.cy));
      var x1, x2, yy1, yy2;
      if (M) {
        nx = item.mx; y1 = item.my + (side === 'left' ? 36 : -36);
        bx = Math.max(BIG.x + 24, Math.min(BIG.x + BIG.w - 24, item.mx));
        y2 = side === 'left' ? BIG.y : BIG.y + BIG.h;
      }
      if (item.dir < 0) { // neighbour -> focus
        x1 = nx; yy1 = y1; x2 = bx; yy2 = y2;
      } else { // focus -> neighbour
        x1 = bx; yy1 = y2; x2 = nx; yy2 = y1;
      }
      var line = DS.el('line', {
        x1: x1, y1: yy1, x2: x2, y2: yy2,
        'class': 'thread'
      });
      g.appendChild(line);
    }
    left.forEach(function (it) { threadFor(it, 'left'); });
    right.forEach(function (it) { threadFor(it, 'right'); });

    // --- neighbour faces ---
    function neighbourFace(item, side) {
      var cx = M ? item.mx : (side === 'left' ? 120 + 80 : 1640 + 80);
      var cy = M ? item.my : item.cy;
      var nEnt = entityOf(item.id);
      var nFa = faName(nEnt);
      var nDepth = Math.min(48, metric(nEnt, item.id, 'betweenness') * 160);

      var ng = DS.el('g', {
        'class': 'entity', role: 'button', tabindex: '0', 'aria-label': item.id
      });
      DS.box(ng, cx, cy, 160, 72, nDepth, {});

      var t1 = textEl(ng, {
        x: cx, y: cy - 2, 'text-anchor': 'middle',
        'font-size': '32', fill: 'var(--ink)'
      }, item.id, 'found');
      ng.appendChild(t1);

      if (nFa) {
        var t2 = textEl(ng, {
          x: cx, y: cy + 22, 'text-anchor': 'middle',
          'font-size': '22', fill: 'var(--secondary)', direction: 'rtl'
        }, nFa, 'fa');
        ng.appendChild(t2);
      }

      function go() { DS.go(item.id); }
      ng.addEventListener('click', function (ev) { ev.stopPropagation(); go(); });
      ng.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); }
      });
      g.appendChild(ng);
    }
    left.forEach(function (it) { neighbourFace(it, 'left'); });
    right.forEach(function (it) { neighbourFace(it, 'right'); });

    // --- big face (animated group) ---
    var big = DS.el('g', {});
    g.appendChild(big);

    DS.box(big, BIG.cx, BIG.cy, BIG.w, BIG.h, depth, { here: true });

    var padX = 36;
    var leftX = BIG.x + padX;
    var rightX = BIG.x + BIG.w - padX;

    var idText = textEl(big, {
      x: leftX, y: BIG.y + 54, 'font-size': '38', fill: 'var(--ink)'
    }, id, 'found');
    big.appendChild(idText);

    if (fa) {
      var faText = textEl(big, {
        x: rightX, y: BIG.y + 58, 'text-anchor': 'start',
        'font-size': '44', fill: 'var(--ink)', direction: 'rtl'
      }, fa, 'fa');
      big.appendChild(faText);
    }

    // found strings
    var startY = BIG.y + 118;
    var lineH = 38;
    var fatherLineY = null;

    found.forEach(function (raw, i) {
      var line = String(raw);
      var y = startY + i * lineH;

      if (id === 'DECEASED' && line.indexOf('txtFatherName') !== -1) {
        fatherLineY = y;
      }

      // Determine link target, if any
      var href = null;
      if (id === 'BURIAL' && line.indexOf('/') !== -1) href = '#BURIAL-removed';
      else if ((id === 'SECTION' || id === 'ROUTE_TARGET') && line.indexOf('routing(part)') !== -1) href = '#routing';
      else if (id === 'ROW_IN_SECTION' && line.indexOf('مکرر') !== -1) href = '#rows';

      var host = big;
      if (href) {
        host = DS.el('a', { href: href });
        var hit = DS.el('rect', {
          x: leftX - 8, y: y - 30, width: 460, height: 44,
          fill: 'transparent', stroke: 'none'
        });
        host.appendChild(hit);
        big.appendChild(host);
      }

      if (line.indexOf('|') !== -1) {
        var parts = line.split('|');
        var aPart = parts[0];
        var bPart = parts.slice(1).join('|');
        // Persian on the left, numeral on its right (RTL reading)
        var faEl = textEl(host, {
          x: leftX, y: y, 'font-size': '28', fill: 'var(--ink)', direction: 'rtl'
        }, bPart, 'fa');
        host.appendChild(faEl);
        var numX = leftX + bPart.length * 17 + 18;
        var numEl = textEl(host, {
          x: numX, y: y, 'font-size': '28', fill: 'var(--ink)'
        }, aPart, 'found num');
        host.appendChild(numEl);
      } else {
        var isFaOnly = /[\u0600-\u06FF]/.test(line) && !/[A-Za-z0-9_]/.test(line);
        var t = textEl(host, {
          x: leftX, y: y, 'font-size': '28', fill: 'var(--ink)',
          direction: isFaOnly ? 'rtl' : 'ltr'
        }, line, isFaOnly ? 'fa' : 'found');
        host.appendChild(t);
      }
    });

    // DECEASED: the thread that stops under txtFatherName
    if (id === 'DECEASED' && fatherLineY !== null) {
      var stop = DS.el('line', {
        x1: leftX, y1: fatherLineY + 12, x2: leftX + 300, y2: fatherLineY + 12,
        stroke: 'var(--ink)', 'stroke-width': '1', fill: 'none',
        'pointer-events': 'none'
      });
      big.appendChild(stop);
    }

    // bottom row: four numbers
    var rows = [
      ['Degree', metric(ent, id, 'degree')],
      ['Betweenness', betweenness],
      ['PageRank', metric(ent, id, 'pagerank')],
      ['Harmonic', metric(ent, id, 'harmonic')]
    ];
    var colW = (BIG.w - padX * 2) / 4;
    var numY = BIG.y + BIG.h - 64;
    var labY = BIG.y + BIG.h - 38;
    rows.forEach(function (r, i) {
      var cx = leftX + colW * i + colW / 2;
      var num = textEl(big, {
        x: cx, y: numY, 'text-anchor': 'middle',
        'font-size': '32', fill: 'var(--ink)'
      }, fmt(r[1]), 'found num');
      big.appendChild(num);
      var lab = textEl(big, {
        x: cx, y: labY, 'text-anchor': 'middle',
        'font-size': '18', fill: 'var(--secondary)'
      }, r[0], 'found');
      big.appendChild(lab);
    });

    // --- entry animation: scale 0.6 -> 1 over 1100ms ease-in-out ---
    if (!reducedMotion()) {
      var dur = 1100;
      var t0 = null;
      function frame(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur);
        var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        var s = 0.6 + 0.4 * e;
        big.setAttribute('transform',
          'translate(' + BIG.cx + ' ' + BIG.cy + ') scale(' + s + ') translate(' + (-BIG.cx) + ' ' + (-BIG.cy) + ')');
        if (p < 1 && document.contains(big)) requestAnimationFrame(frame);
        else big.removeAttribute('transform');
      }
      requestAnimationFrame(frame);
      // never leave the face half-approached if frames are throttled (hidden tab)
      setTimeout(function () { t0 = -1e9; if (document.contains(big)) big.removeAttribute('transform'); }, dur + 150);
    }
  };
})();
