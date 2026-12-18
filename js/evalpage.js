// หน้าประเมินภาพรวม: ใยแมงมุมเฉลี่ยทั้งหมด + รายแฟ้ม + ประวัติการทำ
import { allQuestions, foldersOf, findFolder, store, goneKey } from './data.js';
import { esc, fmt, renderMath, ask, toast } from './util.js';
import { AXES, radarSVG } from './radar.js';
import { examLocked } from './exam.js';
import { me, explain } from './cloud.js';
import { myTests, total } from './testdata.js';

const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
const avgScores = list => AXES.map((_, k) => mean(list.map(s => s[k])));

export function evalPage(app) {
  const qs = allQuestions();
  const latest = {}; // latest: id → คะแนนครั้งล่าสุด
  for (const id of Object.keys(qs)) {
    for (const a of store.attempts(id)) if (a.scores) latest[id] = a.scores;
  }
  if (!Object.keys(latest).length) {
    app.innerHTML = `<h1>🕸️ ประเมิน</h1>
      <p class="card">ยังไม่มีผลประเมิน — ไปที่ <a href="#/folders">แฟ้มโจทย์</a> ทำสักข้อ แล้วกด "บันทึกผล" หลังดูเฉลย</p><div id="hist"></div>`;
    return historyBox(app.querySelector('#hist'), () => evalPage(app));
  }

  const overall = avgScores(Object.values(latest));
  const weakest = overall.indexOf(Math.min(...overall));
  const byFolder = {};
  for (const [id, s] of Object.entries(latest)) for (const f of foldersOf(id).length ? foldersOf(id) : ['ยังไม่อยู่ในแฟ้ม']) (byFolder[f] ??= []).push(s);

  app.innerHTML = `
    <h1>🕸️ ประเมิน</h1>
    <p class="muted">คิดจากคะแนนครั้งล่าสุดของแต่ละข้อ (${Object.keys(latest).length} ข้อ)</p>
    <div class="eval">
      <div class="radar">${radarSVG(overall)}</div>
      <div>
        <h3>ภาพรวม</h3>
        ${AXES.map((a, k) => `<div class="bar-row"><span>${a}</span>
          <div class="bar"><i style="width:${overall[k] / 5 * 100}%"></i></div><b>${overall[k].toFixed(1)}</b></div>`).join('')}
        <p class="tip">💡 ควรฝึกเพิ่ม: <b>${AXES[weakest]}</b></p>
      </div>
    </div>

    <h2>รายแฟ้ม</h2>
    <div class="folder-radars">${Object.entries(byFolder).map(([f, list]) => `
      <div class="card"><b>📁 ${esc(f)}</b> <small class="muted">${list.length} ข้อ</small>${radarSVG(avgScores(list))}</div>`).join('')}
    </div>

    <div id="hist"></div>`;
  return historyBox(app.querySelector('#hist'), () => evalPage(app));
}

// ---------- 📜 ประวัติการทำโจทย์ทุกประเภท ----------
const KINDS = { all: 'ทั้งหมด', solo: '✍️ ทำโจทย์', exam: '📝 Practice', test: '🧪 Test' }, PAGE = 30;
let kind = 'all', shown = PAGE;          // จำตัวกรองไว้ตอนหน้าวาดใหม่หลังซิงก์
let tests = { uid: '', at: 0, list: [] }; // ผล Test โหลดใหม่ไม่ถี่กว่า 5 นาที (ประหยัดโควตา)
const when = t => new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
const name = (id, old) => allQuestions()[id]?.title ?? old ?? id;

/** [{ kind, t, title, href, info, score, answer, keys }] ใหม่สุดก่อน · keys = สิ่งที่ต้องลบเมื่อลบรายการนี้ */
function entries() {
  const out = [], gone = store.gone(), acts = store.acts().map(a => ({ ...a, used: false })).sort((a, b) => a.t - b.t);
  for (const r of store.exams()) {
    const mine = acts.filter(a => !a.used && r.ids.includes(a.id) && a.t >= r.start && a.t <= r.start + r.limit * 60000); mine.forEach(a => { a.used = true; });
    out.push({ kind: 'exam', t: r.start, title: findFolder(r.key ?? r.folder)?.name ?? r.folder, href: '#/exam-result/' + r.start, info: `ตอบ ${r.ids.filter(i => r.answers[i]?.trim()).length}/${r.ids.length} ข้อ · ใช้เวลา ${fmt(r.used)}${r.reason === 'time' ? ' · หมดเวลา' : ''}`, keys: [goneKey.exam(r), ...mine.map(goneKey.act)] });
  }
  for (const [id, list] of store.allAttempts()) for (const a of list.sort((x, y) => x.date.localeCompare(y.date))) {
    const t = Date.parse(a.date), act = acts.filter(x => !x.used && x.id === id && x.t <= t).at(-1); if (act) act.used = true; // ส่งคำตอบ + ประเมินตัวเอง = รายการเดียว
    const hints = a.hints || act?.hints;
    out.push({ kind: 'solo', id, t, title: name(id), info: (a.seconds == null ? 'ไม่จับเวลา' : 'ใช้เวลา ' + fmt(a.seconds)) + (hints ? ` · คำใบ้ ${hints}` : ''), score: a.scores ? mean(a.scores) : null, self: true, answer: a.answer, keys: [goneKey.attempt(id, a.date), ...(act ? [goneKey.act(act)] : [])] });
  }
  for (const a of acts) if (!a.used) out.push({ kind: 'solo', id: a.id, t: a.t, title: name(a.id), info: 'ส่งคำตอบแล้ว ไม่ได้ประเมินตัวเอง' + (a.hints ? ` · คำใบ้ ${a.hints}` : ''), keys: [goneKey.act(a)] });
  for (const x of tests.uid === me.user?.uid ? tests.list : []) if (!gone.has(goneKey.test(x.key))) {
    const w = x.work, state = x.grade ? 'ครูให้คะแนนแล้ว' : w.paper ? '📄 ส่งกระดาษ รอคะแนน' : w.submitted ? 'ส่งแล้ว รอคะแนน' : 'ทำค้างไว้ หรือหมดเวลา';
    out.push({ kind: 'test', t: x.t, title: x.test?.title ?? 'Test ของห้องที่ออกมาแล้ว', href: x.test && '#/test/' + x.key, info: (x.test ? x.test.questions.length + ' ข้อ · ' : '') + state, score: x.grade ? total(x.grade.scores) : null, keys: [goneKey.test(x.key)] });
  }
  return out.sort((a, b) => b.t - a.t);
}

function historyBox(box, redraw) {
  let dead = false, all = [], note = '';
  const remove = async (list, msg) => {
    const t = list.some(x => x.kind === 'test'), own = list.some(x => x.kind !== 'test');
    if (!(await ask(`${msg}${own ? '\nลบแล้วกู้คืนไม่ได้ ใยแมงมุมและสถิติใน Goal จะคิดใหม่ และครูจะไม่เห็นรายการนี้แล้ว' : ''}${t ? '\n🧪 Test จะหายจากประวัติของคุณเท่านั้น งานและคะแนนยังอยู่กับครู' : ''}`, { ok: '🗑 ลบ', danger: true })) || dead) return;
    try { store.forget(list.flatMap(x => x.keys)); toast('ลบแล้ว ✓'); } catch (e) { console.error(e); toast('ลบไม่สำเร็จ: ' + e.message, 'err'); }
    redraw();
  };
  const draw = () => {
    if (dead) return;
    all = entries(); const list = all.filter(x => kind === 'all' || x.kind === kind), part = list.slice(0, shown);
    box.innerHTML = `<h2>📜 ประวัติการทำโจทย์</h2>
      <div class="pal-chips hist-chips" role="group" aria-label="เลือกประเภท">${Object.entries(KINDS).map(([k, v]) => `<button data-k="${k}" class="${k === kind ? 'on' : ''}" aria-pressed="${k === kind}">${v} ${all.filter(x => k === 'all' || x.kind === k).length}</button>`).join('')}</div>
      ${note}${list.length ? `<ul class="hist">${part.map((x, i) => { const url = x.href || (x.id && x.id in allQuestions() ? '#/sol/' + encodeURIComponent(x.id) : ''), ans = x.answer?.trim() && !examLocked('#/sol/' + encodeURIComponent(x.id)); return `<li><div><b>${KINDS[x.kind].split(' ')[0]} ${url ? `<a href="${esc(url)}">${esc(x.title)}</a>` : esc(x.title)}</b>
        <small class="muted">${when(x.t)} · ${esc(x.info)}${x.score == null ? '' : ` · <b>${x.score.toFixed(1)} / 5</b> ${x.self ? '(ประเมินตัวเอง)' : '(ครูให้)'}`}</small>${ans ? `<details data-i="${i}"><summary>คำตอบของฉัน</summary><div class="note-text"></div></details>` : ''}</div>
        <button class="danger" data-del="${i}" aria-label="ลบ ${esc(x.title)} ${when(x.t)}">🗑</button></li>`; }).join('')}</ul>
      <div class="actions">${list.length > shown ? `<button id="h-more">ดูเพิ่ม (อีก ${list.length - shown})</button>` : ''}<button id="h-all" class="danger">🗑 ลบ${kind === 'all' ? 'ประวัติทั้งหมด' : KINDS[kind].replace(/^\S+ /, 'ประวัติ ') + ' ทั้งหมด'} (${list.length})</button></div>` : '<p class="card muted">ยังไม่มีประวัติ</p>'}`;
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; shown = PAGE; draw(); box.querySelector(`[data-k="${kind}"]`).focus(); });
    box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const x = part[b.dataset.del]; remove([x], `ลบ "${x.title}" (${when(x.t)})?`); });
    box.querySelectorAll('details').forEach(d => d.ontoggle = () => { const p = d.querySelector('.note-text'); if (d.open && !p.textContent) { p.textContent = part[d.dataset.i].answer; renderMath(p); } });
    const more = box.querySelector('#h-more'), every = box.querySelector('#h-all');
    if (more) more.onclick = () => { shown += PAGE; draw(); };
    if (every) every.onclick = () => remove(list, `ลบ${kind === 'all' ? 'ประวัติทั้งหมด' : 'ประวัติ ' + KINDS[kind]} ${list.length} รายการ?`);
    const again = box.querySelector('#h-again'); if (again) again.onclick = load;
  };
  async function load() {
    const uid = me.user?.uid; if (!uid || !me.online || (tests.uid === uid && Date.now() - tests.at < 3e5)) return;
    note = '<p class="muted">กำลังโหลดผล Test...</p>'; draw();
    try { const list = await myTests(); if (me.user?.uid === uid) tests = { uid, at: Date.now(), list }; note = ''; }
    catch (e) { console.error(e); note = `<p class="card warn">โหลดผล Test ไม่ได้: ${esc(explain(e))} <button id="h-again">🔄 ลองใหม่</button></p>`; }
    draw();
  }
  draw(); load();
  return () => { dead = true; };
}
