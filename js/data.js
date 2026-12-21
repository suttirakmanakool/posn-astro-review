// ข้อมูลโจทย์/บทเรียน: <โฟลเดอร์>/index.json บอกรายชื่อไฟล์ → โหลด <โฟลเดอร์>/<ชื่อ>.js ทีละไฟล์
let QUESTIONS = {};                     // = FILES + โจทย์บนคลาวด์ (ชื่อซ้ำ → ใช้ของคลาวด์)
let FILES = {}, CLOUDQ = {}, QINFO = {};
const mixQ = () => { QUESTIONS = { ...FILES, ...CLOUDQ }; };
/** cloud.js ใส่โจทย์ที่ครูบันทึกผ่านเว็บ: [{ id, q, owner, ownerName }] */
export function setCloudQuestions(list) { CLOUDQ = Object.fromEntries(list.map(x => [x.id, x.q])); QINFO = Object.fromEntries(list.map(x => [x.id, x])); mixQ(); }
/** โจทย์ข้อนี้อยู่บนคลาวด์ไหม → { owner, ownerName } */
export const cloudQ = id => (Object.hasOwn(QINFO, id) ? QINFO[id] : null);
export const inFile = id => Object.hasOwn(FILES, id);
let LESSONS = {};                       // = FILEL + บทเรียนบนคลาวด์ (ชื่อซ้ำ → ใช้ของคลาวด์)
let FILEL = {}, CLOUDL = {}, LINFO = {};
const mixL = () => { LESSONS = { ...FILEL, ...CLOUDL }; };
/** cloud.js ใส่บทเรียนที่ครูบันทึกผ่านเว็บ: [{ id, l, owner, ownerName }] */
export function setCloudLessons(list) { CLOUDL = Object.fromEntries(list.map(x => [x.id, x.l])); LINFO = Object.fromEntries(list.map(x => [x.id, x])); mixL(); }
export const cloudL = id => (Object.hasOwn(LINFO, id) ? LINFO[id] : null);
let DECKS = {};                         // presentation (decks/<ชื่อ>.js) = หลายสไลด์ต่อกัน
let BANK = { folders: [], stars: [] };  // questions/folders.json: แฟ้ม [{ name, star, questions: [id] }] + โจทย์ที่ติดดาว
let DEV = false;                        // มี server.js (แก้ไฟล์ได้)
let EDIT = false, OWNER = false;        // ประเภทผู้ใช้ที่กำลังดูอยู่: แก้ไขได้ไหม · เป็นแอดมินไหม (app.js ตั้งให้)
export const setRights = (edit, owner) => { EDIT = edit; OWNER = owner; };

export async function init() {
  // มี server.js รันอยู่ = โหมดนักพัฒนา (เพิ่ม/แก้โจทย์ได้) · บน GitHub Pages = อ่านอย่างเดียว
  DEV = await fetch('api/ping').then(r => r.ok).catch(() => false);
  await Promise.all([loadQuestions(), loadLessons(), loadDecks()]);
}

async function loadDir(dir) {
  const v = Date.now();
  const ids = await fetch(`${dir}/index.json?v=${v}`).then(r => (r.ok ? r.json() : [])).catch(() => []);
  const loaded = await Promise.all(ids.map(id => import(`../${dir}/${id}.js?v=${v}`)
    .then(m => [id, m.default])
    .catch(e => { console.error(`โหลด ${dir}/${id}.js ไม่ได้:`, e); return null; })));
  return Object.fromEntries(loaded.filter(Boolean));
}
// โหลดซ้อนกัน (เช่น ลบหลายไฟล์ติดกัน) → ใช้ผลของครั้งล่าสุดเท่านั้น ไม่ให้ผลเก่าที่มาช้าทับ
function latest(fn) {
  let last = null;
  return () => { const my = last = fn().then(apply => (my === last ? apply() : last)); return my; };
}
export const loadQuestions = latest(async () => { const q = await loadDir('questions'), b = await fetchBank(q); return () => { FILES = q; mixQ(); BANK = b; }; });
export const loadLessons = latest(async () => { const l = await loadDir('lessons'); return () => { FILEL = l; mixL(); }; });
export const loadDecks = latest(async () => { const d = await loadDir('decks'); return () => { DECKS = d; }; });
/** ใครใช้ฉากนี้อยู่บ้าง: ['โจทย์ "..."', 'presentation "..."'] · skip = ชื่อ presentation ที่ไม่นับ */
export function sceneUsers(name, skip) {
  const uses = x => x.steps?.some(s => s.scene === name), out = [];
  for (const q of Object.values(QUESTIONS)) if (uses(q)) out.push(`โจทย์ "${q.title}"`);
  for (const l of Object.values(LESSONS)) if (uses(l)) out.push(`บทเรียน "${l.title}"`);
  for (const [n, d] of Object.entries(DECKS)) if (n !== skip && uses(d)) out.push(`presentation "${n}"`);
  return out;
}
export const allDecks = () => DECKS;

async function fetchBank(qs = QUESTIONS) {
  const j = await fetch('questions/folders.json?v=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  if (Array.isArray(j?.folders)) return { folders: j.folders.map(f => ({ ...f, questions: f.questions || [] })), stars: j.stars || [] };
  // ยังไม่มีไฟล์แฟ้ม (รูปแบบเก่า: ชื่อแฟ้มอยู่ในไฟล์โจทย์)
  const by = {};
  for (const [id, q] of Object.entries(qs)) if (q.folder) (by[q.folder] ??= []).push(id);
  return { folders: Object.entries(by).map(([name, questions]) => ({ name, questions })), stars: [] };
}
/** โหลดแฟ้มใหม่ · คืน true ถ้ามีอะไรเปลี่ยน */
export async function reloadBank() { const old = JSON.stringify(BANK); BANK = await fetchBank(); return JSON.stringify(BANK) !== old; }
/** แก้แฟ้ม/ดาว แล้วบันทึกลงไฟล์ (อ่านล่าสุดก่อนเสมอ กันสองแท็บเขียนทับกัน) */
let queue = Promise.resolve();
export function updateBank(fn) {
  const job = queue.then(async () => {
    const b = await fetchBank(); fn(b);
    await api('folders', { method: 'POST', body: JSON.stringify(b) }); BANK = b;
  });
  queue = job.catch(() => {});
  return job;
}

export const allQuestions = () => QUESTIONS;
export const allLessons = () => LESSONS;
/** แก้ไฟล์ได้: มี server และไม่ใช่มุมมองนักเรียน */
export const isDev = () => DEV && EDIT;
export const hasServer = () => DEV;

// จัดกลุ่ม { ชื่อกลุ่ม: [[id, item], ...] } เรียงตามชื่อ (เลขนำหน้าเรียงแบบตัวเลข: 2 มาก่อน 10)
function groupBy(items, key, none) {
  const out = {};
  const sorted = Object.entries(items)
    .sort(([, a], [, b]) => String(a.title).localeCompare(String(b.title), 'th', { numeric: true }));
  for (const [id, q] of sorted) (out[q[key] || none] ??= []).push([id, q]);
  return out;
}
// แฟ้ม 3 ชนิด: file = ในไฟล์ folders.json · std = ครูสร้างบนคลาวด์ (cloud.js ใส่ให้) · mine = ส่วนตัว (localStorage แยกตามบัญชี + ซิงก์)
// key = ตัวระบุที่ใช้ในลิงก์: ชื่อแฟ้ม / c:<id> / m:<id>
let CLOUD = [];
export const setCloudFolders = list => { const hit = JSON.stringify(list) !== JSON.stringify(CLOUD); CLOUD = list; return hit; };
const asFolder = (f, kind) => { const ids = f.questions.filter(id => id in QUESTIONS); return { kind, id: f.id, key: kind === 'file' ? f.name : (kind === 'std' ? 'c:' : 'm:') + f.id, name: f.name, owner: f.owner, ownerName: f.ownerName, ids, items: ids.map(id => [id, QUESTIONS[id]]) }; };
const byStar = (a, b) => isStar('f', b.key) - isStar('f', a.key) || a.name.localeCompare(b.name, 'th', { numeric: true });
/** แฟ้ม (ติดดาวขึ้นก่อน): [{ kind, key, name, ids, items: [[id, โจทย์]] }] */
export const stdFolders = () => [...BANK.folders.map(f => asFolder(f, 'file')), ...CLOUD.map(f => asFolder(f, 'std'))].sort(byStar);
export const myFolders = () => read('myfolders', []).filter(f => !f.gone).map(f => asFolder(f, 'mine')).sort(byStar);
export const folderList = () => [...stdFolders(), ...myFolders()];
export const findFolder = key => folderList().find(f => f.key === key);
export const foldersOf = id => [...new Set(folderList().filter(f => f.ids.includes(id)).map(f => f.name))];

// แฟ้มของฉัน: { id, name, questions, updated, gone } · ลบ = ทำเครื่องหมาย gone ไว้ เครื่องอื่นจะได้ลบตาม
const putMine = f => { localStorage.setItem('myfolders', JSON.stringify([...read('myfolders', []).filter(x => x.id !== f.id), { ...f, updated: Math.max(Date.now(), (f.updated || 0) + 1) }])); resultsChanged(); };
export function addMine(name) {
  if (myFolders().length >= 100) throw new Error('สร้างได้ไม่เกิน 100 แฟ้ม');
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7); putMine({ id, name, questions: [] }); return id;
}
export function editMine(id, fn) { const f = read('myfolders', []).find(x => x.id === id && !x.gone); if (!f) throw new Error('ไม่พบแฟ้มนี้แล้ว'); fn(f); putMine(f); }
export const removeMine = id => { const f = read('myfolders', []).find(x => x.id === id); if (f) putMine({ id, name: '', questions: [], gone: true, updated: f.updated }); };
export const hasSolution = q => !!q.steps?.some(s => s.text || s.math || s.image || s.scene);
/** แท็กทั้งหมด [[แท็ก, จำนวนข้อ]] เรียงจากใช้บ่อย */
export function allTags() {
  const n = {};
  for (const q of Object.values(QUESTIONS)) for (const t of q.tags || []) n[t] = (n[t] || 0) + 1;
  return Object.entries(n).sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'th', { numeric: true }));
}

// ดาว: เป็นของส่วนตัว เก็บในเบราว์เซอร์แยกตามบัญชี (ดาวเดิมในไฟล์ folders.json เห็นเฉพาะแอดมิน)
const localStars = () => read('stars', {});
export function isStar(kind, key) {
  const mine = localStars()[kind + ':' + key];
  return mine ?? (OWNER && (kind === 'q' ? BANK.stars.includes(key) : !!BANK.folders.find(f => f.name === key)?.star));
}
export function toggleStar(kind, key) { localStorage.setItem('stars', JSON.stringify({ ...localStars(), [kind + ':' + key]: !isStar(kind, key) })); }
export const topics = () => groupBy(LESSONS, 'topic', 'ทั่วไป');

// เรียก API ของ server.js
export async function api(path, opts = {}) {
  const r = await fetch('api/' + path, { ...opts, headers: { ...opts.headers, 'X-Dev': '1' } });
  const j = await r.json().catch(() => ({}));
  if (r.status === 404 && j.error === 'not found') throw new Error('server ที่รันอยู่เป็นรุ่นเก่า — ปิดแล้วเปิดใหม่ (Ctrl+C แล้ว Ctrl+Shift+B ใน VS Code)');
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}

// ประวัติการทำ (เก็บในเบราว์เซอร์ · ถ้า login จะซิงก์ขึ้นคลาวด์ด้วย ดู cloud.js)
export const resultsChanged = () => window.dispatchEvent(new Event('results-changed'));
const read = (k, d) => JSON.parse(localStorage.getItem(k) || JSON.stringify(d));
/** ชื่อของรายการประวัติแต่ละอัน ใช้จำว่าลบอะไรไปแล้ว (t| = ซ่อน Test ของห้องเรียน) */
export const goneKey = { attempt: (id, date) => `a|${id}|${date}`, act: a => `c|${a.t}|${a.id}`, exam: r => 'e|' + r.start, test: key => 't|' + key };
const iso = d => { const t = new Date(d); return Number.isNaN(+t) ? String(d) : t.toISOString(); };
export const store = {
  gone: () => new Set(read('gone', [])),
  exams: () => read('exams', []),
  /** ทุกข้อที่เคยบันทึกผล (รวมข้อที่ไฟล์โจทย์ถูกลบไปแล้ว): [[id, [ครั้งที่ทำ]]] */
  allAttempts: () => Object.keys(localStorage).filter(k => k.startsWith('attempts:')).map(k => [k.slice(9), read(k, []).map(a => ({ ...a, date: iso(a.date) }))]),
  /** ลบรายการตาม goneKey ออกจากเครื่องนี้ แล้วจำไว้ให้เครื่องอื่นลบตามตอนซิงก์ */
  forget(keys) {
    const dead = new Set(keys), keep = (k, f) => { const all = read(k, []), left = all.filter(x => !dead.has(f(x))); if (left.length < all.length) { if (left.length) localStorage.setItem(k, JSON.stringify(left)); else localStorage.removeItem(k); } };
    for (const k of Object.keys(localStorage)) if (k.startsWith('attempts:')) keep(k, a => goneKey.attempt(k.slice(9), iso(a.date)));
    keep('acts', goneKey.act); keep('exams', goneKey.exam);
    localStorage.setItem('gone', JSON.stringify([...new Set([...store.gone(), ...dead])])); resultsChanged();
  },
  attempts: id => read('attempts:' + id, []),
  addAttempt(id, a) { localStorage.setItem('attempts:' + id, JSON.stringify([...store.attempts(id), a])); resultsChanged(); },
  // ทุกครั้งที่ส่งคำตอบ (แม้ไม่ได้ให้คะแนนตัวเอง): { t: เวลา, id, hints: จำนวนคำใบ้ที่ขอ }
  acts: () => read('acts', []),
  logAct(id, x = {}) { localStorage.setItem('acts', JSON.stringify([...store.acts(), { t: Date.now(), id, ...x }])); resultsChanged(); },
  /** วันที่มาทำ: Map('2026-12-18' → Set(id โจทย์)) รวมข้อที่ลบไปแล้วด้วย ประวัติจะได้ไม่หาย */
  days() {
    const out = new Map(), add = (t, id) => { const d = new Date(t).toLocaleDateString('sv'); if (!out.has(d)) out.set(d, new Set()); out.get(d).add(id); };
    for (const a of store.acts()) add(a.t, a.id);
    for (const k of Object.keys(localStorage)) if (k.startsWith('attempts:')) for (const a of read(k, [])) add(a.date, k.slice(9));
    for (const r of read('exams', [])) for (const id of r.ids) if (r.answers[id]?.trim()) add(r.start, id);
    return out;
  },
  draft: id => localStorage.getItem('draft:' + id) || '',
  setDraft: (id, v) => localStorage.setItem('draft:' + id, v),
};
