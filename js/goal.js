// 🎯 Goal: ที่รวมทุกอย่างที่ช่วยให้มีกำลังใจ — ขอแค่ข้อเดียว · ปฏิทิน · มาไกลแค่ไหน · โน้ตและเป้าหมาย (ใส่รูปได้)
// หลักการ: ไม่นับวันต่อเนื่อง ไม่มีอันดับ ไม่ตำหนิวันที่ขาด
// โน้ตและรูปเก็บในเบราว์เซอร์เครื่องนี้ แยกตามบัญชี (notes.js) ไม่ลงไฟล์โปรเจกต์ — repo เป็นสาธารณะ โน้ตส่วนตัวจะได้ไม่หลุดขึ้นเว็บ
import { allQuestions, hasSolution, store } from './data.js';
import { esc, renderMath, toast, ask } from './util.js';
import { examLocked } from './exam.js';
import { AXES, radarSVG } from './radar.js';
import { notesOf } from './notes.js';
import { owner, isStaff, examDays } from './cloud.js';
import { canMark, markDialog, nice } from './examdays.js';

const enc = encodeURIComponent;
const dayKey = t => new Date(t).toLocaleDateString('sv'); // 2026-12-18 ตามเวลาเครื่อง
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

// ---------- 🌱 ขอแค่ข้อเดียว ----------
/** เลือกโจทย์ให้ 1 ข้อ: ข้อที่ทำน้อยสุดก่อน · มีเฉลยก่อน · ไม่ซ้ำข้อที่เพิ่งเลือก */
export function onePage(app) {
  const all = Object.entries(allQuestions()).filter(([id]) => !examLocked('#/q/' + enc(id)));
  const last = sessionStorage.getItem('one-last'), acts = store.acts();
  const list = all.length > 1 ? all.filter(([id]) => id !== last) : all;
  if (!list.length) {
    app.innerHTML = '<a href="#/goal" class="back">← Goal</a><h1>🌱 ขอแค่ข้อเดียว</h1><p class="card">ยังไม่มีโจทย์ให้ทำ' + (isStaff() ? ' — <a href="#/add">เพิ่มโจทย์สักข้อ</a> ก่อนนะ (แปะรูปโจทย์อย่างเดียวก็พอ)</p>' : '</p>');
    return;
  }
  const rank = ([id, q]) => Math.max(acts.filter(a => a.id === id).length, store.attempts(id).length) * 2 + !hasSolution(q);
  const low = Math.min(...list.map(rank)), best = list.filter(x => rank(x) === low), [id] = best[Math.floor(Math.random() * best.length)];
  sessionStorage.setItem('one-last', id);
  location.replace('#/one/' + enc(id));
}

// ---------- หน้า Goal ----------
const tabs = on => `<h1>🎯 Goal</h1><div class="goal-tabs seg" role="group" aria-label="ส่วนของ Goal">${[['#/goal', '🌱 วันนี้'], ['#/goal/notes', '📓 โน้ต & เป้าหมาย'], ['#/goal/progress', '⛰️ มาไกลแค่ไหน']]
  .map(([h, t], i) => `<a href="${h}" class="${i === on ? 'on' : ''}" ${i === on ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</div>`;

export function goalPage(app) {
  const days = store.days(), today = days.get(dayKey(Date.now()))?.size || 0, total = days.size;
  const past = [...days.keys()].filter(d => d < dayKey(Date.now())).sort().at(-1);
  const away = past ? Math.round((new Date(dayKey(Date.now())) - new Date(past)) / 864e5) : 0;
  const [head, sub] = today ? ['🎉 วันนี้สำเร็จแล้ว', `ทำไป ${today} ข้อ — จะพอแค่นี้ก็ได้ หรือจะทำต่อก็ดี`]
    : away >= 4 ? ['👋 ดีใจที่กลับมา', `ที่ทำไว้ ${total} วันยังอยู่ครบ ไม่มีอะไรหายไป · วันนี้ขอแค่ข้อเดียว`]
    : ['🌱 วันนี้ขอแค่ข้อเดียว', 'ไม่จับเวลา ไม่ต้องเลือกเอง ติดก็ขอคำใบ้ได้ ทำจบ 1 ข้อ = วันนี้สำเร็จ'];
  app.innerHTML = `${tabs(0)}
    <div class="card one-card ${today ? 'done' : ''}"><div><b>${head}</b><p class="muted">${sub}</p></div><a class="btn primary" href="#/one">${today ? '🌱 อีกสักข้อ' : '🌱 เริ่มเลย'}</a></div>
    <div id="g-pin"></div>
    <div id="g-cal" class="card"></div>`;
  const stop = calendar(app.querySelector('#g-cal'), days), off = showNotes(app.querySelector('#g-pin'), n => n.pinned && !n.done, '');
  return () => { stop(); off(); };
}

function calendar(box, days) {
  let y = new Date().getFullYear(), m = new Date().getMonth();
  const draw = () => {
    const now = new Date(), at = y * 12 + m, here = now.getFullYear() * 12 + now.getMonth(), exams = examDays(), edit = canMark();
    const [ly, lm] = (exams.at(-1)?.date || dayKey(now)).split('-').map(Number), last = Math.max(here, edit ? here + 36 : 0, ly * 12 + lm - 1); // เลื่อนไปข้างหน้าได้ถึงเดือนที่มีวันสอบ
    const first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), cur = at === here; let hit = 0;
    const cells = Array.from({ length: n }, (_, i) => {
      const key = dayKey(new Date(y, m, i + 1)), c = days.get(key)?.size || 0, ex = exams.filter(x => x.date === key); if (c) hit++;
      const label = esc(`${i + 1}${c ? ` ทำ ${c} ข้อ` : ''}${ex.map(x => ` · สอบ ${x.title}${x.time ? ' ' + x.time + ' น.' : ''}`).join('')}${edit ? (ex.length ? ' · กดเพื่อแก้' : ' · กดเพื่อเพิ่มวันสอบ') : ''}`), tag = edit ? 'button' : 'span';
      return `<${tag} class="day ${c ? 'hit' : ''} ${ex.length ? 'exam' : ''} ${cur && i + 1 === now.getDate() ? 'today' : ''}" ${edit ? `type="button" data-day="${key}"` : ''} title="${label}" aria-label="${label}">${i + 1}${ex.length ? '<i class="ex">สอบ</i>' : ''}${c ? `<i>${c} ข้อ</i>` : ''}</${tag}>`;
    }).join('');
    box.innerHTML = `<div class="cal-head"><button data-d="-1" aria-label="เดือนก่อน">◀</button><b>📅 ${first.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })}</b><button data-d="1" aria-label="เดือนถัดไป" ${at >= last ? 'disabled' : ''}>▶</button></div>
      <p class="muted">${at > here ? '' : `${cur ? 'เดือนนี้' : 'เดือนนั้น'}มาทำ <b>${hit}</b> วัน · `}สะสมทั้งหมด <b>${days.size}</b> วัน (ขาดไปกี่วัน ของเดิมก็ไม่หาย)</p>
      <div class="cal">${['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map(d => `<small>${d}</small>`).join('')}${'<em></em>'.repeat(first.getDay())}${cells}</div>
      ${(l => l.length ? `<ul class="ex-list">${l.map(x => `<li><span><b>${esc(x.title)}</b><small>${nice(x.date)}${x.time ? ` เวลา ${x.time} น.` : ''}</small></span>${edit ? `<button type="button" data-ex="${esc(x.id)}">✏️ แก้</button>` : ''}</li>`).join('')}</ul>` : '')(exams.filter(x => x.date.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`)))}
      ${edit ? '<div class="row-btns ex-add"><button type="button" id="ex-add">➕ เพิ่มวันสอบ</button><small class="muted">หรือกดที่วันในปฏิทิน · เห็นปุ่มนี้เฉพาะแอดมิน</small></div>' : ''}`;
    box.querySelectorAll('[data-day]').forEach(b => b.onclick = () => markDialog(exams.find(x => x.date === b.dataset.day) || { date: b.dataset.day }));
    box.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => markDialog(exams.find(x => x.id === b.dataset.ex)));
    if (edit) box.querySelector('#ex-add').onclick = () => markDialog({});
    box.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const d = new Date(y, m + +b.dataset.d, 1); y = d.getFullYear(); m = d.getMonth(); draw(); });
  };
  draw(); addEventListener('exam-days', draw);
  return () => removeEventListener('exam-days', draw);
}

// ---------- ⛰️ มาไกลแค่ไหน (เทียบกับตัวเองเท่านั้น) ----------
export function progressPage(app) {
  const acts = store.acts(), days = store.days(), done = new Set([...days.values()].flatMap(s => [...s]));
  const won = [], again = []; let secs = 0;
  for (const [id, q] of Object.entries(allQuestions())) {
    const at = store.attempts(id), sc = at.filter(a => a.scores);
    secs += at.reduce((n, a) => n + (a.seconds || 0), 0);
    const hard = [...sc.filter(a => mean(a.scores) < 3 || a.hints).map(a => +new Date(a.date)), ...acts.filter(a => a.id === id && a.hints).map(a => a.t)];
    const now = sc.at(-1);
    if (hard.length && now && mean(now.scores) >= 3 && !now.hints && +new Date(now.date) > Math.min(...hard)) won.push([id, q]);
    if (sc.length) again.push({ id, q, n: sc.length, a: sc[0], b: now, best: { scores: AXES.map((_, i) => Math.max(...sc.map(x => x.scores[i]))) } });
  }
  const avg = k => AXES.map((_, i) => mean(again.map(x => x[k].scores[i])));
  const twice = again.filter(x => x.n > 1), up = again.filter(x => mean(x.b.scores) > mean(x.a.scores)), h = Math.floor(secs / 3600), min = Math.round(secs % 3600 / 60);
  const link = (id, q, t) => `<li><a href="#/sol/${enc(id)}"><span>${esc(q.title)}</span><small>${t}</small></a></li>`;
  app.innerHTML = `${tabs(2)}
    <div class="stats"><div class="card"><b>${done.size}</b>ข้อที่เคยทำ</div><div class="card"><b>${days.size}</b>วันที่มาทำ</div><div class="card"><b>${h ? h + ' ชม. ' : ''}${min} นาที</b>เวลาที่จับไว้</div></div>
    <h2>💪 เคยติด แต่ตอนนี้ทำได้แล้ว</h2>
    ${won.length ? `<ul class="qlist">${won.map(([id, q]) => link(id, q, '✅ ผ่านแล้ว')).join('')}</ul>` : '<p class="card muted">ข้อที่เคยขอคำใบ้หรือให้คะแนนตัวเองต่ำ พอกลับมาทำได้เองจะขึ้นที่นี่ — ลองกลับไปทำข้อที่เคยติดดูสักข้อ</p>'}
    <h2>📈 เทียบกับตัวเองครั้งแรก</h2>
    ${again.length ? `<div class="eval"><div class="radar">${radarSVG(avg('b'), avg('a'), avg('best'))}</div><div><ul class="legend">${[['a', 'ครั้งแรก'], ['b', 'ครั้งล่าสุด'], ['best', 'ดีที่สุดที่เคยได้']].map(([k, t]) => `<li><i class="lg-${k}"></i>${t} <b>${(mean(avg(k)) * 2).toFixed(1)}</b> / 10</li>`).join('')}</ul><p class="muted">เฉลี่ยจากทุกข้อที่เคยประเมิน ${again.length} ข้อ (ทำซ้ำแล้ว ${twice.length} ข้อ)</p>
        ${up.length ? `<ul class="qlist">${up.map(x => link(x.id, x.q, `${(mean(x.a.scores) * 2).toFixed(1)} → <b>${(mean(x.b.scores) * 2).toFixed(1)}</b>`)).join('')}</ul>` : !twice.length ? '<p>กลับไปทำข้อเดิมอีกครั้ง แล้วเส้นจะเริ่มแยกจากกัน</p>' : '<p>คะแนนยังไม่ขยับ ไม่เป็นไรนะ การกลับมาทำซ้ำก็ช่วยให้จำได้นานขึ้นแล้ว</p>'}</div></div>`
      : '<p class="card muted">ทำโจทย์แล้วกด "บันทึกผล" จะเห็นเส้นเทียบครั้งแรก ครั้งล่าสุด และครั้งที่ดีที่สุด</p>'}`;
}


/** รูปใหญ่มากย่อเหลือด้านละไม่เกิน 2400px (ยังคมเวลาเปิดเต็มจอ) */
async function shrink(file) {
  if (!file.type.startsWith('image/')) throw new Error('ใส่ได้เฉพาะไฟล์รูป');
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('เปิดรูปนี้ไม่ได้ — ลองแปลงเป็น JPG หรือ PNG ก่อน'); });
  const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  if (file.type === 'image/gif' || (k === 1 && file.size < 3e6)) return new Blob([file], { type: file.type });
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) }), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
}
/** แตะรูป = เปิดเต็มจอ */
export function zoom(src) {
  const d = document.createElement('dialog'); d.className = 'zoom';
  d.innerHTML = `<button aria-label="ปิด">✕ ปิด</button><img src="${src}" alt="รูปขนาดเต็ม">`;
  d.onclick = () => d.close(); d.onclose = () => d.remove();
  document.body.appendChild(d); d.showModal();
}

/** แสดงโน้ตที่ตรงเงื่อนไข · คืนฟังก์ชันเก็บกวาด */
function showNotes(box, filter, empty) {
  const { getNotes, getNote, putNote } = notesOf(owner());
  const urls = []; let dead = false;
  const draw = async () => {
    let list; try { list = (await getNotes()).filter(filter); } catch (e) { if (!dead) box.innerHTML = `<p class="card warn">${esc(e.message)}</p>`; return; }
    if (dead) return;
    urls.splice(0).forEach(u => URL.revokeObjectURL(u));
    const url = b => { const u = URL.createObjectURL(b); urls.push(u); return u; };
    box.innerHTML = list.map(n => `<article class="card note ${n.done ? 'done' : ''}" data-id="${esc(n.id)}">
      <div class="note-head"><b>${n.done ? '✅' : n.kind === 'goal' ? '🎯' : '📓'} ${esc(n.title || (n.kind === 'goal' ? 'เป้าหมาย' : 'โน้ต'))}</b>
        <span class="row-btns">${n.kind === 'goal' ? `<button data-a="done">${n.done ? '↩ ยังไม่สำเร็จ' : '✅ สำเร็จแล้ว'}</button>` : ''}<button data-a="pin" aria-pressed="${!!n.pinned}" title="${n.pinned ? 'เลิกปักหมุด' : 'ปักหมุดไว้หน้า วันนี้'}">${n.pinned ? '📌 ปักอยู่' : '📌 ปักหมุด'}</button><a class="btn" href="#/goal/note/${enc(n.id)}">✏️ แก้</a></span></div>
      ${n.images.map(b => `<button class="note-img" aria-label="เปิดรูปเต็มจอ"><img src="${url(b)}" alt="รูปในโน้ต"></button>`).join('')}
      ${n.text ? `<div class="note-text">${esc(n.text)}</div>` : ''}
      <small class="muted">${new Date(n.updated).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}</small></article>`).join('') || empty;
    box.querySelectorAll('.note-text').forEach(renderMath);
    box.querySelectorAll('.note-img').forEach(b => b.onclick = () => zoom(b.firstElementChild.src));
    box.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
      try {
        const n = await getNote(b.closest('.note').dataset.id); if (!n) return draw();
        if (b.dataset.a === 'pin') n.pinned = !n.pinned; else { n.done = !n.done; if (n.done) toast('🎉 เก่งมาก ทำสำเร็จแล้ว!'); }
        await putNote(n); draw();
      } catch (e) { toast(e.message, 'err'); }
    });
  };
  draw();
  return Object.assign(() => { dead = true; urls.forEach(u => URL.revokeObjectURL(u)); }, { draw });
}

export function notesPage(app) {
  const { getNotes, putNote } = notesOf(owner());
  app.innerHTML = `${tabs(1)}
    <div class="row-btns add-row"><a class="btn primary" href="#/goal/note/new-goal">🎯 เขียนเป้าหมาย</a><a class="btn primary" href="#/goal/note/new-note">📓 เขียนโน้ต</a></div>
    <div id="g-notes"></div>
    <div class="card"><b>เก็บที่ไหน?</b> <span class="muted">เฉพาะบัญชีนี้ในเบราว์เซอร์เครื่องนี้ ไม่ขึ้นคลาวด์ ครูและแอดมินไม่เห็น · ย้ายเครื่องหรือกันหาย ให้สำรองเป็นไฟล์ไว้</span>
      <div class="row-btns add-row" style="margin-top:10px"><button id="g-out">📤 สำรองเป็นไฟล์</button><button id="g-in">📥 นำเข้าไฟล์สำรอง</button><input type="file" id="g-file" accept=".json,application/json" hidden></div></div>`;
  const $ = s => app.querySelector(s);
  const stop = showNotes($('#g-notes'), () => true, '<p class="card">ยังไม่มีโน้ต — ลองเริ่มจากเหตุผลที่อยากเข้าค่าย หรือใส่รูปที่เห็นแล้วมีแรง เช่น ภาพดวงดาวที่ชอบ</p>');
  $('#g-out').onclick = async () => {
    try {
      const list = await getNotes(); if (!list.length) { toast('ยังไม่มีโน้ตให้สำรอง', 'info'); return; }
      const toURL = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
      const notes = await Promise.all(list.map(async n => ({ ...n, images: await Promise.all(n.images.map(toURL)) })));
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify({ app: 'posn-goal', notes })], { type: 'application/json' })), download: `โน้ต-goal-${dayKey(Date.now())}.json` });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch { toast('สำรองไม่สำเร็จ', 'err'); }
  };
  const file = $('#g-file'); $('#g-in').onclick = () => file.click();
  file.onchange = async () => {
    try {
      const j = JSON.parse(await file.files[0].text()); if (j.app !== 'posn-goal' || !Array.isArray(j.notes)) throw 0;
      const have = new Map((await getNotes()).map(n => [n.id, n])); let k = 0;
      for (const n of j.notes) {
        if (typeof n.id !== 'string' || have.get(n.id)?.updated >= n.updated) continue; // ในเครื่องใหม่กว่า → ไม่ทับ
        const images = await Promise.all((n.images || []).filter(u => /^data:image\//.test(u)).map(u => fetch(u).then(r => r.blob())));
        await putNote({ id: n.id, kind: n.kind === 'goal' ? 'goal' : 'note', title: String(n.title || ''), text: String(n.text || ''), images, pinned: !!n.pinned, done: !!n.done, created: +n.created || Date.now(), updated: +n.updated || Date.now() }); k++;
      }
      toast(`นำเข้า ${k} โน้ตแล้ว ✓`); stop.draw();
    } catch { toast('ไฟล์นี้ไม่ใช่ไฟล์สำรองโน้ตของ Goal', 'err'); }
    file.value = '';
  };
  return stop;
}

// ---------- เขียนโน้ต (บันทึกให้เองตลอด) ----------
export function noteEditPage(app, id) {
  const { getNote, putNote, delNote } = notesOf(owner()); // ผูกกับบัญชีที่เปิดหน้านี้ แม้จะสลับบัญชีระหว่างพิมพ์
  const isNew = /^new-(goal|note)$/.test(id), urls = []; let dead = false, flush = () => {}, off = () => {};
  app.innerHTML = '<p class="muted">กำลังโหลด...</p>';
  (async () => {
    let n;
    try { n = isNew ? { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, kind: id.slice(4), title: '', text: '', images: [], pinned: id === 'new-goal', done: false, created: Date.now(), updated: Date.now() } : await getNote(id); }
    catch (e) { if (!dead) app.innerHTML = `<p class="card warn">${esc(e.message)}</p>`; return; }
    if (dead) return;
    if (!n) { app.innerHTML = '<a href="#/goal/notes" class="back">← โน้ตทั้งหมด</a><h1>ไม่พบโน้ตนี้ในเครื่องนี้</h1>'; return; }
    app.innerHTML = `<a href="#/goal/notes" class="back">← โน้ตทั้งหมด</a>
      <div class="page-head"><h1>${n.kind === 'goal' ? '🎯 เป้าหมาย' : '📓 โน้ต'}</h1><span class="muted" id="n-state" role="status">บันทึกให้อัตโนมัติ</span></div>
      <div class="card form note-form">
        <label>หัวข้อ <input id="n-title" placeholder="${n.kind === 'goal' ? 'เช่น ติดค่าย 2 ปีนี้' : 'เช่น วันนี้รู้สึกยังไง'}"></label>
        <label>ข้อความ <small>ใส่สมการใน $...$ ได้</small><textarea id="n-text" rows="7" placeholder="${n.kind === 'goal' ? 'ทำไมถึงอยากไปให้ถึง? ก้าวเล็กๆ ก้าวแรกคืออะไร?' : 'เขียนอะไรก็ได้ ไม่มีใครเห็นนอกจากคุณ'}"></textarea></label>
        <label class="chk"><input type="checkbox" id="n-pin"> 📌 ปักหมุดไว้หน้า "วันนี้"</label>
        <div class="lbl">รูป <small>เลือกไฟล์ · ลากมาวาง · หรือกด Ctrl+V</small></div>
        <div id="n-imgs"></div>
        <div class="drop" id="n-drop"><button type="button" id="n-add">＋ เพิ่มรูป</button><input type="file" id="n-file" accept="image/*" multiple hidden></div>
      </div>
      <div class="actions"><a class="btn primary" href="#/goal/notes">✓ เสร็จแล้ว</a><button id="n-del" class="danger">🗑 ลบโน้ตนี้</button></div>`;
    const $ = s => app.querySelector(s), state = t => { const e = $('#n-state'); if (e) e.textContent = t; };
    $('#n-title').value = n.title; $('#n-text').value = n.text; $('#n-pin').checked = n.pinned;
    let timer, saved = !isNew, pending = false, gone = false;
    const save = async () => {
      clearTimeout(timer); if (gone || !pending) return; pending = false;
      if (!saved && !n.title.trim() && !n.text.trim() && !n.images.length) return; // ยังว่างอยู่ ไม่ต้องสร้าง
      n.updated = Date.now();
      try { await putNote({ ...n, images: [...n.images] }); if (!saved) navigator.storage?.persist?.(); saved = true; state('บันทึกแล้ว ✓'); }
      catch (e) { pending = true; state('⚠ ยังไม่ได้บันทึก'); toast(e.message, 'err'); }
    };
    const touch = () => { pending = true; state('กำลังบันทึก...'); clearTimeout(timer); timer = setTimeout(save, 500); };
    flush = save;
    $('#n-title').oninput = e => { n.title = e.target.value; touch(); };
    $('#n-text').oninput = e => { n.text = e.target.value; touch(); };
    $('#n-pin').onchange = e => { n.pinned = e.target.checked; touch(); };
    const drawImgs = () => {
      urls.splice(0).forEach(u => URL.revokeObjectURL(u));
      $('#n-imgs').innerHTML = n.images.map((b, k) => { const u = URL.createObjectURL(b); urls.push(u); return `<div class="note-pic"><button type="button" class="note-img" aria-label="เปิดรูปเต็มจอ"><img src="${u}" alt="รูปที่ ${k + 1}"></button><button type="button" class="rm" data-k="${k}">✕ เอาออก</button></div>`; }).join('');
      $('#n-imgs').querySelectorAll('.rm').forEach(b => b.onclick = () => { n.images.splice(+b.dataset.k, 1); drawImgs(); touch(); });
      $('#n-imgs').querySelectorAll('.note-img').forEach(b => b.onclick = () => zoom(b.firstElementChild.src));
    };
    const add = async files => {
      for (const f of files) { try { n.images.push(await shrink(f)); } catch (e) { toast(e.message, 'err'); } }
      pending = true; if (dead) return save(); drawImgs(); touch();
    };
    drawImgs();
    $('#n-add').onclick = () => $('#n-file').click();
    $('#n-file').onchange = e => { add([...e.target.files]); e.target.value = ''; };
    const drop = $('#n-drop');
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); add([...e.dataTransfer.files]); };
    const paste = e => { const fs = [...e.clipboardData.files].filter(f => f.type.startsWith('image/')); if (fs.length) { e.preventDefault(); add(fs); } };
    const hide = () => save(); // สลับแอป/ปิดแท็บบนมือถือ → เก็บทันที
    document.addEventListener('paste', paste); document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', hide);
    off = () => { document.removeEventListener('paste', paste); document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', hide); };
    $('#n-del').onclick = async () => {
      if (!(await ask('ลบโน้ตนี้และรูปในโน้ต? กู้คืนไม่ได้', { ok: '🗑 ลบ', danger: true }))) return;
      gone = true; clearTimeout(timer);
      try { await delNote(n.id); location.hash = '#/goal/notes'; } catch (e) { gone = false; toast(e.message, 'err'); }
    };
  })();
  return () => { dead = true; flush(); off(); urls.forEach(u => URL.revokeObjectURL(u)); };
}
