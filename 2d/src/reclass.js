/* ================= Step-down: moving well-behaved inmates to a lower security class ================= */
const STEP_DOWN = { Supermax: 'Maximum', Maximum: 'Medium', Medium: 'Minimum' };
const RECLASS_RULES = [
  ['noInc', 'No incidents for', 'days', 5, 1, 30],
  ['beh', 'Behaviour of at least', '', 65, 30, 100],
  ['served', 'Served at least', 'days', 3, 1, 60],
  ['certs', 'Program certificates', 'or more', 1, 1, 6],
  ['work', 'Worked a job for', 'hours', 5, 1, 60],
  ['mood', 'Mood of at least', '', 60, 20, 100],
  ['noPun', 'No punishment in force', null]
];
function reclassCfg() {
  const m = S.m; if (!m.reclass) m.reclass = { mode: 'ask', fromMax: true, fromMed: true, rules: { noInc: { on: true, n: 5 }, beh: { on: true, n: 65 }, served: { on: true, n: 3 }, certs: { on: false, n: 1 }, work: { on: false, n: 5 }, mood: { on: false, n: 60 }, noPun: { on: true } } };
  return m.reclass;
}
function reclassChecks(p) {
  const r = p.rec, C = reclassCfg().rules, day = curDay(), out = [];
  const lastInc = r.incDays.length ? Math.max(...r.incDays) : r.start - 1;
  if (C.noInc.on) out.push([`No incidents for ${C.noInc.n} days`, day - lastInc > C.noInc.n, `${day - lastInc - 1} so far`]);
  if (C.beh.on) out.push([`Behaviour ${C.beh.n}+`, r.beh >= C.beh.n, `${Math.round(r.beh)}`]);
  if (C.served.on) out.push([`Served ${C.served.n} days`, day - r.start >= C.served.n, `${day - r.start}`]);
  if (C.certs.on) out.push([`${C.certs.n} certificate${C.certs.n > 1 ? 's' : ''}`, r.certs.length >= C.certs.n, `${r.certs.length}`]);
  if (C.work.on) out.push([`Worked ${C.work.n} h`, (r.jobH || 0) >= C.work.n, `${(r.jobH || 0).toFixed(1)}`]);
  if (C.mood.on) out.push([`Mood ${C.mood.n}+`, (p.mood || 0) >= C.mood.n, `${Math.round(p.mood || 0)}`]);
  if (C.noPun.on) out.push(['No punishment in force', !r.pun.some(x => x.until > S.tmin), r.pun.some(x => x.until > S.tmin) ? 'punished' : 'clear']);
  return out;
}
function reclassTarget(p) {
  const cfg = reclassCfg(), r = p.rec; if (!housed(p) || !r || p.home == null) return null;
  const to = STEP_DOWN[r.cls]; if (!to) return null;
  if ((r.cls === 'Maximum' && !cfg.fromMax) || (r.cls === 'Medium' && !cfg.fromMed)) return null;
  return to;
}
const reclassEligible = p => { const to = reclassTarget(p); return to && reclassChecks(p).every(c => c[1]) ? to : null; };
function bedFor(cls, p) { const hr = p && homeRoom(p); if (hr && secAccepts(roomSec(hr), cls)) return true; const used = new Set(inmates.map(p => p.home)); return validRooms(R.CELL).some(r => secAccepts(roomSec(r), cls) && r.beds.some(b => !used.has(b))); }
function stepDown(p, by) {
  const to = STEP_DOWN[p.rec.cls]; if (!to) return false;
  if (!bedFor(to, p)) { toastFn(`No free ${CLS_L[to].toLowerCase()} bed for ${p.name} — build or free one first`); return false; }
  const from = p.rec.cls; p.rec.cls = to; p.rec.reclassDay = curDay(); p.redo = true;
  if (PAROLE_AT[to] && p.rec.parole && !p.rec.life) p.rec.parole = Math.min(p.rec.parole, p.rec.start + Math.ceil(p.rec.sent * PAROLE_AT[to]));
  hist(p, `Moved down from ${CLS_L[from].toLowerCase()} to ${CLS_L[to].toLowerCase()}${by ? ' by the warden' : ''}.`);
  S.m.stats.stepdowns = (S.m.stats.stepdowns || 0) + 1;
  assignCells(); toastFn(`${p.name} moved down to ${CLS_L[to].toLowerCase()}`); markDirty(); return true;
}
function reclassDaily() {
  const cfg = reclassCfg(); if (cfg.mode === 'off') return;
  const ready = inmates.filter(p => reclassEligible(p));
  if (cfg.mode === 'auto') { let n = 0; for (const p of ready) if (bedFor(STEP_DOWN[p.rec.cls], p)) { stepDown(p); n++; } }
  else if (ready.length) toastFn(`${ready.length} inmate${ready.length > 1 ? 's are' : ' is'} ready to move to a lower security class — see Policy › Step-down`);
}
function reclassTab() {
  const cfg = reclassCfg(), C = cfg.rules;
  const rows = RECLASS_RULES.map(([k, label, unit, , lo, hi]) => `<div class="srow"><div><b>${label}${unit !== null ? ` <span class="mono">${C[k].n}</span> ${unit}` : ''}</b></div><div class="row">${unit !== null ? `<button class="btn" data-rcn="${k}|-1" ${C[k].on ? '' : 'disabled'}>−</button><button class="btn" data-rcn="${k}|1" ${C[k].on ? '' : 'disabled'}>+</button>` : ''}<button class="chip ${C[k].on ? 'on' : ''}" data-rcon="${k}">${C[k].on ? 'Required' : 'Not needed'}</button></div></div>`).join('');
  const cand = inmates.filter(p => reclassTarget(p));
  const ready = cand.filter(p => reclassEligible(p));
  return `<p class="mut small">Inmates who meet every rule you mark as required can move down a security level: maximum → medium → minimum. Lower security brings in less daily funding, but means fewer incidents and an earlier parole hearing. Death row, criminally insane and protective custody inmates never step down this way.</p>
    <label class="f">How moves happen</label><div class="seg">${[['ask', 'I approve each one'], ['auto', 'Automatic'], ['off', 'Off']].map(([v, l]) => `<button data-rcmode="${v}" class="${cfg.mode === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="chips" style="margin-top:8px"><button class="chip ${cfg.fromMax ? 'on' : ''}" data-rcfrom="fromMax">Maximum → medium</button><button class="chip ${cfg.fromMed ? 'on' : ''}" data-rcfrom="fromMed">Medium → minimum</button></div>
    <h3 style="margin-top:12px">Rules</h3>${rows}
    <h3 style="margin-top:12px">Ready to move (${ready.length})</h3>
    ${ready.length ? ready.map(p => `<div class="srow"><div>${tag(p.rec.cls)} <b>${esc(p.name)}</b> → ${tag(STEP_DOWN[p.rec.cls])}<div class="mut small">${bedFor(STEP_DOWN[p.rec.cls], p) ? (homeRoom(p) && secAccepts(roomSec(homeRoom(p)), STEP_DOWN[p.rec.cls]) ? 'Can stay in their current cell' : 'A bed is free') : '<span class="bad">No free bed for that class yet</span>'}</div></div><button class="btn pri" data-rcgo="${esc(p.rec.id)}">Move down</button></div>`).join('') : '<p class="mut small">Nobody meets all the rules yet.</p>'}
    ${cand.length > ready.length ? `<h3 style="margin-top:12px">Working towards it</h3>${cand.filter(p => !ready.includes(p)).slice(0, 15).map(p => `<div class="lrow small">${tag(p.rec.cls)} <b>${esc(p.name)}</b> — ${reclassChecks(p).filter(c => !c[1]).map(c => `${c[0]} (${c[2]})`).join(', ')}</div>`).join('')}` : ''}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rcn],[data-rcon],[data-rcmode],[data-rcfrom],[data-rcgo],[data-rcone]'); if (!b) return;
  const cfg = reclassCfg(), C = cfg.rules;
  if (b.dataset.rcn) { const [k, d] = b.dataset.rcn.split('|'), R0 = RECLASS_RULES.find(x => x[0] === k), step = k === 'beh' || k === 'mood' ? 5 : 1; C[k].n = clamp(C[k].n + +d * step, R0[4], R0[5]); }
  if (b.dataset.rcon) C[b.dataset.rcon].on = !C[b.dataset.rcon].on;
  if (b.dataset.rcmode) cfg.mode = b.dataset.rcmode;
  if (b.dataset.rcfrom) cfg[b.dataset.rcfrom] = !cfg[b.dataset.rcfrom];
  if (b.dataset.rcgo || b.dataset.rcone) { const id = b.dataset.rcgo || b.dataset.rcone, p = inmates.find(x => x.rec && x.rec.id === id); if (p) stepDown(p, true); if (b.dataset.rcone) { infoKey = ''; infoHtml = ''; showInfo(); return; } }
  markDirty(); openPolicy();
});
