// 🧪 Test ของห้องเรียน: ครูสร้างจากแฟ้ม → นักเรียนพิมพ์ / แนบรูป / ส่งกระดาษ → ครูให้คะแนน 5 ด้าน → นักเรียนเห็นใยแมงมุม + คำแนะนำ
import { me, isStaff, viewRole, findRoom, members, coTeach, peek, bumpRoom, explain } from './cloud.js';
import { allQuestions, folderList, findFolder, hasSolution } from './data.js';
import { gate, act, oops, loading, when } from './classroom.js';
import { esc, renderMath, toast, ask, fmt } from './util.js';
import { imagesHTML, slideshow } from './practice.js';
import { AXES, radarSVG } from './radar.js';
import { zoom } from './goal.js';
import * as D from './testdata.js';

const enc = encodeURIComponent;
const clock = sec => { const s = Math.max(0, Math.ceil(sec)), h = Math.floor(s / 3600); return (h ? h + ':' : '') + fmt(s % 3600); };
const limit = t => (t.minutes ? `${t.minutes} นาที` : 'ไม่จำกัดเวลา');
const url = (c, t, u = '') => `#/test/${c}/${t}${u && '/' + enc(u)}`;
const local = { key: tid => 'test:' + tid, get(tid) { try { return JSON.parse(localStorage.getItem(this.key(tid))); } catch { return null; } } };
// ระหว่างทำ Test: exam.js ใช้ 'test-on' ล็อกหน้าเฉลยของข้อในชุด
const lock = (cid, t, end) => localStorage.setItem('test-on', JSON.stringify({ url: url(cid, t.id), ids: t.questions.map(q => q.id), end }));
const unlock = (cid, tid) => { try { if (JSON.parse(localStorage.getItem('test-on'))?.url === url(cid, tid)) localStorage.removeItem('test-on'); } catch { localStorage.removeItem('test-on'); } };

const questionHTML = q => `<div class="card question">${q.question ? `<div class="q-text">${esc(q.question)}</div>` : ''}${imagesHTML(q.images)}${!q.question && !q.images.length ? esc(q.title) : ''}</div>`;
const photosHTML = list => list.map((p, k) => `<button type="button" class="note-img" aria-label="เปิดรูปที่ ${k + 1} เต็มจอ"><img src="${p.data}" alt="รูปคำตอบที่ ${k + 1}"></button>`).join('');
const wireZoom = box => box.querySelectorAll('.note-img').forEach(b => { b.onclick = () => zoom(b.firstElementChild.src); });
const answerHTML = (text, pics) => (text?.trim() ? `<div class="card preview ans">${esc(text)}</div>` : '') + photosHTML(pics) || '<p class="muted">ไม่มีคำตอบในเว็บ</p>';
/** scale = คะแนนเต็มของแต่ละด้านที่แสดง (เก็บเป็น 0–5) */
const axisList = (a, scale = 10) => `<div class="ax-list">${AXES.map((n, k) => `<div class="bar-row"><span>${n}</span><span class="bar"><i style="width:${(a[k] ?? 0) * 20}%"></i></span><b>${a[k] == null ? '–' : +(a[k] / 5 * scale).toFixed(1)}</b></div>`).join('')}</div>`;

const ptsText = (t, g) => `${D.points(t, g)} / ${t.full}`;
const verdict = ok => (ok ? '<b class="verdict">✅ คุณสอบผ่าน</b>' : '<b class="verdict">❌ คุณสอบไม่ผ่าน</b>');
/** คิดอันดับในห้องใหม่ · พลาดก็ไม่ให้การส่งผลล้มไปด้วย */
let ranking = Promise.resolve(), waiting = 0; // ทำทีละครั้งตามลำดับ (ตรวจคนถัดไปได้เลยระหว่างที่คิดอันดับของคนก่อน)
const stay = e => e.preventDefault(); // ยังคิดอันดับไม่เสร็จ → เตือนก่อนปิดแท็บ
const rerank = (cid, list, tid, after) => {
  if (!waiting++) addEventListener('beforeunload', stay);
  return ranking = ranking.then(async () => {
    try { await D.syncBoard(cid, list.filter(m => !m.left), [tid]); await after?.(); }
    catch (e) { console.error(e); toast('ส่งผลแล้ว แต่คิดอันดับในห้องไม่สำเร็จ: ' + explain(e), 'err'); }
    if (!--waiting) removeEventListener('beforeunload', stay);
  });
};

// ---------- 🏅 ประกาศคะแนน + อันดับ (นักเรียน) ----------
export async function scoresBox(box, r, { list, grades }) {
  const done = list.map((t, k) => ({ t, g: grades[k] })).filter(x => x.g && D.total(x.g.scores) != null), [mine, top] = await Promise.all([D.myRanks(r.id).catch(() => null), r.ranking ? D.topBoard(r.id).catch(() => null) : null]);
  if (!box.isConnected || (!done.length && !top)) return;
  const rk = x => (x ? `อันดับ <b>${x.r}</b> จาก ${x.n} คน` : '');
  box.innerHTML = `${done.length ? `<h2>🏅 ประกาศคะแนน</h2>${mine?.avg ? `<div class="stats my-rank"><div class="card"><b>${mine.avg.r}<small> / ${mine.avg.n}</small></b>อันดับคะแนนเฉลี่ยของฉัน (${mine.avg.v}%)</div>${mine.grow ? `<div class="card"><b>${mine.grow.r}<small> / ${mine.grow.n}</small></b>อันดับพัฒนาการของฉัน (${mine.grow.v > 0 ? '+' : ''}${mine.grow.v}%)</div>` : ''}</div>` : ''}
    ${done.map(({ t, g }) => { const ok = D.passed(t, g); return `<article class="card result ${ok ? 'pass' : 'fail'}"><div class="radar">${radarSVG(D.axisMeans(g.scores).map(v => v ?? 0), null, null, { cls: ok ? 'pass' : 'fail', scale: 100 })}</div>
      <div><b>🧪 ${esc(t.title)}</b><p>${verdict(ok)}</p><p><b class="big-score">${D.points(t, g)}</b> / ${t.full} <span class="muted">(ผ่านที่ ${t.pass})</span></p><p>${rk(mine?.tests?.[t.id])}</p><a class="btn" href="${url(r.id, t.id)}">ดูผลและข้อสอบ</a></div></article>`; }).join('')}` : ''}${top ? topHTML(top) : ''}`;
}
/** ตาราง 10 อันดับแรก */
export const topHTML = top => {
  const table = (title, rows, unit, plus = '') => `<div class="card"><b>${title}</b>${rows?.length ? `<ol class="top10">${rows.map(([n, name, v]) => `<li><i>${n}</i><span>${esc(name)}</span><b>${plus}${esc(v)}${unit}</b></li>`).join('')}</ol>` : '<p class="muted">ยังไม่มีข้อมูล</p>'}</div>`;
  return `<h2>🏆 10 อันดับแรก</h2><div class="boards">${table('คะแนนเฉลี่ยสูงสุด', top.avg, '%')}${table('พัฒนาการสูงสุด <small class="muted">Test ล่าสุดเทียบกับครั้งก่อน</small>', top.grow, '%', '+')}${(top.tests || []).map(t => table(esc(t.title), t.top, ' / ' + t.full)).join('')}</div>`;
};

// ---------- รายการ Test ในหน้าห้อง ----------
export async function testsBox(box, r, teach) {
  box.innerHTML = `<div class="page-head"><h2>🧪 Test</h2>${teach ? `<a class="btn primary" href="#/test/${r.id}/new">＋ สร้าง Test</a>` : ''}</div><div class="t-list">${loading}</div>`;
  const out = box.querySelector('.t-list'), staff = teach || viewRole() === 'admin';
  try {
    const list = await D.listTests(r.id), grades = staff ? [] : await Promise.all(list.map(t => D.getGrade(r.id, t.id)));
    out.innerHTML = `<ul class="qlist">${list.map((t, k) => `<li><a href="${url(r.id, t.id)}"><span>${esc(t.title)}<small class="in-f">${t.questions.length} ข้อ · ${limit(t)}</small></span><small>${
      grades[k] ? '🕸️ ดูผลได้แล้ว' : !staff && me.tests.includes(`${r.id}/${t.id}`) ? '✍️ เริ่มแล้ว' : t.open ? '🟢 เปิดให้สอบ' : '🔒 ปิดอยู่'}</small></a></li>`).join('') || `<li class="card muted">ยังไม่มี Test</li>`}</ul>`;
    return { list, grades };
  } catch (e) { console.error(e); out.innerHTML = oops(e); }
}

// ---------- ทางเข้า ----------
/** #/test/<ห้อง>/new · /<tid> · /<tid>/<uid> (ครูให้คะแนน) */
export function testPage(app, path) {
  const [cid, tid, uid] = path.split('/');
  let dead = false, stop = () => {}, turn = 0;
  const ctx = { app, cid, get dead() { return dead; }, redraw: draw };
  const wait = () => { if (me.online || me.error) draw(); };
  async function draw() {
    const my = ++turn; stop(); stop = () => {};
    if (gate(app, '🧪 Test')) { window.addEventListener('cloud-user', wait); return; }
    window.removeEventListener('cloud-user', wait); app.innerHTML = loading;
    const back = `<a href="#/classroom/${esc(cid)}" class="back">← หน้าห้อง</a>`;
    try {
      const r = await findRoom(cid), teach = !!r && isStaff() && (r.owner === me.user.uid || coTeach(r)), see = teach || viewRole() === 'admin';
      const t = r && tid !== 'new' ? await D.getTest(cid, tid) : null;
      if (dead || my !== turn) return;
      const none = msg => { unlock(cid, tid); app.innerHTML = `${back}<h1>🧪 Test</h1><p class="card">${msg}</p>`; };
      if (tid === 'new') { if (teach) newTest(ctx, r, back); else none('สร้าง Test ได้เฉพาะครูของห้องนี้'); return; }
      if (!t || (!see && !me.classes.includes(cid) && !peek(r))) { none('ไม่พบ Test นี้ (อาจถูกลบ หรือคุณไม่ได้อยู่ในห้อง)'); return; }
      const end = await (see ? (uid ? gradePage : rosterPage)(ctx, r, t, teach, uid) : studentPage(ctx, r, t, back));
      if (dead || my !== turn) end?.(); else stop = end || (() => {});
    } catch (e) { console.error(e); if (!dead && my === turn) { app.innerHTML = back + oops(e) + '<button id="again">🔄 ลองใหม่</button>'; app.querySelector('#again').onclick = draw; } }
  }
  draw();
  return () => { dead = true; turn++; window.removeEventListener('cloud-user', wait); stop(); };
}

// ---------- 🧑‍🏫 สร้าง ----------
const badMarks = (full, pass) => (!(+full > 0 && +full <= 10000) ? 'คะแนนเต็มต้องมากกว่า 0' : pass === '' || !(+pass >= 0 && +pass <= +full) ? 'คะแนนผ่านต้องอยู่ระหว่าง 0 ถึงคะแนนเต็ม' : '');
function newTest({ app, cid }, r, back) {
  const fs = folderList().filter(f => f.ids.length);
  app.innerHTML = `${back}<h1>🧪 สร้าง Test — ${esc(r.name)}</h1>${fs.length ? `<form class="card form">
    <label>ชื่อ Test<input id="t-title" maxlength="120" placeholder="เช่น สอบย่อย กลศาสตร์ท้องฟ้า ครั้งที่ 1"></label>
    <label>เลือกโจทย์จากแฟ้ม<select id="t-folder">${fs.map(f => `<option value="${esc(f.key)}">${f.kind === 'mine' ? '🔒' : '📁'} ${esc(f.name)} (${f.ids.length} ข้อ)</option>`).join('')}</select></label>
    <div id="t-qs" class="t-qs"></div>
    <label>เวลาทำ (นาที) <small>นับตั้งแต่นักเรียนแต่ละคนกดเริ่ม · 0 = ไม่จำกัด · ถ้าให้ถ่ายรูปส่ง ควรเผื่อเวลาถ่ายด้วย</small><input id="t-min" type="number" min="0" max="600" step="1" value="60" inputmode="numeric"></label>
    <div class="two"><label>คะแนนเต็ม<input id="t-full" type="number" min="1" max="10000" step="any" value="100" inputmode="decimal"></label><label>คะแนนผ่าน<input id="t-pass" type="number" min="0" max="10000" step="any" value="50" inputmode="decimal"></label></div>
    <label class="chk"><input type="checkbox" id="t-web" checked> ให้นักเรียนทำในเว็บได้ (พิมพ์ หรือแนบรูป)</label>
    <p class="muted">ไม่ติ๊ก = สอบบนกระดาษอย่างเดียว แล้วครูให้คะแนนจากรายชื่อ · แบบทำในเว็บก็รับกระดาษได้เหมือนกัน</p>
    <div class="row-btns add-row"><button class="primary">＋ สร้าง Test</button></div></form>` : '<p class="card">ยังไม่มีแฟ้มที่มีโจทย์ — <a href="#/folders">สร้างแฟ้มก่อน</a></p>'}`;
  if (!fs.length) return;
  const $ = s => app.querySelector(s);
  const draw = () => { const f = findFolder($('#t-folder').value); $('#t-qs').innerHTML = f.items.map(([id, q]) => `<label class="chk"><input type="checkbox" value="${esc(id)}" checked> ${esc(q.title)}</label>`).join(''); };
  $('#t-folder').onchange = draw; draw();
  $('form').onsubmit = async e => {
    e.preventDefault();
    const title = $('#t-title').value.trim(), min = $('#t-min'), minutes = +min.value, qs = allQuestions(), b = $('form button.primary');
    const questions = [...$('#t-qs').querySelectorAll('input:checked')].map(i => ({ id: i.value, ...qs[i.value] }));
    const bad = !title ? 'ตั้งชื่อ Test ก่อน' : !questions.length ? 'เลือกโจทย์อย่างน้อย 1 ข้อ' : questions.length > 100 ? 'ใส่ได้ไม่เกิน 100 ข้อ' : min.value === '' || !Number.isInteger(minutes) || minutes < 0 || minutes > 600 ? 'เวลาต้องเป็นจำนวนเต็ม 0–600 นาที' : badMarks($('#t-full').value, $('#t-pass').value);
    if (bad) { toast(bad, 'err'); return; }
    b.disabled = true;
    try { const id = await D.addTest(cid, { title, questions, minutes, web: $('#t-web').checked, full: +$('#t-full').value, pass: +$('#t-pass').value }); toast('สร้างแล้ว ✓ กด ▶ เปิดให้สอบ เมื่อพร้อม'); location.hash = url(cid, id); }
    catch (x) { console.error(x); toast(explain(x), 'err'); b.disabled = false; }
  };
}

// ---------- 🧑‍🏫 รายชื่อ ----------
const over = (t, w) => w.submitted || !t.open || Date.now() > D.deadline(t, w) + D.GRACE * 60000;
const sentText = (t, w) => (!w ? '–' : w.paper ? '📄 กระดาษ' : w.submitted ? `✅ ส่งแล้ว` : over(t, w) ? (t.open ? '⏰ หมดเวลา' : '⏸ ปิดรับก่อนส่ง') : '⏳ กำลังทำ');
/** นักเรียนในห้อง + คนที่ออกจากห้องไปแล้วแต่มีงานค้างอยู่ */
async function people(r, t) {
  const [all, work, grades] = await Promise.all([members(r.id), D.listWork(r.id, t.id), D.listGrades(r.id, t.id)]);
  const teachers = u => u === r.owner || Object.hasOwn(r.teachers, u), w = new Map(work.map(x => [x.uid, x])), g = new Map(grades.map(x => [x.uid, x]));
  const list = all.filter(m => !m.teacher && !teachers(m.uid)).map(m => ({ uid: m.uid, name: m.name })), have = new Set(all.map(m => m.uid));
  for (const x of work) if (!have.has(x.uid)) list.push({ uid: x.uid, name: x.name + ' (ออกจากห้องแล้ว)', left: true });
  return list.map(m => ({ ...m, work: w.get(m.uid), grade: g.get(m.uid) }));
}
async function rosterPage({ app, cid, redraw }, r, t, teach) {
  const list = await people(r, t), ready = list.filter(m => m.grade && !m.grade.released && D.complete(m.grade.scores));
  app.innerHTML = `<a href="#/classroom/${cid}" class="back">← ${esc(r.name)}</a><h1>🧪 ${esc(t.title)}</h1>
    <div class="card one-card"><div><b>${t.open ? '🟢 เปิดให้สอบอยู่' : '🔒 ปิดอยู่'}</b><p class="muted">${t.questions.length} ข้อ · ${limit(t)} · ${t.web ? 'ทำในเว็บหรือส่งกระดาษ' : 'ส่งกระดาษเท่านั้น'}</p></div>
      <span class="row-btns">${teach ? `<button id="t-open" class="${t.open ? '' : 'primary'}">${t.open ? '⏸ ปิดรับ' : '▶ เปิดให้สอบ'}</button>` : ''}<button id="t-new">🔄 โหลดใหม่</button></span></div>
    ${teach ? `<form class="card join-row" id="t-marks"><label>คะแนนเต็ม<input id="t-full" type="number" min="1" step="any" inputmode="decimal" value="${t.full}"></label><label>คะแนนผ่าน<input id="t-pass" type="number" min="0" step="any" inputmode="decimal" value="${t.pass}"></label><button>💾 บันทึกเกณฑ์</button></form>` : `<p class="muted">เต็ม ${t.full} · ผ่านที่ ${t.pass}</p>`}
    <details class="card"><summary>ดูข้อสอบ</summary>${t.questions.map((q, k) => `<h3>${k + 1}. ${esc(q.title)}</h3>${questionHTML(q)}`).join('')}</details>
    <div class="page-head"><h2>นักเรียน ${list.length} คน</h2>${teach && ready.length ? `<button id="t-send" class="primary">📨 ส่งผลทุกคนที่ให้คะแนนแล้ว (${ready.length})</button>` : ''}</div>
    ${list.length ? `<div class="table-wrap"><table class="history"><thead><tr><th>ชื่อ</th><th>งานที่ส่ง</th><th>คะแนน</th><th>ผลถึงนักเรียน</th></tr></thead><tbody>${list.map(m => {
      const s = m.grade && D.total(m.grade.scores);
      return `<tr><td><a href="${url(cid, t.id, m.uid)}">${esc(m.name)}</a></td><td>${sentText(t, m.work)}</td><td>${s == null ? `<a href="${url(cid, t.id, m.uid)}">${teach ? '✏️ ให้คะแนน' : '–'}</a>` : `<span class="${D.passed(t, m.grade) ? 'ok-t' : 'no-t'}">${ptsText(t, m.grade)}</span>` + (D.complete(m.grade.scores) ? '' : ' (ยังไม่ครบ)')}</td><td>${m.grade?.released ? '📨 ส่งแล้ว' : '–'}</td></tr>`;
    }).join('')}</tbody></table></div><p class="muted">ส่งกระดาษ: กดชื่อนักเรียนแล้วให้คะแนนได้เลย ไม่ต้องรอให้ส่งในเว็บ</p>` : '<p class="card muted">ยังไม่มีนักเรียนในห้อง</p>'}
    ${teach ? '<div class="actions"><button id="t-del" class="danger">🗑 ลบ Test นี้</button></div>' : ''}`;
  const $ = s => app.querySelector(s);
  renderMath(app.querySelector('details'));
  $('#t-new').onclick = redraw;
  if (teach) { $('#t-marks').onsubmit = e => e.preventDefault(); act($('#t-marks button'), async () => { const a = $('#t-full').value, b = $('#t-pass').value, bad = badMarks(a, b); if (bad) { toast(bad, 'err'); return; } await D.setMarks(cid, t.id, +a, +b); if (list.some(m => m.grade?.released)) await rerank(cid, list, t.id); toast('บันทึกเกณฑ์แล้ว ✓'); redraw(); }); }
  act($('#t-open'), async () => {
    const busy = list.filter(m => m.work && !over(t, m.work)).length;
    if (t.open && busy && !(await ask(`มีคนกำลังทำอยู่ ${busy} คน — ปิดรับตอนนี้จะทำต่อไม่ได้ (ครูยังเห็นคำตอบล่าสุดที่ระบบบันทึกไว้)`, { ok: '⏸ ปิดรับ', danger: true }))) return;
    await D.setOpen(cid, t.id, !t.open); redraw();
  });
  act($('#t-send'), async () => {
    if (!(await ask(`ส่งผลให้นักเรียน ${ready.length} คน?`, { ok: '📨 ส่งผล' }))) return;
    for (const m of ready) await D.putGrade(cid, t.id, m.uid, { ...m.grade, released: true });
    await rerank(cid, list, t.id); await bumpRoom(cid); toast('ส่งผลแล้ว ✓'); redraw();
  });
  act($('#t-del'), async () => {
    if (!(await ask(`ลบ "${t.title}"? คำตอบ รูป และคะแนนของนักเรียนทุกคนใน Test นี้จะหายไปด้วย กู้คืนไม่ได้`, { ok: '🗑 ลบถาวร', danger: true }))) return;
    await D.removeTest(cid, t.id); await rerank(cid, list, t.id); toast('ลบแล้ว'); location.hash = '#/classroom/' + cid;
  });
}

// ---------- 🧑‍🏫 ให้คะแนน ----------
const unsaved = {}; // คะแนนที่ยังไม่บันทึก ต่อนักเรียน (อยู่จนกว่าจะปิดหน้าเว็บ)
const keyStep = {}; // สไลด์เฉลยที่เปิดค้างไว้ของแต่ละข้อ (ตรวจคนถัดไปจะอยู่สไลด์เดิม)
/** แผงเฉลยข้างคำตอบ: เปลี่ยนข้อตามที่เลื่อนอ่าน หรือกดเลขข้อ · คืนค่าฟังก์ชันปิด */
function keyPanel(app, t) {
  const box = app.querySelector('#g-key'), $ = s => box.querySelector(s), sol = q => { const x = allQuestions()[q.id]; return x && hasSolution(x) ? x : null; };
  let cur = -1, stop = () => {}, on = localStorage.getItem('key-off') !== '1' && innerWidth > 1000;
  box.innerHTML = `<div class="k-head"><b>🎬 เฉลย</b><span class="seg" role="group" aria-label="เลือกข้อ">${t.questions.map((q, k) => `<button type="button" data-k="${k}" title="${esc(q.title)}">${k + 1}</button>`).join('')}</span><button type="button" id="k-close" aria-label="ซ่อนเฉลย">✕</button></div><p class="k-title"></p><div class="k-body"></div>`;
  const note = () => { const n = box.querySelectorAll('.dots i.on').length; if (cur >= 0 && n) keyStep[t.questions[cur].id] = n - 1; };
  const show = k => {
    if (k === cur || !on) return; note(); stop(); stop = () => {}; cur = k;
    const q = t.questions[k], x = sol(q); $('.k-title').textContent = `${k + 1}. ${q.title}`;
    box.querySelectorAll('[data-k]').forEach(b => { if (b.tagName === 'BUTTON') { const me = +b.dataset.k === k; b.classList.toggle('on', me); b.setAttribute('aria-pressed', me); } });
    if (!x) { $('.k-body').innerHTML = '<p class="muted">ข้อนี้ยังไม่มีเฉลย</p>'; return; }
    stop = slideshow($('.k-body'), x, Math.min(keyStep[q.id] ?? 0, x.steps.length - 1));
  };
  /** ข้อที่กำลังอ่านอยู่ = หัวข้อสุดท้ายที่เลื่อนผ่านช่วงบนของจอ */
  const here = () => { let k = 0; app.querySelectorAll('.t-q[data-q]').forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.45) k = i; }); return k; };
  const open = (yes, k = here()) => {
    on = yes; app.querySelector('.g-split').classList.toggle('no-key', !on); app.querySelector('#k-open').hidden = on; document.body.classList.toggle('grading', on);
    if (on) show(k); else { note(); stop(); stop = () => {}; cur = -1; $('.k-body').innerHTML = ''; }
  };
  const set = (yes, k) => { localStorage.setItem('key-off', yes ? '0' : '1'); open(yes, k); };
  let seen = 0; const spy = () => { const k = here(); if (k !== seen) { seen = k; show(k); } }; // เปลี่ยนเมื่อเลื่อนไปข้ออื่นจริงๆ ไม่แย่งข้อที่กดเลือกเอง
  addEventListener('scroll', spy, { passive: true });
  box.querySelector('.seg').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) show(+k); };
  $('#k-close').onclick = () => set(false); app.querySelector('#k-open').onclick = () => set(true);
  app.querySelectorAll('.k-go').forEach(b => b.onclick = () => (on ? show(+b.dataset.go) : set(true, +b.dataset.go)));
  open(on, 0);
  return () => { removeEventListener('scroll', spy); note(); stop(); document.body.classList.remove('grading'); };
}
async function gradePage(ctx, r, t, teach, uid) {
  const { app, cid, redraw } = ctx, list = await people(r, t), at = list.findIndex(m => m.uid === uid), m = list[at], back = `<a href="${url(cid, t.id)}" class="back">← ${esc(t.title)}</a>`;
  if (!m) { app.innerHTML = `${back}<h1>ไม่พบนักเรียนคนนี้</h1>`; return; }
  const pics = m.work ? await D.getPhotos(cid, t.id, uid) : []; if (ctx.dead) return;
  const key = `${cid}/${t.id}/${uid}`, old = m.grade, w = m.work, rest = pics.filter(p => !t.questions.some(q => q.id === p.q));
  const st = unsaved[key] ?? { all: !!old?.scores['*'], scores: structuredClone(old?.scores || {}), note: old?.note || '' };
  const step = (k, text) => (list[k] ? `<a class="btn" href="${url(cid, t.id, list[k].uid)}">${text}</a>` : '<span></span>');
  const rows = id => `<div class="score" data-id="${esc(id)}">${['ทุกด้าน', ...AXES].map((n, i) => `<div class="sc-row ${i ? '' : 'sc-all'}"><span>${n}</span><span class="seg" role="group" aria-label="${n}">${Array.from({ length: 11 }, (_, v) => `<button type="button" data-a="${i - 1}" data-v="${v / 2}" ${teach ? '' : 'disabled'}>${v}</button>`).join('')}</span></div>`).join('')}</div>`;
  app.innerHTML = `${back}<div class="page-head"><h1>${esc(m.name)}</h1><span class="row-btns"><button type="button" id="k-open" hidden>🎬 เปิดเฉลยข้างๆ</button><span class="muted">${at + 1} / ${list.length} · ส่งผลแล้ว ${list.filter(x => x.grade?.released).length}</span></span></div>
    <div class="g-split"><aside id="g-key" class="card" aria-label="เฉลย"></aside><div class="g-main">
    <p class="card">${w ? `${sentText(t, w)} · เริ่ม ${when(w.start)} · บันทึกล่าสุด ${when(w.updated)}${w.paper ? '<br>นักเรียนแจ้งว่าส่งเป็นกระดาษ' : ''}` : '📄 ไม่ได้ทำในเว็บ — ถ้าส่งเป็นกระดาษ ให้คะแนนด้านล่างได้เลย'}${w && !over(t, w) ? '<br><b>⏳ ยังทำไม่เสร็จ คำตอบอาจเปลี่ยนได้อีก</b>' : ''}</p>
    <div class="seg g-mode" role="group" aria-label="วิธีให้คะแนน"><button data-m="0" ${teach ? '' : 'disabled'}>ให้คะแนนรายข้อ</button><button data-m="1" ${teach ? '' : 'disabled'}>ให้คะแนนรวมทั้งชุด</button></div>
    <p class="muted">แต่ละด้าน 0–10 · กดเลขเดิมซ้ำ = ไม่ประเมินด้านนั้น · คะแนนรายข้อจะเฉลี่ยเป็นใยแมงมุมให้เอง</p>
    ${rest.length ? `<h2>📷 รูปกระดาษคำตอบ</h2><div class="pics">${photosHTML(rest)}</div>` : ''}
    ${t.questions.map((q, k) => `<section class="t-q" data-q="${k}"><h2>${k + 1}. ${esc(q.title)}</h2><details class="card"><summary>ดูโจทย์</summary>${questionHTML(q)}</details>${allQuestions()[q.id] && hasSolution(allQuestions()[q.id]) ? `<button type="button" class="k-go" data-go="${k}">🎬 เฉลยข้อนี้</button>` : ''}${w ? `<div class="pics">${answerHTML(w.answers[q.id], pics.filter(p => p.q === q.id))}</div>` : ''}<div class="per-q">${rows(q.id)}</div></section>`).join('')}
    <section class="t-q whole"><h2>คะแนนรวมทั้งชุด</h2>${rows('*')}</section>
    <h2>🕸️ ผลที่นักเรียนจะเห็น</h2><div class="eval"><div class="radar"></div><div class="g-sum"></div></div>
    <label class="lbl" for="g-note" style="margin-top:18px">💬 คำแนะนำถึงนักเรียน <small>ไม่ใส่ก็ได้ · ใส่สมการใน $...$ ได้</small></label><textarea id="g-note" rows="4" maxlength="3000" ${teach ? '' : 'readonly'}></textarea>
    ${teach ? `<div class="actions sticky"><button id="g-save" class="${old?.released ? 'primary' : ''}">💾 บันทึก${old?.released ? ' (นักเรียนเห็นทันที)' : ' ยังไม่ส่งผล'}</button>${old?.released ? '<button id="g-hide">↩ ดึงผลกลับ</button>' : '<button id="g-send" class="primary">📨 ส่งผล แล้วไปคนถัดไป →</button>'}</div>` : ''}
    <div class="lesson-nav">${step(at - 1, '← คนก่อนหน้า')}${step(at + 1, 'คนถัดไป →')}</div></div></div>`;
  const $ = s => app.querySelector(s);
  app.querySelectorAll('.ans, .question').forEach(renderMath); wireZoom(app);
  $('#g-note').value = st.note; $('#g-note').oninput = e => { st.note = e.target.value; unsaved[key] = st; };
  const used = () => Object.fromEntries(Object.entries(st.scores).filter(([k, a]) => (k === '*') === st.all && a.some(v => v != null)));
  const paint = () => {
    app.querySelectorAll('.g-mode button').forEach(b => { const on = +b.dataset.m === +st.all; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    app.querySelectorAll('.per-q').forEach(d => { d.hidden = st.all; }); $('.whole').hidden = !st.all;
    app.querySelectorAll('.score').forEach(d => { const a = st.scores[d.dataset.id] || []; d.querySelectorAll('button').forEach(b => { const on = +b.dataset.a >= 0 ? a[b.dataset.a] === +b.dataset.v : AXES.every((_, k) => a[k] === +b.dataset.v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); });
    const s = used(), ax = D.axisMeans(s), n = D.total(s);
    const ok = n != null && D.passed(t, { scores: s });
    $('.radar').innerHTML = radarSVG(ax.map(v => v ?? 0), null, null, { cls: n == null ? '' : ok ? 'pass' : 'fail', scale: 100 });
    $('.g-sum').innerHTML = `<p>คะแนน <b>${n == null ? '–' : ptsText(t, { scores: s })}</b> ${n == null ? '' : ok ? '<span class="ok-t">✅ ผ่าน</span>' : '<span class="no-t">❌ ไม่ผ่าน</span>'}</p>${axisList(ax, 100)}`;
  };
  app.querySelectorAll('.g-mode button').forEach(b => b.onclick = () => { st.all = b.dataset.m === '1'; unsaved[key] = st; paint(); });
  app.querySelectorAll('.score button').forEach(b => b.onclick = () => {
    const id = b.closest('.score').dataset.id, k = +b.dataset.a, v = +b.dataset.v, a = st.scores[id] ??= AXES.map(() => null), off = b.classList.contains('on');
    if (k < 0) a.fill(off ? null : v); else a[k] = off ? null : v;
    unsaved[key] = st; paint();
  });
  paint();
  const save = async released => {
    const scores = used();
    if (released && !D.complete(scores)) { const miss = AXES.filter((_, k) => D.axisMeans(scores)[k] == null); throw new Error('ก่อนส่งผล ต้องมีคะแนนครบทุกด้านอย่างน้อยด้านละ 1 ข้อ — ยังขาด: ' + miss.join(', ')); }
    await D.putGrade(cid, t.id, uid, { scores, note: st.note.trim(), released }); delete unsaved[key];
  };
  /** คนที่ยังไม่ได้ส่งผล: ถัดจากคนนี้ก่อน แล้ววนไปคนก่อนหน้าที่ข้ามมา (เฉพาะที่มีงานหรือคะแนนแล้ว) */
  const nextUp = () => list.slice(at + 1).find(x => !x.grade?.released) || list.slice(0, at).find(x => !x.grade?.released && (x.work || x.grade));
  act($('#g-save'), async () => { await save(!!old?.released); if (old?.released) await rerank(cid, list, t.id); toast('บันทึกแล้ว ✓'); redraw(); });
  act($('#g-send'), async () => { 
    await save(true); rerank(cid, list, t.id, () => bumpRoom(cid)); // อันดับคิดตามหลัง ไม่ต้องรอ
    const n = nextUp(), left = list.filter(x => x !== m && !x.grade?.released).length; toast(`ส่งผลของ ${m.name} แล้ว ✓${n ? '' : left ? ` · เหลือ ${left} คนที่ไม่มีงานในเว็บ` : ' · ครบทุกคนแล้ว'}`); if (!ctx.dead) location.hash = url(cid, t.id, n?.uid);
  });
  act($('#g-hide'), async () => { if (await ask('ดึงผลกลับ? นักเรียนจะไม่เห็นผลจนกว่าจะส่งใหม่', { ok: '↩ ดึงกลับ' })) { await save(false); await rerank(cid, list, t.id); redraw(); } });
  return keyPanel(app, t);
}

// ---------- 🎒 นักเรียน ----------
async function studentPage(ctx, r, t, back) {
  const { app, cid, redraw } = ctx, [grade, first] = await Promise.all([D.getGrade(cid, t.id), D.getWork(cid, t.id)]);
  let w = first; if (ctx.dead) return;
  const head = `${back}<h1>🧪 ${esc(t.title)}</h1>`;
  if (grade?.released) { unlock(cid, t.id); localStorage.removeItem(local.key(t.id)); return resultPage(ctx, r, t, w, grade, head); }
  if (w && !w.submitted && t.open) { const x = await D.resume(cid, t.id); if (ctx.dead) return; if (x) return runPage(ctx, t, x); }
  if (w) {
    unlock(cid, t.id); if (w.submitted || t.open) localStorage.removeItem(local.key(t.id)); // ปิดรับกลางคัน: เก็บไว้เผื่อครูเปิดใหม่
    const n = Object.values(w.answers).filter(a => a.trim()).length, p = w.paper ? 0 : (await D.getPhotos(cid, t.id)).length; if (ctx.dead) return;
    app.innerHTML = `${head}<div class="card"><b>${w.paper ? '📄 เลือกส่งเป็นกระดาษ' : w.submitted ? '✅ ส่งแล้ว' : t.open ? '⏰ หมดเวลา — ครูได้คำตอบล่าสุดที่ระบบบันทึกไว้' : '⏸ ครูปิดรับแล้ว — ครูได้คำตอบล่าสุดที่ระบบบันทึกไว้'}</b><p>${w.paper ? 'อย่าลืมส่งกระดาษให้ครู' : `พิมพ์ตอบ ${n} ข้อ · แนบรูป ${p} รูป`} · ${when(w.updated)}</p><p class="muted">รอครูให้คะแนน — เมื่อครูส่งผลแล้ว ใยแมงมุม คำแนะนำ และข้อสอบจะขึ้นที่หน้านี้</p></div><button id="again">🔄 เช็กผลอีกครั้ง</button>`;
    app.querySelector('#again').onclick = redraw; return;
  }
  app.innerHTML = `${head}<div class="card"><p><b>${t.questions.length} ข้อ · ${limit(t)}</b></p>${!t.open ? '<p>🔒 ครูยังไม่เปิดให้สอบ หรือปิดรับแล้ว</p>' : !t.web ? '<p>📄 Test นี้สอบบนกระดาษ ทำแล้วส่งครูได้เลย ผลจะขึ้นที่หน้านี้เมื่อครูให้คะแนนเสร็จ</p>' : `
    <ul><li>ตอบได้หลายแบบ: ✍️ พิมพ์ในเว็บ · 📷 เขียนแล้วถ่ายรูปแนบ · 📄 ส่งกระดาษกับครู</li>${t.minutes ? '<li>เริ่มแล้ว<b>พักไม่ได้</b> ปิดหน้าเว็บเวลาก็ยังเดิน หมดเวลาระบบส่งให้เอง · เวลานี้รวมเวลาถ่ายรูปและอัปโหลดด้วย</li>' : ''}<li>ระหว่างทำ เปิดเฉลยของข้อในชุดนี้ไม่ได้ · ส่งแล้วกลับมาแก้ไม่ได้</li><li>คำตอบและรูปที่ส่ง ครูของห้องและแอดมินเห็น</li></ul>`}</div>
    <div class="row-btns add-row" style="margin-top:14px">${peek(r) ? '<p class="muted">👁 ตัวอย่างมุมมองนักเรียน — เริ่มทำได้เฉพาะนักเรียนในห้อง</p>' : t.open && t.web ? '<button id="t-go" class="primary">▶ เริ่มทำ</button>' : '<button id="again">🔄 เช็กอีกครั้ง</button>'}</div>`;
  const b = app.querySelector('#again'); if (b) b.onclick = redraw;
  act(app.querySelector('#t-go'), async () => { await D.startWork(cid, t.id); redraw(); });
}

async function runPage(ctx, t, w) {
  const { app, cid, redraw } = ctx, end = D.deadline(t, w), now = () => Date.now() + w.skew;
  const pics = await D.getPhotos(cid, t.id); if (ctx.dead) return;
  const keep = local.get(t.id), ans = { ...w.answers, ...(keep?.start === w.start ? keep.answers : {}) }; // ในเครื่องใหม่กว่าเสมอ (เก็บทุกครั้งที่พิมพ์)
  let dirty = JSON.stringify(ans) !== JSON.stringify(w.answers), done = false, loadingPics = 0, chain = Promise.resolve();
  lock(cid, t, Math.min(end, w.start + 864e5) - w.skew);
  const blocks = [...t.questions.map((q, k) => ({ q: q.id, html: `<h2>${k + 1}. ${esc(q.title)}</h2>${questionHTML(q)}<textarea rows="6" maxlength="8000" aria-label="คำตอบข้อ ${k + 1}" placeholder="พิมพ์วิธีทำ ใส่สมการใน $...$ ได้ หรือเขียนบนกระดาษแล้วแนบรูป"></textarea><div class="card preview" hidden></div>` })),
    { q: '', html: '<h2>📷 รูปรวมหลายข้อ</h2><p class="muted">ถ้าเขียนหลายข้อในกระดาษแผ่นเดียวกัน แนบตรงนี้ได้เลย</p>' }];
  app.innerHTML = `<div class="exam-bar"><b>🧪 ${esc(t.title)}</b>${t.minutes ? '<span class="clock" role="timer">⏳ <b id="t-clock"></b></span>' : ''}<button class="primary t-send">✅ ส่ง</button></div><p class="muted" id="t-state" role="status">คำตอบบันทึกให้อัตโนมัติ</p>
    ${blocks.map((b, i) => `<section class="t-q" data-i="${i}">${b.html}<div class="thumbs-row"></div><button type="button" class="pic-add">📷 แนบรูป</button><input type="file" accept="image/*" multiple hidden></section>`).join('')}
    <div class="actions"><button class="primary t-send">✅ ส่งคำตอบ</button><button id="t-paper">📄 ส่งเป็นกระดาษกับครูแทน</button></div>`;
  const $ = s => app.querySelector(s), state = s => { const e = $('#t-state'); if (e) e.textContent = s; };
  app.querySelectorAll('.question').forEach(renderMath);
  /** บันทึกทีละครั้งตามลำดับ · patch = { submitted, paper } */
  const save = (patch = {}) => chain = chain.catch(() => {}).then(async () => {
    if (done || (!dirty && !Object.keys(patch).length)) return;
    dirty = false; state('กำลังบันทึก...');
    try { await D.saveWork(cid, t.id, { answers: { ...ans }, ...patch }); state('บันทึกแล้ว ✓'); }
    catch (e) { dirty = true; state('⚠ ยังไม่ได้บันทึกขึ้นเว็บ (เก็บในเครื่องนี้แล้ว จะลองใหม่เอง)'); throw e; }
    if (patch.submitted) { done = true; unlock(cid, t.id); localStorage.removeItem(local.key(t.id)); }
  });
  // ปิดรับหรือหมดเวลาแล้ว → โหลดหน้าใหม่ให้เห็นสถานะจริง
  const auto = () => save().catch(e => { console.error(e); if (/permission-denied/.test(e.code) && !done) { done = true; redraw(); } });
  const drawPics = i => {
    const sec = $(`[data-i="${i}"]`), mine = pics.filter(p => (blocks.some(b => b.q === p.q) ? p.q : '') === blocks[i].q), row = sec.querySelector('.thumbs-row');
    row.innerHTML = mine.map((p, k) => `<div class="note-pic"><button type="button" class="note-img" aria-label="เปิดรูปที่ ${k + 1} เต็มจอ"><img src="${p.data}" alt="รูปที่ ${k + 1}"></button><button type="button" class="rm" data-p="${p.id}">✕ เอาออก</button></div>`).join('');
    wireZoom(row);
    row.querySelectorAll('.rm').forEach(b => act(b, async () => { await D.delPhoto(cid, t.id, b.dataset.p); pics.splice(pics.findIndex(p => p.id === b.dataset.p), 1); drawPics(i); }));
  };
  const addPics = async (i, files) => {
    const btn = $(`[data-i="${i}"] .pic-add`); loadingPics++; btn.disabled = true; btn.textContent = 'กำลังอัปโหลด...';
    for (const f of files) {
      try {
        const data = await D.photoData(f); if (done) break;
        const id = Array.from({ length: D.MAX_PHOTOS }, (_, k) => 'p' + k).find(x => !pics.some(p => p.id === x)); if (!id) throw new Error(`แนบได้ไม่เกิน ${D.MAX_PHOTOS} รูปต่อ Test`);
        const p = { id, q: blocks[i].q, data }; pics.push(p);
        try { await D.putPhoto(cid, t.id, p); } catch (e) { pics.splice(pics.indexOf(p), 1); throw e; }
        if (!done && !ctx.dead) drawPics(i);
      } catch (e) { console.error(e); toast('แนบรูปไม่สำเร็จ: ' + explain(e), 'err'); }
    }
    loadingPics--; btn.disabled = false; btn.textContent = '📷 แนบรูป';
  };
  blocks.forEach((b, i) => {
    const sec = $(`[data-i="${i}"]`), a = sec.querySelector('textarea'), p = sec.querySelector('.preview'), f = sec.querySelector('input[type=file]'); let timer;
    drawPics(i); sec.querySelector('.pic-add').onclick = () => f.click();
    f.onchange = () => { const files = [...f.files]; f.value = ''; if (files.length) addPics(i, files); };
    if (!a) return;
    const show = () => { p.hidden = !a.value.includes('$'); p.textContent = a.value; if (!p.hidden) renderMath(p); };
    a.value = ans[b.q] || ''; show();
    a.oninput = () => { ans[b.q] = a.value; dirty = true; try { localStorage.setItem(local.key(t.id), JSON.stringify({ start: w.start, answers: ans })); } catch { /* ที่เก็บเต็ม: ยังบันทึกขึ้นเว็บได้ */ } clearTimeout(timer); timer = setTimeout(show, 250); };
  });
  const finish = async patch => {
    try { await save({ submitted: true, ...patch }); }
    catch (e) { if (!/permission-denied/.test(e.code)) throw e; done = true; toast('ครูปิดรับแล้ว หรือหมดเวลาแล้ว — ครูได้คำตอบล่าสุดที่ระบบบันทึกไว้', 'err'); if (!ctx.dead) redraw(); return; }
    if (!ctx.dead) { toast('ส่งแล้ว ✓'); redraw(); }
  };
  const ready = () => { if (loadingPics) { toast('รอรูปอัปโหลดเสร็จก่อน', 'info'); return false; } return true; };
  app.querySelectorAll('.t-send').forEach(b => act(b, async () => {
    if (!ready()) return;
    const blank = t.questions.filter(q => !ans[q.id]?.trim() && !pics.some(p => p.q === q.id)).length, loose = pics.some(p => !p.q);
    if (await ask(`${blank ? `มี ${blank} ข้อที่ยังไม่ได้พิมพ์หรือแนบรูป${loose ? ' (ไม่นับรูปรวมหลายข้อ)' : ''}\n` : ''}ส่งคำตอบ? ส่งแล้วกลับมาแก้ไม่ได้`, { ok: '✅ ส่ง', cancel: 'ทำต่อ' })) await finish();
  }));
  act($('#t-paper'), async () => { if (ready() && await ask('ส่งเป็นกระดาษกับครู? จะปิดการทำในเว็บ และครูจะให้คะแนนจากกระดาษ', { ok: '📄 ส่งกระดาษ', cancel: 'ทำต่อ' })) await finish({ paper: true }); });
  let ending = false, next = 0, warned = false;
  const tick = async () => {
    const left = (end - now()) / 1000, c = $('#t-clock'); if (done || !t.minutes) return;
    if (c) { c.textContent = clock(left); c.parentElement.classList.toggle('low', left <= 300); }
    if (left <= 300 && left > 0 && !warned) { warned = true; if (t.minutes > 5) toast('⏳ เหลือเวลาไม่ถึง 5 นาที', 'info'); }
    if (left > 0 || ending || Date.now() < next) return;
    ending = true; document.querySelectorAll('dialog[open]').forEach(d => d.close());
    app.querySelectorAll('textarea').forEach(a => { a.readOnly = true; });
    try { await finish(); }
    catch (e) { console.error(e); if (/permission-denied/.test(e.code) || left < -60 * D.GRACE) { done = true; redraw(); } else { next = Date.now() + 5000; ending = false; } } // เน็ตหลุด: ลองใหม่จนหมดเวลาเผื่อ
  };
  tick(); const iv = setInterval(tick, 500), sv = setInterval(auto, 25000), hide = () => { if (document.hidden) auto(); };
  document.addEventListener('visibilitychange', hide);
  return () => { clearInterval(iv); clearInterval(sv); document.removeEventListener('visibilitychange', hide); if (!done) auto(); };
}

// ---------- 🎒 ผล ----------
async function resultPage(ctx, r, t, w, g, head) {
  const { app, cid } = ctx, [pics, ranks] = await Promise.all([w ? D.getPhotos(cid, t.id) : [], D.myRanks(cid).catch(() => null)]), ok = D.passed(t, g), my = ranks?.tests?.[t.id]; if (ctx.dead) return;
  const ax = D.axisMeans(g.scores), rest = pics.filter(p => !t.questions.some(q => q.id === p.q)), qs = allQuestions();
  app.innerHTML = `${head}<p class="muted">ครู ${esc([r.ownerName, ...Object.values(r.teachers)].join(', '))} · ให้คะแนนเมื่อ ${when(g.updated)}</p>
    <div class="eval result ${ok ? 'pass' : 'fail'}"><div class="radar">${radarSVG(ax.map(v => v ?? 0), null, null, { cls: ok ? 'pass' : 'fail', scale: 100 })}</div><div><p>${verdict(ok)}</p><p><b class="big-score">${D.points(t, g) ?? 0}</b> / ${t.full} <span class="muted">(ผ่านที่ ${t.pass})</span></p>${my ? `<p>อันดับ <b>${my.r}</b> จาก ${my.n} คนในห้อง</p>` : ''}${axisList(ax, 100)}</div></div>
    ${g.note ? `<h2>💬 คำแนะนำจากครู</h2><div class="card note-text" id="t-note">${esc(g.note)}</div>` : ''}
    <h2>📄 ย้อนดูข้อสอบ</h2>${rest.length ? `<details class="card work"><summary><b>📷 รูปกระดาษคำตอบ</b></summary>${photosHTML(rest)}</details>` : ''}
    ${t.questions.map((q, k) => { const s = g.scores[q.id]; return `<details class="card work"><summary><b>${k + 1}. ${esc(q.title)}</b>${s ? ` <small class="muted">${((D.total({ a: s }) ?? 0) * 2).toFixed(1)} / 10</small>` : ''}</summary>${questionHTML(q)}<h3>คำตอบของฉัน</h3>${w && !w.paper ? answerHTML(w.answers[q.id], pics.filter(p => p.q === q.id)) : '<p class="muted">📄 ส่งเป็นกระดาษ</p>'}${s ? `<h3>คะแนนข้อนี้</h3>${axisList(s)}` : ''}${qs[q.id] && hasSolution(qs[q.id]) ? `<p><a class="btn" href="#/sol/${enc(q.id)}">🎬 ดูเฉลย</a></p>` : ''}</details>`; }).join('')}`;
  app.querySelectorAll('#t-note, .question, .ans').forEach(renderMath); wireZoom(app);
}
