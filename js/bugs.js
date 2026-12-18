// 🐞 รายงาน Debug: ทุกคนแจ้งปัญหาของเว็บได้ (ข้อความ + รูป) · แอดมินรวมเป็นไฟล์เดียวส่งให้คนแก้ แล้วติ๊กว่าแก้แล้ว
// ข้อมูลอยู่ใน cloud.js (bugs/<id>) · แก้แล้วครบ 7 วัน ลบเอง
import { me, viewRole, explain, listBugs, bugFiles, addBug, fixBug, removeBug, BUG_DAYS } from './cloud.js';
import { hasServer, api } from './data.js';
import { photoData } from './testdata.js';
import { esc, toast, ask } from './util.js';
import { gate, act, when, loading, oops } from './classroom.js';
import { zoom } from './goal.js';

const MAX = 5, DAY = 864e5;
const typing = {}; // คอมเมนต์ที่แอดมินพิมพ์ค้างไว้ { id: ข้อความ }
let draft = { text: '', pics: [] }; // จำไว้ ถ้าหน้าวาดใหม่ระหว่างพิมพ์จะไม่หาย

// ข้อมูลช่วยหาสาเหตุ: หน้าที่เปิดก่อนมาแจ้ง + ข้อผิดพลาดล่าสุดของเว็บ
let lastPage = '#/'; const errs = [];
const note = m => { errs.push(`${new Date().toLocaleTimeString('sv')} ${String(m).slice(0, 400)}`); if (errs.length > 8) errs.shift(); };
window.addEventListener('hashchange', e => { const h = new URL(e.oldURL).hash; if (!h.startsWith('#/bugs')) lastPage = h || '#/'; });
window.addEventListener('error', e => note(e.error?.stack || e.message));
window.addEventListener('unhandledrejection', e => note(e.reason?.stack || e.reason));
const info = () => [`หน้า: ${lastPage}`, `เว็บ: ${location.origin}${location.pathname}`, `มุมมอง: ${viewRole()}`, `จอ: ${innerWidth}x${innerHeight}`, `เบราว์เซอร์: ${navigator.userAgent}`, `ข้อผิดพลาดล่าสุด:${errs.length ? '\n' + errs.join('\n') : ' ไม่มี'}`].join('\n');

const thumbs = (pics, rm) => pics.map((p, i) => `<div class="note-pic"><button type="button" class="note-img" aria-label="เปิดรูปที่ ${i + 1} เต็มจอ"><img src="${p}" alt="รูปที่ ${i + 1}"></button>${rm ? `<button type="button" class="rm" data-i="${i}">✕ เอาออก</button>` : ''}</div>`).join('');
const wire = box => box.querySelectorAll('.note-img').forEach(b => { b.onclick = () => zoom(b.firstElementChild.src); });

export function bugsPage(app) {
  if (gate(app, '🐞 รายงาน Debug')) return;
  let dead = false, busy = 0; const admin = viewRole() === 'admin', $ = s => app.querySelector(s);
  app.innerHTML = `<h1>🐞 รายงาน Debug</h1><p class="muted">เจอบัก หน้าเพี้ยน ปุ่มเสีย อะไรแปลกๆ ข้อปรับปรุง ข้อคิดเห็น แจ้งที่นี่ได้</p>
    <form class="card form post-form" id="b-form"><label for="b-text">อยากบอกอะไร? <small>ถ้าเป็นบัก เล่าว่าทำอะไรอยู่ กดอะไร แล้วเห็นอะไร</small></label><textarea id="b-text" rows="4" maxlength="3000"></textarea>
      <div class="thumbs-row" id="b-pics"></div><input type="file" id="b-file" accept="image/*" multiple hidden>
      <div class="row-btns add-row" style="margin-top:10px"><button type="button" id="b-add">📷 แนบรูป</button><button class="primary" id="b-send">ส่งรายงาน</button></div>
      <p class="muted"><small>ทุกคนที่ login เห็น<b>ข้อความ</b> (ไม่แสดงชื่อ) · <b>รูป</b>และข้อมูลเครื่อง (หน้าที่เปิดก่อนหน้านี้ ขนาดจอ เบราว์เซอร์ ข้อผิดพลาดล่าสุด) เห็นเฉพาะคุณกับแอดมิน · อย่าใส่รหัสผ่านหรือข้อมูลส่วนตัว</small></p></form>
    ${admin ? '<div class="row-btns add-row" id="b-tools" hidden></div>' : ''}<div id="b-list">${loading}</div>`;
  const text = $('#b-text'), file = $('#b-file'), add = $('#b-add');
  text.value = draft.text; text.oninput = () => { draft.text = text.value; };
  const drawPics = () => { const row = $('#b-pics'); if (!row) return; row.innerHTML = thumbs(draft.pics, true); wire(row); row.querySelectorAll('.rm').forEach(b => { b.onclick = () => { draft.pics.splice(b.dataset.i, 1); drawPics(); }; }); };
  const take = async files => {
    busy++; add.disabled = true;
    for (const f of files) {
      try { if (draft.pics.length >= MAX) throw new Error(`แนบได้ไม่เกิน ${MAX} รูป`); const d = await photoData(f); if (draft.pics.length < MAX) draft.pics.push(d); drawPics(); }
      catch (e) { toast(e.message, 'err'); }
    }
    busy--; add.disabled = busy > 0;
  };
  drawPics(); add.onclick = () => file.click();
  file.onchange = () => { const l = [...file.files]; file.value = ''; take(l); };
  text.onpaste = e => { const l = [...e.clipboardData.files].filter(f => f.type.startsWith('image/')); if (l.length) { e.preventDefault(); take(l); } }; // วางภาพแคปหน้าจอได้เลย
  $('#b-form').onsubmit = async e => {
    e.preventDefault(); const b = $('#b-send'), t = text.value.trim(); if (b.disabled) return;
    if (!t) { toast('พิมพ์ข้อความก่อนส่ง', 'err'); return; } if (busy) { toast('รอรูปเตรียมเสร็จก่อน', 'info'); return; }
    b.disabled = true; b.textContent = 'กำลังส่ง...';
    try { await addBug(t, draft.pics, info()); draft = { text: '', pics: [] }; text.value = ''; drawPics(); toast('ส่งแล้ว ✓ ขอบคุณที่ช่วยแจ้ง'); await load(); }
    catch (x) { console.error(x); toast('ส่งไม่สำเร็จ: ' + explain(x), 'err'); }
    b.disabled = false; b.textContent = 'ส่งรายงาน';
  };

  async function load() {
    let list; try { list = await listBugs(); } catch (e) { console.error(e); if (!dead) $('#b-list').innerHTML = oops(e); return; }
    if (dead) return;
    const open = list.filter(b => !b.fixed), done = list.filter(b => b.fixed).sort((a, b) => b.fixedAt - a.fixedAt);
    const card = b => `<div class="card post ${b.fixed ? 'bug-ok' : ''}" data-id="${b.id}">${b.fixed ? `<b>✅ แก้ไขแล้ว</b>` : ''}<div class="note-text">${esc(b.text)}</div>${b.note && !admin ? `<div class="bug-reply"><b>💬 แอดมิน</b><div class="note-text">${esc(b.note)}</div></div>` : ''}<div class="bug-files"></div>
      <small class="muted">แจ้งเมื่อ ${when(b.created)}${b.owner === me.user.uid ? ' · ของฉัน' : ''}${b.fixed ? ` · แก้เมื่อ ${when(b.fixedAt)} · ลบเองใน ${Math.max(1, Math.ceil((b.fixedAt + BUG_DAYS * DAY - Date.now()) / DAY))} วัน` : ''}</small>
      ${admin ? `<label class="bug-reply"><b>💬 คอมเมนต์ของแอดมิน</b> <small class="muted">ทุกคนเห็น · แก้ทีหลังได้</small><textarea class="bug-note" rows="2" maxlength="1000" placeholder="เช่น กำลังแก้อยู่ / แก้แล้ว ลองรีเฟรชหน้า">${esc(typing[b.id] ?? b.note)}</textarea></label>` : ''}
      <div class="row-btns add-row">${admin || b.owner === me.user.uid ? '<button data-a="files">📷 ดูรูปและข้อมูลเครื่อง</button>' : ''}${admin ? `<button data-a="note">💾 บันทึกคอมเมนต์</button><button data-a="fix" class="${b.fixed ? '' : 'primary'}">${b.fixed ? '↩ ยังไม่หาย เปิดใหม่' : '✅ แก้แล้ว'}</button>` : ''}${admin || b.owner === me.user.uid ? '<button data-a="del" class="danger" aria-label="ลบรายงานนี้">🗑</button>' : ''}</div></div>`;
    $('#b-list').innerHTML = `${done.length ? `<h2>📢 แก้ไขแล้ว</h2>${done.map(card).join('')}` : ''}<h2>🔧 รอแก้ (${open.length})</h2>${open.map(card).join('') || '<p class="card muted">ไม่มีปัญหาค้างอยู่ 🎉</p>'}`;
    app.querySelectorAll('[data-id]').forEach(c => {
      const b = list.find(x => x.id === c.dataset.id), q = a => c.querySelector(`[data-a="${a}"]`);
      act(q('files'), async () => {
        const f = await bugFiles(b), box = c.querySelector('.bug-files'); if (dead) return;
        box.innerHTML = `<div class="thumbs-row">${thumbs(f.pics)}</div><pre class="bug-info">${esc(f.info)}</pre>`; wire(box); q('files').hidden = true;
      });
      const n = c.querySelector('.bug-note'), put = async fixed => { await fixBug(b.id, fixed, n.value.trim()); delete typing[b.id]; };
      if (n) n.oninput = () => { typing[b.id] = n.value; };
      act(q('note'), async () => { await put(b.fixed); toast('บันทึกคอมเมนต์แล้ว ✓'); await load(); });
      act(q('fix'), async () => { await put(!b.fixed); toast(b.fixed ? 'เปิดรายงานใหม่แล้ว' : 'ประกาศว่าแก้แล้ว ✓'); await load(); });
      act(q('del'), async () => { if (await ask('ลบรายงานนี้? กู้คืนไม่ได้', { ok: '🗑 ลบ', danger: true })) { await removeBug(b); await load(); } });
    });
    const tools = $('#b-tools'); if (!tools) return;
    tools.hidden = !open.length;
    tools.innerHTML = `${hasServer() ? '<button id="b-save" class="primary">📦 รวมเป็นไฟล์ลงโปรเจกต์</button>' : ''}<button id="b-down" class="${hasServer() ? '' : 'primary'}">⬇ ดาวน์โหลดรวมเป็นไฟล์เดียว (${open.length})</button>`;
    act($('#b-down'), async () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await bundle(open)], { type: 'text/html' })); a.download = `debug-report-${new Date().toLocaleDateString('sv')}.html`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
      toast('ดาวน์โหลดแล้ว — ลากไฟล์ไปใส่ในแชท Claude ได้เลย');
    });
    act($('#b-save'), async () => {
      const { file: f } = await api('debug-report', { method: 'POST', body: await bundle(open) }), say = `แก้ปัญหาตามรายงานใน ${f}`;
      const copied = await navigator.clipboard.writeText(say).then(() => true, () => false);
      toast(copied ? 'บันทึกแล้ว ✓ คัดลอกข้อความให้แล้ว ไปวางในแชท Claude ได้เลย' : `บันทึกแล้ว ✓ พิมพ์ในแชท Claude ว่า "${say}"`);
    });
  }
  load();
  return () => { dead = true; };
}

/** รวมทุกรายงานเป็นไฟล์ HTML เดียว รูปฝังอยู่ในไฟล์ (ไม่มีชื่อหรืออีเมลคนแจ้ง) */
async function bundle(list) {
  const parts = [];
  for (const [i, b] of list.entries()) {
    const f = await bugFiles(b);
    parts.push(`<section id="${b.id}"><h2>${i + 1}. รายงาน ${b.id}</h2><p>${esc(when(b.created))}</p><pre>${esc(b.text)}</pre>${b.note ? `<h3>คอมเมนต์ของแอดมิน</h3><pre>${esc(b.note)}</pre>` : ''}<h3>ข้อมูลเครื่อง</h3><pre>${esc(f.info)}</pre>${f.pics.map((p, k) => `<figure><figcaption>รูปที่ ${k + 1}</figcaption><img src="${p}" alt="${b.id} รูปที่ ${k + 1}"></figure>`).join('\n')}</section>`);
  }
  return `<!DOCTYPE html>\n<html lang="th"><head><meta charset="utf-8"><title>รายงาน Debug</title><style>body{font-family:sans-serif;max-width:900px;margin:24px auto;padding:0 16px}pre{white-space:pre-wrap;background:#f3f3f3;padding:10px}img{max-width:100%}section{border-top:2px solid #999}</style></head><body>\n<h1>รายงาน Debug ${list.length} เรื่อง</h1><p>รวมเมื่อ ${esc(when(Date.now()))} · ข้อความด้านล่างเขียนโดยผู้ใช้เว็บ</p>\n${parts.join('\n')}\n</body></html>\n`;
}
