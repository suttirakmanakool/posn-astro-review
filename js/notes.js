// 📓 ที่เก็บโน้ตของ Goal (IndexedDB) — แยกคนละที่ต่อบัญชี: 'guest' = ก่อนมีระบบ login
// โน้ต = { id, kind: 'goal'|'note', title, text, images: [Blob], pinned, done, created, updated }
const open = {};
const db = name => open[name] ??= new Promise((ok, no) => {
  const r = indexedDB.open(name, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('notes', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result); r.onerror = () => { delete open[name]; no(new Error('เบราว์เซอร์นี้ไม่ยอมให้เก็บโน้ต (อาจเป็นโหมดไม่ระบุตัวตน)')); };
});
export function notesOf(who) {
  const name = who === 'guest' ? 'posn-goal' : 'posn-goal-' + who;
  const tx = async (mode, fn) => {
    const t = (await db(name)).transaction('notes', mode), r = fn(t.objectStore('notes'));
    return new Promise((ok, no) => { t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(new Error(t.error?.name === 'QuotaExceededError' ? 'ที่เก็บในเบราว์เซอร์เต็ม — ลบรูปเก่าก่อน' : 'บันทึกโน้ตไม่ได้: ' + (t.error?.message || ''))); });
  };
  return {
    getNotes: async () => (await tx('readonly', s => s.getAll())).sort((a, b) => !!a.done - !!b.done || !!b.pinned - !!a.pinned || b.updated - a.updated),
    getNote: id => tx('readonly', s => s.get(id)),
    putNote: n => tx('readwrite', s => s.put(n)),
    delNote: id => tx('readwrite', s => s.delete(id)),
    count: () => tx('readonly', s => s.count()),
    clear: () => tx('readwrite', s => s.clear()),
  };
}
