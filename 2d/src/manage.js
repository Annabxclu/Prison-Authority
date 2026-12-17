/* ================= Stage 3: records, classes, incidents, discipline, parole, death row, programs, money ================= */
const CLS = ['Minimum', 'Medium', 'Maximum', 'Protective', 'DeathRow', 'Insane', 'Supermax'];
const CLS_L = { Minimum: 'Minimum security', Medium: 'Medium security', Maximum: 'Maximum security', Protective: 'Protective custody', DeathRow: 'Death row', Insane: 'Criminally insane', Supermax: 'Supermax' };
const CLS_S = { Minimum: 'MIN', Medium: 'MED', Maximum: 'MAX', Protective: 'PC', DeathRow: 'DR', Insane: 'CI', Supermax: 'SMX' };
const UNI = { Minimum: ['#4f8fd6', '#335f94'], Medium: ['#e87a1e', '#b85a10'], Maximum: ['#d64545', '#962c2c'], Protective: ['#e3c02e', '#a88a14'], DeathRow: ['#eceff1', '#a9b0b5'], Insane: ['#6cc06a', '#3f8a3d'], Supermax: ['#3b3f47', '#1c1f24'] };
const FUND_RATE = { Minimum: 60, Medium: 75, Maximum: 110, Protective: 105, DeathRow: 230, Insane: 200, Supermax: 260 };
const CLS_MULT = { Minimum: .7, Medium: 1, Maximum: 1.4, Protective: .5, DeathRow: 1.2, Insane: 1.6, Supermax: 1.8 };
const DEFAULT_INTAKE = { Minimum: 5, Medium: 10, Maximum: 4, Protective: 1, DeathRow: .4, Insane: .6, Supermax: .3 };
const SEC_OPTS = [[0, 'General', 'Minimum, medium and maximum'], [1, 'Minimum', 'Minimum security only'], [2, 'Medium', 'Medium security only'], [3, 'Maximum', 'Maximum security only'], [4, 'Protective', 'Protective custody'], [5, 'Death row', 'Death row'], [6, 'Insane', 'Criminally insane'], [7, 'Supermax', 'Supermax — locked in 23 hours a day']];
const secAccepts = (sec, cls) => !sec ? (cls === 'Minimum' || cls === 'Medium' || cls === 'Maximum') : CLS[sec - 1] === cls;
// a cell inside a security Area (e.g. "MIN only") houses that class; otherwise the cell's own setting
function areaSec(r) { const c = {}; for (const t of r.tiles) { const v = S.acc[t]; if (v >= 2) c[v] = (c[v] || 0) + 1; } let best = 0, n = 0; for (const v in c) if (c[v] > n) { n = c[v]; best = +v; } return n * 2 >= r.tiles.length ? best - 1 : 0; }
const roomSec = r => areaSec(r) || S.sec[r.tiles[0]] || 0;
const PAROLE_AT = { Minimum: .5, Medium: .6, Maximum: .7, Protective: .6, DeathRow: null, Insane: .75, Supermax: .85 };
const SEV_RANGE = { Minimum: [1, 2], Medium: [2, 3], Maximum: [3, 4], Protective: [1, 4], DeathRow: [5, 5], Insane: [2, 5], Supermax: [4, 5] };
const SENT = { 1: [3, 7], 2: [5, 12], 3: [9, 20], 4: [16, 35], 5: [28, 60] };
const CHARGES = {
  1: ['Petty theft', 'Trespassing', 'Vandalism', 'Drug possession', 'Shoplifting', 'Disorderly conduct'],
  2: ['Burglary', 'Fraud', 'Possession with intent to supply', 'Receiving stolen property', 'Forgery', 'Vehicle theft'],
  3: ['Robbery', 'Aggravated assault', 'Drug trafficking', 'Arson', 'Extortion'],
  4: ['Armed robbery', 'Kidnapping', 'Manslaughter', 'Organized crime', 'Weapons trafficking'],
  5: ['Murder', 'Attempted murder', 'Serial armed robbery', 'Criminal enterprise leadership']
};
const CAPITAL = ['Capital murder', 'Murder with special circumstances', 'Multiple homicide', 'Murder of a law enforcement officer'];
const INSANE_DX = ['Paranoid schizophrenia', 'Schizoaffective disorder', 'Bipolar disorder with psychotic features', 'Delusional disorder', 'Severe psychotic depression'];
const PC_REASONS = ['Former police officer', 'Former corrections officer', 'Informant / cooperating witness', 'Gang dropout', 'High-profile case', 'Vulnerable (age or health)', 'Testified against co-defendants'];
const TRAITS = { Cooperative: { inc: .5, beh: 10 }, Aggressive: { inc: 2.1, beh: -12 }, Calm: { inc: .6, beh: 8 }, Rebellious: { inc: 1.7, beh: -10 }, Manipulative: { inc: 1.35, beh: -6 }, Anxious: { inc: 1.1, beh: 0 }, Hardworking: { inc: .8, beh: 6 }, Introverted: { inc: .85, beh: 2 } };
const APPEAL_STAGES = ['Direct appeal', 'State post-conviction review', 'Federal habeas corpus', 'Clemency petition'];
const INC_TYPES = ['Argument', 'Refusal to follow instructions', 'Fight', 'Property damage', 'Contraband', 'Assault on staff', 'Attempted escape', 'Assault on protective custody', 'Psychotic episode', 'Serious injury', 'Murder', 'Theft', 'Threatening another inmate', 'Threatening staff', 'Gambling', 'Drug use', 'Bribery attempt', 'Hunger strike', 'Disturbance', 'Smuggling during a visit'];
const INC_BEH = { 'Argument': 2, 'Refusal to follow instructions': 3, 'Fight': 8, 'Property damage': 5, 'Contraband': 6, 'Assault on staff': 14, 'Attempted escape': 15, 'Assault on protective custody': 12, 'Psychotic episode': 0, 'Serious injury': 20, 'Murder': 45, 'Theft': 5, 'Threatening another inmate': 5, 'Threatening staff': 8, 'Gambling': 2, 'Drug use': 6, 'Bribery attempt': 6, 'Hunger strike': 0, 'Disturbance': 8, 'Smuggling during a visit': 8 };
const PUN = {
  'Warning': { u: null, d: 0, t: 'A recorded warning' },
  'Cell lockdown': { u: 'h', d: 12, t: 'Confined to their own cell, meals brought in' },
  'Solitary': { u: 'h', d: 24, t: 'Escorted to a solitary room and locked in' },
  'Psychiatric observation': { u: 'h', d: 12, t: 'Kept in their cell under observation' },
  'No yard': { u: 'd', d: 2, t: 'No yard time' },
  'No visits': { u: 'd', d: 3, t: 'No family visits' },
  'No phone': { u: 'd', d: 2, t: 'No phone calls' }
};
const PUN_NAMES = Object.keys(PUN);
const PERM = { 'Permanent solitary': 'Solitary', 'Permanent lockdown': 'Cell lockdown' };
const PERM_UNTIL = 1e12;
const punText = (s, n) => n < 0 ? (s === 'Solitary' ? 'Permanent solitary' : 'Permanent lockdown') : !PUN[s].u ? s : `${s} ${n}${PUN[s].u === 'h' ? 'h' : n > 1 ? ' days' : ' day'}`;
function defaultPolicy() {
  return {
    'Argument': [['Warning', 0]], 'Refusal to follow instructions': [['No yard', 1]], 'Fight': [['Solitary', 24]], 'Property damage': [['No phone', 2], ['No yard', 1]],
    'Contraband': [['Cell lockdown', 12], ['No visits', 3]], 'Assault on staff': [['Solitary', 48], ['No visits', 5]], 'Attempted escape': [['Solitary', 48], ['Cell lockdown', 24]],
    'Assault on protective custody': [['Solitary', 48]], 'Psychotic episode': [['Psychiatric observation', 12]], 'Serious injury': [['Solitary', 72], ['No visits', 7]], 'Murder': [['Solitary', -1]], 'Theft': [['No yard', 2]], 'Threatening another inmate': [['Cell lockdown', 12]], 'Threatening staff': [['Solitary', 12]], 'Gambling': [['Warning', 0]], 'Drug use': [['Cell lockdown', 24], ['No visits', 3]], 'Bribery attempt': [['No visits', 3]], 'Hunger strike': [['Warning', 0]], 'Disturbance': [['Cell lockdown', 24]], 'Smuggling during a visit': [['No visits', 7]]
  };
}
const PROGS = {
  'Education': { staff: 'teacher', room: 9, hrs: 8, cert: 'GED certificate', beh: 8, par: 10, elig: ['Minimum', 'Medium', 'Maximum', 'Protective'] },
  'Vocational training': { staff: 'teacher', room: 8, hrs: 10, cert: 'Trade certificate', beh: 6, par: 14, elig: ['Minimum', 'Medium', 'Protective'] },
  'Life skills': { staff: 'teacher', room: 9, hrs: 4, cert: 'Life skills certificate', beh: 6, par: 6, elig: ['Minimum', 'Medium', 'Maximum', 'Protective', 'Insane'] },
  'Anger management': { staff: 'psychologist', room: 9, hrs: 5, cert: 'Anger management completion', beh: 12, par: 10, elig: ['Minimum', 'Medium', 'Maximum', 'Protective', 'Insane'] },
  'Substance recovery': { staff: 'psychologist', room: 9, hrs: 6, cert: 'Recovery program completion', beh: 8, par: 12, elig: ['Minimum', 'Medium', 'Maximum', 'Protective', 'Insane'] },
  'Psychiatric treatment': { staff: 'psychiatrist', room: 9, hrs: 4, cert: 'Psychiatric treatment course', beh: 6, par: 6, elig: ['Insane'], repeat: true }
};
const PROG_NAMES = Object.keys(PROGS);
const STAFF_ROOM_NAME = { 9: 'classroom', 8: 'workshop' };
let teachers = [], psychologists = [], psychiatrists = [], sessions = [], shake = null;

/* ---------- small helpers ---------- */
const curDay = () => Math.floor(S.tmin / 1440) + 1;
const ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const clamp = (v, a = 0, b = 100) => v < a ? a : v > b ? b : v;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wpick = items => { let t = items.reduce((s, x) => s + x[1], 0), r = Math.random() * t; for (const [v, w] of items) if ((r -= w) <= 0) return v; return items[items.length - 1][0]; };
const SANDBOX_OPTS = [['instant', 'Instant building', 'Everything you plan is finished at once — no waiting for workers or deliveries'], ['incidents', 'Incidents', 'Fights, arguments, escapes and other trouble happen'], ['escapes', 'Escape attempts', 'Unhappy inmates may try to escape'], ['illness', 'Illness', 'Inmates sometimes fall sick'], ['autobus', 'Daily bus', 'A bus brings new inmates each day at the time set in Policy › Intake'], ['needs', 'Needs drop', 'Hunger, hygiene and other needs drop over time (off = everyone stays content)']];
function defaultSandbox() { return { instant: true, incidents: true, escapes: true, illness: true, autobus: true, needs: true }; }
function newManage(test) { return { v: 1, seq: 1, incSeq: 1, test: !!test, intake: Object.assign({}, DEFAULT_INTAKE), policy: defaultPolicy(), shake: 'every3', day: { inc: {}, exp: {} }, hist: [], inc: [], parole: [], released: [], stats: { escapes: 0, paroled: 0, served: 0, executions: 0, commuted: 0, certs: 0, incidents: 0, murders: 0, injuries: 0 }, lastShake: 0 }; }
function ensureManage() { if (!S.m) S.m = newManage(false); const m = S.m; m.regimes = m.regimes || {}; if (!m.regimes.Supermax) m.regimes.Supermax = supermaxRegime(); m.policy = Object.assign(defaultPolicy(), m.policy || {}); m.intake = Object.assign({}, DEFAULT_INTAKE, m.intake || {}); m.stats = Object.assign(newManage().stats, m.stats || {}); ['inc', 'parole', 'released', 'hist'].forEach(k => m[k] = m[k] || []); m.day = m.day || { inc: {}, exp: {} }; }
function money(a, cat) {
  const b = a >= 0 ? S.m.day.inc : S.m.day.exp; b[cat] = (b[cat] || 0) + Math.abs(a);
  if (S.m.test && a < 0) return; S.money += a;
}
function hist(p, x) { const r = p.rec; r.hist.unshift({ d: curDay(), x }); if (r.hist.length > 30) r.hist.length = 30; }
const housed = p => p.processed !== false && p.rec && !p.leaving;
const punActive = (p, s) => !!(p.rec && p.rec.pun.some(x => x.s === s && x.from <= S.tmin && x.until > S.tmin));
const confined = p => punActive(p, 'Cell lockdown') || punActive(p, 'Psychiatric observation');
const busyInmate = p => p.fight || p.escape || p.episode || p.escort || p.leaving || p.visit;

/* ---------- Records ---------- */
function makeRecord(p, cls) {
  const [a, b] = SEV_RANGE[cls], sev = ri(a, b), day = curDay();
  const traits = shuffle(Object.keys(TRAITS)).slice(0, ri(1, 2));
  const sent = cls === 'DeathRow' ? 0 : ri(SENT[sev][0], SENT[sev][1]);
  const r = { id: 'P-' + String(S.m.seq++).padStart(4, '0'), cls, sev, charge: cls === 'DeathRow' ? pick(CAPITAL) : pick(CHARGES[sev]), sent, start: day, release: cls === 'DeathRow' ? 0 : day + sent, traits,
    beh: clamp(Math.round(55 + traits.reduce((s, t) => s + TRAITS[t].beh, 0) + ri(-8, 8))), certs: [], prog: null, progH: 0, progRetry: 0, inc: 0, incDays: [], pun: [], hist: [], parole: PAROLE_AT[cls] ? day + Math.max(1, Math.ceil(sent * PAROLE_AT[cls])) : 0, hearings: 0, hidden: null };
  if (cls === 'DeathRow') r.appeal = { stage: 0, next: day + ri(3, 6), legal: 0, support: false, log: [] };
  if (cls === 'Insane') { r.dx = pick(INSANE_DX); r.psych = ri(30, 60); }
  if (cls === 'Protective') r.pcr = pick(PC_REASONS);
  p.rec = r; hist(p, `Admitted for ${r.charge.toLowerCase()} (${CLS_L[cls]}).`);
}
function sentenceText(r) {
  if (r.cls === 'DeathRow') return 'Death sentence';
  if (r.life) return 'Life (commuted)';
  const left = Math.max(0, r.release - curDay());
  return `${r.sent} days · ${left} left`;
}

/* ---------- Intake classes ---------- */
function freeSlotsByClass() {
  const out = {}; CLS.forEach(c => out[c] = 0);
  const used = new Set(inmates.map(p => p.home));
  for (const r of validRooms(R.CELL)) { const sec = roomSec(r); for (const b of r.beds) if (!used.has(b)) for (const c of CLS) if (secAccepts(sec, c)) out[c]++; }
  // a general cell counts for three classes, so share them out using the beds themselves
  return out;
}
function pickBusLoad(max) {
  // simulate filling free beds one arrival at a time so general cells are not counted three times
  const used = new Set(inmates.map(p => p.home)), pending = inmates.filter(p => p.processed === false).map(p => p.rec.cls);
  const beds = []; for (const r of validRooms(R.CELL)) { const sec = roomSec(r); for (const b of r.beds) if (!used.has(b)) beds.push(sec); }
  const take = cls => { const k = beds.findIndex(s => secAccepts(s, cls) && s !== 0) >= 0 ? beds.findIndex(s => secAccepts(s, cls) && s !== 0) : beds.findIndex(s => secAccepts(s, cls)); if (k < 0) return false; beds.splice(k, 1); return true; };
  pending.forEach(take);
  const load = [];
  for (let n = 0; n < max; n++) {
    const opts = CLS.filter(c => S.m.intake[c] > 0 && beds.some(s => secAccepts(s, c))).map(c => [c, S.m.intake[c]]);
    if (!opts.length) break; const c = wpick(opts); take(c); load.push(c);
  }
  return load;
}
function assignCells() {
  const slot = new Map(); for (const r of validRooms(R.CELL)) { const sec = roomSec(r); for (const b of r.beds) slot.set(b, sec); }
  const taken = new Set();
  for (const p of inmates) {
    if (p.home == null) continue;
    if (slot.has(p.home) && !taken.has(p.home) && p.rec && secAccepts(slot.get(p.home), p.rec.cls) && !p.leaving) taken.add(p.home);
    else { p.home = null; p.redo = true; }
  }
  for (const p of inmates) if (p.home == null && p.processed !== false && p.rec && !p.leaving) {
    for (const [s, sec] of slot) if (!taken.has(s) && secAccepts(sec, p.rec.cls)) { p.home = s; taken.add(s); p.redo = true; break; }
  }
}

/* ---------- Discipline ---------- */
function punish(p, s, n, why) {
  const P = PUN[s], r = p.rec; if (!P) return '';
  if (!P.u) { hist(p, `Warning${why ? ' for ' + why.toLowerCase() : ''}.`); return 'Warning'; }
  let from = S.tmin;
  if (s === 'Cell lockdown' || s === 'Psychiatric observation') { const sol = r.pun.filter(x => x.s === 'Solitary' && x.until > S.tmin); if (sol.length) from = Math.max(...sol.map(x => x.until)); }
  if (s === 'Solitary') {
    const room = freeSolitary(p);
    if (!room) { toastFn(`No free solitary room for ${p.name} — confined to their cell instead`); return punish(p, 'Cell lockdown', Math.max(12, n), why) + ' (no solitary room free)'; }
    p.sol = room;
  }
  const until = n < 0 ? PERM_UNTIL : from + n * (P.u === 'h' ? 60 : 1440);
  const old = r.pun.find(x => x.s === s && x.until > S.tmin);
  if (old) old.until = Math.max(old.until, until); else r.pun.push({ s, from, until, n });
  p.redo = true;
  const label = punText(s, n);
  hist(p, `${label}${why ? ' for ' + why.toLowerCase() : ''}.`);
  return label;
}
function applyPolicy(p, type) { return (S.m.policy[type] || []).map(([s, n]) => punish(p, s, n, type)).filter(Boolean); }
function liftPunishment(p, s) { p.rec.pun = p.rec.pun.filter(x => x.s !== s); if (s === 'Solitary') p.sol = null; hist(p, `${s} lifted by the warden.`); p.redo = true; }
function tidyPunishments() {
  for (const p of inmates) {
    if (!p.rec) continue; const before = p.rec.pun.length;
    p.rec.pun = p.rec.pun.filter(x => x.until > S.tmin);
    if (p.sol != null && !punActive(p, 'Solitary') && !p.rec.pun.some(x => x.s === 'Solitary')) { p.sol = null; p.redo = true; }
    if (p.rec.pun.length !== before) p.redo = true;
  }
}

/* ---------- Solitary ---------- */
function freeSolitary(p) {
  for (const r of validRooms(R.SOLITARY)) {
    if (inmates.some(o => o !== p && o.sol != null && r.tiles.includes(o.sol))) continue;
    const t = r.tiles.filter(t => !blocked(t, 'inmate')); if (t.length) return t[Math.floor(t.length / 2)];
  }
  return null;
}
const inSolitaryNow = p => p.sol != null && punActive(p, 'Solitary') && (roomAt(tileOf(p)) || {}).tiles?.includes(p.sol);

/* ---------- Incidents ---------- */
function logIncident(type, p, others, desc, punishOthers) {
  const m = S.m, all = [p].concat(others || []), puns = [];
  for (const q of all) {
    if (q !== p && !punishOthers) continue;
    q.rec.inc++; q.rec.incDays.push(curDay()); q.rec.beh = clamp(q.rec.beh - (INC_BEH[type] || 3));
    if (['Fight', 'Assault on staff', 'Attempted escape', 'Assault on protective custody', 'Contraband'].includes(type) && q.rec.job) leaveJob(q, `after ${type.toLowerCase()}`);
    const pu = applyPolicy(q, type); puns.push(`${q.name}: ${pu.join(', ') || 'none'}`);
  }
  const e = { id: m.incSeq++, t: S.tmin, type, who: all.map(q => q.name), ids: all.map(q => q.rec.id), desc, pun: puns.join(' · ') };
  m.inc.unshift(e); if (m.inc.length > 200) m.inc.length = 200; m.stats.incidents++;
  m.day.incN = (m.day.incN || 0) + 1;
  for (const q of all) hist(q, `${type}: ${desc}.`);
  return e;
}
function eligibleInc(p) { return housed(p) && p.home != null && !busyInmate(p) && !p.sol && !p.sick && !(p.task && p.task.kind === 'sleep'); }
function rollIncidents() {
  if (S.m.sandbox && !S.m.sandbox.incidents) return;
  for (const p of inmates) {
    if (!eligibleInc(p) || actOf(p) === 'Sleep') continue; const r = p.rec;
    let rate = .004 * CLS_MULT[r.cls] * r.traits.reduce((m, t) => m * TRAITS[t].inc, 1) * ((p.mood || 60) < 30 ? 3 : (p.mood || 60) < 50 ? 1.6 : .7) * (r.beh < 40 ? 1.5 : 1);
    if (r.cls === 'Insane' && r.psych < 45) rate += .035 * (45 - r.psych) / 45;
    if (confined(p)) rate *= .4;
    rate *= calmMul(); if (onCamera(p)) rate *= .6; if (r.cls === 'Supermax' && actOf(p) !== 'Yard') rate *= .35;   // locked in most of the day   // cameras deter trouble
    if (Math.random() < rate) startIncident(p);
  }
}
function startIncident(p, force) {
  const r = p.rec, room = roomAt(tileOf(p)), cf = confined(p);
  const near = cf ? [] : inmates.filter(o => o !== p && eligibleInc(o) && room && roomAt(tileOf(o)) === room && Math.hypot(o.x - p.x, o.y - p.y) < 8 * T);
  let opts = [['Argument', 30], ['Property damage', 12], ['Refusal to follow instructions', 10]];
  if (near.length && r.cls !== 'Protective') opts.push(['Fight', 28]);
  if (near.length && (p.mood || 60) < 30 && (r.cls === 'Maximum' || r.traits.includes('Aggressive'))) opts.push(['Lethal attack', 1.2]);
  if (!cf && guards.some(g => !g.hurt && room && roomAt(tileOf(g)) === room)) opts.push(['Assault on staff', 5]);
  if (!cf && (p.mood || 60) < 40 && (r.cls === 'Medium' || r.cls === 'Maximum') && !(S.m.sandbox && !S.m.sandbox.escapes)) opts.push(['Attempted escape', 7]);
  if (r.cls === 'Insane' && r.psych < 45) opts.push(['Psychotic episode', 45]);
  if (near.length) { opts.push(['Theft', 12], ['Threatening another inmate', 10]); if (r.cls === 'Minimum' || r.cls === 'Medium') opts.push(['Gambling', 8]); }
  if (!cf && guards.some(g => !g.hurt && room && roomAt(tileOf(g)) === room)) { opts.push(['Threatening staff', 6]); opts.push(['Bribery attempt', r.traits.includes('Manipulative') ? 9 : 3]); }
  if (r.hidden) opts.push(['Drug use', 15]);
  if ((p.mood || 60) < 30 && !(r.hungerStrike > curDay())) opts.push(['Hunger strike', 4]);
  const upset = cf ? [] : near.filter(o => (o.mood || 60) < 40);
  if (upset.length >= 2 && (p.mood || 60) < 40) opts.push(['Disturbance', 4]);
  const type = force || wpick(opts);
  if (type === 'Fight' || type === 'Lethal attack') { const o = near.length ? pick(near) : null; if (!o) return startIncident(p, 'Argument'); return startFight(p, o, type === 'Lethal attack'); }
  if (type === 'Attempted escape') return startEscape(p);
  if (type === 'Psychotic episode') return startEpisode(p);
  if (type === 'Assault on staff') {
    const g = guards.filter(g => !g.hurt).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (!g) return startIncident(p, 'Argument');
    if (Math.random() < (['Maximum', 'Insane'].includes(p.rec.cls) || p.rec.traits.includes('Aggressive') ? .12 : .03) && (p.mood || 60) < 40) return killStaff(p, g);
    g.hurt = S.tmin + 60; g.st = 'idle'; g.path = []; g.status = 'Injured — recovering'; g.target = null; g.door = null;
    logIncident(type, p, [], `attacked guard ${g.name}`); toastFn(`${p.name} attacked guard ${g.name}`); alarm(p); return;
  }
  if (type === 'Theft' || type === 'Threatening another inmate') {
    const o = near.length ? pick(near) : null; if (!o) return startIncident(p, 'Argument');
    if (type === 'Theft') { o.n.rec = Math.max(0, o.n.rec - 20); o.rec.stress = (o.rec.stress || 0) + 5; logIncident(type, p, [o], `stole belongings from ${o.name}`); }
    else { o.rec.stress = (o.rec.stress || 0) + (o.rec.cls === 'Protective' ? 18 : 10); logIncident(type, p, [o], `threatened ${o.name}`); }
    alarm(p); return;
  }
  if (type === 'Gambling') { const o = near.length ? pick(near) : null; if (!o) return startIncident(p, 'Argument'); logIncident(type, p, [o], `caught gambling with ${o.name}`, true); alarm(p); alarm(o); return; }
  if (type === 'Threatening staff' || type === 'Bribery attempt') {
    const g = guards.filter(g => !g.hurt).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (!g) return startIncident(p, 'Argument');
    logIncident(type, p, [], type === 'Threatening staff' ? `threatened guard ${g.name}` : `offered guard ${g.name} a bribe, who reported it`); alarm(p); return;
  }
  if (type === 'Drug use') { const item = r.hidden || 'drugs'; r.hidden = null; p.n.health = Math.max(20, p.n.health - 20); r.stress = (r.stress || 0) + 6; logIncident(type, p, [], `was found under the influence (${item.toLowerCase()})`); alarm(p); return; }
  if (type === 'Hunger strike') { r.hungerStrike = curDay() + 1; logIncident(type, p, [], 'refused all meals in protest at their conditions'); toastFn(`${p.name} has gone on hunger strike — improve their mood to end it`); return; }
  if (type === 'Disturbance') {
    const group = [p].concat((near.filter(o => (o.mood || 60) < 40)).slice(0, 5));
    if (group.length < 3) return startIncident(p, 'Property damage');
    money(-750, 'Repairs'); logIncident(type, p, group.slice(1), `${group.length} inmates caused a disturbance in the ${room && room.zone ? ROOMS[room.zone].n.toLowerCase() : 'prison'} ($750 damage)`, true);
    group.forEach(alarm); dispatchGuards(p, 2); toastFn(`Disturbance! ${group.length} inmates are causing trouble — guards are on their way`); return;
  }
  if (type === 'Property damage') { money(-250, 'Repairs'); logIncident(type, p, [], `damaged prison property ($250 repairs)`); alarm(p); return; }
  if (type === 'Refusal to follow instructions') { logIncident(type, p, [], 'refused to follow an officer\'s instructions'); alarm(p); return; }
  const o = near.length ? pick(near) : null;
  logIncident('Argument', p, o ? [o] : [], o ? `argued loudly with ${o.name}` : 'shouted at staff');
  alarm(p); if (o) alarm(o);
}
function alarm(p) { p.alarmUntil = S.tmin + 6; }
function startFight(a, b, lethal) {
  for (const [x, y] of [[a, b], [b, a]]) { x.fight = { o: y, t: S.tmin, agg: x === a, lethal: !!lethal && x === a }; x.task = null; x.path = []; x.status = `Fighting ${y.name}`; x.visit && endVisit(x.visit); }
  goTo(a, tileOf(b)); dispatchGuards(a, 2);
  if (lethal) dispatchGuards(a, 1);
  toastFn(`${lethal ? 'Violent attack! ' + a.name + ' is attacking ' + b.name : 'Fight! ' + a.name + ' and ' + b.name}${guards.length ? ' — guards are on their way' : ' — you have no guards to stop it'}`);
}
function startEscape(p) {
  const tx = Math.floor(p.x / T); let path = null; pathCls = p.rec.cls;
  for (const dx of [0, -8, 8, -16, 16, -26, 26]) { const goal = sidewalk(tx + dx); path = astar(tileOf(p), goal, 'inmate'); if (path) break; }
  if (!path) { logIncident('Attempted escape', p, [], 'looked for a way out but the perimeter held'); toastFn(`${p.name} tried to escape but couldn't find a way out`); alarm(p); return; }
  p.task = null; p.escape = { t: S.tmin }; p.path = path.map(center); p.status = 'Escaping!';
  dispatchGuards(p, 3); toastFn(`Escape attempt! ${p.name} is making a run for it`);
}
function startEpisode(p) {
  p.task = null; p.path = []; p.episode = { t: S.tmin, next: 0 }; p.status = 'Having a psychotic episode';
  dispatchGuards(p, 1); toastFn(`${p.name} is having a psychotic episode`);
}
function dispatchGuards(p, n) {
  const free = guards.filter(g => !g.hurt && g.st !== 'respond' && g.st !== 'search' && g.st !== 'keys').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, n);
  for (const g of free) { if (g.target && g.st === 'toSearch') continue; g.st = 'respond'; g.target = p; g.door = null; g.repath = 0; g.status = p.escape ? `Chasing ${p.name}` : `Responding to ${p.name}`; }
}
function updateIncidentInmate(p, gm) {
  if (p.fight) {
    const f = p.fight, o = f.o;
    if (!inmates.includes(o) || !o.fight) { p.fight = null; p.redo = true; return true; }
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d > T * 1.1 && !p.path.length) goTo(p, tileOf(o));
    if (d <= T * 1.1) { p.path = []; p.dir = Math.atan2(o.y - p.y, o.x - p.x); p.brawl = true; const hit = (o.fight && o.fight.lethal ? 2.6 : f.agg ? .6 : 1.1) * gm; p.n.health = Math.max(f.agg ? 20 : 0, p.n.health - hit); if (!f.agg && p.n.health <= 0) { endFight(o, null); return true; } }
    p.bubble = '!'; p.forcedBubble = true;
    if (f.agg && S.tmin - f.t > (f.lethal ? 50 : 25)) endFight(p, null);
    return true;
  }
  if (p.escape) {
    p.bubble = null; p.status = 'Escaping!';
    if (Math.floor(p.y / T) >= BUILD_ROWS || !p.path.length) {
      if (Math.floor(p.y / T) >= BUILD_ROWS - 1) return escaped(p), true;
      p.escape = null; logIncident('Attempted escape', p, [], 'ran but was cornered'); p.redo = true;
    }
    return true;
  }
  if (p.episode) {
    const e = p.episode; p.bubble = '!'; p.forcedBubble = true;
    if (!p.path.length && now > e.next) { const r = roomAt(tileOf(p)); const t = r ? randFree(r.tiles) : null; if (t != null) goTo(p, t, true); e.next = now + 1500; }
    for (const o of inmates) if (o !== p && o.n && Math.hypot(o.x - p.x, o.y - p.y) < 4 * T) o.n.rec = Math.max(0, o.n.rec - .3 * gm);
    if (S.tmin - e.t > 30) endEpisode(p, null);
    return true;
  }
  return false;
}
function endFight(p, g) {
  const o = p.fight && p.fight.o; const a = p.fight && p.fight.agg ? p : o, b = a === p ? o : p, lethal = !!(a && a.fight && a.fight.lethal);
  for (const x of [p, o]) if (x) { x.fight = null; x.brawl = false; x.redo = true; x.forcedBubble = false; if (x.n.health < 60 && !x.sick) { x.sick = true; } }
  if (!a || !b) return;
  guards.forEach(x => { if (x.target === p || x.target === o) { x.st = 'idle'; x.target = null; } });
  if (b.n.health <= 0) return murder(a, b);
  if (b.n.health < 30 || lethal) return seriousInjury(a, b, g, lethal);
  const pc = b.rec.cls === 'Protective';
  logIncident(pc ? 'Assault on protective custody' : 'Fight', a, [b], `${a.name} ${pc ? 'attacked' : 'fought'} ${b.name}${g ? `; broken up by ${g.name}` : '; it ended on its own with injuries'}`, !pc);
  guards.forEach(x => { if (x.target === p || x.target === o) { x.st = 'idle'; x.target = null; } });
}
function seriousInjury(a, b, g, lethal) {
  b.n.health = Math.min(b.n.health, 18); b.sick = true; b.redo = true; S.m.stats.injuries++; b.rec.stress = (b.rec.stress || 0) + 15;
  logIncident('Serious injury', a, [b], `${a.name} ${lethal ? 'tried to kill' : 'badly hurt'} ${b.name}${g ? `; ${g.name} stopped it` : ''} — ${b.name} needs a doctor`, false);
  toastFn(`Serious injury: ${b.name} was badly hurt by ${a.name} and needs the infirmary`);
}
function murder(a, b) {
  S.m.stats.murders++; money(-10000, 'Penalties');
  const r = a.rec;
  logIncident('Murder', a, [b], `${a.name} killed ${b.name}`, false);
  if (r.cls !== 'DeathRow') { r.life = true; r.release = 0; r.parole = 0; if (r.cls !== 'Insane') r.cls = 'Maximum'; hist(a, 'Charged with murder — now serving a life sentence (maximum security).'); assignCells(); }
  for (const o of inmates) if (o !== a && o !== b && o.rec && Math.hypot(o.x - b.x, o.y - b.y) < 10 * T) o.rec.stress = (o.rec.stress || 0) + 20;
  for (const o of inmates) if (o !== a && o !== b && o.n && Math.hypot(o.x - b.x, o.y - b.y) < 10 * T) o.n.health = Math.max(0, o.n.health - 5);
  hist(b, `Killed by ${a.name}.`); addBody(b, 'inmate', `Killed by ${a.name}`); removeInmate(b, 'Killed');
  toastFn(`Murder: ${b.name} was killed by ${a.name}. $10,000 penalty — ${a.name} now faces a life sentence`);
}
function endEpisode(p, g) {
  p.episode = null; p.redo = true; p.forcedBubble = false;
  if (p.rec.psych != null && psychiatrists.length) p.rec.psych = clamp(p.rec.psych + 5);
  logIncident('Psychotic episode', p, [], g ? `calmed down by ${g.name}` : 'the episode passed on its own');
  guards.forEach(x => { if (x.target === p) { x.st = 'idle'; x.target = null; } });
}
function caught(p, g) {
  p.escape = null; p.path = []; p.redo = true;
  logIncident('Attempted escape', p, [], `ran for the fence and was caught by ${g.name}`); toastFn(`${g.name} caught ${p.name}`);
  guards.forEach(x => { if (x.target === p) { x.st = 'idle'; x.target = null; } });
}
function escaped(p) {
  logIncident('Attempted escape', p, [], 'got out of the prison'); S.m.stats.escapes++; money(-5000, 'Penalties');
  removeInmate(p, 'Escaped'); toastFn(`${p.name} escaped! $5,000 penalty — build a perimeter wall or fence`);
  guards.forEach(x => { if (x.target === p) { x.st = 'idle'; x.target = null; } });
}
function removeInmate(p, why) {
  const r = p.rec; inmates = inmates.filter(x => x !== p);
  S.m.released.unshift({ id: r.id, name: p.name, cls: r.cls, d: curDay(), why, certs: r.certs.length, inc: r.inc }); if (S.m.released.length > 150) S.m.released.length = 150;
  if (selected === p) { selected = null; showInfo(); }
  if (p.visit) endVisit(p.visit); assignCells();
}
/* guards responding to fights, escapes and episodes */
function updateResponder(g, dt) {
  const p = g.target; if (!p || !inmates.includes(p) || !(p.fight || p.escape || p.episode)) { g.st = 'idle'; g.target = null; return; }
  const d = Math.hypot(p.x - g.x, p.y - g.y);
  if (d < T * 1.2) { g.path = []; if (p.fight) endFight(p, g); else if (p.escape) caught(p, g); else endEpisode(p, g); return; }
  if (now > (g.repath || 0)) { g.repath = now + (p.escape ? 400 : 900); if (!goTo(g, tileOf(p))) { const n = nbrs(tileOf(p)).find(t => !blocked(t, 'staff')); if (n != null) goTo(g, n); } }
}

/* ---------- Escorts to solitary ---------- */
function updateEscort(g, dt) {
  const p = g.target; if (!p || !inmates.includes(p) || !p.escort) { g.st = 'idle'; g.target = null; return; }
  if (p.escort.walking) {
    if (now > (g.repath || 0)) { g.repath = now + 600; const n = tileOf(p); if (Math.hypot(p.x - g.x, p.y - g.y) > T * 1.5) goTo(g, n); }
    g.status = p.escort.why === 'area' ? `Escorting ${p.name} back to their cell` : `Escorting ${p.name} to solitary`; return;
  }
  if (Math.hypot(p.x - g.x, p.y - g.y) < T * 1.6) {
    g.path = []; p.escort.walking = true;
    if (p.escort.why === 'area') { if (!goTo(p, p.escort.to ?? p.home, false, 'staff')) { p.escort = null; p.escortHome = true; p.redo = true; g.st = 'idle'; g.target = null; return; } p.status = `Being escorted back to their cell by ${g.name}`; return; }
    if (!goTo(p, p.sol, false, 'staff')) { p.escort = null; g.st = 'idle'; g.target = null; p.sol = null; liftPunishment(p, 'Solitary'); punish(p, 'Cell lockdown', 24, 'no way to reach solitary'); return; }
    p.status = `Being escorted to solitary by ${g.name}`;
  } else if (now > (g.repath || 0)) { g.repath = now + 900; goTo(g, tileOf(p)) || (() => { const n = nbrs(tileOf(p)).find(t => !blocked(t, 'staff')); if (n != null) goTo(g, n); })(); }
}
function needEscort() { return inmates.find(p => p.escort && !p.escort.walking && !guards.some(g => g.target === p && g.st === 'escort')); }

/* ---------- Shakedowns ---------- */
function startShakedown(manual) {
  const cells = validRooms(R.CELL).filter(r => inmates.some(p => r.beds.includes(p.home)));
  if (!cells.length) { if (manual) toastFn('No occupied cells to search'); return; }
  if (!guards.filter(g => !g.hurt).length) { if (manual) toastFn('You need guards to search cells'); return; }
  shake = { queue: cells.map(r => ({ beds: r.beds.slice(), tile: randFree(r.tiles, 'staff') ?? r.tiles[0] })), total: cells.length, done: 0, found: 0 };
  S.m.lastShake = curDay(); toastFn(`Guards are searching ${cells.length} cell${cells.length > 1 ? 's' : ''} for contraband`);
}
function updateShakeGuard(g, dt) {
  if (g.st === 'toShake') { if (!g.path.length) { g.st = 'shake'; g.t = 3; g.status = 'Searching a cell'; } return true; }
  if (g.st === 'shake') {
    g.t -= dt; if (g.t > 0) return true;
    const job = g.shakeJob; g.st = 'idle'; g.shakeJob = null; shake && shake.done++;
    for (const p of inmates.filter(p => job.beds.includes(p.home) && p.rec && p.rec.hidden)) {
      const item = p.rec.hidden; p.rec.hidden = null; if (shake) shake.found++;
      logIncident('Contraband', p, [], `${g.name} found ${item} in their cell`);
    }
    if (shake && shake.done >= shake.total) { toastFn(`Cell search complete: ${shake.total} cell${shake.total > 1 ? 's' : ''} searched, ${shake.found} item${shake.found === 1 ? '' : 's'} of contraband found`); shake = null; }
    return true;
  }
  if (shake && shake.queue.length) {
    const job = shake.queue.shift();
    if (goTo(g, job.tile)) { g.st = 'toShake'; g.shakeJob = job; g.status = 'Going to search a cell'; return true; }
    shake.done++; if (shake.done >= shake.total) { toastFn(`Cell search complete: ${shake.found} item${shake.found === 1 ? '' : 's'} found`); shake = null; }
  }
  return false;
}

/* ---------- Programs ---------- */
function chooseProgram(p) {
  const r = p.rec; if (r.cls === 'DeathRow') return; if (r.prog || curDay() < (r.progRetry || 0)) return;
  const opts = PROG_NAMES.filter(n => PROGS[n].elig.includes(r.cls) && (PROGS[n].repeat || !r.certs.includes(PROGS[n].cert))).map(n => {
    let w = 1; if (n === 'Anger management' && r.traits.includes('Aggressive')) w = 4; if (n === 'Psychiatric treatment') w = 6; if (n === 'Vocational training' && r.traits.includes('Hardworking')) w = 3; if (n === 'Education' && r.traits.includes('Introverted')) w = 2; return [n, w];
  });
  if (!opts.length) return;
  if (Math.random() < (r.traits.includes('Rebellious') ? .5 : .2) && r.cls !== 'Insane') { r.progRetry = curDay() + 2; hist(p, 'Not interested in any program right now.'); return; }
  r.prog = wpick(opts); r.progH = 0; hist(p, `Signed up for ${r.prog}.`);
}
function seatsIn(r) {
  if (r.zone === 9) return objTiles([r], 'chair').filter(t => !blocked(t, 'seat'));
  return objTiles([r], 'workbench').flatMap(t => nbrs(t).filter(n => r.tiles.includes(n) && !blocked(n, 'seat')).slice(0, 1));
}
function startSessions() {
  endSessions();
  const pool = { teacher: teachers.slice(), psychologist: psychologists.slice(), psychiatrist: psychiatrists.slice() };
  const want = inmates.filter(p => housed(p) && actOf(p) === 'Programs' && p.home != null && p.rec.prog && !p.sol && !confined(p) && !busyInmate(p) && !p.sick);
  for (const room of validRooms(9).concat(validRooms(8))) {
    const seats = seatsIn(room); if (!seats.length) continue;
    const mayEnter = p => { pathCls = p.rec.cls; return room.tiles.some(t => !restricted(t)); };
    const counts = {}; for (const p of want) if (!p.session && PROGS[p.rec.prog].room === room.zone && mayEnter(p)) counts[p.rec.prog] = (counts[p.rec.prog] || 0) + 1;
    const prog = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).find(n => pickStaff(pool[PROGS[n].staff], room) >= 0);
    if (!prog) continue;
    const st = pool[PROGS[prog].staff].splice(pickStaff(pool[PROGS[prog].staff], room), 1)[0]; const desk = objTiles([room], room.zone === 9 ? 'desk' : 'workbench')[0];
    const spot = desk != null ? nbrs(desk).find(t => room.tiles.includes(t) && !blocked(t, 'staff') && !seats.includes(t)) : null;
    const s = { room, prog, staff: st, seats: [] }; st.session = s; goTo(st, spot ?? randFree(room.tiles, 'staff') ?? tileOf(st), false); st.status = `Heading to teach ${prog}`;
    for (const p of want.filter(p => !p.session && p.rec.prog === prog && mayEnter(p)).slice(0, seats.length)) { p.session = s; s.seats.push(p); p.redo = true; }
    sessions.push(s);
  }
}
function endSessions() { for (const s of sessions) { s.staff.session = null; s.seats.forEach(p => { p.session = null; }); } sessions = []; }
function classTask(p) { const s = p.session, k = s.seats.indexOf(p), seats = seatsIn(s.room).concat(objTiles([s.room], 'chair')); const t = seats[k % Math.max(1, seats.length)] ?? randFree(s.room.tiles); return setTask(p, { kind: 'class', tile: t, label: `Going to ${p.rec.prog}` }); }
function updateClass(p, gm) {
  const s = p.session; if (!s || !sessions.includes(s)) { p.redo = true; return; }
  const st = s.staff, here = !st.path.length && s.room.tiles.includes(tileOf(st));
  const P = PROGS[p.rec.prog];
  if (!here) { p.status = `Waiting for the ${st.kind} — ${p.rec.prog}`; return; }
  p.rec.progH += gm / 60; p.n.rec = Math.min(100, p.n.rec + .2 * gm);
  if (p.rec.cls === 'Insane' || p.rec.prog === 'Psychiatric treatment') p.rec.psych = clamp((p.rec.psych ?? 50) + gm / 60 * 4);
  p.status = `In class: ${p.rec.prog} (${p.rec.progH.toFixed(1)} of ${P.hrs} h)`;
  if (p.rec.progH >= P.hrs) {
    const r = p.rec; r.certs.push(P.cert); r.beh = clamp(r.beh + P.beh); r.paroleBonus = (r.paroleBonus || 0) + P.par;
    if (r.prog === 'Psychiatric treatment' && r.psych != null) r.psych = clamp(r.psych + 15);
    hist(p, `Completed ${r.prog} — earned a ${P.cert}.`); toastFn(`${p.name} completed ${r.prog}! $500 rehabilitation grant`);
    money(500, 'Grants'); S.m.stats.certs++; r.prog = null; r.progH = 0; r.progRetry = curDay() + 1;
    s.seats = s.seats.filter(x => x !== p); p.session = null; p.redo = true;
  }
}
function updateTeacher(t, dt) {
  if (t.session) {
    const s = t.session; if (!sessions.includes(s)) { t.session = null; return; }
    t.teaching = !t.path.length; t.status = t.teaching ? `Teaching ${s.prog} (${s.seats.length} inmate${s.seats.length === 1 ? '' : 's'})` : `Heading to teach ${s.prog}`; return;
  }
  t.teaching = false;
  const role = { teacher: 'Waiting for the next class', psychologist: 'Waiting for the next session', psychiatrist: 'Seeing patients between sessions' }[t.kind];
  const room = postRoom(t) || validRooms(13)[0] || validRooms(14)[0] || validRooms(9)[0];
  t.status = room ? role : `${role} — no staff room or office`;
  if (!t.path.length && Math.random() < dt * .15) goTo(t, room ? (randFree(room.tiles, 'staff') ?? tileOf(t)) : sidewalk(10 + Math.floor(Math.random() * 10)), true);
}

/* ---------- Parole, release and death row ---------- */
function paroleScore(p) {
  const r = p.rec, recent = r.incDays.filter(d => d > curDay() - 7).length;
  let s = 40 + (r.beh - 50) * .6 + (r.paroleBonus || 0) + Math.min(10, (r.jobH || 0) / 2) - recent * 12 - r.sev * 4 + ((p.mood || 60) - 50) * .2;
  if (r.pun.some(x => x.until > S.tmin && x.s !== 'Warning')) s -= 10;
  if (r.cls === 'Insane') s += ((r.psych ?? 50) - 55) * .5;
  return Math.round(clamp(s));
}
// death row appeal hearings: the inmate is escorted to the office for the ruling, then back to their cell
// executions: the inmate is escorted to the execution room at midday on the set date
function startExecutions() {
  const due = inmates.filter(p => housed(p) && p.rec.appeal && p.rec.appeal.exec && p.rec.appeal.execDue && !p.execTrip && curDay() >= p.rec.appeal.exec);
  if (!due.length) return;
  const room = validRooms(R.EXECUTION)[0];
  if (!room) { toastFn(`${due.length} execution${due.length > 1 ? 's are' : ' is'} postponed — the prison has no Execution room (an execution table and 2 witness chairs)`); return; }
  const table = objTiles([room], 'gurney')[0];
  for (const p of due) {
    p.execTrip = { tile: table }; p.task = null; p.redo = true;
    const g = guards.filter(g => !g.hurt && g.st !== 'respond' && g.st !== 'escort').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (g) { g.st = 'attend'; g.target = p; g.door = null; goTo(g, randFree(room.tiles, 'staff') ?? room.tiles[0]); g.status = `Escorting ${p.name} to the execution room`; }
    toastFn(`${p.name} is being taken to the execution room`);
  }
}
function startAppealHearings() {
  const due = inmates.filter(p => housed(p) && p.rec.appeal && p.rec.appeal.hearing && !p.appealTrip);
  if (!due.length) return;
  const off = validRooms(R.OFFICE)[0] || validRooms(R.VISITATION)[0];
  for (const p of due) {
    const t = off ? (randFree(off.tiles, 'staff') ?? off.tiles[0]) : null;
    if (t == null) { p.rec.appeal.hearing = null; processAppeal(p, curDay()); continue; }
    p.appealTrip = { tile: t }; p.task = null; p.redo = true;
    toastFn(`${p.name} is being escorted to their ${APPEAL_STAGES[p.rec.appeal.stage].toLowerCase()} hearing`);
  }
}
function holdHearings(force) {
  const day = curDay(), due = inmates.filter(p => housed(p) && p.rec.parole && !p.rec.life && day >= p.rec.parole);
  if (!due.length) { if (force) toastFn('No inmates are due a parole hearing'); return; }
  if (!validRooms(14).length) { toastFn(`${due.length} inmate${due.length > 1 ? 's are' : ' is'} due a parole hearing — build an Office (desk + filing cabinet) for the parole board`); return; }
  let a = 0, c = 0, dn = 0;
  for (const p of due) {
    const r = p.rec, s = paroleScore(p); r.hearings++;
    const A = S.m.paroleAt ?? 60, Cn = A - 15;
    let out = s >= A ? 'Approved' : s >= Cn ? 'Continued' : 'Denied';
    if (out === 'Continued' && !S.m.paroleStrict && Math.random() < .3) out = s >= A - 8 ? 'Approved' : 'Denied';
    if (r.cls === 'Insane' && (r.psych ?? 0) < 55 && out === 'Approved') out = 'Continued';
    S.m.parole.unshift({ d: day, id: r.id, name: p.name, cls: r.cls, score: s, out }); if (S.m.parole.length > 150) S.m.parole.length = 150;
    if (out === 'Approved') { a++; S.m.stats.paroled++; hist(p, `Parole board: approved (score ${s}).`); money(800, 'Grants'); release(p, 'Paroled'); }
    else if (out === 'Continued') { c++; r.parole = day + 3; hist(p, `Parole board: continued for review in 3 days (score ${s}).`); }
    else { dn++; r.parole = day + 7; hist(p, `Parole board: denied (score ${s}). Next hearing in 7 days.`); }
  }
  toastFn(`Parole board: ${a} approved, ${c} continued, ${dn} denied${a ? ` · $${a * 800} early-release savings` : ''}`);
}
function release(p, why) {
  p.leaving = why; p.home = null; p.task = null; p.session = null; p.sol = null; p.rec.pun = []; p.status = why === 'Paroled' ? 'Paroled — walking out' : 'Sentence served — walking out';
  if (p.visit) endVisit(p.visit);
  goTo(p, sidewalk(Math.floor(COLS / 2) + 6), false, 'staff') || (p.path = []);
  if (why === 'Sentence served') S.m.stats.served++;
  hist(p, why === 'Paroled' ? 'Released on parole.' : 'Released after serving the sentence.');
  assignCells();
}
function dailyRecords(day) {
  for (const p of inmates.slice()) {
    if (!housed(p)) continue; const r = p.rec;
    if (r.cls !== 'DeathRow' && !r.life && r.release && day >= r.release) { toastFn(`${p.name} has served their sentence and is being released`); release(p, 'Sentence served'); continue; }
    if (r.cls === 'Insane') r.psych = clamp((r.psych ?? 50) - 4 + psychiatrists.length * 2 + (confined(p) ? 4 : 0));
    mentalHealthDaily(p);
    if (!inmates.includes(p)) continue;
    if (r.cls === 'DeathRow') { const a = r.appeal; if (a && !a.exec && day >= a.next) a.hearing = day; else processAppeal(p, day); if (r.prog) { r.prog = null; r.progH = 0; } }
    if (!r.prog) chooseProgram(p);
    if (!r.hidden && p.visitedToday && Math.random() < .08) r.hidden = pick(CONTRABAND);
    p.visitedToday = false;
    if (!r.incDays.some(d => d > day - 3)) r.beh = clamp(r.beh + 1);
  }
}
/* ---------- Mental health: long strain can lead to a breakdown; treatment can bring them back ---------- */
function mentalHealthDaily(p) {
  const r = p.rec, mood = p.mood ?? 60;
  if (r.cls === 'Insane') {
    if (!r.prevCls) return;
    r.wellDays = (r.psych >= 80 && psychiatrists.length) ? (r.wellDays || 0) + 1 : 0;
    if (r.wellDays >= 3) {
      const back = r.prevCls; r.cls = back; r.prevCls = null; r.wellDays = 0; r.stress = 0; if (r.prog === 'Psychiatric treatment') { r.prog = null; r.progH = 0; }
      hist(p, `A psychiatrist cleared them as recovered — returned to ${CLS_L[back].toLowerCase()}.`); toastFn(`${p.name} has recovered and returns to ${CLS_L[back].toLowerCase()}`); p.redo = true; assignCells();
    }
    return;
  }
  if (r.cls === 'DeathRow') return;
  let d = 0;
  if (mood < 25) d += 12; else if (mood < 40) d += 5; else if (mood > 60) d -= 6;
  const sol = r.pun.find(x => x.s === 'Solitary' && x.until > S.tmin);
  if (sol) d += sol.until >= PERM_UNTIL ? 12 : 8;
  if (r.traits.includes('Anxious') && d > 0) d *= 1.5;
  if (r.traits.includes('Calm') && d > 0) d *= .6;
  d -= Math.min(6, psychiatrists.length * 2);
  r.stress = clamp((r.stress || 0) + d);
  if (r.stress >= 60 && Math.random() < (r.stress - 55) / 400) breakdown(p);
}
function breakdown(p) {
  const r = p.rec; r.prevCls = r.cls; r.cls = 'Insane'; r.dx = pick(INSANE_DX); r.psych = ri(20, 35); r.stress = 0; r.wellDays = 0;
  if (r.prog) { r.prog = null; r.progH = 0; } if (r.job) leaveJob(p, 'mental health breakdown');
  hist(p, `Had a mental health breakdown — diagnosed with ${r.dx.toLowerCase()} and reclassified as criminally insane.`);
  toastFn(`${p.name} had a breakdown and is now criminally insane — they need a criminally insane cell and a psychiatrist`);
  p.redo = true; assignCells(); chooseProgram(p);
}
function appealOdds(p) {
  const r = p.rec, a = r.appeal; let pr = [.1, .07, .06, .04][a.stage] || .04;
  pr += a.legal * .05; if (a.stage === 3 && a.support) pr += .1; if (r.beh > 70) pr += .03; if (r.certs.includes(PROGS['Psychiatric treatment'].cert)) pr += .03; if (r.inc > 3) pr -= .03;
  return clamp(pr, .01, .6);
}
function processAppeal(p, day) {
  const r = p.rec, a = r.appeal; if (!a) return;
  if (a.exec) {
    if (day < a.exec) return;
    if (!a.execReady) { a.execDue = true; return; } // carried out during the day in the execution room
    a.execReady = false; a.execDue = false;
    if (Math.random() < .05 + a.legal * .02) { a.exec = null; a.stage = 2; a.next = day + ri(5, 9); a.log.unshift({ d: day, x: 'Last-minute stay granted by the court. New federal review scheduled.' }); hist(p, 'Execution stayed by the court.'); toastFn(`The court stayed the execution of ${p.name}`); return; }
    a.log.unshift({ d: day, x: 'Sentence carried out.' }); hist(p, 'Death sentence carried out.'); S.m.stats.executions++;
    inmates.forEach(o => { if (o !== p && o.n && o.rec && o.rec.cls === 'DeathRow') o.n.family = Math.max(0, o.n.family - 15); });
    toastFn(`Death sentence carried out: ${p.name} (${r.id})`); addBody(p, 'inmate', 'Executed'); removeInmate(p, 'Executed'); return;
  }
  if (day < a.next) return;
  const stage = APPEAL_STAGES[a.stage];
  if (Math.random() < appealOdds(p)) {
    a.log.unshift({ d: day, x: `${stage}: granted. Sentence commuted to life imprisonment.` }); hist(p, `${stage} granted — sentence commuted to life.`);
    r.cls = 'Maximum'; r.life = true; r.parole = 0; r.appeal.done = true; S.m.stats.commuted++; p.redo = true; assignCells();
    toastFn(`${p.name}'s death sentence was commuted to life — they move to a maximum security cell${p.home == null ? ' (none free: mark a cell as Maximum or General)' : ''}`);
    r.appeal = null; return;
  }
  a.log.unshift({ d: day, x: `${stage}: denied.` }); hist(p, `${stage} denied.`);
  if (a.stage < 3) { a.stage++; a.next = day + ri(4, 7); toastFn(`${p.name}: ${stage.toLowerCase()} denied — next: ${APPEAL_STAGES[a.stage].toLowerCase()}`); }
  else { a.exec = day + 3; toastFn(`${p.name}: clemency denied. Execution date set for day ${a.exec}`); }
}

/* ---------- Day end: money and records ---------- */
function newDay(day) {
  const m = S.m;
  let fund = 0; for (const p of inmates) if (p.rec && !p.leaving) fund += FUND_RATE[p.rec.cls] || 75;
  const wageList = [[workers, WAGE.worker], [guards, WAGE.guard], [cooks, WAGE.cook], [doctors, WAGE.doctor], [teachers, WAGE.teacher], [psychologists, WAGE.psychologist], [psychiatrists, WAGE.psychiatrist]];
  const wages = wageList.reduce((s, [l, w]) => s + l.length * w, 0);
  money(fund, 'Government funding'); money(-wages, 'Wages');
  jobsDaily();
  m.hist.unshift({ d: day - 1, inc: m.day.inc, exp: m.day.exp, incN: m.day.incN || 0, bal: Math.round(S.money), pop: inmates.length });
  if (m.hist.length > 30) m.hist.length = 30;
  m.day = { inc: {}, exp: {} };
  dailyIllness(); dailyRecords(day); reclassDaily();
  if (m.shake === 'daily' || (m.shake === 'every3' && day - (m.lastShake || 0) >= 3)) m.wantShake = true;
  toastFn(`Day ${day}: ${fmt(fund)} funding, ${fmt(wages)} wages`);
}
function onHourManage(h) {
  cctvHourly();
  rollIncidents(); jobsHourly();
  const ph = (h + 23) % 24, now = inmates.filter(p => housed(p) && actOf(p, h) === 'Programs'), fresh = now.some(p => actOf(p, ph) !== 'Programs');
  if (now.length && (fresh || !sessions.length)) startSessions();
  else if (!now.length && sessions.length) endSessions();
  if (h === 10) holdHearings(false);
  if (h === 11) startAppealHearings();
  if (h === 12) startExecutions();
  if (h === 14 && S.m.wantShake) { S.m.wantShake = false; startShakedown(false); }
}

/* ---------- Test mode tools ---------- */
function testSpawn(cls, n) {
  for (let k = 0; k < n; k++) { const p = person('inmate', (Math.floor(COLS / 2) + .5 + k) * T, (BUILD_ROWS + .5) * T); p.home = null; p.processed = false; p.intake = 'new'; p.n = freshNeeds(); makeRecord(p, cls); inmates.push(p); }
  toastFn(`${n} ${CLS_L[cls].toLowerCase()} inmate${n > 1 ? 's' : ''} arrived at the gate`);
}
function testBuildAll(quiet) { let n = 0; for (let pass = 0; pass < 4; pass++) for (const j of S.jobs.slice()) if (jobReady(j)) { completeJob(j); n++; } releaseAllJobs(); S.pallets = []; if (!quiet) toastFn(`Built ${n} pieces instantly`); }
function testIncident(type) {
  const c = inmates.filter(eligibleInc); if (!c.length) { toastFn('No inmates free to start an incident'); return; }
  let p = pick(c); if (type === 'Psychotic episode') { const ci = c.filter(x => x.rec.cls === 'Insane'); if (ci.length) p = pick(ci); }
  if (type === 'Fight' || type === 'Lethal attack') { const room = roomAt(tileOf(p)); const o = c.find(x => x !== p && roomAt(tileOf(x)) === room) || c.find(x => x !== p); if (!o) { toastFn('Need two inmates for a fight'); return; } return startFight(p, o, type === 'Lethal attack'); }
  if (type === 'Murder of a guard') { const g = guards.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (!g) { toastFn('No guards'); return; } return killStaff(p, g); }
  startIncident(p, type);
}
function testSkip(mins) {
  const before = curDay(); S.tmin += mins; const after = curDay();
  for (let d = before + 1; d <= after; d++) newDay(d);
  lastDay = after; inmates.forEach(p => p.redo = true);
}

// Supermax: 23-hour lockdown — one hour in the yard, meals brought to the cell
function supermaxRegime() { const r = Array(24).fill('Lockup'); [0, 1, 2, 3, 4, 5, 6, 22, 23].forEach(h => r[h] = 'Sleep'); r[15] = 'Yard'; return r; }
