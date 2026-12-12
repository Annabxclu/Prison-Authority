/* ================= Tools, toolbar and input ================= */
const $ = s => document.querySelector(s);
let tool = 'look', sub = { wall: 1, floor: 1, door: 1, obj: OK.bed, zone: 1, area: 1, tpl: 0, plan: 1 }, rot = -1, pickObj = null;
const FACE = ['↑', '→', '↓', '←'];
// auto-turn: put the object's back against a neighbouring wall
function autoRot(i) { const x = i % COLS, y = (i - x) / COLS; const w = (dx, dy) => inb(x + dx, y + dy) && S.wallT[I(x + dx, y + dy)]; return w(0, -1) ? 0 : w(1, 0) ? 1 : w(0, 1) ? 2 : w(-1, 0) ? 3 : 0; }
const rotFor = i => rot < 0 ? autoRot(i) : rot;
const nextRot = () => { rot = rot >= 3 ? -1 : rot + 1; };
const TOOLS = [
  ['look', 'Look'], ['plan', 'Plan'], ['tpl', 'Ready-made'], ['found', 'Building'], ['wall', 'Walls'], ['floor', 'Floors'], ['door', 'Doors'], ['obj', 'Objects'], ['zone', 'Rooms'], ['area', 'Areas'], ['bulldoze', 'Demolish'], ['|'], ['regime', 'Regime'], ['inmates', 'Inmates'], ['jobs', 'Jobs'], ['policy', 'Policy'], ['report', 'Report'], ['staff', 'Staff'], ['bus', 'Bus']
];
let ICONS = null;
function makeIcons() {
  const fakeS = () => { }; // icons draw standalone shapes
  const P = (kind, dir) => thumb(g => drawPerson(g, Object.assign(person(kind, 16, 17), { dir: dir || Math.PI / 2, skin: '#d9a47a', hair: '#2a1d14', bald: false }), 0));
  ICONS = {
    look: thumb(g => { g.strokeStyle = '#dfe6ec'; g.lineWidth = 3; g.beginPath(); g.arc(13, 13, 8, 0, 7); g.stroke(); g.beginPath(); g.moveTo(19, 19); g.lineTo(27, 27); g.stroke(); }),
    found: thumb(g => { g.fillStyle = '#b5b9bd'; g.fillRect(4, 4, 24, 24); g.strokeStyle = '#3a3e43'; g.lineWidth = 4; g.strokeRect(4, 4, 24, 24); }),
    wall: thumb(g => { g.fillStyle = '#3a3e43'; g.fillRect(2, 9, 28, 14); g.fillStyle = '#6c737a'; g.fillRect(3, 10, 26, 10); g.strokeStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(3, 15); g.lineTo(29, 15); g.moveTo(12, 10); g.lineTo(12, 15); g.moveTo(21, 15); g.lineTo(21, 20); g.stroke(); }),
    fence: thumb(g => { g.strokeStyle = '#c9d0d6'; g.setLineDash([2, 2]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(2, 16); g.lineTo(30, 16); g.stroke(); g.setLineDash([]); g.fillStyle = '#6b737a'; [6, 16, 26].forEach(x => { g.beginPath(); g.arc(x, 16, 3, 0, 7); g.fill(); }); }),
    bulldoze: thumb(g => { g.fillStyle = '#f2c230'; g.fillRect(6, 12, 16, 10); g.fillStyle = '#3a3e43'; g.fillRect(4, 22, 20, 5); g.fillStyle = '#8f9aa5'; g.fillRect(22, 10, 6, 14); }),
    jobs: thumb(g => { g.fillStyle = '#c9a46a'; g.fillRect(5, 14, 22, 13); g.fillStyle = '#8a6a3a'; g.fillRect(12, 9, 8, 6); g.fillStyle = '#5a4020'; g.fillRect(5, 18, 22, 2); g.fillStyle = '#f2c230'; g.fillRect(14, 17, 4, 4); }),
    staff: P('worker'), regime: thumb(g => { g.fillStyle = '#e7edf3'; g.beginPath(); g.arc(16, 16, 12, 0, 7); g.fill(); g.strokeStyle = '#1d2329'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(16, 16); g.lineTo(16, 8); g.moveTo(16, 16); g.lineTo(22, 19); g.stroke(); }), report: thumb(g => { g.fillStyle = '#c9a46a'; g.fillRect(7, 4, 18, 24); g.fillStyle = '#f4efe6'; g.fillRect(9, 8, 14, 18); g.fillStyle = '#5a6a7a'; for (let k = 0; k < 4; k++) g.fillRect(11, 11 + k * 4, 10 - (k % 2) * 3, 2); }), bus: thumb(g => drawBusAt(g, -40, 6)), inmates: thumb(g => drawPerson(g, Object.assign(person('inmate', 16, 17), { dir: Math.PI / 2, skin: '#b97a52', hair: '#2a1d14', bald: false, rec: { cls: 'Medium' } }), 0)), policy: thumb(g => { g.fillStyle = '#d9dee3'; g.fillRect(8, 4, 16, 22); g.fillStyle = '#8a949c'; g.fillRect(12, 2, 8, 5); g.fillStyle = '#e5484d'; g.fillRect(11, 10, 3, 3); g.fillRect(11, 16, 3, 3); g.fillStyle = '#5a6a7a'; g.fillRect(16, 11, 6, 1.5); g.fillRect(16, 17, 6, 1.5); }), rotate: thumb(g => { g.strokeStyle = '#dfe6ec'; g.lineWidth = 3; g.beginPath(); g.arc(16, 16, 9, -1.2, 4); g.stroke(); g.fillStyle = '#dfe6ec'; g.beginPath(); g.moveTo(20, 2); g.lineTo(26, 8); g.lineTo(18, 10); g.fill(); })
  };
  ICONS.tpl = TEMPLATES.map(tplIcon);
  ICONS.plan = {}; for (const v of [1, 2, 3, 20].concat(PLAN_AREAS.map((a, k) => 10 + k))) ICONS.plan[v] = thumb(g => { const col = v === 20 ? '#ffd166' : planCol(v); if (v >= 10 && v < 20) { g.fillStyle = col + '88'; g.fillRect(4, 4, 24, 24); g.strokeStyle = col; g.setLineDash([4, 3]); g.lineWidth = 2; g.strokeRect(4, 4, 24, 24); } else if (v === 2) { g.fillStyle = col; g.fillRect(8, 8, 16, 16); g.strokeStyle = '#7a5a10'; g.lineWidth = 2; g.strokeRect(8, 8, 16, 16); } else if (v === 20) { g.fillStyle = col; rr(g, 3, 9, 26, 14, 4); g.fill(); g.fillStyle = '#7a5a10'; g.beginPath(); g.arc(8, 16, 3, 0, 7); g.fill(); } else { g.strokeStyle = col; g.lineWidth = v === 3 ? 2.5 : 4; g.setLineDash([5, 3]); g.strokeRect(6, 6, 20, 20); } });
  ICONS.planTool = thumb(g => { g.fillStyle = '#e8eef3'; g.fillRect(5, 4, 22, 24); g.strokeStyle = '#5aa9e6'; g.lineWidth = 1; for (let k = 8; k < 28; k += 5) { g.beginPath(); g.moveTo(5, k); g.lineTo(27, k); g.stroke(); } g.strokeStyle = '#2c4f8a'; g.lineWidth = 2.5; g.setLineDash([3, 2]); g.strokeRect(9, 9, 13, 12); });
  ICONS.floor = FLOORS.map((F, k) => F && thumb(g => { g.fillStyle = F.col; g.fillRect(3, 3, 26, 26); g.strokeStyle = 'rgba(0,0,0,.2)'; g.strokeRect(3.5, 3.5, 25, 25); if (F.grid) { g.beginPath(); g.moveTo(16, 3); g.lineTo(16, 29); g.moveTo(3, 16); g.lineTo(29, 16); g.stroke(); } if (F.checker) { g.fillStyle = F.checker; g.fillRect(3, 3, 13, 13); g.fillRect(16, 16, 13, 13); } if (F.plank) { g.beginPath(); for (let y = 9; y < 29; y += 6) { g.moveTo(3, y); g.lineTo(29, y); } g.stroke(); } }));
  ICONS.door = DOORS.map((D, k) => D && thumb(g => { g.save(); g.translate(16, 16); if (k === 4 || k === 5) { g.fillStyle = k === 5 ? '#c9a21a' : '#6b737a'; g.fillRect(-16, -3, 4, 6); g.fillRect(12, -3, 4, 6); g.strokeStyle = '#c9d0d6'; g.strokeRect(-12, -3, 24, 6); } else { g.fillStyle = '#3a3e43'; g.fillRect(-16, -7, 4, 14); g.fillRect(12, -7, 4, 14); g.fillStyle = k === 2 ? '#8a949c' : k === 3 ? '#4f6f96' : '#9a7048'; g.fillRect(-12, -4, 24, 8); if (k === 2) { g.fillStyle = '#5c656d'; for (let x = -9; x < 12; x += 5) g.fillRect(x, -4, 1.6, 8); } if (k === 3) { g.fillStyle = '#f2c230'; g.fillRect(-12, -1, 24, 2); } } g.restore(); }));
  ICONS.obj = OBJ.map((O, k) => O && thumb(g => drawObj(g, k, 0, 0, 0, false)));
  ICONS.area = [null, '#2bb7c4'].concat(CLS.map(c => UNI[c][0])).map((col, k) => k && thumb(g => { g.fillStyle = col + '40'; g.fillRect(3, 3, 26, 26); g.save(); g.beginPath(); g.rect(3, 3, 26, 26); g.clip(); g.strokeStyle = col; g.lineWidth = 3; for (let d = -26; d < 30; d += 8) { g.beginPath(); g.moveTo(3 + d, 29); g.lineTo(29 + d, 3); g.stroke(); } g.restore(); g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(3, 3, 26, 26); }));
  ICONS.zone = ROOMS.map(Z => Z && thumb(g => { g.fillStyle = Z.col + '66'; g.fillRect(3, 3, 26, 26); g.strokeStyle = Z.col; g.lineWidth = 2.5; g.strokeRect(3, 3, 26, 26); }));
  ICONS.erase = thumb(g => { g.strokeStyle = '#e5484d'; g.lineWidth = 4; g.beginPath(); g.moveTo(8, 8); g.lineTo(24, 24); g.moveTo(24, 8); g.lineTo(8, 24); g.stroke(); });
}
function toolIcon(t) { if (t === 'plan') return ICONS.planTool; if (t === 'tpl') return ICONS.tpl[sub.tpl]; if (t === 'area') return sub.area ? ICONS.area[sub.area] : ICONS.erase; if (t === 'wall') return sub.wall === 2 ? ICONS.fence : ICONS.wall; if (t === 'floor') return ICONS.floor[sub.floor]; if (t === 'door') return ICONS.door[sub.door]; if (t === 'obj') return ICONS.obj[sub.obj]; if (t === 'zone') return sub.zone ? ICONS.zone[sub.zone] : ICONS.erase; return ICONS[t]; }
function hintText() {
  const two = ' Two fingers (or right-drag) move the map.';
  switch (tool) {
    case 'look': return 'Look: tap a person, object or room for details. Red labels show rooms that still need something. Drag to move around, pinch or scroll to zoom.';
    case 'plan': return (sub.plan === 0 ? 'Erase: drag over plan marks and notes to remove them.' : sub.plan === 2 ? 'Door: tap a planned wall where a door should go.' : sub.plan === 20 ? 'Note: tap to pin a reminder on the map.' : sub.plan === 1 || sub.plan === 3 ? `${sub.plan === 1 ? 'Wall' : 'Fence'} line: drag a rectangle (or a straight line) to sketch it.` : 'Area: drag to colour a space — e.g. where each block or yard will go.') + ' Plans are free and nothing gets built until you tap Build plan.' + two;
    case 'tpl': return `${TEMPLATES[sub.tpl].n}: tap where it should go to plan the whole room — walls, floor, door, furniture and room type. Use the Door button to choose which side the door is on.` + two;
    case 'found': return `Building: drag a rectangle to lay a concrete floor with brick walls around it (${fmt(FLOORS[1].c)}/tile + ${fmt(WALLS[1].c)}/wall).` + two;
    case 'wall': return `${WALLS[sub.wall].n}: drag a rectangle for its outline, or a straight line. ${fmt(WALLS[sub.wall].c)} per tile.` + two;
    case 'floor': return `${FLOORS[sub.floor].n}: drag to lay or replace floor. ${fmt(FLOORS[sub.floor].c)} per tile.` + two;
    case 'door': return `${DOORS[sub.door].n} (${DOORS[sub.door].d}): tap a wall or fence. ${fmt(DOORS[sub.door].c)}.` + two;
    case 'obj': return `${OBJ[sub.obj].n}: tap to place, ${fmt(OBJ[sub.obj].c)}. ${OBJ[sub.obj].out ? 'Can go indoors or out.' : 'Needs an indoor floor.'} It turns to back onto the nearest wall by itself — tap a placed object to turn it again. To move one, use Look, tap it and choose Move.` + two;
    case 'area': return sub.area ? `${areaName(sub.area)}: drag over an area. ${sub.area === 1 ? 'Inmates will never walk there' : 'Only ' + CLS_L[CLS[sub.area - 2]].toLowerCase() + ' inmates can walk there, and cells inside it house only that class; staff go anywhere'}. Areas show as stripes while this tool is open.` : 'Anyone: drag to clear an area so every inmate can use it again.';
    case 'zone': return sub.zone ? `${ROOMS[sub.zone].n}: drag over an area to mark it. ${roomNeedText(sub.zone)}` : 'Remove room: drag over a room to take its room type off. Walls, floors and furniture stay.';
    case 'bulldoze': return 'Demolish: drag over an area to remove one layer at a time — furniture first, then walls and doors, then the floor. Finished work gives half the money back; blueprints give it all back.' + two;
  }
  return '';
}
function roomNeedText(z) { const D = ROOMS[z]; if (D.outdoor) return `Needs at least ${D.min} tiles.`; const n = D.need.map(([k, c]) => (c > 1 ? c + ' ' : '') + OBJ[OK[k]].n.toLowerCase() + (c > 1 ? 's' : '')); return 'Needs walls, a door' + (n.length ? ', ' + n.join(', ') : '') + (D.max ? ` (max ${D.max} tiles)` : '') + '.'; }
let barTab = (() => { try { return localStorage.getItem('pa2_bartab') || 'build'; } catch (e) { return 'build'; } })();
const SPLIT = TOOLS.findIndex(t => t[0] === '|');
function renderBar() {
  { const want = tool === 'zone'; if (want !== zonesShown) { zonesShown = want; dirtyAll(); } }
  document.querySelectorAll('[data-btab]').forEach(b => { b.classList.toggle('on', b.dataset.btab === barTab); b.setAttribute('aria-selected', b.dataset.btab === barTab); });
  $('#bar').innerHTML = (barTab === 'manage' ? TOOLS.slice(SPLIT + 1) : TOOLS.slice(0, SPLIT)).map(([t, l]) => t === '|' ? '<span class="gap"></span>' : `<button data-tool="${t}" class="${tool === t ? 'on' : ''}"><img src="${toolIcon(t)}" alt="">${l}</button>`).join('');
  const items = {
    wall: [1, 2].map(k => [k, WALLS[k].n, k === 2 ? ICONS.fence : ICONS.wall]),
    plan: [[1, 'Wall line', ICONS.plan[1]], [3, 'Fence line', ICONS.plan[3]], [2, 'Door', ICONS.plan[2]]].concat(PLAN_AREAS.map(([n], k) => [10 + k, n + ' area', ICONS.plan[10 + k]]), [[20, 'Note', ICONS.plan[20]], [0, 'Erase', ICONS.erase]]),
    tpl: TEMPLATES.map((t, k) => [k, t.n, ICONS.tpl[k]]),
    floor: FLOORS.map((F, k) => F && [k, F.n, ICONS.floor[k]]).filter(Boolean),
    door: DOORS.map((D, k) => D && [k, D.n, ICONS.door[k]]).filter(Boolean),
    obj: OBJ.map((O, k) => O && [k, O.n, ICONS.obj[k]]).filter(Boolean),
    area: [[0, 'Anyone', ICONS.erase], [1, 'Staff only', ICONS.area[1]]].concat(CLS.map((c, k) => [k + 2, CLS_S[c] + ' only', ICONS.area[k + 2]])),
    zone: [[0, 'Remove room', ICONS.erase]].concat(ROOMS.map((Z, k) => Z && [k, Z.n, ICONS.zone[k]]).filter(Boolean))
  }[tool];
  const sb = $('#subbar');
  if (barTab === 'manage') { sb.classList.remove('show'); $('#hint').textContent = 'Manage: open the regime, inmate list, jobs, policy, reports, staff, or call the bus. Switch to Build for construction tools.'; return; }
  if (items) { sb.innerHTML = (tool === 'plan' ? `<button data-planbuild="1" class="turnb"><img src="${ICONS.found || ICONS.planTool}" alt="">Build plan</button><button data-planhide="1"><img src="${ICONS.planTool}" alt="">${planHidden ? 'Show plan' : 'Hide plan'}</button><button data-planclear="1"><img src="${ICONS.erase}" alt="">Clear all</button><span class="gap"></span>` : '') + (tool === 'tpl' ? `<button data-trot="1" class="turnb"><img src="${ICONS.rotate}" alt="">Door: ${['bottom', 'left', 'top', 'right'][tplRot]}</button><span class="gap"></span>` : '') + (tool === 'obj' ? `<button data-rot="1" class="turnb"><img src="${ICONS.rotate}" alt="">${rot < 0 ? 'Turn: auto' : 'Turn: ' + FACE[rot]}</button><span class="gap"></span>` : '') + items.map(([k, l, ic]) => `<button data-sub="${k}" class="${sub[tool] === k ? 'on' : ''}"><img src="${ic}" alt="">${esc(l)}</button>`).join(''); sb.classList.add('show'); }
  else sb.classList.remove('show');
  $('#hint').textContent = hintText();
}
function bindDock() {
  $('.dock').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.planbuild || b.dataset.planhide || b.dataset.planclear) return;
    if (b.dataset.tool) { const t = b.dataset.tool; if (t === 'staff') return openStaff(); if (t === 'regime') return openRegime(); if (t === 'report') return openReport(); if (t === 'inmates') return openRoster(); if (t === 'jobs') return openJobs(); if (t === 'policy') return openPolicy(); if (t === 'bus') return callBus(false); tool = t; ghost = null; }
    if (b.dataset.sub != null) sub[tool] = +b.dataset.sub;
    if (b.dataset.rot) nextRot();
    if (b.dataset.trot) tplRot = (tplRot + 1) % 4;
    renderBar();
  });
}

/* ---------- Pointer input: one finger builds/pans, two fingers pan and zoom ---------- */
const pointers = new Map(); let drag = null, pinch = null;
const local = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
const toWorld = p => ({ x: (p.x - cam.x) / cam.s, y: (p.y - cam.y) / cam.s });
const tileAt = p => { const w = toWorld(p); return { x: Math.floor(w.x / T), y: Math.floor(w.y / T) }; };
const rectOf = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 });
function bindInput() {
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); const p = local(e); pointers.set(e.pointerId, p);
    if (pointers.size === 2) { drag = null; ghost = null; const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: cam.s, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cx: cam.x, cy: cam.y }; return; }
    drag = { p0: p, t0: tileAt(p), cx: cam.x, cy: cam.y, moved: false, pan: tool === 'look' || e.button === 1 || e.button === 2 };
    if (drag.pan) followSel = false;
    if (!drag.pan) updateGhost(drag.t0, drag.t0);
  });
  cv.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) { if (e.pointerType === 'mouse' && tool !== 'look' && !drag) hover(local(e)); return; }
    const p = local(e); pointers.set(e.pointerId, p);
    if (pinch && pointers.size === 2) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; const ns = Math.max(fitS * .9, Math.min(2.4, pinch.s * d / pinch.d)); const wx = (pinch.mx - pinch.cx) / pinch.s, wy = (pinch.my - pinch.cy) / pinch.s; cam.s = ns; cam.x = mx - wx * ns; cam.y = my - wy * ns; clampCam(); return; }
    if (!drag) return; if (Math.hypot(p.x - drag.p0.x, p.y - drag.p0.y) > 8) drag.moved = true;
    if (drag.pan) { if (drag.moved) { cam.x = drag.cx + p.x - drag.p0.x; cam.y = drag.cy + p.y - drag.p0.y; clampCam(); } return; }
    drag.last = p; updateGhost(drag.t0, tileAt(p));
  });
  const end = e => {
    pointers.delete(e.pointerId); if (pinch) { if (pointers.size < 2) pinch = null; drag = null; ghost = null; return; }
    const d = drag; drag = null; if (!d) return; const p = local(e);
    if (d.pan) { if (!d.moved) selectAt(p); return; }
    ghost = null; act(d.t0, tileAt(p));
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); const p = local(e); zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, p.x, p.y); }, { passive: false });
  window.addEventListener('keydown', e => {
    if (!S || $('#title').classList.contains('show') || e.target.closest('input,select,textarea')) return;
    const k = e.key.toLowerCase(), step = 60;
    if (k === 'arrowleft' || k === 'a') cam.x += step; else if (k === 'arrowright' || k === 'd') cam.x -= step; else if (k === 'arrowup' || k === 'w') cam.y += step; else if (k === 'arrowdown' || k === 's') cam.y -= step;
    else if (k === 'r') { nextRot(); renderBar(); } else if (k === ' ') { setSpeed(speed ? 0 : 1); e.preventDefault(); } else if ((e.ctrlKey || e.metaKey) && k === 'z') { undo(); } else if (k === 'escape') { if (pickPost) { pickPost = null; $('#hint').textContent = hintText(); toastFn('Assignment cancelled'); } if (pickObj != null) { pickObj = null; $('#hint').textContent = hintText(); toastFn('Move cancelled'); } if (pickMove) { pickMove = null; toastFn('Move cancelled'); } tool = 'look'; renderBar(); } else return;
    clampCam();
  });
}
function hover(p) { const t = tileAt(p); if (tool === 'door' || tool === 'obj' || tool === 'tpl' || (tool === 'plan' && (sub.plan === 2 || sub.plan === 20))) updateGhost(t, t); else ghost = null; }
function updateGhost(a, b) {
  if (tool === 'plan') { if (sub.plan === 2 || sub.plan === 20) { const ok = buildable(b.x, b.y); ghost = { tiles: ok ? [I(b.x, b.y)] : [], bad: !ok, text: sub.plan === 2 ? 'Plan a door · free' : 'Add a note' }; return; } const r = rectOf(a, b); ghost = { tiles: sub.plan === 1 || sub.plan === 3 ? outlineTiles(r) : rectTiles(r), bad: false, text: `${sub.plan ? (sub.plan === 1 ? 'Plan walls' : sub.plan === 3 ? 'Plan fence' : PLAN_AREAS[sub.plan - 10][0] + ' area') : 'Erase plan'} · ${r.w}×${r.h} · free`, cx: (r.x + r.w / 2) * T, cy: r.y * T }; return; }
  if (tool === 'tpl') { const P = tplAt(sub.tpl, b.x, b.y), bad = P.bad || (P.cost > S.money && !S.m.test ? 'Not enough money' : ''); ghost = { tiles: P.cells.map(c => c.i), bad: !!bad, text: bad ? `${P.t.n} — ${bad}` : `${P.t.n} ${fmt(P.cost)}`, objs: bad ? [] : P.cells.filter(c => TPL_OBJ[c.ch]).map(c => ({ i: c.i, o: OK[TPL_OBJ[c.ch]] })), walls: P.cells.filter(c => c.edge).map(c => c.i), cx: (P.ox + P.w / 2) * T, cy: P.oy * T }; return; }
  if (tool === 'door' || tool === 'obj') {
    const ok = buildable(b.x, b.y); const i = ok ? I(b.x, b.y) : 0;
    const price = tool === 'door' ? DOORS[sub.door].c : OBJ[sub.obj].c;
    if (tool === 'obj' && ok && S.objT[i] && S.objT[i] !== OK.tree) { ghost = { tiles: [i], bad: false, text: `Tap to turn the ${OBJ[S.objT[i]].n.toLowerCase()}` }; return; }
    ghost = { tiles: ok ? [i] : [], bad: !ok || price > S.money, text: `${tool === 'door' ? DOORS[sub.door].n : OBJ[sub.obj].n} ${fmt(price)}`, obj: tool === 'obj' ? sub.obj : 0, rot: ok ? rotFor(i) : 0 };
    return;
  }
  const r = rectOf(a, b); let tiles = tool === 'wall' || (tool === 'found' && false) ? outlineTiles(r) : rectTiles(r);
  let cost = 0, label = `${r.w}×${r.h}`;
  if (tool === 'found') cost = rectTiles(r).filter(i => !S.floorS[i]).length * FLOORS[1].c + outlineTiles(r).filter(i => !S.wallT[i] && !S.doorT[i]).length * WALLS[1].c;
  if (tool === 'wall') cost = tiles.filter(i => !S.wallT[i] && !S.doorT[i]).length * WALLS[sub.wall].c;
  if (tool === 'floor') cost = tiles.filter(i => S.floorT[i] !== sub.floor || !S.floorS[i]).length * FLOORS[sub.floor].c;
  if (tool === 'area') label = `${sub.area ? areaName(sub.area) : 'Anyone'} · ${label}`;
  if (tool === 'zone') label = `${sub.zone ? ROOMS[sub.zone].n : 'Remove room'} · ${label}`; else if (tool === 'bulldoze') label = `Remove ${{ obj: 'objects', struct: 'walls and doors', floor: 'floor' }[demolishLayer(r)]} · ${label}`; else label += ` · ${fmt(cost)}`;
  const bad = cost > S.money || (tool === 'found' && (r.w < 3 || r.h < 3));
  ghost = { tiles, bad, text: cost > S.money ? label + ' — not enough money' : tool === 'found' && (r.w < 3 || r.h < 3) ? 'At least 3×3' : label, cx: (r.x + r.w / 2) * T, cy: r.y * T };
}
function act(a, b) {
  const r = rectOf(a, b);
  if (tool === 'tpl') { placeTemplate(sub.tpl, b.x, b.y); return; }
  if (tool === 'plan') { if (!buildable(b.x, b.y)) return; if (sub.plan === 20) return openNote(b.x, b.y); snapshot(); if (sub.plan === 2) { S.plan[I(b.x, b.y)] = 2; dirty(I(b.x, b.y)); markDirty(); } else paintPlan(r, sub.plan); return; }
  if (tool === 'door' || tool === 'obj') { if (!buildable(b.x, b.y)) return; const i = I(b.x, b.y); if (tool === 'obj' && S.objT[i] && S.objT[i] !== OK.tree) { snapshot(); turnObj(i); return; } snapshot(); if (tool === 'door') planDoor(i, sub.door); else planObj(i, sub.obj, rotFor(i)); }
  else if (tool === 'found') { snapshot(); planFoundation(r); }
  else if (tool === 'wall') { snapshot(); planWalls(r, sub.wall); }
  else if (tool === 'floor') { snapshot(); planFloor(r, sub.floor); }
  else if (tool === 'zone') { snapshot(); paintZone(r, sub.zone); }
  else if (tool === 'area') { snapshot(); paintArea(r, sub.area); markDirty(); }
  else if (tool === 'bulldoze') { snapshot(); const L = demolishLayer(r), back = demolish(r, L); toastFn(`Removed ${{ obj: 'objects', struct: 'walls and doors', floor: 'floor' }[L]}${back ? ` · ${fmt(back)} back` : ''}${L !== 'floor' ? ' — demolish again to remove the next layer' : ''}`); }
  markDirty();
}

/* ---------- Selection info ---------- */
function selectAt(p) {
  if (pickPost) { const t = tileAt(p); return placePost(inb(t.x, t.y) ? I(t.x, t.y) : null); }
  if (pickObj != null) { const t = tileAt(p); return placeMovedObj(inb(t.x, t.y) ? I(t.x, t.y) : null); }
  if (pickMove) { const t = tileAt(p); return tryMove(inb(t.x, t.y) ? roomAt(I(t.x, t.y)) : null); }
  const w = toWorld(p); let best = null, bd = 18;
  for (const a of agents()) { const d = Math.hypot(a.x - w.x, a.y - w.y); if (d < bd) { bd = d; best = a; } }
  if (!best) { const t = tileAt(p); if (inb(t.x, t.y)) { const i = I(t.x, t.y); best = S.objT[i] && S.objT[i] !== OK.tree ? { objAt: i } : roomAt(i) || null; } }
  selected = best; showInfo();
}
let infoHtml = '', infoKey = '';
function showInfo() {
  const el = $('#info'); if (!selected) { el.classList.remove('show'); return; }
  const a = selected; let h;
  if (a.objAt != null) {
    const i = a.objAt; if (!S.objT[i]) { selected = null; return showInfo(); } const O = OBJ[S.objT[i]], r = roomAt(i);
    h = `<h3>${esc(O.n)}</h3><div class="mut">${S.objS[i] === 2 ? 'Built' : 'Planned — waiting for workers'} · pointing ${FACE[S.objR[i] || 0]}${r && r.zone ? ' · in the ' + esc(ROOMS[r.zone].n.toLowerCase()) : ''}</div>`;
  } else if (a.tiles) {
    const Z = a.zone ? ROOMS[a.zone] : null;
    h = `<h3>${Z ? esc(Z.n) : 'Unmarked area'}</h3><div class="mut">${a.tiles.length} tiles${a.outdoor ? ' · outdoors' : a.enclosed ? ' · enclosed' : ' · not enclosed'}${a.doors.size ? ` · ${a.doors.size} door${a.doors.size > 1 ? 's' : ''}` : ''}</div>`;
    { const av = [...new Set(a.tiles.map(t => S.acc[t]).filter(Boolean))]; if (av.length) h += `<div style="margin-top:4px">Area: ${av.map(v => `<b style="color:${areaCol(v)}">${areaName(v)}</b>`).join(', ')}</div>`; }
    if (Z) h += `<div style="margin-top:6px">${a.valid ? '<span class="ok">✓ Working room</span>' : `<span class="bad">Needs ${esc(a.need.join(', '))}</span>`}</div>`;
    else h += `<div style="margin-top:6px" class="mut">Use Rooms to mark what this space is for.</div>`;
    const objs = Object.entries(a.obj); if (objs.length) h += `<div class="mut" style="margin-top:4px">${objs.map(([k, n]) => `${n} ${esc(OBJ[OK[k]].n.toLowerCase())}${n > 1 ? 's' : ''}`).join(' · ')}</div>`;
    if (a.zone === R.CELL && a.valid) { const who = inmates.filter(p => a.beds.includes(p.home)); h += `<div style="margin-top:4px">${who.length ? 'Occupied by ' + who.map(p => (p.rec ? tag(p.rec.cls) + ' ' : '') + esc(p.name)).join(', ') : 'Empty'} · ${SEC_OPTS[roomSec(a)][1]}${areaSec(a) ? ' (area)' : ''}</div>`; }
    if (a.zone === R.SOLITARY && a.valid) { const who = inmates.find(p => p.sol != null && a.tiles.includes(p.sol)); h += `<div style="margin-top:4px">${who ? 'Holding ' + esc(who.name) : 'Empty'}</div>`; }
  } else {
    const roleName = { inmate: 'Inmate', guard: 'Guard', worker: 'Construction worker', cook: 'Cook', doctor: 'Doctor', visitor: 'Visitor', examiner: 'Medical examiner', teacher: 'Teacher', psychologist: 'Psychologist', psychiatrist: 'Psychiatrist' }[a.kind];
    h = `<h3>${esc(a.name)}</h3><div class="mut">${roleName}${a.sick ? ' · <span class="bad">sick</span>' : ''}${a.flagged ? ` · <span class="bad">had ${esc(a.flagged)} at intake</span>` : ''}</div><div style="margin-top:4px">${esc(a.status)}</div>`;
    if (a.kind === 'inmate' && a.n) h += `<div class="needs">${NEEDS.map(([k, l]) => { const v = Math.round(a.n[k]); return `<span>${l}</span><i><b style="width:${v}%;background:${v < 30 ? '#e5484d' : v < 55 ? '#e8b931' : '#4cc38a'}"></b></i>`; }).join('')}<span>Mood</span><i><b style="width:${Math.round(a.mood || 0)}%;background:#7fb3ff"></b></i></div>`;
    if (a.kind === 'inmate') h += inmateDetails(a);
  }
  if (h !== infoHtml) { $('#infoBody').innerHTML = h; infoHtml = h; }
  const act = infoActions(a); if (act !== infoKey) { $('#infoAct').innerHTML = act; infoKey = act; }
  el.classList.add('show');
}

/* ---------- Sheets: staff and menu ---------- */
function openSheet(html) { $('#sheetBody').innerHTML = html; $('#sheet').classList.add('show'); }
function closeSheet() { $('#sheet').classList.remove('show'); }
function openStaff() {
  const row = (kind, label, list, desc) => `<div class="srow"><div><b>${label}</b> <span class="mut">× ${list.length}</span><div class="mut small">${desc}</div></div><div class="row"><button class="btn" data-dismiss="${kind}" ${list.length ? '' : 'disabled'}>Dismiss</button><button class="btn pri" data-hire="${kind}">Hire ${fmt(HIRE[kind])}</button></div></div>`;
  openSheet(`<h2>Staff</h2><div class="row" style="margin-bottom:8px"><button class="btn pri" data-posts="1">Where staff work…</button></div>${row('worker', 'Construction workers', workers, `Fetch materials and build everything you plan. ${fmt(WAGE.worker)}/day each.`)}${row('guard', 'Guards', guards, `Search new arrivals, lock and unlock cell doors, patrol. ${fmt(WAGE.guard)}/day each.`)}${row('cook', 'Cooks', cooks, `Cook in the kitchen and fill the serving tables before meals. ${fmt(WAGE.cook)}/day each.`)}${row('doctor', 'Doctors', doctors, `Treat sick and injured inmates in the infirmary. ${fmt(WAGE.doctor)}/day each.`)}${row('teacher', 'Teachers', teachers, `Teach Education, Life skills and Vocational training (classroom or workshop). ${fmt(WAGE.teacher)}/day each.`)}${row('psychologist', 'Psychologists', psychologists, `Run Anger management and Substance recovery. ${fmt(WAGE.psychologist)}/day each.`)}${row('psychiatrist', 'Psychiatrists', psychiatrists, `Treat criminally insane inmates and keep them stable. ${fmt(WAGE.psychiatrist)}/day each.`)}
    <p class="mut small">Each inmate brings ${fmt(FUND_RATE.Minimum)}–${fmt(FUND_RATE.DeathRow)} a day in government funding depending on their class, paid at midnight along with wages.</p>`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-hire],[data-dismiss],[data-menu],#sheetClose,#infoClose'); if (!b) return;
  if (b.id === 'sheetClose') return closeSheet(); if (b.id === 'infoClose') { selected = null; return showInfo(); }
  if (b.dataset.hire) { hire(b.dataset.hire); openStaff(); markDirty(); }
  if (b.dataset.dismiss) { dismiss(b.dataset.dismiss); openStaff(); markDirty(); }
  if (b.dataset.menu) menuAction(b.dataset.menu);
});
let toastT = 0;
toastFn = m => { pushAlert(m); const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3600); };

/* ---------- Regime and report ---------- */
let regTab = 'default';
function openRegime() {
  const R2 = S.m.regimes || (S.m.regimes = {}), own = regTab !== 'default' && R2[regTab], reg = regTab === 'default' ? S.regime : own;
  const tabsH = `<div class="tabs">${[['default', 'Default']].concat(CLS.map(c => [c, CLS_S[c]])).map(([k, l]) => `<button data-rtb="${k}" class="${regTab === k ? 'on' : ''}">${l}${k !== 'default' && R2[k] ? ' •' : ''}</button>`).join('')}</div>`;
  let body;
  if (regTab !== 'default' && !own) body = `<p><b>${CLS_L[regTab]}</b> follows the default schedule.</p><div class="row"><button class="btn pri" data-rgown="1">Give ${CLS_L[regTab].toLowerCase()} its own schedule</button></div>`;
  else {
    const who = regTab === 'default' ? `Every class without its own schedule${CLS.some(c => R2[c]) ? ` (all except ${CLS.filter(c => R2[c]).map(c => CLS_S[c]).join(', ')})` : ''}` : CLS_L[regTab];
    body = `<p class="mut small"><b>${who}</b>. Pick an activity from each hour's list. Guards lock cell doors when everyone in the cell is on Sleep or Lockup.</p><div class="rgrid">${reg.map((a, h) => `<label class="rg" style="background:${ACT_COL[a]}"><span>${String(h).padStart(2, '0')}:00</span><select data-rgs="${h}" aria-label="Activity at ${String(h).padStart(2, '0')}:00">${ACTS.map(x => `<option${x === a ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="btn" data-rgreset="1">Reset to the standard day</button>${regTab !== 'default' ? '<button class="btn" data-rgdrop="1">Use the default schedule instead</button>' : ''}</div>`;
  }
  openSheet(`<h2>Daily regime</h2><div class="srow" style="margin:6px 0"><div><b>Needs anytime</b><div class="mut small">${S.m.strictRegime ? 'Off — inmates only shower or use the toilet at the scheduled times (and in free time).' : 'On — inmates who badly need the toilet or a shower go whenever they need to, then return to the schedule.'}</div></div><button class="chip ${S.m.strictRegime ? '' : 'on'}" data-strict="1">${S.m.strictRegime ? 'Off' : 'On'}</button></div><p class="mut small">Each security class can have its own day — for example keep maximum security in the yard while minimum security eats, so they never mix. A dot marks classes with their own schedule.</p>${tabsH}${body}
    <div class="legend">${ACTS.map(a => `<span><i style="background:${ACT_COL[a]}"></i>${a}: ${ACT_TXT[a]}</span>`).join('')}</div>`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rg],[data-rgreset],[data-rtb],[data-rgown],[data-rgdrop]'); if (!b) return;
  const R2 = S.m.regimes || (S.m.regimes = {});
  if (b.dataset.rtb) regTab = b.dataset.rtb;
  else if (b.dataset.rgown) R2[regTab] = S.regime.slice();
  else if (b.dataset.rgdrop) delete R2[regTab];
  else { const reg = regTab === 'default' ? S.regime : R2[regTab]; if (!reg) return;
    if (b.dataset.rgreset) { const d = defaultRegime(); for (let h = 0; h < 24; h++) reg[h] = d[h]; }
    else { const h = +b.dataset.rg; reg[h] = ACTS[(ACTS.indexOf(reg[h]) + 1) % ACTS.length]; } }
  inmates.forEach(p => p.redo = true); markDirty(); openRegime();
});

document.addEventListener('change', e => {
  const sel = e.target.closest('[data-rgs]'); if (!sel) return;
  const R2 = S.m.regimes || (S.m.regimes = {}), reg = regTab === 'default' ? S.regime : R2[regTab]; if (!reg) return;
  reg[+sel.dataset.rgs] = sel.value; inmates.forEach(p => p.redo = true); markDirty();
  const top = $('.sheetIn').scrollTop; openRegime(); $('.sheetIn').scrollTop = top;
});

document.addEventListener('click', e => {
  const b = e.target.closest('[data-btab]'); if (!b) return;
  barTab = b.dataset.btab; try { localStorage.setItem('pa2_bartab', barTab); } catch (er) {}
  if (barTab === 'manage' && tool !== 'look') { tool = 'look'; ghost = null; }
  try { if ($('#dock').classList.contains('min')) setDockMin(false); renderBar(); } catch (er) { tool = 'look'; ghost = null; try { renderBar(); } catch (e2) {} showErr(er); }
  $('#bar').scrollLeft = 0;
});

document.addEventListener('click', e => { const b = e.target.closest('[data-strict]'); if (!b) return; S.m.strictRegime = !S.m.strictRegime; inmates.forEach(p => p.redo = true); markDirty(); openRegime(); });
