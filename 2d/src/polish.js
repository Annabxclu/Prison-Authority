/* ================= Stage 4: polish — alerts feed, goals, rating, cell moves, follow camera, night lights ================= */
let alertsSeen = 0, pickMove = null, followSel = false;

/* ---------- Alerts: every notable message is kept in a feed; tap to jump to who it's about ---------- */
const QUIET = /^(Not enough money|Intake bus |Assignment |.* now works |Intake |Removed |Moved the |That |Doors go|There is already|Nothing to undo|Saved|Cell set|Built \d|A building needs|Something is in the way|Tap a cell|Moved |Swapped |Move cancelled|Saving is|Could not|Hired |.* has left|The bus is already|Legal team funded|.*: (Solitary|Cell lockdown|No yard|No visits|No phone|Warning))/;
function subjectOf(msg) { let best = null; for (const a of agents()) if (a.name && msg.includes(a.name) && (!best || msg.indexOf(a.name) < msg.indexOf(best.name))) best = a; return best; }
function pushAlert(msg) {
  if (!S || !S.m || QUIET.test(msg)) return;
  const A = S.m.alerts || (S.m.alerts = []); A.unshift({ t: S.tmin, msg }); if (A.length > 60) A.length = 60;
  updateBell();
}
function updateBell() { const n = S && S.m && S.m.alerts ? S.m.alerts.filter(a => a.t > alertsSeen).length : 0; const b = $('#bellN'); if (b) { b.textContent = n > 9 ? '9+' : n; b.style.display = n ? '' : 'none'; } }
function openAlerts() {
  const A = (S.m.alerts || []); alertsSeen = S.tmin; updateBell();
  openSheet(`<h2>Alerts</h2><p class="mut small">The latest news from your prison. Tap one to go to the person it's about.</p>${A.length ? A.map((a, k) => `<button class="rrow" data-alert="${k}"><div class="small">${esc(a.msg)}</div><div class="mut small right">${dayTime(a.t)}</div></button>`).join('') : '<p class="mut">Nothing yet.</p>'}`);
}
function jumpTo(msg) { const a = subjectOf(msg); if (!a) return false; selected = a; infoKey = ''; infoHtml = ''; lookAt(a.x, a.y); showInfo(); return true; }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-alert],#bellBtn,#toast,#goalBtn,[data-goals],[data-move],[data-follow]'); if (!b) return;
  if (b.dataset.goals) return openGoals();
  if (b.id === 'bellBtn') return openAlerts();
  if (b.id === 'goalBtn') return openGoals();
  if (b.id === 'toast') { jumpTo(b.textContent); b.classList.remove('show'); return; }
  if (b.dataset.alert != null) { const a = S.m.alerts[+b.dataset.alert]; closeSheet(); if (a && !jumpTo(a.msg)) toastFn('They are no longer in the prison'); return; }
  if (b.dataset.move) { if (!selected || selected.kind !== 'inmate') return; pickMove = selected; $('#hint').textContent = `Tap a cell to move ${selected.name} there. If it's full they swap with someone. Press Esc or tap outside a cell to cancel.`; return; }
  if (b.dataset.follow) { followSel = !followSel; infoKey = ''; showInfo(); }
});

/* ---------- Moving or swapping inmates between cells ---------- */
function tryMove(room) {
  const p = pickMove; pickMove = null; $('#hint').textContent = hintText();
  if (!p || !inmates.includes(p)) return;
  if (!room || room.zone !== R.CELL || !room.valid) { toastFn('Move cancelled'); return; }
  const old = homeRoom(p); if (old === room) { toastFn(`${p.name} already lives there`); return; }
  const sec = roomSec(room);
  if (!secAccepts(sec, p.rec.cls)) { toastFn(`That cell is set to ${SEC_OPTS[sec][2].toLowerCase()} — ${p.name} is ${CLS_L[p.rec.cls].toLowerCase()}`); return; }
  const used = new Set(inmates.map(q => q.home)), free = room.beds.find(b => !used.has(b));
  if (free != null) { p.home = free; p.redo = true; hist(p, 'Moved to another cell by the warden.'); toastFn(`Moved ${p.name} to the new cell`); markDirty(); return; }
  const oldSec = old ? roomSec(old) : null;
  const o = inmates.find(q => q !== p && room.beds.includes(q.home) && old && secAccepts(oldSec, q.rec.cls));
  if (!o) { toastFn(old ? 'That cell is full and nobody in it can live in their current cell' : 'That cell is full'); return; }
  const h = p.home; p.home = o.home; o.home = h; p.redo = o.redo = true;
  hist(p, `Swapped cells with ${o.name}.`); hist(o, `Swapped cells with ${p.name}.`); toastFn(`Swapped ${p.name} and ${o.name}`); markDirty();
}

/* ---------- Rating ---------- */
function rating() {
  const live = inmates.filter(p => housed(p) && p.n);
  if (!live.length) return { g: '–', s: 0, parts: [] };
  const mood = live.reduce((s, p) => s + (p.mood || 60), 0) / live.length;
  const recentInc = (S.m.day.incN || 0) + (S.m.hist[0] ? S.m.hist[0].incN || 0 : 0);
  const safety = clamp(100 - recentInc / live.length * 120 - S.m.stats.escapes * 5);
  const cellShowers = live.every(p => { const r = homeRoom(p); return r && objTiles([r], 'shower').some(t => S.objS[t] === 2); });
  const need = [R.CANTEEN, R.KITCHEN, R.SHOWERS, R.YARD, R.INFIRMARY, R.VISITATION, R.CLASSROOM, R.OFFICE, R.SOLITARY], have = need.filter(z => validRooms(z).length || (z === R.SHOWERS && cellShowers)).length;
  const ratio = live.length / Math.max(1, guards.length);
  const fac = clamp(have / need.length * 100 - (ratio > 8 ? (ratio - 8) * 6 : 0) - (cooks.length ? 0 : 30));
  const rehab = clamp(50 + live.filter(p => p.rec.prog || p.rec.certs.length).length / live.length * 50);
  const s = Math.round(mood * .4 + safety * .3 + fac * .2 + rehab * .1);
  return { g: s >= 85 ? 'A' : s >= 72 ? 'B' : s >= 58 ? 'C' : s >= 45 ? 'D' : 'F', s, parts: [['Inmate mood', mood], ['Safety', safety], ['Facilities & staffing', fac], ['Rehabilitation', rehab]] };
}

/* ---------- Goals ---------- */
const housedN = () => inmates.filter(p => housed(p) && p.home != null).length;
const avgNeed = k => { const l = inmates.filter(p => housed(p) && p.n); return l.length ? l.reduce((s, p) => s + p.n[k], 0) / l.length : 0; };
const GOALS = [
  { id: 'open', t: 'Open for business', d: 'House 6 inmates, with a working kitchen, a cook and 3 guards.', p: () => [housedN(), 6], ok: () => housedN() >= 6 && validRooms(R.KITCHEN).length > 0 && cooks.length >= 1 && guards.length >= 3, g: 10000 },
  { id: 'fed', t: 'Three square meals', d: 'Keep average hunger above 60 with at least 10 inmates.', p: () => [housedN(), 10], ok: () => housedN() >= 10 && avgNeed('hunger') > 60, g: 10000 },
  { id: 'learn', t: 'Second chances', d: 'Inmates earn 5 program certificates.', p: () => [S.m.stats.certs, 5], ok: () => S.m.stats.certs >= 5, g: 15000 },
  { id: 'tight', t: 'Tight ship', d: 'Reach day 7 with nobody escaped.', p: () => [Math.min(curDay(), 7), 7], ok: () => curDay() >= 7 && S.m.stats.escapes === 0, g: 15000 },
  { id: 'parole', t: 'Parole system', d: 'Parole 5 inmates.', p: () => [S.m.stats.paroled, 5], ok: () => S.m.stats.paroled >= 5, g: 15000 },
  { id: 'mixed', t: 'Every kind of inmate', d: 'House inmates from 4 different security classes at once.', p: () => [new Set(inmates.filter(housed).map(p => p.rec.cls)).size, 4], ok: () => new Set(inmates.filter(housed).map(p => p.rec.cls)).size >= 4, g: 20000 },
  { id: 'grow', t: 'Growing population', d: 'House 30 inmates at once.', p: () => [housedN(), 30], ok: () => housedN() >= 30, g: 25000 },
  { id: 'model', t: 'Model prison', d: 'Earn an A rating with at least 40 inmates.', p: () => [housedN(), 40], ok: () => housedN() >= 40 && rating().g === 'A', g: 50000 }
];
function checkGoals() {
  const done = S.m.goals || (S.m.goals = {});
  for (const G of GOALS) if (!done[G.id] && G.ok()) { done[G.id] = curDay(); money(G.g, 'Grants'); toastFn(`Goal complete: ${G.t}! ${fmt(G.g)} grant`); markDirty(); }
  updateGoalPill();
}
function updateGoalPill() { const b = $('#goalBtn'); if (!b || !S.m) return; const n = Object.keys(S.m.goals || {}).length; b.innerHTML = `Goals <b>${n}/${GOALS.length}</b>`; }
function openGoals() {
  const done = S.m.goals || {}, r = rating();
  openSheet(`<h2>Goals</h2><p class="mut small">Complete goals to earn government grants.</p>
    ${GOALS.map(G => { const [a, b] = G.p(), d = done[G.id]; return `<div class="goal ${d ? 'done' : ''}"><div><b>${d ? '✓ ' : ''}${G.t}</b><div class="mut small">${G.d}</div>${d ? `<div class="ok small">Completed on day ${d}</div>` : `<div class="gbar"><i style="width:${Math.min(100, a / b * 100)}%"></i></div><div class="mut small">${Math.min(a, b)} / ${b}</div>`}</div><div class="mono ${d ? 'ok' : ''}">${fmt(G.g)}</div></div>`; }).join('')}
    <h3 style="margin-top:14px">Prison rating: <span class="grade g${r.g}">${r.g}</span> <span class="mut small">${r.s}/100</span></h3>
    ${r.parts.length ? `<div class="needs big">${r.parts.map(([l, v]) => `<span>${l}</span><i><b style="width:${Math.round(v)}%;background:${v < 40 ? '#e5484d' : v < 65 ? '#e8b931' : '#4cc38a'}"></b></i><em>${Math.round(v)}</em>`).join('')}</div>` : '<p class="mut small">House some inmates to get a rating.</p>'}`);
}

/* ---------- Night lights: rooms glow, cells go dark at lights-out ---------- */
let nightCv = null;
function drawNight(c, v, na) {
  if (!nightCv) nightCv = document.createElement('canvas');
  if (nightCv.width !== cv.width || nightCv.height !== cv.height) { nightCv.width = cv.width; nightCv.height = cv.height; }
  const g = nightCv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, v.w, v.h);
  g.fillStyle = `rgba(10,16,48,${na})`; g.fillRect(0, 0, v.w, v.h);
  g.globalCompositeOperation = 'destination-out';
  const sleep = actNow() === 'Sleep', ts = T * cam.s;
  for (const r of rooms) {
    if (r.outdoor || !r.enclosed) continue;
    if (sleep && (r.zone === R.CELL || r.zone === R.SOLITARY)) continue;
    g.fillStyle = `rgba(0,0,0,${r.zone ? .78 : .55})`;
    for (const t of r.tiles) { const x = cam.x + (t % COLS) * ts, y = cam.y + Math.floor(t / COLS) * ts; if (x < -ts || y < -ts || x > v.w || y > v.h) continue; g.fillRect(x - .5, y - .5, ts + 1, ts + 1); }
  }
  // guards carry torches outside
  for (const a of guards) { const x = cam.x + a.x * cam.s, y = cam.y + a.y * cam.s; if (x < -100 || y < -100 || x > v.w + 100 || y > v.h + 100) continue; const rg = g.createRadialGradient(x, y, 0, x, y, 70 * cam.s); rg.addColorStop(0, 'rgba(0,0,0,.7)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - 70 * cam.s, y - 70 * cam.s, 140 * cam.s, 140 * cam.s); }
  g.globalCompositeOperation = 'source-over';
  c.drawImage(nightCv, 0, 0, v.w, v.h);
  // warm glow on lit rooms
  c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(60,40,10,${na * .25})`;
  for (const r of rooms) { if (r.outdoor || !r.enclosed || !r.zone || (sleep && (r.zone === R.CELL || r.zone === R.SOLITARY))) continue; for (const t of r.tiles) { const x = cam.x + (t % COLS) * ts, y = cam.y + Math.floor(t / COLS) * ts; if (x < -ts || y < -ts || x > v.w || y > v.h) continue; c.fillRect(x, y, ts, ts); } }
  c.globalCompositeOperation = 'source-over';
}

/* ---------- Turning and moving placed objects ---------- */
function turnObj(i) { S.objR[i] = ((S.objR[i] || 0) + 1) % 4; dirty(i); markDirty(); if (selected && selected.objAt === i) { infoHtml = ''; showInfo(); } }
function placeMovedObj(to) {
  const from = pickObj; pickObj = null; $('#hint').textContent = hintText();
  if (from == null || !S.objT[from]) return;
  if (to == null || to === from) { toastFn('Move cancelled'); return; }
  const o = S.objT[from], O = OBJ[o], r0 = S.objR[from], built = S.objS[from] === 2;
  if (S.wallT[to] || S.doorT[to] || S.objT[to]) { toastFn('That tile is taken — tap an empty tile'); pickObj = from; return; }
  if (!O.out && !(S.floorS[to] && FLOORS[S.floorT[to]].indoor)) { toastFn(`${O.n}s go on an indoor floor`); pickObj = from; return; }
  if (!O.walk) { const x = to % COLS, y = (to - x) / COLS; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (inb(x + dx, y + dy) && S.doorT[I(x + dx, y + dy)]) { toastFn('That would block a doorway'); pickObj = from; return; } }
  snapshot();
  const fx = from % COLS, fy = (from - fx) / COLS;
  if (!built) { demolish({ x: fx, y: fy, w: 1, h: 1 }, 'obj'); planObj(to, o, rot < 0 ? autoRot(to) : r0); }
  else {
    S.objT[to] = o; S.objS[to] = 2; S.objR[to] = rot < 0 ? autoRot(to) : r0; S.objT[from] = S.objS[from] = S.objR[from] = 0;
    if (S.servings && S.servings[from]) { S.servings[to] = S.servings[from]; delete S.servings[from]; }
    for (const p of inmates) if (p.home === from) { p.home = to; p.redo = true; }
    dirty(from); dirty(to); onBuilt(to); recomputeRooms(); inmates.forEach(p => { if (p.task && (p.task.tile === from)) p.redo = true; });
  }
  selected = { objAt: to }; infoHtml = ''; infoKey = ''; showInfo(); markDirty();
  toastFn(`Moved the ${O.n.toLowerCase()}`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-oturn],[data-omove],[data-odel]'); if (!b || !selected || selected.objAt == null) return;
  const i = selected.objAt;
  if (b.dataset.oturn) { snapshot(); turnObj(i); }
  if (b.dataset.omove) { pickObj = i; $('#hint').textContent = `Tap where the ${OBJ[S.objT[i]].n.toLowerCase()} should go. Press Esc or tap the same spot to cancel.`; }
  if (b.dataset.odel) { snapshot(); const x = i % COLS, y = (i - x) / COLS, n = OBJ[S.objT[i]].n; const ref = demolish({ x, y, w: 1, h: 1 }, 'obj'); selected = null; showInfo(); markDirty(); toastFn(`Removed the ${n.toLowerCase()}${ref ? ' — ' + fmt(ref) + ' back' : ''}`); }
});

/* ---------- Collapsible toolbar ---------- */
function setDockMin(min) {
  $('#dock').classList.toggle('min', min); $('#game').classList.toggle('dockmin', min);
  $('#dockTog').setAttribute('aria-expanded', String(!min)); $('#dockTog').setAttribute('aria-label', min ? 'Show the toolbar' : 'Hide the toolbar');
  if (min && tool !== 'look') { tool = 'look'; ghost = null; renderBar(); }
  try { localStorage.setItem('pa2_dockmin', min ? '1' : ''); } catch (e) {}
}
document.addEventListener('click', e => { if (e.target.closest('#dockTog')) setDockMin(!$('#dock').classList.contains('min')); });
document.addEventListener('keydown', e => { if (e.key === 't' && !e.target.closest('input,select,textarea')) setDockMin(!$('#dock').classList.contains('min')); });
try { if (localStorage.getItem('pa2_dockmin')) setTimeout(() => setDockMin(true), 0); } catch (e) {}

/* ---------- Sandbox settings ---------- */
function openSandbox() {
  const sb = S.m.sandbox || (S.m.sandbox = defaultSandbox());
  openSheet(`<h2>Sandbox settings</h2><p class="mut small">Build freely with unlimited money. Switch parts of the simulation on or off at any time — changes apply straight away. Test tools (spawn inmates, skip time, start incidents) are in the menu too.</p>
    ${SANDBOX_OPTS.map(([k, l, d]) => `<div class="srow"><div><b>${l}</b><div class="mut small">${d}</div></div><button class="chip ${sb[k] ? 'on' : ''}" data-sbx="${k}" aria-pressed="${!!sb[k]}">${sb[k] ? 'On' : 'Off'}</button></div>`).join('')}`);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-sbx]'); if (!b) return; const sb = S.m.sandbox; sb[b.dataset.sbx] = !sb[b.dataset.sbx]; markDirty(); openSandbox(); });

/* ---------- Movable map overview ---------- */
let miniDragged = false;
function applyMiniPos(pos) {
  const m = $('#mini'); if (!m) return; const g = $('#game'), W = g.clientWidth, H = g.clientHeight, w = m.offsetWidth || 200, h = m.offsetHeight || 140;
  m.style.right = m.style.bottom = 'auto';
  if (pos && pos.x != null) { m.style.left = Math.max(4, Math.min(W - w - 4, pos.x * W)) + 'px'; m.style.top = Math.max(4, Math.min(H - h - 4, pos.y * H)) + 'px'; }
  else { m.style.left = m.style.top = ''; m.style.right = ''; }
}
function setMiniPos(k) {
  const g = $('#game'), W = g.clientWidth, H = g.clientHeight, m = $('#mini'), w = m.offsetWidth || 200, h = m.offsetHeight || 140, bot = ($('#dock').getBoundingClientRect().top - g.getBoundingClientRect().top) || H - 160;
  const pos = { tr: { x: (W - w - 10) / W, y: 62 / H }, tl: { x: 10 / W, y: 110 / H }, br: { x: (W - w - 10) / W, y: (bot - h - 10) / H }, bl: { x: 10 / W, y: (bot - h - 50) / H } }[k];
  try { localStorage.setItem('pa2_minipos', JSON.stringify(pos)); } catch (e) {}
  applyMiniPos(pos);
}
function initMiniDrag() {
  const m = $('#mini'); let d = null;
  try { const p = JSON.parse(localStorage.getItem('pa2_minipos') || 'null'); if (p) setTimeout(() => applyMiniPos(p), 0); } catch (e) {}
  window.addEventListener('resize', () => { try { const p = JSON.parse(localStorage.getItem('pa2_minipos') || 'null'); if (p) applyMiniPos(p); } catch (e) {} });
  m.addEventListener('pointerdown', e => { const r = m.getBoundingClientRect(); d = { sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false }; m.setPointerCapture(e.pointerId); e.stopPropagation(); });
  m.addEventListener('pointermove', e => {
    if (!d) return; if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return; d.moved = true;
    const g = $('#game').getBoundingClientRect(); const pos = { x: (e.clientX - g.left - d.ox) / g.width, y: (e.clientY - g.top - d.oy) / g.height }; applyMiniPos(pos); d.pos = pos; m.style.cursor = 'grabbing';
  });
  m.addEventListener('pointerup', e => { if (d && d.moved) { miniDragged = true; try { localStorage.setItem('pa2_minipos', JSON.stringify(d.pos)); } catch (er) {} } d = null; m.style.cursor = ''; });
}

/* ---------- Edge scrolling while dragging a build ---------- */
function edgeScroll(ms) {
  if (!drag || drag.pan || !drag.last || !S) return;
  const v = view(), p = drag.last, rc = cv.getBoundingClientRect();
  const dockTop = $('#dock').classList.contains('min') ? v.h : Math.min(v.h, $('#bar').getBoundingClientRect().top - rc.top - 6);
  const top = 70, m = 56; let dx = 0, dy = 0;
  if (p.x < m) dx = (m - p.x) / m; else if (p.x > v.w - m) dx = -(p.x - (v.w - m)) / m;
  if (p.y < top + m) dy = (top + m - p.y) / m; else if (p.y > dockTop - m) dy = -(p.y - (dockTop - m)) / m;
  if (!dx && !dy) return;
  const sp = Math.min(40, ms) * .55; // pixels per frame, faster the closer to the edge
  cam.x += Math.max(-1.5, Math.min(1.5, dx)) * sp; cam.y += Math.max(-1.5, Math.min(1.5, dy)) * sp; clampCam();
  updateGhost(drag.t0, tileAt(p));
}

/* ---------- Expanding the map: buy a strip of land on any side ---------- */
const LAND_PER_TILE = 10, MAX_COLS = 220, MAX_ROWS = 170;
const EXPAND = { left: ['Left', 16], right: ['Right', 16], up: ['Top', 12], down: ['Bottom (above the road)', 12] };
function expandCost(dir) { const [, n] = EXPAND[dir]; return n * (dir === 'left' || dir === 'right' ? BUILD_ROWS : COLS) * LAND_PER_TILE; }
function canExpand(dir) { const [, n] = EXPAND[dir]; return dir === 'left' || dir === 'right' ? COLS + n <= MAX_COLS : ROWS + n <= MAX_ROWS; }
function expandMap(dir) {
  const [, n] = EXPAND[dir]; if (!canExpand(dir)) { toastFn('The map is as big as it can get on that side'); return; }
  const cost = expandCost(dir); if (!spend(cost, 'Land')) return;
  const oc = COLS, obr = BUILD_ROWS, nc = oc + (dir === 'left' || dir === 'right' ? n : 0), nr = ROWS + (dir === 'up' || dir === 'down' ? n : 0);
  const dx = dir === 'left' ? n : 0, dyT = dir === 'up' ? n : 0, dyD = dir === 'down' ? n : 0;
  const mxy = (x, y) => [x + dx, y + dyT + (y >= obr ? dyD : 0)];
  const mi = i => { if (i == null || i < 0) return i; const x = i % oc, y = (i - x) / oc, [a, b] = mxy(x, y); return b * nc + a; };
  const mpx = (px, py) => { const y = Math.floor(py / T); return [px + dx * T, py + (dyT + (y >= obr ? dyD : 0)) * T]; };
  const servings = {}; for (const k in (S.servings || {})) servings[mi(+k)] = S.servings[k];
  const o = JSON.parse(serialize());
  for (const k of ARR) { const a = unb64(o[k]), b = new Uint8Array(nc * nr); for (let i = 0; i < a.length; i++) if (a[i]) b[mi(i)] = a[i]; o[k] = b64(b); }
  o.cols = nc; o.rows = nr;
  o.jobs.forEach(j => j.i = mi(j.i)); (o.pallets || []).forEach(p => p.i = mi(p.i));
  for (const k in (o.people.staff || {})) o.people.staff[k].forEach(q => { [q.x, q.y] = mpx(q.x, q.y); });
  for (const k in (o.people.posts || {})) o.people.posts[k] = o.people.posts[k].map(t => t == null ? t : mi(t));
  for (const q of (o.people.inmates || [])) { q.home = mi(q.home); q.sol = q.sol == null ? q.sol : mi(q.sol); [q.x, q.y] = mpx(q.x, q.y); }
  (o.m.notes || []).forEach(t => { [t.x, t.y] = mxy(t.x, t.y); });
  const keepBus = S.busDay;
  deserialize(JSON.stringify(o)); S.servings = servings; S.busDay = keepBus;
  // a few trees on the new land
  const fresh = []; for (let y = 0; y < BUILD_ROWS - 1; y++) for (let x = 0; x < COLS; x++) { const ox = x - dx, oy = y - dyT; const old = ox >= 0 && ox < oc && (oy < 0 ? false : oy < obr ? true : (dir === 'down' ? y >= obr + dyD : false)); if (!old && !(dir === 'down' && y >= obr + dyD)) fresh.push(I(x, y)); }
  for (let k = 0; k < fresh.length / 60; k++) { const i = pick(fresh); if (!S.objT[i]) { S.objT[i] = OK.tree; S.objS[i] = 2; S.objR[i] = Math.floor(Math.random() * 4); } }
  const v = view(), cx = (v.w / 2 - cam.x) / cam.s + dx * T, cy = (v.h / 2 - cam.y) / cam.s + dyT * T;
  enterGame({ x: cx, y: cy }); markDirty();
  toastFn(`Bought more land on the ${EXPAND[dir][0].toLowerCase().replace(/ \(.*\)/, '')} — the map is now ${COLS}×${BUILD_ROWS}${cost && !S.m.test ? ` (${fmt(cost)})` : ''}`);
}
function openExpand() {
  openSheet(`<h2>Expand the map</h2><p class="mut small">Buy a strip of land on any side to make room for more buildings. Everything you've built stays where it is. Land costs ${fmt(LAND_PER_TILE)} per tile. The map is ${COLS}×${BUILD_ROWS} now (largest ${MAX_COLS}×${MAX_ROWS - 3}).</p>
    ${Object.keys(EXPAND).map(d => `<div class="srow"><div><b>${EXPAND[d][0]}</b><div class="mut small">+${EXPAND[d][1]} ${d === 'left' || d === 'right' ? 'columns' : 'rows'} · ${S.m.test ? 'free' : fmt(expandCost(d))}</div></div><button class="btn ${canExpand(d) ? 'pri' : ''}" data-expand="${d}" ${canExpand(d) ? '' : 'disabled'}>${canExpand(d) ? 'Buy land' : 'At the limit'}</button></div>`).join('')}`);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-expand]'); if (!b) return; closeSheet(); expandMap(b.dataset.expand); });

/* ---------- show unexpected errors on screen so they can be reported ---------- */
let lastErrShown = 0;
function showErr(e) {
  const msg = (e && (e.message || e.reason && e.reason.message || e)) + ''; if (Date.now() - lastErrShown < 4000) return; lastErrShown = Date.now();
  let el = document.getElementById('errbox'); if (!el) { el = document.createElement('div'); el.id = 'errbox'; el.setAttribute('role', 'alert'); el.style.cssText = 'position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:9999;background:#5c1a1a;color:#fff;border:1px solid #c44;border-radius:10px;padding:10px 14px;font:14px system-ui;max-width:90vw;box-shadow:0 6px 20px rgba(0,0,0,.5)'; el.onclick = () => el.remove(); document.body.appendChild(el); }
  el.textContent = 'Something went wrong: ' + msg.slice(0, 160) + ' (tap to close — a screenshot of this helps fix it)';
  clearTimeout(el._t); el._t = setTimeout(() => el.remove(), 15000);
}
window.addEventListener('error', e => { if (e.message && !/ResizeObserver|Script error/.test(e.message)) showErr(e.error || e.message); });
window.addEventListener('unhandledrejection', e => { const m = e.reason && (e.reason.message || e.reason) + ''; if (m && !/fetch|network|firebase|Failed to load/i.test(m)) showErr(e.reason); });
/* iPad/iPhone: after typing or picking from a list, put the page back so it fits the screen */
document.addEventListener('focusout', e => { if (e.target.closest && e.target.closest('input,select,textarea')) setTimeout(() => { window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0; }, 60); });
window.addEventListener('scroll', () => { if (window.scrollY && !document.activeElement.closest('input,select,textarea')) window.scrollTo(0, 0); });

/* ---------- Screen fit: keep the toolbar on screen (iPad viewers can be taller than what is visible) ---------- */
let liftSaved = null; try { const v = localStorage.getItem('pa2_lift'); if (v !== null && v !== '') liftSaved = +v; } catch (e) {}
function autoLift() { const vv = window.visualViewport, g = document.getElementById('game'); if (!vv || !g) return 0; const h = g.getBoundingClientRect().height; return Math.max(0, Math.round(h - (vv.height + vv.offsetTop))); }
const liftNow = () => liftSaved != null ? liftSaved : autoLift();
function applyLift() { document.documentElement.style.setProperty('--lift', Math.max(0, Math.min(600, liftNow())) + 'px'); }
function setLift(v) { liftSaved = v == null ? null : Math.max(0, Math.min(600, v)); try { localStorage.setItem('pa2_lift', liftSaved == null ? '' : String(liftSaved)); } catch (e) {} applyLift(); }
function openFit() {
  openSheet(`<h2>Screen fit</h2><p class="mut small">If the toolbar at the bottom is cut off and you have to scroll to see it, raise it here. Your choice is remembered on this device.</p>
    <div class="srow"><div><b>Toolbar raised by</b><div class="mut small">${liftSaved == null ? 'Automatic' : 'Set by you'} — now ${liftNow()} px</div></div></div>
    <div class="chips" style="margin:10px 0"><button class="chip" data-menu="lift:-40">▼ Lower</button><button class="chip" data-menu="lift:40">▲ Raise</button><button class="chip" data-menu="lift:120">▲▲ Raise a lot</button></div>
    <div class="chips"><button class="chip ${liftSaved == null ? 'on' : ''}" data-menu="lift:auto">Automatic</button><button class="chip ${liftSaved === 0 ? 'on' : ''}" data-menu="lift:0">Not raised</button></div>`);
}
['resize', 'orientationchange'].forEach(ev => window.addEventListener(ev, () => setTimeout(applyLift, 120)));
if (window.visualViewport) { visualViewport.addEventListener('resize', applyLift); visualViewport.addEventListener('scroll', applyLift); }
setTimeout(applyLift, 300); setInterval(applyLift, 3000);
