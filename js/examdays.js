// 📅 วันสอบ: แอดมินมาร์คในปฏิทินหน้า Goal · ทุกคนเห็นตัวนับถอยหลังที่หน้าแรก
// เก็บที่ config/exams · เวลาทั้งหมดเป็นเวลาไทย (+07:00) ไม่ว่าเครื่องจะตั้งโซนไหน
import { esc, toast, ask } from './util.js';
import { examDays, editExamDays, viewRole, explain } from './cloud.js';

const DAY = 864e5;
export const canMark = () => viewRole() === 'admin';
const begin = x => Date.parse(`${x.date}T${x.time || '00:00'}:00+07:00`), close = x => Date.parse(`${x.date}T00:00:00+07:00`) + DAY; // แสดงจนจบวันสอบ
export const nice = date => new Date(date + 'T00:00:00').toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
/** สีตามเวลาที่เหลือ: ดูจากเลข "วัน" ที่แสดง: มากกว่า 90 ฟ้า · 61–90 เขียว · 11–60 ส้ม · 0–10 แดง */
export const tone = ms => { const d = Math.floor(ms / DAY); return d > 90 ? 'far' : d > 60 ? 'ok' : d > 10 ? 'near' : 'now'; };

/** ตัวนับถอยหลังหน้าแรก · คืนฟังก์ชันหยุด */
export function countdown(box) {
  let html = '';
  const tick = () => {
    const t = Date.now(), [x, ...rest] = examDays().filter(x => close(x) > t).sort((a, b) => begin(a) - begin(b));
    if (!x) { const h = canMark() ? '<p class="muted cd-none">ยังไม่ได้ตั้งวันสอบ · <a href="#/goal">📅 มาร์คในปฏิทิน</a></p>' : ''; if (h !== html) box.innerHTML = html = h; return; }
    const left = begin(x) - t, s = Math.max(0, Math.floor(left / 1000)), n = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
    const when = y => `${nice(y.date)}${y.time ? ` เวลา ${y.time} น.` : ''}`;
    // โครงเปลี่ยนเฉพาะตอนข้อมูลหรือสีเปลี่ยน ทุกวินาทีแก้แค่ตัวเลข
    const h = `<section class="card cd ${tone(left)}" aria-label="นับถอยหลังวันสอบ"><div class="cd-head"><b>${esc(x.title)}</b><small>${when(x)}</small></div>
      ${left > 0 ? `<div class="cd-nums" role="timer">${['วัน', 'ชั่วโมง', 'นาที', 'วินาที'].map(u => `<span><b></b><small>${u}</small></span>`).join('')}</div>` : `<p class="cd-today">${x.time ? 'ถึงเวลาสอบแล้ว' : 'วันนี้วันสอบ'} ทำให้เต็มที่นะ</p>`}
      ${rest.length ? `<ul class="cd-next">${rest.slice(0, 3).map(y => `<li class="${tone(begin(y) - t)}"><span>${esc(y.title)}</span><small>${when(y)} · อีก <b>${Math.max(0, Math.floor((begin(y) - t) / DAY))}</b> วัน</small></li>`).join('')}</ul>` : ''}</section>`;
    if (h !== html) box.innerHTML = html = h;
    box.querySelectorAll('.cd-nums b').forEach((b, i) => { const v = String(n[i]).padStart(2, '0'); if (b.textContent !== v) b.textContent = v; });
  };
  tick(); const timer = setInterval(tick, 1000); addEventListener('exam-days', tick);
  return () => { clearInterval(timer); removeEventListener('exam-days', tick); };
}

/** เวลาที่พิมพ์ → 'HH:MM' · รับ 8, 830, 0830, 8:30, 8.30 · ไม่ถูกต้อง = '' */
export function readTime(v) {
  const m = v.trim().match(/^(\d{1,2})(?:[:.]?(\d{2}))?$/); if (!m || +m[1] > 23 || +(m[2] || 0) > 59) return '';
  return `${m[1].padStart(2, '0')}:${m[2] || '00'}`;
}

/** กล่องเพิ่ม/แก้วันสอบ (แอดมิน) · x = { date } หรือรายการเดิม */
export function markDialog(x) {
  const d = document.createElement('dialog'), old = !!x.id; d.className = 'ask mark';
  d.innerHTML = `<form><p><b>📅 ${old ? 'แก้วันสอบ' : 'เพิ่มวันสอบ'}</b></p>
    <label>ชื่อการสอบ <input name="title" maxlength="80" required placeholder="เช่น สอวน. ดาราศาสตร์ รอบแรก" autocomplete="off"></label>
    <label>วันที่ <input name="date" type="date" required><small class="muted" id="m-day"></small></label>
    <label class="chk"><input type="checkbox" name="on"> ใส่เวลาเริ่มสอบ</label>
    <label id="m-time">เวลา <small class="muted">พิมพ์ตัวเลข แบบ 24 ชั่วโมง เวลาไทย เช่น 0830 หรือ 13:30</small><input name="time" inputmode="numeric" maxlength="5" placeholder="08:30" autocomplete="off"></label>
    <div class="row-btns">${old ? '<button type="button" class="danger" data-a="del">🗑 ลบ</button>' : ''}<button type="button" data-a="no">ยกเลิก</button><button class="primary">บันทึก</button></div></form>`;
  const f = d.querySelector('form'), el = f.elements, $ = s => d.querySelector(s);
  el.title.value = x.title || ''; el.date.value = x.date || ''; el.on.checked = !!x.time; el.time.value = x.time || '';
  // พิมพ์ปีเป็น พ.ศ. มา → แปลงให้
  const date = () => el.date.value.replace(/^(2[5-9]\d\d)(?=-)/, y => y - 543);
  const show = () => { $('#m-day').textContent = date() ? nice(date()) : ''; $('#m-time').hidden = !el.on.checked; };
  // ช่องเวลาของเบราว์เซอร์แสดง AM/PM ตามภาษาเครื่อง จึงใช้ช่องพิมพ์เอง
  const checkTime = () => { const t = readTime(el.time.value); el.time.setCustomValidity(!el.on.checked || t ? '' : 'พิมพ์เวลา 00:00 ถึง 23:59 เช่น 0830 หรือ 13:30'); return t; };
  el.time.oninput = () => { if (/^\d{4}$/.test(el.time.value)) el.time.value = readTime(el.time.value) || el.time.value; };
  el.time.onblur = () => { el.time.value = checkTime() || el.time.value; };
  el.on.onchange = () => { if (el.on.checked) el.time.focus(); };
  f.oninput = () => { show(); checkTime(); }; show(); checkTime();
  const save = async fn => {
    d.querySelectorAll('button').forEach(b => { b.disabled = true; });
    try { await editExamDays(fn); d.close(); return true; } catch (e) { toast(explain(e), 'err'); d.querySelectorAll('button').forEach(b => { b.disabled = false; }); }
  };
  f.onsubmit = async e => {
    e.preventDefault(); const title = el.title.value.trim(); if (!title) { el.title.focus(); return; }
    const one = { id: x.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title, date: date(), time: el.on.checked ? checkTime() : '' };
    if (await save(list => [...list.filter(y => y.id !== one.id), one])) toast('บันทึกวันสอบแล้ว ✓');
  };
  $('[data-a=no]').onclick = () => d.close();
  if (old) $('[data-a=del]').onclick = async () => { if (await ask(`ลบวันสอบ "${x.title}"?`, { ok: '🗑 ลบ', danger: true }) && await save(list => list.filter(y => y.id !== x.id))) toast('ลบวันสอบแล้ว'); };
  d.onclose = () => d.remove();
  document.body.appendChild(d); d.showModal(); el.title.focus();
}
