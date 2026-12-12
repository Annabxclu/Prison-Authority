/* ================= Morgue: bodies wait here until the medical examiner takes them away ================= */
const bodyList = () => S.m.bodies || (S.m.bodies = []);
let examiner = null, morgueHour = -1;
function morgueSlabs() { return objTiles(validRooms(R.MORGUE), 'slab'); }
function freeSlab() { const used = new Set(bodyList().map(b => b.slab).filter(x => x != null)); guards.forEach(g => { if (g.slab != null) used.add(g.slab); }); return morgueSlabs().find(t => !used.has(t)) ?? null; }
function addBody(a, who, cause) {
  const b = { id: (S.m.bseq = (S.m.bseq || 0) + 1), name: a.name, who, cause, x: a.x, y: a.y, skin: a.skin, st: 'scene', t: S.tmin, due: S.tmin + 360, slab: null };
  bodyList().push(b);
  if (!morgueSlabs().length) toastFn(`${a.name}'s body will stay where it is until the medical examiner comes (about 6 hours). Build a morgue with a morgue fridge so guards can move bodies out of sight`);
  return b;
}
// guards: pick up a body and carry it to a free morgue fridge
function guardBodyJob(g) {
  const b = bodyList().find(b => b.st === 'scene' && !guards.some(o => o.body === b)); if (!b) return false;
  const slab = freeSlab(); if (slab == null) return false;
  if (!goTo(g, Math.floor(b.y / T) * COLS + Math.floor(b.x / T))) return false;
  g.st = 'toBody'; g.body = b; g.slab = slab; g.status = `Going to collect ${b.name}'s body`; return true;
}
function updateBodyGuard(g) {
  const b = g.body; const drop = () => { if (b && b.st === 'carried') { b.st = 'scene'; b.x = g.x; b.y = g.y; } g.body = null; g.slab = null; g.st = 'idle'; };
  if (!b || !bodyList().includes(b) || b.st === 'taken') return drop();
  if (g.st === 'toBody') { if (g.path.length) return; b.st = 'carried'; if (!goTo(g, g.slab)) return drop(); g.st = 'carryBody'; g.status = `Carrying ${b.name}'s body to the morgue`; return; }
  if (g.path.length) return;
  const c = center(g.slab); b.st = 'morgue'; b.slab = g.slab; b.x = c.x; b.y = c.y; b.due = Math.max(S.tmin + 90, Math.min(b.due, S.tmin + 180));
  g.body = null; g.slab = null; g.st = 'idle'; g.next = now + 800; markDirty();
}
// the medical examiner arrives from the road, examines the body and takes it away
function callExaminer(b) {
  const side = Math.random() < .5 ? 1 : COLS - 2, v = person('examiner', side * T, (BUILD_ROWS + .5) * T); v.shirt = '#2b2f36';
  const t = Math.floor(b.y / T) * COLS + Math.floor(b.x / T);
  const spot = [t].concat(nbrs(t)).find(n => !blocked(n, 'staff') && goTo(v, n, false, 'staff'));
  if (spot == null) { finishBody(b, true); return; }
  v.mx = { b, st: 'in', side }; v.status = `Medical examiner — coming for ${b.name}`; visitors.push(v); examiner = v;
}
function finishBody(b, quiet) {
  S.m.bodies = bodyList().filter(x => x !== b); S.m.stats.bodies = (S.m.stats.bodies || 0) + 1;
  toastFn(`The medical examiner took ${b.name}'s body away${quiet ? '' : ''}`); markDirty();
}
function updateMorgue(dt) {
  const L = bodyList();
  for (const b of L) if (b.st === 'carried') { const g = guards.find(x => x.body === b); if (!g) b.st = 'scene'; else { b.x = g.x; b.y = g.y + 3; } }
  if (examiner) {
    const v = examiner, m = v.mx;
    if (!visitors.includes(v)) { if (m.st === 'out') finishBody(m.b); examiner = null; }
    else if (m.st === 'in' && !v.path.length) { if (m.b.st === 'carried') return; m.st = 'exam'; m.t = 7; v.dir = Math.atan2(m.b.y - v.y, m.b.x - v.x); v.status = `Examining ${m.b.name}'s body`; }
    else if (m.st === 'exam') { v.working = true; m.t -= dt; if (m.t <= 0) { v.working = false; m.st = 'out'; m.b.st = 'taken'; v.leaving = true; v.status = `Taking ${m.b.name}'s body away`; goTo(v, sidewalk(m.side), false, 'staff'); } }
    else if (m.st === 'out') { m.b.x = v.x; m.b.y = v.y + 3; }
  } else {
    for (const b of L.filter(b => b.st === 'taken')) S.m.bodies = bodyList().filter(x => x !== b);
    const b = bodyList().find(b => (b.st === 'scene' || b.st === 'morgue') && S.tmin >= b.due && !guards.some(g => g.body === b)); if (b) callExaminer(b);
  }
  const h = hourNow(); if (h !== morgueHour) { morgueHour = h;
    for (const b of bodyList()) if (b.st === 'scene') for (const o of inmates) if (o.rec && Math.hypot(o.x - b.x, o.y - b.y) < 6 * T) { o.rec.stress = (o.rec.stress || 0) + 3; if (o.n) o.n.rec = Math.max(0, o.n.rec - 4); } }
}
function drawBodies(c) {
  for (const b of bodyList()) {
    c.save(); c.translate(b.x, b.y); if (b.st === 'carried' || b.st === 'taken') c.rotate(Math.PI / 2);
    if (b.st !== 'morgue') { c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(1, 2, 9, 13, 0, 0, 7); c.fill(); }
    c.fillStyle = '#eef0f2'; c.strokeStyle = '#9aa3ab'; c.lineWidth = 1.2; rr(c, -7, -12, 14, 24, 6); c.fill(); c.stroke();
    c.fillStyle = '#f7f8f9'; c.beginPath(); c.arc(0, -7.5, 4.6, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(120,130,140,.5)'; c.beginPath(); c.moveTo(-4, -1); c.lineTo(4, -1); c.moveTo(-4, 5); c.lineTo(4, 5); c.stroke();
    if (b.st === 'morgue' || b.st === 'scene') { c.fillStyle = '#f2c230'; c.fillRect(-2, 10, 4, 3); }
    c.restore();
  }
}
// an inmate kills a guard
function killStaff(p, g) {
  if (!g || !guards.includes(g)) return;
  guards = guards.filter(x => x !== g); if (selected === g) { selected = null; showInfo(); }
  for (const o of inmates) if (o.task && o.task.g === g) o.task = null;
  S.m.stats.staffKilled = (S.m.stats.staffKilled || 0) + 1; money(-15000, 'Penalties');
  addBody(g, 'staff', `Killed by ${p.name}`);
  logIncident('Murder', p, [], `killed guard ${g.name}`, false);
  const r = p.rec; if (r.cls !== 'DeathRow') { r.life = true; r.release = 0; r.parole = 0; if (r.cls !== 'Insane') r.cls = 'Maximum'; hist(p, `Charged with the murder of guard ${g.name} — now serving a life sentence (maximum security).`); assignCells(); }
  for (const o of inmates) if (o !== p && o.rec) o.rec.stress = (o.rec.stress || 0) + 6;
  toastFn(`Murder: guard ${g.name} was killed by ${p.name}. $15,000 penalty — hire a replacement in Staff`); alarm(p);
}
