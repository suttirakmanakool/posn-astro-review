// ☁️ บัญชีผู้ใช้ (Login ด้วย Gmail) + ซิงก์ผลการทำโจทย์ ผ่าน Firebase
// · ไม่ login ก็ใช้เว็บได้เหมือนเดิม และจะไม่โหลด Firebase เลย
// · ค่าใน CONFIG เปิดเผยได้ (ไม่ใช่รหัสลับ) ตัวที่ป้องกันข้อมูลคือไฟล์ firestore.rules
import { AXES } from './radar.js';

const SDK = 'https://www.gstatic.com/firebasejs/12.8.0/';
const CONFIG = {
  apiKey: 'AIzaSyDzDKlvbMX6hJ--2vIxE4QAqgYxjyL3_7Q',
  authDomain: 'roadtoposnastronomy.firebaseapp.com',
  projectId: 'roadtoposnastronomy',
  storageBucket: 'roadtoposnastronomy.firebasestorage.app',
  messagingSenderId: '602311235716',
  appId: '1:602311235716:web:2cc43eb3a982a888580ad1',
};
export const ROLES = { student: '🎒 นักเรียน', teacher: '🧑‍🏫 ครู', admin: '🛡️ แอดมิน' };

/** สถานะปัจจุบัน · user = null คือยังไม่ได้ login · role = null คือยังโหลดข้อมูลไม่เสร็จหรือผิดพลาด (ดู error) */
export const me = { user: null, role: null, name: '', classes: [], rooms: [], busy: false, error: '', synced: 0, syncError: '' };
export const isStaff = () => me.role === 'teacher' || me.role === 'admin';
const tell = type => window.dispatchEvent(new Event(type)); // 'cloud-user' = เข้า/ออก/สิทธิ์เปลี่ยน · 'cloud-data' = ผลในเครื่องเปลี่ยน · 'cloud-sync' = สถานะซิงก์

export function explain(e) {
  const c = e?.code || '';
  if (/popup-closed|cancelled-popup/.test(c)) return '';
  if (/popup-blocked/.test(c)) return 'เบราว์เซอร์บล็อกหน้าต่าง login — อนุญาต popup ของเว็บนี้แล้วลองอีกครั้ง';
  if (/unauthorized-domain/.test(c)) return `เว็บนี้ยังไม่ได้รับอนุญาต — เพิ่ม ${location.hostname} ใน Firebase → Authentication → Settings → Authorized domains`;
  if (/operation-not-allowed|configuration-not-found/.test(c)) return 'ยังไม่ได้เปิด Google ใน Firebase → Authentication → Sign-in method';
  if (/permission-denied/.test(c)) return 'ฐานข้อมูลไม่อนุญาต — สิทธิ์ไม่พอ หรือยังไม่ได้วางกฎจากไฟล์ firestore.rules ใน Firebase';
  if (/resource-exhausted/.test(c)) return 'ใช้โควตาฟรีของวันนี้หมดแล้ว ลองใหม่พรุ่งนี้ (ผลยังอยู่ในเครื่องนี้ ไม่หาย)';
  if (/network|unavailable|failed to fetch|import/i.test(c + e?.message)) return 'ต่อ Firebase ไม่ได้ — เช็กอินเทอร์เน็ตแล้วลองใหม่ (ผลยังอยู่ในเครื่องนี้ ไม่หาย)';
  return e?.message || 'เกิดข้อผิดพลาด';
}

// ---------- ผลในเครื่อง แยกตามเจ้าของ ----------
// เครื่องเดียวใช้หลายคนได้: ผลของคนที่ไม่ได้ login อยู่ถูกเก็บพักไว้ใน 'stash:<uid>' ไม่ปนกัน
const MINE = /^(attempts:|draft:|lesson-seen:)|^(acts|exams)$/;
const owner = () => localStorage.getItem('cloud-owner') || 'guest';
const examOn = () => !!localStorage.getItem('exam');
const parse = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };
const myKeys = () => Object.keys(localStorage).filter(k => MINE.test(k));

function switchOwner(to) {
  const from = owner(); if (from === to) return;
  const mine = Object.fromEntries(myKeys().map(k => [k, localStorage.getItem(k)]));
  const next = parse(localStorage.getItem('stash:' + to), {});
  Object.keys(mine).forEach(k => localStorage.removeItem(k)); localStorage.removeItem('stash:' + to);
  if (Object.keys(mine).length) localStorage.setItem('stash:' + from, JSON.stringify(mine));
  for (const [k, v] of Object.entries(next)) localStorage.setItem(k, v);
  if (to === 'guest') localStorage.removeItem('cloud-owner'); else localStorage.setItem('cloud-owner', to);
}
// สองแท็บสลับพร้อมกันไม่ได้
const locked = fn => (navigator.locks ? navigator.locks.request('posn-owner', fn) : fn());

/** ผลที่ทำไว้ก่อน login (จำนวนครั้ง) ที่ยังไม่ได้เลือกว่าจะเอาเข้าบัญชีไหม */
export function guestCount() {
  if (!me.user || localStorage.getItem('guest-no:' + me.user.uid)) return 0;
  const g = parse(localStorage.getItem('stash:guest'), {}), all = collect(k => g[k], Object.keys(g));
  return all.acts.length || [...all.attempts.values()].reduce((n, a) => n + a.length, 0);
}
export function takeGuest(yes) {
  if (!yes) { localStorage.setItem('guest-no:' + me.user.uid, '1'); return; }
  const g = parse(localStorage.getItem('stash:guest'), {});
  apply(merge(collect(), collect(k => g[k], Object.keys(g))));
  for (const [k, v] of Object.entries(g)) if (/^(draft|lesson-seen):/.test(k) && !localStorage.getItem(k)) localStorage.setItem(k, v);
  localStorage.removeItem('stash:guest');
  tell('cloud-data'); sync();
}

// ---------- รูปแบบข้อมูล (ตรวจทุกค่า เพราะข้อมูลมาจากเครื่องของคนอื่นได้) ----------
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const num = (v, max = 1e15) => (Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0);
const arr = v => (Array.isArray(v) ? v : []);
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const pick = (o, ids, f) => Object.fromEntries(ids.filter(i => Object.hasOwn(obj(o), i)).map(i => [i, f(o[i])]));
const cleanAttempt = a => {
  const t = Date.parse(obj(a).date); if (Number.isNaN(t)) return null;
  const s = arr(a.scores), ok = s.length === AXES.length && s.every(x => Number.isFinite(x) && x >= 0 && x <= 5);
  return { date: new Date(t).toISOString(), seconds: a.seconds == null ? null : Math.round(num(a.seconds, 1e7)), answer: str(a.answer, 20000), hints: num(a.hints, 999), ...(ok ? { scores: s } : {}) };
};
const cleanAct = a => ({ t: num(obj(a).t, 8e15), id: str(obj(a).id, 200), hints: num(obj(a).hints, 999) });
const cleanExam = r => {
  r = obj(r); const ids = arr(r.ids).map(i => str(i, 200)).filter(Boolean).slice(0, 500);
  return { folder: str(r.folder, 200), ids, titles: pick(r.titles, ids, v => str(v, 300)), start: num(r.start, 8e15), limit: num(r.limit, 600), answers: pick(r.answers, ids, v => str(v, 20000)),
    spent: pick(r.spent, ids, v => num(v, 1e7)), used: num(r.used, 1e7), reason: r.reason === 'time' ? 'time' : 'sent', evaluated: arr(r.evaluated).filter(i => ids.includes(i)) };
};
/** ผลหนึ่งชุด = { attempts: Map(id → [ครั้งที่ทำ]), acts: [], exams: [] } */
function tidy(at, acts, exams) {
  const m = new Map();
  for (const [id, list] of at) {
    const by = new Map();
    for (const a of arr(list).map(cleanAttempt)) if (a && !(by.get(a.date)?.answer && !a.answer)) by.set(a.date, a);
    if (by.size) m.set(str(id, 200), [...by.values()].sort((a, b) => a.date.localeCompare(b.date)));
  }
  const ac = new Map(arr(acts).map(cleanAct).filter(a => a.t && a.id).map(a => [a.t + ' ' + a.id, a]));
  const ex = new Map();
  for (const r of arr(exams).map(cleanExam).filter(r => r.start && r.ids.length)) {
    const o = ex.get(r.start), best = o && Object.keys(o.answers).length >= Object.keys(r.answers).length ? o : r;
    ex.set(r.start, o ? { ...best, evaluated: r.ids.filter(i => o.evaluated.includes(i) || r.evaluated.includes(i)) } : r);
  }
  return { attempts: new Map([...m].sort(([a], [b]) => (a < b ? -1 : 1))), acts: [...ac.values()].sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)), exams: [...ex.values()].sort((a, b) => b.start - a.start).slice(0, 50) };
}
const collect = (get = k => localStorage.getItem(k), keys = myKeys()) =>
  tidy(keys.filter(k => k.startsWith('attempts:')).map(k => [k.slice(9), parse(get(k), [])]), parse(get('acts'), []), parse(get('exams'), []));
const unpack = json => { const j = obj(parse(json, {})); return tidy(Object.entries(obj(j.attempts)), j.acts, j.exams); };
const merge = (a, b) => {
  const at = new Map(a.attempts); for (const [id, l] of b.attempts) at.set(id, [...(at.get(id) || []), ...l]);
  return tidy(at, [...a.acts, ...b.acts], [...a.exams, ...b.exams]);
};
/** เอกสารหนึ่งใบเก็บได้ 1 MB → ถ้าเกิน ตัดข้อความคำตอบเก่าสุดออกก่อน (คะแนนและวันที่ยังอยู่ครบ) */
function pack(d) {
  const size = s => new Blob([s]).size, make = () => JSON.stringify({ attempts: Object.fromEntries(d.attempts), acts: d.acts, exams: d.exams });
  let json = make(); if (size(json) < 9e5) return json;
  d = { attempts: new Map([...d.attempts].map(([id, l]) => [id, l.map(a => ({ ...a }))])), acts: d.acts.slice(-8000), exams: d.exams.map(r => ({ ...r })) };
  const old = [...[...d.attempts.values()].flat().map(a => [Date.parse(a.date), () => { a.answer = ''; }]), ...d.exams.map(r => [r.start, () => { r.answers = {}; }])].sort((a, b) => a[0] - b[0]);
  while (size(json) >= 9e5 && old.length) { old.splice(0, Math.ceil(old.length / 10)).forEach(([, cut]) => cut()); json = make(); }
  return json;
}
/** เขียนผลที่รวมแล้วลงเครื่อง · คืน true ถ้ามีอะไรเปลี่ยน */
function apply(d) {
  let hit = false;
  const put = (k, v) => { const s = JSON.stringify(v); if (v.length && localStorage.getItem(k) !== s) { localStorage.setItem(k, s); hit = true; } };
  for (const [id, l] of d.attempts) put('attempts:' + id, l);
  put('acts', d.acts); put('exams', d.exams);
  return hit;
}

// ---------- ต่อ Firebase ----------
let sdk, A, F, auth, db;
export const loadCloud = () => sdk ??= (async () => {
  const [app, a, f] = await Promise.all(['app', 'auth', 'firestore-lite'].map(n => import(`${SDK}firebase-${n}.js`)));
  const fb = app.initializeApp(CONFIG); A = a; F = f; auth = a.getAuth(fb); auth.languageCode = 'th'; db = f.getFirestore(fb);
  await new Promise(ok => { let q = Promise.resolve(); a.onAuthStateChanged(auth, u => { q = q.then(() => onUser(u)).catch(console.error).then(ok); }); });
})().catch(e => { sdk = null; throw e; });
const ref = (...p) => F.doc(db, ...p);

/** เปิดเว็บ: เคย login ไว้ในเครื่องนี้ → ต่อให้เอง */
export async function startCloud() {
  window.addEventListener('results-changed', () => { clearTimeout(timer); timer = setTimeout(sync, 2500); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) sync(); });
  if (owner() === 'guest') return;
  me.busy = true; tell('cloud-user');
  try { await loadCloud(); } catch (e) { me.error = explain(e); }
  me.busy = false; tell('cloud-user');
}

let closing = false;
async function onUser(u) {
  if (closing) return;
  const before = me.user?.uid;
  if (!u) {
    Object.assign(me, { user: null, role: null, name: '', classes: [], rooms: [], error: '', synced: 0, syncError: '' });
    if (!examOn()) await locked(() => switchOwner('guest'));
    if (before) tell('cloud-data'); tell('cloud-user'); return;
  }
  if (owner() !== u.uid && examOn()) { me.error = 'กำลังสอบอยู่ — ส่งข้อสอบก่อนแล้วค่อยเปลี่ยนบัญชี'; tell('cloud-user'); return; }
  await locked(() => switchOwner(u.uid));
  Object.assign(me, { user: u, role: null, name: u.displayName || '', classes: [], rooms: [], error: '', synced: 0 });
  tell('cloud-data'); await loadProfile();
}
export async function loadProfile() {
  const u = me.user; if (!u) return;
  me.error = '';
  try {
    let s = await F.getDoc(ref('users', u.uid));
    if (!s.exists()) {
      await F.setDoc(ref('users', u.uid), { name: (u.displayName || 'ไม่มีชื่อ').slice(0, 80), email: u.email, role: 'student', classes: [], created: Date.now() });
      s = await F.getDoc(ref('users', u.uid));
    }
    const d = s.data();
    Object.assign(me, { role: d.role in ROLES ? d.role : 'student', name: str(d.name, 80), classes: arr(d.classes) });
    await checkRooms(); tell('cloud-user'); sync();
  } catch (e) { console.error(e); me.error = explain(e); tell('cloud-user'); }
}

export async function login() {
  if (examOn()) throw new Error('กำลังสอบอยู่ — ส่งข้อสอบก่อนแล้วค่อยเข้าสู่ระบบ');
  const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); // เครื่องส่วนรวม: ให้เลือกบัญชีทุกครั้ง
  await A.signInWithPopup(auth, p);
}
export async function logout() {
  if (examOn()) throw new Error('กำลังสอบอยู่ — ส่งข้อสอบก่อนแล้วค่อยออกจากระบบ');
  await sync(); await A.signOut(auth);
}

// ---------- ซิงก์: รวมผลในเครื่องกับบนคลาวด์ ไม่มีฝั่งไหนทับฝั่งไหน ----------
let timer, running, again = false;
export function sync() {
  clearTimeout(timer); timer = 0;
  if (!me.user || !me.role || closing) return Promise.resolve();
  if (running) { again = true; return running; }
  running = (async () => {
    do { again = false; await syncOnce(); } while (again && !me.syncError);
  })().finally(() => { running = null; tell('cloud-sync'); });
  return running;
}
async function syncOnce() {
  const uid = me.user.uid; if (owner() !== uid) return;
  try {
    const viewers = [...new Set(me.rooms.map(r => r.owner))].sort(), doc = ref('progress', uid);
    const all = await F.runTransaction(db, async t => {
      const s = await t.get(doc), old = s.exists() ? s.data() : null, m = merge(old ? unpack(old.json) : tidy([], [], []), collect()), json = pack(m);
      if (!old || old.json !== json || JSON.stringify(old.viewers) !== JSON.stringify(viewers)) t.set(doc, { json, viewers, updated: Date.now() });
      return m;
    });
    if (owner() !== uid || closing) return; // ออกจากระบบไประหว่างนั้น
    if (apply(merge(all, collect()))) tell('cloud-data');
    me.synced = Date.now(); me.syncError = '';
  } catch (e) { console.error(e); me.syncError = explain(e); }
}

// ---------- ห้องเรียน ----------
export const CODE = /^[A-Z0-9]{8}$/;
const room = s => ({ id: s.id, name: str(s.data().name, 80), owner: str(s.data().owner, 128), ownerName: str(s.data().ownerName, 80), created: num(s.data().created) });
const saveMe = async patch => { await F.updateDoc(ref('users', me.user.uid), patch); Object.assign(me, patch); };

/** ห้องที่ฉันเข้าเรียน · ห้องที่ครูลบหรือเอาฉันออกแล้ว จะหายไปเอง (และครูคนนั้นเลิกเห็นผล) */
async function checkRooms() {
  const got = await Promise.all(me.classes.map(async id => {
    const [c, m] = await Promise.all([F.getDoc(ref('classes', id)), F.getDoc(ref('classes', id, 'members', me.user.uid))]);
    return c.exists() && m.exists() ? room(c) : null;
  }));
  me.rooms = got.filter(Boolean);
  if (me.rooms.length !== me.classes.length) await saveMe({ classes: me.rooms.map(r => r.id) });
}
export async function findRoom(id) { const s = await F.getDoc(ref('classes', id)); return s.exists() ? room(s) : null; }
export async function joinRoom(r) {
  if (me.classes.includes(r.id)) return;
  if (me.classes.length >= 30) throw new Error('เข้าได้ไม่เกิน 30 ห้อง');
  await F.setDoc(ref('classes', r.id, 'members', me.user.uid), { name: me.name, joined: Date.now() });
  await saveMe({ classes: [...me.classes, r.id] });
  me.rooms = [...me.rooms, r]; await sync();
}
export async function leaveRoom(id) {
  await F.deleteDoc(ref('classes', id, 'members', me.user.uid));
  await saveMe({ classes: me.classes.filter(c => c !== id) });
  me.rooms = me.rooms.filter(r => r.id !== id); await sync();
}
export async function rename(name) {
  await saveMe({ name });
  await Promise.allSettled(me.rooms.map(async r => { const m = ref('classes', r.id, 'members', me.user.uid); await F.updateDoc(m, { name }); }));
}
export async function myRooms() {
  const s = await F.getDocs(F.query(F.collection(db, 'classes'), F.where('owner', '==', me.user.uid)));
  return s.docs.map(room).sort((a, b) => b.created - a.created);
}
export async function makeRoom(name) {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // ไม่มีตัวที่อ่านสับสน (0 O 1 I L)
  const id = [...crypto.getRandomValues(new Uint32Array(8))].map(n => abc[n % abc.length]).join('');
  await F.setDoc(ref('classes', id), { name, owner: me.user.uid, ownerName: me.name, created: Date.now() });
  return id;
}
export async function members(id) {
  const s = await F.getDocs(F.collection(db, 'classes', id, 'members'));
  return s.docs.map(d => ({ uid: d.id, name: str(d.data().name, 80) || 'ไม่มีชื่อ', joined: num(d.data().joined) })).sort((a, b) => a.name.localeCompare(b.name, 'th', { numeric: true }));
}
export const removeMember = (id, uid) => F.deleteDoc(ref('classes', id, 'members', uid));
export async function deleteRoom(id) {
  await Promise.all((await members(id)).map(m => removeMember(id, m.uid))); // ต้องลบสมาชิกก่อน กฎใช้ข้อมูลห้องเช็กสิทธิ์
  await F.deleteDoc(ref('classes', id));
}
/** ผลของนักเรียน · null = ยังไม่มีข้อมูลหรือยังไม่ได้ซิงก์หลังเข้าห้อง */
export async function studentData(uid) {
  try { const s = await F.getDoc(ref('progress', uid)); return s.exists() ? { ...unpack(s.data().json), updated: num(s.data().updated) } : null; }
  catch (e) { if (/permission-denied/.test(e.code)) return null; throw e; }
}

// ---------- แอดมิน ----------
export async function listUsers(email) {
  const c = F.collection(db, 'users');
  const s = await F.getDocs(email ? F.query(c, F.where('email', '==', email)) : F.query(c, F.orderBy('created', 'desc'), F.limit(200)));
  return s.docs.map(d => ({ uid: d.id, name: str(d.data().name, 80), email: str(d.data().email, 200), role: d.data().role in ROLES ? d.data().role : 'student', created: num(d.data().created) }));
}
export const setRole = (uid, role) => F.updateDoc(ref('users', uid), { role });

// ---------- ลบบัญชี ----------
export async function deleteMe() {
  if (examOn()) throw new Error('กำลังสอบอยู่ — ส่งข้อสอบก่อน');
  const u = auth.currentUser;
  await A.reauthenticateWithPopup(u, new A.GoogleAuthProvider()); // ยืนยันว่าเป็นเจ้าของบัญชีจริง
  clearTimeout(timer); if (running) await running;
  closing = true;
  try {
    if (isStaff()) for (const r of await myRooms()) await deleteRoom(r.id);
    for (const id of me.classes) await F.deleteDoc(ref('classes', id, 'members', u.uid));
    await F.deleteDoc(ref('progress', u.uid)); await F.deleteDoc(ref('users', u.uid));
    await locked(() => { myKeys().forEach(k => localStorage.removeItem(k)); switchOwner('guest'); localStorage.removeItem('stash:' + u.uid); localStorage.removeItem('guest-no:' + u.uid); });
    await A.deleteUser(u);
  } finally { closing = false; await onUser(auth.currentUser); }
}
