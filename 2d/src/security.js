/* ================= Security: metal detectors, CCTV cameras and the security room ================= */
const METAL = /knife|phone|lighter|lock pick/;
let camCover = new Uint8Array(0), camAt = 0, cctvLive = false;
function cctvMonitored() { return validRooms(R.SECURITY).some(r => objTiles([r], 'monitor').length && guards.some(g => !g.hurt && r.tiles.includes(tileOf(g)))); }
function refreshCams() {
  if (now - camAt < 2000 && camCover.length === N) return; camAt = now;
  camCover = new Uint8Array(N); const R5 = 5;
  for (let i = 0; i < N; i++) if (S.objT[i] === OK.camera && S.objS[i] === 2) {
    const cx = i % COLS, cy = (i - cx) / COLS;
    for (let y = cy - R5; y <= cy + R5; y++) for (let x = cx - R5; x <= cx + R5; x++) if (inb(x, y) && (x - cx) ** 2 + (y - cy) ** 2 <= R5 * R5 + 1) camCover[y * COLS + x] = 1;
  }
  cctvLive = cctvMonitored();
}
const onCamera = p => { refreshCams(); return cctvLive && camCover[tileOf(p)] === 1; };
// walking through a metal detector
let detFlash = [];
function detectorCheck(a) {
  if (a.kind !== 'inmate' || !a.rec) return; const i = tileOf(a); if (a._lt === i) return; a._lt = i;
  if (S.objT[i] !== OK.detector || S.objS[i] !== 2) return;
  const item = a.rec.hidden, hit = !!item && METAL.test(item);
  detFlash.push({ i, t: now, hit });
  if (!hit) return;
  a.rec.hidden = null; S.stats.contraband = (S.stats.contraband || 0) + 1;
  logIncident('Contraband', a, [], `set off a metal detector — ${item} confiscated`);
  toastFn(`Metal detector: ${item} found on ${a.name}`);
}
// hourly: guards watching the monitors spot hidden items on camera
function cctvHourly() {
  refreshCams(); if (!cctvLive) return;
  for (const p of inmates) if (p.rec && p.rec.hidden && camCover[tileOf(p)] && Math.random() < .06) {
    const item = p.rec.hidden; p.rec.hidden = null; S.stats.contraband = (S.stats.contraband || 0) + 1;
    logIncident('Contraband', p, [], `was seen on CCTV with ${item} — confiscated`);
  }
}
function drawSecurityFx(c) {
  detFlash = detFlash.filter(f => now - f.t < 900);
  for (const f of detFlash) { const x = (f.i % COLS) * T, y = Math.floor(f.i / COLS) * T, k = 1 - (now - f.t) / 900; c.fillStyle = f.hit ? `rgba(229,72,77,${.45 * k})` : `rgba(90,200,120,${.3 * k})`; c.fillRect(x, y, T, T); }
  if (tool === 'obj' || (selected && selected.zone === R.SECURITY)) {
    refreshCams(); c.fillStyle = cctvLive ? 'rgba(80,160,255,.10)' : 'rgba(200,200,200,.08)'; c.strokeStyle = cctvLive ? 'rgba(80,160,255,.45)' : 'rgba(200,200,200,.35)'; c.lineWidth = 1;
    for (let i = 0; i < N; i++) if (S.objT[i] === OK.camera && S.objS[i] === 2) { const cc = center(i); c.beginPath(); c.arc(cc.x, cc.y, 5.5 * T, 0, 7); c.fill(); c.stroke(); }
  }
}
