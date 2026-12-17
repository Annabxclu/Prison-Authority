/* ================= World state ================= */
let S = null;                  // the saved game
let COLS = 0, ROWS = 0, N = 0, BUILD_ROWS = 0, WW = 0, WH = 0;
const ARR = ['floorT', 'floorS', 'wallT', 'wallS', 'doorT', 'doorS', 'objT', 'objS', 'objR', 'zone', 'locked', 'sec', 'acc', 'plan'];
// restricted areas: acc 0 = anyone, 1 = staff only, 2.. = only that security class (CLS order)
let pathCls = null;
const areaName = v => v === 1 ? 'Staff only' : CLS_S[CLS[v - 2]] + ' only';
const areaCol = v => v === 1 ? '#2bb7c4' : UNI[CLS[v - 2]][0];
const restricted = i => S.acc[i] > 0 && (S.acc[i] === 1 || CLS[S.acc[i] - 2] !== pathCls);
function paintArea(r, v) { for (const i of rectTiles(r)) { S.acc[i] = v; dirty(i); } inmates.forEach(p => p.redo = true); recomputeRooms(); }
const I = (x, y) => y * COLS + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
const buildable = (x, y) => inb(x, y) && y < BUILD_ROWS;
const center = i => ({ x: (i % COLS + .5) * T, y: (Math.floor(i / COLS) + .5) * T });
let rooms = [], regionOf = null;

function setDims(cols, rows) { COLS = cols; ROWS = rows; N = cols * rows; BUILD_ROWS = rows - 3; WW = cols * T; WH = rows * T; regionOf = new Int16Array(N).fill(-1); }
function newWorld(cfg) {
  const size = cfg.size === 'Large' ? [110, 80] : [72, 52];
  setDims(size[0], size[1]);
  S = { v: 1, id: uid(), name: cfg.name, cols: COLS, rows: ROWS, money: cfg.money, tmin: 7 * 60, created: Date.now(), jobs: [], seq: 1, pallets: [], stats: { built: 0, deliveries: 0, arrivals: 0 }, regime: defaultRegime(), servings: {}, m: newManage(cfg.test) };
  ARR.forEach(k => S[k] = new Uint8Array(N));
  // scatter some trees on the site
  for (let k = 0; k < N / 60; k++) { const x = Math.floor(Math.random() * COLS), y = Math.floor(Math.random() * (BUILD_ROWS - 2)); const i = I(x, y); S.objT[i] = OK.tree; S.objS[i] = 2; S.objR[i] = Math.floor(Math.random() * 4); }
  return S;
}

/* ---------- Walkability ---------- */
// who: 'inmate', 'visitor' or 'staff' (staff have keys to every door)
function blocked(i, who) {
  if ((who === 'inmate' || who === 'inmateKey') && (restricted(i) || S.zone[i] === R.MORGUE || S.zone[i] === R.SECURITY)) return true;
  if (S.doorS[i] === 1 && who === 'staff') return false; // planned doorway: staff can step through the gap
  if (S.doorS[i] === 2) return who !== 'staff' && ((!DOORS[S.doorT[i]].inmates && who !== 'arrival') || ((who === 'inmate' || who === 'arrival') && S.locked[i] >= 1));
  if (S.wallS[i] === 2) return true;
  if (S.objS[i] === 2 && !OBJ[S.objT[i]].walk) return true;
  return false;
}

/* ---------- Planning ---------- */
let toastFn = () => { };
function addJob(k, i, extra) { const j = Object.assign({ id: S.seq++, k, i, prog: 0, by: null, wait: 0 }, extra || {}); S.jobs.push(j); return j; }
function jobAt(i, k) { return S.jobs.find(j => j.i === i && (!k || j.k === k)); }
function rectTiles(r) { const out = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (buildable(x, y)) out.push(I(x, y)); return out; }
function outlineTiles(r) { if (r.w === 1 || r.h === 1) return rectTiles(r); return rectTiles(r).filter(i => { const x = i % COLS, y = (i - x) / COLS; return x === r.x || y === r.y || x === r.x + r.w - 1 || y === r.y + r.h - 1; }); }
function spend(c, cat) { if (!(S.m && S.m.test) && S.money < c) { toastFn('Not enough money'); return false; } money(-c, cat || 'Construction'); return true; }
function clearTree(i) { if (S.objT[i] === OK.tree && S.objS[i] === 2) { S.objT[i] = S.objS[i] = 0; dirty(i); } }

function planFloor(r, type) {
  let n = 0;
  for (const i of rectTiles(r)) {
    if (S.floorT[i] === type && S.floorS[i]) continue;
    if (S.objT[i] && S.objT[i] !== OK.tree && !FLOORS[type].indoor && !OBJ[S.objT[i]].out) continue;
    if (!spend(FLOORS[type].c)) break;
    clearTree(i);
    const old = jobAt(i, 'floor'); if (old) S.jobs = S.jobs.filter(j => j !== old);
    const was = S.floorS[i];
    S.floorT[i] = type; S.floorS[i] = was >= 2 ? 3 : 1; // 3 = an existing floor being re-laid (stays usable meanwhile)
    addJob('floor', i, { t: type });
    dirty(i); n++;
  }
  return n;
}
function planWalls(r, type) {
  let n = 0;
  for (const i of outlineTiles(r)) {
    if (S.wallT[i] || S.doorT[i] || (S.objT[i] && S.objT[i] !== OK.tree)) continue;
    if (!spend(WALLS[type].c)) break;
    clearTree(i); S.wallT[i] = type; S.wallS[i] = 1; addJob('wall', i); dirty(i); n++;
  }
  return n;
}
function planFoundation(r) {
  if (r.w < 3 || r.h < 3) { toastFn('A building needs to be at least 3×3'); return 0; }
  const tiles = rectTiles(r);
  const cost = tiles.filter(i => !S.floorS[i]).length * FLOORS[1].c + outlineTiles(r).filter(i => !S.wallT[i] && !S.doorT[i]).length * WALLS[1].c;
  if (cost > S.money && !S.m.test) { toastFn(`Not enough money — this needs ${fmt(cost)}`); return 0; }
  for (const i of tiles) if (!S.floorS[i]) { clearTree(i); money(-FLOORS[1].c, 'Construction'); S.floorT[i] = 1; S.floorS[i] = 1; addJob('floor', i, { t: 1 }); dirty(i); }
  return planWalls(r, 1) + tiles.length;
}
function planDoor(i, type) {
  if (S.doorT[i]) { toastFn('There is already a door here'); return; }
  if (!S.wallT[i]) { toastFn('Doors go into a wall or fence — tap one'); return; }
  { const x = i % COLS, y = (i - x) / COLS; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const n = I(x + dx, y + dy); if (inb(x + dx, y + dy)) clearTree(n); if (inb(x + dx, y + dy) && S.objT[n] && !OBJ[S.objT[n]].walk) { toastFn('Something is in the way of that doorway — move it first'); return; } } }
  if (!spend(DOORS[type].c)) return;
  S.doorT[i] = type; S.doorS[i] = 1; addJob('door', i); dirty(i);
}
function planObj(i, o, rot) {
  const O = OBJ[o];
  if (S.wallT[i] || S.doorT[i] || S.objT[i]) { toastFn('That tile is taken'); return; }
  if (!O.out && !(S.floorS[i] && FLOORS[S.floorT[i]].indoor)) { toastFn(`${O.n}s go on an indoor floor — lay a foundation first`); return; }
  if (!O.walk) { const x = i % COLS, y = (i - x) / COLS; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (inb(x + dx, y + dy) && S.doorT[I(x + dx, y + dy)]) { toastFn('That would block a doorway — leave the tile in front of doors clear'); return; } }
  if (!spend(O.c)) return;
  S.objT[i] = o; S.objS[i] = 1; S.objR[i] = rot; addJob('obj', i); dirty(i);
}
function paintZone(r, z) { for (const i of rectTiles(r)) { S.zone[i] = z; dirty(i); } recomputeRooms(); }
// layer: 'obj' (furniture only), 'struct' (walls and doors), 'floor' (floor and room marking) or nothing for all
function demolishLayer(r) { const t = rectTiles(r); return t.some(i => S.objT[i]) ? 'obj' : t.some(i => S.wallT[i] || S.doorT[i]) ? 'struct' : 'floor'; }
function demolish(r, layer) {
  let refund = 0; const half = s => s >= 2 ? .5 : 1, L = k => !layer || layer === k;
  for (const i of rectTiles(r)) {
    if (L('obj') && S.objT[i]) { refund += OBJ[S.objT[i]].c * (S.objT[i] === OK.tree ? 0 : half(S.objS[i])); S.objT[i] = S.objS[i] = S.objR[i] = 0; S.jobs = S.jobs.filter(j => !(j.i === i && j.k === 'obj')); if (S.servings) delete S.servings[i]; }
    if (L('struct') && S.doorT[i]) { refund += DOORS[S.doorT[i]].c * half(S.doorS[i]); S.doorT[i] = S.doorS[i] = 0; S.locked[i] = 0; S.jobs = S.jobs.filter(j => !(j.i === i && j.k === 'door')); }
    if (L('struct') && S.wallT[i]) { refund += WALLS[S.wallT[i]].c * half(S.wallS[i]); S.wallT[i] = S.wallS[i] = 0; S.jobs = S.jobs.filter(j => !(j.i === i && j.k === 'wall')); }
    if (L('floor') && S.floorT[i]) { refund += FLOORS[S.floorT[i]].c * half(S.floorS[i]); S.floorT[i] = S.floorS[i] = 0; }
    if (L('floor')) { S.zone[i] = 0; S.jobs = S.jobs.filter(j => j.i !== i); }
    dirty(i);
  }
  if (refund) money(refund, 'Demolition refunds'); recomputeRooms(); return refund;
}
const jobReady = j => j.k === 'door' ? S.wallS[j.i] === 2 : j.k === 'obj' ? (OBJ[S.objT[j.i]].out || S.floorS[j.i] >= 2) : true;
function completeJob(j) {
  const i = j.i;
  if (j.k === 'floor') { S.floorS[i] = 2; S.floorT[i] = j.t || S.floorT[i]; }
  if (j.k === 'wall') S.wallS[i] = 2;
  if (j.k === 'door') { S.wallT[i] = 0; S.wallS[i] = 0; S.doorS[i] = 2; }
  if (j.k === 'obj') S.objS[i] = 2;
  S.jobs = S.jobs.filter(x => x !== j); S.stats.built++;
  dirty(i); recomputeRooms(); onBuilt(i);
}

/* ---------- Rooms ---------- */
function isIndoor(i) { return S.floorS[i] >= 2 && FLOORS[S.floorT[i]].indoor && S.wallS[i] !== 2 && S.doorS[i] !== 2; }
function recomputeRooms() {
  regionOf.fill(-1); rooms = [];
  for (let s = 0; s < N; s++) {
    if (!isIndoor(s) || regionOf[s] >= 0) continue;
    const r = { id: rooms.length, tiles: [], enclosed: true, doors: new Set(), obj: {}, zc: {} };
    const q = [s]; regionOf[s] = r.id;
    while (q.length) {
      const c = q.pop(); r.tiles.push(c); const cx = c % COLS, cy = (c - cx) / COLS;
      if (S.objS[c] === 2) { const k = OBJ[S.objT[c]].k; r.obj[k] = (r.obj[k] || 0) + 1; }
      r.zc[S.zone[c]] = (r.zc[S.zone[c]] || 0) + 1;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy; if (!inb(nx, ny)) { r.enclosed = false; continue; }
        const n = I(nx, ny);
        if (isIndoor(n)) { if (regionOf[n] < 0) { regionOf[n] = r.id; q.push(n); } }
        else if (S.doorS[n] === 2) r.doors.add(n);
        else if (S.wallS[n] !== 2) r.enclosed = false;
      }
    }
    let z = 0, best = 0; for (const k in r.zc) if (+k && r.zc[k] > best && !ROOMS[+k].outdoor) { best = r.zc[k]; z = +k; }
    r.zone = z; finishRoom(r); rooms.push(r);
  }
  // outdoor zones (yard, deliveries): connected zoned tiles not blocked by walls
  const seen = new Uint8Array(N);
  for (let s = 0; s < N; s++) {
    const z = S.zone[s]; if (!z || !ROOMS[z].outdoor || seen[s] || S.wallS[s] === 2) continue;
    const r = { id: rooms.length, tiles: [], enclosed: true, doors: new Set(), obj: {}, zone: z, outdoor: true }; const q = [s]; seen[s] = 1;
    while (q.length) { const c = q.pop(); r.tiles.push(c); if (S.objS[c] === 2) { const k = OBJ[S.objT[c]].k; r.obj[k] = (r.obj[k] || 0) + 1; } const cx = c % COLS, cy = (c - cx) / COLS; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (!inb(nx, ny)) continue; const n = I(nx, ny); if (S.zone[n] === z && !seen[n] && S.wallS[n] !== 2) { seen[n] = 1; q.push(n); } } }
    finishRoom(r); rooms.push(r);
  }
  roomsChanged();
}
function finishRoom(r) {
  const need = [];
  if (r.zone) {
    const D = ROOMS[r.zone];
    if (D.outdoor) { if (r.tiles.length < (D.min || 1)) need.push(`at least ${D.min} tiles`); }
    else {
      if (!D.open) { if (!r.enclosed) need.push('walls all round'); else if (!r.doors.size) need.push('a door'); }
      for (const [k, n] of D.need) if ((r.obj[k] || 0) < n) need.push(n > 1 ? `${n} ${OBJ[OK[k]].n.toLowerCase()}s` : `a ${OBJ[OK[k]].n.toLowerCase()}`);
      if (D.max && r.tiles.length > D.max && !(r.zone === R.CELL && roomSec(r) === 5)) need.push(`to be smaller (max ${D.max} tiles${r.zone === R.CELL ? ' — death row cells can be any size' : ''})`);
    }
  }
  r.valid = !!r.zone && !need.length; r.need = need;
  let sx = 0, sy = 0; r.tiles.forEach(t => { sx += t % COLS; sy += Math.floor(t / COLS); });
  r.cx = (sx / r.tiles.length + .5) * T; r.cy = (sy / r.tiles.length + .5) * T;
  r.beds = r.tiles.filter(t => S.objT[t] === OK.bed && S.objS[t] === 2);
}
const roomAt = i => rooms.find(r => r.tiles.includes(i));
const validRooms = z => rooms.filter(r => r.zone === z && r.valid);

/* ---------- Undo ---------- */
const undoStack = [];
function snapshot() {
  undoStack.push({ arr: ARR.map(k => S[k].slice()), money: S.money, jobs: JSON.stringify(S.jobs.map(j => Object.assign({}, j, { by: null }))) });
  if (undoStack.length > 20) undoStack.shift();
}
function undo() {
  const u = undoStack.pop(); if (!u) { toastFn('Nothing to undo'); return; }
  ARR.forEach((k, n) => S[k] = u.arr[n]); S.money = u.money; S.jobs = JSON.parse(u.jobs);
  releaseAllJobs(); dirtyAll(); recomputeRooms();
}

/* ---------- Saving format ---------- */
function b64(a) { let s = ''; for (let k = 0; k < a.length; k += 8192) s += String.fromCharCode.apply(null, a.subarray(k, k + 8192)); return btoa(s); }
function unb64(s) { const b = atob(s), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); return a; }
function serialize() {
  const o = { v: 1, id: S.id, name: S.name, cols: S.cols, rows: S.rows, money: S.money, tmin: S.tmin, seq: S.seq, created: S.created, stats: S.stats, pallets: S.pallets, regime: S.regime, m: S.m,
    jobs: S.jobs.map(j => ({ id: j.id, k: j.k, i: j.i, t: j.t })), people: savePeople() };
  ARR.forEach(k => o[k] = b64(S[k]));
  return JSON.stringify(o);
}
function deserialize(json) {
  const o = JSON.parse(json); setDims(o.cols, o.rows);
  S = { v: 1, id: o.id, name: o.name, cols: o.cols, rows: o.rows, money: o.money, tmin: o.tmin, seq: o.seq, created: o.created, stats: o.stats || { built: 0, deliveries: 0, arrivals: 0 }, pallets: o.pallets || [], regime: o.regime || defaultRegime(), servings: {},
    jobs: (o.jobs || []).map(j => Object.assign({ prog: 0, by: null, wait: 0 }, j)), m: o.m }; ensureManage();
  ARR.forEach(k => S[k] = o[k] ? unb64(o[k]) : new Uint8Array(N));
  loadPeople(o.people || {});
  return S;
}
