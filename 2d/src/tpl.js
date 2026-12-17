/* ================= Ready-made rooms: tap to plan a whole room (walls, floor, door, furniture, room type) ================= */
// # brick wall  x fence  . floor  D door  J jail door  S staff door  G gate
// b bed  t toilet  h shower  T table  c cooker  n bench  f fridge  k sink  w washer  W workbench  d desk  o chair  m medical bed  F filing  v TV  g weights  p phone  P plant  s serving table
const TPL_OBJ = { V: 'monitor', M: 'slab', X: 'gurney', C: 'couch', b: 'bed', t: 'toilet', h: 'shower', T: 'table', c: 'cooker', n: 'bench', f: 'fridge', k: 'sink', w: 'washer', W: 'workbench', d: 'desk', o: 'chair', m: 'medbed', F: 'filing', v: 'tv', g: 'weights', p: 'phone', P: 'plant', s: 'serving' };
const TPL_DOOR = { D: 1, J: 2, S: 3, G: 4 };
const TEMPLATES = [
  { n: 'Cell', z: 1, floor: 1, m: ['#####', '#b.t#', '#...#', '#...#', '##J##'] },
  { n: 'Double cell', z: 1, floor: 1, m: ['#####', '#b.b#', '#...#', '#t..#', '#...#', '##J##'] },
  { n: 'Death row cell', z: 1, sec: 5, floor: 11, m: ['#####', '#b.t#', '#...#', '#h.v#', '#g.p#', '##J##'] },
  { n: 'Execution room', z: 18, floor: 1, m: ['#######', '#o.o.o#', '#.....#', '#..X..#', '#.....#', '###S###'] },
  { n: 'Security room', z: 20, floor: 2, m: ['#####', '#V.V#', '#...#', '##S##'] },
  { n: 'Morgue', z: 19, floor: 2, m: ['######', '#M.M.#', '#....#', '#....#', '##S###'] },
  { n: 'Solitary', z: 12, floor: 1, m: ['####', '#..#', '#..#', '#J##'] },
  { n: 'Holding cell', z: 2, floor: 1, m: ['######', '#nnnn#', '#....#', '#....#', '##J###'] },
  { n: 'Canteen', z: 3, floor: 2, m: ['##########', '#s.......#', '#........#', '#.T..T.T.#', '#........#', '#.T..T.T.#', '#........#', '####D#####'] },
  { n: 'Kitchen', z: 4, floor: 2, m: ['######', '#kcf.#', '#....#', '#....#', '##S###'] },
  { n: 'Showers', z: 5, floor: 2, m: ['######', '#hhhh#', '#....#', '#....#', '###D##'] },
  { n: 'Yard', z: 6, out: true, m: ['xxxxxxxxxx', 'x........x', 'x.g..g...x', 'x........x', 'x.n..n...x', 'x......p.x', 'x........x', 'xxxxGxxxxx'] },
  { n: 'Infirmary', z: 10, floor: 2, m: ['######', '#m.m.#', '#....#', '#....#', '###D##'] },
  { n: 'Classroom', z: 9, floor: 3, m: ['#######', '#..d..#', '#.....#', '#o.o.o#', '#.....#', '#o.o.o#', '###D###'] },
  { n: 'Workshop', z: 8, floor: 1, m: ['#######', '#W.W.W#', '#.....#', '#.....#', '###D###'] },
  { n: 'Laundry', z: 7, floor: 2, m: ['######', '#www.#', '#....#', '#....#', '###D##'] },
  { n: 'Visitation', z: 11, floor: 3, m: ['#######', '#.oTo.#', '#.....#', '#.oTo.#', '#D#####'] },
  { n: 'Common room', z: 15, floor: 4, m: ['#######', '#..v..#', '#.C.C.#', '#.o.o.#', '###D###'] },
  { n: 'Staff room', z: 13, floor: 4, m: ['######', '#CC.P#', '#....#', '#....#', '###S##'] },
  { n: 'Office', z: 14, floor: 3, m: ['######', '#dF.P#', '#....#', '##S###'] },
  { n: 'Reception', z: 17, floor: 2, m: ['###D####', '#d.....#', '#o..nn.#', '#......#', '###S####'] }
];
let tplRot = 0;
function tplRows(t, r) { let m = t.m.slice(); for (let k = 0; k < r; k++) { const H = m.length, W = m[0].length, out = []; for (let x = 0; x < W; x++) { let row = ''; for (let y = H - 1; y >= 0; y--) row += m[y][x]; out.push(row); } m = out; } return m; }
function tplAt(k, cx, cy) {
  const t = TEMPLATES[k], m = tplRows(t, tplRot), h = m.length, w = m[0].length, ox = cx - Math.floor(w / 2), oy = cy - Math.floor(h / 2);
  const cells = []; let bad = '', cost = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = m[y][x], gx = ox + x, gy = oy + y; if (!buildable(gx, gy)) { bad = 'Too close to the edge'; continue; }
    const i = I(gx, gy), edge = x === 0 || y === 0 || x === w - 1 || y === h - 1; cells.push({ i, ch, edge });
    if (S.objT[i] && S.objT[i] !== OK.tree) bad = bad || 'Something is already there';
    if (!edge && (S.wallT[i] || S.doorT[i])) bad = bad || 'Walls are in the way';
    if (edge && S.doorT[i] && !TPL_DOOR[ch]) bad = bad || 'A door is in the way';
    if (!t.out && !S.floorS[i]) cost += FLOORS[1].c;
    if ((ch === '#' || ch === 'x') && !S.wallT[i]) cost += WALLS[ch === 'x' ? 2 : 1].c;
    if (TPL_DOOR[ch]) cost += DOORS[TPL_DOOR[ch]].c + (S.wallT[i] ? 0 : WALLS[t.out ? 2 : 1].c);
    if (TPL_OBJ[ch]) cost += OBJ[OK[TPL_OBJ[ch]]].c;
  }
  return { t, m, w, h, ox, oy, cells, bad, cost };
}
function placeTemplate(k, cx, cy) {
  const P = tplAt(k, cx, cy), t = P.t;
  if (P.bad) { toastFn(P.bad); return; }
  if (P.cost > S.money && !S.m.test) { toastFn(`Not enough money — the ${t.n.toLowerCase()} needs ${fmt(P.cost)}`); return; }
  snapshot();
  const r = { x: P.ox, y: P.oy, w: P.w, h: P.h };
  if (t.out) { for (const c of P.cells) clearTree(c.i); planWalls(r, 2); }
  else {
    planFoundation(r);
    if (t.floor && t.floor !== 1) for (const c of P.cells) if (!c.edge && S.floorS[c.i] === 1) { S.floorT[c.i] = t.floor; const j = S.jobs.find(j => j.i === c.i && j.k === 'floor'); if (j) j.t = t.floor; dirty(c.i); }
  }
  for (const c of P.cells) if (TPL_DOOR[c.ch]) { if (!S.wallT[c.i]) planWalls({ x: c.i % COLS, y: Math.floor(c.i / COLS), w: 1, h: 1 }, t.out ? 2 : 1); { const x = c.i % COLS, y = Math.floor(c.i / COLS); for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const n = I(x + dx, y + dy); if (inb(x + dx, y + dy) && S.objT[n] === OK.tree) { S.objT[n] = S.objS[n] = 0; dirty(n); } } } if (!S.doorT[c.i]) planDoor(c.i, TPL_DOOR[c.ch]); }
  for (const c of P.cells) if (TPL_OBJ[c.ch]) { if (S.objT[c.i] === OK.tree) { S.objT[c.i] = S.objS[c.i] = 0; } planObj(c.i, OK[TPL_OBJ[c.ch]], autoRot(c.i)); }
  paintZone({ x: P.ox + 1, y: P.oy + 1, w: P.w - 2, h: P.h - 2 }, t.z);
  if (t.sec) { for (const c of P.cells) if (!c.edge) S.sec[c.i] = t.sec; assignCells(); }
  markDirty(); toastFn(`${t.n} planned — workers are on their way (${fmt(P.cost)})`);
}
function tplIcon(t) {
  const m = t.m, h = m.length, w = m[0].length, s = Math.min(26 / w, 26 / h);
  return thumb(g => { const ox = 16 - w * s / 2, oy = 16 - h * s / 2; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ch = m[y][x]; g.fillStyle = ch === '#' ? '#5d6670' : ch === 'x' ? '#9aa3ab' : TPL_DOOR[ch] ? '#c9a46a' : TPL_OBJ[ch] ? '#2b3036' : t.out ? '#6fae5a' : ROOMS[t.z].col; g.fillRect(ox + x * s, oy + y * s, s + .3, s + .3); } });
}
