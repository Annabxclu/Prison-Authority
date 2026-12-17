let zonesShown = false;
/* ================= Rendering ================= */
const CH = 16; // chunk size in tiles
let chunks = new Map(), doorTiles = new Set();
let cv, ctx, cam = { s: 1, x: 0, y: 0 }, fitS = .5, dpr = 1, ghost = null, selected = null;
const dust = [];
function dirty(i) {
  const x = i % COLS, y = (i - x) / COLS;
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const k = Math.floor(nx / CH) + ',' + Math.floor(ny / CH); const c = chunks.get(k); if (c) c.dirty = true; }
  if (S.doorT[i]) doorTiles.add(i); else doorTiles.delete(i);
  miniDirty = true;
}
function dirtyAll() { chunks.forEach(c => c.dirty = true); doorTiles = new Set(); for (let i = 0; i < N; i++) if (S.doorT[i]) doorTiles.add(i); miniDirty = true; }
function resetChunks() { chunks = new Map(); dirtyAll(); }
function chunk(cx, cy) {
  const k = cx + ',' + cy; let c = chunks.get(k);
  if (!c) { const cvs = document.createElement('canvas'); cvs.width = cvs.height = CH * T; c = { cv: cvs, g: cvs.getContext('2d'), dirty: true }; chunks.set(k, c); }
  if (c.dirty) { drawChunk(c, cx, cy); c.dirty = false; }
  return c;
}
function drawChunk(c, cx, cy) {
  const g = c.g, x0 = cx * CH, y0 = cy * CH;
  g.setTransform(1, 0, 0, 1, -x0 * T, -y0 * T);
  g.fillStyle = g.createPattern(GRASS, 'repeat'); g.fillRect(x0 * T, y0 * T, CH * T, CH * T);
  for (let y = y0; y < y0 + CH && y < ROWS; y++) for (let x = x0; x < x0 + CH && x < COLS; x++) {
    const i = I(x, y), px = x * T, py = y * T;
    if (y === BUILD_ROWS) { g.fillStyle = '#9aa1a8'; g.fillRect(px, py, T, T); g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 1; g.strokeRect(px + .5, py + .5, T - 1, T - 1); continue; }
    if (y > BUILD_ROWS) { g.fillStyle = '#3a3d42'; g.fillRect(px, py, T, T); if (y === BUILD_ROWS + 2 && x % 2 === 0) { g.fillStyle = '#e8c547'; g.fillRect(px + 4, py - 2, 22, 3); } continue; }
    if (S.floorT[i]) drawFloor(g, i, px, py);
    if (S.zone[i] && zonesShown) { const Z = ROOMS[S.zone[i]]; g.fillStyle = Z.col + '30'; g.fillRect(px, py, T, T); g.strokeStyle = Z.col; g.lineWidth = 2; const e = (dx, dy) => !inb(x + dx, y + dy) || S.zone[I(x + dx, y + dy)] !== S.zone[i]; g.beginPath(); if (e(0, -1)) { g.moveTo(px, py + 1); g.lineTo(px + T, py + 1); } if (e(0, 1)) { g.moveTo(px, py + T - 1); g.lineTo(px + T, py + T - 1); } if (e(-1, 0)) { g.moveTo(px + 1, py); g.lineTo(px + 1, py + T); } if (e(1, 0)) { g.moveTo(px + T - 1, py); g.lineTo(px + T - 1, py + T); } g.stroke(); }
  }
  for (let y = y0; y < y0 + CH && y < BUILD_ROWS; y++) for (let x = x0; x < x0 + CH && x < COLS; x++) { const i = I(x, y); if (S.objT[i]) drawObj(g, S.objT[i], x * T, y * T, S.objR[i], S.objS[i] !== 2); }
  for (let y = y0; y < y0 + CH && y < BUILD_ROWS; y++) for (let x = x0; x < x0 + CH && x < COLS; x++) { const i = I(x, y); if (S.wallT[i] && !S.doorT[i]) drawWall(g, i, x * T, y * T); }
  if (y0 === 0) { g.strokeStyle = 'rgba(220,226,232,.7)'; g.lineWidth = 3; g.setLineDash([3, 5]); g.strokeRect(3, 3, WW - 6, BUILD_ROWS * T - 6); g.setLineDash([]); }
}
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1); const r = cv.getBoundingClientRect();
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  fitS = Math.max(.25, Math.min(r.width / WW, r.height / WH));
  clampCam();
}
function view() { const r = cv.getBoundingClientRect(); return { w: r.width, h: r.height }; }
function clampCam() { if (!S) return; const v = view(); cam.s = Math.max(fitS * .9, Math.min(2.4, cam.s)); const mx = v.w * .45, my = v.h * .45; cam.x = Math.min(mx, Math.max(v.w - WW * cam.s - mx, cam.x)); cam.y = Math.min(my, Math.max(v.h - WH * cam.s - my, cam.y)); }
function lookAt(wx, wy, s) { const v = view(); if (s) cam.s = s; cam.x = v.w / 2 - wx * cam.s; cam.y = v.h / 2 - wy * cam.s; clampCam(); }
function zoomAt(f, sx, sy) { const ns = Math.max(fitS * .9, Math.min(2.4, cam.s * f)); const wx = (sx - cam.x) / cam.s, wy = (sy - cam.y) / cam.s; cam.s = ns; cam.x = sx - wx * ns; cam.y = sy - wy * ns; clampCam(); }

function render(now) {
  const v = view();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#1c2a17'; ctx.fillRect(0, 0, v.w, v.h);
  ctx.setTransform(dpr * cam.s, 0, 0, dpr * cam.s, dpr * cam.x, dpr * cam.y);
  const wx0 = -cam.x / cam.s, wy0 = -cam.y / cam.s, wx1 = wx0 + v.w / cam.s, wy1 = wy0 + v.h / cam.s;
  const cx0 = Math.max(0, Math.floor(wx0 / (CH * T))), cy0 = Math.max(0, Math.floor(wy0 / (CH * T))), cx1 = Math.min(Math.ceil(COLS / CH) - 1, Math.floor(wx1 / (CH * T))), cy1 = Math.min(Math.ceil(ROWS / CH) - 1, Math.floor(wy1 / (CH * T)));
  ctx.imageSmoothingEnabled = cam.s < 1;
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) ctx.drawImage(chunk(cx, cy).cv, cx * CH * T, cy * CH * T);
  const c = ctx, people = agents();
  const tx0 = Math.floor(wx0 / T) - 1, ty0 = Math.floor(wy0 / T) - 1, tx1 = Math.ceil(wx1 / T) + 1, ty1 = Math.ceil(wy1 / T) + 1;
  for (const i of doorTiles) { const x = i % COLS, y = (i - x) / COLS; if (x < tx0 || x > tx1 || y < ty0 || y > ty1) continue; const p = center(i); const open = S.doorS[i] === 2 && !S.locked[i] && (S.doorT[i] === 2 && guards.length ? jailHeld(i) || cellDayOpen.has(i) || people.some(a => a.kind !== 'inmate' && Math.abs(a.x - p.x) < T * 1.05 && Math.abs(a.y - p.y) < T * 1.05) : people.some(a => Math.abs(a.x - p.x) < T * 1.05 && Math.abs(a.y - p.y) < T * 1.05)); drawDoor(c, i, x * T, y * T, open); }
  for (const j of S.jobs) if (j.prog > 0) { const x = (j.i % COLS) * T, y = Math.floor(j.i / COLS) * T; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x + 3, y - 6, T - 6, 5); c.fillStyle = '#f5c518'; c.fillRect(x + 3, y - 6, (T - 6) * j.prog, 5); }
  { const strong = tool === 'area'; c.lineWidth = strong ? 3 : 2;
    for (let y = Math.max(0, ty0); y <= Math.min(ROWS - 1, ty1); y++) for (let x = Math.max(0, tx0); x <= Math.min(COLS - 1, tx1); x++) {
      const i = y * COLS + x, v = S.acc[i]; if (!v) continue; const col = areaCol(v);
      c.fillStyle = col + (strong ? '33' : '14'); c.fillRect(x * T, y * T, T, T);
      if (strong) { c.strokeStyle = col + 'aa'; c.beginPath(); c.moveTo(x * T, y * T + T); c.lineTo(x * T + T, y * T); c.moveTo(x * T, y * T + T / 2); c.lineTo(x * T + T / 2, y * T); c.moveTo(x * T + T / 2, y * T + T); c.lineTo(x * T + T, y * T + T / 2); c.stroke(); }
      c.strokeStyle = col + (strong ? 'ee' : '88'); c.setLineDash([5, 4]);
      const e = (dx, dy) => { const nx = x + dx, ny = y + dy; return !(nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS) || S.acc[ny * COLS + nx] !== v; };
      c.beginPath(); if (e(0, -1)) { c.moveTo(x * T, y * T); c.lineTo(x * T + T, y * T); } if (e(0, 1)) { c.moveTo(x * T, y * T + T); c.lineTo(x * T + T, y * T + T); } if (e(-1, 0)) { c.moveTo(x * T, y * T); c.lineTo(x * T, y * T + T); } if (e(1, 0)) { c.moveTo(x * T + T, y * T); c.lineTo(x * T + T, y * T + T); } c.stroke(); c.setLineDash([]);
    } }
  drawPlanTiles(c, tx0, ty0, tx1, ty1);
  if (!zonesShown && selected && selected.tiles && selected.zone) { const col = ROOMS[selected.zone].col; c.fillStyle = col + '30'; for (const t of selected.tiles) c.fillRect((t % COLS) * T, Math.floor(t / COLS) * T, T, T); }
  for (const p of S.pallets) drawPallet(c, p);
  for (const k in (S.servings || {})) { const n = S.servings[k]; if (!n || S.objT[k] !== OK.serving) continue; const x = (k % COLS) * T + T - 4, y = Math.floor(k / COLS) * T + 2; c.fillStyle = '#1f6f43'; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = "700 10px 'IBM Plex Sans',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, y + .5); c.textAlign = 'start'; c.textBaseline = 'alphabetic'; }
  for (const p of inmates) if (p.searchProg > 0) { c.fillStyle = 'rgba(0,0,0,.6)'; const by = p.y - (standView ? 40 : 26); c.fillRect(p.x - 14, by, 28, 5); c.fillStyle = p.sick ? '#8fe0a0' : '#7fb3ff'; c.fillRect(p.x - 14, by, 28 * p.searchProg, 5); }
  drawBodies(c); drawVehicles(c); drawSecurityFx(c);
  for (const d of dust) { c.fillStyle = d.steam ? `rgba(235,242,248,${d.life})` : `rgba(210,200,180,${d.life})`; c.beginPath(); c.arc(d.x, d.y, d.r * (1.6 - d.life), 0, 7); c.fill(); }
  const vis = people.filter(a => a.x > wx0 - 40 && a.x < wx1 + 40 && a.y > wy0 - 40 && a.y < wy1 + 40).sort((a, b) => a.y - b.y);
  vis.forEach(a => drawPerson(c, a, now));
  if (selected && selected.x != null) { c.strokeStyle = '#ffb066'; c.lineWidth = 2.5; c.beginPath(); if (standView && !selected.sleep) c.ellipse(selected.x, selected.y + 6, 13, 6, 0, 0, 7); else c.arc(selected.x, selected.y, 15, 0, 7); c.stroke(); }
  if (selected && selected.tiles) { c.strokeStyle = '#ffb066'; c.lineWidth = 3; c.setLineDash([6, 4]); for (const t of selected.tiles) { const x = t % COLS, y = (t - x) / COLS; const e = (dx, dy) => !selected.tiles.includes(I(x + dx, y + dy)); c.beginPath(); if (e(0, -1)) { c.moveTo(x * T, y * T); c.lineTo(x * T + T, y * T); } if (e(0, 1)) { c.moveTo(x * T, y * T + T); c.lineTo(x * T + T, y * T + T); } if (e(-1, 0)) { c.moveTo(x * T, y * T); c.lineTo(x * T, y * T + T); } if (e(1, 0)) { c.moveTo(x * T + T, y * T); c.lineTo(x * T + T, y * T + T); } c.stroke(); } c.setLineDash([]); }
  vis.forEach(a => drawBubble(c, a));
  if (ghost) {
    c.fillStyle = ghost.bad ? 'rgba(239,91,91,.35)' : 'rgba(120,200,255,.35)'; for (const t of ghost.tiles) c.fillRect((t % COLS) * T + 1, Math.floor(t / COLS) * T + 1, T - 2, T - 2);
    if (ghost.walls) { c.fillStyle = ghost.bad ? 'rgba(239,91,91,.35)' : 'rgba(60,110,170,.55)'; for (const t of ghost.walls) c.fillRect((t % COLS) * T + 3, Math.floor(t / COLS) * T + 3, T - 6, T - 6); }
    if (ghost.objs) for (const g of ghost.objs) drawObj(c, g.o, (g.i % COLS) * T, Math.floor(g.i / COLS) * T, 0, false);
    if (ghost.obj && !ghost.bad) { const t = ghost.tiles[0]; drawObj(c, ghost.obj, (t % COLS) * T, Math.floor(t / COLS) * T, ghost.rot, false); }
  }
  // night
  const h = (S.tmin / 60) % 24, na = h >= 7 && h <= 19 ? 0 : h > 19 && h < 21.5 ? (h - 19) / 2.5 * .5 : h > 5 && h < 7 ? (7 - h) / 2 * .5 : .5;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (na) drawNight(ctx, v, na);
  // room labels at screen size
  ctx.font = "600 12px 'IBM Plex Sans',sans-serif"; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  if (cam.s > .45) for (const r of rooms) {
    if (!r.zone || (r.valid && tool !== 'zone' && selected !== r)) continue; const sx = cam.x + r.cx * cam.s, sy = cam.y + r.cy * cam.s; if (sx < -120 || sy < -30 || sx > v.w + 120 || sy > v.h + 30) continue;
    const Z = ROOMS[r.zone]; let t = Z.n + (r.valid ? ' ✓' : ' · needs ' + r.need[0]);
    if (r.valid && r.zone === R.CANTEEN) t += ` ${(r.obj.table || 0) * 4} seats`;
    const tw = ctx.measureText(t).width; ctx.fillStyle = r.valid ? 'rgba(18,60,30,.88)' : 'rgba(90,24,24,.88)'; rr(ctx, sx - tw / 2 - 7, sy - 10, tw + 14, 20, 6); ctx.fill();
    ctx.fillStyle = r.valid ? '#bff3c7' : '#ffc2c2'; ctx.fillText(t, sx, sy);
  }
  drawPlanNotes(ctx, v);
  if (ghost && ghost.text) { const t = ghost.tiles[0] ?? 0, gx = ghost.cx ?? ((t % COLS) + .5) * T, gy = ghost.cy ?? Math.floor(t / COLS) * T; const sx = cam.x + gx * cam.s, sy = cam.y + gy * cam.s - 16; const tw = ctx.measureText(ghost.text).width; ctx.fillStyle = ghost.bad ? '#b8322f' : '#1f5f8f'; rr(ctx, sx - tw / 2 - 7, sy - 10, tw + 14, 20, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(ghost.text, sx, sy); }
  ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
}

/* ---------- Minimap ---------- */
let mini, mctx, miniDirty = true, miniOn = false;
function drawMini() {
  if (!miniOn || !mini) return;
  const w = mini.width, h = mini.height, sx = w / COLS, sy = h / ROWS;
  if (miniDirty) {
    miniDirty = false; mctx.fillStyle = '#4c7a37'; mctx.fillRect(0, 0, w, h);
    for (let i = 0; i < N; i++) { const x = i % COLS, y = (i - x) / COLS; let col = null;
      if (y >= BUILD_ROWS) col = y === BUILD_ROWS ? '#9aa1a8' : '#3a3d42';
      else if (S.wallS[i] === 2 || S.doorS[i] === 2) col = S.wallT[i] === 2 ? '#c9d0d6' : '#2f3337';
      else if (S.zone[i]) col = ROOMS[S.zone[i]].col;
      else if (S.floorS[i] >= 2) col = FLOORS[S.floorT[i]].col;
      else if (S.floorS[i] === 1 || S.wallS[i] === 1) col = '#6aa8f0';
      else if (S.objT[i] === OK.tree) col = '#2f6b2a';
      if (col) { mctx.fillStyle = col; mctx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); } }
    mini._base = mctx.getImageData(0, 0, w, h);
  } else mctx.putImageData(mini._base, 0, 0);
  for (const a of agents()) { mctx.fillStyle = a.kind === 'inmate' ? '#ff9b3d' : a.kind === 'guard' ? '#7fb3ff' : '#ffe066'; mctx.fillRect(a.x / T * sx - 1, a.y / T * sy - 1, 2.5, 2.5); }
  const v = view(); mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5; mctx.strokeRect(-cam.x / cam.s / T * sx, -cam.y / cam.s / T * sy, v.w / cam.s / T * sx, v.h / cam.s / T * sy);
}
