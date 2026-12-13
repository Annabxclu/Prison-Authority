/* ================= Inmate jobs: work shifts in the kitchen, laundry, workshop and as cleaners ================= */
const JOBS = {
  'Kitchen helper': { room: 4, obj: ['cooker', 'sink', 'fridge'], per: 1, minBeh: 50, elig: ['Minimum', 'Medium'], d: 'Help the cooks: meals are cooked faster and each batch makes more trays.', col: '#e06c6c' },
  'Laundry worker': { room: 7, obj: ['washer'], per: 1, minBeh: 35, elig: ['Minimum', 'Medium', 'Protective'], d: 'Clean clothes and bedding: everyone\'s hygiene drops more slowly the next day.', col: '#9fb8ff' },
  'Workshop worker': { room: 8, obj: ['workbench'], per: 1, minBeh: 45, elig: ['Minimum', 'Medium'], d: 'Make goods to sell: earns the prison about $30 for every hour worked.', col: '#c9a46a' },
  'Cleaner': { room: 0, minBeh: 30, elig: ['Minimum', 'Medium', 'Maximum', 'Protective'], d: 'Keep the canteen, showers and common areas clean: inmates are calmer and start fewer incidents.', col: '#7bd07f' }
};
const JOB_NAMES = Object.keys(JOBS);
const jobOpen = j => !S.m.jobsClosed || !S.m.jobsClosed[j];
function jobSpots(j) {
  const J = JOBS[j];
  if (!J.room) { const n = inmates.filter(p => housed(p) && p.home != null).length; return validRooms(R.CANTEEN).length ? Math.max(1, Math.ceil(n / 10)) : 0; }
  let n = 0; for (const r of validRooms(J.room)) n += J.obj.reduce((s, k) => s + objTiles([r], k).length, 0) * J.per;
  return J.room === 4 ? Math.min(n, validRooms(4).length * 2) : n;
}
const jobWorkers = j => inmates.filter(p => p.rec && p.rec.job === j && !p.leaving);
function jobEligible(p, j) { const J = JOBS[j], r = p.rec; return housed(p) && p.home != null && J.elig.includes(r.cls) && (!J.room || validRooms(J.room).some(x => roomForCls(x, r.cls))) && r.beh >= J.minBeh && !p.sol && !(r.pun || []).some(x => x.until > S.tmin && (x.s === 'Solitary' || x.s === 'Cell lockdown')); }
function fillJobs() {
  for (const j of JOB_NAMES) {
    if (!jobOpen(j)) { jobWorkers(j).forEach(p => leaveJob(p, 'The job was closed')); continue; }
    let spare = jobSpots(j) - jobWorkers(j).length;
    if (spare < 0) jobWorkers(j).slice(spare).forEach(p => leaveJob(p, 'Not enough work stations'));
    if (spare <= 0) continue;
    const cand = inmates.filter(p => p.rec && !p.rec.job && jobEligible(p, j) && curDay() >= (p.rec.jobRetry || 0)).sort((a, b) => (b.rec.traits.includes('Hardworking') - a.rec.traits.includes('Hardworking')) || b.rec.beh - a.rec.beh);
    for (const p of cand) {
      if (spare <= 0) break;
      if (Math.random() < (p.rec.traits.includes('Rebellious') ? .5 : .15)) { p.rec.jobRetry = curDay() + 1; continue; } // some turn the job down
      p.rec.job = j; p.rec.jobH = p.rec.jobH || 0; hist(p, `Took a job as a ${j.toLowerCase()}.`); spare--;
    }
  }
}
function leaveJob(p, why) { if (!p.rec || !p.rec.job) return; hist(p, `Left the ${p.rec.job.toLowerCase()} job${why ? ' — ' + why.toLowerCase() : ''}.`); p.rec.job = null; p.rec.jobRetry = curDay() + 2; if (p.task && p.task.kind === 'work') p.redo = true; }
function workTask(p) {
  const j = p.rec.job, J = JOBS[j];
  if (!J.room) {
    const rs = rooms4(R.CANTEEN).concat(rooms4(R.SHOWERS), rooms4(R.COMMON), rooms4(R.RECEPTION)); const t = rs.length ? randFree(pick(rs).tiles) : null;
    if (t == null) return free(p);
    return workGo(p, { kind: 'work', tile: t, label: 'Working: cleaning', dur: 25, jitter: true });
  }
  const all = validRooms(J.room), rs = all.filter(r => roomForCls(r, p.rec.cls)); if (!rs.length) { if (all.length) leaveJob(p, 'No workplace in their security area'); return free(p); }
  const objs = rs.flatMap(r => J.obj.flatMap(k => objTiles([r], k)));
  const spots = objs.flatMap(o => nbrs(o).filter(n => rs.some(r => r.tiles.includes(n)) && !blocked(n, 'staff') && !taken(n, p)));
  if (!spots.length) return free(p);
  // try the reachable spots first; inmates go by staff routes into kitchens
  const order = spots.sort(() => Math.random() - .5).slice(0, 4);
  for (const s of order) { const t = { kind: 'work', tile: s, label: `Working: ${j.toLowerCase()}`, dur: 30, who: J.room === 4 ? 'staff' : undefined }; if (reachWork(p, t)) return workGo(p, t); }
  return workFail(p);
}
function updateWork(p, gm) {
  const j = p.rec.job; if (!j) { p.redo = true; return; }
  const t = p.task; p.rec.jobH = (p.rec.jobH || 0) + gm / 60; p.n.rec = Math.min(100, p.n.rec + .05 * gm);
  const w = S.m.work || (S.m.work = {}); w[j] = (w[j] || 0) + gm / 60;
  if (j === 'Workshop worker') S.m.shopPending = (S.m.shopPending || 0) + gm / 60 * 30;
  if (j === 'Cleaner' && !p.path.length && Math.random() < gm * .05) { const r = roomAt(tileOf(p)); const n = r ? randFree(r.tiles) : null; if (n != null) goTo(p, n, true); }
  p.working = true; p.status = `Working: ${j.toLowerCase()} (${p.rec.jobH.toFixed(1)} h total)`;
  if ((t.left -= gm) <= 0) { p.working = false; p.redo = true; }
}
// effects
const kitchenHelpersNow = () => inmates.filter(p => p.rec && p.rec.job === 'Kitchen helper' && p.task && p.task.kind === 'work' && p.task.phase === 'use').length;
function jobsHourly() {
  if (S.m.shopPending >= 1) { const v = Math.floor(S.m.shopPending); money(v, 'Workshop sales'); S.m.shopPending -= v; }
  fillJobs();
}
function jobsDaily() {
  const w = S.m.work || {}, n = Math.max(1, inmates.filter(p => housed(p)).length);
  S.m.laundry = Math.min(1, (w['Laundry worker'] || 0) / (n * .25));
  S.m.clean = Math.min(1, (w['Cleaner'] || 0) / (n * .2));
  S.m.workHist = Object.assign({}, w); S.m.work = {};
}
const hygieneMul = () => 1 - .35 * ((S.m && S.m.laundry) || 0);
const calmMul = () => 1 - .3 * ((S.m && S.m.clean) || 0);

/* ---------- Jobs & programs screen ---------- */
let jtab = 'jobs';
function openJobs() {
  let body = '';
  if (jtab === 'jobs') {
    const workHours = CLS.some(c => regimeOf(c).includes('Work'));
    body = `${workHours ? '' : '<div class="warn">No class has Work hours in its regime yet — add some in Regime so jobs run.</div>'}<p class="mut small">Inmates pick up jobs themselves when spots are open. Work happens during Work hours in the regime. Jobs raise behaviour and help at parole; inmates lose their job after a serious incident.</p>` +
      JOB_NAMES.map(j => {
        const J = JOBS[j], spots = jobSpots(j), ws = jobWorkers(j), open = jobOpen(j), elig = inmates.filter(p => !p.rec?.job && jobEligible(p, j)).length;
        const where = J.room ? `${ROOMS[J.room].n} (${J.obj.map(k => OBJ[OK[k]].n.toLowerCase()).join(' / ')})` : 'Canteen, showers and common areas';
        return `<div class="jcard"><div class="spread"><div><b style="color:${J.col}">${j}</b> <span class="mut small">${ws.length}/${spots} filled</span></div><button class="chip ${open ? 'on' : ''}" data-jopen="${j}">${open ? 'Open' : 'Closed'}</button></div>
          <div class="gbar"><i style="width:${spots ? Math.min(100, ws.length / spots * 100) : 0}%;background:${J.col}"></i></div>
          <div class="small">${esc(J.d)}</div>
          <div class="mut small">Where: ${where}${spots ? '' : ' — <span class="bad">build one to create spots</span>'} · For ${J.elig.map(c => CLS_S[c]).join(', ')} · behaviour ${J.minBeh}+ · ${elig} more could apply · ${((S.m.workHist || {})[j] || 0).toFixed(0)} h worked yesterday</div>
          ${ws.length ? `<div class="chips">${ws.map(p => `<button class="chip" data-goto="${esc(p.rec.id)}">${tag(p.rec.cls)} ${esc(p.name)}</button><button class="chip bad" data-jfire="${esc(p.rec.id)}" aria-label="Remove ${esc(p.name)} from the job">×</button>`).join('')}</div>` : ''}</div>`;
      }).join('');
  } else {
    const progHours = CLS.some(c => regimeOf(c).includes('Programs'));
    body = `${progHours ? '' : '<div class="warn">No class has Programs hours in its regime — classes never run.</div>'}<p class="mut small">Inmates sign up for programs themselves. Classes run during Programs hours when the room, the staff member and enrolled inmates are all there.</p>` +
      PROG_NAMES.map(n => {
        const P = PROGS[n], rooms = validRooms(P.room), seats = rooms.reduce((s, r) => s + seatsIn(r).length, 0), staffN = STAFF_LIST(P.staff).length;
        const enrolled = inmates.filter(p => p.rec && p.rec.prog === n && !p.leaving), inClass = enrolled.filter(p => p.session).length, done = inmates.filter(p => p.rec && p.rec.certs.includes(P.cert)).length;
        const ok = rooms.length && staffN && seats;
        return `<div class="jcard"><div class="spread"><b>${n}</b><span class="small ${ok ? 'ok' : 'bad'}">${ok ? 'Available' : 'Not running'}</span></div>
          <div class="mut small">${ROOMS[P.room].n}: ${rooms.length ? `${rooms.length} room${rooms.length > 1 ? 's' : ''}, ${seats} seat${seats === 1 ? '' : 's'}` : '<span class="bad">none built</span>'} · ${STAFF_NAME[P.staff].replace(/^an? /, '')}s: ${staffN ? staffN : '<span class="bad">none hired</span>'} · ${P.hrs} hours to finish · For ${P.elig.map(c => CLS_S[c]).join(', ')}</div>
          <div class="small">${enrolled.length} enrolled${inClass ? ` · ${inClass} in class now` : ''} · ${done} hold the certificate</div>
          ${enrolled.length ? `<div class="chips">${enrolled.slice(0, 12).map(p => `<button class="chip" data-goto="${esc(p.rec.id)}">${tag(p.rec.cls)} ${esc(p.name)} ${p.rec.progH.toFixed(1)}/${P.hrs}h</button>`).join('')}${enrolled.length > 12 ? `<span class="mut small">+${enrolled.length - 12} more</span>` : ''}</div>` : ''}</div>`;
      }).join('');
  }
  openSheet(`<h2>Jobs and programs</h2>${tabs(jtab, [['jobs', 'Jobs'], ['progs', 'Programs']], 'jtab')}${body}`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-jtab],[data-jopen],[data-jfire],[data-jquit]'); if (!b) return;
  if (b.dataset.jtab) jtab = b.dataset.jtab;
  if (b.dataset.jopen) { const j = b.dataset.jopen, C = S.m.jobsClosed || (S.m.jobsClosed = {}); C[j] = !C[j]; if (C[j]) jobWorkers(j).forEach(p => leaveJob(p, 'The job was closed')); else fillJobs(); markDirty(); }
  if (b.dataset.jfire) { const p = inmates.find(x => x.rec && x.rec.id === b.dataset.jfire); if (p) { leaveJob(p, 'Removed by the warden'); toastFn(`${p.name} was removed from their job`); markDirty(); } }
  if (b.dataset.jquit) { if (selected && selected.rec) { leaveJob(selected, 'Removed by the warden'); infoKey = ''; showInfo(); markDirty(); } return; }
  openJobs();
});

// a room painted for another security class (Areas tool) is off-limits to this class
function roomForCls(r, cls) { const a = areaSec(r); return !a || CLS[a - 2] === cls; }
function wrongArea(p) { if (!p.rec || p.home == null || p.escort) return false; const v = S.acc[tileOf(p)]; return v >= 2 && CLS[v - 2] !== p.rec.cls; }

// work trips: never leave a worker stuck with a '?' — if the workplace can't be reached, they take free time instead
function reachWork(p, t) { const from = tileOf(p); pathCls = p.rec.cls; return t.who === 'staff' ? !!astar(from, t.tile, 'staff') || !!astar(from, t.tile, 'inmateKey') : !!astar(from, t.tile, 'inmateKey'); }
function workGo(p, t) { if (setTask(p, t)) { p.rec.workFail = 0; return true; } return workFail(p); }
let workFailNote = 0;
function workFail(p) {
  p.bubble = null; p.forcedBubble = false; p.task = null;
  p.rec.workFail = (p.rec.workFail || 0) + 1;
  if (p.rec.workFail >= 6) { leaveJob(p, "Couldn't reach their workplace"); p.rec.workFail = 0; }
  if (now - workFailNote > 60000) { workFailNote = now; toastFn(`${p.name} can't reach their ${(p.rec.job || 'work').toLowerCase()} workplace — check its doors and security areas`); }
  return free(p);
}
