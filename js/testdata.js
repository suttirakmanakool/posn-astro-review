// ข้อมูลของ 🧪 Test ในห้องเรียน (Firestore) · หน้าจออยู่ใน test.js
// classes/<ห้อง>/tests/<tid>                  = ข้อสอบ { title, questions: [{ id, title, question, images }], minutes, web, open, created }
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
  return { id: s.id, title: str(d.title, 120) || 'Test', minutes: num(d.minutes, 600), web: d.web !== false, open: d.open === true, created: num(d.created),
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
export async function addTest(cid, { title, questions, minutes, web }) {
  const id = newId();
  await cloud().F.setDoc(ref(cid, id), { title, minutes, web, open: false, created: Date.now(), questions: questions.map(q => ({ id: q.id, title: q.title || '', question: q.question || '', images: q.images || [] })) });
  return id;
}
export async function setOpen(cid, tid, open) { await cloud().F.updateDoc(ref(cid, tid), { open }); if (open) await bumpRoom(cid); }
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

/** Test ทั้งหมดที่ฉันทำหรือได้คะแนนแล้ว (รวมที่ส่งกระดาษ และห้องที่ออกมาแล้ว ซึ่ง test = null) */
export async function myTests() {
  const found = new Map(), keys = new Set(me.tests);
  await Promise.all(me.classes.map(async c => { try { for (const t of await listTests(c)) { keys.add(`${c}/${t.id}`); found.set(`${c}/${t.id}`, t); } } catch (e) { if (!denied(e)) throw e; } }));
  const all = await Promise.all([...keys].map(async key => {
    const [c, t] = key.split('/'); if (!c || !t) return null;
    const [work, g] = await Promise.all([getWork(c, t), getGrade(c, t)]), grade = g?.released ? g : null;
    return work || grade ? { key, test: found.get(key) || null, work, grade, t: work?.start || grade.updated } : null;
  }));
  return all.filter(Boolean);
}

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
