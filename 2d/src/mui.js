/* ================= Stage 3 screens: inmates, policy, reports, money, test tools ================= */
let rosterF = 'All', ptab = 'intake', rtab = 'overview';
const tag = cls => `<span class="ctag" style="background:${UNI[cls][0]};color:${cls === 'DeathRow' || cls === 'Protective' ? '#222' : '#fff'}">${CLS_S[cls]}</span>`;
const bar = (v, col) => `<i class="mbar"><b style="width:${Math.round(clamp(v))}%;background:${col || (v < 30 ? '#e5484d' : v < 55 ? '#e8b931' : '#4cc38a')}"></b></i>`;
const tabs = (cur, list, key) => `<div class="tabs">${list.map(([k, l]) => `<button data-${key}="${k}" class="${cur === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
const dayTime = t => { const m = t % 1440; return `Day ${Math.floor(t / 1440) + 1} ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`; };
const punLabel = x => x.until >= PERM_UNTIL ? (x.s === 'Solitary' ? 'Permanent solitary' : 'Permanent ' + x.s.toLowerCase()) : `${x.s} · ${x.from > S.tmin ? 'starts ' + dayTime(x.from) : 'until ' + dayTime(x.until)}`;

/* ---------- Inmate details in the info panel ---------- */
function inmateDetails(a) {
  const r = a.rec; if (!r) return '';
  let h = `<div class="kv"><b>${r.id}</b> ${tag(r.cls)} <span class="mut">${CLS_L[r.cls]}</span></div>`;
  h += `<div class="kv mut">${esc(r.charge)} · ${esc(sentenceText(r))}</div>`;
  if (r.parole && !r.life && !a.leaving) h += `<div class="kv mut">Parole hearing ${r.parole <= curDay() ? 'due now' : 'on day ' + r.parole} · score ${paroleScore(a)}</div>`;
  h += `<div class="kv"><span class="mut">Behaviour</span> ${bar(r.beh)} <em>${Math.round(r.beh)}</em></div>`;
  if (r.cls === 'Insane') h += `<div class="kv"><span class="mut">Stability</span> ${bar(r.psych ?? 50)} <em>${Math.round(r.psych ?? 50)}</em></div><div class="kv mut small">${esc(r.dx)}${r.prevCls ? ` · was ${CLS_L[r.prevCls].toLowerCase()}; can recover after 3 days at stability 80+ with a psychiatrist` : ''}</div>`;
  else if ((r.stress || 0) >= 20 && r.cls !== 'DeathRow') h += `<div class="kv"><span class="mut">Stress</span> ${bar(100 - r.stress)} <em>${Math.round(r.stress)}</em>${r.stress >= 60 ? ' <span class="bad small">risk of breakdown</span>' : ''}</div>`;
  if (r.pcr) h += `<div class="kv mut small">Protective custody: ${esc(r.pcr)}</div>`;
  h += `<div class="kv mut small">Traits: ${r.traits.join(', ')}</div>`;
  h += `<div class="kv small">${r.prog ? `Program: <b>${esc(r.prog)}</b> ${r.progH.toFixed(1)}/${PROGS[r.prog].hrs} h` : '<span class="mut">No program — they choose one themselves</span>'}${r.certs.length ? ` · ${r.certs.length} certificate${r.certs.length > 1 ? 's' : ''}` : ''}</div>`;
  if (reclassTarget(a) && reclassCfg().mode !== 'off') { const chk = reclassChecks(a), ok = chk.every(c => c[1]); h += `<div class="kv small">${ok ? `<span class="ok">Ready to move down to ${CLS_L[STEP_DOWN[r.cls]].toLowerCase()}</span>` : `Step-down to ${CLS_L[STEP_DOWN[r.cls]].toLowerCase()}: ${chk.filter(c => !c[1]).map(c => c[0].toLowerCase()).join(', ')} still needed`}</div>`; }
  if (r.job) h += `<div class="kv small">Job: <b>${esc(r.job)}</b> · ${(r.jobH || 0).toFixed(1)} h worked</div>`;
  if (r.appeal) { const ap = r.appeal; h += `<div class="kv small ${ap.exec ? 'bad' : ''}">${ap.exec ? `Execution set for day ${ap.exec}${validRooms(R.EXECUTION).length ? '' : ' (no execution room built — it will be postponed)'}` : `${APPEAL_STAGES[ap.stage]} · ruling on day ${ap.next}`} · odds ${Math.round(appealOdds(a) * 100)}%${ap.legal ? ` · legal team ×${ap.legal}` : ''}</div>`; }
  const pun = r.pun.filter(x => x.until > S.tmin);
  if (pun.length) h += `<div class="kv small">${pun.map(x => `<span class="chip bad">${esc(punLabel(x))}</span>`).join(' ')}</div>`;
  if (r.hist.length) h += `<div class="kv mut small hist">${r.hist.slice(0, 3).map(x => `D${x.d}: ${esc(x.x)}`).join('<br>')}</div>`;
  return h;
}
function infoActions(a) {
  if (!a) return '';
  if (a.objAt != null) return `<div class="chips" style="margin-top:6px"><button class="chip" data-oturn="1">↻ Turn</button><button class="chip" data-omove="1">Move</button><button class="chip" data-odel="1">Remove</button></div>`;
  const rm = a.tiles && a.zone ? `<div class="chips" style="margin-top:6px"><button class="chip" data-unzone="1">Remove ${esc(ROOMS[a.zone].n.toLowerCase())} room</button></div>` : '';
  if (a.tiles && a.zone === R.CELL && areaSec(a)) { const as = areaSec(a); return rm + `<div class="mut small" style="margin-top:6px">Who can live here: <b>${SEC_OPTS[as][2]}</b> — set by the ${areaName(as + 1)} area around this cell. Change it with the Areas tool.</div>`; }
  if (a.tiles && a.zone === R.CELL) { const sec = S.sec[a.tiles[0]] || 0; return rm + `<div class="mut small" style="margin-top:6px">Who can live here</div><div class="chips">${SEC_OPTS.map(([v, l, d]) => `<button class="chip ${sec === v ? 'on' : ''}" data-sec="${v}" title="${esc(d)}">${l}</button>`).join('')}</div>`; }
  const fol = `<button class="chip ${followSel ? 'on' : ''}" data-follow="1">${followSel ? 'Following' : 'Follow'}</button>`;
  if (a.tiles) return rm;
  if (a.kind && POST_ROOMS[a.kind]) { const pr = postRoom(a); return `<div class="kv small" style="margin-top:6px">Works in: <b>${pr ? esc(roomLabel(pr)) : 'anywhere'}</b></div><div class="chips">${fol}<button class="chip" data-assign="1">Assign to a room</button>${a.post != null ? '<button class="chip" data-unassign="1">Work anywhere</button>' : ''}</div>`; }
  if (a.kind !== 'inmate' || !a.rec || a.processed === false || a.leaving) return a.kind ? `<div class="chips" style="margin-top:6px">${fol}</div>` : '';
  const r = a.rec; let h = `<div class="chips" style="margin-top:6px">${fol}<button class="chip" data-move="1">Move / swap cell</button>`;
  for (const [s, n] of [['Solitary', 24], ['Cell lockdown', 12], ['No yard', 2], ['No visits', 3], ['Warning', 0], ['Solitary', -1], ['Cell lockdown', -1]]) h += `<button class="chip${n < 0 ? ' perm' : ''}" data-pun="${s}|${n}">${punText(s, n)}</button>`;
  if (reclassEligible(a)) h += `<button class="chip good" data-rcone="${esc(r.id)}">Move down to ${CLS_S[STEP_DOWN[r.cls]]}</button>`;
  if (r.job) h += `<button class="chip" data-jquit="1">Remove from job</button>`;
  for (const x of r.pun.filter(x => x.until > S.tmin)) h += `<button class="chip good" data-lift="${x.s}">Lift ${x.s.toLowerCase()}</button>`;
  if (r.appeal && !r.appeal.exec && r.appeal.legal < 3) h += `<button class="chip" data-legal="1">Fund legal team $3,000</button>`;
  if (r.appeal && r.appeal.stage === 3 && !r.appeal.exec) h += `<button class="chip ${r.appeal.support ? 'on' : ''}" data-clem="1">${r.appeal.support ? 'Supporting clemency' : 'Support clemency'}</button>`;
  return h + '</div>';
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sec],[data-pun],[data-lift],[data-legal],[data-clem],[data-unzone]'); if (!b || !selected) return;
  const a = selected;
  if (b.dataset.unzone) { snapshot(); const n = ROOMS[a.zone].n; a.tiles.forEach(t => { S.zone[t] = 0; S.sec[t] = 0; dirty(t); }); recomputeRooms(); selected = null; infoKey = ''; showInfo(); markDirty(); toastFn(`Removed the ${n.toLowerCase()} room — the building is still there (Undo brings it back)`); return; }
  if (b.dataset.sec != null) { a.tiles.forEach(t => S.sec[t] = +b.dataset.sec); recomputeRooms(); selected = rooms.find(r => r.tiles.includes(a.tiles[0])) || null; assignCells(); toastFn(`Cell set to ${SEC_OPTS[+b.dataset.sec][2].toLowerCase()}`); }
  if (b.dataset.pun) { const [s, n] = b.dataset.pun.split('|'); const l = punish(a, s, +n, 'the warden\'s orders'); toastFn(`${a.name}: ${l}`); }
  if (b.dataset.lift) liftPunishment(a, b.dataset.lift);
  if (b.dataset.legal) { if (spend(3000, 'Legal')) { a.rec.appeal.legal++; hist(a, 'The prison funded a legal team for the appeal.'); toastFn(`Legal team funded for ${a.name} — appeal odds now ${Math.round(appealOdds(a) * 100)}%`); } }
  if (b.dataset.clem) { a.rec.appeal.support = !a.rec.appeal.support; hist(a, a.rec.appeal.support ? 'The warden supports the clemency petition.' : 'The warden withdrew support for clemency.'); }
  markDirty(); infoKey = ''; showInfo();
});

/* ---------- Inmates roster ---------- */
function openRoster() {
  const list = inmates.filter(p => p.rec && !p.leaving), counts = {}; list.forEach(p => counts[p.rec.cls] = (counts[p.rec.cls] || 0) + 1);
  const shown = list.filter(p => rosterF === 'All' || p.rec.cls === rosterF).sort((a, b) => CLS.indexOf(a.rec.cls) - CLS.indexOf(b.rec.cls) || a.name.localeCompare(b.name));
  openSheet(`<h2>Inmates <span class="mut">(${list.length})</span></h2>
    <div class="chips">${[['All', 'All ' + list.length]].concat(CLS.filter(c => counts[c]).map(c => [c, `${CLS_S[c]} ${counts[c]}`])).map(([k, l]) => `<button class="chip ${rosterF === k ? 'on' : ''}" data-rf="${k}">${l}</button>`).join('')}</div>
    <div class="roster">${shown.length ? shown.map(p => { const r = p.rec, pun = r.pun.filter(x => x.until > S.tmin); return `<button class="rrow" data-goto="${esc(r.id)}"><div>${tag(r.cls)} <b>${esc(p.name)}</b> <span class="mut small">${r.id}</span><div class="mut small">${esc(p.processed === false ? 'In intake' : p.status || '')}</div></div><div class="small right">${esc(sentenceText(r))}<div class="mut">Behaviour ${Math.round(r.beh)}${r.prog ? ' · ' + esc(r.prog) : ''}${r.job ? ' · ' + esc(r.job) : ''}${pun.length ? ' · <span class="bad">' + pun.map(x => x.s).join(', ') + '</span>' : ''}</div></div></button>`; }).join('') : '<p class="mut">No inmates yet. Call the bus when cells are ready.</p>'}</div>`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rf],[data-goto]'); if (!b) return;
  if (b.dataset.rf) { rosterF = b.dataset.rf; return openRoster(); }
  const p = inmates.find(x => x.rec && x.rec.id === b.dataset.goto); if (!p) return;
  closeSheet(); selected = p; infoKey = ''; lookAt(p.x, p.y); showInfo();
});

/* ---------- Policy: intake, discipline, searches ---------- */
function openPolicy() {
  let body = '';
  if (ptab === 'intake') {
    const beds = {}; CLS.forEach(c => beds[c] = 0); const used = new Set(inmates.map(p => p.home));
    for (const r of validRooms(R.CELL)) { const sec = roomSec(r); for (const b of r.beds) if (!used.has(b)) CLS.forEach(c => { if (secAccepts(sec, c)) beds[c]++; }); }
    const bySec = {}, cellsBySec = {}; let totalBeds = 0, freeTotal = 0;
    for (const r of validRooms(R.CELL)) { const sec = roomSec(r), f = r.beds.filter(b => !used.has(b)).length; totalBeds += r.beds.length; freeTotal += f; bySec[sec] = (bySec[sec] || 0) + f; cellsBySec[sec] = (cellsBySec[sec] || 0) + 1; }
    const bedLine = `<div class="card" style="margin-bottom:10px"><b>${freeTotal} free bed${freeTotal === 1 ? '' : 's'}</b> <span class="mut small">of ${totalBeds} beds in ${validRooms(R.CELL).length} working cells</span><div class="mut small" style="margin-top:4px">${Object.keys(bySec).sort().map(s => `${SEC_OPTS[s][1]} cells: ${bySec[s]} free`).join(' · ') || 'No working cells yet'}</div><div class="mut small">General beds can take minimum, medium or maximum, so they appear under all three classes below — they are the same beds, not extra ones.</div></div>`;
    const closed = !!S.m.intakeClosed;
    body = `<div class="srow intake-sw ${closed ? 'off' : ''}"><div><b>Intake is ${closed ? 'closed' : 'open'}</b><div class="mut small">${closed ? 'No daily bus — no new inmates arrive until you open intake again. Inmates already here stay.' : `A bus brings new inmates at ${busTime()} each day when beds are free.`}</div></div><button class="chip ${closed ? '' : 'on'}" data-intake="1" aria-pressed="${!closed}">${closed ? 'Open intake' : 'Close intake'}</button></div>
      <div class="srow"><div><b>Prison for</b><div class="mut small">Who the bus brings from now on. Inmates already here stay.</div></div><select data-pop aria-label="Prison for" class="bussel"><option value="m" ${S.m.pop !== 'f' ? 'selected' : ''}>Men</option><option value="f" ${S.m.pop === 'f' ? 'selected' : ''}>Women</option></select></div>
      <div class="srow"><div><b>Bus arrives at</b><div class="mut small">The daily bus with new inmates comes at this time.</div></div><select data-bushour aria-label="Bus arrival time" class="bussel">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === (S.m.busHour ?? 8) ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}</select></div>
      ${bedLine}<p class="mut small">How often each class arrives on the bus. A class only arrives when a cell that accepts it is free — tap a cell to set who can live there (General cells take minimum, medium and maximum).</p>` +
      CLS.map(c => `<div class="srow"><div>${tag(c)} <b>${CLS_L[c]}</b><div class="mut small">${fmt(FUND_RATE[c])}/day funding · ${beds[c]} bed${beds[c] === 1 ? '' : 's'} they could use</div></div><div class="row"><button class="btn" data-iw="${c}|-1">−</button><span class="mono wnum">${S.m.intake[c] ? S.m.intake[c].toFixed(S.m.intake[c] < 1 ? 1 : 0) : 'Off'}</span><button class="btn" data-iw="${c}|1">+</button></div></div>`).join('');
  } else if (ptab === 'disc') {
    body = `<p class="mut small">What happens automatically after each kind of incident. Punishments stack: a cell lockdown starts after any solitary time ends. Solitary needs a Solitary room (walls and a door); without a free one the inmate is confined to their cell instead.</p>` +
      INC_TYPES.map((t, k) => `<div class="prow"><b>${t}</b><div class="chips">${(S.m.policy[t] || []).map(([s, n], j) => `<button class="chip" data-pdel="${k}|${j}">${n < 0 ? punText(s, n) : s + (PUN[s].u ? ` ${n}${PUN[s].u === 'h' ? 'h' : 'd'}` : '')} ×</button>`).join('') || '<span class="mut small">No action</span>'}</div>
        <div class="row"><select id="pp${k}">${PUN_NAMES.concat(Object.keys(PERM)).map(s => `<option>${s}</option>`).join('')}</select><input id="pn${k}" type="number" min="0" max="240" value="24" aria-label="Length"><span class="mut small">h / days</span><button class="btn" data-padd="${k}">Add</button></div></div>`).join('') +
      `<div class="row" style="margin-top:10px"><button class="btn" data-preset="1">Reset to default</button></div>`;
  } else if (ptab === 'step') {
    body = reclassTab();
  } else if (ptab === 'parole') {
    const A = S.m.paroleAt ?? 60, due = inmates.filter(p => housed(p) && p.rec.parole && !p.rec.life);
    const would = due.filter(p => paroleScore(p) >= A).length;
    body = `<p class="mut small">The parole board meets at 10:00 each day in an Office. Each inmate due a hearing gets a score out of 100 from behaviour, programs and certificates, jobs, recent incidents, mood and the seriousness of their crime.</p>
      <div class="srow"><div><b>Approve parole at a score of</b><div class="mut small">Scores ${A - 15}–${A - 1} are reviewed again in 3 days; below ${A - 15} is denied for 7 days. Default 60.</div></div><div class="row"><button class="btn" data-pat="-5">−</button><span class="mono wnum">${A}+</span><button class="btn" data-pat="5">+</button></div></div>
      <div class="srow"><div><b>Strict board</b><div class="mut small">${S.m.paroleStrict ? 'On — only scores at or above the line are ever approved.' : 'Off — the board sometimes approves a borderline case that is close to the line.'}</div></div><button class="chip ${S.m.paroleStrict ? 'on' : ''}" data-pstrict="1">${S.m.paroleStrict ? 'On' : 'Off'}</button></div>
      <p class="mut small" style="margin-top:8px">${due.length ? `${would} of the ${due.length} inmates eligible for parole would pass right now.` : 'No inmates are eligible for parole yet.'} Each approved parole saves $800 in early-release funding.</p>`;
  } else {
    body = `<p class="mut small">Guards walk through occupied cells and look for hidden contraband (inmates sometimes smuggle things in or get them from visitors). Anything found is logged and punished under your discipline policy.</p>
      <label class="f">Routine cell searches</label><div class="seg">${[['off', 'Off'], ['daily', 'Daily'], ['every3', 'Every 3 days']].map(([v, l]) => `<button data-shk="${v}" class="${S.m.shake === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="btn pri" data-shnow="1" ${shake ? 'disabled' : ''}>${shake ? `Searching… ${shake.done}/${shake.total}` : 'Search all cells now'}</button></div>`;
  }
  openSheet(`<h2>Policy</h2>${tabs(ptab, [['intake', 'Intake'], ['disc', 'Discipline'], ['parole', 'Parole'], ['step', 'Step-down'], ['search', 'Searches']], 'ptab')}${body}`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pat],[data-pstrict],[data-ptab],[data-iw],[data-pdel],[data-padd],[data-preset],[data-shk],[data-shnow]'); if (!b) return;
  if (b.dataset.ptab) ptab = b.dataset.ptab;
  if (b.dataset.pat) S.m.paroleAt = clamp((S.m.paroleAt ?? 60) + +b.dataset.pat, 40, 95);
  if (b.dataset.pstrict) S.m.paroleStrict = !S.m.paroleStrict;
  if (b.dataset.iw) { const [c, d] = b.dataset.iw.split('|'); const v = S.m.intake[c], steps = [0, .2, .5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15]; let k = steps.findIndex(x => x >= v - 1e-6); if (k < 0) k = steps.length - 1; S.m.intake[c] = steps[clamp(k + +d, 0, steps.length - 1)]; }
  if (b.dataset.pdel) { const [k, j] = b.dataset.pdel.split('|').map(Number); S.m.policy[INC_TYPES[k]].splice(j, 1); }
  if (b.dataset.padd) { const k = +b.dataset.padd, s = $('#pp' + k).value, n = Math.max(0, Math.min(240, Math.round(+$('#pn' + k).value || 0))); const L = S.m.policy[INC_TYPES[k]] || (S.m.policy[INC_TYPES[k]] = []); const base = PERM[s] || s; if (L.some(x => x[0] === base)) toastFn(`${base} is already on the list — remove it first`); else L.push([base, PERM[s] ? -1 : PUN[s].u ? Math.max(1, n) : 0]); }
  if (b.dataset.preset) S.m.policy = defaultPolicy();
  if (b.dataset.shk) S.m.shake = b.dataset.shk;
  if (b.dataset.shnow) startShakedown(true);
  markDirty(); openPolicy();
});

/* ---------- Report: overview, incidents, parole, money, released ---------- */
function openReport() {
  let body = '';
  if (rtab === 'overview') body = reportOverview();
  else if (rtab === 'inc') body = S.m.inc.length ? `<div class="log">${S.m.inc.slice(0, 60).map(e => `<div class="lrow"><div><b>${esc(e.type)}</b> <span class="mut small">${dayTime(e.t)}</span></div><div class="small">${esc(e.who.join(' & '))}: ${esc(e.desc)}</div><div class="mut small">Punishment — ${esc(e.pun || 'none')}</div></div>`).join('')}</div>` : '<p class="mut">No incidents yet.</p>';
  else if (rtab === 'parole') {
    const due = inmates.filter(p => housed(p) && p.rec.parole && !p.rec.life).sort((a, b) => a.rec.parole - b.rec.parole).slice(0, 12);
    body = `<p class="mut small">The parole board sits at 10:00 each day in an Office (desk + filing cabinet). It approves at a score of ${S.m.paroleAt ?? 60}+ and reviews again later at ${(S.m.paroleAt ?? 60) - 15}–${(S.m.paroleAt ?? 60) - 1} (change this in Policy → Parole). Behaviour, completed programs and a clean recent record raise the score.</p>
      <h3>Coming up</h3>${due.length ? due.map(p => `<div class="lrow small">${tag(p.rec.cls)} <b>${esc(p.name)}</b> · day ${p.rec.parole} · score now ${paroleScore(p)}</div>`).join('') : '<p class="mut small">Nobody yet.</p>'}
      <h3>Recent decisions</h3>${S.m.parole.length ? S.m.parole.slice(0, 30).map(x => `<div class="lrow small">Day ${x.d} · ${tag(x.cls)} <b>${esc(x.name)}</b> · score ${x.score} · <span class="${x.out === 'Approved' ? 'ok' : x.out === 'Denied' ? 'bad' : ''}">${x.out}</span></div>`).join('') : '<p class="mut small">No hearings yet.</p>'}`;
  }
  else if (rtab === 'money') body = reportMoney();
  else {
    const st = S.m.stats;
    body = `<div class="stats">${[['Paroled', st.paroled], ['Served their time', st.served], ['Escaped', st.escapes], ['Serious injuries', st.injuries || 0], ['Murders', st.murders || 0], ['Certificates', st.certs], ['Commuted to life', st.commuted], ['Executions', st.executions]].map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
      ${S.m.released.length ? S.m.released.slice(0, 40).map(x => `<div class="lrow small">Day ${x.d} · ${tag(x.cls)} <b>${esc(x.name)}</b> <span class="mut">${x.id}</span> · ${esc(x.why)} · ${x.certs} cert · ${x.inc} incidents</div>`).join('') : '<p class="mut">Nobody has left yet.</p>'}`;
  }
  openSheet(`<h2>Prison report</h2>${tabs(rtab, [['overview', 'Overview'], ['inc', 'Incidents'], ['parole', 'Parole'], ['money', 'Money'], ['out', 'Released']], 'rtab')}${body}`);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-rtab]'); if (!b) return; rtab = b.dataset.rtab; openReport(); });
function reportOverview() {
  const live = inmates.filter(p => housed(p) && p.n);
  const avg = k => live.length ? live.reduce((s, p) => s + p.n[k], 0) / live.length : 0;
  const warn = [], has = z => validRooms(z).length > 0;
  if (!has(R.CANTEEN)) warn.push('No working canteen (needs walls, a door, tables and a serving table).');
  if (!has(R.KITCHEN)) warn.push('No working kitchen (needs a cooker, fridge and sink).');
  if (!cooks.length) warn.push('No cooks — nobody will serve meals. Hire one in Staff.');
  { const noCellShower = live.filter(p => { const r = homeRoom(p); return !r || !objTiles([r], 'shower').some(t => S.objS[t] === 2); }); if (!has(R.SHOWERS) && noCellShower.length) warn.push(`${noCellShower.length} inmate${noCellShower.length > 1 ? 's have' : ' has'} no shower — build a shower room or put a shower in ${noCellShower.length > 1 ? 'their cells' : 'their cell'}.`); }
  if (!has(R.YARD)) warn.push('No yard — recreation will suffer.');
  if (!guards.length) warn.push('No guards — nobody can search arrivals, lock doors or stop fights.');
  else if (live.length / guards.length > 8) warn.push(`Only ${guards.length} guards for ${live.length} inmates — fights and escapes take longer to stop. Aim for one guard per 8 inmates.`);
  if (inmates.some(p => p.sick) && (!doctors.length || !has(R.INFIRMARY))) warn.push('Sick or injured inmates need a doctor and an infirmary (medical bed).');
  if (!has(R.VISITATION)) warn.push('No visitation room — families can\'t visit (needs a table and 2 chairs).');
  if (!has(R.SOLITARY)) warn.push('No solitary room — solitary punishments become cell lockdowns. Mark a small walled room with a door as Solitary.');
  if (!has(R.OFFICE)) warn.push('No office — the parole board needs one (desk + filing cabinet).');
  if (live.some(p => p.rec.prog) && !has(R.CLASSROOM)) warn.push('Inmates want programs but there is no classroom (desk + 2 chairs).');
  if (live.some(p => p.rec.prog && PROGS[p.rec.prog].staff === 'teacher') && !teachers.length) warn.push('Inmates signed up for classes — hire a teacher.');
  if (live.some(p => p.rec.prog && PROGS[p.rec.prog].staff === 'psychologist') && !psychologists.length) warn.push('Inmates signed up for therapy — hire a psychologist.');
  { const risk = live.filter(p => (p.rec.stress || 0) >= 60 && p.rec.cls !== 'Insane'); if (risk.length) warn.push(`${risk.length} inmate${risk.length > 1 ? 's are' : ' is'} under heavy stress and could have a breakdown — improve their mood, ease off solitary, or hire a psychiatrist.`); }
  if (live.some(p => p.rec.cls === 'Insane') && !psychiatrists.length) warn.push('Criminally insane inmates need a psychiatrist.');
  if (live.some(p => p.rec.cls === 'DeathRow')) { const drc = live.filter(p => p.rec.cls === 'DeathRow').map(homeRoom).filter(Boolean); if (drc.some(r => !objTiles([r], 'shower').length || !objTiles([r], 'tv').concat(objTiles([r], 'weights')).length || !objTiles([r], 'phone').length)) warn.push('Death row inmates never leave their cells — give each death row cell a shower, a TV or weights and a phone booth (the Death row cell in Ready-made has them all).'); if (live.some(p => p.rec.appeal && p.rec.appeal.exec) && !validRooms(R.EXECUTION).length) warn.push('An execution date is set but there is no Execution room (an execution table and 2 witness chairs) — executions are postponed until one is built.'); if (!cooks.length) warn.push('Death row meals are brought to the cell by a cook — hire one (a guard brings it late otherwise).'); }
  for (const c of CLS) if (live.some(p => p.rec.cls === c && p.rec.prog) && !regimeOf(c).includes('Programs')) warn.push(`The ${CLS_L[c].toLowerCase()} regime has no Programs hours, so their classes never run.`);
  if (inmates.some(p => p.home == null && housed(p))) warn.push(`${inmates.filter(p => p.home == null && housed(p)).length} inmate(s) have no bed that accepts their class — check cell security.`);
  const sick = inmates.filter(p => p.sick).length, waiting = inmates.filter(p => p.processed === false).length, today = S.m.day.incN || 0;
  const rt = rating();
  return `${rt.parts.length ? `<div class="spread" style="margin-bottom:6px"><b>Prison rating <span class="grade g${rt.g}">${rt.g}</span> <span class="mut small">${rt.s}/100</span></b><button class="btn" id="goalBtn2" data-goals="1">Goals</button></div>` : ''}<p class="mut small">${live.length} inmates housed · ${waiting} in intake · ${sick} sick · ${today} incident${today === 1 ? '' : 's'} today · now: ${ACT_TXT[actNow()]}</p>
    ${live.length ? `<div class="needs big">${NEEDS.map(([k, l]) => { const v = Math.round(avg(k)); return `<span>${l}</span><i><b style="width:${v}%;background:${v < 30 ? '#e5484d' : v < 55 ? '#e8b931' : '#4cc38a'}"></b></i><em>${v}</em>`; }).join('')}</div>` : '<p class="mut">No inmates yet.</p>'}
    <h3 style="margin-top:14px">To fix</h3>${warn.length ? warn.map(w => `<div class="warn">${esc(w)}</div>`).join('') : '<div class="warn good">Everything inmates need is in place.</div>'}`;
}
function reportMoney() {
  const m = S.m, sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const lines = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="spread small"><span>${esc(k)}</span><span class="mono">${fmt(v)}</span></div>`).join('') || '<div class="mut small">Nothing yet</div>';
  const fund = inmates.filter(p => p.rec && !p.leaving).reduce((s, p) => s + FUND_RATE[p.rec.cls], 0);
  const wages = [[workers, 'worker'], [guards, 'guard'], [cooks, 'cook'], [doctors, 'doctor'], [teachers, 'teacher'], [psychologists, 'psychologist'], [psychiatrists, 'psychiatrist']].reduce((s, [l, k]) => s + l.length * WAGE[k], 0);
  const h = m.hist.slice(0, 7), mx = Math.max(1, ...h.map(d => Math.max(sum(d.inc), sum(d.exp))));
  return `${m.test ? '<div class="warn">Test mode — spending is free, so expenses are recorded but not charged.</div>' : ''}
    <div class="two"><div class="card"><h3>Today so far</h3><div class="mut small">Income</div>${lines(m.day.inc)}<div class="mut small" style="margin-top:6px">Spending</div>${lines(m.day.exp)}</div>
    <div class="card"><h3>Tonight at midnight</h3><div class="spread small"><span>Government funding</span><span class="mono ok">+${fmt(fund)}</span></div><div class="spread small"><span>Wages</span><span class="mono bad">−${fmt(wages)}</span></div><div class="spread"><b>Net</b><b class="mono ${fund - wages < 0 ? 'bad' : 'ok'}">${fmt(fund - wages)}</b></div>
    <div class="mut small" style="margin-top:6px">${CLS.map(c => `${CLS_S[c]} ${fmt(FUND_RATE[c])}`).join(' · ')} per inmate per day</div></div></div>
    <h3>Last ${h.length || 0} day${h.length === 1 ? '' : 's'}</h3>${h.length ? `<div class="mchart">${h.slice().reverse().map(d => `<div class="mcol" title="Day ${d.d}"><i style="height:${sum(d.inc) / mx * 100}%" class="in"></i><i style="height:${sum(d.exp) / mx * 100}%" class="out"></i><span>D${d.d}</span></div>`).join('')}</div>
    <table class="tbl"><tr><th>Day</th><th>Income</th><th>Spending</th><th>Net</th><th>Balance</th></tr>${h.map(d => `<tr><td>${d.d}</td><td>${fmt(sum(d.inc))}</td><td>${fmt(sum(d.exp))}</td><td class="${sum(d.inc) - sum(d.exp) < 0 ? 'bad' : 'ok'}">${fmt(sum(d.inc) - sum(d.exp))}</td><td>${fmt(d.bal)}</td></tr>`).join('')}</table>` : '<p class="mut small">The first full day appears here after midnight.</p>'}`;
}

/* ---------- Test tools ---------- */
function openTest() {
  openSheet(`<h2>Test tools</h2><p class="mut small">Test mode: building and hiring are free. Use these to try every system quickly.</p>
    <h3>Send inmates to the gate</h3><div class="chips">${CLS.map(c => `<button class="chip" data-tsp="${c}|1">${tag(c)} ×1</button><button class="chip" data-tsp="${c}|5">×5</button>`).join('')}</div>
    <h3>Start an incident</h3><div class="chips">${['Fight', 'Lethal attack', 'Murder of a guard', 'Attempted escape', 'Psychotic episode', 'Argument', 'Property damage', 'Assault on staff', 'Theft', 'Threatening another inmate', 'Gambling', 'Drug use', 'Bribery attempt', 'Hunger strike', 'Disturbance'].map(t => `<button class="chip" data-tinc="${t}">${t}</button>`).join('')}</div>
    <h3>Time and systems</h3><div class="chips"><button class="chip" data-tt="build">Finish all building now</button><button class="chip" data-tt="hour">Skip 1 hour</button><button class="chip" data-tt="day">Skip 1 day</button><button class="chip" data-tt="parole">Parole hearings now</button><button class="chip" data-tt="appeal">Death row rulings now</button><button class="chip" data-tt="shake">Search cells now</button><button class="chip" data-tt="prog">Start classes now</button><button class="chip" data-tt="sick">Make someone sick</button><button class="chip" data-tt="breakdown">Cause a breakdown</button></div>`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tsp],[data-tinc],[data-tt]'); if (!b) return;
  if (b.dataset.tsp) { const [c, n] = b.dataset.tsp.split('|'); testSpawn(c, +n); }
  if (b.dataset.tinc) { closeSheet(); testIncident(b.dataset.tinc); }
  const t = b.dataset.tt;
  if (t === 'build') testBuildAll();
  if (t === 'hour') testSkip(60); if (t === 'day') testSkip(1440);
  if (t === 'parole') { inmates.forEach(p => { if (housed(p) && p.rec.parole) p.rec.parole = curDay(); }); holdHearings(true); }
  if (t === 'appeal') { const dr = inmates.filter(p => housed(p) && p.rec.appeal); if (!dr.length) toastFn('No death row inmates'); dr.forEach(p => { if (p.rec.appeal.exec) p.rec.appeal.exec = curDay(); else p.rec.appeal.next = curDay(); processAppeal(p, curDay()); }); }
  if (t === 'shake') { inmates.forEach(p => { if (housed(p) && Math.random() < .3) p.rec.hidden = pick(CONTRABAND); }); startShakedown(true); }
  if (t === 'prog') { inmates.forEach(p => { if (housed(p) && !p.rec.prog) { p.rec.progRetry = 0; chooseProgram(p); } }); startSessions(); inmates.forEach(p => p.redo = true); toastFn(sessions.length ? `${sessions.length} class${sessions.length > 1 ? 'es' : ''} started` : 'No class could start — needs a classroom, staff and enrolled inmates'); }
  if (t === 'breakdown') { const c = inmates.filter(p => housed(p) && !['Insane', 'DeathRow'].includes(p.rec.cls)); if (c.length) breakdown(pick(c)); else toastFn('No inmate can have a breakdown'); }
  if (t === 'sick') { const c = inmates.filter(p => housed(p) && !p.sick); if (c.length) { const p = pick(c); p.sick = true; p.n.health = 55; p.redo = true; toastFn(`${p.name} is sick`); } }
  markDirty();
});

document.addEventListener('click', e => { const b = e.target.closest('[data-intake]'); if (!b) return; S.m.intakeClosed = !S.m.intakeClosed; toastFn(S.m.intakeClosed ? 'Intake closed — no more buses until you open it again' : `Intake open — the bus comes at ${busTime()} each day`); markDirty(); openPolicy(); });

const busTime = () => String(S.m.busHour ?? 8).padStart(2, '0') + ':00';
document.addEventListener('change', e => { const sel = e.target.closest('[data-bushour]'); if (!sel) return; S.m.busHour = +sel.value; const d = Math.floor(S.tmin / 1440) + 1; if (S.busDay === d && hourNow() < S.m.busHour) S.busDay = d - 1; markDirty(); toastFn(`Intake bus now arrives at ${busTime()}`); });

document.addEventListener('change', e => { const sel = e.target.closest('[data-pop]'); if (!sel) return; S.m.pop = sel.value === 'f' ? 'f' : 'm'; markDirty(); toastFn(S.m.pop === 'f' ? 'This is now a women\'s prison — the bus will bring women' : 'This is now a men\'s prison — the bus will bring men'); });
