/* ================= Staff posts: choose which room each staff member works in ================= */
const POST_ROOMS = { cook: [4], doctor: [10], teacher: [9, 8], psychologist: [9], psychiatrist: [9], guard: 'any' };
const POST_ROLES = [['cook', 'Cooks', () => cooks], ['doctor', 'Doctors', () => doctors], ['teacher', 'Teachers', () => teachers], ['psychologist', 'Psychologists', () => psychologists], ['psychiatrist', 'Psychiatrists', () => psychiatrists], ['guard', 'Guards', () => guards]];
let pickPost = null;
const postOk = (kind, r) => !!r && r.valid && r.zone && (POST_ROOMS[kind] === 'any' || POST_ROOMS[kind].includes(r.zone));
function postRoom(s) { if (s.post == null) return null; const r = roomAt(s.post); return postOk(s.kind, r) ? r : null; }
function postChoices(kind) { return rooms.filter(r => postOk(kind, r) && r.zone !== R.DELIVERIES).sort((a, b) => a.zone - b.zone || a.tiles[0] - b.tiles[0]); }
function roomLabel(r) {
  const same = rooms.filter(q => q.zone === r.zone && q.valid).sort((a, b) => a.tiles[0] - b.tiles[0]), n = same.indexOf(r) + 1;
  const c = {}; for (const t of r.tiles) if (S.acc[t]) c[S.acc[t]] = (c[S.acc[t]] || 0) + 1; const top = Object.keys(c).sort((a, b) => c[b] - c[a])[0];
  return `${ROOMS[r.zone].n}${same.length > 1 ? ' ' + n : ''}${top ? ' · ' + areaName(+top) + ' area' : ''}`;
}
// cooks without a post spread across kitchens; each kitchen serves its nearest canteen
function cookKitchen(c) { const own = postRoom(c); if (own) return own; const kit = validRooms(R.KITCHEN).sort((a, b) => a.tiles[0] - b.tiles[0]); if (!kit.length) return null; const free = cooks.filter(o => !postRoom(o)); const load = kit.map(k => cooks.filter(o => postRoom(o) === k).length); const k0 = free.indexOf(c); const order = kit.map((k, i) => i).sort((a, b) => load[a] - load[b]); return kit[order[(k0 < 0 ? 0 : k0) % order.length]]; }
function nearestCanteen(k) { const can = validRooms(R.CANTEEN).filter(r => objTiles([r], 'serving').length); if (!can.length) return null; return can.sort((a, b) => Math.hypot(a.cx - k.cx, a.cy - k.cy) - Math.hypot(b.cx - k.cx, b.cy - k.cy))[0]; }
function canUseRoom(p, r) { pathCls = p.rec ? p.rec.cls : null; return r.tiles.some(t => !restricted(t)); }
function pickStaff(list, room) { let i = list.findIndex(s => postRoom(s) === room); if (i < 0) i = list.findIndex(s => !postRoom(s)); return i; }
function openPosts() {
  let h = '';
  for (const [kind, label, list] of POST_ROLES) {
    const L = list(); if (!L.length) continue; const ch = postChoices(kind);
    h += `<h3 style="margin-top:12px">${label}</h3>` + L.map((s, i) => `<div class="srow"><div><b>${esc(s.name)}</b><div class="mut small">${esc(s.status || '')}</div></div><select data-post="${kind}|${i}" aria-label="Where ${esc(s.name)} works"><option value="">${kind === 'guard' ? 'Anywhere (patrol)' : 'Anywhere (automatic)'}</option>${ch.map(r => `<option value="${r.tiles[0]}" ${postRoom(s) === r ? 'selected' : ''}>${esc(roomLabel(r))}</option>`).join('')}</select></div>`).join('');
  }
  openSheet(`<h2>Where staff work</h2><p class="mut small">Pick a room for each staff member. Cooks work in their kitchen and fill the nearest canteen; doctors stay in their infirmary; teachers and therapists run classes in their room; guards patrol their room but still run to emergencies anywhere. You can also tap a staff member on the map and choose <b>Assign to a room</b>.</p>${h || '<p class="mut">Hire some staff first.</p>'}`);
}
document.addEventListener('change', e => {
  const sel = e.target.closest('[data-post]'); if (!sel) return;
  const [kind, i] = sel.dataset.post.split('|'), s = POST_ROLES.find(r => r[0] === kind)[2]()[+i]; if (!s) return;
  s.post = sel.value === '' ? null : +sel.value; s.path = []; s.st = s.st === 'idle' || s.st === 'patrol' ? s.st : s.st; markDirty();
  toastFn(s.post == null ? `${s.name} now works anywhere` : `${s.name} now works in ${roomLabel(postRoom(s))}`);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-posts],[data-assign],[data-unassign]'); if (!b) return;
  if (b.dataset.posts) return openPosts();
  if (b.dataset.assign && selected) { pickPost = selected; $('#hint').textContent = `Tap the room where ${selected.name} should work (${POST_ROOMS[selected.kind] === 'any' ? 'any room' : POST_ROOMS[selected.kind].map(z => ROOMS[z].n.toLowerCase()).join(' or ')}). Press Esc to cancel.`; }
  if (b.dataset.unassign && selected) { selected.post = null; infoKey = ''; showInfo(); markDirty(); toastFn(`${selected.name} now works anywhere`); }
});
function placePost(tile) {
  const s = pickPost; pickPost = null; $('#hint').textContent = hintText(); if (!s) return;
  const r = tile == null ? null : roomAt(tile);
  if (!postOk(s.kind, r)) { toastFn(r ? `${s.name} can't work in a ${ROOMS[r.zone] ? ROOMS[r.zone].n.toLowerCase() : 'room like that'}${r.valid ? '' : ' that isn\'t finished'}` : 'Assignment cancelled'); return; }
  s.post = tile; s.path = []; markDirty(); selected = s; infoKey = ''; showInfo(); toastFn(`${s.name} now works in ${roomLabel(r)}`);
}
