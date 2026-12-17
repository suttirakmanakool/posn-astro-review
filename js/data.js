// ข้อมูลโจทย์/บทเรียน: <โฟลเดอร์>/index.json บอกรายชื่อไฟล์ → โหลด <โฟลเดอร์>/<ชื่อ>.js ทีละไฟล์
let QUESTIONS = {};
let LESSONS = {};
let DEV = false;

export async function init() {
  // มี server.js รันอยู่ = โหมดนักพัฒนา (เพิ่ม/แก้โจทย์ได้) · บน GitHub Pages = อ่านอย่างเดียว
  DEV = await fetch('api/ping').then(r => r.ok).catch(() => false);
  await Promise.all([loadQuestions(), loadLessons()]);
}

async function loadDir(dir) {
  const v = Date.now();
  const ids = await fetch(`${dir}/index.json?v=${v}`).then(r => r.json()).catch(() => []);
  const loaded = await Promise.all(ids.map(id => import(`../${dir}/${id}.js?v=${v}`)
    .then(m => [id, m.default])
    .catch(e => { console.error(`โหลด ${dir}/${id}.js ไม่ได้:`, e); return null; })));
  return Object.fromEntries(loaded.filter(Boolean));
}
export async function loadQuestions() { QUESTIONS = await loadDir('questions'); }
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
export const folders = () => groupBy(QUESTIONS, 'folder', 'ไม่มีแฟ้ม');
export const topics = () => groupBy(LESSONS, 'topic', 'ทั่วไป');

// เรียก API ของ server.js
export async function api(path, opts = {}) {
  const r = await fetch('api/' + path, { ...opts, headers: { ...opts.headers, 'X-Dev': '1' } });
  const j = await r.json().catch(() => ({}));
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
