// ข้อมูลโจทย์: questions/index.json บอกรายชื่อไฟล์ → โหลด questions/<ชื่อ>.js ทีละไฟล์
let QUESTIONS = {};
let DEV = false;

export async function init() {
  // มี server.js รันอยู่ = โหมดนักพัฒนา (เพิ่ม/แก้โจทย์ได้) · บน GitHub Pages = อ่านอย่างเดียว
  DEV = await fetch('api/ping').then(r => r.ok).catch(() => false);
  await loadQuestions();
}

export async function loadQuestions() {
  const v = Date.now();
  const ids = await fetch(`questions/index.json?v=${v}`).then(r => r.json()).catch(() => []);
  const loaded = await Promise.all(ids.map(id => import(`../questions/${id}.js?v=${v}`)
    .then(m => [id, m.default])
    .catch(e => { console.error(`โหลดโจทย์ ${id} ไม่ได้:`, e); return null; })));
  QUESTIONS = Object.fromEntries(loaded.filter(Boolean));
}

export const allQuestions = () => QUESTIONS;
export const isDev = () => DEV;

// { ชื่อแฟ้ม: [[id, q], ...] } เรียงตามชื่อโจทย์
export function folders() {
  const out = {};
  const sorted = Object.entries(QUESTIONS)
    .sort(([, a], [, b]) => String(a.title).localeCompare(String(b.title), 'th', { numeric: true }));
  for (const [id, q] of sorted) (out[q.folder || 'ไม่มีแฟ้ม'] ??= []).push([id, q]);
  return out;
}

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
