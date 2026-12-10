/* ================= Planning layer: sketch the prison for free, then build it when ready ================= */
// S.plan per tile: 0 none, 1 wall line, 2 door, 3 fence line, 10.. area colours
const PLAN_AREAS = [['Blue', '#5aa9e6'], ['Green', '#7bd07f'], ['Yellow', '#f0d070'], ['Orange', '#f0a43a'], ['Red', '#ef5b5b'], ['Purple', '#b48ef0'], ['Grey', '#b0b8c4']];
let planHidden = false;
const planCol = v => v === 1 ? '#9ec9ff' : v === 3 ? '#cfe6ff' : v === 2 ? '#ffd166' : (PLAN_AREAS[v - 10] || PLAN_AREAS[0])[1];
function paintPlan(r, v) {
  const tiles = v === 1 || v === 3 ? outlineTiles(r) : rectTiles(r);
  for (const i of tiles) {
    if (v >= 10 && (S.plan[i] === 1 || S.plan[i] === 2 || S.plan[i] === 3)) continue; // areas don't cover planned walls
    S.plan[i] = v; dirty(i);
  }
  if (!v) { const n = (S.m.notes || []).length; S.m.notes = (S.m.notes || []).filter(o => !(o.x >= r.x && o.y >= r.y && o.x < r.x + r.w && o.y < r.y + r.h)); }
  markDirty();
}
function planCounts() { const c = { wall: 0, fence: 0, door: 0, area: 0 }; for (let i = 0; i < S.plan.length; i++) { const v = S.plan[i]; if (v === 1) c.wall++; else if (v === 3) c.fence++; else if (v === 2) c.door++; else if (v >= 10) c.area++; } return c; }
function planCost() {
  let cost = 0;
  for (let i = 0; i < S.plan.length; i++) {
    const v = S.plan[i]; if (!v) continue;
    if ((v === 1 || v === 2 || v >= 10) && !S.floorS[i] && v !== 3) cost += FLOORS[1].c;
    if ((v === 1 || v === 2) && !S.wallT[i]) cost += WALLS[1].c;
    if (v === 3 && !S.wallT[i]) cost += WALLS[2].c;
    if (v === 2 && !S.doorT[i]) cost += DOORS[1].c;
  }
  return cost;
}
function buildPlan() {
  const c = planCounts(); if (!c.wall && !c.door && !c.area && !c.fence) { toastFn('Nothing planned yet — draw walls, doors or areas first'); return; }
  const cost = planCost(); if (cost > S.money && !S.m.test) { toastFn(`Not enough money — building the plan needs ${fmt(cost)}`); return; }
  snapshot(); let n = 0;
  const one = i => ({ x: i % COLS, y: Math.floor(i / COLS), w: 1, h: 1 });
  // floors under areas, walls and doors, then walls, then doors
  for (let i = 0; i < S.plan.length; i++) { const v = S.plan[i]; if ((v === 1 || v === 2 || v >= 10) && !S.floorS[i] && buildable(i % COLS, Math.floor(i / COLS))) { clearTree(i); n += planFloor(one(i), 1) ? 1 : 0; } }
  for (let i = 0; i < S.plan.length; i++) { const v = S.plan[i]; if ((v === 1 || v === 2 || v === 3) && !S.wallT[i] && !S.doorT[i]) { planWalls(one(i), v === 3 ? 2 : 1); n++; } }
  for (let i = 0; i < S.plan.length; i++) if (S.plan[i] === 2 && S.wallT[i] && !S.doorT[i]) { const x = i % COLS, y = Math.floor(i / COLS); for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const q = I(x + dx, y + dy); if (inb(x + dx, y + dy) && S.objT[q] === OK.tree) { S.objT[q] = S.objS[q] = 0; dirty(q); } } planDoor(i, S.wallT[i] === 2 ? 4 : 1); n++; }
  for (let i = 0; i < S.plan.length; i++) if (S.plan[i] && S.plan[i] < 10) { S.plan[i] = 0; dirty(i); }
  recomputeRooms(); markDirty();
  toastFn(`Plan sent to the workers (${fmt(cost)}). Coloured areas stay as a guide — mark them with Rooms when they're built`);
}
function clearPlan() { snapshot(); S.plan.fill(0); S.m.notes = []; dirtyAll(); markDirty(); toastFn('Plan cleared'); }
function openNote(x, y) {
  openSheet(`<h2>Add a note</h2><p class="mut small">Notes show on the map as reminders, for example "Max security block" or "Second yard here". They cost nothing.</p>
    <input id="noteText" maxlength="40" placeholder="Type a short note" style="width:100%;min-height:44px;font-size:16px;padding:0 10px;border-radius:8px;border:1px solid #36424e;background:#0d1114;color:#e7edf3">
    <div class="row" style="margin-top:10px"><button class="btn pri" data-notesave="${x},${y}">Save note</button></div>`);
  setTimeout(() => $('#noteText') && $('#noteText').focus(), 50);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-notesave],[data-planbuild],[data-planhide],[data-planclear]'); if (!b) return;
  if (b.dataset.notesave) { const t = ($('#noteText').value || '').trim(); if (t) { const [x, y] = b.dataset.notesave.split(',').map(Number); (S.m.notes || (S.m.notes = [])).push({ x, y, t }); markDirty(); } closeSheet(); }
  if (b.dataset.planbuild) { const c = planCounts(), cost = planCost(); if (confirmStep !== 'build') { confirmStep = 'build'; b.textContent = `Tap again to build (${fmt(cost)})`; setTimeout(() => { confirmStep = ''; renderBar(); }, 3000); return; } confirmStep = ''; buildPlan(); renderBar(); }
  if (b.dataset.planhide) { planHidden = !planHidden; renderBar(); }
  if (b.dataset.planclear) { if (confirmStep !== 'clear') { confirmStep = 'clear'; b.textContent = 'Tap again to clear'; setTimeout(() => { confirmStep = ''; renderBar(); }, 3000); return; } confirmStep = ''; clearPlan(); renderBar(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'noteText') { const b = $('[data-notesave]'); b && b.click(); } });
let confirmStep = '';
function drawPlanTiles(c, tx0, ty0, tx1, ty1) {
  if (planHidden && tool !== 'plan') return;
  const strong = tool === 'plan';
  for (let y = Math.max(0, ty0); y <= Math.min(ROWS - 1, ty1); y++) for (let x = Math.max(0, tx0); x <= Math.min(COLS - 1, tx1); x++) {
    const i = y * COLS + x, v = S.plan[i]; if (!v) continue; const col = planCol(v), px = x * T, py = y * T;
    if (v >= 10) { c.fillStyle = col + (strong ? '55' : '33'); c.fillRect(px, py, T, T); continue; }
    if (v === 2) { c.fillStyle = col + 'cc'; c.fillRect(px + 4, py + 4, T - 8, T - 8); c.strokeStyle = '#7a5a10'; c.lineWidth = 2; c.strokeRect(px + 4, py + 4, T - 8, T - 8); continue; }
    c.fillStyle = col + (strong ? 'aa' : '77'); c.fillRect(px + (v === 3 ? 12 : 6), py + (v === 3 ? 12 : 6), T - (v === 3 ? 24 : 12), T - (v === 3 ? 24 : 12));
    c.strokeStyle = col; c.lineWidth = v === 3 ? 2 : 3; c.setLineDash([4, 3]);
    const W = (dx, dy) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && [1, 2, 3].includes(S.plan[ny * COLS + nx]); };
    c.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (W(dx, dy)) { c.moveTo(px + 16, py + 16); c.lineTo(px + 16 + dx * 16, py + 16 + dy * 16); } c.stroke(); c.setLineDash([]);
  }
}
function drawPlanNotes(ctx, v) {
  if ((planHidden && tool !== 'plan') || !S.m.notes || !S.m.notes.length || cam.s < .35) return;
  ctx.font = "600 12px 'IBM Plex Sans',sans-serif"; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  for (const n of S.m.notes) {
    const sx = cam.x + (n.x + .5) * T * cam.s, sy = cam.y + (n.y + .5) * T * cam.s; if (sx < -200 || sy < -30 || sx > v.w + 20 || sy > v.h + 30) continue;
    const tw = ctx.measureText(n.t).width; ctx.fillStyle = 'rgba(255,214,102,.95)'; rr(ctx, sx - 4, sy - 11, tw + 22, 22, 6); ctx.fill();
    ctx.fillStyle = '#7a5a10'; ctx.beginPath(); ctx.arc(sx + 5, sy, 3.5, 0, 7); ctx.fill(); ctx.fillStyle = '#2a2008'; ctx.fillText(n.t, sx + 13, sy + .5);
  }
  ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
}
