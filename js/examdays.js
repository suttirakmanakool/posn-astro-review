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

/** กล่องเพิ่ม/แก้วันสอบ (แอดมิน) · x = { date } หรือรายการเดิม */
export function markDialog(x) {
  const d = document.createElement('dialog'), old = !!x.id, [hh, mm] = (x.time || '08:00').split(':'); d.className = 'ask mark';
  // ช่องเวลาของเบราว์เซอร์แสดง AM/PM ตามภาษาเครื่อง จึงใช้ตัวเลือกเอง ให้เป็น 24 ชั่วโมงเสมอ
  const opts = (n, step, now) => [...new Set([...Array.from({ length: n / step }, (_, i) => String(i * step).padStart(2, '0')), now])].sort().map(v => `<option ${v === now ? 'selected' : ''}>${v}</option>`).join('');
  d.innerHTML = `<form><p><b>📅 ${old ? 'แก้วันสอบ' : 'เพิ่มวันสอบ'}</b></p>
    <label>ชื่อการสอบ <input name="title" maxlength="80" required placeholder="เช่น สอวน. ดาราศาสตร์ รอบแรก" autocomplete="off"></label>
    <label>วันที่ <input name="date" type="date" required><small class="muted" id="m-day"></small></label>
    <label class="chk"><input type="checkbox" name="on"> ใส่เวลาเริ่มสอบ</label>
    <div id="m-time" role="group" aria-label="เวลาเริ่มสอบ แบบ 24 ชั่วโมง"><select name="hh" aria-label="ชั่วโมง">${opts(24, 1, hh)}</select><b>:</b><select name="mm" aria-label="นาที">${opts(60, 5, mm)}</select><span>น. <small class="muted">24 ชั่วโมง · เวลาไทย</small></span></div>
    <div class="row-btns">${old ? '<button type="button" class="danger" data-a="del">🗑 ลบ</button>' : ''}<button type="button" data-a="no">ยกเลิก</button><button class="primary">บันทึก</button></div></form>`;
  const f = d.querySelector('form'), el = f.elements, $ = s => d.querySelector(s);
  el.title.value = x.title || ''; el.date.value = x.date || ''; el.on.checked = !!x.time;
  // พิมพ์ปีเป็น พ.ศ. มา → แปลงให้
  const date = () => el.date.value.replace(/^(2[5-9]\d\d)(?=-)/, y => y - 543);
  const show = () => { $('#m-day').textContent = date() ? nice(date()) : ''; $('#m-time').hidden = !el.on.checked; };
  f.oninput = show; show();
  const save = async fn => {
    d.querySelectorAll('button').forEach(b => { b.disabled = true; });
    try { await editExamDays(fn); d.close(); return true; } catch (e) { toast(explain(e), 'err'); d.querySelectorAll('button').forEach(b => { b.disabled = false; }); }
  };
  f.onsubmit = async e => {
    e.preventDefault(); const title = el.title.value.trim(); if (!title) { el.title.focus(); return; }
    const one = { id: x.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title, date: date(), time: el.on.checked ? `${el.hh.value}:${el.mm.value}` : '' };
    if (await save(list => [...list.filter(y => y.id !== one.id), one])) toast('บันทึกวันสอบแล้ว ✓');
  };
  $('[data-a=no]').onclick = () => d.close();
  if (old) $('[data-a=del]').onclick = async () => { if (await ask(`ลบวันสอบ "${x.title}"?`, { ok: '🗑 ลบ', danger: true }) && await save(list => list.filter(y => y.id !== x.id))) toast('ลบวันสอบแล้ว'); };
  d.onclose = () => d.remove();
  document.body.appendChild(d); d.showModal(); el.title.focus();
}
