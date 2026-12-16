(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var CHAIN = ['CEMETERY_ORG', 'SECTION', 'ROW_IN_SECTION', 'GRAVE', 'BURIAL', 'DECEASED', 'MATCH', 'SEARCH_QUERY', 'VISITOR', 'ROUTE_TARGET'];

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function el(tag, attrs, text) {
    var node = document.createElementNS(SVGNS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'text') return;
        node.setAttribute(k, attrs[k]);
      });
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function entitiesList() {
    var m = window.MODEL || {};
    var raw = m.entities || m.nodes || m.items || [];
    if (Array.isArray(raw)) return raw.slice();
    return Object.keys(raw).map(function (k) {
      var v = raw[k];
      if (v && typeof v === 'object') {
        if (!v.id) v.id = k;
        return v;
      }
      return { id: k };
    });
  }

  function relationsList() {
    var m = window.MODEL || {};
    var raw = m.relations || m.edges || m.links || m.threads || [];
    if (Array.isArray(raw)) return raw;
    return [];
  }

  function relFrom(r) {
    if (!r) return null;
    if (Array.isArray(r)) return r[0];
    return r.from || r.source || r.src || r.a || r.start || r[0] || null;
  }
  function relTo(r) {
    if (!r) return null;
    if (Array.isArray(r)) return r[1];
    return r.to || r.target || r.dst || r.b || r.end || r[1] || null;
  }

  function entity(id) {
    var list = entitiesList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function neighbours(id) {
    var out = [];
    relationsList().forEach(function (r) {
      var a = relFrom(r), b = relTo(r);
      if (a === id && b && out.indexOf(b) === -1) out.push(b);
      else if (b === id && a && out.indexOf(a) === -1) out.push(a);
    });
    return out;
  }

  function metric(ent, names) {
    if (!ent) return 0;
    var containers = [ent.metrics, ent.values, ent.indices, ent.index, ent.scores, ent];
    for (var i = 0; i < containers.length; i++) {
      var c = containers[i];
      if (!c) continue;
      for (var j = 0; j < names.length; j++) {
        var v = c[names[j]];
        if (v !== undefined && v !== null && v !== '') {
          var n = parseFloat(v);
          if (!isNaN(n)) return n;
        }
      }
    }
    return 0;
  }

  function metrics(ent) {
    return {
      degree: metric(ent, ['degree', 'deg']),
      betweenness: metric(ent, ['betweenness', 'betweenness_centrality', 'betweennessCentrality', 'bc']),
      pagerank: metric(ent, ['pagerank', 'page_rank', 'pageRank', 'pr']),
      harmonic: metric(ent, ['harmonic', 'harmonic_centrality', 'harmonicCentrality', 'hc']),
      kcore: metric(ent, ['kcore', 'k_core', 'kCore', 'core'])
    };
  }

  function posOf(ent) {
    if (!ent) return [0, 0, 0];
    var p = ent.pos || ent.position || ent.coords || ent.coordinate || null;
    if (Array.isArray(p)) return [parseFloat(p[0]) || 0, parseFloat(p[1]) || 0, parseFloat(p[2]) || 0];
    if (p && typeof p === 'object') return [parseFloat(p.x) || 0, parseFloat(p.y) || 0, parseFloat(p.z) || 0];
    return [parseFloat(ent.x) || 0, parseFloat(ent.y) || 0, parseFloat(ent.z) || 0];
  }

  function faName(ent) {
    if (!ent) return '';
    var v = ent.fa || ent.name_fa || ent.persian || ent.nameFa || ent.label_fa || ent.fa_name || ent.nameFaIR || '';
    if (!v && typeof ent.name === 'string' && /[\u0600-\u06FF]/.test(ent.name)) v = ent.name;
    if (!v && typeof ent.label === 'string' && /[\u0600-\u06FF]/.test(ent.label)) v = ent.label;
    return v || '';
  }

  function rotate(x, y, z) {
    var cy = Math.cos(DS.state.yaw), sy = Math.sin(DS.state.yaw);
    var cp = Math.cos(DS.state.pitch), sp = Math.sin(DS.state.pitch);
    var x1 = x * cy + z * sy;
    var z1 = -x * sy + z * cy;
    var y1 = y;
    var y2 = y1 * cp - z1 * sp;
    var z2 = y1 * sp + z1 * cp;
    return [x1, y2, z2];
  }

  function project(p) {
    var r = rotate(p[0] || 0, p[1] || 0, p[2] || 0);
    var s = 1 / (1 + r[2] * 0.07);
    return [960 + r[0] * 190 * s, 520 + r[1] * 190 * s, r[2]];
  }

  function depthOffset(depth) {
    if (Array.isArray(depth)) return [depth[0] || 0, depth[1] || 0];
    if (depth && typeof depth === 'object') return [depth.dx || depth[0] || 0, depth.dy || depth[1] || 0];
    var n = parseFloat(depth) || 0;
    if (!n) return [0, 0];
    var d = rotate(0, 0, 1);
    var len = Math.hypot(d[0], d[1]);
    if (len < 1e-6) return [0, 0];
    return [n * d[0] / len, n * d[1] / len];
  }

  function box(g, cx, cy, w, h, depth, opts) {
    opts = opts || {};
    var off = opts.depthVec ? [opts.depthVec[0] || 0, opts.depthVec[1] || 0] : depthOffset(depth);
    var dx = off[0], dy = off[1];
    var fx = cx - w / 2, fy = cy - h / 2;
    var bx = fx + dx, by = fy + dy;
    var group = el('g');
    if (opts.class) group.setAttribute('class', opts.class);
    g.appendChild(group);

    function rect(x, y, stroke, width, fill, fillOpacity) {
      var r = el('rect', {
        x: x, y: y, width: w, height: h,
        style: 'stroke:' + stroke + ';stroke-width:' + width + ';fill:' + fill + (fillOpacity !== undefined ? ';fill-opacity:' + fillOpacity : '')
      });
      group.appendChild(r);
      return r;
    }
    function line(x1, y1, x2, y2) {
      var l = el('line', {
        x1: x1, y1: y1, x2: x2, y2: y2,
        style: 'stroke:var(--line);stroke-width:1'
      });
      group.appendChild(l);
      return l;
    }

    if (dx || dy) {
      rect(bx, by, 'var(--line)', 1, 'none');
      line(fx, fy, bx, by);
      line(fx + w, fy, bx + w, by);
      line(fx, fy + h, bx, by + h);
      line(fx + w, fy + h, bx + w, by + h);
    }
    var frontStroke = opts.here ? 'var(--here)' : (opts.line ? 'var(--line)' : 'var(--ink)');
    var frontWidth = opts.here ? 2 : 1;
    var front = rect(fx, fy, frontStroke, frontWidth, 'var(--film)', opts.fillOpacity !== undefined ? opts.fillOpacity : 0.88);
    if (opts.id) front.setAttribute('data-id', opts.id);
    return {
      group: group, front: front,
      x: fx, y: fy, w: w, h: h, cx: cx, cy: cy,
      dx: dx, dy: dy,
      back: { x: bx, y: by, w: w, h: h, cx: cx + dx, cy: cy + dy },
      frontRect: { x: fx, y: fy, w: w, h: h, cx: cx, cy: cy }
    };
  }

  function computeTargets(indexName) {
    var list = entitiesList();
    var maxH = 0, maxP = 0;
    list.forEach(function (e) {
      var m = metrics(e);
      if (m.harmonic > maxH) maxH = m.harmonic;
      if (m.pagerank > maxP) maxP = m.pagerank;
    });
    var out = {};
    list.forEach(function (e) {
      var m = metrics(e);
      var t = { depth: 0, sheets: 1, dy: 0, scale: 1 };
      if (indexName === 'Degree') {
        t.depth = 0;
        t.sheets = Math.max(1, Math.min(3, Math.round(m.degree) || 1));
        t.dy = 0; t.scale = 1;
      } else if (indexName === 'PageRank') {
        t.depth = 0; t.sheets = 1; t.scale = 1;
        t.dy = maxP ? (m.pagerank / maxP) * 620 : 0;
      } else if (indexName === 'Harmonic') {
        t.depth = 0; t.sheets = 1; t.dy = 0;
        t.scale = maxH ? (m.harmonic / maxH) : 1;
        if (!(t.scale > 0)) t.scale = 0.05;
      } else if (indexName === 'K-core') {
        t.depth = 32; t.sheets = 1; t.dy = 0; t.scale = 1;
      } else {
        // Betweenness (opening)
        t.depth = 160 * m.betweenness;
        t.sheets = 1; t.dy = 0; t.scale = 1;
      }
      out[e.id] = t;
    });
    return out;
  }

  var tweenId = null;

  function setIndex(name) {
    DS.state.index = name;
    document.querySelectorAll('#indices button[data-index]').forEach(function (b) {
      var on = b.getAttribute('data-index') === name;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) b.classList.add('active'); else b.classList.remove('active');
    });
    var targets = computeTargets(name);
    var ids = Object.keys(targets);
    if (reducedMotion()) {
      ids.forEach(function (id) { DS.state.t[id] = Object.assign({}, targets[id]); });
      DS.render();
      return;
    }
    var from = {};
    ids.forEach(function (id) {
      var cur = DS.state.t[id] || targets[id];
      from[id] = { depth: cur.depth || 0, sheets: cur.sheets || 1, dy: cur.dy || 0, scale: cur.scale || 1 };
    });
    if (tweenId) cancelAnimationFrame(tweenId);
    var start = null;
    function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    function frame(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / 900);
      var k = ease(p);
      ids.forEach(function (id) {
        var f = from[id], to = targets[id];
        DS.state.t[id] = {
          depth: f.depth + (to.depth - f.depth) * k,
          sheets: Math.round(f.sheets + (to.sheets - f.sheets) * k) || 1,
          dy: f.dy + (to.dy - f.dy) * k,
          scale: f.scale + (to.scale - f.scale) * k
        };
        if (p >= 1) DS.state.t[id].sheets = to.sheets;
      });
      DS.render();
      if (p < 1) tweenId = requestAnimationFrame(frame);
      else tweenId = null;
    }
    tweenId = requestAnimationFrame(frame);
  }

  function exitT(px, py, qx, qy, rect) {
    var dx = qx - px, dy = qy - py;
    var t = 1;
    if (dx > 1e-9) t = Math.min(t, (rect.x + rect.w - px) / dx);
    else if (dx < -1e-9) t = Math.min(t, (rect.x - px) / dx);
    if (dy > 1e-9) t = Math.min(t, (rect.y + rect.h - py) / dy);
    else if (dy < -1e-9) t = Math.min(t, (rect.y - py) / dy);
    return Math.max(0, Math.min(1, t));
  }

  function fieldView() {
    var scene = document.getElementById('scene');
    if (!scene) return;
    var list = entitiesList();
    var swap = window.innerWidth < 750;
    var targets = computeTargets(DS.state.index);
    var infos = {};

    list.forEach(function (ent) {
      if (!DS.state.t[ent.id]) DS.state.t[ent.id] = Object.assign({}, targets[ent.id] || { depth: 0, sheets: 1, dy: 0, scale: 1 });
      var p = posOf(ent);
      var pp = swap ? [p[1], p[0], p[2]] : p;
      var pr = project(pp);
      var t = DS.state.t[ent.id];
      var scale = t.scale || 1;
      var w = 160 * scale, h = 72 * scale;
      infos[ent.id] = {
        ent: ent, cx: pr[0], cy: pr[1] + (t.dy || 0), z: pr[2],
        w: w, h: h, t: t,
        rect: { x: pr[0] - w / 2, y: pr[1] + (t.dy || 0) - h / 2, w: w, h: h }
      };
    });

    // Threads first
    relationsList().forEach(function (r) {
      var a = relFrom(r), b = relTo(r);
      if (!a || !b || !infos[a] || !infos[b]) return;
      var ia = infos[a], ib = infos[b];
      var t1 = exitT(ia.cx, ia.cy, ib.cx, ib.cy, ia.rect);
      var t2 = 1 - exitT(ib.cx, ib.cy, ia.cx, ia.cy, ib.rect);
      var x1, y1, x2, y2;
      if (t2 > t1) {
        x1 = ia.cx + (ib.cx - ia.cx) * t1; y1 = ia.cy + (ib.cy - ia.cy) * t1;
        x2 = ia.cx + (ib.cx - ia.cx) * t2; y2 = ia.cy + (ib.cy - ia.cy) * t2;
      } else {
        x1 = ia.cx; y1 = ia.cy; x2 = ib.cx; y2 = ib.cy;
      }
      var line = el('line', {
        x1: x1, y1: y1, x2: x2, y2: y2,
        'class': 'thread',
        'data-edge': a + '>' + b,
        'marker-end': 'url(#arrow)'
      });
      scene.appendChild(line);
    });

    // Painter's order: larger projected z is farther (smaller perspective scale)
    var ordered = list.slice().sort(function (a, b) {
      return (infos[b] ? infos[b].z : 0) - (infos[a] ? infos[a].z : 0);
    });

    ordered.forEach(function (ent) {
      var info = infos[ent.id];
      var t = info.t;
      var g = el('g', {
        'class': 'entity',
        'role': 'button',
        'tabindex': '0',
        'aria-label': ent.id,
        'data-id': ent.id
      });
      scene.appendChild(g);

      var sheets = Math.max(1, Math.round(t.sheets || 1));
      for (var s = sheets - 1; s >= 1; s--) {
        box(g, info.cx + 18 * s, info.cy - 11 * s, info.w, info.h, 0, { line: true });
      }
      box(g, info.cx, info.cy, info.w, info.h, t.depth || 0, {});

      var tx = info.rect.x + 10;
      var ty = info.rect.y + 24;
      var idText = el('text', {
        x: tx, y: ty,
        'class': 'found',
        'font-size': '20',
        style: 'fill:var(--ink);font-family:"Fragment Mono",ui-monospace,Consolas,monospace'
      }, ent.id);
      g.appendChild(idText);

      var fa = faName(ent);
      if (fa) {
        var faText = el('text', {
          x: tx, y: info.rect.y + info.h + 24,
          'class': 'fa',
          'font-size': '22',
          style: 'fill:var(--secondary)'
        }, fa);
        g.appendChild(faText);
      }

      (function (id) {
        g.addEventListener('click', function (ev) {
          ev.stopPropagation();
          DS.go(id);
        });
        g.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
            ev.preventDefault();
            DS.go(id);
          }
        });
      })(ent.id);
    });
  }

  var DS = {
    state: { view: 'field', focus: null, index: 'Betweenness', yaw: -0.35, pitch: 0.28, t: {} },
    views: {},
    el: el,
    project: project,
    entity: entity,
    neighbours: neighbours,
    box: box,
    setIndex: setIndex,
    computeTargets: computeTargets,
    render: function () {
      var scene = document.getElementById('scene');
      if (!scene) return;
      while (scene.firstChild) scene.removeChild(scene.firstChild);
      var stage = document.getElementById('stage');
      if (stage) stage.setAttribute('viewBox', window.innerWidth < 750 ? (DS.state.view === 'field' ? '480 -330 960 2000' : DS.state.view === 'approach' ? '540 110 840 1000' : '0 0 1920 1080') : '0 0 1920 1080');
      var fn = DS.views[DS.state.view];
      if (fn) fn();
    },
    go: function (hash) {
      var h = String(hash || '');
      if (h && h.charAt(0) !== '#') h = '#' + h;
      if (window.location.hash === h) {
        route();
      } else {
        window.location.hash = h;
      }
    }
  };

  window.DS = DS;
  DS.views.field = fieldView;

  function route() {
    var raw = window.location.hash || '';
    var id = '';
    try { id = decodeURIComponent(raw.replace(/^#/, '')); } catch (e) { id = raw.replace(/^#/, ''); }
    if (!id) {
      DS.state.view = 'field'; DS.state.focus = null;
    } else if (id === 'BURIAL-removed') {
      DS.state.view = 'removed'; DS.state.focus = 'BURIAL';
    } else if (id === 'routing') {
      DS.state.view = 'routing'; DS.state.focus = DS.state.focus || null;
    } else if (id === 'rows') {
      DS.state.view = 'rows'; DS.state.focus = DS.state.focus || null;
    } else {
      DS.state.view = 'approach'; DS.state.focus = id;
    }
    DS.render();
  }

  function init() {
    // Initial t from opening index, no tween
    var targets = computeTargets(DS.state.index);
    Object.keys(targets).forEach(function (id) { DS.state.t[id] = Object.assign({}, targets[id]); });

    document.querySelectorAll('#indices button[data-index]').forEach(function (b) {
      var on = b.getAttribute('data-index') === DS.state.index;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.addEventListener('click', function () { setIndex(b.getAttribute('data-index')); });
    });

    var svg = document.getElementById('stage');
    var dragging = false, lastX = 0, lastY = 0;

    if (svg) {
      svg.addEventListener('pointerdown', function (ev) {
        if (DS.state.view !== 'field') return;
        var entEl = ev.target && ev.target.closest ? ev.target.closest('.entity') : null;
        if (entEl) return;
        dragging = true; lastX = ev.clientX; lastY = ev.clientY;
        if (svg.setPointerCapture && ev.pointerId !== undefined) {
          try { svg.setPointerCapture(ev.pointerId); } catch (e) {}
        }
      });
      svg.addEventListener('pointermove', function (ev) {
        if (!dragging || DS.state.view !== 'field') return;
        var dx = ev.clientX - lastX, dy = ev.clientY - lastY;
        lastX = ev.clientX; lastY = ev.clientY;
        DS.state.yaw += dx * 0.005;
        DS.state.pitch += dy * 0.005;
        if (DS.state.pitch > 1.2) DS.state.pitch = 1.2;
        if (DS.state.pitch < -1.2) DS.state.pitch = -1.2;
        DS.render();
      });
      function endDrag() { dragging = false; }
      svg.addEventListener('pointerup', endDrag);
      svg.addEventListener('pointercancel', endDrag);

      svg.addEventListener('click', function (ev) {
        if (DS.state.view === 'field') return;
        var entEl = ev.target && ev.target.closest ? ev.target.closest('.entity') : null;
        if (entEl) return;
        // empty background (svg, scene, or non-entity element)
        if (ev.target === svg || ev.target.id === 'scene' || !entEl) {
          if (window.history && window.history.length > 1) window.history.back();
          else { window.location.hash = ''; }
        }
      });
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        if (DS.state.view !== 'field') {
          ev.preventDefault();
          if (window.history && window.history.length > 1) window.history.back();
          else window.location.hash = '';
        }
        return;
      }
      if (DS.state.view !== 'field') return;
      var step = 0.08;
      if (ev.key === 'ArrowLeft') { DS.state.yaw -= step; }
      else if (ev.key === 'ArrowRight') { DS.state.yaw += step; }
      else if (ev.key === 'ArrowUp') { DS.state.pitch -= step; }
      else if (ev.key === 'ArrowDown') { DS.state.pitch += step; }
      else return;
      ev.preventDefault();
      if (DS.state.pitch > 1.2) DS.state.pitch = 1.2;
      if (DS.state.pitch < -1.2) DS.state.pitch = -1.2;
      DS.render();
    });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if (DS.state.view === 'field') DS.render(); }, 120);
    });

    window.addEventListener('hashchange', route);
    route();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
