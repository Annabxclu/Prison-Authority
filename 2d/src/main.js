/* ================= Game loop, title screen and menu ================= */
let speed = 1, lastT = performance.now(), frameN = 0, needSave = false, lastDay = 0, lastAutoSave = 0, lastTidy = 0;
function markDirty() { needSave = true; }
function setSpeed(v) { speed = v; document.querySelectorAll('#spd button').forEach(b => b.classList.toggle('on', +b.dataset.s === v)); }
function frame(t) {
  requestAnimationFrame(frame);
  const dt0 = Math.min(.05, (t - lastT) / 1000); lastT = t;
  if (!S || !$('#game').classList.contains('show')) return;
  const dt = document.hidden ? 0 : dt0 * speed; now += dt * 1000;
  if (dt > 0) {
    S.tmin += dt; /* 1x: one game minute per real second */ const day = Math.floor(S.tmin / 1440) + 1, h = Math.floor((S.tmin % 1440) / 60);
    if (day !== lastDay) { if (lastDay) newDay(day); lastDay = day; S.busDay = S.busDay || 0; }
    if (h >= (S.m.busHour ?? 8) && S.busDay !== day) { S.busDay = day; if (!(S.m.sandbox && !S.m.sandbox.autobus) && !S.m.intakeClosed) callBus(true); }
    if (S.m.sandbox && S.m.sandbox.instant && S.jobs.length && now > (window.__sbT || 0)) { window.__sbT = now + 700; testBuildAll(true); }
    const hourChanged = h !== lastHourSeen; if (hourChanged) { if (lastHourSeen >= 0) { onHour(h); checkGoals(); } lastHourSeen = h; }
    decideBudget = 10; if (now > doorScan) { scanDoors(); doorScan = now + 1200; }
    for (const w of workers) { updateWorker(w, dt); move(w, dt, 3.4); }
    if (S.tmin - lastTidy >= 10 || S.tmin < lastTidy) { lastTidy = S.tmin; tidyPunishments(); }
    for (const g of guards) { updateGuard(g, dt); move(g, dt, g.st === 'respond' ? 3.3 : 2.1); }
    for (const c of cooks) { updateCook(c, dt); move(c, dt, 2.6); }
    for (const d of doctors) { updateDoctor(d, dt); move(d, dt, 2.4); }
    for (const t of teachers.concat(psychologists, psychiatrists)) { updateTeacher(t, dt); move(t, dt, 2.3); }
    for (const p of inmates) { updateInmate(p, dt, hourChanged); move(p, dt, p.sleep || p.wait ? 0 : p.intakeEscort ? 1.9 : p.escape ? 2.7 : p.leaving ? 2.6 : 2.3); }
    updateVisits(dt); updateMorgue(dt); for (const v of visitors) move(v, dt, 2.2);
    updateDeliveries(dt); updateBus(dt); needSave = true;
  }
  for (let k = dust.length - 1; k >= 0; k--) { dust[k].life -= dt0 * 1.2; if (dust[k].life <= 0) dust.splice(k, 1); }
  if (followSel && selected && selected.x != null && (inmates.includes(selected) || agents().includes(selected))) lookAt(selected.x, selected.y); else if (followSel && selected && selected.x != null) followSel = false;
  edgeScroll(dt0 * 1000);
  render(now);
  if (frameN++ % 10 === 0) hud();
  if (needSave && t - lastAutoSave > 60000) { lastAutoSave = t; needSave = false; Store.save(); }
}
function hud() {
  const day = Math.floor(S.tmin / 1440) + 1, m = S.tmin % 1440;
  $('#money').textContent = S.m.sandbox ? 'Sandbox' : S.m.test ? 'Test mode' : fmt(S.money); $('#money').classList.toggle('neg', S.money < 0 && !S.m.test); $('#money').classList.toggle('test', !!S.m.test);
  $('#clock').innerHTML = `Day ${day} <b>${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}</b>`;
  const busy = workers.filter(w => w.st !== 'idle').length, pal = S.pallets.reduce((s, p) => s + p.u, 0);
  const moodAvg = inmates.length ? Math.round(inmates.reduce((s, p) => s + (p.mood || 60), 0) / inmates.length) : null;
  $('#counts').innerHTML = `<span style="color:${ACT_COL[actNow()]};filter:brightness(1.6)">${ACT_TXT[actNow()]}</span>${moodAvg != null ? `<span>Mood ${moodAvg}%</span>` : ''}<span>${S.jobs.length} jobs</span><span>${busy}/${workers.length} workers busy</span><span>${pal} materials</span><span>${inmates.length} inmates</span>${S.m.intakeClosed ? '<span style="color:#ffb0b0">Intake closed</span>' : ''}${S.m.day.incN ? `<span>${S.m.day.incN} incident${S.m.day.incN > 1 ? 's' : ''} today</span>` : ''}<span>${freeCells()} empty beds</span>${inmates.length ? `<span>Rating ${rating().g}</span>` : ''}`;
  if (selected) showInfo();
}

/* ---------- Starter building ---------- */
function starterBuilding() {
  const ox = Math.max(2, Math.floor(COLS / 2) - 16), oy = Math.max(2, BUILD_ROWS - 20);
  planFoundation({ x: ox, y: oy, w: 16, h: 14 });
  planWalls({ x: ox, y: oy + 5, w: 16, h: 1 }, 1);
  for (const x of [ox + 4, ox + 8, ox + 12]) planWalls({ x, y: oy, w: 1, h: 6 }, 1);
  for (const x of [ox + 2, ox + 6, ox + 10, ox + 14]) planDoor(I(x, oy + 5), 2);
  planDoor(I(ox + 7, oy + 13), 1);
  for (const [b, t] of [[ox + 1, ox + 3], [ox + 5, ox + 7], [ox + 9, ox + 11], [ox + 13, ox + 14]]) { planObj(I(b, oy + 1), OK.bed, 0); planObj(I(t, oy + 1), OK.toilet, 0); }
  for (const [x, y] of [[3, 8], [6, 8], [9, 8], [3, 10], [6, 10], [9, 10]]) planObj(I(ox + x, oy + y), OK.table, 0);
  for (const [a, b] of [[1, 3], [5, 7], [9, 11], [13, 14]]) paintZone({ x: ox + a, y: oy + 1, w: b - a + 1, h: 4 }, R.CELL);
  // kitchen beside the canteen, joined by a staff door
  // (a corridor row under the cells keeps every cell door clear of the kitchen)
  planWalls({ x: ox + 11, y: oy + 7, w: 4, h: 1 }, 1); planWalls({ x: ox + 11, y: oy + 7, w: 1, h: 6 }, 1); planDoor(I(ox + 11, oy + 10), 3);
  planObj(I(ox + 12, oy + 8), OK.sink, 0); planObj(I(ox + 13, oy + 8), OK.cooker, 0); planObj(I(ox + 14, oy + 8), OK.fridge, 0); planObj(I(ox + 10, oy + 12), OK.serving, 0);
  paintZone({ x: ox + 1, y: oy + 6, w: 14, h: 1 }, R.CANTEEN); paintZone({ x: ox + 1, y: oy + 7, w: 10, h: 6 }, R.CANTEEN); paintZone({ x: ox + 12, y: oy + 8, w: 3, h: 5 }, R.KITCHEN);
  planWalls({ x: ox + 19, y: oy, w: 12, h: 12 }, 2); planDoor(I(ox + 19, oy + 6), 4);
  paintZone({ x: ox + 20, y: oy + 1, w: 10, h: 10 }, R.YARD);
  for (let k = 0; k < 6; k++) { planObj(I(ox + 21 + k % 3 * 3, oy + 2 + Math.floor(k / 3) * 6), k < 3 ? OK.weights : OK.bench, 0); }
  planObj(I(ox + 29, oy + 5), OK.phone, 3);
  // admin block: classroom, office (parole board), staff room and two solitary rooms
  const ax = ox - 14, ay = oy;
  paintZone({ x: ax, y: BUILD_ROWS - 4, w: 7, h: 3 }, R.DELIVERIES);
  planFoundation({ x: ax, y: ay, w: 12, h: 11 });
  planWalls({ x: ax + 6, y: ay, w: 1, h: 11 }, 1); planWalls({ x: ax, y: ay + 7, w: 12, h: 1 }, 1); planWalls({ x: ax + 9, y: ay + 7, w: 1, h: 4 }, 1);
  planDoor(I(ax, ay + 3), 1); planDoor(I(ax, ay + 9), 3); planDoor(I(ax + 11, ay + 3), 3); planDoor(I(ax + 7, ay + 7), 2); planDoor(I(ax + 10, ay + 7), 2);
  planObj(I(ax + 3, ay + 1), OK.desk, 0); for (const [x, y] of [[1, 3], [3, 3], [5, 3], [1, 5], [3, 5], [5, 5]]) planObj(I(ax + x, ay + y), OK.chair, 0);
  paintZone({ x: ax + 1, y: ay + 1, w: 5, h: 6 }, R.CLASSROOM);
  planObj(I(ax + 2, ay + 8), OK.desk, 0); planObj(I(ax + 4, ay + 8), OK.filing, 0); paintZone({ x: ax + 1, y: ay + 8, w: 5, h: 2 }, R.OFFICE);
  planObj(I(ax + 8, ay + 2), OK.chair, 0); planObj(I(ax + 9, ay + 2), OK.chair, 0); planObj(I(ax + 10, ay + 5), OK.plant, 0); paintZone({ x: ax + 7, y: ay + 1, w: 4, h: 6 }, R.STAFFROOM);
  paintZone({ x: ax + 7, y: ay + 8, w: 2, h: 2 }, R.SOLITARY); paintZone({ x: ax + 10, y: ay + 8, w: 1, h: 2 }, R.SOLITARY);
  // reception: new arrivals are searched here before going to their cells
  const rx = ox + 4, ry = oy + 15;
  planFoundation({ x: rx, y: ry, w: 12, h: 5 }); planDoor(I(rx + 3, ry), 1);
  planWalls({ x: rx + 6, y: ry, w: 1, h: 5 }, 1); planDoor(I(rx + 6, ry + 2), 1);
  for (const x of [8, 9, 10]) planObj(I(rx + x, ry + 1), OK.shower, 0); paintZone({ x: rx + 7, y: ry + 1, w: 4, h: 3 }, R.SHOWERS);
  // perimeter fence: inmates can't reach the road; staff use the staff gates
  planDoor(I(rx + 3, ry + 4), 3);
  planWalls({ x: ax - 2, y: oy - 2, w: ox + 35 - ax, h: BUILD_ROWS - oy + 2 }, 2); planDoor(I(ax + 3, BUILD_ROWS - 1), 5); planDoor(I(ox + 28, BUILD_ROWS - 1), 5);
  planObj(I(rx + 1, ry + 1), OK.desk, 0); planObj(I(rx + 1, ry + 2), OK.chair, 2); planObj(I(rx + 5, ry + 1), OK.bench, 1); planObj(I(rx + 5, ry + 3), OK.bench, 1);
  paintZone({ x: rx + 1, y: ry + 1, w: 5, h: 3 }, R.RECEPTION);
  return { x: (ox + 15) * T, y: (oy + 9) * T };
}

/* ---------- Title screen ---------- */
let SLOTS = null;
let UI_NG = { name: 'Stonegate Prison', pop: 'm', size: 'Small', money: 150000, starter: true, test: false, sandbox: false };
async function showTitle() {
  $('#game').classList.remove('show'); $('#title').classList.add('show'); renderTitle();
  try { SLOTS = await Store.list(); } catch (e) { SLOTS = []; toastFn('Could not load saves: ' + fbErr(e)); }
  renderTitle();
}
function renderTitle() {
  const g = UI_NG; const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-ng="${k}" data-v="${v}" class="${String(g[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  let acct = '';
  if (Store.mode !== 'cloud' && FB.ok) acct = FB.user ? `<div class="card"><div class="spread"><div><b>Signed in</b> <span class="mut">${esc(FB.user.email || 'Google user')}</span></div><button class="btn" data-acct="out">Sign out</button></div></div>`
    : `<div class="card"><h3>Account</h3><p class="mut small">Sign in to keep your prisons online and play on any device.</p><div class="row"><input id="fbEmail" type="email" placeholder="Email" autocomplete="email" value="${esc(UI_NG.email || '')}"><input id="fbPass" type="password" placeholder="Password" autocomplete="current-password"></div><div class="row" style="margin-top:8px"><button class="btn pri" data-acct="in">Sign in</button><button class="btn" data-acct="up">Create account</button><button class="btn" data-acct="google">Google</button></div>${UI_NG.msg ? `<p class="small ${UI_NG.msg[0]}">${esc(UI_NG.msg[1])}</p>` : ''}</div>`;
  $('#titleBody').innerHTML = `${acct}
    <div class="card"><h3>Your prisons</h3>${SLOTS == null ? '<p class="mut">Loading…</p>' : SLOTS.length ? SLOTS.map(s => `<div class="slot"><div><b>${esc(s.name)}</b><div class="mut small">Day ${s.day} · ${s.inmates} inmates · ${fmt(s.money)} · ${esc(s.size)} · ${new Date(s.updated).toLocaleString()}</div></div><div class="row"><button class="btn pri" data-load="${esc(s.slot)}">Continue</button><button class="btn danger" data-del="${esc(s.slot)}">Delete</button></div></div>`).join('') : '<p class="mut">No prisons yet.</p>'}<p class="mut small">${Store.describe()}.</p></div>
    <div class="card"><h3>New prison</h3>
      <label class="f">Name</label><input id="ngName" type="text" maxlength="40" value="${esc(g.name)}">
      <label class="f">Prison for</label>${seg('pop', [['m', 'Men'], ['f', 'Women']])}
      <label class="f">Site size</label>${seg('size', [['Small', 'Small 72×49'], ['Large', 'Large 110×77']])}
      <label class="f">Starting money</label>${seg('money', [[80000, '$80k'], [150000, '$150k'], [500000, '$500k']])}
      <label class="chk"><input type="checkbox" id="ngStarter" ${g.starter ? 'checked' : ''}> Start with a planned prison (4 cells, canteen, kitchen, reception, showers, yard, classroom, office, solitary and a perimeter fence) so workers begin straight away</label>
      <label class="chk"><input type="checkbox" id="ngSandbox" ${g.sandbox ? 'checked' : ''}> Sandbox mode — unlimited money, instant building, and switches for incidents, illness, escapes and more</label>
      <label class="chk"><input type="checkbox" id="ngTest" ${g.test ? 'checked' : ''}> Test mode — free building and hiring, plus test tools in the menu</label>
      <button class="btn pri big" data-ng-go="1">Create prison</button></div>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-ng],[data-ng-go],[data-load],[data-del],[data-acct]'); if (!b) return;
  if (b.dataset.ng) { UI_NG[b.dataset.ng] = b.dataset.ng === 'money' ? +b.dataset.v : b.dataset.v; UI_NG.name = $('#ngName').value; renderTitle(); }
  if (b.dataset.ngGo) { UI_NG.name = ($('#ngName').value || 'New Prison').trim().slice(0, 40); UI_NG.starter = $('#ngStarter').checked; UI_NG.test = $('#ngTest').checked; UI_NG.sandbox = $('#ngSandbox').checked; newGame(); }
  if (b.dataset.load) { b.disabled = true; b.textContent = 'Loading…'; try { await Store.load(b.dataset.load); enterGame(); } catch (err) { toastFn('Could not load: ' + fbErr(err)); renderTitle(); } }
  if (b.dataset.del) { if (b.dataset.sure) { await Store.del(b.dataset.del); showTitle(); } else { b.dataset.sure = 1; b.textContent = 'Tap again to delete'; } }
  if (b.dataset.acct) {
    const em = ($('#fbEmail') || {}).value || '', pw = ($('#fbPass') || {}).value || ''; UI_NG.email = em;
    const run = async fn => { UI_NG.msg = ['mut', 'Working…']; renderTitle(); try { await fn(); UI_NG.msg = null; } catch (err) { UI_NG.msg = ['bad', fbErr(err)]; } renderTitle(); };
    if (b.dataset.acct === 'in') run(() => FB.F.signInWithEmailAndPassword(FB.auth, em.trim(), pw));
    if (b.dataset.acct === 'up') run(() => FB.F.createUserWithEmailAndPassword(FB.auth, em.trim(), pw));
    if (b.dataset.acct === 'google') run(() => FB.F.signInWithPopup(FB.auth, new FB.F.GoogleAuthProvider()));
    if (b.dataset.acct === 'out') run(() => FB.F.signOut(FB.auth));
  }
});
function newGame() {
  newWorld({ name: UI_NG.name, size: UI_NG.size, money: UI_NG.money, test: UI_NG.test || UI_NG.sandbox });
  if (UI_NG.sandbox) S.m.sandbox = defaultSandbox();
  S.m.pop = UI_NG.pop === 'f' ? 'f' : 'm';
  loadPeople({}); recomputeRooms(); resetChunks();
  let focus = { x: WW / 2, y: (BUILD_ROWS - 12) * T };
  if (UI_NG.starter) focus = starterBuilding();
  undoStack.length = 0; enterGame(focus); Store.save();
}
function enterGame(focus) {
  $('#title').classList.remove('show'); $('#game').classList.add('show');
  recomputeRooms(); resetChunks(); lastDay = Math.floor(S.tmin / 1440) + 1; selected = null; showInfo();
  resize(); const v = view();
  cam.s = Math.max(fitS, Math.min(1.2, v.w / (v.w < 700 ? 12 : 20) / T));
  if (!focus) { const built = []; for (let i = 0; i < N; i += 7) if (S.floorS[i]) built.push(i); focus = built.length ? center(built[Math.floor(built.length / 2)]) : { x: WW / 2, y: (BUILD_ROWS - 10) * T }; }
  lookAt(focus.x, focus.y); tool = 'look'; pickMove = null; followSel = false; renderBar(); setSpeed(1); hud();
  alertsSeen = S.m.alerts && S.m.alerts.length ? S.m.alerts[0].t : S.tmin; updateBell(); updateGoalPill(); setTimeout(() => { try { const mp = JSON.parse(localStorage.getItem('pa2_minipos') || 'null'); if (mp) applyMiniPos(mp); } catch (e) {} }, 50);
  miniOn = false; $('#mini').classList.remove('show'); miniDirty = true;
}

/* ---------- In-game menu ---------- */
function openMenu() {
  openSheet(`<h2>${esc(S.name)}</h2><p class="mut small">${Store.describe()}.</p>
    <div class="col"><button class="btn pri" data-menu="fit">Screen fit — raise the toolbar</button><button class="btn" data-menu="view">People: ${standView ? 'standing view (tap for top view)' : 'top view (tap for standing view)'}</button>${S.m.sandbox ? '<button class="btn pri" data-menu="sandbox">Sandbox settings</button>' : ''}${S.m.test ? '<button class="btn' + (S.m.sandbox ? '' : ' pri') + '" data-menu="test">Test tools</button>' : ''}<button class="btn" data-menu="goals">Goals and rating</button><button class="btn" data-menu="expand">Expand the map</button><button class="btn" data-menu="alerts">Alerts</button><button class="btn" data-menu="save">Save now</button><button class="btn" data-menu="savecopy">Save a copy (extra save slot)</button><button class="btn" data-menu="help">How to play</button><button class="btn" data-menu="exit">Save & exit to title</button></div>`);
}
async function menuAction(a) {
  if (a === 'savecopy') return openSaveCopy();
  if (a === 'docopy') { const nm = (($('#copyName') || {}).value || '').trim() || `${S.name} (Day ${Math.floor(S.tmin / 1440) + 1})`; if (Store.mode === 'none') { toastFn('Saving is unavailable here'); return; } await Store.save(); const oid = S.id, onm = S.name; S.id = uid(); S.name = nm.slice(0, 40); try { await Store.save(); toastFn(`Saved a copy called "${S.name}" — open it from the prison list on the title screen`); } catch (e) { toastFn('Could not save the copy: ' + fbErr(e)); } S.id = oid; S.name = onm; closeSheet(); return; }
  if (a === 'save') { await Store.save(); toastFn(Store.mode === 'none' ? 'Saving is unavailable here' : 'Saved'); }
  if (a === 'expand') return openExpand();
  if (a === 'fit') return openFit();
  if (a === 'view') { setStandView(!standView); toastFn(standView ? 'People now shown standing up' : 'People now shown from above'); return openMenu(); }
  if (a && a.startsWith('lift:')) { setLift(a.slice(5) === '0' ? 0 : liftNow() + +a.slice(5)); return openFit(); }
  if (a === 'test') openTest(); if (a === 'sandbox') openSandbox(); if (a === 'goals') openGoals(); if (a === 'alerts') openAlerts();
  if (a === 'mini') { miniOn = !miniOn; $('#mini').classList.toggle('show', miniOn); miniDirty = true; closeSheet(); }
  if (a && a.startsWith('minipos:')) { setMiniPos(a.slice(8)); miniOn = true; $('#mini').classList.add('show'); miniDirty = true; closeSheet(); }
  if (a === 'exit') { closeSheet(); await Store.save(); showTitle(); }
  if (a === 'help') openSheet(`<h2>How to play</h2><ol class="help">
    <li><b>Building</b> lays a concrete floor with brick walls round it. Use <b>Walls</b> inside to split it into rooms.</li>
    <li><b>Doors</b> go into walls. Jail doors suit cells; staff doors keep inmates out; gates go in fences.</li>
    <li><b>Objects</b> furnish rooms. Use ↻ Turn (or R) to rotate before placing.</li>
    <li><b>Rooms</b> marks what a space is for. Its label turns green when it has everything it needs.</li>
    <li>Everything starts as a blue blueprint. A delivery truck brings pallets of materials; construction workers carry them over and build piece by piece.</li>
    <li>Build a <b>Reception</b> (desk, chair and a bench). When cells are finished, press <b>Bus</b> (or wait for 08:00): new arrivals go to reception, a guard searches them, then they walk to their cells. Each inmate brings ${fmt(FUNDING)} a day.</li>
    <li><b>Regime</b> sets what inmates do each hour. <b>Report</b> shows their needs and what's missing. Cooks make meals in the kitchen and serve them at the serving table; guards lock cell doors at night and unlock them in the morning; doctors treat the sick in the infirmary; families visit in visitation rooms.</li>
    <li><b>Classes</b>: inmates arrive as minimum, medium or maximum security, protective custody, death row or criminally insane — each in its own uniform colour. Tap a cell to choose who can live there. <b>Policy</b> sets which classes arrive, the punishment for each incident, and cell searches.</li>
    <li><b>Incidents</b>: unhappy inmates argue, fight, damage property or try to escape. Guards run to break it up; your discipline policy then applies (solitary, cell lockdown, no yard, no visits…). A perimeter fence stops escapes.</li>
    <li><b>Programs</b>: inmates pick a program themselves. During Programs hours, teachers, psychologists and psychiatrists run classes in the classroom (or workshop for vocational training). Certificates improve behaviour and parole chances.</li>
    <li><b>Parole</b>: the board meets at 10:00 in an Office. Death row inmates go through appeals — you can fund a legal team or support clemency. <b>Report</b> shows incidents, parole, money and who has left.</li>
    <li><b>Goals</b> earn grants, and the <b>rating</b> (A–F) sums up mood, safety, facilities and rehabilitation. The bell keeps every alert — tap one, or tap a pop-up, to jump to that person. In an inmate's details you can <b>Follow</b> them or <b>Move / swap</b> their cell.</li>
    <li><b>Bubbles</b> over an inmate show what they want most: fork and knife = hungry, water drop = needs a shower, Zz = tired, toilet = needs the toilet, tree or ball = wants recreation, heart = misses family, red cross = sick or hurt, red ! = trouble (fight, incident), ? = can't find what they need. Tap them for details.</li>
    <li>Pinch, scroll or use two fingers to move and zoom. In Look mode, drag with one finger. Tap people and rooms for details.</li></ol>
    <p class="mut small">Version: __BUILD__</p>
    <p class="mut small">Building, prison life and running the prison — all in one.</p>`);
}

/* ---------- Boot ---------- */
(async function boot() {
  cv = $('#cv'); ctx = cv.getContext('2d'); mini = $('#mini'); mctx = mini.getContext('2d');
  makeIcons(); bindDock(); bindInput();
  new ResizeObserver(() => { if (S) resize(); }).observe(cv);
  $('#spd').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setSpeed(+b.dataset.s); });
  $('#menuBtn').onclick = openMenu; $('#undoBtn').onclick = () => { undo(); markDirty(); };
  initMiniDrag();
  mini.addEventListener('click', e => { if (miniDragged) { miniDragged = false; return; } const r = mini.getBoundingClientRect(); lookAt((e.clientX - r.left) / r.width * WW, (e.clientY - r.top) / r.height * WH); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S && $('#game').classList.contains('show')) Store.save(); });
  window.addEventListener('pagehide', () => { if (S && $('#game').classList.contains('show')) Store.save(); });
  requestAnimationFrame(frame);
  $('#titleBody').innerHTML = '<p class="mut">Connecting…</p>'; $('#title').classList.add('show');
  await Store.init(); showTitle();
})();
window.__pa = { expandMap, lookAt, OK, cctvMonitored, validRooms, camReset() { camAt = 0; }, setStandView, jailReq, jailOpen, get bodies() { return bodyList(); }, get examiner() { return examiner; }, get visitors() { return visitors; }, get COLS() { return COLS; }, get ROWS() { return ROWS; }, planFloor, paintZone, setTplRot: r => { tplRot = r; }, TEMPLATES, tplAt, placeTemplate, planObj, OK, get servings() { return S.servings; }, toScreen: (x, y) => { const r = cv.getBoundingClientRect(); return { x: r.left + cam.x + x * cam.s, y: r.top + cam.y + y * cam.s }; }, get m() { return S.m; }, get sessions() { return sessions; }, get teachers() { return teachers; }, testSpawn, testIncident, testSkip, testBuildAll, startShakedown, holdHearings, startSessions, punish, ROOMS, actNow, standTiles, astar, tileOf, blocked, get cooks() { return cooks; }, get guards() { return guards; }, get doctors() { return doctors; }, get visitors() { return visitors; }, get S() { return S; }, get workers() { return workers; }, get inmates() { return inmates; }, get rooms() { return rooms; }, set speed(v) { setSpeed(v); }, callBus: () => callBus(false), hire, undo, serialize };

function openSaveCopy() {
  const d = Math.floor(S.tmin / 1440) + 1;
  openSheet(`<h2>Save a copy</h2><p class="mut small">Makes a separate save of this prison as it is right now. You keep playing this one; the copy stays as it is and shows in the prison list on the title screen, so you can go back to it any time. Make as many copies as you like.</p>
    <label class="small mut" for="copyName">Name for the copy</label>
    <input id="copyName" class="bussel" style="width:100%;margin:6px 0 12px" maxlength="40" value="${esc(S.name)} (Day ${d})">
    <button class="btn pri" data-menu="docopy">Save copy</button>`);
}
