/* ================= Art (all original, drawn in code) ================= */
function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
function makeGrass() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#4c7a37'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 900; k++) { g.fillStyle = Math.random() < .5 ? 'rgba(30,60,20,.25)' : 'rgba(140,190,90,.18)'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
  for (let k = 0; k < 40; k++) { const x = Math.random() * 128, y = Math.random() * 128; g.strokeStyle = 'rgba(120,170,80,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y - 4); g.moveTo(x, y); g.lineTo(x + 2, y - 4); g.stroke(); }
  return c;
}
const GRASS = makeGrass();

function drawFloor(c, i, x, y) {
  const F = FLOORS[S.floorT[i]], st = S.floorS[i];
  if (st === 1) { c.fillStyle = 'rgba(80,160,255,.22)'; c.fillRect(x, y, T, T); c.strokeStyle = 'rgba(140,200,255,.55)'; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, T - 1, T - 1); return; }
  c.fillStyle = (i * 7 % 5) ? F.col : F.alt; c.fillRect(x, y, T, T);
  if (F.grid) { c.strokeStyle = 'rgba(0,0,0,.10)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 16, y); c.lineTo(x + 16, y + T); c.moveTo(x, y + 16); c.lineTo(x + T, y + 16); c.stroke(); }
  if (F.checker) { c.fillStyle = F.checker; c.fillRect(x, y, 16, 16); c.fillRect(x + 16, y + 16, 16, 16); }
  if (F.carpet) { c.fillStyle = 'rgba(255,255,255,.07)'; for (let k = 0; k < 6; k++) { const h = (i * 31 + k * 17) % 97; c.fillRect(x + (h * 7) % 30, y + (h * 13) % 30, 2, 2); } c.fillStyle = 'rgba(0,0,0,.06)'; for (let k = 0; k < 5; k++) { const h = (i * 19 + k * 23) % 89; c.fillRect(x + (h * 11) % 30, y + (h * 5) % 30, 2, 2); } }
  if (F.plank) { c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 1; for (let k = 8; k < T; k += 8) { c.beginPath(); c.moveTo(x, y + k); c.lineTo(x + T, y + k); c.stroke(); } }
  c.strokeStyle = 'rgba(0,0,0,.10)'; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, T - 1, T - 1);
  if (st === 3) { c.fillStyle = 'rgba(80,160,255,.25)'; c.fillRect(x, y, T, T); }
}
const isWallish = (x, y) => inb(x, y) && (S.wallT[I(x, y)] || S.doorT[I(x, y)]);
function drawWall(c, i, x, y) {
  const t = S.wallT[i], st = S.wallS[i], cx = i % COLS, cy = (i - cx) / COLS;
  if (st === 1) {
    c.fillStyle = 'rgba(80,160,255,.45)'; c.fillRect(x + 3, y + 3, T - 6, T - 6); c.strokeStyle = 'rgba(210,235,255,.8)'; c.lineWidth = 1;
    c.beginPath(); for (let k = 6; k < T * 2; k += 8) { c.moveTo(x + Math.max(3, k - T + 3), y + Math.min(T - 3, k)); c.lineTo(x + Math.min(T - 3, k), y + Math.max(3, k - T + 3)); } c.stroke(); return;
  }
  if (t === 1) {
    // a raised wall seen from above: dark top that joins up with neighbouring walls, a brick face where the wall
    // meets the floor below, and a soft shadow cast onto that floor
    const N = isWallish(cx, cy - 1), Sd = isWallish(cx, cy + 1), W = isWallish(cx - 1, cy), E = isWallish(cx + 1, cy);
    const face = Sd ? 0 : 12, capH = T - face, l = W ? 0 : 2, r = E ? 0 : 2, tp = N ? 0 : 2;
    c.fillStyle = '#23272b'; c.fillRect(x, y, T, capH);
    c.fillStyle = '#3d444b'; c.fillRect(x + l, y + tp, T - l - r, capH - tp);
    c.fillStyle = '#48505a'; c.fillRect(x + l + (W ? 0 : 2), y + tp + (N ? 0 : 2), T - l - r - (W ? 0 : 2) - (E ? 0 : 2), Math.max(0, capH - tp - (N ? 0 : 2) - (Sd ? 0 : 2)));
    if (!N) { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x + l, y + tp, T - l - r, 2); }
    c.fillStyle = 'rgba(0,0,0,.12)'; for (let k = 0; k < 3; k++) { const h = (i * 37 + k * 53) % 89; c.fillRect(x + 4 + (h * 7) % 22, y + 3 + (h * 5) % Math.max(4, capH - 6), 2, 2); }
    if (face) {
      const fy = y + capH, g = c.createLinearGradient(0, fy, 0, fy + face); g.addColorStop(0, '#9aa1a8'); g.addColorStop(1, '#757c83');
      c.fillStyle = g; c.fillRect(x, fy, T, face);
      c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, fy + 5.5, T, 1); c.fillRect(x, fy + face - 1.5, T, 1.5);
      const off = (cx % 2) * 5; c.fillRect(x, fy, T, 1);
      for (let bx = off; bx < T; bx += 10) c.fillRect(x + bx, fy + 1, 1, 4.5);
      for (let bx = (off + 5) % 10; bx < T; bx += 10) c.fillRect(x + bx, fy + 6.5, 1, 4);
      if (!W) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, fy, 2, face); } if (!E) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + T - 2, fy, 2, face); }
      c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, y + T, T, 4); c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(x, y + T + 4, T, 4);
    }
    if (!E && !isWallish(cx + 1, cy + 1)) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x + T, y + 3, 3, T - 3); }
  } else {
    c.strokeStyle = '#c9d0d6'; c.lineWidth = 1.2; const mx = x + 16, my = y + 16;
    const link = (dx, dy) => { c.save(); c.setLineDash([2, 2]); c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + dx * 16, my + dy * 16); c.stroke(); c.restore(); c.strokeStyle = '#8c959d'; c.lineWidth = 1; c.beginPath(); c.moveTo(mx, my - 2); c.lineTo(mx + dx * 16, my + dy * 16 - 2); c.stroke(); c.strokeStyle = '#c9d0d6'; c.lineWidth = 1.2; };
    let any = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isWallish(cx + dx, cy + dy)) { link(dx, dy); any = true; } if (!any) { link(1, 0); link(-1, 0); }
    c.fillStyle = '#6b737a'; c.beginPath(); c.arc(mx, my, 3, 0, 7); c.fill();
  }
}
function doorHoriz(i) { const cx = i % COLS, cy = (i - cx) / COLS; return isWallish(cx - 1, cy) || isWallish(cx + 1, cy); }
function drawDoor(c, i, x, y, open) {
  const t = S.doorT[i], st = S.doorS[i], h = doorHoriz(i);
  if (st === 1) { c.fillStyle = 'rgba(80,160,255,.45)'; c.fillRect(x + 2, y + 2, T - 4, T - 4); c.strokeStyle = '#cfe6ff'; c.lineWidth = 2; c.strokeRect(x + 7, y + 7, T - 14, T - 14); return; }
  c.save(); c.translate(x + 16, y + 16); if (!h) c.rotate(Math.PI / 2);
  if (t === 4 || t === 5) { c.fillStyle = t === 5 ? '#c9a21a' : '#6b737a'; c.fillRect(-16, -3, 4, 6); c.fillRect(12, -3, 4, 6); c.strokeStyle = '#c9d0d6'; c.lineWidth = 1.2; const L = open ? 5 : 24; c.strokeRect(-12, -3, L, 6); c.beginPath(); for (let k = -12; k < -12 + L; k += 3) { c.moveTo(k, -3); c.lineTo(k + 3, 3); } c.stroke(); c.restore(); return; }
  c.fillStyle = '#3a3e43'; c.fillRect(-16, -7, 4, 14); c.fillRect(12, -7, 4, 14);
  const L = open ? 6 : 24, col = t === 2 ? '#8a949c' : t === 3 ? '#4f6f96' : '#9a7048';
  c.fillStyle = col; c.fillRect(-12, -4, L, 8);
  if (!open && t === 2) { c.fillStyle = '#5c656d'; for (let k = -9; k < 12; k += 5) c.fillRect(k, -4, 1.6, 8); }
  if (!open && t === 3) { c.fillStyle = '#f2c230'; c.fillRect(-12, -1, 24, 2); }
  if (!open && t === 1) { c.fillStyle = '#d9b26a'; c.beginPath(); c.arc(8, 0, 1.6, 0, 7); c.fill(); }
  c.restore();
  if (S.locked[i]) { c.fillStyle = '#e5484d'; rr(c, x + 11, y + 12, 10, 8, 2); c.fill(); c.strokeStyle = '#e5484d'; c.lineWidth = 2; c.beginPath(); c.arc(x + 16, y + 12, 3, Math.PI, 0); c.stroke(); }
}
/* Objects: drawn in a 32×32 box, rotated in quarter turns. plan = blueprint look */
function drawObj(c, o, x, y, rot, plan) {
  c.save(); c.translate(x + 16, y + 16); c.rotate((rot || 0) * Math.PI / 2); c.translate(-16, -16);
  if (plan) c.globalAlpha = .5;
  const P = plan ? '#8cc0ff' : null, col = v => P || v;
  switch (OBJ[o].k) {
    case 'bed': c.fillStyle = col('#6b4f3a'); rr(c, 6, 2, 20, 28, 3); c.fill(); c.fillStyle = col('#eef2f5'); rr(c, 8, 4, 16, 24, 2); c.fill(); c.fillStyle = col('#fff'); rr(c, 9, 5, 14, 6, 3); c.fill(); c.fillStyle = col('#5b7db1'); rr(c, 8, 13, 16, 15, 2); c.fill(); break;
    case 'toilet': c.fillStyle = col('#dfe5ea'); rr(c, 9, 4, 14, 7, 2); c.fill(); c.fillStyle = col('#fff'); c.beginPath(); c.ellipse(16, 19, 7, 9, 0, 0, 7); c.fill(); c.strokeStyle = '#9aa6b0'; c.lineWidth = 1.2; c.stroke(); c.fillStyle = col('#bfe0ef'); c.beginPath(); c.ellipse(16, 20, 4, 5.5, 0, 0, 7); c.fill(); break;
    case 'shower': c.fillStyle = col('#cfe8ef'); c.fillRect(3, 3, 26, 26); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; for (let k = 3; k <= 29; k += 6.5) { c.beginPath(); c.moveTo(k, 3); c.lineTo(k, 29); c.moveTo(3, k); c.lineTo(29, k); c.stroke(); } c.fillStyle = '#7d93a0'; c.beginPath(); c.arc(16, 18, 2.5, 0, 7); c.fill(); c.fillStyle = col('#a9b4bc'); c.fillRect(13, 2, 6, 4); c.beginPath(); c.arc(16, 8, 3.5, 0, 7); c.fill(); break;
    case 'table': c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, 3, 5, 27, 26, 3); c.fill(); c.fillStyle = col('#3b3f45'); c.fillRect(4, 26, 3, 4); c.fillRect(25, 26, 3, 4); c.fillStyle = col('#6e5239'); rr(c, 2, 2, 28, 26, 3); c.fill(); c.fillStyle = col('#8a6a4c'); rr(c, 3, 3, 26, 23, 2.5); c.fill(); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1; for (let k = 9; k < 26; k += 6) { c.beginPath(); c.moveTo(4, k); c.lineTo(28, k); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(4, 4, 24, 2); break;
    case 'cooker': c.fillStyle = col('#c8ccd0'); rr(c, 3, 4, 26, 24, 3); c.fill(); c.fillStyle = col('#2d3136'); for (const [sx, sy] of [[10, 12], [22, 12], [10, 22], [22, 22]]) { c.beginPath(); c.arc(sx, sy, 4, 0, 7); c.fill(); } c.fillStyle = col('#e5484d'); for (let k = 0; k < 4; k++) c.fillRect(7 + k * 5.5, 5, 3, 2); break;
    case 'bench': c.fillStyle = col('#4b4f55'); c.fillRect(4, 10, 3, 12); c.fillRect(25, 10, 3, 12); c.fillStyle = col('#a07850'); for (let k = 0; k < 3; k++) c.fillRect(2, 9 + k * 5, 28, 4); break;
    case 'fridge': c.fillStyle = col('#eef1f4'); rr(c, 5, 3, 22, 26, 3); c.fill(); c.strokeStyle = '#aeb8c0'; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.moveTo(5, 13); c.lineTo(27, 13); c.stroke(); c.fillStyle = col('#8a949c'); c.fillRect(22, 6, 2, 5); c.fillRect(22, 16, 2, 8); break;
    case 'sink': c.fillStyle = col('#c7ced4'); rr(c, 3, 6, 26, 20, 3); c.fill(); c.fillStyle = col('#f4f7f9'); c.beginPath(); c.ellipse(16, 17, 9, 6, 0, 0, 7); c.fill(); c.fillStyle = col('#8a949c'); c.fillRect(15, 6, 2, 6); c.beginPath(); c.arc(16, 17, 1.5, 0, 7); c.fill(); break;
    case 'washer': c.fillStyle = col('#f4f6f8'); rr(c, 4, 4, 24, 24, 3); c.fill(); c.strokeStyle = '#aeb8c0'; c.lineWidth = 1.2; c.stroke(); c.fillStyle = col('#2f5f8f'); c.beginPath(); c.arc(16, 17, 7, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(14, 15, 2.5, 0, 7); c.fill(); c.fillStyle = col('#8a949c'); c.fillRect(7, 6, 6, 2); break;
    case 'workbench': c.fillStyle = col('#8a6a4c'); rr(c, 2, 6, 28, 20, 2); c.fill(); c.fillStyle = col('#5c4632'); c.fillRect(2, 22, 28, 4); c.fillStyle = col('#8f9aa5'); c.fillRect(6, 10, 10, 2); c.fillRect(14, 8, 2, 6); c.fillStyle = col('#c0392b'); c.fillRect(20, 10, 6, 4); break;
    case 'desk': c.fillStyle = col('#9a7552'); rr(c, 2, 8, 28, 18, 2); c.fill(); c.fillStyle = col('#2d3136'); c.fillRect(11, 10, 10, 6); c.fillStyle = col('#fff'); c.fillRect(5, 18, 7, 5); c.fillRect(20, 18, 6, 4); break;
    case 'detector': c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(3, 24, 26, 5); c.fillStyle = col('#8e98a2'); c.fillRect(3, 6, 5, 21); c.fillRect(24, 6, 5, 21); c.fillStyle = col('#6b747d'); rr(c, 2, 3, 28, 6, 2); c.fill(); c.fillStyle = col('#c8ced4'); c.fillRect(4, 8, 2, 17); c.fillRect(26, 8, 2, 17); c.fillStyle = '#4cd27a'; c.beginPath(); c.arc(16, 6, 1.8, 0, 7); c.fill(); c.fillStyle = 'rgba(120,180,255,.12)'; c.fillRect(8, 9, 16, 18); break;
    case 'camera': c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(17, 26, 6, 2.5, 0, 0, 7); c.fill(); c.fillStyle = col('#5b636b'); c.fillRect(15, 12, 3, 14); c.fillStyle = col('#2b3036'); rr(c, 8, 5, 16, 9, 2.5); c.fill(); c.fillStyle = col('#41484f'); c.fillRect(22, 7, 4, 5); c.fillStyle = '#7fb3ff'; c.beginPath(); c.arc(25, 9.5, 1.6, 0, 7); c.fill(); c.fillStyle = '#e5484d'; c.beginPath(); c.arc(10.5, 7.5, 1.1, 0, 7); c.fill(); break;
    case 'monitor': c.fillStyle = col('#5a4632'); rr(c, 2, 14, 28, 14, 2); c.fill(); c.fillStyle = col('#1e2328'); for (const [x, y] of [[3, 3], [17, 3], [10, 15]]) { if (y === 15) continue; rr(c, x, y, 13, 10, 1.5); c.fill(); } c.fillStyle = col('#3a6f9a'); c.fillRect(4.5, 4.5, 10, 7); c.fillRect(18.5, 4.5, 10, 7); c.fillStyle = 'rgba(160,220,255,.35)'; c.fillRect(5, 5, 4, 3); c.fillRect(19, 7, 5, 3); c.fillStyle = col('#2b3036'); c.fillRect(8, 19, 16, 4); break;
    case 'slab': c.fillStyle = col('#7d8791'); rr(c, 3, 2, 26, 28, 3); c.fill(); c.fillStyle = col('#c3cad1'); rr(c, 5, 4, 22, 24, 2); c.fill(); c.strokeStyle = col('#8f99a3'); c.lineWidth = 1; for (let k = 8; k < 28; k += 4) { c.beginPath(); c.moveTo(6, k); c.lineTo(26, k); c.stroke(); } c.fillStyle = col('#4a525b'); c.fillRect(13, 28, 6, 2); break;
    case 'gurney': c.fillStyle = col('#5b6470'); c.fillRect(6, 4, 3, 24); c.fillRect(23, 4, 3, 24); c.fillStyle = col('#d9dee3'); rr(c, 7, 3, 18, 26, 3); c.fill(); c.fillStyle = col('#eef1f4'); rr(c, 10, 4, 12, 6, 2); c.fill(); c.fillStyle = col('#3a4048'); c.fillRect(7, 14, 18, 2); c.fillRect(7, 21, 18, 2); break;
    case 'couch': c.fillStyle = col('#2e5d7a'); rr(c, 2, 5, 28, 8, 3); c.fill(); c.fillStyle = col('#3d7aa0'); rr(c, 2, 11, 28, 15, 3); c.fill(); c.fillStyle = col('#4b8fb8'); rr(c, 5, 13, 10, 10, 2); c.fill(); rr(c, 17, 13, 10, 10, 2); c.fill(); c.fillStyle = col('#2e5d7a'); rr(c, 1, 8, 4, 18, 2); c.fill(); rr(c, 27, 8, 4, 18, 2); c.fill(); break;
    case 'chair': c.fillStyle = col('#3f4a56'); rr(c, 9, 9, 14, 14, 3); c.fill(); c.fillStyle = col('#2c343c'); c.fillRect(9, 7, 14, 4); break;
    case 'medbed': c.fillStyle = col('#c9d1d6'); rr(c, 5, 2, 22, 28, 3); c.fill(); c.fillStyle = col('#fff'); rr(c, 7, 4, 18, 24, 2); c.fill(); c.fillStyle = col('#7cc49a'); rr(c, 7, 13, 18, 15, 2); c.fill(); c.fillStyle = col('#e5484d'); c.fillRect(14, 6, 4, 4); break;
    case 'filing': c.fillStyle = col('#7d8790'); rr(c, 7, 4, 18, 24, 2); c.fill(); c.fillStyle = col('#5f6870'); for (let k = 0; k < 3; k++) c.fillRect(9, 7 + k * 7, 14, 5); c.fillStyle = col('#d0d6db'); for (let k = 0; k < 3; k++) c.fillRect(14, 9 + k * 7, 4, 1.5); break;
    case 'tv': c.fillStyle = col('#2b2f33'); c.fillRect(12, 20, 8, 6); c.fillStyle = col('#111417'); rr(c, 3, 6, 26, 15, 2); c.fill(); c.fillStyle = col('#2a5578'); c.fillRect(5, 8, 22, 11); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(6, 9, 8, 3); break;
    case 'weights': c.fillStyle = col('#3f4a56'); rr(c, 10, 6, 12, 22, 3); c.fill(); c.fillStyle = col('#9aa3ab'); c.fillRect(2, 9, 28, 2); c.fillStyle = col('#1f2328'); c.fillRect(2, 5, 4, 10); c.fillRect(26, 5, 4, 10); break;
    case 'phone': c.fillStyle = col('#2c4f8a'); rr(c, 6, 4, 20, 24, 3); c.fill(); c.fillStyle = col('#cfe0f0'); c.fillRect(9, 7, 14, 10); c.fillStyle = col('#1d1f22'); rr(c, 11, 19, 10, 5, 2); c.fill(); break;
    case 'plant': c.fillStyle = col('#9a6a44'); c.beginPath(); c.arc(16, 16, 9, 0, 7); c.fill(); c.fillStyle = col('#3f8f45'); for (const [a, r] of [[0, 6], [2, 6], [4, 6], [1, 4], [3, 4], [5, 4]]) { c.beginPath(); c.arc(16 + Math.cos(a) * r, 16 + Math.sin(a) * r, 4.5, 0, 7); c.fill(); } break;
    case 'serving': c.fillStyle = col('#aeb6bd'); rr(c, 1, 7, 30, 18, 3); c.fill(); c.fillStyle = col('#d9dee2'); c.fillRect(3, 9, 26, 3); c.fillStyle = col('#8a949c'); for (const x of [4, 13, 22]) { rr(c, x, 13, 7, 9, 2); c.fill(); } c.fillStyle = col('#d9a441'); c.fillRect(5, 15, 5, 5); c.fillStyle = col('#7cb342'); c.fillRect(14, 15, 5, 5); c.fillStyle = col('#c0392b'); c.fillRect(23, 15, 5, 5); break;
    case 'tree': c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(19, 19, 13, 0, 7); c.fill(); c.fillStyle = col('#2f6b2a'); c.beginPath(); c.arc(16, 15, 14, 0, 7); c.fill(); c.fillStyle = col('#3f8a36'); c.beginPath(); c.arc(13, 12, 9, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.arc(11, 10, 4, 0, 7); c.fill(); break;
  }
  c.restore();
}
/* People: top-down with head, hair, arms and feet */
function drawPerson(c, a, now) {
  if (!a._seat) { const st = seatAt(a); if (st) return drawSeated(c, a, now, st); }
  if (standView && !a.sleep) return drawStanding(c, a, now);
  c.save(); c.translate(a.x, a.y);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 5, 10, 6, 0, 0, 7); c.fill();
  if (a.sleep) {
    c.fillStyle = a.skin; c.beginPath(); c.arc(0, -8, 5, 0, 7); c.fill(); if (!a.bald) { c.fillStyle = a.hair; c.beginPath(); c.arc(0, -9.5, 5, Math.PI, 0); c.fill(); }
    c.fillStyle = a.rec ? UNI[a.rec.cls][0] : '#e87a1e'; rr(c, -7, -3, 14, 13, 3); c.fill(); c.restore();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.font = "600 10px 'IBM Plex Sans',sans-serif"; c.fillText('z', a.x + 8, a.y - 14 - (now / 300 % 6)); return;
  }
  c.rotate(a.dir);
  const s = a.moving ? Math.sin(a.phase) : 0;
  const uni = a.kind === 'inmate' && a.rec ? UNI[a.rec.cls] : null;
  const body = uni ? uni[0] : { inmate: '#e87a1e', guard: '#2c4f8a', worker: '#f2c230', cook: '#f4f4f2', doctor: '#7fc4d8', teacher: '#6b8e4e', psychologist: '#7b68a6', psychiatrist: '#e8edf0' }[a.kind] || a.shirt || '#888';
  const dark = uni ? uni[1] : { inmate: '#b85a10', guard: '#1d3760', worker: '#c79a12', cook: '#c6c6c0', doctor: '#4a93a8', teacher: '#4a6636', psychologist: '#58497d', psychiatrist: '#9aa4ac' }[a.kind] || 'rgba(0,0,0,.35)';
  c.fillStyle = '#2a2a2a'; c.beginPath(); c.ellipse(3 * s, -4, 3.4, 2.3, 0, 0, 7); c.ellipse(-3 * s, 4, 3.4, 2.3, 0, 0, 7); c.fill();
  const working = (a.kind === 'worker' && a.st === 'work') || (a.kind === 'cook' && a.st === 'cook'), frisk = (a.kind === 'guard' && (a.st === 'search' || a.st === 'keys' || a.st === 'shake')) || (a.kind === 'doctor' && a.st === 'treat') || a.teaching || a.seated || (a.kind === 'inmate' && a.working);
  const brawl = a.brawl && a.fight;
  if (cuffed(a)) drawCuffsTop(c, a);
  else if (a.handsUp) { // arms raised out to the sides while being searched
    c.fillStyle = dark; c.beginPath(); c.ellipse(1, -12, 3, 4.5, 0, 0, 7); c.ellipse(1, 12, 3, 4.5, 0, 0, 7); c.fill();
    c.fillStyle = a.skin; c.beginPath(); c.arc(1, -16.5, 2.4, 0, 7); c.arc(1, 16.5, 2.4, 0, 7); c.fill();
  } else {
  const armF = brawl ? 7 + Math.sin(now / 70) * 6 : working ? Math.sin(a.work) * 3 + 6 : frisk ? 6 + Math.sin(now / 120) * 3 : -4 * s, armB = brawl ? 7 - Math.sin(now / 70) * 6 : (a.kind === 'worker' && (a.carry || working)) ? 6 : frisk ? 6 - Math.sin(now / 120) * 3 : 4 * s;
  c.fillStyle = dark; c.beginPath(); c.ellipse(armF, -8.5, 4, 3, 0, 0, 7); c.ellipse(armB, 8.5, 4, 3, 0, 0, 7); c.fill();
  c.fillStyle = a.skin; c.beginPath(); c.arc(armF + 3.5, -8.5, 2.2, 0, 7); c.arc(armB + 3.5, 8.5, 2.2, 0, 7); c.fill();
  }
  c.fillStyle = body; c.beginPath(); c.ellipse(0, 0, 6.5, 9.5, 0, 0, 7); c.fill(); c.strokeStyle = dark; c.lineWidth = 1.2; c.stroke();
  if (a.kind === 'worker') { c.strokeStyle = '#e6e9ec'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-2, -8.5); c.lineTo(-2, 8.5); c.stroke(); }
  if (a.kind === 'guard') { c.fillStyle = '#f2c230'; c.fillRect(1, -5, 2, 2); }
  if (a.kind === 'teacher') { c.fillStyle = '#c0392b'; c.fillRect(-1, -1.2, 6, 2.4); }
  if (a.kind === 'psychiatrist' || a.kind === 'psychologist') { c.fillStyle = a.kind === 'psychiatrist' ? '#2f8f8f' : '#e8e1f5'; c.fillRect(-3, -6, 5, 2); }
  if (a.kind === 'inmate' && a.rec && a.rec.cls === 'Insane') { c.strokeStyle = '#2d6a2b'; c.lineWidth = 1; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.stroke(); }
  if (a.hasTray) { c.fillStyle = '#c9d1d6'; c.fillRect(7, -6, 9, 12); c.fillStyle = '#d9a441'; c.fillRect(9, -4, 3, 3); c.fillStyle = '#7cb342'; c.fillRect(12, 0, 3, 3); }
  if (a.kind === 'cook' && a.carry) { c.fillStyle = '#c9d1d6'; c.fillRect(7, -7, 10, 14); c.fillStyle = '#9aa4ac'; c.fillRect(7, -3, 10, 1.5); c.fillRect(7, 2, 10, 1.5); }
  if (a.kind === 'worker' && a.carry && !working) { c.fillStyle = a.carryCol || '#9a7048'; c.fillRect(7, -7, 9, 14); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.strokeRect(7, -7, 9, 14); c.beginPath(); c.moveTo(7, 0); c.lineTo(16, 0); c.stroke(); }
  if (working && a.kind === 'worker') { const armF = Math.sin(a.work) * 3 + 6; c.save(); c.translate(armF + 5, -8.5); c.rotate(Math.sin(a.work) * .9); c.fillStyle = '#7a5a3a'; c.fillRect(0, -1, 9, 2); c.fillStyle = '#8f9aa5'; c.fillRect(8, -3, 3, 6); c.restore(); }
  c.fillStyle = a.skin; c.beginPath(); c.arc(1, 0, 5.2, 0, 7); c.fill();
  if (a.kind === 'worker') { c.fillStyle = '#f5c518'; c.beginPath(); c.arc(1, 0, 5.8, 0, 7); c.fill(); c.strokeStyle = '#c99a07'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-4, 0); c.lineTo(6, 0); c.stroke(); c.fillStyle = '#e0b20f'; c.fillRect(5, -4, 2.5, 8); }
  else if (a.kind === 'guard') { c.fillStyle = '#1d3760'; c.beginPath(); c.arc(1, 0, 5.6, 0, 7); c.fill(); c.fillStyle = '#14294a'; rr(c, 4.5, -4.5, 4.5, 9, 2); c.fill(); c.fillStyle = '#f2c230'; c.fillRect(0, -1, 2, 2); }
  else if (a.kind === 'cook') { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 6.6, 0, 7); c.fill(); c.strokeStyle = '#d6d6d0'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.stroke(); }
  else if (a.kind === 'doctor') { c.fillStyle = '#2f8f8f'; c.beginPath(); c.arc(0, 0, 5.4, 0, 7); c.fill(); }
  else if (!a.bald) { c.fillStyle = a.hair; c.beginPath(); c.arc(1, 0, 5.3, Math.PI * (a.fem ? .4 : .55), Math.PI * (a.fem ? 1.6 : 1.45)); c.fill(); }
  if (a.fem) { c.fillStyle = a.hair; c.beginPath(); c.ellipse(-5.5, 0, 3.6, 2.6, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(-3.2, 0, 1.2, 0, 7); c.fill(); }
  c.restore();
}
function drawBubble(c, a) {
  if (a.doorWait && now - a.doorWait < 300) { const x = a.x + 10, y = a.y - (standView ? 38 : 22); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 6, y + 5); c.lineTo(x - 10, y + 12); c.lineTo(x - 1, y + 8); c.fill(); c.strokeStyle = '#b8860b'; c.fillStyle = '#d9a520'; c.lineWidth = 2; c.beginPath(); c.arc(x - 2.5, y, 3, 0, 7); c.stroke(); c.fillRect(x, y - 1, 6, 2); c.fillRect(x + 3.5, y + 1, 1.6, 2.5); return; }
  if (!a.bubble) return; const x = a.x + 10, y = a.y - (standView && !a.sleep ? 38 : 22);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 6, y + 5); c.lineTo(x - 10, y + 12); c.lineTo(x - 1, y + 8); c.fill();
  c.strokeStyle = '#333'; c.fillStyle = '#333'; c.lineWidth = 1.6;
  if (a.bubble === 'food') { c.beginPath(); c.moveTo(x - 3, y - 5); c.lineTo(x - 3, y + 5); c.moveTo(x - 5, y - 5); c.lineTo(x - 5, y - 1); c.moveTo(x - 1, y - 5); c.lineTo(x - 1, y - 1); c.moveTo(x + 3, y - 5); c.lineTo(x + 3, y + 5); c.stroke(); }
  else if (a.bubble === 'yard') { c.fillStyle = '#4cae4c'; c.beginPath(); c.arc(x, y - 2, 4.5, 0, 7); c.fill(); c.fillStyle = '#7a5a3a'; c.fillRect(x - 1, y + 1, 2, 5); }
  else if (a.bubble === 'shower') { c.fillStyle = '#3d8fd6'; c.beginPath(); c.moveTo(x, y - 7); c.bezierCurveTo(x + 1.5, y - 4, x + 5, y - 1, x + 5, y + 1.5); c.arc(x, y + 1.5, 5, 0, Math.PI); c.bezierCurveTo(x - 5, y - 1, x - 1.5, y - 4, x, y - 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - 2, y + 1.5, 1.3, 0, 7); c.fill(); }
  else if (a.bubble === 'sleep') { c.font = "700 11px 'IBM Plex Sans',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#3b4a7a'; c.fillText('Zz', x, y + 1); c.textAlign = 'start'; c.textBaseline = 'alphabetic'; }
  else if (a.bubble === 'toilet') { c.fillStyle = '#7d93a0'; c.fillRect(x - 3, y - 6, 6, 3); c.beginPath(); c.ellipse(x, y + 1, 4, 5, 0, 0, 7); c.fill(); }
  else if (a.bubble === 'ball') { c.fillStyle = '#e07b39'; c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); c.strokeStyle = '#7a3c12'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 5.5, y); c.lineTo(x + 5.5, y); c.moveTo(x, y - 5.5); c.lineTo(x, y + 5.5); c.stroke(); }
  else if (a.bubble === 'heart') { c.fillStyle = '#e5484d'; c.beginPath(); c.moveTo(x, y + 5); c.bezierCurveTo(x - 9, y - 2, x - 3, y - 8, x, y - 3); c.bezierCurveTo(x + 3, y - 8, x + 9, y - 2, x, y + 5); c.fill(); }
  else if (a.bubble === 'cross') { c.fillStyle = '#e5484d'; c.fillRect(x - 1.8, y - 6, 3.6, 12); c.fillRect(x - 6, y - 1.8, 12, 3.6); }
  else if (a.bubble === '!') { c.fillStyle = '#e5484d'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = "800 13px 'IBM Plex Sans',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', x, y + 1); c.textAlign = 'start'; c.textBaseline = 'alphabetic'; }
  else if (a.bubble === 'box') { c.fillStyle = '#9a7048'; c.fillRect(x - 5, y - 5, 10, 9); c.strokeStyle = '#6d4c2c'; c.strokeRect(x - 5, y - 5, 10, 9); }
  else { c.font = "700 13px 'IBM Plex Sans',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, y + 1); c.textAlign = 'start'; c.textBaseline = 'alphabetic'; }
}
function drawBusAt(c, x, y) {
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x + 4, y + 6, 170, 44);
  c.fillStyle = '#e9edf1'; rr(c, x, y, 170, 44, 8); c.fill(); c.fillStyle = '#2c4f8a'; c.fillRect(x, y + 30, 170, 6);
  c.fillStyle = '#5b7187'; for (let k = 0; k < 6; k++) { rr(c, x + 14 + k * 24, y + 6, 18, 12, 2); c.fill(); }
  c.fillStyle = '#3c4a57'; rr(c, x + 150, y + 4, 16, 36, 4); c.fill();
  c.fillStyle = '#1b1f23'; for (const wx of [x + 30, x + 130]) { c.fillRect(wx - 8, y - 3, 16, 5); c.fillRect(wx - 8, y + 42, 16, 5); }
}
function drawTruckAt(c, x, y, load) {
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x + 4, y + 6, 124, 40);
  c.fillStyle = '#c0392b'; rr(c, x + 90, y, 32, 40, 6); c.fill(); c.fillStyle = '#7fb3d5'; c.fillRect(x + 110, y + 6, 8, 28);
  c.fillStyle = '#5b636b'; c.fillRect(x, y, 88, 40);
  c.fillStyle = '#a8835b'; for (let k = 0; k < Math.min(8, load); k++) { const cx = x + 6 + (k % 4) * 20, cy = y + 6 + Math.floor(k / 4) * 16; c.fillRect(cx, cy, 16, 12); }
  c.strokeStyle = '#3a4046'; c.lineWidth = 1.5; c.strokeRect(x, y, 88, 40);
  c.fillStyle = '#1b1f23'; for (const wx of [x + 20, x + 104]) { c.fillRect(wx - 8, y - 3, 16, 5); c.fillRect(wx - 8, y + 38, 16, 5); }
}
function drawPallet(c, p) {
  const { x, y } = center(p.i);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 13, y - 9, 28, 22);
  c.fillStyle = '#b08a5a'; c.fillRect(x - 14, y - 11, 28, 22); c.fillStyle = '#8a6a44'; for (let k = 0; k < 4; k++) c.fillRect(x - 14, y - 11 + k * 7, 28, 2);
  const n = Math.ceil(p.u / 2.5);
  for (let k = 0; k < n; k++) { c.fillStyle = k % 2 ? '#a64b3a' : '#b85a44'; c.fillRect(x - 11 + (k % 2) * 11, y - 8 + Math.floor(k / 2) * 8, 10, 7); }
}
/* Toolbar thumbnails */
function thumb(fn) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.scale(2, 2); fn(g); return c.toDataURL(); }
