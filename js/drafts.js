// 📝 แบบร่าง: เก็บงานที่ยังไม่เสร็จไว้ในเบราว์เซอร์ของเครื่องนี้ (localStorage)
// แยกตามบัญชี ไม่แชร์กัน (cloud.js สลับให้ตอนเข้า/ออกจากระบบ) · ใช้ได้ทั้งบนคอมและมือถือ (ไม่ต้องมี server) · ย้ายข้ามเครื่องด้วย ส่งออก/นำเข้า ในหน้า 📝 แบบร่าง
import { esc, toast, ask } from './util.js';
import { allQuestions, allLessons, allDecks } from './data.js';

const KEY = 'drafts';

// ชนิดแบบร่าง → ไอคอน ชื่อ และหน้าที่ใช้เปิด
export const DRAFT_TYPES = {
  questions: { icon: '❓', name: 'โจทย์ + เฉลย', page: id => (id ? '#/edit/' + encodeURIComponent(id) : '#/add') },
  lessons:   { icon: '🧑‍🏫', name: 'บทเรียน', page: id => (id ? '#/lesson-edit/' + encodeURIComponent(id) : '#/lesson-add') },
  builder:   { icon: '🎨', name: 'presentation', page: id => (id?.startsWith('deck:') ? '#/deck-edit/' + encodeURIComponent(id.slice(5)) : '#/scene/' + (id ? encodeURIComponent(id) : 'new')) },
  code:      { icon: '🧩', name: 'โค้ด', page: id => '#/code/' + (id || 'new') },
};

const readAll = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const writeAll = all => localStorage.setItem(KEY, JSON.stringify(all));

export const drafts = {
  all: readAll,
  get: key => readAll()[key] || null,
  /** บันทึก (คืน true ถ้าสำเร็จ) */
  set(key, d) {
    const all = readAll();
    all[key] = { ...d, savedAt: new Date().toISOString() };
    try { writeAll(all); return true; }
    catch { toast('พื้นที่เก็บแบบร่างในเบราว์เซอร์เต็ม — ลบแบบร่างเก่า หรือใช้รูปน้อยลง', 'err'); return false; }
  },
  remove(key) { const all = readAll(); delete all[key]; writeAll(all); },
  count: () => Object.keys(readAll()).length,
};

/** key ของแบบร่าง: ไฟล์ที่มีอยู่ = "ชนิด:ชื่อไฟล์" · ของใหม่ = "ชนิด:new-เวลา" (มีได้หลายอัน) */
export const draftKey = (type, id) => `${type}:${id || 'new-' + Date.now().toString(36)}`;
export const isNewKey = key => /:new-/.test(key);
/** แบบร่างของไฟล์ที่ถูกลบไปแล้ว → เปิดเป็นของใหม่ */
const isGone = d => !!d.id && (d.type === 'questions' ? !(d.id in allQuestions()) : d.type === 'lessons' ? !(d.id in allLessons())
  : d.type === 'builder' && d.id.startsWith('deck:') && !(d.id.slice(5) in allDecks()));

// หน้า "เพิ่มใหม่" ที่เปิดจากหน้าแบบร่าง → รู้ว่าต้องโหลดแบบร่างอันไหน
export function openDraft(key) {
  const d = drafts.get(key);
  if (!d) return;
  sessionStorage.setItem('open-draft', key);
  const page = DRAFT_TYPES[d.type].page(isNewKey(key) || isGone(d) ? null : d.id);
  if (location.hash === page) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = page;
}
/** หน้าเพิ่มใหม่เรียกตอนเปิด: มีแบบร่างที่สั่งให้เปิดไหม (ของชนิดนี้) */
export function takeOpenDraft(...types) {
  const key = sessionStorage.getItem('open-draft');
  sessionStorage.removeItem('open-draft');
  const d = key && drafts.get(key);
  return d && types.includes(d.type) ? { key, d } : null;
}

const when = iso => new Date(iso).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });

/**
 * แถบแบบร่างในหน้าแก้ไข
 * key = แบบร่างของหน้านี้ · onOpen(data) = เอาแบบร่างมาใส่ในฟอร์ม
 * คืน { save(type, id, title, data), clear(), key }
 */
export function draftBar(box, { key, type, onOpen }) {
  const st = { key };
  const show = () => {
    const d = drafts.get(st.key);
    // แก้ไฟล์ที่มีอยู่ แล้วมีแบบร่างค้าง → ถามว่าจะเปิดไหม
    box.innerHTML = d && !st.loaded ? `<div class="card draft-note has-btns">📝 มีแบบร่างที่ยังไม่ได้บันทึกลงไฟล์ (${when(d.savedAt)})
        <span class="row-btns"><button class="primary" data-d="open">เปิดแบบร่าง</button><button data-d="rm">ลบแบบร่าง</button></span></div>` : '';
    box.querySelector('[data-d=open]')?.addEventListener('click', () => { st.loaded = true; onOpen(d.data); show(); toast('เปิดแบบร่างแล้ว'); });
    box.querySelector('[data-d=rm]')?.addEventListener('click', async () => { if (await ask('ลบแบบร่างนี้?', { ok: '🗑 ลบ', danger: true })) { drafts.remove(st.key); show(); } });
  };
  show();
  return {
    get key() { return st.key; },
    markLoaded() { st.loaded = true; show(); },
    save(id, title, data) {
      if (drafts.set(st.key, { type, id: id || null, title: title || '(ยังไม่ตั้งชื่อ)', data })) {
        st.loaded = true; show();
        toast(`บันทึกแบบร่างแล้ว ✓ (${when(new Date().toISOString())}) — ดูทั้งหมดที่เมนู 📝 แบบร่าง`);
      }
    },
    clear() { drafts.remove(st.key); },
  };
}

// ---------- หน้า 📝 แบบร่าง ----------
export function draftsPage(app) {
  const render = () => {
    const all = Object.entries(drafts.all()).sort(([, a], [, b]) => b.savedAt.localeCompare(a.savedAt));
    app.innerHTML = `
      <div class="page-head"><h1>📝 แบบร่าง</h1>
        <span class="row-btns"><button id="d-export" ${all.length ? '' : 'disabled'}>📤 ส่งออกเป็นไฟล์</button><button id="d-import">📥 นำเข้าไฟล์</button></span></div>
      <div class="card create-row"><b>✍️ เริ่มงานใหม่</b>
        <span class="row-btns"><a class="btn" href="#/add">❓ โจทย์ + เฉลย</a><a class="btn" href="#/lesson-add">🧑‍🏫 บทเรียน</a>
        <a class="btn" href="#/scene/new">📽 presentation</a><a class="btn" href="#/code/new">🧩 presentation (เขียนโค้ด)</a>
        <a class="btn" href="#/scenes">📂 presentation ทั้งหมด</a></span></div>
      <p class="muted">งานที่กด "📝 บันทึกแบบร่าง" ไว้ · 🔒 เห็นเฉพาะบัญชีนี้ · เก็บในเบราว์เซอร์ของเครื่องนี้เท่านั้น
        · ย้ายไปเครื่องอื่น (เช่น มือถือ → คอม): กด 📤 ส่งออก แล้วนำไฟล์ไปกด 📥 นำเข้า ในเครื่องนั้น
        · บันทึกลงไฟล์จริงได้เฉพาะบนคอมที่รัน server (Ctrl+Shift+B)</p>
      ${all.length ? `<ul class="qlist">${all.map(([key, d]) => {
        const t = DRAFT_TYPES[d.type] || { icon: '❔', name: d.type };
        return `<li><button class="qbtn" data-open="${esc(key)}"><span>${t.icon} ${esc(d.title)}</span>
          <small>${t.name}${isNewKey(key) ? ' · ของใหม่' : isGone(d) ? ` · ไฟล์ ${esc(d.id.replace('deck:', ''))} ถูกลบแล้ว (เปิดเป็นของใหม่)` : ` · แก้ ${esc(d.id.replace('deck:', ''))}`} · ${when(d.savedAt)}</small></button>
          <button class="btn edit" data-rm="${esc(key)}" title="ลบแบบร่าง">🗑</button></li>`;
      }).join('')}</ul>` : '<p class="card">ยังไม่มีแบบร่าง — ในหน้าเพิ่ม/แก้โจทย์ บทเรียน หรือ presentation กด "📝 บันทึกแบบร่าง" เพื่อเก็บงานที่ยังไม่เสร็จ</p>'}
      <input type="file" id="d-file" accept=".json,application/json" hidden>`;
    app.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openDraft(b.dataset.open));
    app.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (await ask('ลบแบบร่างนี้? (กู้คืนไม่ได้)', { ok: '🗑 ลบ', danger: true })) { drafts.remove(b.dataset.rm); render(); } });
    app.querySelector('#d-export').onclick = () => {
      const blob = new Blob([JSON.stringify({ app: 'posn-astro-review', drafts: drafts.all() }, null, 1)], { type: 'application/json' });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `แบบร่าง-${new Date().toISOString().slice(0, 10)}.json` });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    const file = app.querySelector('#d-file');
    app.querySelector('#d-import').onclick = () => file.click();
    file.onchange = async () => {
      try {
        const j = JSON.parse(await file.files[0].text());
        if (j.app !== 'posn-astro-review' || typeof j.drafts !== 'object') throw new Error();
        const all = drafts.all(); let n = 0;
        for (const [k, d] of Object.entries(j.drafts)) if (DRAFT_TYPES[d?.type]) { all[k] = d; n++; }
        localStorage.setItem(KEY, JSON.stringify(all));
        toast(`นำเข้าแบบร่าง ${n} รายการแล้ว ✓`); render();
      } catch { toast('ไฟล์นี้ไม่ใช่ไฟล์แบบร่างของเว็บนี้', 'err'); }
    };
  };
  render();
}
