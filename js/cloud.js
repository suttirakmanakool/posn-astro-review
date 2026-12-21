// ☁️ บัญชีผู้ใช้ (Login ด้วย Gmail) + ซิงก์ผลการทำโจทย์ ผ่าน Firebase
// · ต้อง login ก่อนเข้าเว็บ · ประเภทผู้ใช้กำหนดว่าเห็นปุ่มไหน (สิทธิ์ในฐานข้อมูลจริงบังคับด้วย firestore.rules)
// · ค่าใน CONFIG เปิดเผยได้ (ไม่ใช่รหัสลับ) ตัวที่ป้องกันข้อมูลคือไฟล์ firestore.rules
import { AXES } from './radar.js';
import { notesOf } from './notes.js';
import { setCloudFolders, setCloudQuestions, cloudQ, setCloudLessons, cloudL, isDev, goneKey } from './data.js';
import { removeAllTests, wipeMine, wipeBoard, photoData } from './testdata.js';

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
// online = คุยกับฐานข้อมูลได้แล้ว (ก่อนหน้านั้นใช้ประเภทผู้ใช้ที่จำไว้ในเครื่อง เปิดเว็บได้ทันทีแม้เน็ตหลุด)
// local = เจ้าของคอมใช้แบบไม่ login (มีเฉพาะตอนรัน server ในเครื่อง) · guest = ข้อมูลที่ทำไว้ก่อน login ที่รอให้เลือก
export const me = { user: null, role: null, name: '', classes: [], rooms: [], busy: false, online: false, local: false, guest: null, error: '', synced: 0, syncError: '', folderError: '', tests: [], bugs: 0, main: false, noMain: false };
/** ประเภทที่ใช้แสดงหน้าเว็บ: แอดมินสลับไปดูแบบครู/นักเรียนได้ */
export const viewRole = () => (me.local ? 'teacher' : me.role === 'admin' ? (sessionStorage.getItem('view-as') || 'admin') : me.role);
export function setView(role) { if (role === 'admin') sessionStorage.removeItem('view-as'); else sessionStorage.setItem('view-as', role); tell('cloud-user'); }
export const isStaff = () => viewRole() === 'teacher' || viewRole() === 'admin';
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
const MINE = /^(attempts:|draft:|lesson-seen:|post-seen:|test:)|^(acts|exams|exam|drafts|stars|myfolders|test-on|gone)$/;
export const owner = () => localStorage.getItem('cloud-owner') || 'guest';
export const examOn = () => !!localStorage.getItem('exam');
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

/** หาข้อมูลที่ทำไว้ก่อน login ในเครื่องนี้ → me.guest = { tries, drafts, notes } */
export async function checkGuest(again = false) {
  const uid = me.user.uid, key = 'guest-no:' + uid;
  if (again) localStorage.removeItem(key); else if (localStorage.getItem(key)) return;
  const g = parse(localStorage.getItem('stash:guest'), {}), all = collect(k => g[k], Object.keys(g));
  const notes = await Promise.race([notesOf('guest').count().catch(() => 0), new Promise(r => setTimeout(r, 1500, 0))]);
  const tries = all.acts.length || [...all.attempts.values()].reduce((n, a) => n + a.length, 0), drafts = Object.keys(parse(g.drafts, {})).length, folders = tidyFolders(parse(g.myfolders, [])).filter(f => !f.gone).length;
  if (me.user?.uid === uid) me.guest = tries || drafts || notes || folders || all.exams.length ? { tries, drafts, notes, folders } : null;
}
export async function takeGuest(yes) {
  const uid = me.user.uid;
  if (yes) {
    const from = notesOf('guest'), to = notesOf(uid);
    if (me.guest.notes) { for (const n of await from.getNotes()) if (!(await to.getNote(n.id))) await to.putNote(n); await from.clear(); }
    const g = parse(localStorage.getItem('stash:guest'), {}); localStorage.removeItem('stash:guest');
    apply(merge(collect(), collect(k => g[k], Object.keys(g))));
    if (g.myfolders) localStorage.setItem('myfolders', JSON.stringify(tidyFolders([...parse(g.myfolders, []), ...localFolders()])));
    for (const k of ['drafts', 'stars']) if (g[k]) localStorage.setItem(k, JSON.stringify({ ...parse(g[k], {}), ...parse(localStorage.getItem(k), {}) }));
    for (const [k, v] of Object.entries(g)) if (/^(draft|lesson-seen):|^exam$/.test(k) && !localStorage.getItem(k)) localStorage.setItem(k, v);
  } else localStorage.setItem('guest-no:' + uid, '1');
  me.guest = null; tell('cloud-user'); tell('cloud-data'); sync();
}

// ---------- รูปแบบข้อมูล (ตรวจทุกค่า เพราะข้อมูลมาจากเครื่องของคนอื่นได้) ----------
export const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
export const num = (v, max = 1e15) => (Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0);
export const arr = v => (Array.isArray(v) ? v : []);
export const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const pick = (o, ids, f) => Object.fromEntries(ids.filter(i => Object.hasOwn(obj(o), i)).map(i => [i, f(o[i])]));
const cleanAttempt = a => {
  const t = Date.parse(obj(a).date); if (Number.isNaN(t)) return null;
  const s = arr(a.scores), ok = s.length === AXES.length && s.every(x => Number.isFinite(x) && x >= 0 && x <= 5);
  return { date: new Date(t).toISOString(), seconds: a.seconds == null ? null : Math.round(num(a.seconds, 1e7)), answer: str(a.answer, 20000), hints: num(a.hints, 999), ...(ok ? { scores: s } : {}) };
};
const cleanAct = a => ({ t: num(obj(a).t, 8e15), id: str(obj(a).id, 200), hints: num(obj(a).hints, 999) });
const cleanExam = r => {
  r = obj(r); const ids = arr(r.ids).map(i => str(i, 200)).filter(Boolean).slice(0, 500);
  return { ...(r.key ? { key: str(r.key, 200) } : {}), folder: str(r.folder, 200), ids, titles: pick(r.titles, ids, v => str(v, 300)), start: num(r.start, 8e15), limit: num(r.limit, 600), answers: pick(r.answers, ids, v => str(v, 20000)),
    spent: pick(r.spent, ids, v => num(v, 1e7)), used: num(r.used, 1e7), reason: r.reason === 'time' ? 'time' : 'sent', evaluated: arr(r.evaluated).filter(i => ids.includes(i)) };
};
/** ผลหนึ่งชุด = { attempts: Map(id → [ครั้งที่ทำ]), acts: [], exams: [], gone: [] }
 *  gone = รายการที่ลบแล้ว (goneKey ใน data.js) จำไว้เพื่อไม่ให้เครื่องอื่นที่ยังมีของเดิมเอากลับมา */
function tidy(at, acts, exams, gone) {
  const m = new Map(), dead = new Set(arr(gone).filter(k => typeof k === 'string' && /^[acet]\|/.test(k) && k.length < 300));
  for (const [id, list] of at) {
    const by = new Map();
    for (const a of arr(list).map(cleanAttempt)) if (a && !dead.has(goneKey.attempt(id, a.date)) && !(by.get(a.date)?.answer && !a.answer)) by.set(a.date, a);
    if (by.size) m.set(str(id, 200), [...by.values()].sort((a, b) => a.date.localeCompare(b.date)));
  }
  const ac = new Map(arr(acts).map(cleanAct).filter(a => a.t && a.id && !dead.has(goneKey.act(a))).map(a => [a.t + ' ' + a.id, a]));
  const ex = new Map();
  for (const r of arr(exams).map(cleanExam).filter(r => r.start && r.ids.length && !dead.has(goneKey.exam(r)))) {
    const o = ex.get(r.start), best = o && Object.keys(o.answers).length >= Object.keys(r.answers).length ? o : r;
    ex.set(r.start, o ? { ...best, evaluated: r.ids.filter(i => o.evaluated.includes(i) || r.evaluated.includes(i)) } : r);
  }
  return { attempts: new Map([...m].sort(([a], [b]) => (a < b ? -1 : 1))), acts: [...ac.values()].sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)), exams: [...ex.values()].sort((a, b) => b.start - a.start).slice(0, 50), gone: [...dead].sort() };
}
const collect = (get = k => localStorage.getItem(k), keys = myKeys()) =>
  tidy(keys.filter(k => k.startsWith('attempts:')).map(k => [k.slice(9), parse(get(k), [])]), parse(get('acts'), []), parse(get('exams'), []), parse(get('gone'), []));
const unpack = json => { const j = obj(parse(json, {})); return tidy(Object.entries(obj(j.attempts)), j.acts, j.exams, j.gone); };
const merge = (a, b) => {
  const at = new Map(a.attempts); for (const [id, l] of b.attempts) at.set(id, [...(at.get(id) || []), ...l]);
  return tidy(at, [...a.acts, ...b.acts], [...a.exams, ...b.exams], [...a.gone, ...b.gone]);
};
/** แฟ้มของฉัน: แฟ้มเดียวกันจากหลายเครื่อง → ใช้อันที่แก้ล่าสุด */
function tidyFolders(list) {
  const by = new Map();
  for (const x of arr(list).map(obj)) {
    const f = { id: str(x.id, 40), name: str(x.name, 80), questions: [...new Set(arr(x.questions).map(i => str(i, 200)).filter(Boolean))].slice(0, 500), updated: num(x.updated, 8e15), ...(x.gone ? { gone: true } : {}) };
    if (f.id && !(by.get(f.id)?.updated >= f.updated)) by.set(f.id, f);
  }
  return [...by.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
}
const localFolders = () => parse(localStorage.getItem('myfolders'), []);
/** เอกสารหนึ่งใบเก็บได้ 1 MB → ถ้าเกิน ตัดข้อความคำตอบเก่าสุดออกก่อน (คะแนนและวันที่ยังอยู่ครบ) */
function pack(d) {
  const size = s => new Blob([s]).size, make = () => JSON.stringify({ attempts: Object.fromEntries(d.attempts), acts: d.acts, exams: d.exams, ...(d.gone.length ? { gone: d.gone } : {}) });
  let json = make(); if (size(json) < 9e5) return json;
  d = { attempts: new Map([...d.attempts].map(([id, l]) => [id, l.map(a => ({ ...a }))])), acts: d.acts.slice(-8000), exams: d.exams.map(r => ({ ...r })), gone: d.gone };
  const old = [...[...d.attempts.values()].flat().map(a => [Date.parse(a.date), () => { a.answer = ''; }]), ...d.exams.map(r => [r.start, () => { r.answers = {}; }])].sort((a, b) => a[0] - b[0]);
  while (size(json) >= 9e5 && old.length) { old.splice(0, Math.ceil(old.length / 10)).forEach(([, cut]) => cut()); json = make(); }
  return json;
}
/** เขียนผลที่รวมแล้วลงเครื่อง · คืน true ถ้ามีอะไรเปลี่ยน */
function apply(d) {
  let hit = false;
  const put = (k, v) => { const s = JSON.stringify(v); if ((v.length || localStorage.getItem(k)) && localStorage.getItem(k) !== s) { localStorage.setItem(k, s); hit = true; } };
  for (const [id, l] of d.attempts) put('attempts:' + id, l);
  put('acts', d.acts); put('exams', d.exams); put('gone', d.gone);
  if (d.gone.length) for (const k of myKeys()) if (k.startsWith('attempts:') && !d.attempts.has(k.slice(9))) { localStorage.removeItem(k); hit = true; } // ลบจากเครื่องอื่นจนหมดข้อ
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
export const cloud = () => ({ F, db, ref }); // ให้ testdata.js ใช้

const CACHE = uid => 'me:' + uid;
/** เปิดเว็บ: เคย login ไว้ในเครื่องนี้ → เข้าได้ทันทีด้วยข้อมูลที่จำไว้ แล้วค่อยต่อ Firebase เบื้องหลัง */
export async function startCloud(hasServer) {
  window.addEventListener('results-changed', () => { clearTimeout(timer); timer = setTimeout(sync, 2500); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) sync(); });
  window.addEventListener('online', () => { if (me.user && !me.online) connect(); else if (me.syncError) sync(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { refreshRooms(3e5); refreshStd(3e5); refreshQuestions(3e5); refreshLessons(3e5); refreshExamDays(3e5); } });
  setCloudFolders(parse(localStorage.getItem('std-folders'), []));
  Q = { at: num(obj(parse(localStorage.getItem('cloud-q'), {})).at), list: arr(obj(parse(localStorage.getItem('cloud-q'), {})).list).map(x => ({ ...x, q: cleanQ(x.q) })) }; setCloudQuestions(Q.list);
  L = { at: num(obj(parse(localStorage.getItem('cloud-l'), {})).at), list: arr(obj(parse(localStorage.getItem('cloud-l'), {})).list).map(x => ({ ...x, l: cleanL(x.l) })) }; setCloudLessons(L.list);
  const uid = owner();
  if (uid === 'guest') { me.local = hasServer && sessionStorage.getItem('local-mode') === '1'; return; }
  const c = parse(localStorage.getItem(CACHE(uid)), null);
  if (c?.role in ROLES) {
    Object.assign(me, { user: { uid, email: c.email, displayName: c.name }, role: c.role, name: str(c.name, 80), classes: arr(c.classes), rooms: arr(c.rooms) });
    await checkGuest();
  }
  connect();
}
/** ต่อ (หรือต่อใหม่) หลังเปิดเว็บ */
export async function connect() {
  me.busy = true; me.error = ''; tell('cloud-user');
  try { if (sdk) await loadProfile(); else await loadCloud(); } catch (e) { me.error = explain(e); }
  me.busy = false; tell('cloud-user');
}
/** เจ้าของคอมใช้แบบไม่ login (เฉพาะเครื่องที่รัน server) */
export function useLocal() { sessionStorage.setItem('local-mode', '1'); me.local = true; tell('cloud-user'); }

let closing = false;
async function onUser(u) {
  if (closing) return;
  const before = me.user?.uid;
  if (!u) {
    Object.assign(me, { user: null, role: null, name: '', classes: [], rooms: [], online: false, guest: null, error: '', synced: 0, syncError: '', bugs: 0, main: false, noMain: false });
    sessionStorage.removeItem('view-as');
    await locked(() => switchOwner('guest'));
    tell('cloud-user'); if (before) tell('cloud-data'); return;
  }
  await locked(() => switchOwner(u.uid));
  sessionStorage.removeItem('local-mode'); me.local = false; me.user = u;
  if (before !== u.uid) {
    sessionStorage.removeItem('view-as'); sessionStorage.removeItem('open-draft');
    Object.assign(me, { role: null, name: u.displayName || '', classes: [], rooms: [], online: false, guest: null, error: '', synced: 0, syncError: '' });
    await checkGuest(); tell('cloud-data');
  }
  await loadProfile();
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
    Object.assign(me, { role: d.role in ROLES ? d.role : 'student', name: str(d.name, 80), classes: arr(d.classes), tests: arr(d.tests).filter(x => typeof x === 'string') });
    await checkRooms(); remember();
    if (me.role === 'admin') { const m = await F.getDoc(ref('config', 'main')).catch(() => null); me.main = m?.exists() ? m.data().uid === u.uid : false; me.noMain = !!m && !m.exists(); } else me.main = me.noMain = false;
    me.online = true; tell('cloud-user'); sync(); refreshStd(0); refreshQuestions(0); refreshLessons(0); refreshExamDays(0);
    if (me.role === 'admin') listBugs().catch(console.error); // จุดแดงถ้ามีรายงานค้าง + ลบอันที่ครบกำหนด
  } catch (e) { console.error(e); me.error = explain(e); tell('cloud-user'); }
}

const remember = () => localStorage.setItem(CACHE(me.user.uid), JSON.stringify({ email: me.user.email, role: me.role, name: me.name, classes: me.classes, rooms: me.rooms }));

export async function login() {
  const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); // เครื่องส่วนรวม: ให้เลือกบัญชีทุกครั้ง
  await A.signInWithPopup(auth, p);
}
export async function logout() {
  await sync(); await A.signOut(auth);
}

// ---------- ซิงก์: รวมผลในเครื่องกับบนคลาวด์ ไม่มีฝั่งไหนทับฝั่งไหน ----------
let timer, running, again = false;
export function sync() {
  clearTimeout(timer); timer = 0;
  if (!me.user || !me.role || !me.online || closing) return Promise.resolve();
  if (running) { again = true; return running; }
  running = (async () => {
    do { again = false; await syncOnce(); } while (again && !me.syncError);
  })().finally(() => { running = null; tell('cloud-sync'); });
  return running;
}
async function syncOnce() {
  const uid = me.user.uid; if (owner() !== uid) return;
  try {
    const viewers = [...new Set(me.rooms.filter(r => !r.staff).flatMap(r => [r.owner, ...Object.keys(r.teachers)]))].sort().slice(0, 200), doc = ref('progress', uid);
    const all = await F.runTransaction(db, async t => {
      const s = await t.get(doc), old = s.exists() ? s.data() : null, m = merge(old ? unpack(old.json) : tidy([], [], []), collect()), json = pack(m);
      if (!old || old.json !== json || JSON.stringify(old.viewers) !== JSON.stringify(viewers)) t.set(doc, { json, viewers, updated: Date.now() });
      return m;
    });
    if (owner() !== uid || closing) return; // ออกจากระบบไประหว่างนั้น
    if (apply(merge(all, collect()))) tell('cloud-data');
    me.synced = Date.now(); me.syncError = '';
  } catch (e) { console.error(e); me.syncError = explain(e); }
  // แฟ้มของฉัน: แยกเอกสาร ครูและแอดมินเปิดไม่ได้ (ดู personal ใน firestore.rules)
  try {
    const doc = ref('personal', uid), mine = () => tidyFolders(localFolders());
    const all = await F.runTransaction(db, async t => {
      const s = await t.get(doc), old = s.exists() ? str(s.data().json, 1e6) : '', m = tidyFolders([...parse(old, []), ...mine()]), json = JSON.stringify(m);
      if (json !== old && (old || m.length)) t.set(doc, { json, updated: Date.now() });
      return m;
    });
    if (owner() !== uid || closing) return;
    const now = JSON.stringify(tidyFolders([...all, ...mine()]));
    if (now !== JSON.stringify(mine())) { localStorage.setItem('myfolders', now); tell('cloud-data'); }
    me.folderError = '';
  } catch (e) { console.error(e); me.folderError = explain(e); }
}

// ---------- แฟ้มมาตรฐานบนคลาวด์ (ครูสร้าง ทุกคนเห็น) ----------
let stdAt = 0;
/** โหลดใหม่ถ้าของเดิมเก่ากว่า age (ms) · มีอะไรเปลี่ยน → 'cloud-data' */
export async function refreshStd(age = 6e4) {
  if (!me.online || Date.now() - stdAt < age) return;
  stdAt = Date.now();
  try {
    const s = await F.getDocs(F.query(F.collection(db, 'folders'), F.limit(300)));
    const list = s.docs.map(d => { const x = d.data(); return { id: d.id, name: str(x.name, 80), questions: arr(x.questions).filter(i => typeof i === 'string'), owner: str(x.owner, 128), ownerName: str(x.ownerName, 80) }; });
    localStorage.setItem('std-folders', JSON.stringify(list));
    if (setCloudFolders(list)) tell('cloud-data');
  } catch (e) { console.error(e); } // ยังใช้รายการที่จำไว้ได้
}
const reloadStd = () => refreshStd(0);
export const newId = () => { const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint32Array(8))].map(n => abc[n % abc.length]).join(''); }; // ไม่มีตัวที่อ่านสับสน (0 O 1 I L)
export async function addStd(name) {
  const id = newId(), t = Date.now();
  await F.setDoc(ref('folders', id), { name, questions: [], owner: me.user.uid, ownerName: me.name, created: t, updated: t });
  await reloadStd(); return id;
}
export async function editStd(id, fn) {
  await F.runTransaction(db, async t => {
    const s = await t.get(ref('folders', id)); if (!s.exists()) throw new Error('ไม่พบแฟ้มนี้แล้ว');
    const x = { name: s.data().name, questions: [...s.data().questions] }; fn(x);
    if (x.questions.length > 500) throw new Error('แฟ้มหนึ่งใส่ได้ไม่เกิน 500 ข้อ');
    t.set(ref('folders', id), { ...s.data(), name: x.name, questions: x.questions, updated: Date.now() });
  });
  await reloadStd();
}
export async function removeStd(id) { await F.deleteDoc(ref('folders', id)); await reloadStd(); }

// ---------- 📅 วันสอบ (config/exams · แอดมินแก้ ทุกคนเห็น) ----------
let daysAt = 0;
const cleanDays = list => arr(list).map(obj).map(x => ({ id: str(x.id, 40), title: str(x.title, 80), date: str(x.date, 10), time: /^([01]\d|2[0-3]):[0-5]\d$/.test(x.time) ? x.time : '' }))
  .filter(x => x.id && x.title && /^\d{4}-\d\d-\d\d$/.test(x.date) && !Number.isNaN(Date.parse(x.date))).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1)).slice(-60);
/** รายการที่จำไว้ในเครื่อง (เปิดเว็บเห็นทันที) · เปลี่ยน → 'exam-days' */
export const examDays = () => cleanDays(parse(localStorage.getItem('exam-days'), []));
const keepDays = list => { const s = JSON.stringify(list); if (s !== localStorage.getItem('exam-days')) { localStorage.setItem('exam-days', s); tell('exam-days'); } };
export async function refreshExamDays(age = 6e4) {
  if (!me.online || Date.now() - daysAt < age) return;
  daysAt = Date.now();
  try { const s = await F.getDoc(ref('config', 'exams')); keepDays(cleanDays(s.exists() ? parse(s.data().json, []) : [])); } catch (e) { console.warn(e); } // ยังใช้รายการที่จำไว้ได้
}
export async function editExamDays(fn) {
  if (!me.online) throw new Error('ต้องเข้าสู่ระบบและต่ออินเทอร์เน็ตก่อน');
  const list = await F.runTransaction(db, async t => {
    const s = await t.get(ref('config', 'exams')), next = cleanDays(fn(cleanDays(s.exists() ? parse(s.data().json, []) : [])));
    t.set(ref('config', 'exams'), { json: JSON.stringify(next), updated: Date.now() }); return next;
  });
  keepDays(list);
}

// ---------- ❓ โจทย์ที่ครูบันทึกผ่านเว็บ ----------
// questions/<id> = { json, owner, ownerName, updated, gone } · รูปแยกเก็บที่ qphotos/<pid> · โหลดเฉพาะข้อที่เปลี่ยนตั้งแต่ครั้งก่อน (ประหยัดโควตา)
let Q = { at: 0, list: [] }, qAt = 0;
const PIXEL = 'R0lGODlhAQABAAAAACwAAAAAAQABAAA=', cloudSrc = pid => `data:image/gif;x=cloud-${pid};base64,${PIXEL}`; // รูปใส 1 จุด มีรหัสรูปจริงติดไว้ · live.js เปลี่ยนเป็นรูปจริงให้
const okImg = u => typeof u === 'string' && u.length < 2000 && /^(https:\/\/|images\/|questions\/|data:image\/gif;x=cloud-)[^\s"'<>]+$/.test(u);
function cleanQ(x) {
  x = obj(x); const steps = arr(x.steps).slice(0, 100).map(obj).map(s => ({ text: str(s.text, 20000), ...(s.math ? { math: str(s.math, 5000) } : {}), ...(okImg(s.image) ? { image: s.image } : {}), ...(/^[\w-]{1,80}$/.test(s.scene) ? { scene: s.scene } : {}), ...(s.deck ? { deck: str(s.deck, 80) } : {}), ...(s.params ? { params: obj(s.params) } : {}) }));
  const tags = arr(x.tags).map(t => str(t, 60)).filter(Boolean).slice(0, 50), images = arr(x.images).filter(okImg).slice(0, 20);
  return { title: str(x.title, 300) || 'ไม่มีชื่อ', ...(tags.length ? { tags } : {}), question: str(x.question, 20000), ...(images.length ? { images } : {}), steps };
}
export async function refreshQuestions(age = 6e4) {
  if (!me.online || Date.now() - qAt < age) return;
  qAt = Date.now();
  try {
    let hit = false, n;
    do {
      const s = await F.getDocs(F.query(F.collection(db, 'questions'), F.where('updated', '>', F.Timestamp.fromMillis(Math.max(0, Q.at - (n ? 0 : 1e4)))), F.orderBy('updated'), F.limit(500)));
      n = s.docs.length;
      for (const d of s.docs) {
        const x = d.data(), one = { id: d.id, owner: str(x.owner, 128), ownerName: str(x.ownerName, 80), q: cleanQ(parse(x.json, {})) }, old = Q.list.find(y => y.id === d.id);
        if (x.gone === true ? old : JSON.stringify(old) !== JSON.stringify(one)) { hit = true; Q.list = Q.list.filter(y => y !== old); if (x.gone !== true) Q.list.push(one); }
        Q.at = Math.max(Q.at, stamp(x.updated));
      }
    } while (n === 500);
    if (hit) { setCloudQuestions(Q.list); tell('cloud-data'); tell('cloud-questions'); }
    try { localStorage.setItem('cloud-q', JSON.stringify(Q)); } catch { localStorage.removeItem('cloud-q'); } // ที่เก็บเต็ม → โหลดใหม่ครั้งหน้า
  } catch (e) { console.error(e); } // ยังใช้รายการที่จำไว้ได้
}
/** แก้โจทย์ข้อนี้ได้ไหม · 'cloud' = บันทึกขึ้นเว็บ · 'file' = บันทึกลงไฟล์ในคอม · '' = ไม่ได้ */
export function canSaveQ(id) {
  if (!isStaff()) return '';
  const c = id && cloudQ(id);
  if (c) return me.online && (c.owner === me.user?.uid || viewRole() === 'admin') ? 'cloud' : '';
  if (id && isDev()) return 'file';
  return me.online && (!id || viewRole() === 'admin') ? 'cloud' : isDev() ? 'file' : '';
}
export async function saveQuestion(id, data) {
  const json = JSON.stringify(data); if (json.length > 190000) throw new Error('โจทย์ข้อนี้ยาวเกินไป');
  id ||= 'c-' + newId().toLowerCase();
  const doc = ref('questions', id), old = await F.getDoc(doc), t = F.serverTimestamp();
  if (old.exists()) await F.updateDoc(doc, { json, gone: false, updated: t });
  else await F.setDoc(doc, { json, owner: me.user.uid, ownerName: me.name, gone: false, updated: t });
  await refreshQuestions(0); return id;
}
/** รูปไม่ลบตาม: Test ที่สร้างไปแล้วอาจยังใช้รูปเดียวกัน */
export async function removeQuestion(id) { await F.updateDoc(ref('questions', id), { json: '{}', gone: true, updated: F.serverTimestamp() }); await refreshQuestions(0); }
// ---------- 🧑‍🏫 บทเรียน (สไลด์การสอน) ที่ครูบันทึกผ่านเว็บ ----------
// lessons/<id> = { json, owner, ownerName, updated, gone } · แบบเดียวกับโจทย์ · รูปใช้ qphotos ร่วมกัน
let L = { at: 0, list: [] }, lAt = 0;
function cleanL(x) { x = obj(x); const q = cleanQ(x), intro = str(x.intro, 20000); return { topic: str(x.topic, 120) || 'ทั่วไป', title: q.title, ...(intro ? { intro } : {}), ...(q.images ? { images: q.images } : {}), steps: q.steps }; }
export async function refreshLessons(age = 6e4) {
  if (!me.online || Date.now() - lAt < age) return;
  lAt = Date.now();
  try {
    let hit = false, n;
    do {
      const s = await F.getDocs(F.query(F.collection(db, 'lessons'), F.where('updated', '>', F.Timestamp.fromMillis(Math.max(0, L.at - (n ? 0 : 1e4)))), F.orderBy('updated'), F.limit(500)));
      n = s.docs.length;
      for (const d of s.docs) {
        const x = d.data(), one = { id: d.id, owner: str(x.owner, 128), ownerName: str(x.ownerName, 80), l: cleanL(parse(x.json, {})) }, old = L.list.find(y => y.id === d.id);
        if (x.gone === true ? old : JSON.stringify(old) !== JSON.stringify(one)) { hit = true; L.list = L.list.filter(y => y !== old); if (x.gone !== true) L.list.push(one); }
        L.at = Math.max(L.at, stamp(x.updated));
      }
    } while (n === 500);
    if (hit) { setCloudLessons(L.list); tell('cloud-lessons'); }
    try { localStorage.setItem('cloud-l', JSON.stringify(L)); } catch { localStorage.removeItem('cloud-l'); }
  } catch (e) { if (e?.code === 'permission-denied') console.warn('ยังไม่ได้ Publish กฎ Firestore ส่วนบทเรียน (lessons) — ใช้รายการที่จำไว้ไปก่อน'); else console.error(e); }
}
/** แก้บทเรียนนี้ได้ไหม · 'cloud' = บันทึกขึ้นเว็บ · 'file' = บันทึกลงไฟล์ในคอม · '' = ไม่ได้ */
export function canSaveL(id) {
  if (!isStaff()) return '';
  const c = id && cloudL(id);
  if (c) return me.online && (c.owner === me.user?.uid || viewRole() === 'admin') ? 'cloud' : '';
  if (id && isDev()) return 'file';
  return me.online && (!id || viewRole() === 'admin') ? 'cloud' : isDev() ? 'file' : '';
}
export async function saveLesson(id, data) {
  const json = JSON.stringify(data); if (json.length > 190000) throw new Error('บทเรียนนี้ยาวเกินไป');
  id ||= 'c-' + newId().toLowerCase();
  const doc = ref('lessons', id), old = await F.getDoc(doc), t = F.serverTimestamp();
  if (old.exists()) await F.updateDoc(doc, { json, gone: false, updated: t });
  else await F.setDoc(doc, { json, owner: me.user.uid, ownerName: me.name, gone: false, updated: t });
  await refreshLessons(0); return id;
}
export async function removeLesson(id) { await F.updateDoc(ref('lessons', id), { json: '{}', gone: true, updated: F.serverTimestamp() }); await refreshLessons(0); }
export async function uploadCloudImage(file) {
  const data = await photoData(file), pid = newId() + newId();
  await F.setDoc(ref('qphotos', pid), { data }); return cloudSrc(pid);
}
/** รูปจริงของโจทย์ → blob: URL · จำไว้ในเบราว์เซอร์ ไม่ต้องโหลดซ้ำ · null = ยังไม่ได้ต่อฐานข้อมูล */
const pics = {};
export const cloudImage = pid => pics[pid] ??= (async () => {
  const box = await globalThis.caches?.open('qphotos').catch(() => null), key = new URL('qphotos/' + pid, location.href).href, hit = await box?.match(key);
  if (hit) return URL.createObjectURL(await hit.blob());
  if (!me.online) { delete pics[pid]; return null; }
  const s = await F.getDoc(ref('qphotos', pid)), data = s.exists() ? s.data().data : '';
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data)) throw new Error('ไม่พบรูป');
  const blob = await fetch(data).then(r => r.blob()); await box?.put(key, new Response(blob)).catch(() => {});
  return URL.createObjectURL(blob);
})().catch(e => { delete pics[pid]; throw e; });

// ---------- ห้องเรียน ----------
export const CODE = /^[A-Z0-9]{8}$/;
const room = s => ({ id: s.id, name: str(s.data().name, 80), owner: str(s.data().owner, 128), ownerName: str(s.data().ownerName, 80), created: num(s.data().created), lastPost: num(s.data().lastPost), ranking: s.data().ranking === true,
  teachers: Object.fromEntries(Object.entries(obj(s.data().teachers)).map(([u, n]) => [u, str(n, 80) || 'ไม่มีชื่อ'])) }); // ครูร่วม { uid: ชื่อ }
/** ฉันเป็นครูร่วมของห้องนี้ */
export const coTeach = r => Object.hasOwn(r.teachers || {}, me.user.uid);
/** แอดมินกำลังดูมุมมองนักเรียน → เปิดห้องดูเป็นตัวอย่างได้แม้ไม่ได้เป็นสมาชิก */
export const peek = r => me.role === 'admin' && viewRole() === 'student' && !me.classes.includes(r.id);
const saveMe = async patch => { await F.updateDoc(ref('users', me.user.uid), patch); Object.assign(me, patch); };
export const saveTests = tests => saveMe({ tests }); // Test ที่เคยทำ ['ห้อง/tid'] ไว้ตามลบตอนลบบัญชี
/** เปิด/ปิดอันดับ 10 คนแรกให้นักเรียนในห้องเห็น */
export const setRanking = (id, ranking) => F.updateDoc(ref('classes', id), { ranking });
/** บอกนักเรียนในห้องว่ามีของใหม่ (จุดแดง) */
export const bumpRoom = id => F.updateDoc(ref('classes', id), { lastPost: Date.now() });

/** ห้องที่ฉันเข้าเรียน · ห้องที่ครูลบหรือเอาฉันออกแล้ว จะหายไปเอง (และครูคนนั้นเลิกเห็นผล) */
let roomsAt = 0;
async function checkRooms() {
  roomsAt = Date.now();
  const got = await Promise.all(me.classes.map(async id => {
    const [c, m] = await Promise.all([F.getDoc(ref('classes', id)), F.getDoc(ref('classes', id, 'members', me.user.uid))]);
    return c.exists() && m.exists() ? { ...room(c), staff: m.data().teacher === true } : null; // staff = เข้ามาในฐานะครู (ไม่ส่งผลของตัวเองให้ใคร)
  }));
  me.rooms = got.filter(Boolean);
  if (me.rooms.length !== me.classes.length) await saveMe({ classes: me.rooms.map(r => r.id) });
}
/** ดูว่ามีประกาศใหม่ไหม ถ้าข้อมูลเดิมเก่ากว่า age (ms) */
export async function refreshRooms(age = 6e4) {
  if (!me.online || !me.classes.length || Date.now() - roomsAt < age) return;
  const old = JSON.stringify(me.rooms);
  try { await checkRooms(); if (JSON.stringify(me.rooms) !== old) { remember(); tell('cloud-rooms'); sync(); } } catch (e) { console.error(e); }
}
/** ห้องที่มีประกาศที่ยังไม่ได้อ่าน */
export const unread = r => r.lastPost > (+localStorage.getItem('post-seen:' + r.id) || 0);
export function markSeen(r, t) { if (t > (+localStorage.getItem('post-seen:' + r.id) || 0)) { localStorage.setItem('post-seen:' + r.id, t); tell('cloud-data'); } }

// ประกาศของห้อง: classes/<รหัส>/posts/<id> = { text, created, edited, pinned } · lastPost ในห้อง = ไว้เช็กว่ามีของใหม่โดยไม่ต้องโหลดประกาศ
export async function listPosts(cid) {
  const s = await F.getDocs(F.query(F.collection(db, 'classes', cid, 'posts'), F.orderBy('created', 'desc'), F.limit(50)));
  return s.docs.map(d => ({ id: d.id, text: str(d.data().text, 3000), created: num(d.data().created), edited: num(d.data().edited), pinned: d.data().pinned === true })).sort((a, b) => b.pinned - a.pinned || b.created - a.created);
}
export async function addPost(cid, text) {
  const t = Date.now();
  await F.setDoc(ref('classes', cid, 'posts', newId()), { text, created: t, edited: 0, pinned: false });
  await bumpRoom(cid);
}
export const editPost = (cid, id, patch) => F.updateDoc(ref('classes', cid, 'posts', id), patch);
export const removePost = (cid, id) => F.deleteDoc(ref('classes', cid, 'posts', id));
export async function findRoom(id) { const s = await F.getDoc(ref('classes', id)); return s.exists() ? room(s) : null; }
/** staff = ครูขอเข้าเป็นครูร่วม (รอเจ้าของห้องกดรับ) */
export async function joinRoom(r, staff = false) {
  const old = me.classes.includes(r.id); if (old && !staff) return;
  if (!old && me.classes.length >= 30) throw new Error('เข้าได้ไม่เกิน 30 ห้อง');
  await F.setDoc(ref('classes', r.id, 'members', me.user.uid), { name: me.name, joined: Date.now(), ...(staff ? { teacher: true } : {}) });
  if (!old) await saveMe({ classes: [...me.classes, r.id] });
  me.rooms = [...me.rooms.filter(x => x.id !== r.id), { ...r, staff }]; await sync();
}
/** แก้รายชื่อครูร่วม: fn({ uid: ชื่อ }) */
export const editTeachers = (id, fn) => F.runTransaction(db, async t => {
  const s = await t.get(ref('classes', id)); if (!s.exists()) throw new Error('ไม่พบห้องนี้แล้ว');
  const x = { ...obj(s.data().teachers) }; fn(x);
  if (Object.keys(x).length > 5) throw new Error('มีครูร่วมได้ไม่เกิน 5 คน');
  t.set(ref('classes', id), { ...s.data(), teachers: x });
});
/** เลิกเป็นครูร่วม (ถ้าเป็นอยู่) */
async function stopTeach(id) { const r = await findRoom(id); if (r && coTeach(r)) await editTeachers(id, t => { delete t[me.user.uid]; }); }
export async function leaveRoom(id) {
  await stopTeach(id);
  await F.deleteDoc(ref('classes', id, 'ranks', me.user.uid)).catch(console.error); // ยังไม่ได้วางกฎใหม่ก็ยังออกได้
  await F.deleteDoc(ref('classes', id, 'members', me.user.uid));
  await saveMe({ classes: me.classes.filter(c => c !== id) });
  me.rooms = me.rooms.filter(r => r.id !== id); await sync();
}
export async function rename(name) {
  await saveMe({ name });
  await Promise.allSettled(me.rooms.map(async r => { const m = ref('classes', r.id, 'members', me.user.uid); await F.updateDoc(m, { name }); if (coTeach(r)) await editTeachers(r.id, t => { t[me.user.uid] = name; }); }));
}
export async function myRooms() {
  const s = await F.getDocs(F.query(F.collection(db, 'classes'), F.where('owner', '==', me.user.uid)));
  return s.docs.map(room).sort((a, b) => b.created - a.created);
}
/** แอดมิน: ทุกห้องในระบบ (200 ห้องล่าสุด) */
export async function allRooms() {
  const s = await F.getDocs(F.query(F.collection(db, 'classes'), F.orderBy('created', 'desc'), F.limit(200)));
  return s.docs.map(room);
}
export async function getUser(uid) { const s = await F.getDoc(ref('users', uid)); return s.exists() ? { uid, name: str(s.data().name, 80) || 'ไม่มีชื่อ', role: s.data().role } : null; }
export async function makeRoom(name) {
  const id = newId();
  await F.setDoc(ref('classes', id), { name, owner: me.user.uid, ownerName: me.name, created: Date.now() });
  return id;
}
export async function members(id) {
  const s = await F.getDocs(F.collection(db, 'classes', id, 'members'));
  return s.docs.map(d => ({ uid: d.id, name: str(d.data().name, 80) || 'ไม่มีชื่อ', joined: num(d.data().joined), teacher: d.data().teacher === true })).sort((a, b) => a.name.localeCompare(b.name, 'th', { numeric: true }));
}
export const removeMember = (id, uid) => F.deleteDoc(ref('classes', id, 'members', uid));
export async function deleteRoom(id) {
  await removeAllTests(id); await wipeBoard(id);
  await Promise.all((await members(id)).map(m => removeMember(id, m.uid))); // ต้องลบสมาชิกก่อน กฎใช้ข้อมูลห้องเช็กสิทธิ์
  const ps = await F.getDocs(F.collection(db, 'classes', id, 'posts'));
  await Promise.all(ps.docs.map(p => removePost(id, p.id)));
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
// แอดมินหลัก (config/main): คนเดียวที่แต่งตั้ง/ถอดแอดมิน และจัดการข้อมูลของผู้ใช้ได้ · กฎในฐานข้อมูลบังคับจริง
export async function claimMain() { await F.setDoc(ref('config', 'main'), { uid: me.user.uid, created: Date.now() }); me.main = true; me.noMain = false; tell('cloud-user'); }
export const renameUser = (uid, name) => F.updateDoc(ref('users', uid), { name });
/** ลบประวัติของผู้ใช้ตาม goneKey (keys = null → ทั้งหมด) · จดว่าลบอะไรไว้ในข้อมูลของเขา เครื่องของเขาจะลบตามตอนซิงก์ */
export async function forgetFor(uid, keys) {
  await F.runTransaction(db, async t => {
    const doc = ref('progress', uid), s = await t.get(doc); if (!s.exists()) return;
    const d = unpack(s.data().json), all = keys || [...[...d.attempts].flatMap(([id, l]) => l.map(a => goneKey.attempt(id, a.date))), ...d.acts.map(goneKey.act), ...d.exams.map(goneKey.exam)];
    t.set(doc, { ...s.data(), json: pack(tidy(d.attempts, d.acts, d.exams, [...d.gone, ...all])), updated: Date.now() });
  });
}
/** ลบผู้ใช้ (ต้องเป็นนักเรียน และไม่มีห้องของตัวเอง): เข้าเว็บอีกครั้งจะเป็นบัญชีใหม่ที่ว่างเปล่า */
export async function removeUser(uid) {
  const s = await F.getDoc(ref('users', uid)); if (!s.exists()) return;
  if ((await F.getDocs(F.query(F.collection(db, 'classes'), F.where('owner', '==', uid)))).docs.length) throw new Error('ผู้ใช้นี้ยังมีห้องเรียนของตัวเองอยู่ — ให้เจ้าของลบหรือยกห้องก่อน');
  await forgetFor(uid, null);
  await dropAnswersOf(uid);
  for (const c of arr(s.data().classes)) await F.deleteDoc(ref('classes', c, 'members', uid));
  await F.deleteDoc(ref('personal', uid)); await F.deleteDoc(ref('users', uid));
}

// ---------- 🎲 โอกาสติด (แอดมินตั้งค่า ทุกคนอ่าน) ----------
export async function getChance() { const s = await F.getDoc(ref('config', 'chance')); if (!s.exists()) return null; const d = s.data(); return { cut: num(d.cut), full: num(d.full), total: num(d.total), seats: num(d.seats), mean: num(d.mean), note: str(d.note, 300), updated: num(d.updated) }; }
export const saveChance = c => F.setDoc(ref('config', 'chance'), { ...c, updated: Date.now() });

// ข้อมูลรายปี chanceYears/<ปี พ.ศ.> = { full, total, seats, cut (0 = ยังไม่ประกาศ), mean (0 = ไม่รู้), note, open (เปิดแบบสอบถาม), askResult (ถามติด/ไม่ติด),
//   pts/res = ผลสำรวจแบบไม่ระบุตัวตน (คะแนนเรียงจากน้อยไปมาก กับผลแต่ละคน p = ติด f = ไม่ติด - = ไม่ตอบ) ที่หน้าแอดมินสรุปให้ }
// คำตอบรายคน chanceYears/<ปี>/answers/<uid> = { score, result: '' | 'pass' | 'fail', updated } · เห็นเฉพาะเจ้าของกับแอดมิน
const cleanYear = (id, d) => ({
  year: +id, full: num(d.full) || 100, total: num(d.total), seats: num(d.seats), cut: num(d.cut), mean: num(d.mean), note: str(d.note, 300),
  open: d.open === true, askResult: d.askResult === true, pts: (Array.isArray(d.pts) ? d.pts : []).filter(Number.isFinite).slice(0, 3000), res: str(d.res, 3000), sumAt: num(d.sumAt), updated: num(d.updated),
});
const YEAR_KEYS = ['full', 'total', 'seats', 'cut', 'mean', 'note', 'open', 'askResult', 'pts', 'res', 'sumAt'];
export async function getYears() {
  const s = await F.getDocs(F.query(F.collection(db, 'chanceYears'), F.limit(60)));
  return s.docs.filter(d => /^\d{4}$/.test(d.id)).map(d => cleanYear(d.id, d.data())).sort((a, b) => a.year - b.year);
}
export const saveYear = y => F.setDoc(ref('chanceYears', String(y.year)), { ...Object.fromEntries(YEAR_KEYS.map(k => [k, y[k] ?? (k === 'note' || k === 'res' ? '' : k === 'pts' ? [] : k === 'open' || k === 'askResult' ? false : 0)])), updated: Date.now() });
export const patchYear = (year, x) => F.updateDoc(ref('chanceYears', String(year)), { ...x, updated: Date.now() });
/** คำตอบทุกคนของปีนั้น (แอดมิน) */
export async function yearAnswers(year) {
  const s = await F.getDocs(F.collection(db, 'chanceYears', String(year), 'answers'));
  return s.docs.map(d => { const x = d.data(); return { uid: d.id, score: Number.isFinite(x.score) ? x.score : NaN, result: ['pass', 'fail'].includes(x.result) ? x.result : '', updated: stamp(x.updated) }; }).filter(a => Number.isFinite(a.score));
}
export async function myAnswer(year) { const s = await F.getDoc(ref('chanceYears', String(year), 'answers', me.user.uid)); if (!s.exists()) return null; const x = s.data(); return { score: x.score, result: x.result || '', updated: stamp(x.updated) }; }
export const sendAnswer = (year, score, result) => F.setDoc(ref('chanceYears', String(year), 'answers', me.user.uid), { score, result, updated: F.serverTimestamp() });
export const dropAnswer = (year, uid = me.user.uid) => F.deleteDoc(ref('chanceYears', String(year), 'answers', uid));
/** ลบทั้งปี: ลบคำตอบก่อน แล้วค่อยลบปี */
export async function removeYear(year) { for (const a of await yearAnswers(year)) await dropAnswer(year, a.uid); await F.deleteDoc(ref('chanceYears', String(year))); }
/** ลบคำตอบแบบสอบถามของคนนี้ทุกปี (ตอนลบบัญชี) */
async function dropAnswersOf(uid) { for (const d of (await F.getDocs(F.query(F.collection(db, 'chanceYears'), F.limit(60)))).docs) await F.deleteDoc(ref('chanceYears', d.id, 'answers', uid)).catch(() => {}); }

// ---------- 🐞 รายงาน Debug ----------
// bugs/<id> = { text, owner, photos: จำนวนรูป, created, fixed, fixedAt, note } ทุกคนที่ login อ่านได้ · files/p0–p4 (รูป) และ files/info (ข้อมูลเครื่อง) เห็นเฉพาะคนแจ้งกับแอดมิน
export const BUG_DAYS = 7; // ตรงกับ firestore.rules
const stamp = v => (typeof v?.toMillis === 'function' ? v.toMillis() : num(v));
/** รายงานทั้งหมด ใหม่สุดก่อน · ไม่มี server คอยลบให้ → ใครเปิดก่อนก็ลบอันที่ครบกำหนดให้ */
export async function listBugs() {
  const s = await F.getDocs(F.query(F.collection(db, 'bugs'), F.orderBy('created', 'desc'), F.limit(100)));
  const all = s.docs.map(d => { const x = d.data(); return { id: d.id, text: str(x.text, 3000), owner: str(x.owner, 128), photos: num(x.photos, 5), created: stamp(x.created), fixed: x.fixed === true, fixedAt: stamp(x.fixedAt), note: str(x.note, 1000) }; });
  const old = b => b.fixed && Date.now() > b.fixedAt + BUG_DAYS * 864e5;
  for (const b of all.filter(old)) removeBug(b).catch(console.error);
  const list = all.filter(b => !old(b)), n = list.filter(b => !b.fixed).length;
  if (me.role === 'admin' && n !== me.bugs) { me.bugs = n; tell('cloud-rooms'); }
  return list;
}
export async function addBug(text, pics, info) {
  const id = newId();
  await F.setDoc(ref('bugs', id), { text, owner: me.user.uid, photos: pics.length, created: F.serverTimestamp(), fixed: false });
  try { await Promise.all([F.setDoc(ref('bugs', id, 'files', 'info'), { data: info.slice(0, 8000) }), ...pics.map((data, i) => F.setDoc(ref('bugs', id, 'files', 'p' + i), { data }))]); }
  catch (e) { await removeBug({ id, photos: pics.length }).catch(() => {}); throw e; } // ส่งไม่ครบ → ไม่ทิ้งของครึ่งๆ ไว้
}
export async function bugFiles(b) {
  const get = async n => { const s = await F.getDoc(ref('bugs', b.id, 'files', n)); return s.exists() ? s.data().data : ''; };
  const [info, ...pics] = await Promise.all(['info', ...Array.from({ length: b.photos }, (_, i) => 'p' + i)].map(get));
  return { info: str(info, 8000), pics: pics.filter(p => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p)) };
}
export const fixBug = (id, fixed, note) => F.updateDoc(ref('bugs', id), { fixed, note, fixedAt: fixed ? F.serverTimestamp() : null });
/** ลบรูปก่อน แล้วค่อยลบรายงาน (กฎใช้รายงานเช็กสิทธิ์ของรูป) */
export async function removeBug(b) {
  await Promise.all(['info', ...Array.from({ length: b.photos }, (_, i) => 'p' + i)].map(n => F.deleteDoc(ref('bugs', b.id, 'files', n))));
  await F.deleteDoc(ref('bugs', b.id));
}

// ---------- ลบบัญชี ----------
/** ลบบัญชีแล้วจะเกิดอะไรกับของที่สร้างไว้: { rooms: [ห้อง], folders: จำนวน } */
export async function leaving() {
  const [rooms, fs] = await Promise.all([myRooms(), myStd()]);
  return { rooms, folders: fs.length };
}
const myStd = async () => (await F.getDocs(F.query(F.collection(db, 'folders'), F.where('owner', '==', me.user.uid)))).docs;
/** ยกห้องให้ครูร่วมคนแรกที่ยังเป็นครูอยู่ (กฎเช็กให้) */
async function handOver(r) {
  for (const [uid, name] of Object.entries(r.teachers)) {
    try {
      await F.runTransaction(db, async t => {
        const s = await t.get(ref('classes', r.id)), teachers = { ...obj(s.data().teachers) }; delete teachers[uid];
        t.set(ref('classes', r.id), { ...s.data(), owner: uid, ownerName: name, teachers });
      });
      return;
    } catch (e) { if (!/permission-denied/.test(e.code)) throw e; }
  }
  throw new Error(`ห้อง "${r.name}": ครูร่วมรับช่วงต่อไม่ได้ (อาจไม่ได้เป็นครูแล้ว) — เอาครูร่วมคนนั้นออก หรือลบห้องก่อน แล้วลองใหม่`);
}
export async function deleteMe() {
  if (examOn()) throw new Error('กำลังสอบอยู่ — ส่งข้อสอบก่อน');
  const u = auth.currentUser;
  await A.reauthenticateWithPopup(u, new A.GoogleAuthProvider()); // ยืนยันว่าเป็นเจ้าของบัญชีจริง
  clearTimeout(timer); if (running) await running;
  closing = true;
  try {
    // ยกห้องให้ครูร่วมก่อน (ถ้าติดปัญหาจะหยุดตรงนี้ ยังไม่มีอะไรถูกลบ) · ห้องที่ไม่มีครูร่วมลบทิ้ง · แฟ้มมาตรฐานอยู่ต่อแบบไม่มีชื่อคนสร้าง
    const mine = await myRooms(), shared = r => Object.keys(r.teachers).length > 0;
    for (const r of mine.filter(shared)) await handOver(r);
    for (const r of mine.filter(r => !shared(r))) await deleteRoom(r.id);
    for (const d of await myStd()) await F.updateDoc(ref('folders', d.id), { owner: '', ownerName: '' });
    for (const d of (await F.getDocs(F.query(F.collection(db, 'questions'), F.where('owner', '==', u.uid)))).docs) await F.updateDoc(ref('questions', d.id), { owner: '', ownerName: '', updated: F.serverTimestamp() });
    for (const d of (await F.getDocs(F.query(F.collection(db, 'lessons'), F.where('owner', '==', u.uid)))).docs) await F.updateDoc(ref('lessons', d.id), { owner: '', ownerName: '', updated: F.serverTimestamp() });
    if (me.main) await F.deleteDoc(ref('config', 'main')); // แอดมินคนอื่นกดรับตำแหน่งต่อได้
    for (const id of me.classes) await stopTeach(id);
    for (const id of me.classes) await F.deleteDoc(ref('classes', id, 'ranks', u.uid));
    for (const id of me.classes) await F.deleteDoc(ref('classes', id, 'members', u.uid));
    await wipeMine(me.tests);
    await dropAnswersOf(u.uid);
    for (const d of (await F.getDocs(F.query(F.collection(db, 'bugs'), F.where('owner', '==', u.uid)))).docs) await removeBug({ id: d.id, photos: num(d.data().photos, 5) });
    await F.deleteDoc(ref('personal', u.uid)); await F.deleteDoc(ref('progress', u.uid)); await F.deleteDoc(ref('users', u.uid));
    await locked(() => { myKeys().forEach(k => localStorage.removeItem(k)); switchOwner('guest'); localStorage.removeItem('stash:' + u.uid); localStorage.removeItem('guest-no:' + u.uid); localStorage.removeItem(CACHE(u.uid)); });
    await notesOf(u.uid).clear().catch(() => {});
    await A.deleteUser(u);
  } finally { closing = false; await onUser(auth.currentUser); }
}
