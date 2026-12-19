// 🔐 หน้าเข้าสู่ระบบ · 👤 บัญชี · 🏫 ห้องเรียนของฉัน · 🛡️ จัดการผู้ใช้ (แอดมิน) — ข้อมูลทั้งหมดผ่าน cloud.js
import { me, isStaff, viewRole, ROLES, CODE, explain, loadCloud, loadProfile, connect, useLocal, examOn, login, logout, sync, checkGuest, takeGuest, allRooms, getUser, unread, markSeen, refreshRooms, coTeach, peek, editTeachers, leaving, listPosts, addPost, editPost, removePost, findRoom, joinRoom, leaveRoom, rename, myRooms, makeRoom, setRanking, members, removeMember, deleteRoom, studentData, listUsers, setRole, claimMain, renameUser, forgetFor, removeUser, deleteMe } from './cloud.js';
import { allQuestions, hasServer, goneKey } from './data.js';
import { esc, renderMath, toast, ask, fmt } from './util.js';
import { AXES, radarSVG } from './radar.js';
import { LEVELS, skyLevel, setSky, turnRandom, setTurn } from './sky.js';
import { testsBox, scoresBox, topHTML } from './test.js';
import { syncBoard, checkBoard, topBoard } from './testdata.js';

const enc = encodeURIComponent;
export const when = t => (t ? new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '-');
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const ten = v => (v * 2).toFixed(1); // เก็บเป็น 0–5 แสดงเป็นเต็ม 10
const dur = s => (s == null ? 'ไม่จับเวลา' : fmt(Math.round(s)));
export const loading = '<p class="muted">กำลังโหลด...</p>';
export const oops = e => `<p class="card warn">${esc(explain(e))}</p>`;
/** กดปุ่มแล้วทำงานทีละครั้ง · ผิดพลาดแจ้งเป็นข้อความ */
export const act = (btn, fn) => { if (btn) btn.onclick = async () => { if (btn.disabled) return; btn.disabled = true; try { await fn(); } catch (e) { console.error(e); const m = explain(e); if (m) toast(m, 'err'); } finally { btn.disabled = false; } }; };
const SEES = 'ครูของห้อง (รวมครูร่วมที่เพิ่มทีหลัง) จะเห็น: ชื่อ ข้อที่ทำ วันเวลา คำตอบ คำใบ้ที่ใช้ คะแนนที่ประเมินตัวเอง ผล Practice (รวมที่ทำก่อนเข้าห้อง) และคำตอบ รูป คะแนนใน Test ของห้อง\nถ้าครูเปิดอันดับในห้อง เพื่อนในห้องเห็นชื่อและคะแนน Test ของ 10 อันดับแรก\nแอดมินของเว็บเห็นเหมือนครู และเห็นอีเมลด้วย\nไม่มีใครเห็น: โน้ตใน Goal แบบร่าง และแฟ้มของฉัน';

/** ต้อง login ก่อน → แสดงการ์ดแทนหน้า แล้วคืน true */
export function gate(app, title) {
  if (me.user && me.role && me.online) return false;
  app.innerHTML = `<h1>${title}</h1>${me.busy ? loading
    : me.error ? `<p class="card warn">${esc(me.error)}</p><button id="again">🔄 ลองใหม่</button>`
    : '<div class="card"><p>ต้องเข้าสู่ระบบก่อน ครูจึงจะรู้ว่าใครเป็นใคร</p><a class="btn primary" href="#/account">👤 เข้าสู่ระบบด้วย Gmail</a></div>'}`;
  const b = app.querySelector('#again'); if (b) b.onclick = connect;
  return true;
}

// ---------- 🔐 ก่อนเข้าเว็บ ----------
/** ยังเข้าเว็บไม่ได้ → แสดงหน้านี้แทน แล้วคืน true */
export function gatePage(app) {
  if (me.local) return false;
  const logo = '<p class="gate-logo">🔭 ทวน สอวน. ดาราศาสตร์</p>';
  if (!me.user) {
    if (me.busy && !me.error) { app.innerHTML = logo + loading; return true; }
    app.innerHTML = logo + '<div id="gate"></div>'; loginPage(app.querySelector('#gate')); return true;
  }
  if (me.guest) {
    const g = me.guest, what = [g.tries && `ผลการทำโจทย์ ${g.tries} ครั้ง`, g.drafts && `แบบร่าง ${g.drafts} ชิ้น`, g.notes && `โน้ต Goal ${g.notes} ใบ`, g.folders && `แฟ้มของฉัน ${g.folders} แฟ้ม`].filter(Boolean).join(' · ') || 'ผล Practice';
    app.innerHTML = `${logo}<h1>พบข้อมูลเดิมในเครื่องนี้</h1><div class="card one-card"><div><b>${what}</b><p class="muted">ทำไว้ก่อนเข้าสู่ระบบ — เป็นของ ${esc(me.user.email)} ไหม?</p></div><span class="row-btns"><button id="g-yes" class="primary">ใช่ เอาเข้าบัญชีนี้</button><button id="g-no">ไม่ใช่ของฉัน</button></span></div><p class="muted">ถ้ายังไม่แน่ใจ เลือก "ไม่ใช่" ก่อนได้ ข้อมูลไม่ถูกลบ และเรียกคืนได้ที่หน้าบัญชี</p>`;
    act(app.querySelector('#g-yes'), async () => { await takeGuest(true); toast('เอาเข้าบัญชีแล้ว ✓'); });
    act(app.querySelector('#g-no'), () => takeGuest(false));
    return true;
  }
  if (me.role) return false;
  app.innerHTML = logo + (me.error ? `<div class="card warn"><b>เข้าสู่ระบบแล้ว แต่โหลดข้อมูลผู้ใช้ไม่ได้</b><p>${esc(me.error)}</p></div><div class="row-btns add-row" style="margin-top:14px"><button id="again" class="primary">🔄 ลองใหม่</button><button id="g-out">🚪 ออกจากระบบ</button>${hasServer() ? '<button id="g-local">💻 ใช้แบบไม่เข้าสู่ระบบ</button>' : ''}</div>` : loading);
  act(app.querySelector('#again'), connect); act(app.querySelector('#g-out'), logout);
  act(app.querySelector('#g-local'), async () => { await logout(); useLocal(); });
  return true;
}

// ---------- 👤 บัญชี ----------
export function accountPage(app) {
  if (!me.user && me.busy) { app.innerHTML = `<h1>👤 บัญชีของฉัน</h1>${loading}`; return; }
  if (!me.user) return loginPage(app);
  const need = fn => async () => { if (!me.online) throw new Error(me.busy ? 'กำลังต่อ Firebase รอสักครู่' : 'ต่อ Firebase ไม่ได้ — กดลองใหม่ก่อน'); return fn(); };
  app.innerHTML = `<h1>👤 บัญชีของฉัน</h1>
    ${me.error ? `<p class="card warn">${esc(me.error)}</p><button id="again">🔄 ลองใหม่</button>` : !me.role ? loading : ''}
    <div class="card form"><p><span class="role">${ROLES[me.role] || '…'}</span> <span class="muted">${esc(me.user.email)}</span></p>
      <label>ชื่อที่ครูเห็น <small>เช่น ชื่อจริง ชั้น เลขที่</small><input id="a-name" maxlength="80" value="${esc(me.name)}"></label>
      <div class="row-btns add-row"><button id="a-save" class="primary" ${me.role ? '' : 'disabled'}>💾 บันทึกชื่อ</button></div></div>
    <div class="card" style="margin-top:14px"><p id="a-sync" role="status"></p><div class="row-btns add-row"><button id="a-now">🔄 ซิงก์ตอนนี้</button>${viewRole() === 'admin' ? '<a class="btn" href="#/admin">🛡️ จัดการผู้ใช้</a>' : ''}<button id="a-old">📦 หาข้อมูลเดิมในเครื่องนี้</button><button id="a-out">🚪 ออกจากระบบ</button></div>
      <p class="muted">ผลการทำโจทย์ ผล Practice ปฏิทิน และแฟ้มของฉัน ตามไปทุกเครื่องที่ใช้บัญชีนี้ · แบบร่าง โน้ตใน Goal และดาว เห็นเฉพาะบัญชีนี้ แต่อยู่ในเครื่องที่ทำไว้ (ย้ายเครื่องด้วยปุ่มส่งออก/สำรอง)<br>ใช้เครื่องส่วนรวม? อย่าลืมออกจากระบบ</p></div>
    <div class="card one-card plain"><div><b>✨ ดาวพื้นหลัง</b><p class="muted">กลุ่มดาวจริง ชี้ใกล้ๆ เพื่อดูชื่อ · ระหว่างสอบเหลือแค่จุด ไม่มีเส้น · รูปกลุ่มดาวจาก Stellarium (CC BY-SA 4.0) · ถ้าเครื่องช้าหรือรบกวนสายตา ลดหรือปิดได้ (จำเฉพาะเครื่องนี้)</p></div><span class="sky-set"><span class="seg" id="a-sky" role="group" aria-label="จำนวนดาวพื้นหลัง">${LEVELS.map((t, i) => `<button type="button" data-l="${i}">${t}</button>`).join('')}</span><span class="seg" id="a-turn" role="group" aria-label="ทิศการหมุนของพื้นหลัง"><button type="button" data-r="">หมุนทางเดียว</button><button type="button" data-r="1">สุ่มทิศ</button></span></span></div>
    <details class="card" style="margin-top:14px"><summary>ลบบัญชีและข้อมูลบนคลาวด์</summary><p class="muted">ลบชื่อ อีเมล ผลการทำโจทย์ คำตอบ รูป และคะแนนใน Test และการเข้าห้องทั้งหมดออกจากฐานข้อมูล รวมถึงแบบร่างและโน้ตของบัญชีนี้ในเครื่องนี้${isStaff() ? '<br>ห้องที่มีครูร่วม: ยกให้ครูร่วมดูแลต่อ นักเรียนและประกาศอยู่ครบ · ห้องที่ไม่มีครูร่วม: ถูกลบ<br>โจทย์และแฟ้มมาตรฐาน: อยู่เหมือนเดิม แต่เอาชื่อคุณออก (หลังจากนั้นแอดมินเป็นคนแก้แฟ้ม)' : ''}</p><button id="a-del" class="danger">🗑 ลบบัญชีของฉัน</button></details>`;
  const $ = s => app.querySelector(s);
  const status = () => { const e = $('#a-sync'); if (e) e.textContent = me.syncError ? '⚠ ยังไม่ได้ซิงก์: ' + me.syncError : me.synced ? `☁️ ซิงก์แล้ว ${when(me.synced)}` : '☁️ กำลังซิงก์...'; };
  const sky = () => $('#a-sky').querySelectorAll('button').forEach(b => { const on = +b.dataset.l === skyLevel(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); sky();
  $('#a-sky').onclick = e => { const l = e.target.closest('button')?.dataset.l; if (l) { setSky(+l); sky(); } };
  const turning = () => $('#a-turn').querySelectorAll('button').forEach(b => { const on = !!b.dataset.r === turnRandom(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); turning();
  $('#a-turn').onclick = e => { const b = e.target.closest('button'); if (b) { setTurn(!!b.dataset.r); turning(); } };
  status(); window.addEventListener('cloud-sync', status);
  if ($('#again')) $('#again').onclick = connect;
  act($('#a-old'), async () => { await checkGuest(true); if (me.guest) accountRefresh(); else toast('ไม่มีข้อมูลเดิมในเครื่องนี้', 'info'); });
  act($('#a-save'), need(async () => { const n = $('#a-name').value.trim(); if (!n) { toast('ใส่ชื่อก่อน', 'err'); return; } await rename(n); toast('บันทึกชื่อแล้ว ✓'); accountRefresh(); }));
  act($('#a-now'), need(async () => { await sync(); status(); }));
  act($('#a-out'), need(async () => {
    await sync();
    const warn = (examOn() ? 'กำลังสอบอยู่ — ออกแล้วเวลาสอบยังเดินต่อ\n\n' : '') + (me.syncError ? `ยังซิงก์ไม่สำเร็จ (${me.syncError})\nผลล่าสุดจะพักไว้ในเครื่องนี้ และกลับมาเมื่อเข้าบัญชีนี้ในเครื่องนี้อีกครั้ง\n\n` : '');
    if (await ask(warn + 'ออกจากระบบ? หน้าเว็บจะเลิกแสดงผลของบัญชีนี้ในเครื่องนี้', { ok: '🚪 ออกจากระบบ' })) { await logout(); toast('ออกจากระบบแล้ว'); }
  }));
  act($('#a-del'), need(async () => {
    const x = await leaving(), co = r => Object.values(r.teachers), note = [
      ...x.rooms.map(r => (co(r).length ? `🏫 "${r.name}" → ยกให้ครูร่วม (${co(r).join(', ')})` : `🗑 "${r.name}" → ถูกลบ เพราะไม่มีครูร่วม`)), x.folders ? `📁 แฟ้มมาตรฐาน ${x.folders} แฟ้ม → อยู่ต่อ` : ''].filter(Boolean).join('\n');
    if (await ask((note ? note + '\n\n' : '') + 'ลบบัญชีและข้อมูลส่วนตัวบนคลาวด์ทั้งหมด? กู้คืนไม่ได้\nGoogle จะให้ยืนยันบัญชีอีกครั้ง', { ok: '🗑 ลบถาวร', danger: true })) { await deleteMe(); toast('ลบบัญชีแล้ว'); } }));
  return () => window.removeEventListener('cloud-sync', status);
}
const accountRefresh = () => window.dispatchEvent(new Event('cloud-user'));

function loginPage(app) {
  const inApp = /\bLine\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent); // Google ไม่ให้ login ในเบราว์เซอร์ของแอปแชต
  app.innerHTML = `<h1>👤 เข้าสู่ระบบ</h1>
    ${inApp ? `<div class="card warn"><b>เปิดอยู่ในแอปแชต</b><p>Google ไม่อนุญาตให้ login จากในแอปนี้ — เปิดด้วย Chrome หรือ Safari ก่อน</p>${/\bLine\//i.test(navigator.userAgent) ? `<a class="btn primary" href="${location.pathname}?openExternalBrowser=1${location.hash}">เปิดในเบราว์เซอร์</a>` : '<p>กดเมนู ⋯ แล้วเลือก "เปิดในเบราว์เซอร์"</p>'}</div>` : ''}
    <div class="card"><p><b>เข้าสู่ระบบเพื่อใช้งาน</b> — ครั้งแรกจะได้บัญชีนักเรียนทันที ถ้าเป็นครูให้แจ้งแอดมินเปลี่ยนประเภทให้</p>
      <button id="l-go" class="primary" disabled>กำลังเตรียม...</button> <p id="l-err" class="warn-text" role="alert" hidden></p>
      <p class="muted">เราเก็บชื่อ อีเมล และผลการทำโจทย์ไว้ใน Firebase ของ Google (สิงคโปร์) แอดมินของเว็บเห็นข้อมูลเหล่านี้ ครูเห็นผล (ไม่เห็นอีเมล) ก็ต่อเมื่อคุณเข้าห้องของครูคนนั้น แบบร่างและโน้ตไม่มีใครเห็น ลบบัญชีเองได้ตลอดในหน้านี้ · อายุไม่ถึงเกณฑ์ที่ใช้บัญชี Google เองได้ ให้ผู้ปกครองอนุญาตก่อน</p></div>
    ${hasServer() && !me.local ? '<p class="muted">เว็บนี้รันในคอมของคุณเอง: <button id="l-local">💻 ใช้แบบไม่เข้าสู่ระบบ</button> (แก้โจทย์ได้ แต่ไม่มีห้องเรียนและไม่ซิงก์ · ปุ่มนี้ไม่มีบนเว็บจริง)</p>' : ''}`;
  const lc = app.querySelector('#l-local'); if (lc) lc.onclick = useLocal;
  const b = app.querySelector('#l-go'), err = app.querySelector('#l-err');
  const show = t => { err.textContent = t; err.hidden = !t; };
  // โหลด Firebase ให้เสร็จก่อนเปิดปุ่ม: ถ้าโหลดหลังกด เบราว์เซอร์จะบล็อกหน้าต่าง login
  const prep = () => { b.disabled = true; b.textContent = 'กำลังเตรียม...'; loadCloud().then(() => { b.textContent = 'เข้าสู่ระบบด้วย Gmail'; b.onclick = go; }, e => { show(explain(e)); b.textContent = '🔄 ลองใหม่'; b.onclick = () => { show(''); prep(); }; }).then(() => { b.disabled = false; }); };
  const go = async () => {
    b.disabled = true; show('');
    try {
      await login();
    } catch (e) { console.error(e); show(explain(e)); }
    b.disabled = false;
  };
  if (me.error) show(me.error);
  prep();
}

// ---------- 🏫 ห้องเรียนของฉัน ----------
export function classroomPage(app) {
  if (gate(app, '🏫 ห้องเรียนของฉัน')) return;
  let dead = false; refreshRooms();
  app.innerHTML = `<h1>🏫 ห้องเรียนของฉัน</h1>
    ${isStaff() ? `<h2>🧑‍🏫 ห้องที่ฉันสอน</h2><div id="c-own">${loading}</div>
      <form id="c-new" class="card join-row"><label>สร้างห้องใหม่<input id="c-name" maxlength="80" placeholder="เช่น ดาราศาสตร์ ม.4 เทอม 2"></label><button class="primary">＋ สร้างห้อง</button></form>` : ''}
    ${viewRole() === 'admin' ? `<h2>🛡️ ห้องของครูทุกคน</h2><div id="c-all">${loading}</div>` : ''}
    <h2>🎒 ห้องที่ฉันเรียน</h2>
    <ul class="qlist">${me.rooms.filter(r => r.owner !== me.user.uid && !(isStaff() && coTeach(r))).map(r => `<li><a href="#/classroom/${esc(r.id)}"><span>${esc(r.name)} ${unread(r) ? '<span class="new-post">🔔 มีของใหม่</span>' : ''}</span><small>${r.staff && !coTeach(r) ? '⏳ รอรับเป็นครูร่วม · ' : ''}ครู ${esc(r.ownerName)}</small></a></li>`).join('') || `<li class="card muted">${me.role === 'admin' && viewRole() === 'student' ? '👁 กำลังดูแบบนักเรียน — ใส่รหัสห้องด้านล่างเพื่อดูตัวอย่าง' : 'ยังไม่ได้เข้าห้องไหน — ขอรหัส 8 ตัวจากครู'}</li>`}</ul>
    <form id="c-join" class="card join-row"><label>เข้าห้องด้วยรหัส<input id="c-code" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="เช่น AB2CD3EF"></label><button class="primary">เข้าห้อง</button></form>`;
  const $ = s => app.querySelector(s);
  $('#c-join').onsubmit = e => {
    e.preventDefault(); const c = $('#c-code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (CODE.test(c)) location.hash = '#/join/' + c; else toast('รหัสห้องมี 8 ตัว (A–Z, 0–9)', 'err');
  };
  if (isStaff()) {
    myRooms().then(list => {
      list = [...list, ...me.rooms.filter(r => coTeach(r) && !list.some(x => x.id === r.id))];
      if (!dead) $('#c-own').innerHTML = `<ul class="qlist">${list.map(r => `<li><a href="#/classroom/${r.id}"><span>${esc(r.name)}</span><small>${r.owner === me.user.uid ? '' : `ครูร่วมกับ ${esc(r.ownerName)} · `}รหัส ${esc(r.id)}</small></a></li>`).join('') || '<li class="card muted">ยังไม่มีห้อง</li>'}</ul>`;
    }, e => { if (!dead) $('#c-own').innerHTML = oops(e); });
    if ($('#c-all')) allRooms().then(list => {
      list = list.filter(r => r.owner !== me.user.uid);
      if (!dead) $('#c-all').innerHTML = `<ul class="qlist">${list.map(r => `<li><a href="#/classroom/${r.id}"><span>${esc(r.name)}</span><small>ครู ${esc(r.ownerName)}</small></a></li>`).join('') || '<li class="card muted">ยังไม่มีห้องของครูคนอื่น</li>'}</ul>`;
    }, e => { if (!dead) $('#c-all').innerHTML = oops(e); });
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
  code = code.toUpperCase();
  if (gate(app, '🏫 เข้าห้องเรียน')) return;
  let dead = false; app.innerHTML = `<h1>🏫 เข้าห้องเรียน</h1><div id="j">${loading}</div>`;
  const box = app.querySelector('#j');
  (CODE.test(code) ? findRoom(code) : Promise.resolve(null)).then(r => {
    if (dead) return;
    if (!r) { box.innerHTML = '<p class="card">ไม่พบห้องนี้ — เช็กรหัสกับครูอีกครั้ง<br><br><a class="btn" href="#/classroom">← ห้องเรียนของฉัน</a></p>'; return; }
    if (r.owner === me.user.uid || peek(r)) { location.replace('#/classroom/' + r.id); return; }
    const mine = me.rooms.find(x => x.id === r.id);
    if (mine && (!isStaff() || mine.staff)) { box.innerHTML = `<p class="card">อยู่ในห้อง <b>${esc(r.name)}</b> แล้ว<br><br><a class="btn" href="#/classroom">← ห้องเรียนของฉัน</a></p>`; return; }
    box.innerHTML = `<div class="card"><b>${esc(r.name)}</b><p>ครู ${esc(r.ownerName)}</p><p class="muted" style="white-space:pre-line">${SEES}</p><p>จะเข้าในชื่อ <b>${esc(me.name)}</b> <a href="#/account">เปลี่ยนชื่อ</a></p>${isStaff() ? `<button id="j-co" class="primary">🧑‍🏫 ขอเป็นครูร่วม</button> ${mine ? '' : '<button id="j-go">🎒 เข้าเป็นนักเรียน</button>'}` : '<button id="j-go" class="primary">✅ เข้าห้อง</button>'} <a class="btn" href="#/classroom">ยกเลิก</a></div>`;
    act(box.querySelector('#j-co'), async () => { await joinRoom(r, true); toast('ส่งคำขอแล้ว ✓ รอเจ้าของห้องกดรับ'); location.hash = '#/classroom/' + r.id; });
    act(box.querySelector('#j-go'), async () => { await joinRoom(r); if (me.syncError) toast('เข้าห้องแล้ว แต่ผลยังไม่ซิงก์: ' + me.syncError, 'err'); else toast('เข้าห้องแล้ว ✓'); location.hash = '#/classroom/' + r.id; });
  }).catch(e => { if (!dead) box.innerHTML = oops(e); });
  return () => { dead = true; };
}

// ---------- 📢 ประกาศของห้อง ----------
const link = t => esc(t).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
const typing = {}; // ข้อความที่พิมพ์ค้างไว้ ต่อห้อง: { text, id } (id = กำลังแก้ประกาศเดิม)
/** own = ครูเจ้าของห้อง (เขียน แก้ ปักหมุด ลบได้) */
async function postsBox(box, r, own) {
  const st = typing[r.id] ??= { text: '', id: '' };
  box.innerHTML = `<h2>📢 ประกาศ</h2>${own ? `<form class="card post-form"><label for="p-text">${st.id ? 'แก้ไขประกาศ' : 'เขียนประกาศ'} <small class="muted">นักเรียนในห้องเห็นทุกคน · ใส่ลิงก์ และสมการใน $...$ ได้</small></label><textarea id="p-text" rows="3" maxlength="3000" placeholder="เช่น พรุ่งนี้สอบแฟ้มกลศาสตร์ท้องฟ้า 1 ชั่วโมง"></textarea>
      <div class="row-btns add-row"><button class="primary">${st.id ? '💾 บันทึก' : '📢 ประกาศ'}</button>${st.id ? '<button type="button" id="p-no">ยกเลิก</button>' : ''}</div></form>` : ''}<div class="posts">${loading}</div>`;
  const $ = s => box.querySelector(s), again = () => postsBox(box, r, own), f = $('form');
  if (f) {
    $('#p-text').value = st.text; $('#p-text').oninput = e => { st.text = e.target.value; };
    if ($('#p-no')) $('#p-no').onclick = () => { delete typing[r.id]; again(); };
    f.onsubmit = async e => {
      e.preventDefault(); const t = $('#p-text').value.trim(), b = $('button.primary'); if (!t) { toast('พิมพ์ประกาศก่อน', 'err'); return; }
      b.disabled = true;
      try { if (st.id) await editPost(r.id, st.id, { text: t, edited: Date.now() }); else await addPost(r.id, t); delete typing[r.id]; toast(st.id ? 'แก้แล้ว ✓' : 'ประกาศแล้ว ✓'); again(); }
      catch (x) { console.error(x); toast(explain(x), 'err'); b.disabled = false; }
    };
  }
  let list; try { list = await listPosts(r.id); } catch (e) { console.error(e); if ($('.posts')) $('.posts').innerHTML = oops(e); return; }
  if (!box.isConnected || !$('.posts')) return;
  $('.posts').innerHTML = list.map((p, k) => `<article class="card post ${p.pinned ? 'pinned' : ''}"><div class="note-head"><small class="muted">${p.pinned ? '📌 ' : ''}${when(p.created)}${p.edited ? ' · แก้ไขแล้ว' : ''}</small>${own ? `<span class="row-btns"><button data-p="pin" data-k="${k}">${p.pinned ? 'เลิกปักหมุด' : '📌 ปักหมุด'}</button><button data-p="edit" data-k="${k}">✏️ แก้</button><button data-p="rm" data-k="${k}" aria-label="ลบประกาศ">🗑</button></span>` : ''}</div><div class="note-text">${link(p.text)}</div></article>`).join('') || `<p class="card muted">ยังไม่มีประกาศ</p>`;
  box.querySelectorAll('.note-text').forEach(renderMath);
  box.querySelectorAll('[data-p]').forEach(b => act(b, async () => {
    const p = list[b.dataset.k];
    if (b.dataset.p === 'edit') { typing[r.id] = { id: p.id, text: p.text }; again(); box.scrollIntoView({ block: 'start' }); $('#p-text').focus(); return; }
    if (b.dataset.p === 'pin') await editPost(r.id, p.id, { pinned: !p.pinned });
    else { if (!(await ask('ลบประกาศนี้? นักเรียนจะไม่เห็นอีก', { ok: '🗑 ลบ', danger: true }))) return; await removePost(r.id, p.id); if (typing[r.id]?.id === p.id) delete typing[r.id]; }
    again();
  }));
  markSeen(r, Math.max(r.lastPost, ...list.map(p => p.created)));
}

/** ห้องในมุมของนักเรียน */
function memberRoom(box, r) {
  box.innerHTML = `<h1>🏫 ${esc(r.name)}</h1><p class="muted">ครู ${esc([r.ownerName, ...Object.values(r.teachers)].join(', '))}</p>${peek(r) ? '<p class="card">👁 ตัวอย่างหน้าห้องที่นักเรียนเห็น — คุณไม่ได้เป็นนักเรียนในห้องนี้ จึงไม่มีชื่อในรายชื่อและทำ Test ไม่ได้</p>' : ''}${me.rooms.find(x => x.id === r.id)?.staff ? '<p class="card">⏳ ส่งคำขอเป็นครูร่วมแล้ว — รอเจ้าของห้องเปิดหน้าห้องนี้แล้วกดรับ</p>' : ''}<div id="r-scores"></div><div id="r-tests"></div><div id="r-posts"></div>${peek(r) ? '' : '<div class="actions"><button id="r-leave">🚪 ออกจากห้อง</button></div>'}`;
  testsBox(box.querySelector('#r-tests'), r, false).then(x => x && box.querySelector('#r-scores') && scoresBox(box.querySelector('#r-scores'), r, x)).catch(console.error); postsBox(box.querySelector('#r-posts'), r, false);
  act(box.querySelector('#r-leave'), async () => {
    if (await ask(`ออกจากห้อง "${r.name}"? ครูจะไม่เห็นผลการทำโจทย์ของคุณอีก (งานที่ส่งใน Test แล้ว ครูยังเก็บไว้)`, { ok: 'ออกจากห้อง' })) { await leaveRoom(r.id); if (me.syncError) toast('ออกแล้ว แต่ยังซิงก์ไม่สำเร็จ: ' + me.syncError, 'err'); location.hash = '#/classroom'; }
  });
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
  let dead = false; app.innerHTML = `<a href="#/classroom" class="back">← ห้องเรียนของฉัน</a><div id="r">${loading}</div>`;
  const box = app.querySelector('#r');
  (async () => {
    const r = CODE.test(id) ? await findRoom(id) : null;
    if (dead) return;
    const own = isStaff() && r?.owner === me.user.uid;
    const teach = own || (isStaff() && !!r && coTeach(r)); // ครูร่วม: ดูผลและเขียนประกาศได้ · จัดการคนและลบห้องเป็นของเจ้าของ
    if (r && !teach && viewRole() !== 'admin' && (me.classes.includes(id) || peek(r))) { memberRoom(box, r); return; }
    if (!r || !(teach || viewRole() === 'admin')) { box.innerHTML = '<h1>ไม่พบห้องนี้</h1>'; return; }
    const all = await members(id), list = all.filter(m => !m.teacher), asking = all.filter(m => m.teacher && m.uid !== r.owner && !Object.hasOwn(r.teachers, m.uid)), co = Object.entries(r.teachers);
    if (uid) { const m = list.find(x => x.uid === uid), d = m && await studentData(uid); if (!dead) studentView(app, `<a href="#/classroom/${r.id}" class="back">← ${esc(r.name)}</a>`, m, d); return; }
    const data = await Promise.all(list.map(m => studentData(m.uid))); if (dead) return;
    const url = `${location.origin}${location.pathname}#/join/${id}`, local = /^(localhost|127\.)/.test(location.hostname);
    box.innerHTML = `<h1>🏫 ${esc(r.name)}</h1>${own ? '' : `<p class="muted">ห้องของครู ${esc(r.ownerName)} — ${teach ? 'คุณเป็นครูร่วม' : 'แอดมินดูได้อย่างเดียว'}</p>`}
      <div class="card one-card"><div><span class="muted">รหัสเข้าห้อง</span><br><b class="room-code">${esc(id)}</b></div><span class="row-btns"><button id="r-copy" class="primary">🔗 คัดลอกลิงก์เข้าห้อง</button><button id="r-new">🔄 โหลดใหม่</button></span></div>
      ${local ? '<p class="muted">ลิงก์จากเครื่องนี้ใช้ได้เฉพาะในเครื่อง — ส่งให้นักเรียนจากเว็บจริง หรือบอกรหัสแทน</p>' : ''}
      <div id="r-tests"></div>
      ${teach ? `<div class="card one-card plain"><div><b>🏆 อันดับในห้อง: ${r.ranking ? 'เปิดอยู่' : 'ปิดอยู่'}</b><p class="muted">${r.ranking ? 'นักเรียนในห้องเห็นชื่อและคะแนน Test ของ 10 อันดับแรก' : 'นักเรียนเห็นแค่อันดับของตัวเอง ไม่เห็นของเพื่อน'}</p></div><button id="r-rank">${r.ranking ? 'ปิดอันดับ' : 'เปิดอันดับ'}</button></div>` : ''}<div id="r-top"></div><div id="r-posts"></div>
      <h2>🧑‍🏫 ครูในห้อง</h2><ul class="qlist"><li><div class="card room"><span>${esc(r.ownerName)} <small>เจ้าของห้อง</small></span></div></li>${co.map(([u, n]) => `<li><div class="card room"><span>${esc(n)} <small>ครูร่วม</small></span>${own ? `<button data-co="${esc(u)}">เอาออก</button>` : ''}</div></li>`).join('')}${asking.map((m, k) => `<li><div class="card room"><span>${esc(m.name)} <small>ขอเป็นครูร่วม</small></span>${own ? `<span class="row-btns"><button data-yes="${k}" class="primary">✓ รับ</button><button data-no="${k}">ไม่รับ</button></span>` : ''}</div></li>`).join('')}</ul>
      ${own ? '<p class="muted">เพิ่มครูร่วม: ส่งรหัสหรือลิงก์ห้องให้ครูอีกคน ให้เลือก "ขอเป็นครูร่วม" แล้วกดรับที่นี่ · ถ้าคุณลบบัญชี ห้องจะอยู่ต่อกับครูร่วม</p>' : ''}
      <h2>นักเรียน ${list.length} คน</h2>
      ${list.length ? `<div class="table-wrap"><table class="history"><thead><tr><th>ชื่อ</th><th>ทำแล้ว</th><th>ประเมินตัวเอง</th><th>ทำล่าสุด</th><th></th></tr></thead><tbody>${list.map((m, k) => {
        const s = summary(data[k]);
        return `<tr><td><a href="#/classroom/${id}/${enc(m.uid)}">${esc(m.name)}</a></td><td>${data[k] ? s.n + ' ข้อ' : 'ยังไม่มีข้อมูล'}</td><td>${s.avg == null ? '-' : ten(s.avg) + ' / 10'}</td><td>${when(s.last)}</td><td>${own ? `<button data-rm="${k}" aria-label="เอา ${esc(m.name)} ออกจากห้อง">✕</button>` : ''}</td></tr>`;
      }).join('')}</tbody></table></div><p class="muted">"ประเมินตัวเอง" คือคะแนนที่นักเรียนให้ตัวเอง ใช้ดูว่าใครต้องการความช่วยเหลือ ไม่ควรใช้ตัดเกรด</p>` : '<p class="card muted">ยังไม่มีใครเข้าห้อง — ส่งรหัสหรือลิงก์ให้นักเรียน</p>'}
      ${own ? '<div class="actions"><button id="r-del" class="danger">🗑 ลบห้องนี้</button></div>' : me.classes.includes(id) ? '<div class="actions"><button id="r-quit">🚪 ออกจากห้อง</button></div>' : ''}`;
    const $ = s => box.querySelector(s); testsBox($('#r-tests'), r, teach); postsBox($('#r-posts'), r, teach);
    (async () => { if (teach) await checkBoard(id, list); if (r.ranking) { const t = await topBoard(id); if (t && $('#r-top')) $('#r-top').innerHTML = topHTML(t); } })().catch(console.error);
    act($('#r-rank'), async () => {
      if (!r.ranking && !(await ask('เปิดอันดับในห้อง? นักเรียนทุกคนในห้องจะเห็นชื่อและคะแนน Test ของ 10 อันดับแรก', { ok: 'เปิดอันดับ' }))) return;
      if (!r.ranking) await syncBoard(id, list); await setRanking(id, !r.ranking); accountRefresh();
    });
    act($('#r-quit'), async () => { if (await ask(`ออกจากห้อง "${r.name}"?${teach ? ' คุณจะไม่เห็นผลของนักเรียนในห้องนี้อีก' : ''}`, { ok: 'ออกจากห้อง' })) { await leaveRoom(id); location.hash = '#/classroom'; } });
    const drop = uid => editTeachers(id, t => { delete t[uid]; }).then(() => removeMember(id, uid));
    box.querySelectorAll('[data-yes]').forEach(b => act(b, async () => { const m = asking[b.dataset.yes]; if (await ask(`รับ "${m.name}" เป็นครูร่วม? จะเห็นผลการทำของนักเรียนทุกคนในห้อง และเขียนประกาศได้`, { ok: 'รับ' })) { await editTeachers(id, t => { t[m.uid] = m.name; }); toast('เพิ่มครูร่วมแล้ว ✓'); accountRefresh(); } }));
    box.querySelectorAll('[data-no]').forEach(b => act(b, async () => { await removeMember(id, asking[b.dataset.no].uid); accountRefresh(); }));
    box.querySelectorAll('[data-co]').forEach(b => act(b, async () => { if (await ask(`เอา "${r.teachers[b.dataset.co]}" ออกจากครูร่วม?`, { ok: 'เอาออก', danger: true })) { await drop(b.dataset.co); accountRefresh(); } }));
    act($('#r-copy'), async () => { try { await navigator.clipboard.writeText(url); toast('คัดลอกลิงก์แล้ว ✓'); } catch { await ask('คัดลอกลิงก์นี้:\n' + url, { ok: 'ปิด' }); } });
    $('#r-new').onclick = accountRefresh;
    box.querySelectorAll('[data-rm]').forEach(b => act(b, async () => { const m = list[b.dataset.rm]; if (await ask(`เอา "${m.name}" ออกจากห้อง? ผลการทำของนักเรียนไม่หาย`, { ok: 'เอาออก', danger: true })) { await removeMember(id, m.uid); accountRefresh(); } }));
    act($('#r-del'), async () => { if (await ask(`ลบห้อง "${r.name}"? นักเรียน ${list.length} คนจะออกจากห้องทั้งหมด ประกาศ Test คำตอบ และคะแนนในห้องจะหายไป กู้คืนไม่ได้ (ผลการทำของนักเรียนไม่หาย)`, { ok: '🗑 ลบห้อง', danger: true })) { await deleteRoom(id); location.hash = '#/classroom'; } });
  })().catch(e => { console.error(e); if (!dead) box.innerHTML = oops(e); });
  return () => { dead = true; };
}

/** แอดมินหลัก: เปลี่ยนชื่อ ล้างประวัติ ลบผู้ใช้ */
function manageBox(box, m, d, again) {
  const n = d ? d.acts.length + d.exams.length + [...d.attempts.values()].flat().length : 0;
  box.innerHTML = `<div class="card form manage"><b>🛡️ จัดการข้อมูลผู้ใช้</b> <small class="muted">เห็นเฉพาะแอดมินหลัก</small>
    <label style="margin-top:10px">ชื่อ <span class="inline-form"><input id="m-name" maxlength="80" value="${esc(m.name)}"><button id="m-save">💾 เปลี่ยนชื่อ</button></span></label>
    <div class="row-btns add-row"><button id="m-clear" class="danger" ${n ? '' : 'disabled'}>🗑 ล้างประวัติทั้งหมด</button><button id="m-del" class="danger">🗑 ลบผู้ใช้นี้</button></div></div>`;
  const $ = s => box.querySelector(s);
  act($('#m-save'), async () => { const v = $('#m-name').value.trim(); if (!v) { toast('ใส่ชื่อก่อน', 'err'); return; } await renameUser(m.uid, v); toast('เปลี่ยนชื่อแล้ว ✓'); again(); });
  act($('#m-clear'), async () => { if (await ask(`ล้างประวัติการทำโจทย์และ Practice ทั้งหมดของ "${m.name}"? กู้คืนไม่ได้\nเครื่องของเขาจะลบตามเมื่อเปิดเว็บครั้งถัดไป`, { ok: '🗑 ล้างประวัติ', danger: true })) { await forgetFor(m.uid, null); toast('ล้างแล้ว ✓'); again(); } });
  act($('#m-del'), async () => {
    if (m.role !== 'student') { toast('ลบได้เฉพาะนักเรียน — เปลี่ยนประเภทเป็นนักเรียนก่อน', 'err'); return; }
    if (!(await ask(`ลบผู้ใช้ "${m.name}"? กู้คืนไม่ได้\nลบชื่อ อีเมล ประวัติการทำ แฟ้มส่วนตัว และเอาออกจากทุกห้อง · งานที่ส่งใน Test ยังอยู่กับครู\nถ้าเขาเข้าสู่ระบบอีก จะเริ่มเป็นบัญชีนักเรียนใหม่`, { ok: '🗑 ลบผู้ใช้', danger: true }))) return;
    await removeUser(m.uid); toast('ลบแล้ว ✓'); location.hash = '#/admin';
  });
}

/** again = มีค่าเมื่อแอดมินหลักเปิด (ลบและแก้ข้อมูลได้) */
function studentView(app, back, m, d, again) {
  if (!m) { app.innerHTML = back + '<h1>ไม่พบผู้ใช้คนนี้</h1>'; return; }
  if (!d) { app.innerHTML = `${back}<h1>🎒 ${esc(m.name)}</h1><div id="m-box"></div><p class="card">ยังไม่มีข้อมูล — จะขึ้นเมื่อนักเรียนเปิดเว็บและซิงก์</p>`; if (again) manageBox(app.querySelector('#m-box'), m, d, again); return; }
  const drop = [], del = (what, keys) => (again ? `<button class="danger m-rm" data-d="${drop.push({ what, keys }) - 1}">🗑 ลบรายการนี้</button>` : '');
  const qs = allQuestions(), name = (id, t) => esc(qs[id]?.title ?? t ?? id), s = summary(d);
  const ans = a => (a?.trim() ? `<div class="card preview ans">${esc(a)}</div>` : '<p class="muted">ไม่มีคำตอบ</p>');
  const all = [...d.attempts].flatMap(([id, l]) => l.map(a => ({ id, a }))).sort((x, y) => y.a.date.localeCompare(x.a.date));
  const rated = new Set(all.map(x => x.id)), only = [...new Map(d.acts.filter(a => !rated.has(a.id)).map(a => [a.id, a])).values()].reverse();
  app.innerHTML = `${back}<h1>🎒 ${esc(m.name)}</h1><div id="m-box"></div>
    <div class="stats"><div class="card"><b>${s.n}</b>ข้อที่ทำ</div><div class="card"><b>${d.exams.length}</b>ครั้งที่ Practice</div><div class="card"><b>${when(s.last)}</b>ทำล่าสุด</div></div>
    ${s.latest.length ? `<h2>🕸️ ประเมินตัวเอง (ครั้งล่าสุดของแต่ละข้อ)</h2><div class="radar solo">${radarSVG(AXES.map((_, i) => mean(s.latest.map(x => x[i]))))}</div>` : ''}
    <h2>✍️ โจทย์ที่ทำ</h2>${all.slice(0, 100).map(({ id, a }) => { const l2 = d.attempts.get(id).map(x => Date.parse(x.date)); return `<details class="card work"><summary><b>${name(id)}</b> <small class="muted">${when(a.date)} · ${dur(a.seconds)}${a.hints ? ` · 💡 ${a.hints} คำใบ้` : ''}${a.scores ? ` · ${ten(mean(a.scores))} / 10` : ''}</small></summary>${ans(a.answer)}${del(`"${qs[id]?.title ?? id}" (${when(a.date)})`, [goneKey.attempt(id, a.date), ...d.acts.filter(x => x.id === id && x.t <= Date.parse(a.date) && !l2.some(t => t < Date.parse(a.date) && x.t <= t)).map(goneKey.act)])}</details>`; }).join('') || '<p class="card muted">ยังไม่มีข้อที่บันทึกผล</p>'}
    ${only.length ? `<p class="muted">ส่งแล้วแต่ไม่ได้บันทึกผล: ${only.slice(0, 50).map(a => `${name(a.id)} (${when(a.t)})`).join(' · ')}</p>` : ''}
    ${d.exams.length ? `<h2>📝 ผล Practice</h2>${d.exams.map(x => `<details class="card work"><summary><b>${esc(x.folder)}</b> <small class="muted">${when(x.start)} · ตอบ ${x.ids.filter(i => x.answers[i]?.trim()).length}/${x.ids.length} ข้อ · ${dur(x.used)}${x.reason === 'time' ? ' · หมดเวลา' : ''}</small></summary>${x.ids.map((i, k) => `<p><b>${k + 1}. ${name(i, x.titles[i])}</b></p>${ans(x.answers[i])}`).join('')}${del(`Practice "${x.folder}" (${when(x.start)})`, [goneKey.exam(x), ...d.acts.filter(a => x.ids.includes(a.id) && a.t >= x.start && a.t <= x.start + x.limit * 60000).map(goneKey.act)])}</details>`).join('')}` : ''}
    <p class="muted">ข้อมูลล่าสุดที่นักเรียนซิงก์: ${when(d.updated)}</p>`;
  if (again) manageBox(app.querySelector('#m-box'), m, d, again);
  app.querySelectorAll('.m-rm').forEach(b => act(b, async () => { const x = drop[b.dataset.d]; if (await ask(`ลบ ${x.what} ของ "${m.name}"? กู้คืนไม่ได้`, { ok: '🗑 ลบ', danger: true })) { await forgetFor(m.uid, x.keys); toast('ลบแล้ว ✓'); again(); } }));
  app.querySelectorAll('details.work').forEach(x => x.addEventListener('toggle', () => x.querySelectorAll('.ans').forEach(renderMath), { once: true }));
}

// ---------- 🛡️ แอดมิน ----------
export function adminPage(app, uid) {
  if (gate(app, '🛡️ จัดการผู้ใช้')) return;
  if (viewRole() !== 'admin') { app.innerHTML = '<h1>🛡️ จัดการผู้ใช้</h1><p class="card">หน้านี้สำหรับแอดมินเท่านั้น</p>'; return; }
  let dead = false;
  if (uid) {
    const back = '<a href="#/admin" class="back">← ผู้ใช้ทั้งหมด</a>'; app.innerHTML = back + loading;
    const load = () => Promise.all([getUser(uid), studentData(uid)]).then(([u, d]) => { if (!dead) studentView(app, back, u, d, me.main && uid !== me.user.uid ? load : null); }).catch(e => { console.error(e); if (!dead) app.innerHTML = back + oops(e); });
    load();
    return () => { dead = true; };
  }
  app.innerHTML = `<a href="#/account" class="back">← บัญชีของฉัน</a><h1>🛡️ จัดการผู้ใช้</h1>
    ${me.noMain ? '<div class="card one-card"><div><b>ยังไม่มีแอดมินหลัก</b><p class="muted">แอดมินหลักมีได้คนเดียว เป็นคนเดียวที่แต่งตั้งหรือถอดแอดมิน และลบประวัติของผู้ใช้ได้ · กดแล้วคนอื่นแย่งหรือถอดคุณไม่ได้</p></div><button id="u-main" class="primary">🛡️ ฉันคือแอดมินหลัก</button></div>'
    : `<p class="muted">${me.main ? '🛡️ คุณคือแอดมินหลัก — กดชื่อผู้ใช้เพื่อดู แก้ชื่อ หรือลบประวัติ' : 'เปลี่ยนได้แค่นักเรียน/ครู — แต่งตั้งหรือถอดแอดมินทำได้เฉพาะแอดมินหลัก'}</p>`}
    <form id="u-find" class="card join-row"><label>ค้นหาด้วยอีเมล <small>เว้นว่าง = 200 คนล่าสุด</small><input id="u-mail" type="email" autocomplete="off"></label><button class="primary">🔍 ค้นหา</button></form><div id="u-list"></div>`;
  const $ = s => app.querySelector(s);
  const draw = async () => {
    $('#u-list').innerHTML = loading; let list;
    try { list = await listUsers($('#u-mail').value.trim().toLowerCase()); } catch (e) { if (!dead) $('#u-list').innerHTML = oops(e); return; }
    if (dead) return;
    $('#u-list').innerHTML = list.length ? `<div class="table-wrap"><table class="history"><thead><tr><th>ชื่อ</th><th>อีเมล</th><th>ประเภท</th></tr></thead><tbody>${list.map((u, k) => `<tr><td><a href="#/admin/${enc(u.uid)}">${esc(u.name)}</a></td><td>${esc(u.email)}</td><td>${u.uid === me.user.uid ? (me.main ? '🛡️ แอดมินหลัก' : ROLES[u.role]) + ' (คุณ)' : u.role === 'admin' && !me.main ? ROLES.admin : `<select data-k="${k}" aria-label="ประเภทของ ${esc(u.name)}">${Object.entries(ROLES).filter(([r]) => r !== 'admin' || me.main).map(([r, t]) => `<option value="${r}" ${r === u.role ? 'selected' : ''}>${t}</option>`).join('')}</select>`}</td></tr>`).join('')}</tbody></table></div>` : '<p class="card muted">ไม่พบผู้ใช้ — ต้องเคยเข้าสู่ระบบในเว็บนี้อย่างน้อย 1 ครั้งก่อน</p>';
    $('#u-list').querySelectorAll('select').forEach(s => s.onchange = async () => {
      const u = list[s.dataset.k], to = s.value;
      const note = { admin: '\nแอดมินเห็นอีเมลทุกคน และเปลี่ยนนักเรียนเป็นครูได้ (แต่ถอดแอดมินคนอื่นหรือแอดมินหลักไม่ได้)', teacher: '\nครูสร้างห้อง และดูผลของนักเรียนที่เข้าห้องตัวเองได้', student: '' }[to];
      if (!(await ask(`เปลี่ยน ${u.name} (${u.email}) เป็น ${ROLES[to]}?${note}`, { ok: 'เปลี่ยน', danger: to === 'admin' }))) { s.value = u.role; return; }
      s.disabled = true;
      try { await setRole(u.uid, to); u.role = to; toast('เปลี่ยนแล้ว ✓ มีผลเมื่อผู้ใช้เปิดเว็บใหม่'); } catch (e) { s.value = u.role; toast(explain(e), 'err'); }
      s.disabled = false;
    });
  };
  $('#u-find').onsubmit = e => { e.preventDefault(); draw(); };
  act($('#u-main'), async () => { if (await ask('ตั้งบัญชีนี้เป็นแอดมินหลัก? มีได้คนเดียว และเปลี่ยนภายหลังได้จาก Firebase เท่านั้น', { ok: '🛡️ ยืนยัน' })) { await claimMain(); toast('คุณเป็นแอดมินหลักแล้ว ✓'); } });
  draw();
  return () => { dead = true; };
}
