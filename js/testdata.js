// ข้อมูลของ 🧪 Test ในห้องเรียน (Firestore) · หน้าจออยู่ใน test.js
// classes/<ห้อง>/tests/<tid>                  = ข้อสอบ { title, questions: [{ id, title, question, images }], minutes, web, open, created, full: คะแนนเต็ม, pass: คะแนนผ่าน }
//   answers/<uid>                             = งานที่นักเรียนส่ง { name, start, updated, submitted, paper, answers: { id: ข้อความ } }
//   answers/<uid>/photos/<p0–p19>             = รูปที่แนบ { q: id โจทย์ ('' = รวมหลายข้อ), data: 'data:image/jpeg;base64,...', created }
//   grades/<uid>                              = คะแนนจากครู { scores: { id หรือ '*': [5 ด้าน] }, note, released, updated } · นักเรียนอ่านได้เมื่อ released
import { cloud, me, newId, str, num, obj, arr, saveTests, bumpRoom } from './cloud.js';
import { AXES } from './radar.js';

export const MAX_PHOTOS = 20, GRACE = 2; // GRACE = นาทีที่เผื่อให้หลังหมดเวลา (ตรงกับ firestore.rules)
const ref = (c, t, ...p) => cloud().ref('classes', c, 'tests', t, ...p);
const list = async (c, ...p) => { const { F, db } = cloud(); return (await F.getDocs(F.collection(db, 'classes', c, 'tests', ...p))).docs; };
const ms = v => (typeof v?.toMillis === 'function' ? v.toMillis() : num(v));
const denied = e => /permission-denied/.test(e.code);
/** อ่านเอกสาร · ไม่มี หรือยังไม่มีสิทธิ์อ่าน → null */
const read = async (r, f) => { try { const s = await cloud().F.getDoc(r); return s.exists() ? f(s) : null; } catch (e) { if (denied(e)) return null; throw e; } };

// ---------- แปลงข้อมูล (ตรวจทุกค่า) ----------
const img = u => (/^(https:\/\/|images\/|questions\/|data:image\/)[^\s"'<>]+$/.test(u) ? u : '');
const toTest = s => {
  const d = s.data();
  return { id: s.id, title: str(d.title, 120) || 'Test', minutes: num(d.minutes, 600), web: d.web !== false, open: d.open === true, created: num(d.created), full: num(d.full, 1e4) || 100, pass: d.pass == null ? (num(d.full, 1e4) || 100) / 2 : num(d.pass, 1e4),
    questions: arr(d.questions).map(obj).map(q => ({ id: str(q.id, 200), title: str(q.title, 300), question: str(q.question, 20000), images: arr(q.images).map(u => img(String(u))).filter(Boolean) })).filter(q => q.id) };
};
const toWork = s => {
  const d = s.data();
  return { uid: s.id, name: str(d.name, 80) || 'ไม่มีชื่อ', start: ms(d.start), updated: ms(d.updated), submitted: d.submitted === true, paper: d.paper === true,
    answers: Object.fromEntries(Object.entries(obj(d.answers)).map(([k, v]) => [k, str(v, 20000)])) };
};
const toGrade = s => {
  const d = s.data(), one = a => AXES.map((_, k) => { const v = arr(a)[k]; return Number.isFinite(v) && v >= 0 && v <= 5 ? v : null; });
  return { uid: s.id, scores: Object.fromEntries(Object.entries(obj(d.scores)).map(([k, a]) => [k, one(a)])), note: str(d.note, 3000), released: d.released === true, updated: num(d.updated) };
};
const toPhoto = s => { const d = s.data(); return /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.data) ? { id: s.id, q: str(d.q, 200), data: d.data } : null; };

const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
/** เฉลี่ยรายด้านจากทุกข้อ (ด้านที่ครูไม่ได้ให้คะแนนเลย = null) */
export const axisMeans = scores => AXES.map((_, k) => { const v = Object.values(scores).map(a => a[k]).filter(x => x != null); return v.length ? mean(v) : null; });
export const complete = scores => axisMeans(scores).every(v => v != null);
export const total = scores => { const v = axisMeans(scores).filter(x => x != null); return v.length ? mean(v) : null; };
export const deadline = (t, w) => (t.minutes ? w.start + t.minutes * 60000 : Infinity);

// ---------- ข้อสอบ ----------
export const listTests = async cid => (await list(cid)).map(toTest).sort((a, b) => b.created - a.created);
export const getTest = (cid, tid) => read(ref(cid, tid), toTest);
export async function addTest(cid, { title, questions, minutes, web, full, pass }) {
  const id = newId();
  await cloud().F.setDoc(ref(cid, id), { title, minutes, web, full, pass, open: false, created: Date.now(), questions: questions.map(q => ({ id: q.id, title: q.title || '', question: q.question || '', images: q.images || [] })) });
  return id;
}
export async function setOpen(cid, tid, open) { await cloud().F.updateDoc(ref(cid, tid), { open }); if (open) await bumpRoom(cid); }
export const setMarks = (cid, tid, full, pass) => cloud().F.updateDoc(ref(cid, tid), { full, pass });
async function wipe(cid, tid, uid) {
  const { F } = cloud();
  await Promise.all((await list(cid, tid, 'answers', uid, 'photos')).map(p => F.deleteDoc(ref(cid, tid, 'answers', uid, 'photos', p.id))));
  await F.deleteDoc(ref(cid, tid, 'answers', uid)); await F.deleteDoc(ref(cid, tid, 'grades', uid));
}
export async function removeTest(cid, tid) {
  const uids = new Set([...await list(cid, tid, 'answers'), ...await list(cid, tid, 'grades')].map(d => d.id));
  for (const u of uids) await wipe(cid, tid, u);
  await cloud().F.deleteDoc(ref(cid, tid));
}
export async function removeAllTests(cid) { for (const d of await list(cid)) await removeTest(cid, d.id); }
/** ลบบัญชี: ลบงานและคะแนนของฉันทุก Test (เรียกหลังออกจากห้องแล้ว — กฎไม่ให้คนที่ยังอยู่ในห้องลบงานเพื่อเริ่มใหม่) */
export async function wipeMine(tests) { for (const x of tests) { const [c, t] = x.split('/'); if (c && t) await wipe(c, t, me.user.uid); } }

// ---------- งานของนักเรียน ----------
export const getWork = (cid, tid, uid = me.user.uid) => read(ref(cid, tid, 'answers', uid), toWork);
export const listWork = async (cid, tid) => (await list(cid, tid, 'answers')).map(toWork);
export async function startWork(cid, tid) {
  const { F } = cloud(), key = `${cid}/${tid}`;
  if (!me.tests.includes(key)) await saveTests([...me.tests, key].slice(-500)); // จดไว้ก่อน ลบบัญชีแล้วจะได้ตามไปลบครบ
  await F.setDoc(ref(cid, tid, 'answers', me.user.uid), { name: me.name, start: F.serverTimestamp(), updated: F.serverTimestamp(), submitted: false, paper: false, answers: {} });
}
export const saveWork = (cid, tid, patch) => { const { F } = cloud(); return F.updateDoc(ref(cid, tid, 'answers', me.user.uid), { ...patch, updated: F.serverTimestamp() }); };
/** เข้าทำต่อ: แตะเอกสารเพื่อเทียบนาฬิกากับ server · null = หมดเวลาหรือปิดรับแล้ว */
export async function resume(cid, tid) {
  try { await saveWork(cid, tid, {}); } catch (e) { if (denied(e)) return null; throw e; }
  const w = await getWork(cid, tid); return w && { ...w, skew: w.updated - Date.now() };
}
export const getPhotos = async (cid, tid, uid = me.user.uid) => (await list(cid, tid, 'answers', uid, 'photos')).map(toPhoto).filter(Boolean).sort((a, b) => a.id.slice(1) - b.id.slice(1));
export const putPhoto = (cid, tid, p) => cloud().F.setDoc(ref(cid, tid, 'answers', me.user.uid, 'photos', p.id), { q: p.q, data: p.data, created: Date.now() });
export const delPhoto = (cid, tid, id) => cloud().F.deleteDoc(ref(cid, tid, 'answers', me.user.uid, 'photos', id));

// ---------- คะแนน ----------
export const getGrade = (cid, tid, uid = me.user.uid) => read(ref(cid, tid, 'grades', uid), toGrade);
export const listGrades = async (cid, tid) => (await list(cid, tid, 'grades')).map(toGrade);
export const putGrade = (cid, tid, uid, g) => cloud().F.setDoc(ref(cid, tid, 'grades', uid), { scores: g.scores, note: g.note, released: g.released, updated: Date.now() });

/** คะแนน 5 ด้าน (เก็บ 0–5) → คะแนนตามคะแนนเต็มของ Test */
export const points = (t, g) => { const s = total(g.scores); return s == null ? null : Math.round(s / 5 * t.full * 10) / 10; };
export const passed = (t, g) => points(t, g) >= t.pass;

// ---------- 🏆 อันดับในห้อง ----------
// classes/<ห้อง>/board/data = { names: { uid: ชื่อ }, tests: { tid: { title, created, full, s: { uid: สัดส่วนที่ได้ 0–1 } } } } เห็นเฉพาะครู
//   board/top = 10 อันดับแรก (นักเรียนเห็นเมื่อครูเปิดอันดับ) · ranks/<uid> = อันดับของนักเรียนคนนั้น (เห็นเองเสมอ)
const bref = (c, ...p) => cloud().ref('classes', c, ...p);
const json = r => read(r, s => { try { return obj(JSON.parse(s.data().json)); } catch { return {}; } });
export const myRanks = cid => json(bref(cid, 'ranks', me.user.uid));
export const topBoard = cid => json(bref(cid, 'board', 'top'));
const placing = list => list.map(([u, v]) => [u, v, 1 + list.filter(x => x[1] > v + 1e-9).length]).sort((a, b) => a[2] - b[2]);
function standings(d) {
  const inRoom = s => Object.entries(s).filter(([u]) => Object.hasOwn(d.names, u)), tests = Object.entries(d.tests).sort(([, a], [, b]) => a.created - b.created), by = {}, ranks = {};
  const note = (u, f) => f(ranks[u] ??= { tests: {} }), out = { tests: [] };
  for (const [tid, x] of tests) {
    const l = placing(inRoom(x.s)); for (const [u, v, r] of l) { (by[u] ??= []).push(v); note(u, o => { o.tests[tid] = { r, n: l.length }; }); }
    out.tests.unshift({ title: x.title, full: x.full, top: l.slice(0, 10).map(([u, v, r]) => [r, d.names[u], Math.round(v * x.full * 10) / 10]) });
  }
  out.tests = out.tests.slice(0, 20);
  const avg = placing(Object.entries(by).map(([u, v]) => [u, mean(v)])), grow = placing(Object.entries(by).filter(([, v]) => v.length > 1).map(([u, v]) => [u, v.at(-1) - v.at(-2)])), pct = v => Math.round(v * 1000) / 10;
  for (const [u, v, r] of avg) note(u, o => { o.avg = { r, n: avg.length, v: pct(v) }; });
  for (const [u, v, r] of grow) note(u, o => { o.grow = { r, n: grow.length, v: pct(v) }; });
  out.avg = avg.slice(0, 10).map(([u, v, r]) => [r, d.names[u], pct(v)]); out.grow = grow.filter(x => x[1] > 0).slice(0, 10).map(([u, v, r]) => [r, d.names[u], pct(v)]);
  return { top: out, ranks };
}
/** คิดอันดับใหม่หลังส่งผล/ดึงผลกลับ/ลบ Test · people = นักเรียนที่อยู่ในห้องตอนนี้ [{ uid, name }] · tids = Test ที่คะแนนเปลี่ยน (ว่าง = แค่รายชื่อคนเปลี่ยน) */
export async function syncBoard(cid, people, tids = []) {
  const { F } = cloud(), old = await json(bref(cid, 'board', 'data')), d = { names: Object.fromEntries(people.map(p => [p.uid, p.name])), tests: structuredClone(obj(old?.tests)) };
  const all = await listTests(cid), todo = old ? all.filter(t => tids.includes(t.id)) : all; // ครั้งแรก = คิดทุก Test
  for (const t of todo) {
    const s = Object.fromEntries((await listGrades(cid, t.id)).filter(g => g.released && total(g.scores) != null).map(g => [g.uid, Math.round(total(g.scores) / 5 * 1e4) / 1e4]));
    if (Object.keys(s).length) d.tests[t.id] = { title: t.title, created: t.created, full: t.full, s }; else delete d.tests[t.id];
  }
  for (const id of Object.keys(d.tests)) if (!all.some(t => t.id === id)) delete d.tests[id];
  const a = old ? standings({ names: obj(old.names), tests: obj(old.tests) }) : { ranks: {} }, b = standings(d), updated = Date.now(), S = JSON.stringify;
  if (old && S(old) === S(d)) return;
  for (const u of new Set([...Object.keys(a.ranks), ...Object.keys(b.ranks)])) {
    if (!b.ranks[u]) await F.deleteDoc(bref(cid, 'ranks', u)); else if (S(a.ranks[u]) !== S(b.ranks[u])) await F.setDoc(bref(cid, 'ranks', u), { json: S(b.ranks[u]), updated });
  }
  await F.setDoc(bref(cid, 'board', 'top'), { json: S(b.top), updated }); await F.setDoc(bref(cid, 'board', 'data'), { json: S(d), updated }); // data เขียนท้ายสุด: ถ้าหลุดกลางทาง ครั้งหน้าจะทำซ้ำให้ครบ
}
/** มีคนเข้า/ออกห้องหลังคิดอันดับครั้งก่อน → เอาชื่อคนที่ออกไปแล้วออกจากอันดับ */
export async function checkBoard(cid, people) {
  const d = await json(bref(cid, 'board', 'data')); if (d && Object.keys(obj(d.names)).some(u => !people.some(p => p.uid === u))) await syncBoard(cid, people);
}
export async function wipeBoard(cid) {
  const { F, db } = cloud();
  for (const x of (await F.getDocs(F.collection(db, 'classes', cid, 'ranks'))).docs) await F.deleteDoc(bref(cid, 'ranks', x.id));
  for (const n of ['data', 'top']) await F.deleteDoc(bref(cid, 'board', n));
}

/** ย่อรูปให้พอเก็บในฐานข้อมูล (เอกสารละไม่เกิน 1 MB) แต่ยังอ่านลายมือออก */
export async function photoData(file) {
  if (!file.type.startsWith('image/')) throw new Error('แนบได้เฉพาะไฟล์รูป');
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('เปิดรูปนี้ไม่ได้ — ลองถ่ายใหม่ หรือแปลงเป็น JPG ก่อน'); });
  let side = 1700, q = 0.8;
  for (let i = 0; i < 10; i++) {
    const k = Math.min(1, side / Math.max(bmp.width, bmp.height)), c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(bmp.width * k)), height: Math.max(1, Math.round(bmp.height * k)) }), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const u = c.toDataURL('image/jpeg', q); if (u.length < 6e5) return u;
    if (q > 0.55) q -= 0.12; else side *= 0.8;
  }
  throw new Error('รูปนี้ใหญ่เกินไป');
}
