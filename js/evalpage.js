// หน้าประเมิน: ร้อยละการเติบโต → เฉลี่ยทุกแบบทดสอบ → รายแฟ้ม (กดดูรายข้อ) → ประวัติ
// คะแนนแต่ละข้อ = ค่าเฉลี่ยของทุกครั้งที่ประเมิน · เก็บเป็น 0–5 แสดงเป็นเต็ม 10 · Test ของห้องเรียนไม่นำมาคิด (ดูผลได้ในห้องเรียน)
import { allQuestions, folderList, foldersOf, findFolder, store, goneKey } from './data.js';
import { esc, fmt, renderMath, ask, toast } from './util.js';
import { AXES, radarSVG } from './radar.js';
import { examLocked } from './exam.js';

const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
const avgScores = list => AXES.map((_, k) => mean(list.map(s => s[k])));
export const ten = v => (v * 2).toFixed(1);
const enc = encodeURIComponent, LAST = 15, NOFOLDER = '-';

/** ทุกครั้งที่ประเมินตัวเอง เก่า → ใหม่: [{ id, t, v: เฉลี่ย 0–5, scores }] */
export const rated = () => store.allAttempts().flatMap(([id, l]) => l.filter(a => a.scores).map(a => ({ id, t: Date.parse(a.date), v: mean(a.scores), scores: a.scores }))).sort((a, b) => a.t - b.t);
/** การเติบโตใน 15 ครั้งล่าสุด: เฉลี่ย 2 ครั้งใหม่สุด เทียบกับ 2 ครั้งเก่าสุดในช่วงนั้น (มีไม่ถึง 4 ครั้ง เทียบอย่างละ 1) */
export function growth(list) {
  const l = list.slice(-LAST); if (l.length < 2) return null;
  const k = l.length < 4 ? 1 : 2, old = mean(l.slice(0, k).map(x => x.v)), now = mean(l.slice(-k).map(x => x.v));
  return { n: l.length, k, old, now, pct: old ? (now - old) / old * 100 : null };
}
const growthBox = list => {
  const g = growth(list);
  if (!g) return '<div class="card grow"><b class="grow-n">–</b><p class="muted">ประเมินตัวเองอีกครั้ง จะเริ่มเห็นการเติบโต</p></div>';
  const up = g.now - g.old, txt = g.pct == null ? `${up > 0 ? '+' : ''}${ten(up)} คะแนน` : `${up > 0 ? '+' : ''}${Math.round(g.pct)}%`;
  return `<div class="card grow"><b class="grow-n ${up > 0 ? 'up' : ''}">${txt}</b><div><b>${up > 0 ? 'การเติบโต' : up < 0 ? 'ช่วงนี้ลดลงนิดหน่อย — อาจเพราะเจอข้อยากขึ้น' : 'คงที่'}</b><p class="muted">เฉลี่ย ${g.k} ครั้งล่าสุด <b>${ten(g.now)}</b> เทียบกับ ${g.k === 2 && g.n === LAST ? 'ครั้งที่ 14–15 นับจากล่าสุด' : g.k + ' ครั้งแรก'} <b>${ten(g.old)}</b> (เต็ม 10 · จาก ${g.n} ครั้งล่าสุด)</p></div></div>`;
};
const qName = id => allQuestions()[id]?.title ?? id;
const day = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
/** กราฟแท่ง 15 ครั้งล่าสุด เก่า → ใหม่ */
function barsSVG(list) {
  const l = list.slice(-LAST), W = 330, H = 120, x0 = 22, w = (W - x0) / LAST, y = v => 8 + (H - 8) * (1 - v / 5);
  const bar = (b, i) => { const h = Math.max(2, H - y(b.v)), x = x0 + i * w + 3, bw = w - 6, r = Math.min(4, h), top = H - h; return `<path class="bar-v" d="M${x} ${H}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + bw - r}Q${x + bw} ${top} ${x + bw} ${top + r}V${H}Z"/><rect class="bar-hit" x="${x0 + i * w}" y="0" width="${w}" height="${H}" data-tip="${esc(`${ten(b.v)} / 10 · ${qName(b.id)} · ${day(b.t)}`)}"/>`; };
  return `<svg class="bars" viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="คะแนน ${l.length} ครั้งล่าสุด เก่าไปใหม่: ${l.map(b => ten(b.v)).join(', ')}">${[0, 5, 10].map(v => `<line x1="${x0}" x2="${W}" y1="${y(v / 2)}" y2="${y(v / 2)}" class="bar-grid"/><text x="${x0 - 5}" y="${y(v / 2) + 4}" text-anchor="end" class="bar-t">${v}</text>`).join('')}${l.map(bar).join('')}<text x="${x0}" y="${H + 15}" class="bar-t">เก่า</text><text x="${W}" y="${H + 15}" text-anchor="end" class="bar-t">ใหม่</text></svg>`;
}
/** ชี้หรือแตะแท่ง → บอกคะแนน ชื่อข้อ วันที่ */
function tips(box) {
  const tip = document.createElement('div'); tip.className = 'tip-box'; tip.hidden = true; box.append(tip);
  const show = e => { const r = e.target.closest?.('[data-tip]'); tip.hidden = !r; if (!r) return; tip.textContent = r.dataset.tip; const b = r.getBoundingClientRect(), o = box.getBoundingClientRect(), w = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(o.width - w, b.left - o.left + b.width / 2 - w / 2)) + 'px'; tip.style.top = b.top - o.top - tip.offsetHeight - 6 + 'px'; };
  box.addEventListener('pointermove', show); box.addEventListener('pointerdown', show); box.addEventListener('pointerleave', () => { tip.hidden = true; });
}
const axisBars = s => AXES.map((a, k) => `<div class="bar-row"><span>${a}</span><div class="bar"><i style="width:${s[k] * 20}%"></i></div><b>${ten(s[k])}</b></div>`).join('');

/** แฟ้มที่มีผลประเมิน: [{ key, name, ids }] */
function groups(all) {
  const ids = [...new Set(all.map(x => x.id))], out = folderList().map(f => ({ key: f.key, name: f.name, ids: ids.filter(i => f.ids.includes(i)) })).filter(f => f.ids.length);
  const rest = ids.filter(i => !foldersOf(i).length); if (rest.length) out.push({ key: NOFOLDER, name: 'ยังไม่อยู่ในแฟ้ม', ids: rest });
  return out;
}
/** เฉลี่ยรายข้อก่อน แล้วค่อยเฉลี่ยรวม (ข้อที่ทำซ้ำบ่อยจะได้ไม่มีน้ำหนักเกินข้ออื่น) */
const perQ = (all, ids) => ids.map(id => ({ id, list: all.filter(x => x.id === id) })).map(x => ({ ...x, s: avgScores(x.list.map(a => a.scores)) }));

export function evalPage(app, key) {
  const all = rated();
  if (key) return folderEval(app, all, key);
  const chance = '<a class="card chance-link" href="#/chance"><b>🎲 คำนวณโอกาสติด</b><small class="muted">ประมาณจากคะแนนที่คาดว่าจะได้ กับสถิติการสอบที่แอดมินใส่ไว้</small></a>';
  if (!all.length) {
    app.innerHTML = `<h1>🕸️ ประเมิน</h1>
      <p class="card">ยังไม่มีผลประเมิน — ไปที่ <a href="#/folders">แฟ้มโจทย์</a> ทำสักข้อ แล้วกด "บันทึกผล" หลังดูเฉลย</p>${chance}<div id="hist"></div>`;
    return historyBox(app.querySelector('#hist'), () => evalPage(app));
  }
  const q = perQ(all, [...new Set(all.map(x => x.id))]), overall = avgScores(q.map(x => x.s)), weakest = overall.indexOf(Math.min(...overall));
  app.innerHTML = `
    <h1>🕸️ ประเมิน</h1>
    ${growthBox(all)}
    <h2>เฉลี่ยทุกแบบทดสอบ <small>${q.length} ข้อ · ${all.length} ครั้ง</small></h2>
    <div class="eval">
      <div class="radar">${radarSVG(overall)}</div>
      <div><p>เฉลี่ย <b class="big-score">${ten(mean(overall))}</b> / 10</p>${axisBars(overall)}
        <p class="tip">💡 ควรฝึกเพิ่ม: <b>${AXES[weakest]}</b></p></div>
    </div>
    ${chance}
    <h2>รายแฟ้ม <small>กดเพื่อดูรายข้อ</small></h2>
    <div class="folder-radars">${groups(all).map(f => { const list = all.filter(x => f.ids.includes(x.id)), s = avgScores(perQ(all, f.ids).map(x => x.s)); return `
      <article class="card f-eval"><a href="#/eval/${enc(f.key)}"><b>📁 ${esc(f.name)}</b><span><b>${ten(mean(s))}</b> / 10 →</span></a>
        <small class="muted">${f.ids.length} ข้อ · ${Math.min(LAST, list.length)} ครั้งล่าสุด</small>${barsSVG(list)}${radarSVG(s)}</article>`; }).join('')}
    </div>
    <div id="hist"></div>`;
  tips(app.querySelector('.folder-radars'));
  return historyBox(app.querySelector('#hist'), () => evalPage(app));
}

function folderEval(app, all, key) {
  const f = groups(all).find(x => x.key === key), back = '<a href="#/eval" class="back">← ประเมิน</a>';
  if (!f) { app.innerHTML = `${back}<h1>🕸️ ประเมิน</h1><p class="card">แฟ้มนี้ยังไม่มีผลประเมิน</p>`; return; }
  const list = all.filter(x => f.ids.includes(x.id)), q = perQ(all, f.ids).sort((a, b) => mean(a.s) - mean(b.s)), s = avgScores(q.map(x => x.s));
  app.innerHTML = `${back}<h1>📁 ${esc(f.name)}</h1>${growthBox(list)}
    <h2>${Math.min(LAST, list.length)} ครั้งล่าสุด</h2><div class="card f-eval" id="f-bars">${barsSVG(list)}</div>
    <h2>เฉลี่ยของแฟ้ม</h2><div class="eval"><div class="radar">${radarSVG(s)}</div><div><p>เฉลี่ย <b class="big-score">${ten(mean(s))}</b> / 10</p>${axisBars(s)}</div></div>
    <h2>รายข้อ <small>ค่าเฉลี่ยของทุกครั้งที่ทำ · คะแนนน้อยขึ้นก่อน</small></h2>
    ${q.map(x => `<details class="card work"><summary><b>${esc(qName(x.id))}</b> <small class="muted">${x.list.length} ครั้ง · <b>${ten(mean(x.s))}</b> / 10</small></summary>
      <div class="q-eval"><div class="radar">${radarSVG(x.s)}</div><div>${axisBars(x.s)}<p class="muted">แต่ละครั้ง: ${x.list.map(a => `${day(a.t)} <b>${ten(a.v)}</b>`).join(' · ')}</p>${x.id in allQuestions() ? `<a class="btn" href="#/q/${enc(x.id)}">📝 ทำอีกครั้ง</a>` : ''}</div></div></details>`).join('')}`;
  tips(app.querySelector('#f-bars'));
}

// ---------- 📜 ประวัติการทำโจทย์ทุกประเภท ----------
const KINDS = { all: 'ทั้งหมด', solo: '✍️ ทำโจทย์', exam: '📝 Practice' }, PAGE = 30;
let kind = 'all', shown = PAGE;          // จำตัวกรองไว้ตอนหน้าวาดใหม่หลังซิงก์
const when = t => new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
const name = (id, old) => allQuestions()[id]?.title ?? old ?? id;

/** [{ kind, t, title, href, info, score, answer, keys }] ใหม่สุดก่อน · keys = สิ่งที่ต้องลบเมื่อลบรายการนี้ */
function entries() {
  const out = [], acts = store.acts().map(a => ({ ...a, used: false })).sort((a, b) => a.t - b.t);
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
  return out.sort((a, b) => b.t - a.t);
}

function historyBox(box, redraw) {
  let dead = false, all = [];
  const remove = async (list, msg) => {
    if (!(await ask(`${msg}\nลบแล้วกู้คืนไม่ได้ ใยแมงมุมและสถิติใน Goal จะคิดใหม่ และครูจะไม่เห็นรายการนี้แล้ว`, { ok: '🗑 ลบ', danger: true })) || dead) return;
    try { store.forget(list.flatMap(x => x.keys)); toast('ลบแล้ว ✓'); } catch (e) { console.error(e); toast('ลบไม่สำเร็จ: ' + e.message, 'err'); }
    redraw();
  };
  const draw = () => {
    if (dead) return;
    all = entries(); const list = all.filter(x => kind === 'all' || x.kind === kind), part = list.slice(0, shown);
    box.innerHTML = `<h2>📜 ประวัติการทำโจทย์</h2>
      <div class="pal-chips hist-chips" role="group" aria-label="เลือกประเภท">${Object.entries(KINDS).map(([k, v]) => `<button data-k="${k}" class="${k === kind ? 'on' : ''}" aria-pressed="${k === kind}">${v} ${all.filter(x => k === 'all' || x.kind === k).length}</button>`).join('')}</div>
      ${list.length ? `<ul class="hist">${part.map((x, i) => { const url = x.href || (x.id && x.id in allQuestions() ? '#/sol/' + encodeURIComponent(x.id) : ''), ans = x.answer?.trim() && !examLocked('#/sol/' + encodeURIComponent(x.id)); return `<li><div><b>${KINDS[x.kind].split(' ')[0]} ${url ? `<a href="${esc(url)}">${esc(x.title)}</a>` : esc(x.title)}</b>
        <small class="muted">${when(x.t)} · ${esc(x.info)}${x.score == null ? '' : ` · <b>${ten(x.score)} / 10</b>`}</small>${ans ? `<details data-i="${i}"><summary>คำตอบของฉัน</summary><div class="note-text"></div></details>` : ''}</div>
        <button class="danger" data-del="${i}" aria-label="ลบ ${esc(x.title)} ${when(x.t)}">🗑</button></li>`; }).join('')}</ul>
      <div class="actions">${list.length > shown ? `<button id="h-more">ดูเพิ่ม (อีก ${list.length - shown})</button>` : ''}<button id="h-all" class="danger">🗑 ลบ${kind === 'all' ? 'ประวัติทั้งหมด' : KINDS[kind].replace(/^\S+ /, 'ประวัติ ') + ' ทั้งหมด'} (${list.length})</button></div>` : '<p class="card muted">ยังไม่มีประวัติ</p>'}`;
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; shown = PAGE; draw(); box.querySelector(`[data-k="${kind}"]`).focus(); });
    box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const x = part[b.dataset.del]; remove([x], `ลบ "${x.title}" (${when(x.t)})?`); });
    box.querySelectorAll('details').forEach(d => d.ontoggle = () => { const p = d.querySelector('.note-text'); if (d.open && !p.textContent) { p.textContent = part[d.dataset.i].answer; renderMath(p); } });
    const more = box.querySelector('#h-more'), every = box.querySelector('#h-all');
    if (more) more.onclick = () => { shown += PAGE; draw(); };
    if (every) every.onclick = () => remove(list, `ลบ${kind === 'all' ? 'ประวัติทั้งหมด' : 'ประวัติ ' + KINDS[kind]} ${list.length} รายการ?`);
  };
  draw();
  return () => { dead = true; };
}
