/* ================= People, vehicles and their behaviour ================= */
let workers = [], guards = [], inmates = [], truck = null, bus = null, now = 0;
const agents = () => workers.concat(guards, inmates);
function person(kind, x, y) { return { kind, name: pick(FN) + ' ' + pick(LN), x, y, dir: -Math.PI / 2, phase: 0, path: [], skin: pick(SKIN), hair: pick(HAIR), bald: Math.random() < .2, status: '', bubble: null, sleep: false, carry: false, work: 0, st: 'idle', jobs: [] }; }
const sidewalk = x => I(Math.max(0, Math.min(COLS - 1, x)), BUILD_ROWS);
const tileOf = a => I(Math.max(0, Math.min(COLS - 1, Math.floor(a.x / T))), Math.max(0, Math.min(ROWS - 1, Math.floor(a.y / T))));

/* ---------- A* path finding ---------- */
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
let G = null, CAME = null, CLOSED = null, STAMP = null, stampN = 0;
function astar(start, goal, who) {
  if (start === goal) return [];
  if (!G || G.length !== N) { G = new Float32Array(N); CAME = new Int32Array(N); CLOSED = new Uint32Array(N); STAMP = new Uint32Array(N); }
  stampN++; const hp = []; const gx = goal % COLS, gy = (goal - gx) / COLS;
  const h = i => { const x = i % COLS, y = (i - x) / COLS, dx = Math.abs(x - gx), dy = Math.abs(y - gy); return Math.max(dx, dy) + .414 * Math.min(dx, dy); };
  const push = (f, i) => { hp.push([f, i]); let k = hp.length - 1; while (k) { const p = (k - 1) >> 1; if (hp[p][0] <= hp[k][0]) break; [hp[p], hp[k]] = [hp[k], hp[p]]; k = p; } };
  const pop = () => { const top = hp[0], last = hp.pop(); if (hp.length) { hp[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < hp.length && hp[l][0] < hp[m][0]) m = l; if (r < hp.length && hp[r][0] < hp[m][0]) m = r; if (m === k) break; [hp[m], hp[k]] = [hp[k], hp[m]]; k = m; } } return top[1]; };
  const g = i => STAMP[i] === stampN ? G[i] : 1e9;
  STAMP[start] = stampN; G[start] = 0; CAME[start] = -1; push(h(start), start); let found = false, it = 0;
  while (hp.length && it++ < 40000) {
    const cur = pop(); if (cur === goal) { found = true; break; } if (CLOSED[cur] === stampN) continue; CLOSED[cur] = stampN;
    const cx = cur % COLS, cy = (cur - cx) / COLS;
    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx, ny = cy + dy; if (!inb(nx, ny)) continue; const ni = I(nx, ny);
      if (blocked(ni, who)) continue;
      if (dx && dy && (blocked(I(cx + dx, cy), who) || blocked(I(cx, cy + dy), who) || S.doorS[ni] === 2 || S.doorS[cur] === 2)) continue; // no diagonal through doors or corners
      const ng = g(cur) + cost; if (ng < g(ni)) { STAMP[ni] = stampN; G[ni] = ng; CAME[ni] = cur; push(ng + h(ni), ni); }
    }
  }
  if (!found) return null;
  const path = []; for (let c = goal; c !== start && c >= 0; c = CAME[c]) path.push(c); return path.reverse();
}
function goTo(a, goal, jitter) {
  const p = astar(tileOf(a), goal, a.kind === 'inmate' ? 'inmate' : 'staff'); if (!p) return false;
  a.path = p.map(center); if (jitter && a.path.length) { const l = a.path[a.path.length - 1]; l.x += (Math.random() - .5) * 12; l.y += (Math.random() - .5) * 12; }
  return true;
}
function nudge(a) { const t = tileOf(a), x = t % COLS, y = (t - x) / COLS; for (const [dx, dy] of DIRS) if (inb(x + dx, y + dy) && !blocked(I(x + dx, y + dy), 'staff')) { const c = center(I(x + dx, y + dy)); a.x = c.x; a.y = c.y; a.path = []; return; } }
function onBuilt(i) { if (blocked(i, 'staff')) for (const a of agents()) if (tileOf(a) === i) nudge(a); }
function move(a, dt, sp) {
  let left = sp * T * dt; const moving = a.path.length > 0;
  while (left > 0 && a.path.length) { const t = a.path[0], dx = t.x - a.x, dy = t.y - a.y, d = Math.hypot(dx, dy); if (d > .01) a.dir = Math.atan2(dy, dx); if (d <= left) { a.x = t.x; a.y = t.y; a.path.shift(); left -= d; } else { a.x += dx / d * left; a.y += dy / d * left; left = 0; } }
  a.moving = moving; if (moving) a.phase += dt * sp * 4.2;
}

/* ---------- Construction workers ---------- */
const CARRY = { floor: '#9aa1a8', wall: '#a64b3a', door: '#6d4c2c', obj: '#9a7048' };
function jobLabel(j) { return j.k === 'obj' ? 'a ' + OBJ[S.objT[j.i]].n.toLowerCase() : j.k === 'floor' ? 'the floor' : j.k === 'wall' ? (S.wallT[j.i] === 2 ? 'a fence' : 'a wall') : 'a ' + DOORS[S.doorT[j.i]].n.toLowerCase(); }
function standTiles(j) {
  const x = j.i % COLS, y = (j.i - x) / COLS, out = [];
  const near = j.k === 'wall' || j.k === 'door' ? [[0, 1], [0, -1], [1, 0], [-1, 0]] : [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  if (j.k === 'floor' && !blocked(j.i, 'staff')) out.push(j.i);
  for (const [dx, dy] of near) if (inb(x + dx, y + dy) && !blocked(I(x + dx, y + dy), 'staff')) out.push(I(x + dx, y + dy));
  if (j.k === 'obj' && !blocked(j.i, 'staff')) out.push(j.i);
  return out;
}
function releaseJobs(w) { for (const j of w.jobs) if (j.by === w) { j.by = null; j.sup = false; } w.jobs = []; w.st = 'idle'; w.carry = false; }
function releaseAllJobs() { workers.forEach(releaseJobs); S.jobs.forEach(j => { j.by = null; j.sup = false; }); }
function startJob(w) {
  while (w.jobs.length) {
    const j = w.jobs[0]; if (!S.jobs.includes(j)) { w.jobs.shift(); continue; }
    const st = standTiles(j).sort((a, b) => Math.hypot(center(a).x - w.x, center(a).y - w.y) - Math.hypot(center(b).x - w.x, center(b).y - w.y));
    let ok = false; for (const s of st.slice(0, 4)) if (goTo(w, s)) { ok = true; break; }
    if (ok) { w.target = j; w.st = 'go'; w.status = `Carrying materials for ${jobLabel(j)}`; return; }
    j.by = null; j.wait = now + 2500; w.jobs.shift();
  }
  w.st = 'idle'; w.carry = false;
}
function nearestPallet(w) { let best = null, bd = 1e9; for (const p of S.pallets) if (p.u > 0) { const c = center(p.i), d = Math.hypot(c.x - w.x, c.y - w.y); if (d < bd) { bd = d; best = p; } } return best; }
function updateWorker(w, dt) {
  w.bubble = null;
  if (w.st === 'idle') {
    w.status = 'Waiting for work';
    const open = S.jobs.filter(j => !j.by && j.wait < now && jobReady(j));
    if (!open.length) { if (!w.path.length && Math.random() < .004) goTo(w, sidewalk(2 + Math.floor(Math.random() * 8)), true); return; }
    open.sort((a, b) => Math.hypot(center(a.i).x - w.x, center(a.i).y - w.y) - Math.hypot(center(b.i).x - w.x, center(b.i).y - w.y));
    const f = open[0], fx = f.i % COLS, fy = (f.i - fx) / COLS;
    const batch = [f].concat(open.filter(j => j !== f && j.k === f.k && Math.abs(j.i % COLS - fx) + Math.abs(Math.floor(j.i / COLS) - fy) <= 4).slice(0, f.k === 'floor' ? 7 : 4));
    if (w.carry) { batch.forEach(j => j.by = w); w.jobs = batch; return startJob(w); }
    const p = nearestPallet(w);
    if (!p) { w.status = 'Waiting for a delivery of materials'; w.bubble = 'box'; return; }
    batch.forEach(j => j.by = w); w.jobs = batch; w.pallet = p;
    if (goTo(w, p.i)) { w.st = 'fetch'; w.status = 'Fetching materials from the pallets'; } else { releaseJobs(w); f.wait = now + 3000; }
  } else if (w.st === 'fetch' && !w.path.length) {
    const p = w.pallet; if (!S.pallets.includes(p) || p.u <= 0) { releaseJobs(w); return; }
    const take = Math.min(w.jobs.length, p.u); p.u -= take; if (p.u <= 0) S.pallets = S.pallets.filter(x => x !== p);
    w.jobs.slice(take).forEach(j => { j.by = null; }); w.jobs = w.jobs.slice(0, take); w.jobs.forEach(j => j.sup = true);
    w.st = 'load'; w.t = .45; w.status = 'Loading materials'; w.carryCol = CARRY[w.jobs[0].k];
  } else if (w.st === 'load') { w.t -= dt; if (w.t <= 0) { w.carry = true; startJob(w); } }
  else if (w.st === 'go' && !w.path.length) { const j = w.target; if (!S.jobs.includes(j)) return startJob(w); if (!jobReady(j)) { j.by = null; j.wait = now + 1500; w.jobs.shift(); return startJob(w); } w.st = 'work'; w.t = WORK_TIME[j.k]; const c = center(j.i); w.dir = Math.atan2(c.y - w.y, c.x - w.x); w.status = `Building ${jobLabel(j)}`; }
  else if (w.st === 'work') {
    const j = w.target; if (!S.jobs.includes(j)) { w.jobs.shift(); return startJob(w); }
    w.t -= dt; j.prog = 1 - w.t / WORK_TIME[j.k]; w.work += dt * 14;
    if (Math.random() < dt * 8) { const c = center(j.i); dust.push({ x: c.x + (Math.random() - .5) * 18, y: c.y + (Math.random() - .5) * 18, r: 3 + Math.random() * 4, life: .6 }); }
    if (w.t <= 0) { completeJob(j); w.jobs.shift(); if (w.jobs.length) startJob(w); else { w.st = 'idle'; w.carry = false; } }
  }
}

/* ---------- Deliveries ---------- */
function deliveryTiles() {
  const d = validRooms(R.DELIVERIES).flatMap(r => r.tiles).filter(t => !blocked(t, 'staff') && !S.objT[t]);
  const base = d.length ? d : Array.from({ length: 14 }, (_, k) => sidewalk(2 + k));
  return base.filter(t => !S.pallets.some(p => p.i === t));
}
function updateDeliveries(dt) {
  if (!truck) {
    const need = S.jobs.filter(j => !j.sup).length, have = S.pallets.reduce((s, p) => s + p.u, 0);
    if (need > have && S.pallets.length < 14) { const load = Math.min(8, Math.ceil((need - have) / 10)); truck = { x: -150, st: 'in', load, t: 0 }; }
    return;
  }
  const stopX = 3 * T, y = (BUILD_ROWS + 1) * T + 2;
  truck.y = y;
  if (truck.st === 'in') { truck.x = Math.min(stopX, truck.x + 240 * dt); if (truck.x >= stopX) { truck.st = 'unload'; truck.t = 0; } }
  else if (truck.st === 'unload') { truck.t += dt; if (truck.load > 0 && truck.t > .35) { truck.t = 0; const free = deliveryTiles(); if (!free.length || S.pallets.length >= 14) truck.load = 0; else { S.pallets.push({ i: free[0], u: 10 }); truck.load--; } } if (truck.load <= 0 && truck.t > .6) { truck.st = 'out'; S.stats.deliveries++; } }
  else { truck.x += 280 * dt; if (truck.x > WW + 200) truck = null; }
}
function drawVehicles(c) { if (truck) drawTruckAt(c, truck.x, truck.y, truck.load); if (bus) drawBusAt(c, bus.x, (BUILD_ROWS + 1) * T + 2); }

/* ---------- Guards ---------- */
function updateGuard(g, dt) {
  // intake searches come first
  if (g.st === 'toSearch') {
    const p = g.target; if (!inmates.includes(p) || p.processed) { g.st = 'idle'; g.target = null; return; }
    if (!g.path.length) { g.st = 'search'; g.t = SEARCH_TIME; g.dir = Math.atan2(p.y - g.y, p.x - g.x); p.intake = 'searching'; p.handsUp = true; p.dir = g.dir + Math.PI; p.status = `Being searched by ${g.name}`; g.status = `Searching ${p.name}`; }
    return;
  }
  if (g.st === 'search') {
    const p = g.target; if (!inmates.includes(p)) { g.st = 'idle'; return; }
    g.t -= dt; p.searchProg = 1 - g.t / SEARCH_TIME;
    if (g.t <= 0) {
      p.handsUp = false; p.searchProg = 0; p.processed = true; p.intake = 'done'; p.retarget = true; g.st = 'idle'; g.target = null; g.next = now + 800;
      if (Math.random() < .15) { const item = pick(CONTRABAND); S.stats.contraband = (S.stats.contraband || 0) + 1; toastFn(`Intake search: ${g.name} found ${item} on ${p.name}`); p.flagged = item; }
      assignCells(); markDirty();
    }
    return;
  }
  const waiting = inmates.find(p => !p.processed && p.intake === 'waiting' && !p.path.length && !guards.some(o => o.target === p));
  if (waiting) {
    const t = tileOf(waiting), x = t % COLS, y = (t - x) / COLS;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const n = I(x + dx, y + dy); if (inb(x + dx, y + dy) && !blocked(n, 'staff') && goTo(g, n)) { g.st = 'toSearch'; g.target = waiting; g.status = `Going to search ${waiting.name}`; return; } }
  }
  if (g.path.length || now < (g.next || 0)) return;
  const pool = []; for (let k = 0; k < 40; k++) { const i = Math.floor(Math.random() * N); if (S.floorS[i] >= 2 && !blocked(i, 'staff')) pool.push(i); }
  goTo(g, pool.length ? pick(pool) : sidewalk(20 + Math.floor(Math.random() * 20)), true); g.next = now + 3000 + Math.random() * 6000; g.status = 'On patrol';
}

/* ---------- Inmates ---------- */
function cellSlots() { return validRooms(R.CELL).flatMap(r => r.beds); }
function assignCells() {
  const slots = new Set(cellSlots()), taken = new Set();
  for (const p of inmates) { if (p.home != null && slots.has(p.home) && !taken.has(p.home)) taken.add(p.home); else if (p.home != null) { p.home = null; p.retarget = true; } }
  for (const p of inmates) if (p.home == null && p.processed !== false) { const free = [...slots].find(s => !taken.has(s)); if (free != null) { p.home = free; taken.add(free); p.retarget = true; } }
}
const freeCells = () => { const used = new Set(inmates.map(p => p.home)); return cellSlots().filter(s => !used.has(s)).length; };
function roomsChanged() { if (inmates) assignCells(); }
function activity(h) { if (h < 7 || h >= 22) return 'sleep'; if (h === 7 || h === 12 || h === 17) return 'eat'; if ((h >= 8 && h <= 11) || (h >= 13 && h <= 15)) return 'yard'; if (h === 16 || h === 18) return 'shower'; return 'cell'; }
const randFree = tiles => { const w = tiles.filter(t => !blocked(t, 'inmate')); return w.length ? pick(w) : null; };
function targetFor(p, h) {
  p.sleep = false; p.bubble = null; p.wantSleep = false;
  if (p.home == null) { p.status = 'Waiting — no finished cell for them'; p.bubble = '?'; return sidewalk(Math.floor(COLS / 2) - 4 + Math.floor(Math.random() * 8)); }
  const cell = rooms.find(r => r.beds.includes(p.home)); const inCell = () => randFree(cell ? cell.tiles : [p.home]) ?? p.home;
  const a = activity(h);
  if (a === 'sleep') { p.status = 'Sleeping'; p.wantSleep = true; return p.home; }
  if (a === 'eat') { const c = validRooms(R.CANTEEN); if (c.length) { const r = pick(c); const seats = r.tiles.filter(t => !blocked(t, 'inmate') && [1, -1, COLS, -COLS].some(d => S.objT[t + d] === OK.table && S.objS[t + d] === 2)); p.status = 'Eating in the canteen'; return pick(seats.length ? seats : r.tiles.filter(t => !blocked(t, 'inmate'))); } p.status = 'Eating in their cell — no canteen'; p.bubble = 'food'; return inCell(); }
  if (a === 'yard') { const y = validRooms(R.YARD); if (y.length) { p.status = 'In the yard'; return randFree(pick(y).tiles) ?? inCell(); } p.status = 'Stuck in their cell — no yard'; p.bubble = 'yard'; return inCell(); }
  if (a === 'shower') { const s = validRooms(R.SHOWERS); if (s.length) { const r = pick(s); const sh = r.tiles.filter(t => S.objT[t] === OK.shower && S.objS[t] === 2); p.status = 'Taking a shower'; return pick(sh.length ? sh : r.tiles); } p.status = 'Can\'t shower — no shower room'; p.bubble = 'shower'; return inCell(); }
  p.status = 'Free time in their cell'; return inCell();
}
function updateIntake(p) {
  const rec = validRooms(R.RECEPTION);
  if (!rec.length) { p.status = 'Waiting outside — no reception room to process them'; p.bubble = '?'; if (p.intake !== 'outside' && !p.path.length) { p.intake = 'outside'; goTo(p, sidewalk(Math.floor(COLS / 2) - 3 + Math.floor(Math.random() * 6)), true); } return; }
  if (p.intake === 'new' || p.intake === 'outside') {
    const r = pick(rec); const benches = r.tiles.filter(t => S.objT[t] === OK.bench && S.objS[t] === 2 && !inmates.some(o => o !== p && o.seat === t));
    const t = benches.length ? benches[0] : randFree(r.tiles); p.seat = t;
    if (t != null && goTo(p, t, false)) { p.intake = 'walking'; p.status = 'Walking to reception for intake'; p.bubble = null; } else { p.status = 'Can\'t reach reception'; p.bubble = '?'; }
    return;
  }
  if (p.intake === 'walking' && !p.path.length) p.intake = 'waiting';
  if (p.intake === 'waiting') { p.status = guards.length ? 'Waiting in reception to be searched' : 'Waiting in reception — no guards to search them'; p.bubble = guards.length ? null : '?'; }
}
let retargetBudget = 0;
function updateInmate(p, h, dt) {
  if (p.processed === false) { if (p.intake !== 'searching') updateIntake(p); return; }
  if ((p.retarget || p.hour !== h) && retargetBudget > 0) { retargetBudget--; p.retarget = false; p.hour = h; const t = targetFor(p, h); if (t != null && !goTo(p, t, !p.wantSleep)) p.bubble = p.bubble || '?'; }
  if (!p.path.length && p.wantSleep && tileOf(p) === p.home) { p.sleep = true; const c = center(p.home); p.x = c.x; p.y = c.y + 2; }
  if (!p.path.length && !p.sleep && p.status === 'In the yard' && Math.random() < dt * .25) { const r = roomAt(tileOf(p)); if (r && r.zone === R.YARD) goTo(p, randFree(r.tiles) ?? tileOf(p), true); }
}

/* ---------- Bus ---------- */
function callBus(auto) {
  if (bus) { if (!auto) toastFn('The bus is already on its way'); return; }
  if (!validRooms(R.RECEPTION).length) { if (!auto) toastFn('Build a Reception room first (desk, chair and bench) — new arrivals are searched there before going to cells'); return; }
  const n = Math.min(6, freeCells() - inmates.filter(p => p.processed === false).length);
  if (n <= 0) { if (!auto) toastFn('No empty cells: finish a cell (walls, door, bed, toilet, marked as a Cell)'); return; }
  bus = { x: -200, st: 'in', n, t: 0 }; if (!auto) toastFn(`A bus with ${n} inmate${n > 1 ? 's' : ''} is on its way`);
}
function updateBus(dt) {
  if (!bus) return; const stopX = Math.floor(COLS / 2) * T - 80;
  if (bus.st === 'in') { bus.x = Math.min(stopX, bus.x + 260 * dt); if (bus.x >= stopX) { bus.st = 'stop'; bus.t = 0; } }
  else if (bus.st === 'stop') { bus.t += dt; if (bus.n > 0 && bus.t > .5) { bus.t = 0; bus.n--; const p = person('inmate', (Math.floor(COLS / 2) + .5) * T, (BUILD_ROWS + .5) * T); p.home = null; p.processed = false; p.intake = 'new'; inmates.push(p); S.stats.arrivals++; assignCells(); } if (bus.n <= 0 && bus.t > 1) bus.st = 'out'; }
  else { bus.x += 300 * dt; if (bus.x > WW + 120) bus = null; }
}

/* ---------- Staff ---------- */
function hire(kind) {
  if (!spend(HIRE[kind])) return;
  const p = person(kind, .5 * T, (BUILD_ROWS + .5) * T); (kind === 'worker' ? workers : guards).push(p);
  goTo(p, sidewalk(4 + Math.floor(Math.random() * 6)), true); toastFn(`Hired ${kind === 'worker' ? 'a construction worker' : 'a guard'}: ${p.name}`);
}
function dismiss(kind) { const list = kind === 'worker' ? workers : guards; if (!list.length) return; const p = list.pop(); if (kind === 'worker') releaseJobs(p); toastFn(`${p.name} has left`); }

/* ---------- Save / load people ---------- */
function savePeople() { return { workers: workers.length, guards: guards.length, inmates: inmates.map(p => ({ n: p.name, s: p.skin, h: p.hair, b: p.bald, home: p.home, x: Math.round(p.x), y: Math.round(p.y), pr: p.processed !== false, f: p.flagged || null })) }; }
function loadPeople(o) {
  workers = []; guards = []; inmates = []; truck = null; bus = null;
  for (let k = 0; k < (o.workers ?? 6); k++) workers.push(person('worker', (2 + k * 1.3) * T, (BUILD_ROWS + .5) * T));
  for (let k = 0; k < (o.guards ?? 2); k++) guards.push(person('guard', (COLS - 6 + k * 2) * T, (BUILD_ROWS + .5) * T));
  for (const q of (o.inmates || [])) { const p = person('inmate', q.x, q.y); Object.assign(p, { name: q.n, skin: q.s, hair: q.h, bald: q.b, home: q.home, retarget: true, processed: q.pr !== false, intake: q.pr === false ? 'new' : 'done', flagged: q.f || null }); inmates.push(p); }
}

/* ---------- Day cycle & economy ---------- */
function newDay(day) {
  const inc = inmates.length * FUNDING, wages = workers.length * WAGE.worker + guards.length * WAGE.guard;
  S.money += inc - wages;
  toastFn(`Day ${day}: ${fmt(inc)} funding for ${inmates.length} inmate${inmates.length === 1 ? '' : 's'}, ${fmt(wages)} wages`);
}
