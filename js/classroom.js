// 👤 บัญชี · 🏫 ห้องเรียนของฉัน · 🛡️ จัดการผู้ใช้ (แอดมิน) — ข้อมูลทั้งหมดผ่าน cloud.js
import { me, isStaff, ROLES, CODE, explain, loadCloud, loadProfile, login, logout, sync, guestCount, takeGuest, findRoom, joinRoom, leaveRoom, rename, myRooms, makeRoom, members, removeMember, deleteRoom, studentData, listUsers, setRole, deleteMe } from './cloud.js';
import { allQuestions } from './data.js';
import { esc, renderMath, toast, ask, fmt } from './util.js';
import { AXES, radarSVG } from './radar.js';

const enc = encodeURIComponent;
const when = t => (t ? new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '-');
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const dur = s => (s == null ? 'ไม่จับเวลา' : fmt(Math.round(s)));
const loading = '<p class="muted">กำลังโหลด...</p>';
const oops = e => `<p class="card warn">${esc(explain(e))}</p>`;
/** กดปุ่มแล้วทำงานทีละครั้ง · ผิดพลาดแจ้งเป็นข้อความ */
const act = (btn, fn) => { if (btn) btn.onclick = async () => { if (btn.disabled) return; btn.disabled = true; try { await fn(); } catch (e) { console.error(e); const m = explain(e); if (m) toast(m, 'err'); } finally { btn.disabled = false; } }; };
const SEES = 'ครูของห้องจะเห็น: ชื่อ ข้อที่ทำ วันเวลา คำตอบ คำใบ้ที่ใช้ คะแนนที่ประเมินตัวเอง และผลสอบ (รวมที่ทำก่อนเข้าห้อง)\nครูไม่เห็น: อีเมล และโน้ตใน Goal';

/** ต้อง login ก่อน → แสดงการ์ดแทนหน้า แล้วคืน true */
function gate(app, title) {
  if (me.user && me.role) return false;
  app.innerHTML = `<h1>${title}</h1>${me.busy || (me.user && !me.error) ? loading
    : me.error ? `<p class="card warn">${esc(me.error)}</p><button id="again">🔄 ลองใหม่</button>`
    : '<div class="card"><p>ต้องเข้าสู่ระบบก่อน ครูจึงจะรู้ว่าใครเป็นใคร</p><a class="btn primary" href="#/account">👤 เข้าสู่ระบบด้วย Gmail</a></div>'}`;
  const b = app.querySelector('#again'); if (b) b.onclick = () => (me.user ? loadProfile() : location.reload());
  return true;
}

// ---------- 👤 บัญชี ----------
export function accountPage(app) {
  if (!me.user && me.busy) { app.innerHTML = `<h1>👤 บัญชีของฉัน</h1>${loading}`; return; }
  if (!me.user) return loginPage(app);
  const g = guestCount();
  app.innerHTML = `<h1>👤 บัญชีของฉัน</h1>
    ${me.error ? `<p class="card warn">${esc(me.error)}</p><button id="again">🔄 ลองใหม่</button>` : !me.role ? loading : ''}
    ${g ? `<div class="card one-card"><div><b>พบผลการทำ ${g} ครั้งในเครื่องนี้</b><p class="muted">ทำไว้ก่อนเข้าสู่ระบบ — เป็นของคุณไหม?</p></div><span class="row-btns"><button id="g-yes" class="primary">ใช่ เอาเข้าบัญชีนี้</button><button id="g-no">ไม่ใช่ของฉัน</button></span></div>` : ''}
    <div class="card form"><p><span class="role">${ROLES[me.role] || '…'}</span> <span class="muted">${esc(me.user.email)}</span></p>
      <label>ชื่อที่ครูเห็น <small>เช่น ชื่อจริง ชั้น เลขที่</small><input id="a-name" maxlength="80" value="${esc(me.name)}"></label>
      <div class="row-btns add-row"><button id="a-save" class="primary" ${me.role ? '' : 'disabled'}>💾 บันทึกชื่อ</button></div></div>
    <div class="card" style="margin-top:14px"><p id="a-sync" role="status"></p><div class="row-btns add-row"><button id="a-now">🔄 ซิงก์ตอนนี้</button>${me.role === 'admin' ? '<a class="btn" href="#/admin">🛡️ จัดการผู้ใช้</a>' : ''}<button id="a-out">🚪 ออกจากระบบ</button></div>
      <p class="muted">ผลการทำโจทย์ ผลสอบ และปฏิทินตามไปทุกเครื่องที่ใช้บัญชีนี้ · โน้ตใน Goal และร่างคำตอบอยู่เฉพาะในเครื่อง<br>ใช้เครื่องส่วนรวม? อย่าลืมออกจากระบบ</p></div>
    <details class="card" style="margin-top:14px"><summary>ลบบัญชีและข้อมูลบนคลาวด์</summary><p class="muted">ลบชื่อ อีเมล ผลการทำโจทย์ และการเข้าห้องทั้งหมดออกจากฐานข้อมูล${isStaff() ? ' รวมถึงห้องเรียนที่คุณสร้าง' : ''}</p><button id="a-del" class="danger">🗑 ลบบัญชีของฉัน</button></details>`;
  const $ = s => app.querySelector(s);
  const status = () => { const e = $('#a-sync'); if (e) e.textContent = me.syncError ? '⚠ ยังไม่ได้ซิงก์: ' + me.syncError : me.synced ? `☁️ ซิงก์แล้ว ${when(me.synced)}` : '☁️ กำลังซิงก์...'; };
  status(); window.addEventListener('cloud-sync', status);
  if ($('#again')) $('#again').onclick = loadProfile;
  act($('#g-yes'), async () => { takeGuest(true); toast('เอาเข้าบัญชีแล้ว ✓'); accountRefresh(); });
  act($('#g-no'), async () => { takeGuest(false); accountRefresh(); });
  act($('#a-save'), async () => { const n = $('#a-name').value.trim(); if (!n) { toast('ใส่ชื่อก่อน', 'err'); return; } await rename(n); toast('บันทึกชื่อแล้ว ✓'); accountRefresh(); });
  act($('#a-now'), async () => { await sync(); status(); });
  act($('#a-out'), async () => {
    await sync();
    const warn = me.syncError ? `ยังซิงก์ไม่สำเร็จ (${me.syncError})\nผลล่าสุดจะพักไว้ในเครื่องนี้ และกลับมาเมื่อเข้าบัญชีนี้ในเครื่องนี้อีกครั้ง\n\n` : '';
    if (await ask(warn + 'ออกจากระบบ? หน้าเว็บจะเลิกแสดงผลของบัญชีนี้ในเครื่องนี้', { ok: '🚪 ออกจากระบบ' })) { await logout(); toast('ออกจากระบบแล้ว'); }
  });
  act($('#a-del'), async () => { if (await ask('ลบบัญชีและข้อมูลบนคลาวด์ทั้งหมด? กู้คืนไม่ได้\nGoogle จะให้ยืนยันบัญชีอีกครั้ง', { ok: '🗑 ลบถาวร', danger: true })) { await deleteMe(); toast('ลบบัญชีแล้ว'); } });
  return () => window.removeEventListener('cloud-sync', status);
}
const accountRefresh = () => window.dispatchEvent(new Event('cloud-user'));

function loginPage(app) {
  const inApp = /\bLine\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent); // Google ไม่ให้ login ในเบราว์เซอร์ของแอปแชต
  app.innerHTML = `<h1>👤 เข้าสู่ระบบ</h1>
    ${inApp ? `<div class="card warn"><b>เปิดอยู่ในแอปแชต</b><p>Google ไม่อนุญาตให้ login จากในแอปนี้ — เปิดด้วย Chrome หรือ Safari ก่อน</p>${/\bLine\//i.test(navigator.userAgent) ? `<a class="btn primary" href="${location.pathname}?openExternalBrowser=1${location.hash}">เปิดในเบราว์เซอร์</a>` : '<p>กดเมนู ⋯ แล้วเลือก "เปิดในเบราว์เซอร์"</p>'}</div>` : ''}
    <div class="card"><p><b>ไม่ login ก็ใช้เว็บได้ตามปกติ</b> แต่ถ้าเข้าสู่ระบบ:</p>
      <ul><li>ผลการทำโจทย์ตามไปทุกเครื่อง</li><li>เข้าห้องเรียนของครูได้</li></ul>
      <button id="l-go" class="primary" disabled>กำลังเตรียม...</button> <p id="l-err" class="warn-text" role="alert" hidden></p>
      <p class="muted">เราเก็บชื่อ อีเมล และผลการทำโจทย์ไว้ใน Firebase ของ Google (สิงคโปร์) แอดมินเห็นชื่อและอีเมล ครูเห็นผลก็ต่อเมื่อคุณเข้าห้องของครูคนนั้น ลบบัญชีเองได้ตลอดในหน้านี้ · อายุไม่ถึงเกณฑ์ที่ใช้บัญชี Google เองได้ ให้ผู้ปกครองอนุญาตก่อน</p></div>`;
  const b = app.querySelector('#l-go'), err = app.querySelector('#l-err');
  const show = t => { err.textContent = t; err.hidden = !t; };
  // โหลด Firebase ให้เสร็จก่อนเปิดปุ่ม: ถ้าโหลดหลังกด เบราว์เซอร์จะบล็อกหน้าต่าง login
  const prep = () => { b.disabled = true; b.textContent = 'กำลังเตรียม...'; loadCloud().then(() => { b.textContent = 'เข้าสู่ระบบด้วย Gmail'; b.onclick = go; }, e => { show(explain(e)); b.textContent = '🔄 ลองใหม่'; b.onclick = () => { show(''); prep(); }; }).then(() => { b.disabled = false; }); };
  const go = async () => {
    b.disabled = true; show('');
    try {
      await login(); const c = sessionStorage.getItem('join');
      if (c) { sessionStorage.removeItem('join'); location.hash = '#/join/' + c; }
    } catch (e) { console.error(e); show(explain(e)); }
    b.disabled = false;
  };
  if (me.error) show(me.error);
  prep();
}

// ---------- 🏫 ห้องเรียนของฉัน ----------
export function classroomPage(app) {
  if (gate(app, '🏫 ห้องเรียนของฉัน')) return;
  let dead = false;
  app.innerHTML = `<h1>🏫 ห้องเรียนของฉัน</h1>
    ${isStaff() ? `<h2>🧑‍🏫 ห้องที่ฉันสอน</h2><div id="c-own">${loading}</div>
      <form id="c-new" class="card join-row"><label>สร้างห้องใหม่<input id="c-name" maxlength="80" placeholder="เช่น ดาราศาสตร์ ม.4 เทอม 2"></label><button class="primary">＋ สร้างห้อง</button></form>` : ''}
    <h2>🎒 ห้องที่ฉันเรียน</h2>
    <ul class="qlist">${me.rooms.map(r => `<li><div class="card room"><span><b>${esc(r.name)}</b> <small>ครู ${esc(r.ownerName)}</small></span><button data-leave="${esc(r.id)}">ออกจากห้อง</button></div></li>`).join('') || '<li class="card muted">ยังไม่ได้เข้าห้องไหน — ขอรหัส 8 ตัวจากครู</li>'}</ul>
    <form id="c-join" class="card join-row"><label>เข้าห้องด้วยรหัส<input id="c-code" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="เช่น AB2CD3EF"></label><button class="primary">เข้าห้อง</button></form>`;
  const $ = s => app.querySelector(s);
  $('#c-join').onsubmit = e => {
    e.preventDefault(); const c = $('#c-code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (CODE.test(c)) location.hash = '#/join/' + c; else toast('รหัสห้องมี 8 ตัว (A–Z, 0–9)', 'err');
  };
  app.querySelectorAll('[data-leave]').forEach(b => act(b, async () => {
    const r = me.rooms.find(x => x.id === b.dataset.leave);
    if (r && await ask(`ออกจากห้อง "${r.name}"? ครูจะไม่เห็นผลของคุณอีก`, { ok: 'ออกจากห้อง' })) { await leaveRoom(r.id); if (me.syncError) toast('ออกแล้ว แต่ยังซิงก์ไม่สำเร็จ: ' + me.syncError, 'err'); accountRefresh(); }
  }));
  if (isStaff()) {
    myRooms().then(list => {
      if (!dead) $('#c-own').innerHTML = `<ul class="qlist">${list.map(r => `<li><a href="#/classroom/${r.id}"><span>${esc(r.name)}</span><small>รหัส ${esc(r.id)}</small></a></li>`).join('') || '<li class="card muted">ยังไม่มีห้อง</li>'}</ul>`;
    }, e => { if (!dead) $('#c-own').innerHTML = oops(e); });
    const btn = $('#c-new button');
    $('#c-new').onsubmit = async e => {
      e.preventDefault(); const n = $('#c-name').value.trim(); if (!n) { toast('ตั้งชื่อห้องก่อน', 'err'); return; }
      btn.disabled = true;
      try { location.hash = '#/classroom/' + await makeRoom(n); } catch (x) { toast(explain(x), 'err'); btn.disabled = false; }
    };
  }
  return () => { dead = true; };
}

export function joinPage(app, code) {
  code = code.toUpperCase(); if (me.user) sessionStorage.removeItem('join'); else if (CODE.test(code)) sessionStorage.setItem('join', code); // login แล้วพากลับมา
  if (gate(app, '🏫 เข้าห้องเรียน')) return;
  let dead = false; app.innerHTML = `<h1>🏫 เข้าห้องเรียน</h1><div id="j">${loading}</div>`;
  const box = app.querySelector('#j');
  (CODE.test(code) ? findRoom(code) : Promise.resolve(null)).then(r => {
    if (dead) return;
    if (!r) { box.innerHTML = '<p class="card">ไม่พบห้องนี้ — เช็กรหัสกับครูอีกครั้ง<br><br><a class="btn" href="#/classroom">← ห้องเรียนของฉัน</a></p>'; return; }
    if (r.owner === me.user.uid) { location.replace('#/classroom/' + r.id); return; }
    if (me.classes.includes(r.id)) { box.innerHTML = `<p class="card">อยู่ในห้อง <b>${esc(r.name)}</b> แล้ว<br><br><a class="btn" href="#/classroom">← ห้องเรียนของฉัน</a></p>`; return; }
    box.innerHTML = `<div class="card"><b>${esc(r.name)}</b><p>ครู ${esc(r.ownerName)}</p><p class="muted" style="white-space:pre-line">${SEES}</p><p>จะเข้าในชื่อ <b>${esc(me.name)}</b> <a href="#/account">เปลี่ยนชื่อ</a></p><button id="j-go" class="primary">✅ เข้าห้อง</button> <a class="btn" href="#/classroom">ยกเลิก</a></div>`;
    act(box.querySelector('#j-go'), async () => { await joinRoom(r); if (me.syncError) toast('เข้าห้องแล้ว แต่ผลยังไม่ซิงก์: ' + me.syncError, 'err'); else toast('เข้าห้องแล้ว ✓'); location.hash = '#/classroom'; });
  }).catch(e => { if (!dead) box.innerHTML = oops(e); });
  return () => { dead = true; };
}

/** สรุปของนักเรียนหนึ่งคน */
function summary(d) {
  if (!d) return { n: 0, last: 0, avg: null, latest: [] };
  const ids = new Set([...d.acts.map(a => a.id), ...d.attempts.keys()]); let last = Math.max(0, ...d.acts.slice(-1).map(a => a.t), ...d.exams.slice(0, 1).map(r => r.start));
  const latest = [];
  for (const l of d.attempts.values()) { last = Math.max(last, Date.parse(l.at(-1).date)); const s = l.filter(a => a.scores).at(-1); if (s) latest.push(s.scores); }
  return { n: ids.size, last, latest, avg: latest.length ? mean(latest.map(mean)) : null };
}

export function roomPage(app, path) {
  const [id, uid] = path.split('/');
  if (gate(app, '🏫 ห้องเรียน')) return;
  if (!isStaff()) { location.replace('#/classroom'); return; }
  let dead = false; app.innerHTML = `<a href="#/classroom" class="back">← ห้องเรียนของฉัน</a><div id="r">${loading}</div>`;
  const box = app.querySelector('#r');
  (async () => {
    const r = CODE.test(id) ? await findRoom(id) : null;
    if (dead) return;
    if (!r || r.owner !== me.user.uid) { box.innerHTML = '<h1>ไม่พบห้องนี้</h1>'; return; }
    const list = await members(id);
    if (uid) { const m = list.find(x => x.uid === uid), d = m && await studentData(uid); if (!dead) studentView(app, r, m, d); return; }
    const data = await Promise.all(list.map(m => studentData(m.uid))); if (dead) return;
    const link = `${location.origin}${location.pathname}#/join/${id}`, local = /^(localhost|127\.)/.test(location.hostname);
    box.innerHTML = `<h1>🏫 ${esc(r.name)}</h1>
      <div class="card one-card"><div><span class="muted">รหัสเข้าห้อง</span><br><b class="room-code">${esc(id)}</b></div><span class="row-btns"><button id="r-copy" class="primary">🔗 คัดลอกลิงก์เข้าห้อง</button><button id="r-new">🔄 โหลดใหม่</button></span></div>
      ${local ? '<p class="muted">ลิงก์จากเครื่องนี้ใช้ได้เฉพาะในเครื่อง — ส่งให้นักเรียนจากเว็บจริง หรือบอกรหัสแทน</p>' : ''}
      <h2>นักเรียน ${list.length} คน</h2>
      ${list.length ? `<div class="table-wrap"><table class="history"><thead><tr><th>ชื่อ</th><th>ทำแล้ว</th><th>ประเมินตัวเอง</th><th>ทำล่าสุด</th><th></th></tr></thead><tbody>${list.map((m, k) => {
        const s = summary(data[k]);
        return `<tr><td><a href="#/classroom/${id}/${enc(m.uid)}">${esc(m.name)}</a></td><td>${data[k] ? s.n + ' ข้อ' : 'ยังไม่มีข้อมูล'}</td><td>${s.avg == null ? '-' : s.avg.toFixed(1) + ' / 5'}</td><td>${when(s.last)}</td><td><button data-rm="${k}" aria-label="เอา ${esc(m.name)} ออกจากห้อง">✕</button></td></tr>`;
      }).join('')}</tbody></table></div><p class="muted">"ประเมินตัวเอง" คือคะแนนที่นักเรียนให้ตัวเอง ใช้ดูว่าใครต้องการความช่วยเหลือ ไม่ควรใช้ตัดเกรด</p>` : '<p class="card muted">ยังไม่มีใครเข้าห้อง — ส่งรหัสหรือลิงก์ให้นักเรียน</p>'}
      <div class="actions"><button id="r-del" class="danger">🗑 ลบห้องนี้</button></div>`;
    const $ = s => box.querySelector(s);
    act($('#r-copy'), async () => { try { await navigator.clipboard.writeText(link); toast('คัดลอกลิงก์แล้ว ✓'); } catch { await ask('คัดลอกลิงก์นี้:\n' + link, { ok: 'ปิด' }); } });
    $('#r-new').onclick = accountRefresh;
    box.querySelectorAll('[data-rm]').forEach(b => act(b, async () => { const m = list[b.dataset.rm]; if (await ask(`เอา "${m.name}" ออกจากห้อง? ผลการทำของนักเรียนไม่หาย`, { ok: 'เอาออก', danger: true })) { await removeMember(id, m.uid); accountRefresh(); } }));
    act($('#r-del'), async () => { if (await ask(`ลบห้อง "${r.name}"? นักเรียน ${list.length} คนจะออกจากห้องทั้งหมด กู้คืนไม่ได้ (ผลการทำของนักเรียนไม่หาย)`, { ok: '🗑 ลบห้อง', danger: true })) { await deleteRoom(id); location.hash = '#/classroom'; } });
  })().catch(e => { console.error(e); if (!dead) box.innerHTML = oops(e); });
  return () => { dead = true; };
}

function studentView(app, r, m, d) {
  const back = `<a href="#/classroom/${r.id}" class="back">← ${esc(r.name)}</a>`;
  if (!m) { app.innerHTML = back + '<h1>ไม่พบนักเรียนคนนี้ในห้อง</h1>'; return; }
  if (!d) { app.innerHTML = `${back}<h1>🎒 ${esc(m.name)}</h1><p class="card">ยังไม่มีข้อมูล — จะขึ้นเมื่อนักเรียนเปิดเว็บและซิงก์</p>`; return; }
  const qs = allQuestions(), name = (id, t) => esc(qs[id]?.title ?? t ?? id), s = summary(d);
  const ans = a => (a?.trim() ? `<div class="card preview ans">${esc(a)}</div>` : '<p class="muted">ไม่มีคำตอบ</p>');
  const all = [...d.attempts].flatMap(([id, l]) => l.map(a => ({ id, a }))).sort((x, y) => y.a.date.localeCompare(x.a.date));
  const rated = new Set(all.map(x => x.id)), only = [...new Map(d.acts.filter(a => !rated.has(a.id)).map(a => [a.id, a])).values()].reverse();
  app.innerHTML = `${back}<h1>🎒 ${esc(m.name)}</h1>
    <div class="stats"><div class="card"><b>${s.n}</b>ข้อที่ทำ</div><div class="card"><b>${d.exams.length}</b>ครั้งที่สอบ</div><div class="card"><b>${when(s.last)}</b>ทำล่าสุด</div></div>
    ${s.latest.length ? `<h2>🕸️ ประเมินตัวเอง (ครั้งล่าสุดของแต่ละข้อ)</h2><div class="radar solo">${radarSVG(AXES.map((_, i) => mean(s.latest.map(x => x[i]))))}</div>` : ''}
    <h2>✍️ โจทย์ที่ทำ</h2>${all.slice(0, 100).map(({ id, a }) => `<details class="card work"><summary><b>${name(id)}</b> <small class="muted">${when(a.date)} · ${dur(a.seconds)}${a.hints ? ` · 💡 ${a.hints} คำใบ้` : ''}${a.scores ? ` · ${mean(a.scores).toFixed(1)} / 5` : ''}</small></summary>${ans(a.answer)}</details>`).join('') || '<p class="card muted">ยังไม่มีข้อที่บันทึกผล</p>'}
    ${only.length ? `<p class="muted">ส่งแล้วแต่ไม่ได้บันทึกผล: ${only.slice(0, 50).map(a => `${name(a.id)} (${when(a.t)})`).join(' · ')}</p>` : ''}
    ${d.exams.length ? `<h2>📝 ผลสอบ</h2>${d.exams.map(x => `<details class="card work"><summary><b>${esc(x.folder)}</b> <small class="muted">${when(x.start)} · ตอบ ${x.ids.filter(i => x.answers[i]?.trim()).length}/${x.ids.length} ข้อ · ${dur(x.used)}${x.reason === 'time' ? ' · หมดเวลา' : ''}</small></summary>${x.ids.map((i, k) => `<p><b>${k + 1}. ${name(i, x.titles[i])}</b></p>${ans(x.answers[i])}`).join('')}</details>`).join('')}` : ''}
    <p class="muted">ข้อมูลล่าสุดที่นักเรียนซิงก์: ${when(d.updated)}</p>`;
  app.querySelectorAll('details.work').forEach(x => x.addEventListener('toggle', () => x.querySelectorAll('.ans').forEach(renderMath), { once: true }));
}

// ---------- 🛡️ แอดมิน ----------
export function adminPage(app) {
  if (gate(app, '🛡️ จัดการผู้ใช้')) return;
  if (me.role !== 'admin') { app.innerHTML = '<h1>🛡️ จัดการผู้ใช้</h1><p class="card">หน้านี้สำหรับแอดมินเท่านั้น</p>'; return; }
  let dead = false;
  app.innerHTML = `<a href="#/account" class="back">← บัญชีของฉัน</a><h1>🛡️ จัดการผู้ใช้</h1>
    <form id="u-find" class="card join-row"><label>ค้นหาด้วยอีเมล <small>เว้นว่าง = 200 คนล่าสุด</small><input id="u-mail" type="email" autocomplete="off"></label><button class="primary">🔍 ค้นหา</button></form><div id="u-list"></div>`;
  const $ = s => app.querySelector(s);
  const draw = async () => {
    $('#u-list').innerHTML = loading; let list;
    try { list = await listUsers($('#u-mail').value.trim().toLowerCase()); } catch (e) { if (!dead) $('#u-list').innerHTML = oops(e); return; }
    if (dead) return;
    $('#u-list').innerHTML = list.length ? `<div class="table-wrap"><table class="history"><thead><tr><th>ชื่อ</th><th>อีเมล</th><th>ประเภท</th></tr></thead><tbody>${list.map((u, k) => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.uid === me.user.uid ? ROLES[u.role] + ' (คุณ)' : `<select data-k="${k}" aria-label="ประเภทของ ${esc(u.name)}">${Object.entries(ROLES).map(([r, t]) => `<option value="${r}" ${r === u.role ? 'selected' : ''}>${t}</option>`).join('')}</select>`}</td></tr>`).join('')}</tbody></table></div>` : '<p class="card muted">ไม่พบผู้ใช้ — ต้องเคยเข้าสู่ระบบในเว็บนี้อย่างน้อย 1 ครั้งก่อน</p>';
    $('#u-list').querySelectorAll('select').forEach(s => s.onchange = async () => {
      const u = list[s.dataset.k], to = s.value;
      const note = { admin: '\nแอดมินเห็นอีเมลทุกคน และเปลี่ยนประเภทของทุกคนได้ รวมถึงคุณ', teacher: '\nครูสร้างห้อง และดูผลของนักเรียนที่เข้าห้องตัวเองได้', student: '' }[to];
      if (!(await ask(`เปลี่ยน ${u.name} (${u.email}) เป็น ${ROLES[to]}?${note}`, { ok: 'เปลี่ยน', danger: to === 'admin' }))) { s.value = u.role; return; }
      s.disabled = true;
      try { await setRole(u.uid, to); u.role = to; toast('เปลี่ยนแล้ว ✓ มีผลเมื่อผู้ใช้เปิดเว็บใหม่'); } catch (e) { s.value = u.role; toast(explain(e), 'err'); }
      s.disabled = false;
    });
  };
  $('#u-find').onsubmit = e => { e.preventDefault(); draw(); };
  draw();
  return () => { dead = true; };
}
