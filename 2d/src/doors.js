/* ================= Jail doors: inmates wait, a guard comes and opens them ================= */
const jailOpen = new Map(), jailReq = new Map(); let cellDayOpen = new Set();
const jailHeld = d => (jailOpen.get(d) || 0) > now;
const doorAt = pt => Math.floor(pt.y / T) * COLS + Math.floor(pt.x / T);
function guardNear(d, r) { const c = center(d); return guards.some(g => !g.hurt && Math.hypot(g.x - c.x, g.y - c.y) < T * r); }
// called from move(): true = this inmate must stop and wait at a closed jail door
function jailGate(a) {
  if (a.kind !== 'inmate' || !a.path.length || !guards.length || a.processed === false || a.intakeEscort) return false;
  const pt = a.path[0], d = doorAt(pt); if (S.doorT[d] !== 2 || S.doorS[d] !== 2 || tileOf(a) === d) return false;
  if (cellDayOpen.has(d) && !S.locked[d]) return false;   // cells stand open during the day
  if (jailHeld(d)) { jailOpen.set(d, Math.max(jailOpen.get(d), now + 2500)); return false; }
  if (guardNear(d, 1.6)) { jailOpen.set(d, now + 3500); jailReq.delete(d); return false; }   // a guard is right there (e.g. escorting)
  const q = jailReq.get(d); if (q) q.last = now; else jailReq.set(d, { first: now, last: now });
  a.doorWait = now; return true;
}
function guardJailJob(g) {
  for (const [d, q] of jailReq) if (now - q.last > 4000 || jailHeld(d)) jailReq.delete(d);
  const list = [...jailReq.entries()].filter(([d]) => !guards.some(o => o.st === 'toJail' && o.jdoor === d)).sort((x, y) => x[1].first - y[1].first);
  for (const [d] of list) {
    const spots = nbrs(d).filter(n => !blocked(n, 'staff')).sort((x, y) => Math.hypot(center(x).x - g.x, center(x).y - g.y) - Math.hypot(center(y).x - g.x, center(y).y - g.y));
    for (const s of spots) if (goTo(g, s)) { g.st = 'toJail'; g.jdoor = d; g.status = 'Going to open a jail door'; return true; }
  }
  return false;
}
function updateJailGuard(g, dt) {
  const d = g.jdoor;
  if (!jailReq.has(d) || jailHeld(d)) { g.st = 'idle'; g.jdoor = null; return; }
  if (g.path.length) return;
  if (g.st === 'toJail') { g.st = 'jailKeys'; g.t = .7; g.dir = Math.atan2(center(d).y - g.y, center(d).x - g.x); g.status = 'Opening a jail door'; return; }
  g.t -= dt; if (g.t > 0) return;
  jailOpen.set(d, now + 4500); jailReq.delete(d); g.st = 'idle'; g.jdoor = null; g.next = now + 1500;
}
