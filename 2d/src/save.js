/* ================= Saving: Claude account, Firebase account, or this browser ================= */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const timeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
const FIREBASE_CONFIG = { apiKey: 'AIzaSyBfmX12kMUs0B4_DVfFRx-H6IzXF1ps964', authDomain: 'prison-authority.firebaseapp.com', projectId: 'prison-authority', storageBucket: 'prison-authority.firebasestorage.app', messagingSenderId: '720214245770', appId: '1:720214245770:web:8bccb648283cf592124873' };
const FB_VER = '12.17.1';
const FB = { ok: false, failed: false, user: null, F: null, auth: null, db: null };
async function fbLoad() {
  const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
  const [appM, authM, fsM] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
  const app = appM.initializeApp(FIREBASE_CONFIG);
  FB.F = Object.assign({}, authM, fsM); FB.auth = authM.getAuth(app); FB.db = fsM.getFirestore(app); FB.ok = true;
  await new Promise(res => { let first = true; authM.onAuthStateChanged(FB.auth, u => { FB.user = u; if (first) { first = false; res(); } else { Store.useAuth(); if (!S || $('#title').classList.contains('show')) showTitle(); } }); });
}
function fbCol(path) {
  const F = FB.F, db = FB.db;
  return {
    doc(id) { const r = F.doc(db, path + '/' + id); return { get: async () => { const s = await F.getDoc(r); return { exists: s.exists(), data: () => s.data() }; }, set: d => F.setDoc(r, d), delete: () => F.deleteDoc(r) }; },
    where(f, op, v) { return { get: async () => { const s = await F.getDocs(F.query(F.collection(db, path), F.where(f, op, v))); return { docs: s.docs.map(d => ({ data: () => d.data() })) }; } }; }
  };
}
function fbErr(e) {
  const c = (e && e.code) || '';
  const m = { 'auth/invalid-credential': 'Wrong email or password.', 'auth/wrong-password': 'Wrong email or password.', 'auth/user-not-found': 'No account with that email.', 'auth/email-already-in-use': 'An account with that email already exists — try signing in.', 'auth/weak-password': 'Password must be at least 6 characters.', 'auth/invalid-email': 'That email address is not valid.', 'auth/missing-password': 'Enter a password.', 'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.', 'auth/popup-closed-by-user': 'Google sign-in was closed before finishing.', 'auth/popup-blocked': 'Your browser blocked the Google sign-in window.', 'auth/unauthorized-domain': 'This website is not authorized in Firebase (Authentication → Settings → Authorized domains).', 'auth/operation-not-allowed': 'This sign-in method is turned off in Firebase.', 'permission-denied': 'Firebase refused access to your saves. Check the Firestore rules.', 'auth/network-request-failed': 'Network error — check your connection.' };
  return m[c] || (e && e.message) || String(e);
}
const Store = {
  mode: 'none', db: null, uid: null, localOK: false, saving: false, pending: false, lastSaved: 0,
  remote() { return this.mode === 'cloud' || this.mode === 'firebase'; },
  useAuth() { if (this.mode === 'cloud') return; if (FB.user) { this.mode = 'firebase'; this.uid = FB.user.uid; } else { this.mode = this.localOK ? 'local' : 'none'; this.uid = null; } },
  describe() { return this.mode === 'cloud' ? 'Saved to your Claude account' : this.mode === 'firebase' ? `Saved to your account (${FB.user.email || 'Google'})` : this.mode === 'local' ? 'Saved in this browser' : 'Saving unavailable here'; },
  async init() {
    try {
      for (let k = 0; k < 15 && !(window.claude && window.claude.use); k++) await sleep(100);
      if (window.claude && window.claude.use) {
        const [db, user] = await Promise.all([timeout(window.claude.use('db'), 10000), timeout(window.claude.use('user'), 10000)]);
        if (db && user) { const id = await timeout(user.id(), 10000); if (id) { this.db = db; this.uid = id; this.mode = 'cloud'; return; } }
      }
    } catch (e) { console.warn('Claude storage unavailable', e); }
    try { localStorage.setItem('__pa2', '1'); localStorage.removeItem('__pa2'); this.localOK = true; } catch (e) { }
    try { await Promise.race([fbLoad(), sleep(9000).then(() => { throw new Error('timeout'); })]); } catch (e) { FB.failed = true; FB.ok = false; }
    this.useAuth();
  },
  col() { return this.mode === 'firebase' ? fbCol('users/' + this.uid + '/prisons2d') : this.db.collection('data/users/' + this.uid); },
  async list() {
    if (this.remote()) { const q = await this.col().where('kind', '==', 'pa2meta').get(); return q.docs.map(d => d.data()).sort((a, b) => b.updated - a.updated); }
    if (this.mode === 'local') { const out = []; for (let k = 0; k < localStorage.length; k++) { const key = localStorage.key(k); if (key.startsWith('pa2_meta_')) try { out.push(JSON.parse(localStorage.getItem(key))); } catch (e) { } } return out.sort((a, b) => b.updated - a.updated); }
    return [];
  },
  async save() {
    if (!S || this.mode === 'none') return;
    if (this.saving) { this.pending = true; return; }
    this.saving = true; setSaveText('Saving…');
    try {
      const json = serialize(); const slot = S.id;
      const meta = { kind: 'pa2meta', slot, name: S.name, day: Math.floor(S.tmin / 1440) + 1, inmates: inmates.length, money: Math.round(S.money), size: S.cols + '×' + S.rows, updated: Date.now() };
      if (this.remote()) {
        const col = this.col(); const m0 = await col.doc('pa2m-' + slot).get(); const prev = m0.exists ? m0.data() : { gen: 1, n0: 0, n1: 0 };
        const gen = (prev.gen + 1) % 2, CHK = this.mode === 'firebase' ? 400000 : 90000, n = Math.ceil(json.length / CHK);
        for (let k = 0; k < n; k++) await col.doc(`pa2c-${slot}-g${gen}-${k}`).set({ kind: 'pa2chunk', d: json.slice(k * CHK, (k + 1) * CHK) });
        Object.assign(meta, { gen, chunks: n, n0: gen === 0 ? n : prev.n0 || 0, n1: gen === 1 ? n : prev.n1 || 0 });
        await col.doc('pa2m-' + slot).set(meta);
        const old = gen === 0 ? prev.n0 || 0 : prev.n1 || 0; for (let k = n; k < old; k++) await col.doc(`pa2c-${slot}-g${gen}-${k}`).delete();
      } else { localStorage.setItem('pa2_save_' + slot, json); localStorage.setItem('pa2_meta_' + slot, JSON.stringify(meta)); }
      this.lastSaved = Date.now(); setSaveText('Saved ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch (e) { console.error(e); setSaveText('Save failed'); toastFn('Save failed: ' + fbErr(e)); }
    finally { this.saving = false; if (this.pending) { this.pending = false; setTimeout(() => this.save(), 400); } }
  },
  async load(slot) {
    if (this.remote()) {
      const col = this.col(), m = await col.doc('pa2m-' + slot).get(); if (!m.exists) throw new Error('Save not found');
      const meta = m.data(), parts = [];
      for (let k = 0; k < meta.chunks; k++) { const c = await col.doc(`pa2c-${slot}-g${meta.gen}-${k}`).get(); if (!c.exists) throw new Error('Save data incomplete'); parts.push(c.data().d); }
      return deserialize(parts.join(''));
    }
    const j = localStorage.getItem('pa2_save_' + slot); if (!j) throw new Error('Save not found'); return deserialize(j);
  },
  async del(slot) {
    if (this.remote()) { const col = this.col(), m = await col.doc('pa2m-' + slot).get(); const meta = m.exists ? m.data() : {}; await col.doc('pa2m-' + slot).delete(); for (const g of [0, 1]) for (let k = 0; k < (meta['n' + g] || 0); k++) await col.doc(`pa2c-${slot}-g${g}-${k}`).delete(); }
    else if (this.mode === 'local') { localStorage.removeItem('pa2_save_' + slot); localStorage.removeItem('pa2_meta_' + slot); }
  }
};
function setSaveText(t) { const el = document.getElementById('saveText'); if (el) el.textContent = t; }
