/* ================= Prison life: regime, needs, guards, cooks, doctors, visits ================= */
const ACTS = ['Sleep', 'Lockup', 'Eat', 'Shower', 'Yard', 'Free', 'Visits', 'Programs', 'Work'];
const ACT_COL = { Sleep: '#3b4a7a', Lockup: '#8a3b3b', Eat: '#3f9b5f', Shower: '#2f9fa8', Yard: '#7aa84a', Free: '#b08a52', Visits: '#a868a8', Programs: '#7d62c4', Work: '#b5733a' };
const ACT_TXT = { Sleep: 'Sleep in cells', Lockup: 'Locked in cells', Eat: 'Meal in the canteen', Shower: 'Shower time', Yard: 'Yard time', Free: 'Free time', Visits: 'Family visits', Programs: 'Programs and classes', Work: 'Work shifts for inmates with jobs' };
function defaultRegime() { const r = Array(24).fill('Free'); [0, 1, 2, 3, 4, 5, 6, 22, 23].forEach(h => r[h] = 'Sleep'); r[7] = r[12] = r[17] = 'Eat'; r[8] = r[9] = r[13] = r[14] = r[19] = 'Yard'; r[11] = 'Shower'; r[15] = 'Visits'; r[10] = r[16] = 'Programs'; r[14] = r[18] = 'Work'; r[21] = 'Lockup'; return r; }
const NEEDS = [['hunger', 'Hunger', 'food'], ['sleep', 'Sleep', 'sleep'], ['hygiene', 'Hygiene', 'shower'], ['bladder', 'Bladder', 'toilet'], ['rec', 'Recreation', 'ball'], ['family', 'Family', 'heart'], ['health', 'Health', 'cross']];
const freshNeeds = () => ({ hunger: 55 + Math.random() * 30, sleep: 60 + Math.random() * 30, hygiene: 40 + Math.random() * 40, bladder: 50 + Math.random() * 40, rec: 40 + Math.random() * 40, family: 30 + Math.random() * 50, health: 100 });
const hourNow = () => Math.floor((S.tmin % 1440) / 60);
const actNow = () => S.regime[hourNow()];
const regimeOf = cls => (S.m && S.m.regimes && cls && S.m.regimes[cls]) || (cls === 'Supermax' && S.m ? ((S.m.regimes = S.m.regimes || {}).Supermax = supermaxRegime()) : S.regime);
const actOf = (p, h = hourNow()) => regimeOf(p.rec && p.rec.cls)[h];
const anyAct = (h, a) => S.regime[h] === a && inmates.some(p => p.rec && !(S.m.regimes || {})[p.rec.cls]) || inmates.some(p => housed(p) && actOf(p, h) === a);
let cooks = [], doctors = [], visitors = [], visits = [];
const sv = () => S.servings || (S.servings = {});
// rooms and objects this inmate is allowed into (pathCls is set to the inmate being updated)
const rooms4 = z => validRooms(z).filter(r => r.tiles.some(t => !restricted(t)));
const objs4 = (rs, k) => objTiles(rs, k).filter(t => !restricted(t));
const queuedAt = s => inmates.filter(p => p.task && p.task.kind === 'eat' && p.task.stage === 'queue' && p.task.serve === s).length;
// the serving table with food on it (most first), otherwise the shortest queue
function bestServe(serve) { return serve.slice().sort((a, b) => ((sv()[b] || 0) - queuedAt(b)) - ((sv()[a] || 0) - queuedAt(a)) || Math.random() - .5)[0]; }
function queueSpot(s, p) { const inCan = new Set(rooms4(R.CANTEEN).flatMap(r => r.tiles)), stand = freeNear(s, 'inmate', p).filter(n => inCan.has(n)); return stand.length ? pick(stand) : nbrs(s).find(n => inCan.has(n) && !blocked(n, 'inmate')); }

/* ---------- small helpers ---------- */
const objTiles = (rs, k) => rs.flatMap(r => r.tiles.filter(t => S.objT[t] === OK[k] && S.objS[t] === 2));
const nbrs = i => { const x = i % COLS, y = (i - x) / COLS, o = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inb(x + dx, y + dy)) o.push(I(x + dx, y + dy)); return o; };
const taken = (t, me) => inmates.some(o => o !== me && o.task && o.task.tile === t);
const freeNear = (t, who, me) => nbrs(t).filter(n => !blocked(n, who) && !taken(n, me));
function homeRoom(p) { return p.home == null ? null : rooms.find(r => r.beds.includes(p.home)) || null; }
function inCell(p) { const r = homeRoom(p); return r ? (randFree(r.tiles) ?? p.home) : p.home; }

/* ---------- Needs ---------- */
function updateNeeds(p, gm) {
  const n = p.n;
  if (S.m.sandbox && !S.m.sandbox.needs) { for (const k in n) n[k] = Math.max(n[k], 85); }
  n.hunger -= .1 * gm; n.sleep += p.sleep ? .3 * gm : -.06 * gm; n.hygiene -= .05 * gm * hygieneMul(); n.bladder -= .15 * gm; n.rec -= .06 * gm; n.family -= .015 * gm; if (p.sick) n.health -= .05 * gm;
  for (const k in n) n[k] = Math.max(0, Math.min(100, n[k]));
  p.mood = (n.hunger * 1.3 + n.sleep + n.hygiene * .8 + n.bladder * .7 + n.rec + n.family * .7 + n.health * 1.2) / 6.7;
  if (!p.forcedBubble) { let low = null, lv = 28; for (const [k, , ic] of NEEDS) if (n[k] < lv) { lv = n[k]; low = ic; } p.bubble = low; }
}

/* ---------- Choosing what to do ---------- */
function setTask(p, t) {
  p.sleep = false; p.forcedBubble = false; t.phase = 'go'; p.task = t; p.status = t.label;
  const here = roomAt(tileOf(p)), solRoom = (here || {}).zone === R.SOLITARY && !punActive(p, 'Solitary');
  const trapped = here && here.zone && here.doors.size && [...here.doors].every(d => !DOORS[S.doorT[d]].inmates); // e.g. leaving the kitchen after a shift
  if ((solRoom || trapped || p.escortHome || t.who === 'staff') && t.tile != null) { if (goTo(p, t.tile, !!t.jitter, 'staff')) { p.escortHome = false; return true; } }
  if (t.tile != null && !goTo(p, t.tile, !!t.jitter)) { const keyPath = astar(tileOf(p), t.tile, 'inmateKey');
    if (keyPath) { for (const i of keyPath) if (S.locked[i]) unlockReq.set(i, S.tmin + 30); p.task = { kind: 'stuck', until: S.tmin + 2 }; p.status = 'Waiting for a guard to unlock a door'; p.bubble = null; return true; }
    else if (p.home != null && (homeRoom(p) || { tiles: [] }).tiles.includes(tileOf(p))) { p.task = { kind: 'stuck', until: S.tmin + 20 }; p.status = 'Can\'t get there from their cell — staying put (check doors and areas)'; p.bubble = null; p.forcedBubble = false; return false; }
    else if (p.home != null && guards.length && !p.escort && astar(tileOf(p), p.home, 'staff')) { p.task = null; p.path = []; p.escort = { walking: false, to: inCell(p), why: 'area' }; p.status = 'Can\'t find a way — waiting for a guard to escort them back to their cell'; p.bubble = '!'; p.forcedBubble = false; return false; }
    else { p.task = { kind: 'stuck', until: S.tmin + 8 }; p.status = 'Can\'t find a way there — check doors and walls'; } p.bubble = '?'; p.forcedBubble = true; return false; }
  return true;
}
function idle(p, tiles, label, dur) { const t = tiles && tiles.length ? randFree(tiles) : null; return setTask(p, { kind: 'idle', tile: t ?? inCell(p), label, dur: dur || 20, jitter: true }); }
function decide(p) {
  const act = actOf(p); p.act = act; p.hasTray = false; p.working = false;
  if (p.sol != null && punActive(p, 'Solitary')) {
    const r = roomAt(tileOf(p));
    if (r && r.tiles.includes(p.sol)) { if (act === 'Eat' && p.n.hunger < 80) { p.n.hunger = 95; } p.n.bladder = Math.max(p.n.bladder, 60); return setTask(p, { kind: act === 'Sleep' ? 'sleep' : 'idle', tile: act === 'Sleep' ? tileOf(p) : (randFree(r.tiles) ?? tileOf(p)), label: 'In solitary confinement', dur: 30, jitter: act !== 'Sleep' }); }
    p.task = null; p.path = []; p.escort = { walking: false }; p.status = 'Waiting for a guard to escort them to solitary'; return;
  }
  if (wrongArea(p)) { p.task = null; p.path = []; p.working = false; if (!guards.length) { p.escortHome = true; return setTask(p, { kind: 'idle', tile: inCell(p), label: 'Going back to their own area', dur: 5 }); } p.escort = { walking: false, to: inCell(p), why: 'area' }; p.status = 'In the wrong security area — waiting for a guard to escort them back'; p.bubble = '!'; return; }
  if (p.home == null) { p.task = null; const hold = validRooms(R.RECEPTION).concat(validRooms(2)); p.status = `Waiting for a ${CLS_L[p.rec.cls].toLowerCase()} bed`; p.bubble = '?'; p.forcedBubble = true; const t = hold.length ? randFree(hold[0].tiles) : null; return t != null && goTo(p, t, true); }
  const dr = p.rec.cls === 'DeathRow';
  if (dr && p.execTrip) {
    if (p.task && p.task.kind === 'execution') return;
    p.task = { kind: 'execution', tile: p.execTrip.tile, phase: 'go', dur: 20, label: 'Being escorted to the execution room' }; p.status = p.task.label;
    if (!goTo(p, p.execTrip.tile, false, 'staff')) { p.execTrip = null; toastFn(`${p.name} could not be taken to the execution room — check its doors`); }
    return;
  }
  if (dr && p.appealTrip) {
    const a = p.rec.appeal; if (!a) { p.appealTrip = null; p.escortHome = true; }
    else if (p.task && p.task.kind === 'appeal') return;
    else { p.task = { kind: 'appeal', tile: p.appealTrip.tile, phase: 'go', dur: 25, label: 'Escorted to their appeal hearing' }; p.status = p.task.label; if (!goTo(p, p.appealTrip.tile, false, 'staff')) { p.appealTrip = null; processAppeal(p, curDay()); } return; }
  }
  if (act !== 'Sleep' && cellFed(p) && !(p.rec.cls === 'Supermax' && act === 'Yard' && !confined(p))) {
    const mk = mealKey(p);
    if (mk != null && p.lastMeal !== mk) {
      if (p.needMeal === mk && !p.mealReady && S.tmin - (p.needSince || 0) > 45) { p.mealReady = true; p.mealBy = 'a guard'; }
      if (p.mealReady) { p.mealReady = false; p.lastMeal = mk; p.needMeal = null; return setTask(p, { kind: 'cellmeal', tile: inCell(p), label: `Eating a meal ${p.mealBy ? p.mealBy + ' brought' : 'brought'} to their cell`, dur: 15, jitter: true }); }
      if (p.needMeal !== mk) { p.needMeal = mk; p.needSince = S.tmin; p.mealBy = null; }
    } else p.needMeal = null;
    if (p.n.bladder < 50) return toilet(p);
    if (p.n.hygiene < 55 && cellShower(p) != null) return shower(p);
    if (cellActivity(p)) return;
    if (p.needMeal) return idle(p, homeRoom(p)?.tiles, 'Waiting for a meal to be brought to their cell', 8);
    return idle(p, homeRoom(p)?.tiles, confined(p) ? (punActive(p, 'Psychiatric observation') ? 'Under psychiatric observation in their cell' : 'Confined to their cell (punishment)') : p.rec.cls === 'Supermax' ? 'Locked in their supermax cell' : 'In their death row cell', 30);
  }
  // urgent needs come first whatever the schedule says (if the regime allows it)
  if (!S.m.strictRegime) {
    if (act === 'Sleep') { if (p.n.bladder < 20) return toilet(p); }
    else if (act !== 'Lockup' && !(act === 'Visits' && p.visit)) {
      if (p.n.bladder < 30) return toilet(p);
      if (p.n.hygiene < 30 && shower(p)) return;
    }
  }
  if (act === 'Work') { if (p.rec.job && !p.sick) return workTask(p); return free(p); }
  if (act === 'Programs') { if (p.session) return classTask(p); return free(p); }
  if (p.sick && act !== 'Sleep') {
    const inf = rooms4(R.INFIRMARY), beds = objs4(inf, 'medbed').filter(t => !taken(t, p));
    if (inf.length && doctors.length && beds.length) return setTask(p, { kind: 'doctor', tile: beds[0], label: 'Waiting for the doctor' });
    p.forcedBubble = true; p.bubble = 'cross';
  }
  if (act === 'Sleep') return setTask(p, { kind: 'sleep', tile: p.home, label: 'Sleeping' });
  if (act === 'Lockup') { if (p.n.bladder < 50) return toilet(p); if (p.n.hygiene < 45 && cellShower(p) != null) return shower(p); return idle(p, homeRoom(p)?.tiles, 'Locked in their cell', 30); }
  if (act === 'Eat') return eat(p);
  if (act === 'Shower') { if (p.n.hygiene < 85 && shower(p)) return; if (dr) return idle(p, homeRoom(p)?.tiles, 'In their death row cell', 30); return free(p); }
  if (act === 'Yard') { if (punActive(p, 'No yard')) return free(p); if (yard(p)) return; p.bubble = 'ball'; p.forcedBubble = true; return idle(p, homeRoom(p)?.tiles, validRooms(R.YARD).length ? 'Yard time — no yard they are allowed into' : 'Stuck inside — no yard', 30); }
  if (act === 'Visits' && p.visit) return;
  return free(p);
}
function toilet(p) { const r = homeRoom(p), t = r ? objTiles([r], 'toilet')[0] : null; if (t == null) return idle(p, r?.tiles, 'Needs the toilet'); return setTask(p, { kind: 'toilet', tile: t, label: 'Using the toilet', dur: 3 }); }
// a shower in the inmate's own cell comes first, then any shower room they're allowed into
// inmates fed in their cell: death row and anyone confined to their cell
const cellFed = p => !!p.rec && (p.rec.cls === 'DeathRow' || p.rec.cls === 'Supermax' || confined(p));
function mealKey(p) { const reg = regimeOf(p.rec.cls); let h = hourNow(); if (reg[h] !== 'Eat') return null; for (let k = 0; k < 23 && reg[(h + 23) % 24] === 'Eat'; k++) h = (h + 23) % 24; return curDay() * 24 + h; }
function cellActivity(p) {
  const r = homeRoom(p); if (!r) return false;
  if (p.n.rec < 70) { const o = objTiles([r], 'tv').concat(objTiles([r], 'weights')); if (o.length) { const t = pick(o), st = freeNear(t, 'inmate', p).filter(n => r.tiles.includes(n))[0]; if (st != null) return setTask(p, { kind: 'rec', tile: st, label: S.objT[t] === OK.tv ? 'Watching TV in their cell' : 'Working out in their cell', dur: 20, rate: 1.3 }); } }
  if (p.n.family < 55 && !punActive(p, 'No phone')) { const o = objTiles([r], 'phone'); if (o.length) { const st = freeNear(o[0], 'inmate', p).filter(n => r.tiles.includes(n))[0]; if (st != null) return setTask(p, { kind: 'phone', tile: st, label: 'On the phone to family from their cell', dur: 10 }); } }
  return false;
}
function cellShower(p) { const r = homeRoom(p); return r ? objTiles([r], 'shower').filter(t => S.objS[t] === 2 && !taken(t, p))[0] : undefined; }
function shower(p) { const own = cellShower(p); if (own != null) return setTask(p, { kind: 'shower', tile: own, label: 'Showering in their cell', dur: 8 }); const s = objs4(rooms4(R.SHOWERS), 'shower').filter(t => !taken(t, p)); if (!s.length) return false; return setTask(p, { kind: 'shower', tile: pick(s), label: 'Taking a shower', dur: 8 }); }
function yard(p) {
  const y = rooms4(R.YARD); if (!y.length) return false;
  const gym = objTiles(y, 'weights').concat(objTiles(y, 'bench')).flatMap(t => freeNear(t, 'inmate', p).slice(0, 1));
  if (gym.length && Math.random() < .5) return setTask(p, { kind: 'rec', tile: pick(gym), label: 'Working out in the yard', dur: 20, rate: 2.2 });
  return setTask(p, { kind: 'rec', tile: randFree(pick(y).tiles), label: 'Hanging out in the yard', dur: 20, rate: 1.2, jitter: true });
}
function eat(p) {
  if (p.rec && p.rec.hungerStrike > curDay() && (p.mood || 60) < 45) { p.bubble = '!'; p.forcedBubble = true; return idle(p, homeRoom(p)?.tiles, 'On hunger strike — refusing meals', 30); }
  const can = rooms4(R.CANTEEN);
  if (!can.length) { p.bubble = 'food'; p.forcedBubble = true; return idle(p, homeRoom(p)?.tiles, 'No canteen to eat in', 30); }
  if (p.n.hunger > 92) return idle(p, can.flatMap(r => r.tiles), 'Hanging around the canteen');
  const serve = objs4(can, 'serving'); if (!serve.length) return idle(p, can.flatMap(r => r.tiles), 'No serving table in the canteen');
  const s = bestServe(serve), spot = queueSpot(s, p);
  return setTask(p, { kind: 'eat', stage: 'queue', serve: s, tile: spot ?? s, label: 'Queuing for food', dur: 15, jitter: true });
}
function free(p) {
  const n = p.n;
  if (n.bladder < 45) return toilet(p);
  if (n.hygiene < 40 && shower(p)) return;
  const reach = rooms4(R.YARD).concat(rooms4(R.COMMON), rooms4(R.CANTEEN));
  if (n.family < 55 && !punActive(p, 'No phone')) { const ph = objs4(reach, 'phone').flatMap(t => freeNear(t, 'inmate', p).slice(0, 1)); if (ph.length) return setTask(p, { kind: 'phone', tile: pick(ph), label: 'On the phone to family', dur: 10 }); }
  if (n.rec < 70) {
    const com = rooms4(R.COMMON); const tv = objs4(com, 'chair').concat(objs4(com, 'couch')).filter(t => !taken(t, p));
    if (tv.length) return setTask(p, { kind: 'rec', tile: pick(tv), label: 'Watching TV in the common room', dur: 25, rate: 1.4 });
    if (!punActive(p, 'No yard') && yard(p)) return;
  }
  const places = reach.flatMap(r => r.tiles).concat(homeRoom(p)?.tiles || []);
  return idle(p, places, 'Free time');
}

/* ---------- Doing it ---------- */
let decideBudget = 0;
function updateInmateLife(p, gm, hourChanged) {
  updateNeeds(p, gm);
  if (p.alarmUntil > S.tmin) { p.bubble = '!'; p.forcedBubble = true; } else if (p.alarmUntil) { p.alarmUntil = 0; p.forcedBubble = false; }
  if (p.visit) { p.status = p.visit.on ? 'Visit from family' : 'Waiting for their visitor'; return; }
  const act = actOf(p);
  if (!p.task || (hourChanged && act !== p.act) || p.redo) { if (decideBudget-- > 0) { p.redo = false; decide(p); } else p.redo = true; return; }
  const t = p.task;
  if (t.kind === 'stuck') { if (S.tmin >= t.until) p.redo = true; return; }
  if (p.path.length) return;
  if (t.phase === 'go') { t.phase = 'use'; t.left = t.dur || 0; if (t.kind === 'sleep') { p.sleep = true; const c = center(t.tile); p.x = c.x; p.y = c.y + 2; } }
  switch (t.kind) {
    case 'sleep': p.sleep = tileOf(p) === t.tile; break;
    case 'class': updateClass(p, gm); break;
    case 'idle': if ((t.left -= gm) <= 0) p.redo = true; break;
    case 'toilet': if ((t.left -= gm) <= 0) { p.n.bladder = 100; p.redo = true; } break;
    case 'shower': p.n.hygiene += 10 * gm; if (Math.random() < gm * .6) dust.push({ x: p.x + (Math.random() - .5) * 14, y: p.y - 6, r: 3, life: .5, steam: true }); if ((t.left -= gm) <= 0) { p.n.hygiene = 100; p.redo = true; } break;
    case 'rec': p.n.rec += (t.rate || 1.2) * gm; if ((t.left -= gm) <= 0) p.redo = true; break;
    case 'phone': p.n.family += 3 * gm; if ((t.left -= gm) <= 0) p.redo = true; break;
    case 'work': updateWork(p, gm); break;
    case 'cellmeal': p.hasTray = true; p.n.hunger += 5 * gm; if ((t.left -= gm) <= 0) { p.hasTray = false; p.n.hunger = Math.min(100, p.n.hunger); p.redo = true; } break;
    case 'execution': { p.sleep = true; p.status = 'In the execution room'; if ((t.left -= gm) > 0) break; const a = p.rec.appeal; p.sleep = false; if (a) { a.execReady = true; processAppeal(p, curDay()); } if (inmates.includes(p)) { p.execTrip = null; p.escortHome = true; p.redo = true; } guards.forEach(g => { if (g.target === p && g.st === 'attend') { g.st = 'idle'; g.target = null; } }); break; }
    case 'appeal': p.status = 'At their appeal hearing'; if ((t.left -= gm) <= 0) { p.appealTrip = null; p.escortHome = true; p.redo = true; const a = p.rec.appeal; if (a) { a.hearing = null; a.next = Math.min(a.next, curDay()); processAppeal(p, curDay()); } } break;
    case 'doctor': p.status = doctors.length ? 'Waiting for the doctor' : 'Sick — no doctor to treat them'; break;
    case 'eat':
      if (t.stage === 'queue') {
        if ((sv()[t.serve] || 0) > 0) { sv()[t.serve]--; p.hasTray = true; t.stage = 'seat'; const can = rooms.find(r => r.tiles.includes(t.serve)); const seats = can ? objTiles([can], 'table').flatMap(tb => freeNear(tb, 'inmate', p)) : []; t.tile = seats.length ? pick(seats) : tileOf(p); t.phase = 'go'; p.status = 'Taking their tray to a table'; goTo(p, t.tile, false); }
        else {
          const other = objs4(rooms4(R.CANTEEN), 'serving').find(s => s !== t.serve && (sv()[s] || 0) > 0);
          if (other != null) { const spot = queueSpot(other, p); if (spot != null && goTo(p, spot, true)) { t.serve = other; t.tile = spot; t.phase = 'go'; p.status = 'Going to the serving table with food'; break; } }
          p.status = cooks.length ? 'Waiting for food to be served' : 'Waiting for food — no cooks'; p.bubble = 'food'; p.forcedBubble = true; }
      } else { p.forcedBubble = false; p.status = 'Eating'; p.n.hunger += 5 * gm; if ((t.left -= gm) <= 0) { p.hasTray = false; p.n.hunger = Math.min(100, p.n.hunger); const can = validRooms(R.CANTEEN); idle(p, can.flatMap(r => r.tiles), 'Chatting in the canteen'); } }
      break;
  }
}

/* ---------- Guards: intake searches, cell doors, patrols ---------- */
let doorWant = new Map(), doorScan = 0; const unlockReq = new Map();
function scanDoors() {
  doorWant = new Map(); cellDayOpen = new Set();
  for (const r of validRooms(R.CELL)) {
    const occ = inmates.filter(p => p.processed !== false && r.beds.includes(p.home));
    const lockTime = occ.length > 0 && occ.every(p => ['Sleep', 'Lockup'].includes(actOf(p)));
    const want = lockTime || occ.some(p => confined(p) || (p.rec.cls === 'DeathRow' && !p.appealTrip && !p.execTrip) || (p.rec.cls === 'Supermax' && actOf(p) !== 'Yard'));
    const inAll = occ.length > 0 && occ.every(p => r.tiles.includes(tileOf(p)) && !p.path.length);
    if (!(want && inAll)) for (const d of r.doors) if (S.doorT[d] === 2 && !S.locked[d]) cellDayOpen.add(d);   // open until everyone is in at lock-up
    for (const d of r.doors) {
      if (S.doorT[d] !== 2) continue;
      const allIn = occ.length > 0 && occ.every(p => r.tiles.includes(tileOf(p)) && !p.path.length);
      const lock = want && allIn;
      if (lock && !S.locked[d]) doorWant.set(d, 'lock');
      else if (!lock && S.locked[d]) doorWant.set(d, 'unlock');
    }
  }
  for (const r of validRooms(R.SOLITARY)) {
    const inside = inmates.some(p => p.sol != null && r.tiles.includes(p.sol) && punActive(p, 'Solitary') && r.tiles.includes(tileOf(p)) && !p.path.length && !p.escort);
    for (const d of r.doors) { if (inside && !S.locked[d]) doorWant.set(d, 'lock'); else if (!inside && S.locked[d]) doorWant.set(d, 'unlock'); }
  }
  for (const [d, until] of unlockReq) { if (S.tmin > until || !S.locked[d]) unlockReq.delete(d); else doorWant.set(d, 'unlock'); }
}
function updateGuard(g, dt) {
  if (g.st === 'escortIn') { const p = g.target; if (!p || !inmates.includes(p) || !p.intakeEscort) { g.st = 'idle'; g.target = null; } else { if (now > (g.repath || 0) && Math.hypot(p.x - g.x, p.y - g.y) > T * 1.4) { g.repath = now + 600; goTo(g, tileOf(p)); } g.status = `Escorting ${p.name} to their cell`; return; } }
  if (g.st === 'attend') { const p = g.target; if (!p || !inmates.includes(p) || !p.execTrip) { g.st = 'idle'; g.target = null; } else { g.status = g.path.length ? `Escorting ${p.name} to the execution room` : 'Present at an execution'; return; } }
  if (g.hurt) { if (S.tmin > g.hurt) g.hurt = null; else { g.status = 'Injured — recovering'; g.path = []; return; } }
  // new arrivals at reception come first: drop door, body and patrol jobs to search them
  if (['idle', 'toDoor', 'toJail', 'jailKeys', 'toBody', undefined].includes(g.st) && !g.hurt) {
    const w = inmates.find(p => p.processed === false && p.intake === 'waiting' && !p.path.length && !guards.some(o => o.target === p));
    if (w) for (const n of nbrs(tileOf(w))) if (!blocked(n, 'staff') && goTo(g, n)) { g.door = null; g.jdoor = null; if (g.body) { g.body = null; g.slab = null; } g.st = 'toSearch'; g.target = w; g.status = `Going to search ${w.name}`; return; }
  }
  if (g.st === 'toBody' || g.st === 'carryBody') return updateBodyGuard(g);
  if (g.st === 'toJail' || g.st === 'jailKeys') return updateJailGuard(g, dt);
  if (g.st === 'respond') return updateResponder(g, dt);
  if (g.st === 'escort') return updateEscort(g, dt);
  if ((g.st === 'toShake' || g.st === 'shake') && updateShakeGuard(g, dt)) return;
  if (g.st === 'toSearch' || g.st === 'search') return guardSearch(g, dt);
  if (g.st === 'toDoor') { if (doorWant.get(g.door) !== g.doorAct) { g.st = 'idle'; g.door = null; return; } if (!g.path.length) { g.st = 'keys'; g.t = 1; g.dir = Math.atan2(center(g.door).y - g.y, center(g.door).x - g.x); g.status = `${g.doorAct === 'lock' ? 'Locking' : 'Unlocking'} a cell door`; } return; }
  if (g.st === 'keys') { g.t -= dt; if (g.t <= 0) { S.locked[g.door] = g.doorAct === 'lock' ? 1 : 0; doorWant.delete(g.door); g.st = 'idle'; g.door = null; markDirty(); } return; }
  const waiting = inmates.find(p => p.processed === false && p.intake === 'waiting' && !p.path.length && !guards.some(o => o.target === p));
  if (waiting) { for (const n of nbrs(tileOf(waiting))) if (!blocked(n, 'staff') && goTo(g, n)) { g.st = 'toSearch'; g.target = waiting; g.status = `Going to search ${waiting.name}`; return; } }
  if (guardJailJob(g)) return;
  if (guardBodyJob(g)) return;
  const esc = needEscort(); if (esc) { g.st = 'escort'; g.target = esc; g.repath = 0; g.status = `Going to escort ${esc.name}`; return; }
  for (const [d, a] of doorWant) {
    if (guards.some(o => o.door === d)) continue;
    const cell = rooms.find(r => r.doors.has(d) && r.zone === R.CELL);
    const spots = nbrs(d).filter(n => !blocked(n, 'staff')).sort((x, y) => (cell && cell.tiles.includes(x) ? 1 : 0) - (cell && cell.tiles.includes(y) ? 1 : 0));
    for (const s of spots) if (goTo(g, s)) { g.st = 'toDoor'; g.door = d; g.doorAct = a; g.status = `Heading to ${a} a cell door`; return; }
  }
  if (shake && shake.queue.length && updateShakeGuard(g, dt)) return;
  if (g.path.length || now < (g.next || 0)) return;
  const post = postRoom(g); if (post) { goTo(g, randFree(post.tiles, 'staff') ?? post.tiles[0], true); g.next = now + 3000 + Math.random() * 5000; g.status = `On patrol in ${roomLabel(post)}`; return; }
  const pool = []; for (let k = 0; k < 40; k++) { const i = Math.floor(Math.random() * N); if (S.floorS[i] >= 2 && !blocked(i, 'staff')) pool.push(i); }
  goTo(g, pool.length ? pick(pool) : sidewalk(20 + Math.floor(Math.random() * 20)), true); g.next = now + 3000 + Math.random() * 6000; g.status = 'On patrol';
}
function guardSearch(g, dt) {
  const p = g.target; if (!inmates.includes(p) || p.processed) { g.st = 'idle'; g.target = null; return; }
  if (g.st === 'toSearch') { if (!g.path.length) { g.st = 'search'; g.t = SEARCH_TIME; g.dir = Math.atan2(p.y - g.y, p.x - g.x); p.intake = 'searching'; p.handsUp = true; p.dir = g.dir + Math.PI; p.status = `Being searched by ${g.name}`; g.status = `Searching ${p.name}`; } return; }
  g.t -= dt; p.searchProg = 1 - g.t / SEARCH_TIME;
  if (g.t <= 0) {
    p.handsUp = false; p.searchProg = 0; p.processed = true; p.intake = 'done'; p.redo = true; g.st = 'idle'; g.target = null; g.next = now + 800;
    if (Math.random() < .15) { const item = pick(CONTRABAND); S.stats.contraband = (S.stats.contraband || 0) + 1; toastFn(`Intake search: ${g.name} found ${item} on ${p.name}`); p.flagged = item; logIncident('Contraband', p, [], `${g.name} found ${item} during the intake search`); }
    else if (Math.random() < .12) p.rec.hidden = pick(CONTRABAND);
    chooseProgram(p);
    assignCells(); markDirty();
    // the guard who searched them walks them to their cell
    if (p.home != null && p.sol == null && !g.hurt) { p.intakeEscort = { g }; g.st = 'escortIn'; g.target = p; g.repath = 0; p.task = null; p.path = []; g.status = `Escorting ${p.name} to their cell`; }
  }
}

/* ---------- Cooks ---------- */
function updateCook(c, dt) {
  const myK = cookKitchen(c), kit = myK ? [myK] : [], myC = myK ? nearestCanteen(myK) : null, can = myC ? [myC] : validRooms(R.CANTEEN), serve = objTiles(can, 'serving'), h = hourNow();
  const stand = (t, me) => { const s = nbrs(t).filter(n => !blocked(n, 'staff')); return s.length ? s.sort((a, b) => Math.hypot(center(a).x - me.x, center(a).y - me.y) - Math.hypot(center(b).x - me.x, center(b).y - me.y))[0] : null; };
  if (c.st === 'idle') {
    if (!kit.length || !serve.length) { c.status = !kit.length ? 'No working kitchen (cooker, fridge, sink)' : 'No serving table in a working canteen'; c.bubble = '?'; return; }
    c.bubble = null;
    const eaters = inmates.filter(p => housed(p) && !cellFed(p) && (actOf(p, h) === 'Eat' || actOf(p, (h + 1) % 24) === 'Eat') && (!myC || canUseRoom(p, myC))), soon = eaters.length > 0;
    const want = eaters.length, have = serve.reduce((a, t) => a + (sv()[t] || 0), 0) + cooks.filter(o => o.st !== 'idle' && o.job && serve.includes(o.job.serve)).length * 8;
    if (soon && have < want) {
      const k = pick(kit), fridge = objTiles([k], 'fridge')[0], cooker = objTiles([k], 'cooker')[0];
      c.job = { fridge, cooker, serve: serve.slice().sort((a, b) => ((sv()[a] || 0) - queuedAt(a)) - ((sv()[b] || 0) - queuedAt(b)))[0] }; const s = stand(fridge, c);
      if (s != null && goTo(c, s)) { c.st = 'toFridge'; c.status = 'Getting ingredients from the fridge'; return; }
    }
    const hungry = inmates.filter(q => q.needMeal && !q.mealReady && !cooks.some(o => o.deliver === q));
    if (hungry.length) { const q = hungry[0], r = homeRoom(q), d = r ? [...r.doors][0] : null; if (d != null && goTo(c, d)) { c.st = 'deliver'; c.deliver = q; c.carry = true; c.carryCol = '#c9d1d6'; c.status = `Taking a meal to ${q.name}'s cell`; return; } }
    if (!c.path.length && Math.random() < dt * .3) goTo(c, randFree(kit[0].tiles, 'staff') ?? tileOf(c), true);
    c.status = (soon ? 'Kitchen stocked for the meal' : 'Waiting for the next meal') + (myK ? ` · ${roomLabel(myK)}` : '');
    return;
  }
  if (c.path.length) return;
  if (c.st === 'deliver') { const q = c.deliver; c.deliver = null; c.carry = false; c.st = 'idle'; if (q && inmates.includes(q) && q.needMeal) { q.mealReady = true; q.mealBy = c.name; q.redo = true; } return; }
  const j = c.job;
  if (c.st === 'toFridge') { c.st = 'fridge'; c.t = .8; }
  else if (c.st === 'fridge') { if ((c.t -= dt) <= 0) { const s = stand(j.cooker, c); if (s != null && goTo(c, s)) { c.st = 'toCook'; c.status = 'Cooking'; } else c.st = 'idle'; } }
  else if (c.st === 'toCook') { c.st = 'cook'; c.t = kitchenHelpersNow() ? 2.2 : 4; c.dir = Math.atan2(center(j.cooker).y - c.y, center(j.cooker).x - c.x); }
  else if (c.st === 'cook') { c.work += dt * 10; if (Math.random() < dt * 6) dust.push({ x: center(j.cooker).x + (Math.random() - .5) * 12, y: center(j.cooker).y - 4, r: 3, life: .7, steam: true }); if ((c.t -= dt) <= 0) { c.carry = true; c.carryCol = '#c9d1d6'; const s = stand(j.serve, c); if (s != null && goTo(c, s)) { c.st = 'toServe'; c.status = 'Taking food to the serving table'; } else { c.st = 'idle'; c.carry = false; } } }
  else if (c.st === 'toServe') { c.st = 'serve'; c.t = .6; }
  else if (c.st === 'serve') { if ((c.t -= dt) <= 0) { sv()[j.serve] = (sv()[j.serve] || 0) + 8 + Math.min(4, kitchenHelpersNow() * 2); c.carry = false; c.st = 'idle'; } }
}

/* ---------- Doctors ---------- */
function updateDoctor(d, dt) {
  if (d.st === 'idle') {
    const mine = postRoom(d); const p = inmates.find(q => q.sick && q.task && q.task.kind === 'doctor' && q.task.phase === 'use' && !doctors.some(o => o.target === q) && (!mine || mine.tiles.includes(q.task.tile) || !doctors.some(o => !postRoom(o) || postRoom(o).tiles.includes(q.task.tile))));
    if (p) { for (const n of nbrs(tileOf(p))) if (!blocked(n, 'staff') && goTo(d, n)) { d.st = 'toTreat'; d.target = p; d.status = `Going to treat ${p.name}`; return; } }
    const inf = postRoom(d) ? [postRoom(d)] : validRooms(R.INFIRMARY); d.status = inf.length ? 'Waiting for patients' : 'No working infirmary (needs a medical bed)';
    if (inf.length && !d.path.length && Math.random() < dt * .2) goTo(d, randFree(inf[0].tiles, 'staff') ?? tileOf(d), true);
    return;
  }
  const p = d.target; if (!inmates.includes(p) || !p.sick) { d.st = 'idle'; d.target = null; return; }
  if (d.path.length) return;
  if (d.st === 'toTreat') { d.st = 'treat'; d.t = 4; d.dir = Math.atan2(p.y - d.y, p.x - d.x); d.status = `Treating ${p.name}`; p.status = `Being treated by ${d.name}`; }
  else if ((d.t -= dt) <= 0) { p.sick = false; p.n.health = 100; p.searchProg = 0; p.redo = true; d.st = 'idle'; d.target = null; toastFn(`${d.name} treated ${p.name}`); }
  else p.searchProg = 1 - d.t / 4;
}
function dailyIllness() { if (S.m.sandbox && !S.m.sandbox.illness) return; let n = 0; for (const p of inmates) if (p.processed !== false && !p.sick && Math.random() < .05 + (p.n.hygiene < 25 ? .1 : 0)) { p.sick = true; p.n.health = 60; p.redo = true; n++; } if (n) toastFn(`${n} inmate${n > 1 ? 's are' : ' is'} feeling sick${doctors.length && validRooms(R.INFIRMARY).length ? ' and heading to the infirmary' : ' — you need a doctor and an infirmary'}`); }

/* ---------- Family visits ---------- */
const SHIRTS = ['#c0392b', '#2e86c1', '#27ae60', '#8e44ad', '#d35400', '#566573', '#f1c40f', '#16a085'];
function startVisits() {
  for (const r of validRooms(R.VISITATION)) for (const tb of objTiles([r], 'table')) {
    if (visits.some(v => !v.done && v.table === tb)) continue;
    const sides = nbrs(tb).filter(t => r.tiles.includes(t) && !blocked(t, 'inmate')); if (sides.length < 2) continue;
    const p = inmates.filter(x => housed(x) && x.rec.cls !== 'DeathRow' && x.rec.cls !== 'Supermax' && actOf(x) === 'Visits' && !x.visit && !x.sick && x.home != null && !punActive(x, 'No visits') && !x.sol && !confined(x) && !busyInmate(x)).sort((a, b) => a.n.family - b.n.family)[0];
    if (!p || p.n.family > 85) return;
    const v = person('visitor', (Math.random() < .5 ? 1 : COLS - 2) * T, (BUILD_ROWS + .5) * T); v.shirt = pick(SHIRTS);
    if (!goTo(v, sides[0], false)) continue;
    const vis = { p, v, left: 25, on: false, table: tb }; p.visit = vis; p.visitedToday = true; v.visit = vis; visitors.push(v); visits.push(vis);
    p.task = { kind: 'visit', tile: sides[1], phase: 'go' }; if (!goTo(p, sides[1], false)) { endVisit(vis); continue; }
  }
}
function endVisit(vis) { vis.done = true; vis.p.visit = null; vis.p.redo = true; vis.v.leaving = true; goTo(vis.v, sidewalk(vis.v.x < WW / 2 ? 1 : COLS - 2), false); }
function updateVisits(gm) {
  for (const vis of visits) {
    if (vis.done) continue;
    if (actOf(vis.p) !== 'Visits') { endVisit(vis); continue; }
    if (!vis.p.path.length && !vis.v.path.length) { vis.on = true; vis.v.status = `Visiting ${vis.p.name}`; vis.left -= gm; vis.p.n.family += 2.5 * gm; vis.v.dir = Math.atan2(vis.p.y - vis.v.y, vis.p.x - vis.v.x); vis.p.dir = vis.v.dir + Math.PI; if (vis.left <= 0) { if (Math.random() < .05 && vis.p.rec) { const item = pick(CONTRABAND); if (guards.some(g => !g.hurt)) logIncident('Smuggling during a visit', vis.p, [], `a visitor tried to pass them ${item.toLowerCase()}; a guard spotted it`); else vis.p.rec.hidden = item; } endVisit(vis); } }
    else vis.v.status = `Coming to visit ${vis.p.name}`;
  }
  visits = visits.filter(v => !v.done);
  visitors = visitors.filter(v => !(v.leaving && !v.path.length));
}

/* ---------- Hour change ---------- */
let lastHourSeen = -1;
function onHour(h) {
  const ph = (h + 23) % 24;
  if (anyAct(ph, 'Eat') && !anyAct(h, 'Eat')) S.servings = {};
  if (anyAct(h, 'Visits')) startVisits();
  onHourManage(h);
}
