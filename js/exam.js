// 📝 Practice (ฝึกสอบเองทั้งแฟ้ม · ข้อสอบจริงของห้องเรียนอยู่ใน test.js): 1 ข้อต่อหน้า · จับเวลาถอยหลัง ไม่มีพัก · ดูเฉลยได้หลังส่งหรือหมดเวลาเท่านั้น
// เก็บในเบราว์เซอร์: 'exam' = ที่กำลังสอบอยู่ (เก็บเวลาสิ้นสุดจริง ปิดหน้าเว็บเวลาก็เดินต่อ) · 'exams' = ผลสอบที่ผ่านมา
import { allQuestions, findFolder, hasSolution, store, resultsChanged } from './data.js';
import { esc, renderMath, fmt, toast, ask } from './util.js';
import { imagesHTML, noSolution, slideshow, selfEvaluation } from './practice.js';
import { solBadge, tagsHTML } from './bank.js';

const enc = encodeURIComponent;
const PRESETS = [15, 30, 60, 90, 120, 180]; // นาที
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const active = () => get('exam', null);
const results = () => get('exams', []);
const clock = sec => { const s = Math.max(0, Math.ceil(sec)), h = Math.floor(s / 3600); return (h ? h + ':' : '') + fmt(s % 3600); };
const long = min => { const h = Math.floor(min / 60), m = min % 60; return [h && `${h} ชั่วโมง`, m && `${m} นาที`].filter(Boolean).join(' '); };
const answered = (x, id) => !!x.answers[id]?.trim();
const keyOf = x => x.key ?? x.folder, nameOf = x => findFolder(keyOf(x))?.name ?? x.folder; // แฟ้มของฉัน: ในผลสอบไม่เก็บชื่อจริง ครูจะได้ไม่เห็น
const examUrl = x => '#/exam/' + enc(keyOf(x)), listUrl = key => (key.startsWith('m:') ? '#/folders/mine' : '#/folders');
const title = (x, id) => allQuestions()[id]?.title ?? x.titles[id] ?? id;

// ---------- จบการสอบ ----------
let flush = () => {}; // หน้าสอบที่เปิดอยู่ฝากคำตอบล่าสุดไว้ก่อนส่ง
function finish(reason) {
  flush();
  const x = active(); if (!x) return null;
  const used = Math.min(x.limit * 60, Math.round((Date.now() - x.start) / 1000));
  const { cur, end, ...rest } = x;
  const list = [{ ...rest, used, reason, evaluated: [] }, ...results().filter(r => r.start !== x.start)].slice(0, 50);
  while (!put('exams', list) && list.length > 1) list.pop(); // ที่เก็บเต็ม → ทิ้งผลเก่าสุดก่อน
  localStorage.removeItem('exam');
  for (const id of x.ids) if (answered(x, id)) store.logAct(id, { t: Math.min(Date.now(), x.end) });
  resultsChanged();
  return x.start;
}
/** เฝ้าเวลาทุกหน้า: หมดเวลา → ส่งให้เองแล้วไปหน้าเลือกดูเฉลย */
export function watchExam() {
  const check = () => {
    const x = active(); if (!x || Date.now() < x.end) return;
    const id = finish('time');
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    toast('⏰ หมดเวลา Practice — ส่งคำตอบให้แล้ว', 'info');
    // กำลังแก้งานอื่นค้างอยู่ → ไม่ดึงออกจากหน้า (งานที่ยังไม่บันทึกจะหาย)
    if (!/^#\/(edit|add|scene\/|code|deck-edit|lesson-add|lesson-edit|goal\/note\/)/.test(location.hash)) location.hash = '#/exam-result/' + id;
  };
  check(); setInterval(check, 500);
}
/** ระหว่างสอบ: หน้าที่เห็นเฉลยของข้อในชุดสอบเปิดไม่ได้ */
export const examLocked = hash => !!locker(hash);
/** ลิงก์ของชุดที่กำลังทำอยู่และมีข้อนี้ (Practice หรือ Test ของห้องเรียน) */
function locker(hash) {
  const x = active(), t = get('test-on', null), on = [x && { ids: x.ids, url: examUrl(x) }, t?.end > Date.now() && t].filter(Boolean); if (!on.length) return '';
  let m = hash.match(/^#\/(?:sol|q|one|edit)\/(.+)$/) || hash.match(/^#\/code\/questions\/(.+)\.js$/), id;
  if (m) { try { id = decodeURIComponent(m[1]); } catch { return ''; } }
  else { m = hash.match(/^#\/exam-result\/(\d+)\/(\d+)$/); if (!m) return ''; id = results().find(r => r.start === +m[1])?.ids[+m[2] - 1]; }
  return on.find(o => o.ids.includes(id))?.url || '';
}
export function lockedPage(app) {
  app.innerHTML = `<h1>🔒 กำลังสอบอยู่</h1><p class="card">ข้อนี้อยู่ในชุดที่กำลังสอบ ดูได้หลังส่งคำตอบหรือหมดเวลา<br><br><a class="btn primary" href="${esc(locker(location.hash))}">← กลับไปทำข้อสอบ</a></p>`;
}

// ---------- หน้าสอบ / ตั้งเวลา ----------
export function examPage(app, key) {
  const x = active();
  if (x && keyOf(x) === key) return runPage(app, x);
  const f = findFolder(key), name = f?.name;
  if (!f) { app.innerHTML = `<a href="${listUrl(key)}" class="back">← แฟ้มโจทย์</a><h1>📝 Practice</h1><p class="card">ไม่พบแฟ้มนี้</p>`; return; }
  const past = results().filter(r => keyOf(r) === key), n = f.ids.length;
  app.innerHTML = `<a href="${listUrl(key)}" class="back">← แฟ้มโจทย์</a><h1>📝 Practice: ${esc(name)}</h1>
    ${x ? `<p class="card warn">มี Practice แฟ้ม "${esc(nameOf(x))}" ค้างอยู่ — ต้องส่งก่อนจึงเริ่มชุดใหม่ได้<br><br><a class="btn primary" href="${examUrl(x)}">ไปที่ Practice นั้น</a></p>`
    : !n ? '<p class="card">แฟ้มนี้ยังไม่มีโจทย์</p>' : `
    <div class="card form exam-set"><p><b>${n} ข้อ</b> · 1 ข้อต่อหน้า</p>
      <b>เวลาทำ</b>
      <div class="pal-chips" role="group" aria-label="เวลาทำ">${PRESETS.map(m => `<button data-m="${m}">${long(m)}</button>`).join('')}<button data-m="own">✏️ กำหนดเอง</button></div>
      <div class="own-time" id="x-own"><input id="x-h" type="number" min="0" max="10" step="1" inputmode="numeric" aria-label="ชั่วโมง"> ชั่วโมง
        <input id="x-min" type="number" min="0" max="600" step="1" inputmode="numeric" aria-label="นาที"> นาที</div>
      <p class="muted" id="x-info"></p>
      <ul class="muted"><li>เริ่มแล้ว<b>พักไม่ได้</b> ปิดหน้าเว็บเวลาก็ยังเดิน (กลับมาทำต่อได้ถ้ายังไม่หมดเวลา)</li>
        <li>ไปข้อถัดไปหรือย้อนกลับได้ตลอด คำตอบบันทึกให้อัตโนมัติ · เว้นว่างได้ ส่งกระดาษเปล่าก็ได้</li>
        <li>ดูเฉลยได้หลังส่งเท่านั้น · หมดเวลาแล้วระบบส่งให้เอง</li></ul>
      <button id="x-go" class="primary">▶ เริ่ม Practice</button></div>`}
    ${past.length ? `<h2>Practice ที่ผ่านมา</h2><ul class="qlist">${past.map(r => `<li><a href="#/exam-result/${r.start}"><span>${when(r.start)}</span>
      <small>ตอบ ${r.ids.filter(i => answered(r, i)).length}/${r.ids.length} ข้อ · ใช้เวลา ${clock(r.used)}</small></a></li>`).join('')}</ul>` : ''}`;
  if (x || !n) return;
  const inH = app.querySelector('#x-h'), inM = app.querySelector('#x-min'), go = app.querySelector('#x-go');
  let total = past[0]?.limit || Math.min(600, n * 15), own = !PRESETS.includes(total);
  const fill = () => { inH.value = Math.floor(total / 60); inM.value = total % 60; };
  const info = () => {
    if (own) total = [inH, inM].some(i => i.validity.badInput) ? NaN : +inH.value * 60 + +inM.value; // ช่องว่าง = 0
    const m = total, ok = Number.isInteger(m) && +inH.value >= 0 && +inM.value >= 0 && m >= 1 && m <= 600; go.disabled = !ok;
    app.querySelector('#x-own').hidden = !own;
    app.querySelectorAll('[data-m]').forEach(b => { const on = own ? b.dataset.m === 'own' : +b.dataset.m === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    app.querySelector('#x-info').textContent = ok ? `${long(m)} · เฉลี่ยข้อละ ${clock(m * 60 / n)} ${m / n >= 60 ? 'ชั่วโมง' : 'นาที'}` : 'ตั้งได้ตั้งแต่ 1 นาที ถึง 10 ชั่วโมง (เลขจำนวนเต็ม)';
  };
  fill(); info();
  for (const i of [inH, inM]) { i.oninput = info; i.onkeydown = e => { if (e.key === 'Enter' && !go.disabled) go.click(); }; }
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    if (b.dataset.m === 'own') { own = true; info(); inM.focus(); inM.select(); }
    else { own = false; total = +b.dataset.m; fill(); info(); }
  });
  go.onclick = () => {
    if (active()) { dispatchEvent(new HashChangeEvent('hashchange')); return; } // เริ่มจากอีกแท็บไปแล้ว
    const start = Date.now(), limit = total;
    const ok = put('exam', { key, folder: f.kind === 'mine' ? 'แฟ้มของฉัน' : name, ids: f.ids, titles: Object.fromEntries(f.items.map(([id, q]) => [id, q.title])), start, limit, end: start + limit * 60000, cur: 0, answers: {}, spent: {} });
    if (!ok) { toast('ที่เก็บข้อมูลของเบราว์เซอร์เต็ม — ลบแบบร่างเก่าก่อน', 'err'); return; }
    dispatchEvent(new HashChangeEvent('hashchange'));
  };
}
const when = t => new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });

function runPage(app, x) {
  let last = Date.now(), done = false, warned = false, full = false;
  app.innerHTML = `<div class="exam-bar"><b>📝 ${esc(nameOf(x))}</b><span class="clock" role="timer">⏳ <b id="x-clock"></b></span><button id="x-send" class="primary">✅ ส่งคำตอบ</button></div>
    <div class="exam-nums" id="x-nums" role="group" aria-label="ไปข้อที่"></div><div id="x-body"></div>`;
  const $ = s => app.querySelector(s);
  const save = () => {
    if (done) return;
    const now = Date.now(), id = x.ids[x.cur];
    x.spent[id] = (x.spent[id] || 0) + (Math.min(now, x.end) - Math.min(last, x.end)) / 1000; last = now;
    if (active()?.start !== x.start) return; // ส่งไปแล้ว (เช่นจากอีกแท็บ)
    if (!put('exam', x) && !full) { full = true; toast('ที่เก็บข้อมูลของเบราว์เซอร์เต็ม — คำตอบล่าสุดยังไม่ถูกบันทึก', 'err'); }
  };
  flush = save;
  const nums = () => {
    $('#x-nums').innerHTML = x.ids.map((id, k) => `<button data-k="${k}" class="${k === x.cur ? 'on' : ''} ${answered(x, id) ? 'ans' : ''}" ${k === x.cur ? 'aria-current="page"' : ''} aria-label="ข้อ ${k + 1} ${answered(x, id) ? 'ตอบแล้ว' : 'ยังไม่ตอบ'}">${k + 1}</button>`).join('');
    $('#x-nums').querySelectorAll('button').forEach(b => b.onclick = () => go(+b.dataset.k));
  };
  function go(k) { save(); x.cur = k; save(); draw(); scrollTo(0, 0); }
  function draw() {
    const id = x.ids[x.cur], q = allQuestions()[id], n = x.ids.length;
    $('#x-body').innerHTML = `<h1><small class="muted">ข้อ ${x.cur + 1} / ${n}</small> ${esc(title(x, id))}</h1>
      <div class="card question">${q ? `${q.question ? `<div class="q-text">${esc(q.question)}</div>` : ''}${imagesHTML(q.images)}` : 'โจทย์ข้อนี้ถูกลบไปแล้ว'}</div>
      <label class="lbl" for="x-ans" style="margin-top:18px">คำตอบ / วิธีทำ <small>พิมพ์สมการใน $...$ เช่น $T^2 = a^3$ · เว้นว่างได้</small></label>
      <textarea id="x-ans" rows="9"></textarea><div class="card preview" id="x-prev" hidden></div>
      <div class="exam-nav"><button id="x-back" ${x.cur ? '' : 'disabled'}>← ข้อก่อนหน้า</button>
        ${x.cur < n - 1 ? '<button id="x-next" class="primary">ข้อถัดไป →</button>' : '<button id="x-end" class="primary">✅ ส่งคำตอบ</button>'}</div>`;
    renderMath($('.question'));
    const a = $('#x-ans'), p = $('#x-prev'); let t;
    const show = () => { p.hidden = !a.value.includes('$'); p.textContent = a.value; if (!p.hidden) renderMath(p); };
    a.value = x.answers[id] || ''; show();
    a.oninput = () => { const was = answered(x, id); x.answers[id] = a.value; save(); if (was !== answered(x, id)) nums(); clearTimeout(t); t = setTimeout(show, 250); };
    $('#x-back').onclick = () => go(x.cur - 1);
    if ($('#x-next')) $('#x-next').onclick = () => go(x.cur + 1);
    if ($('#x-end')) $('#x-end').onclick = send;
    nums();
  }
  async function send() {
    const blank = x.ids.filter(id => !answered(x, id)).length;
    const msg = blank === x.ids.length ? 'ยังไม่ได้ตอบเลย — ส่งกระดาษเปล่า?' : blank ? `ส่งคำตอบ? ยังไม่ได้ตอบ ${blank} ข้อ` : 'ส่งคำตอบ?';
    if (!(await ask(msg + '\nส่งแล้วกลับมาแก้ไม่ได้', { ok: '✅ ส่ง', cancel: 'ทำต่อ' })) || done || active()?.start !== x.start) return;
    location.hash = '#/exam-result/' + finish('sent');
  }
  $('#x-send').onclick = send;
  const tick = () => {
    if (!done && active()?.start !== x.start) { if (results().some(r => r.start === x.start)) location.hash = '#/exam-result/' + x.start; return; } // ส่งจากอีกแท็บ
    const left = (x.end - Date.now()) / 1000, c = $('#x-clock'); if (!c) return;
    c.textContent = clock(left); c.parentElement.classList.toggle('low', left <= 300);
    if (left <= 300 && left > 0 && !warned) { warned = true; if (x.limit > 5) toast('⏳ เหลือเวลาไม่ถึง 5 นาที', 'info'); }
  };
  draw(); tick();
  const iv = setInterval(tick, 250), sv = setInterval(save, 5000);
  return () => { save(); done = true; flush = () => {}; clearInterval(iv); clearInterval(sv); };
}

// ---------- ผลสอบ: เลือกข้อเพื่อดูเฉลย ----------
export function examResultPage(app, path) {
  const [start, k] = path.split('/').map(Number), r = results().find(a => a.start === start);
  if (!r) { app.innerHTML = '<a href="#/folders" class="back">← แฟ้มโจทย์</a><h1>📝 ผล Practice</h1><p class="card">ไม่พบผลนี้ในเบราว์เซอร์เครื่องนี้</p>'; return; }
  if (k) return reviewPage(app, r, k - 1);
  const qs = allQuestions(), n = r.ids.filter(id => answered(r, id)).length;
  app.innerHTML = `<a href="${listUrl(keyOf(r))}" class="back">← แฟ้มโจทย์</a><h1>${r.reason === 'time' ? '⏰ หมดเวลา' : '✅ ส่งคำตอบแล้ว'} — ${esc(nameOf(r))}</h1>
    <p class="card">ตอบ <b>${n}/${r.ids.length}</b> ข้อ · ใช้เวลา <b>${clock(r.used)}</b> จาก ${long(r.limit)} · ${when(r.start)}</p>
    <h2>เลือกข้อเพื่อดูเฉลย</h2>
    <ul class="qlist">${r.ids.map((id, i) => `<li><a href="#/exam-result/${r.start}/${i + 1}"><span><b>${i + 1}.</b> ${esc(title(r, id))} ${qs[id] ? tagsHTML(qs[id]) : ''}
        <small class="in-f">${answered(r, id) ? '✍️ ตอบแล้ว' : '▫️ ไม่ได้ตอบ'} · ${clock(r.spent[id] || 0)}${r.evaluated.includes(id) ? ' · 🕸️ ประเมินแล้ว' : ''}</small></span>
        <small>${qs[id] ? solBadge(qs[id]) : 'โจทย์ถูกลบแล้ว'}</small></a></li>`).join('')}</ul>
    <div class="actions"><a class="btn" href="${examUrl(r)}">📝 ทำแฟ้มนี้อีกครั้ง</a></div>`;
}

function reviewPage(app, r, k) {
  const id = r.ids[k], q = allQuestions()[id], back = `#/exam-result/${r.start}`;
  const nav = (i, text) => (r.ids[i] ? `<a class="btn" href="${back}/${i + 1}">${text}</a>` : '<span></span>');
  app.innerHTML = `<a href="${back}" class="back">← ผล Practice</a><h1><small class="muted">ข้อ ${k + 1} / ${r.ids.length}</small> ${esc(title(r, id))}</h1>
    ${q ? `<div class="card question">${q.question ? `<div class="q-text">${esc(q.question)}</div>` : ''}${imagesHTML(q.images)}</div>` : '<p class="card">โจทย์ข้อนี้ถูกลบไปแล้ว</p>'}
    <h2>✍️ คำตอบของฉัน</h2><div class="card preview" id="x-mine"></div>
    ${q ? '<h2>🎬 เฉลย</h2><div id="slides"></div><h2>🕸️ ประเมินตัวเอง</h2><div id="eval"></div>' : ''}
    <div class="lesson-nav">${nav(k - 1, '← ข้อก่อนหน้า')}${nav(k + 1, 'ข้อถัดไป →')}</div>`;
  const mine = app.querySelector('#x-mine');
  if (answered(r, id)) { mine.textContent = r.answers[id]; renderMath(mine); } else mine.innerHTML = '<span class="muted">ไม่ได้ตอบข้อนี้</span>';
  if (!q) return;
  renderMath(app.querySelector('.question'));
  const ev = app.querySelector('#eval');
  if (r.evaluated.includes(id)) ev.innerHTML = '<p class="card">✔ บันทึกผลประเมินข้อนี้แล้ว — ดูภาพรวมที่ <a href="#/eval">หน้าประเมิน</a></p>';
  else selfEvaluation(ev, id, () => ({ seconds: Math.round(r.spent[id] || 0), answer: r.answers[id] || '' }), () => {
    put('exams', results().map(a => (a.start === r.start ? { ...a, evaluated: [...a.evaluated, id] } : a))); resultsChanged();
  });
  const box = app.querySelector('#slides');
  if (!hasSolution(q)) { box.innerHTML = noSolution(id); return; }
  return slideshow(box, q);
}
