// DeadSearch — local offline-runnable Three.js 3D build.
// Draws the 23 frames from geometry.js (converted from the supplied SVG drawings).
// Hard constraints (brief §2): no words beyond §8, exact identifiers, no invented
// data, no imagery of death, no knowledge-graph look, no app furniture, blank
// GRAVE/MATCH/CEMETERY_ORG interiors, only the 5 colour variables, blue only for
// position/hover/focus.

import * as THREE from 'three';
import { FRAMES, FRAME_ORDER } from './geometry.js';

const COLOUR = {
  film: '#E2E7E6',
  ink: '#12181A',
  secondary: '#566062',
  line: '#8C9798',
  here: '#1D36C9'
};

const stage = document.getElementById('stage');
const canvas = document.getElementById('gl');
const textLayer = document.getElementById('text-layer');
const hitLayer = document.createElement('div');
hitLayer.id = 'hit-layer';
hitLayer.style.position = 'absolute';
hitLayer.style.inset = '0';
hitLayer.style.pointerEvents = 'auto';
hitLayer.style.zIndex = '20';
stage.appendChild(hitLayer);

const W = 1920, H = 1080;
canvas.width = W; canvas.height = H;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setSize(W, H);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.1, 1000);
camera.position.set(0, 0, 100);

const scene = new THREE.Scene();

// SVG y is down from top-left; Three.js y is up from centre.
// worldX = svgX - W/2 ; worldY = H/2 - svgY ; flip back for HTML overlays (svgX, svgY).
function wx(x) { return x - W / 2; }
function wy(y) { return H / 2 - y; }

let current = null;
const history = [];

// ---------------- drawing primitives ----------------

function hex(c) { return COLOUR[c] || c || 0x12181A; }

function drawPath(g) {
  const { segs, stroke, 'stroke-width': sw } = g;
  const color = new THREE.Color(hex(stroke));
  const width = sw ? parseFloat(sw) : 1;
  const pts = [];
  let cur = null;
  for (const seg of segs) {
    const n = seg.nums;
    if (seg.cmd === 'M') {
      if (cur) pts.push(cur.x, cur.y, 0, cur.x, cur.y, 0); // close previous segment
      cur = { x: n[0], y: n[1] };
      pts.push(wx(cur.x), wy(cur.y), 0);
    } else if (seg.cmd === 'L') {
      for (let i = 0; i < n.length; i += 2) {
        cur = { x: n[i], y: n[i + 1] };
        pts.push(wx(cur.x), wy(cur.y), 0);
      }
    }
  }
  if (pts.length < 6) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const mat = new THREE.LineBasicMaterial({ color });
  mat.linewidth = width;
  const line = new THREE.Line(geo, mat);
  scene.add(line);
}

function drawRect(g) {
  const x = parseFloat(g.x), y = parseFloat(g.y), w = parseFloat(g.width), h = parseFloat(g.height);
  const stroke = g.stroke || COLOUR.ink;
  const fill = g.fill;
  const fillOpacity = g['fill-opacity'];
  const sw = parseFloat(g['stroke-width'] || 1);

  // fill plane
  if (fill && fillOpacity) {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex(fill)),
      transparent: true,
      opacity: parseFloat(fillOpacity),
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(wx(x + w / 2), wy(y + h / 2), 0);
    scene.add(mesh);
  }

  // outline loop
  const pts = [
    wx(x), wy(y), 0,
    wx(x + w), wy(y), 0,
    wx(x + w), wy(y + h), 0,
    wx(x), wy(y + h), 0,
    wx(x), wy(y), 0
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(hex(stroke)) });
  mat.linewidth = sw;
  const loop = new THREE.Line(geo, mat);
  scene.add(loop);
  return { x, y, w, h };
}

// ---------------- text layer ----------------

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function persian(s) {
  // ۲ مکرر: numeral on the right, مکرر on its left (RTL, aligned right).
  return s;
}

function makeText(g) {
  const x = parseFloat(g.x), y = parseFloat(g.y);
  const size = parseFloat(g['font-size'] || 15);
  const family = g['font-family'] || 'Fragment Mono';
  const fill = g.fill || COLOUR.ink;
  const rtl = g.direction === 'rtl';
  const anchor = g['text-anchor'] || 'start';
  const content = escapeHtml(g.content || '');
  const isPersian = /Fragment Mono/.test(family) === false || /Noto Naskh/.test(family);

  const div = document.createElement('div');
  div.className = 't' + (isPersian ? ' persian' : '');
  div.style.left = x + 'px';
  div.style.top = (y - size) + 'px'; // approximate baseline shift
  div.style.fontSize = size + 'px';
  div.style.fontFamily = family;
  div.style.color = hex(fill);
  div.textContent = content;
  if (rtl) { div.style.direction = 'rtl'; div.style.textAlign = 'right'; }
  if (anchor === 'end') { div.style.right = (W - x) + 'px'; div.style.left = 'auto'; }
  textLayer.appendChild(div);
  return { x, y, size, div };
}

// ---------------- hit areas ----------------

function addHit(rectOrText, target, kind) {
  const d = document.createElement('div');
  d.className = 'hit';
  d.dataset.target = target;
  d.dataset.kind = kind || '';
  if (rectOrText) {
    d.style.left = rectOrText.x + 'px';
    d.style.top = (rectOrText.top === undefined ? rectOrText.y : rectOrText.top) + 'px';
    d.style.width = (rectOrText.w || rectOrText.size || 44) + 'px';
    d.style.height = (rectOrText.h || Math.max(rectOrText.size || 44, 44)) + 'px';
  }
  d.style.minWidth = '44px';
  d.style.minHeight = '44px';
  hitLayer.appendChild(d);
  return d;
}

// ---------------- frame drawing ----------------

const entityToApproach = {
  SECTION: '14 Approach SECTION',
  BURIAL: '11 Approach BURIAL',
  ROW_IN_SECTION: '13 Approach ROW_IN_SECTION',
  GRAVE: '12 Approach GRAVE',
  CEMETERY_ORG: '16 Approach CEMETERY_ORG',
  SEARCH_QUERY: '18 Approach SEARCH_QUERY',
  MATCH: '17 Approach MATCH',
  VISITOR: '19 Approach VISITOR',
  DECEASED: '10 Approach DECEASED',
  ROUTE_TARGET: '15 Approach ROUTE_TARGET'
};

const indexToField = {
  Betweenness: '01 Field Betweenness',
  Degree: '02 Field Degree',
  PageRank: '03 Field PageRank',
  Harmonic: '04 Field Harmonic',
  'K-core': '05 Field K-core'
};

function isField(name) { return /^\d\d Field/.test(name); }
function isApproach(name) { return /^\d\d Approach/.test(name); }

function drawFrame(name) {
  const f = FRAMES[name];
  if (!f) return;
  // film fill (canvas bg is film; draw explicit rect for completeness)
  const filmRect = f.rects.find(r => r.id === 'film');
  if (filmRect) {
    const geo = new THREE.PlaneGeometry(W, H);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(COLOUR.film), depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(0, 0, 0);
    scene.add(m);
  }

  let hereEntity = null; // entity being approached (2px here stroke)

  f.paths.forEach(drawPath);
  f.rects.forEach(r => {
    if (r.id === 'film') return;
    const info = drawRect(r);
    // entity front face: if this rect belongs to the current approached entity, here stroke
    if (r.id && r.id.startsWith('entity/') && hereEntity) {
      // handled via here stroke below
    }
  });

  f.texts.forEach(makeText);

  // hit areas for entities (whole front face rect)
  f.rects.forEach(r => {
    if (r.id === 'film') return;
    if (r.id && r.id.startsWith('entity/')) {
      const ent = r.id.split('/')[1];
      addHit(r, entityToApproach[ent] || '', 'entity');
    }
  });

  // title -> 01
  f.texts.forEach(t => {
    if (t.div.id === 'title' || (t.div.textContent === 'DeadSearch')) {
      addHit({ x: t.x, y: t.y - t.size, w: 200, h: t.size + 20 }, '01 Field Betweenness', 'title');
    }
    // index names -> field
    if (t.div.id && t.div.id.startsWith('index/')) {
      const idx = t.div.id.split('/')[1];
      addHit({ x: t.x, y: t.y - t.size, w: t.div.offsetWidth || 120, h: t.size + 20 }, indexToField[idx] || '', 'index');
    }
    // fraction -> 20
    if (t.div.textContent === '23/36' || /23\/36/.test(t.div.textContent)) {
      addHit({ x: t.x, y: t.y - t.size, w: 90, h: t.size + 20 }, '20 BURIAL removed', 'fraction');
    }
    // routing(part) -> 21
    if (t.div.textContent === 'routing(part)') {
      addHit({ x: t.x, y: t.y - t.size, w: 150, h: t.size + 20 }, '21 routing unfolded', 'routing');
    }
    // مکرر -> 22
    if (/مکرر/.test(t.div.textContent)) {
      addHit({ x: t.x, y: t.y - t.size, w: 120, h: t.size + 20 }, '22 ROW numbering', 'mokrar');
    }
  });

  // numberline (22 <-> 23)
  if (name === '22 ROW numbering' || name === '23 ROW folded') {
    addHit({ x: 0, y: 0, w: W, h: H }, name === '22 ROW numbering' ? '23 ROW folded' : '22 ROW numbering', 'numberline');
  }

  current = name;
}

function clearFrame() {
  while (scene.children.length > 0) scene.remove(scene.children[0]);
  textLayer.innerHTML = '';
  hitLayer.innerHTML = '';
  history.length = 0;
}

function goTo(name) {
  if (name === current) return;
  clearFrame();
  history.push(current);
  drawFrame(name);
  document.getElementById('hint').style.display = 'none';
}

function goBack() {
  const prev = history.pop();
  if (!prev) return;
  clearFrame();
  // rebuild without pushing again
  if (prev === current) return;
  const cur = current;
  current = null;
  drawFrame(prev);
  // don't push to history again
}

// navigation clicks
hitLayer.addEventListener('click', e => {
  const d = e.target.closest('.hit');
  if (!d) return;
  const target = d.dataset.target;
  const kind = d.dataset.kind;
  if (!target) return;
  if (kind === 'numberline') {
    goTo(target);
    return;
  }
  if (isApproach(current) && kind === 'entity') {
    goTo(target);
    return;
  }
  if (isField(current) && kind === 'entity') {
    goTo(target);
    return;
  }
  if (kind === 'index') { goTo(target); return; }
  if (kind === 'title') { goTo(target); return; }
  if (kind === 'fraction') { goTo(target); return; }
  if (kind === 'routing') { goTo(target); return; }
  if (kind === 'mokrar') { goTo(target); return; }
  // empty film click -> back
  goBack();
});

// drag 01 <-> 06 on empty film
let dragStart = null;
stage.addEventListener('mousedown', e => { dragStart = { x: e.clientX, y: e.clientY }; });
stage.addEventListener('mouseup', e => {
  if (!dragStart) return;
  const dx = Math.abs(e.clientX - dragStart.x), dy = Math.abs(e.clientY - dragStart.y);
  dragStart = null;
  if (dx < 20 && dy < 20) return; // click, handled elsewhere
  if (current === '01 Field Betweenness') goTo('06 Field Other side');
  else if (current === '06 Field Other side') goTo('01 Field Betweenness');
});

// keyboard: Esc -> back
window.addEventListener('keydown', e => { if (e.key === 'Escape') goBack(); });

// init
goTo('01 Field Betweenness');
