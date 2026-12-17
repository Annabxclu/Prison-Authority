/* ================= Standing view: people drawn upright (front / side / back) instead of from above ================= */
let standView = false; try { standView = localStorage.getItem('pa2_view') === 'stand'; } catch (e) {}
function setStandView(on) { standView = on; try { localStorage.setItem('pa2_view', on ? 'stand' : 'top'); } catch (e) {} }
const STAFF_COL = {
  guard: ['#2c4f8a', '#1d3760', '#1b2a44'], worker: ['#f2c230', '#c79a12', '#3b4a5a'], cook: ['#f4f4f2', '#c6c6c0', '#d9d9d2'],
  doctor: ['#7fc4d8', '#4a93a8', '#6aaec2'], teacher: ['#6b8e4e', '#4a6636', '#3a3f47'], psychologist: ['#7b68a6', '#58497d', '#3a3f47'],
  psychiatrist: ['#e8edf0', '#9aa4ac', '#4a525b'], visitor: ['#8a7a6a', '#5d5146', '#3e434a'], examiner: ['#2b2f36', '#1a1d22', '#22252b'] };
function drawStanding(c, a, now) {
  const uni = a.kind === 'inmate' && a.rec ? UNI[a.rec.cls] : null;
  const sc = uni ? [uni[0], uni[1], uni[0]] : STAFF_COL[a.kind] || [a.shirt || '#888', 'rgba(0,0,0,.35)', '#3e434a'];
  const [shirt, dark, pants] = sc;
  const fx = Math.cos(a.dir || 0), fy = Math.sin(a.dir || 0);
  const view = Math.abs(fx) > Math.abs(fy) * 1.1 ? 'side' : fy > 0 ? 'front' : 'back';
  const flip = view === 'side' && fx < 0 ? -1 : 1;
  const s = a.moving ? Math.sin(a.phase) : 0;
  const working = (a.kind === 'worker' && a.st === 'work') || (a.kind === 'cook' && a.st === 'cook') || a.working;
  const frisk = (a.kind === 'guard' && (a.st === 'search' || a.st === 'keys' || a.st === 'jailKeys' || a.st === 'shake')) || (a.kind === 'doctor' && a.st === 'treat') || a.teaching;
  const brawl = a.brawl && a.fight;
  c.save(); c.translate(a.x, a.y + 6); c.scale(flip, 1);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 0, 8, 3.5, 0, 0, 7); c.fill();
  if (a.seated) { c.translate(0, 5); }
  // legs + shoes
  const legSwing = view === 'side' ? s * 3.5 : 0, lift = view === 'side' ? 0 : s * 1.6;
  c.fillStyle = pants;
  if (a.seated) { if (view === 'side') { c.fillRect(-2, -10, 8, 3.6); c.fillRect(4, -10, 3.4, 8); c.fillStyle = '#26282b'; c.fillRect(3.5, -2.5, 5, 2); } else if (view === 'back') { c.fillRect(-5, -10, 4, 4); c.fillRect(1, -10, 4, 4); } }
  else if (view === 'side') { c.save(); c.translate(0, -9); c.rotate(s * .45); c.fillRect(-2, 0, 4, 9); c.restore(); c.save(); c.translate(0, -9); c.rotate(-s * .45); c.fillRect(-2, 0, 4, 9); c.restore(); }
  else { c.fillRect(-4.5, -9 - Math.max(0, lift), 4, 9); c.fillRect(0.5, -9 - Math.max(0, -lift), 4, 9); }
  c.fillStyle = '#26282b';
  if (a.seated) {}
  else if (view === 'side') { c.beginPath(); c.ellipse(Math.sin(s * .45) * -9 + 1.5, -0.8, 3, 1.6, 0, 0, 7); c.ellipse(Math.sin(-s * .45) * -9 + 1.5, -0.8, 3, 1.6, 0, 0, 7); c.fill(); }
  else { c.fillRect(-5, -1.5 - Math.max(0, lift), 5, 2.2); c.fillRect(0, -1.5 - Math.max(0, -lift), 5, 2.2); }
  // arms (behind body when facing away)
  const armSwing = brawl ? Math.sin(now / 70) * 5 : working ? Math.sin((a.work || now / 150)) * 3 : frisk ? Math.sin(now / 120) * 2 : -s * 3;
  const arm = (x, swing, front) => {
    c.save(); c.translate(x, -19);
    if (a.handsUp) c.rotate(Math.PI * (x < 0 ? .82 : -.82) * (view === 'side' ? 1 : 1));
    else if (front) c.rotate(-1.2 + swing * .1);
    else c.rotate(swing * .12);
    c.fillStyle = shirt; rr(c, -1.8, 0, 3.6, 8, 1.6); c.fill(); c.strokeStyle = dark; c.lineWidth = .8; c.stroke();
    c.fillStyle = a.skin; c.beginPath(); c.arc(0, 9, 1.8, 0, 7); c.fill(); c.restore();
  };
  const reach = brawl || working || frisk || a.hasTray || a.carry || a.seated;
  const cuf = cuffed(a);
  if (cuf) {}
  else if (view === 'side') arm(-1, -armSwing, false);
  else if (view === 'back') { arm(-7, armSwing, false); arm(7, -armSwing, false); }
  // body
  c.fillStyle = shirt; rr(c, -6, -21, 12, 13, 3.5); c.fill(); c.strokeStyle = dark; c.lineWidth = 1; c.stroke();
  if (uni) { c.fillStyle = dark; c.fillRect(-6, -10.5, 12, 1.6); }                   // jumpsuit belt line
  if (a.kind === 'guard' && view !== 'back') { c.fillStyle = '#f2c230'; c.fillRect(view === 'side' ? 1 : 1.5, -18, 2.4, 2.4); c.fillStyle = '#1b2a44'; c.fillRect(-6, -11, 12, 1.8); }
  if (a.kind === 'worker') { c.fillStyle = '#e6e9ec'; c.fillRect(-6, -15, 12, 1.4); }
  if (a.kind === 'cook' && view !== 'back') { c.fillStyle = '#e2e2dc'; rr(c, -4, -17, 8, 9, 1.5); c.fill(); }
  if (a.kind === 'teacher' && view !== 'back') { c.fillStyle = '#c0392b'; c.fillRect(-1, -20, 2, 7); }
  if (a.kind === 'examiner' && view !== 'back') { c.fillStyle = '#e9ecef'; c.beginPath(); c.moveTo(-2, -21); c.lineTo(0, -16); c.lineTo(2, -21); c.fill(); }
  if (uni && a.rec.cls === 'Insane') { c.strokeStyle = '#2d6a2b'; c.lineWidth = 1; c.beginPath(); c.moveTo(-6, -15); c.lineTo(6, -15); c.stroke(); }
  // front arms
  if (cuf) drawCuffsStand(c, view, shirt, dark, a.skin);
  else { if (view === 'front') { arm(-7, reach ? 0 : armSwing, reach); arm(7, reach ? 0 : -armSwing, reach); }
  if (view === 'side') arm(1, armSwing, reach); }
  // carried things
  if (a.hasTray) { c.fillStyle = '#c9d1d6'; c.fillRect(view === 'side' ? 3 : -6, -15, 11, 3); c.fillStyle = '#d9a441'; c.fillRect(view === 'side' ? 5 : -4, -17, 3, 2); c.fillStyle = '#7cb342'; c.fillRect(view === 'side' ? 9 : 1, -17, 3, 2); }
  if (a.carry && (a.kind === 'cook' || a.kind === 'worker') && !working) { c.fillStyle = a.kind === 'cook' ? '#c9d1d6' : a.carryCol || '#9a7048'; c.fillRect(view === 'side' ? 3 : -5, -20, 10, 9); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.strokeRect(view === 'side' ? 3 : -5, -20, 10, 9); }
  if (working && a.kind === 'worker') { c.save(); c.translate(view === 'side' ? 6 : 6, -14); c.rotate(-1 + Math.sin(a.work || 0) * .9); c.fillStyle = '#7a5a3a'; c.fillRect(0, -1, 8, 2); c.fillStyle = '#8f9aa5'; c.fillRect(7, -3, 3, 6); c.restore(); }
  // head
  const hy = -26;
  c.fillStyle = a.skin; c.beginPath(); c.arc(0, hy, 5.3, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = .8; c.stroke();
  const hat = { worker: 1, guard: 1, cook: 1, doctor: 1 }[a.kind];
  if (!hat && !a.bald) {
    c.fillStyle = a.hair; c.beginPath();
    if (view === 'back') c.arc(0, hy, 5.5, 0, 7);
    else if (view === 'side') { c.arc(-.8, hy - .6, 5.4, Math.PI * .55, Math.PI * 2.05); }
    else c.arc(0, hy - .8, 5.4, Math.PI * 1.02, Math.PI * 1.98);
    c.fill();
  }
  if (a.fem) { c.fillStyle = a.hair;   // longer hair
    if (view === 'back') { rr(c, -5.6, hy - 2, 11.2, 9.5, 3.5); c.fill(); }
    else if (view === 'side') { rr(c, -6, hy - 3, 5, 10, 2.5); c.fill(); }
    else { rr(c, -6.2, hy - 2, 2.6, 9, 1.3); c.fill(); rr(c, 3.6, hy - 2, 2.6, 9, 1.3); c.fill(); }
    if (!hat) { c.beginPath(); c.arc(0, hy - .8, 5.6, Math.PI * 1.02, Math.PI * 1.98); c.fill(); } }
  if (a.kind === 'guard') { c.fillStyle = '#1d3760'; c.beginPath(); c.arc(0, hy - 1.5, 5.6, Math.PI, 0); c.fill(); c.fillRect(-5.6, hy - 2, 11.2, 2); c.fillStyle = '#14294a'; if (view === 'side') c.fillRect(3, hy - 1, 5, 1.8); else if (view === 'front') c.fillRect(-5, hy - .5, 10, 1.6); c.fillStyle = '#f2c230'; if (view !== 'back') c.fillRect(view === 'side' ? 2 : -1, hy - 5, 2, 2); }
  if (a.kind === 'worker') { c.fillStyle = '#f5c518'; c.beginPath(); c.arc(0, hy - 1.2, 6, Math.PI, 0); c.fill(); c.fillRect(-6.8, hy - 1.6, 13.6, 1.8); }
  if (a.kind === 'cook') { c.fillStyle = '#ffffff'; rr(c, -4.5, hy - 12, 9, 8, 3); c.fill(); c.fillRect(-5, hy - 5, 10, 2.5); c.strokeStyle = '#d6d6d0'; c.lineWidth = .8; c.strokeRect(-5, hy - 5, 10, 2.5); }
  if (a.kind === 'doctor') { c.fillStyle = '#2f8f8f'; c.beginPath(); c.arc(0, hy - 1, 5.6, Math.PI, 0); c.fill(); }
  // face
  c.fillStyle = '#1e1e1e';
  if (view === 'front') { c.fillRect(-2.6, hy - .6, 1.4, 1.6); c.fillRect(1.2, hy - .6, 1.4, 1.6); c.fillStyle = 'rgba(120,50,40,.55)'; c.fillRect(-1.2, hy + 2.4, 2.4, .9); }
  else if (view === 'side') { c.fillRect(2.4, hy - .6, 1.4, 1.6); c.fillStyle = a.skin; c.beginPath(); c.arc(5.2, hy + .8, 1.1, 0, 7); c.fill(); }
  c.restore();
  if (a.sleep) return;
}
/* ---------- handcuffs: on new arrivals until searched, and whenever a guard is escorting an inmate ---------- */
function cuffed(a) {
  if (a.kind !== 'inmate' || a.handsUp || a.sleep || a.fight) return false;
  if (a.processed === false) return true;
  if (a.rec && a.rec.cls === 'Supermax' && a.path.length && a.home != null && !(homeRoom(a) || { tiles: [] }).tiles.includes(tileOf(a))) return true;   // supermax inmates are cuffed outside their cell
  if (a.intakeEscort || (a.escort && a.escort.walking) || a.execTrip || (a.appealTrip && a.task && a.task.kind === 'appeal')) return true;
  return false;
}
function drawCuffsTop(c, a) {   // in rotated top-down space: hands meet in front of the body
  const dark = a.rec ? UNI[a.rec.cls][1] : '#b85a10';
  c.fillStyle = dark; c.beginPath(); c.ellipse(4, -4.5, 4, 2.6, .5, 0, 7); c.ellipse(4, 4.5, 4, 2.6, -.5, 0, 7); c.fill();
  c.fillStyle = a.skin; c.beginPath(); c.arc(8, -1.6, 2, 0, 7); c.arc(8, 1.6, 2, 0, 7); c.fill();
  c.strokeStyle = '#d9dee3'; c.lineWidth = 1.3; c.beginPath(); c.arc(8.3, -1.8, 1.7, 0, 7); c.stroke(); c.beginPath(); c.arc(8.3, 1.8, 1.7, 0, 7); c.stroke();
  c.strokeStyle = '#9aa3ab'; c.lineWidth = 1; c.beginPath(); c.moveTo(8.3, -.2); c.lineTo(8.3, .2); c.stroke();
}
function drawCuffsStand(c, view, shirt, dark, skin) {   // arms bent with wrists together in front (or behind when seen from the back)
  if (view === 'back') { c.strokeStyle = '#d9dee3'; c.lineWidth = 1.4; c.beginPath(); c.arc(-1.6, -11.5, 1.7, 0, 7); c.stroke(); c.beginPath(); c.arc(1.6, -11.5, 1.7, 0, 7); c.stroke(); c.fillStyle = skin; c.beginPath(); c.arc(-1.6, -11.5, 1.2, 0, 7); c.arc(1.6, -11.5, 1.2, 0, 7); c.fill(); return; }
  const fx = view === 'side' ? 4 : 0;
  c.strokeStyle = shirt; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(view === 'side' ? 0 : -6.5, -19); c.lineTo(fx - 1.8, -12.5); c.moveTo(view === 'side' ? 1 : 6.5, -19); c.lineTo(fx + 1.8, -12.5); c.stroke(); c.lineCap = 'butt';
  c.fillStyle = skin; c.beginPath(); c.arc(fx - 1.8, -11.6, 1.7, 0, 7); c.arc(fx + 1.8, -11.6, 1.7, 0, 7); c.fill();
  c.strokeStyle = '#d9dee3'; c.lineWidth = 1.3; c.beginPath(); c.arc(fx - 1.8, -12.3, 1.8, 0, 7); c.stroke(); c.beginPath(); c.arc(fx + 1.8, -12.3, 1.8, 0, 7); c.stroke();
  c.strokeStyle = '#8f99a3'; c.lineWidth = 1; c.beginPath(); c.moveTo(fx - .2, -12.3); c.lineTo(fx + .2, -12.3); c.stroke();
}
/* ---------- sitting at canteen tables: stool, facing the table, tray on the table ---------- */
function seatAt(a) {
  const t = a.task; if (a.kind !== 'inmate' || !t || t.kind !== 'eat' || t.stage !== 'seat' || a.path.length || !a.hasTray) return null;
  const i = tileOf(a); if (t.tbFor !== i) { t.tbFor = i; t.tb = [i - 1, i + 1, i - COLS, i + COLS].find(n => S.objT[n] === OK.table && S.objS[n] === 2) ?? null; }
  if (t.tb == null) return null; const ct = center(t.tb), me = center(i);
  return { dx: Math.sign(ct.x - me.x), dy: Math.sign(ct.y - me.y), cx: ct.x, cy: ct.y, mx: me.x, my: me.y };
}
function drawTray(c, x, y) {
  c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, x - 6, y - 4, 13, 10, 2); c.fill();
  c.fillStyle = '#c9d1d6'; rr(c, x - 6.5, y - 5, 13, 10, 2); c.fill(); c.strokeStyle = '#9aa4ac'; c.lineWidth = .8; c.stroke();
  c.fillStyle = '#d9a441'; c.beginPath(); c.arc(x - 2.5, y - 1.5, 2.4, 0, 7); c.fill();
  c.fillStyle = '#7cb342'; c.fillRect(x + .5, y - 3, 4, 3); c.fillStyle = '#b5523b'; c.fillRect(x + .5, y + 1, 4, 2.4);
}
function drawSeated(c, a, now, st) {
  const ox = a.x, oy = a.y, od = a.dir, ht = a.hasTray, mv = a.moving;
  const sx = st.mx + st.dx * 4, sy = st.my + st.dy * 4;                    // person tucked up to the table
  // stool
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(sx, sy + (standView ? 7 : 2), 7.5, standView ? 3 : 7, 0, 0, 7); c.fill();
  c.fillStyle = '#4a5560'; c.beginPath(); c.ellipse(sx, sy + (standView ? 1 : 0), 6.5, standView ? 3.2 : 6.5, 0, 0, 7); c.fill();
  if (standView) { c.fillStyle = '#2f363d'; c.fillRect(sx - 1, sy + 1, 2, 6); }
  drawTray(c, st.cx - st.dx * 8, st.cy - st.dy * 8);
  a.x = sx; a.y = sy; a.dir = Math.atan2(st.dy, st.dx); a.hasTray = false; a.moving = false; a.seated = true; a._seat = true;
  drawPerson(c, a, now);
  a.x = ox; a.y = oy; a.dir = od; a.hasTray = ht; a.moving = mv; a.seated = false; a._seat = false;
  // sitting behind the table (seen from the front): the table top covers their lap
  if (standView && st.dy > 0) { c.fillStyle = '#8a6a4c'; rr(c, st.cx - 14, st.cy - 14, 28, 8, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(st.cx - 13, st.cy - 13, 26, 2); drawTray(c, st.cx, st.cy - 9); }
}
