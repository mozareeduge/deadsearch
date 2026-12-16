(function () {
  var DS = window.DS;
  if (!DS) return;
  DS.views = DS.views || {};
  DS.state = DS.state || {};
  DS.state.t = DS.state.t || {};

  var reduced = function () {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };
  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var easeOut = function (t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); };
  var easeInOut = function (t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  function E(tag, attrs, text, parent) {
    var n = DS.el(tag, attrs || {}, text);
    if (parent) parent.appendChild(n);
    return n;
  }
  function scene() { return document.getElementById('scene'); }

  var FALLBACK_POS = {
    DECEASED: [-3, 1, 0], BURIAL: [0, 0, 0], GRAVE: [1.5, 0.5, 0],
    ROW_IN_SECTION: [2.5, 0, 0], SECTION: [3.5, -0.5, 0],
    CEMETERY_ORG: [4, -1, 0], ROUTE_TARGET: [4.5, 1, 0],
    MATCH: [-1.5, 1.5, 0], SEARCH_QUERY: [-2.5, 2, 0], VISITOR: [-3.5, 2.5, 0]
  };

  function getEntity(id) {
    try { if (DS.entity) { var e = DS.entity(id); if (e) return e; } } catch (err) {}
    var list = (window.MODEL && (MODEL.entities || MODEL.nodes || MODEL.items)) || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return { id: id };
  }
  function getFa(e, id) {
    if (!e) return '';
    var keys = ['fa', 'faName', 'nameFa', 'name_fa', 'fa_name', 'persian', 'labelFa', 'label_fa', 'titleFa'];
    for (var i = 0; i < keys.length; i++) if (typeof e[keys[i]] === 'string' && e[keys[i]]) return e[keys[i]];
    for (var k in e) {
      var v = e[k];
      if (typeof v === 'string' && /[\u0600-\u06FF]/.test(v)) return v;
    }
    return '';
  }
  function getPos(e, id) {
    if (e) {
      if (typeof e.x === 'number' && typeof e.y === 'number') return [e.x, e.y, typeof e.z === 'number' ? e.z : 0];
      var keys = ['pos', 'position', 'xyz', 'coords', 'coordinates', 'p', 'loc', 'location', 'pos3d', 'point'];
      for (var i = 0; i < keys.length; i++) {
        var v = e[keys[i]];
        if (Array.isArray(v) && v.length >= 2 && typeof v[0] === 'number') return [v[0], v[1], v[2] || 0];
        if (v && typeof v === 'object' && typeof v.x === 'number') return [v.x, v.y || 0, v.z || 0];
      }
      for (var k in e) {
        var w = e[k];
        if (Array.isArray(w) && w.length >= 3 && typeof w[0] === 'number' && typeof w[1] === 'number' && typeof w[2] === 'number') return [w[0], w[1], w[2]];
      }
    }
    return FALLBACK_POS[id] || [0, 0, 0];
  }
  function proj(e, id) {
    var p = DS.project(getPos(e, id));
    return [p[0], p[1]];
  }

  /* ---------------- removed ---------------- */
  DS.views.removed = function () {
    var g = scene();
    if (!g) return;
    var now = performance.now();
    if (reduced()) {
      DS.state.t.removedStart = now - 1600;
    } else if (typeof DS.state.t.removedStart !== 'number') {
      DS.state.t.removedStart = now;
    }
    var raw = clamp01((now - DS.state.t.removedStart) / 1600);
    var prog = easeOut(raw);

    var burialE = getEntity('BURIAL');
    var burial = proj(burialE, 'BURIAL');

    var components = [
      ['GRAVE', 'ROW_IN_SECTION', 'SECTION', 'CEMETERY_ORG', 'ROUTE_TARGET'],
      ['MATCH', 'SEARCH_QUERY', 'VISITOR'],
      ['DECEASED']
    ];
    var cutFrom = ['GRAVE', 'DECEASED', 'MATCH'];

    // original projected positions and centroids
    var orig = {}, drift = {};
    components.forEach(function (comp) {
      var cx = 0, cy = 0;
      comp.forEach(function (id) {
        var p = proj(getEntity(id), id);
        orig[id] = p; cx += p[0]; cy += p[1];
      });
      cx /= comp.length; cy /= comp.length;
      var dx = cx - burial[0], dy = cy - burial[1];
      var len = Math.hypot(dx, dy) || 1;
      var ux = dx / len, uy = dy / len;
      comp.forEach(function (id) {
        drift[id] = [ux * 80 * prog, uy * 80 * prog];
      });
    });

    var W = 240, H = 120, D = 48;
    var placed = {};

    components.forEach(function (comp) {
      comp.forEach(function (id) {
        var e = getEntity(id);
        var x = orig[id][0] + drift[id][0];
        var y = orig[id][1] + drift[id][1];
        placed[id] = [x, y];
        DS.box(g, x, y, W, H, D, {});
        E('text', { x: x, y: y - 6, 'text-anchor': 'middle', 'font-size': 20, 'class': 'found' }, id, g);
        var fa = getFa(e, id);
        if (fa) {
          E('text', { x: x, y: y + 24, 'text-anchor': 'middle', 'font-size': 16, 'class': 'fa', style: 'fill:var(--secondary)' }, fa, g);
        }
      });
    });

    // cut threads: short stubs toward where BURIAL was, ending 60 units short, no arrowhead
    cutFrom.forEach(function (id) {
      var p = placed[id];
      if (!p) return;
      var dx = burial[0] - p[0], dy = burial[1] - p[1];
      var len = Math.hypot(dx, dy) || 1;
      var ux = dx / len, uy = dy / len;
      var startOff = 110;
      var sx = p[0] + ux * startOff, sy = p[1] + uy * startOff;
      var ex = burial[0] - ux * 60, ey = burial[1] - uy * 60;
      // if the stub would be inverted (very close), clamp to a short stub from the face
      if ((ex - sx) * ux + (ey - sy) * uy < 0) { ex = sx + ux * 20; ey = sy + uy * 20; }
      E('line', { x1: sx, y1: sy, x2: ex, y2: ey, style: 'stroke:var(--ink);stroke-width:1px' }, null, g);
    });

    // the empty place: only the fraction
    E('text', { x: burial[0], y: burial[1] - 12, 'text-anchor': 'middle', 'font-size': 44, 'class': 'found' }, '23', g);
    E('line', { x1: burial[0] - 32, y1: burial[1], x2: burial[0] + 32, y2: burial[1], style: 'stroke:var(--ink);stroke-width:1px' }, null, g);
    E('text', { x: burial[0], y: burial[1] + 48, 'text-anchor': 'middle', 'font-size': 44, 'class': 'found' }, '36', g);

    if (!reduced() && raw < 1) {
      requestAnimationFrame(function () { if (DS.state.view === 'removed') DS.render(); });
    }
  };

  /* ---------------- routing ---------------- */
  DS.views.routing = function () {
    var g = scene();
    if (!g) return;
    E('text', { x: 120, y: 200, 'font-size': 20, 'class': 'found' }, 'routing(part)', g);
    E('text', { x: 120, y: 260, 'font-size': 20, 'class': 'found' }, 'Loc = part.toString()', g);

    var N = 176, y0 = 160, y1 = 860, x1 = 520, x2 = 1100;
    var special = 119; // 120th line
    var specialY = y0 + special * ((y1 - y0) / (N - 1));
    for (var i = 0; i < N; i++) {
      var y = y0 + i * ((y1 - y0) / (N - 1));
      E('line', {
        x1: x1, y1: y, x2: x2, y2: y,
        'data-case': String(i),
        style: 'stroke:var(--line);stroke-width:1px'
      }, null, g);
    }
    // the 120th continues in ink to x1180
    E('line', { x1: x2, y1: specialY, x2: 1180, y2: specialY, style: 'stroke:var(--ink);stroke-width:1px' }, null, g);
    var ty = specialY + 7;
    E('text', { x: 1180, y: ty, 'font-size': 20, 'class': 'found' }, 'add = "35.527031,51.381037"', g);
    E('line', { x1: 1560, y1: specialY, x2: 1638, y2: specialY, 'class': 'thread' }, null, g);
    E('text', { x: 1650, y: ty, 'font-size': 20, 'class': 'found' }, 'window.open', g);

    E('text', { x: 520, y: 960, 'font-size': 20, 'class': 'found' }, 'default:', g);
  };

  /* ---------------- rows ---------------- */
  function rowX(n) { return 160 + n * 2.2; }
  function rowsProgress() {
    var anim = DS.state.t.rowsAnim;
    if (reduced()) return DS.state.folded ? 1 : 0;
    if (!anim) return DS.state.folded ? 1 : 0;
    var t = clamp01((performance.now() - anim.start) / 1600);
    return lerp(anim.from, anim.to, easeInOut(t));
  }
  function toggleRows() {
    var cur = rowsProgress();
    DS.state.folded = !DS.state.folded;
    if (reduced()) {
      DS.state.t.rowsAnim = null;
    } else {
      DS.state.t.rowsAnim = { from: cur, to: DS.state.folded ? 1 : 0, start: performance.now() };
    }
    DS.render();
  }

  DS.views.rows = function () {
    var g = scene();
    if (!g) return;
    var p = rowsProgress(); // 0 unfolded, 1 folded
    var Y = 540;

    function tickPos(n) {
      var x = rowX(n), offY = 0;
      if (n === 502) { x = lerp(rowX(502), rowX(2) + 12, p); offY = -12 * p; }
      if (n === 648) { x = lerp(rowX(648), rowX(148) + 12, p); offY = -12 * p; }
      return [x, offY];
    }

    // spans above the line (draw first, under labels)
    function span(a, b, hBase) {
      var pa = tickPos(a), pb = tickPos(b);
      var xA = pa[0], xB = pb[0];
      var dist = Math.abs(xB - xA);
      var h = hBase * (dist / (500 * 2.2));
      if (h < 0.5) return;
      var midX = (xA + xB) / 2;
      var d = 'M ' + xA + ' ' + (Y + pa[1]) + ' Q ' + midX + ' ' + (Y + pa[1] - 2 * h) + ' ' + xB + ' ' + (Y + pb[1]);
      E('path', { d: d, style: 'stroke:var(--ink);stroke-width:1px;fill:none' }, null, g);
    }
    span(2, 502, 110);
    span(148, 648, 170);

    // the number line, 0 to 700 to scale
    E('line', { x1: rowX(0), y1: Y, x2: rowX(700), y2: Y, style: 'stroke:var(--ink);stroke-width:1px' }, null, g);

    var nums = [2, 148, 502, 648];
    nums.forEach(function (n) {
      var tp = tickPos(n), x = tp[0], offY = tp[1];
      E('line', { x1: x, y1: Y + offY - 10, x2: x, y2: Y + offY + 10, style: 'stroke:var(--ink);stroke-width:1px' }, null, g);
      E('text', { x: x, y: Y + offY + 38, 'text-anchor': 'middle', 'font-size': 22, 'class': 'found' }, String(n), g);
    });

    // Persian under 502 and 648 (numeral on the right via RTL)
    var t502 = tickPos(502), t648 = tickPos(648);
    E('text', { x: t502[0], y: Y + t502[1] + 72, 'text-anchor': 'middle', 'font-size': 22, 'class': 'fa' }, '۲ مکرر', g);
    E('text', { x: t648[0], y: Y + t648[1] + 72, 'text-anchor': 'middle', 'font-size': 22, 'class': 'fa' }, '۱۴۸ مکرر', g);

    E('text', { x: 1840, y: 1000, 'text-anchor': 'start', direction: 'rtl', 'font-size': 22, 'class': 'fa', style: 'fill:var(--secondary)' }, 'خارج از ردیف‌های مصوب', g);

    // hit rect over the line, 60 high
    var hit = E('rect', {
      x: rowX(0), y: Y - 30, width: rowX(700) - rowX(0), height: 60,
      fill: 'transparent', 'fill-opacity': 0, tabindex: 0, role: 'button',
      'aria-label': 'Fold row numbering', style: 'cursor:pointer'
    }, null, g);
    hit.addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleRows();
    });
    hit.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); toggleRows(); }
    });

    var anim = DS.state.t.rowsAnim;
    if (!reduced() && anim && clamp01((performance.now() - anim.start) / 1600) < 1) {
      requestAnimationFrame(function () { if (DS.state.view === 'rows') DS.render(); });
    } else if (anim) {
      DS.state.t.rowsAnim = null;
    }
  };
})();
