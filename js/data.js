// ข้อมูลโจทย์/บทเรียน: <โฟลเดอร์>/index.json บอกรายชื่อไฟล์ → โหลด <โฟลเดอร์>/<ชื่อ>.js ทีละไฟล์
let QUESTIONS = {};
let LESSONS = {};
let DECKS = {};                         // ชุดสไลด์ (decks/<ชื่อ>.js) สร้างจากตัวช่วยสร้างฉาก
let BANK = { folders: [], stars: [] };  // questions/folders.json: แฟ้ม [{ name, star, questions: [id] }] + โจทย์ที่ติดดาว
let DEV = false;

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
export async function loadQuestions() { QUESTIONS = await loadDir('questions'); BANK = await fetchBank(); }
export async function loadDecks() { DECKS = await loadDir('decks'); }
export const allDecks = () => DECKS;

async function fetchBank() {
  const j = await fetch('questions/folders.json?v=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  if (Array.isArray(j?.folders)) return { folders: j.folders.map(f => ({ ...f, questions: f.questions || [] })), stars: j.stars || [] };
  // ยังไม่มีไฟล์แฟ้ม (รูปแบบเก่า: ชื่อแฟ้มอยู่ในไฟล์โจทย์)
  const by = {};
  for (const [id, q] of Object.entries(QUESTIONS)) if (q.folder) (by[q.folder] ??= []).push(id);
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
export async function loadLessons() { LESSONS = await loadDir('lessons'); }

export const allQuestions = () => QUESTIONS;
export const allLessons = () => LESSONS;
export const isDev = () => DEV;

// จัดกลุ่ม { ชื่อกลุ่ม: [[id, item], ...] } เรียงตามชื่อ (เลขนำหน้าเรียงแบบตัวเลข: 2 มาก่อน 10)
function groupBy(items, key, none) {
  const out = {};
  const sorted = Object.entries(items)
    .sort(([, a], [, b]) => String(a.title).localeCompare(String(b.title), 'th', { numeric: true }));
  for (const [id, q] of sorted) (out[q[key] || none] ??= []).push([id, q]);
  return out;
}
/** แฟ้มทั้งหมด (ติดดาวขึ้นก่อน): [{ name, ids, items: [[id, โจทย์]] }] */
export const folderList = () => BANK.folders.map(f => { const ids = f.questions.filter(id => id in QUESTIONS); return { name: f.name, ids, items: ids.map(id => [id, QUESTIONS[id]]) }; })
  .sort((a, b) => isStar('f', b.name) - isStar('f', a.name) || a.name.localeCompare(b.name, 'th', { numeric: true }));
export const foldersOf = id => BANK.folders.filter(f => f.questions.includes(id)).map(f => f.name);
export const hasSolution = q => !!q.steps?.some(s => s.text || s.math || s.image || s.scene);
/** แท็กทั้งหมด [[แท็ก, จำนวนข้อ]] เรียงจากใช้บ่อย */
export function allTags() {
  const n = {};
  for (const q of Object.values(QUESTIONS)) for (const t of q.tags || []) n[t] = (n[t] || 0) + 1;
  return Object.entries(n).sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'th', { numeric: true }));
}

// ดาว: บนคอม (มี server) เก็บลงไฟล์ · บนเว็บจริง/มือถือเก็บในเบราว์เซอร์เครื่องนั้น
const localStars = () => read('stars', {});
export function isStar(kind, key) {
  const mine = DEV ? undefined : localStars()[kind + ':' + key];
  return mine ?? (kind === 'q' ? BANK.stars.includes(key) : !!BANK.folders.find(f => f.name === key)?.star);
}
export async function toggleStar(kind, key) {
  const on = !isStar(kind, key);
  if (!DEV) { localStorage.setItem('stars', JSON.stringify({ ...localStars(), [kind + ':' + key]: on })); return; }
  await updateBank(b => {
    if (kind === 'q') b.stars = on ? [...new Set([...b.stars, key])] : b.stars.filter(x => x !== key);
    else { const f = b.folders.find(x => x.name === key); if (f) { if (on) f.star = true; else delete f.star; } }
  });
}
export const topics = () => groupBy(LESSONS, 'topic', 'ทั่วไป');

// เรียก API ของ server.js
export async function api(path, opts = {}) {
  const r = await fetch('api/' + path, { ...opts, headers: { ...opts.headers, 'X-Dev': '1' } });
  const j = await r.json().catch(() => ({}));
  if (r.status === 404 && j.error === 'not found') throw new Error('server ที่รันอยู่เป็นรุ่นเก่า — ปิดแล้วเปิดใหม่ (Ctrl+C แล้ว Ctrl+Shift+B ใน VS Code)');
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}

// ประวัติการทำ (เก็บในเบราว์เซอร์)
const read = (k, d) => JSON.parse(localStorage.getItem(k) || JSON.stringify(d));
export const store = {
  attempts: id => read('attempts:' + id, []),
  addAttempt(id, a) { localStorage.setItem('attempts:' + id, JSON.stringify([...store.attempts(id), a])); },
  draft: id => localStorage.getItem('draft:' + id) || '',
  setDraft: (id, v) => localStorage.setItem('draft:' + id, v),
};
