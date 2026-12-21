// ตัวควบคุมหลัก: แถบเมนู + เปลี่ยนหน้าตาม #ลิงก์ + รีโหลดอัตโนมัติตอนพัฒนา
import { init, hasServer, setRights, loadQuestions, loadLessons, loadDecks, reloadBank, allQuestions, allLessons, allDecks, topics, stdFolders, myFolders, hasSolution, store, isDev } from './data.js';
import { teachPage, lessonPage } from './lessons.js';
import { bumpScenes } from './scenes.js';
import { practicePage, solutionPage } from './practice.js';
import { editorPage } from './editor.js';
import { evalPage } from './evalpage.js';
import { scenesPage, builderPage, deckPage } from './builder.js';
import { examPage, examResultPage, examLocked, lockedPage, watchExam } from './exam.js';
import { goalPage, notesPage, noteEditPage, progressPage, onePage } from './goal.js';
import { me, startCloud, viewRole, setView, isStaff, unread, ROLES } from './cloud.js';
import { gatePage, accountPage, classroomPage, joinPage, roomPage, adminPage } from './classroom.js';
import { testPage } from './test.js';
import { bugsPage } from './bugs.js';
import { chancePage } from './chance.js';
import { questionsHub, bankPage, foldersPage, folderEditPage } from './bank.js';
import { guidePage } from './guide.js';
import { codePage } from './code.js';
import { draftsPage } from './drafts.js';
import { ask } from './util.js';
import './live.js';
import { skyPage } from './sky.js';
import { countdown } from './examdays.js';

const app = document.getElementById('app');

// ---------- แถบเมนูพับได้ (สถานะเริ่มต้นตั้งไว้ใน index.html) ----------
const mobile = () => innerWidth <= 700;
// มือถือ: พับ = ซ่อนทั้งแถบ เปิดด้วย ☰ ที่แถบบน (ไม่จำสถานะ เปิดเว็บมาเจอเนื้อหาเสมอ) · จอใหญ่: พับเหลือแต่ไอคอน
const flip = () => {
  const c = document.body.classList.toggle('collapsed');
  if (!mobile()) localStorage.setItem('sidebar-collapsed', c ? '1' : '0');
};
document.getElementById('toggle').onclick = flip; document.querySelector('.menu-btn').onclick = () => { flip(); document.getElementById('toggle').focus(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && mobile() && !document.body.classList.contains('collapsed')) flip(); });
document.querySelectorAll('#sidebar nav a').forEach(a => a.addEventListener('click', () => {
  if (mobile()) document.body.classList.add('collapsed');
}));

// ---------- เปลี่ยนหน้า ----------
const has = id => id in allQuestions();
// หน้าสร้าง/แก้ไข เปิดได้ทุกที่ (รวมมือถือ) — ไม่มี server = บันทึกได้แค่แบบร่าง
const ROUTES = [
  [/^#?\/?$/,         () => homePage(),                     'home'],
  [/^#\/sky$/,        () => skyPage(app),                   'home'],
  [/^#\/goal$/,       () => goalPage(app),                  'goal'],
  [/^#\/goal\/notes$/, () => notesPage(app),              'goal'],
  [/^#\/goal\/progress$/, () => progressPage(app),        'goal'],
  [/^#\/goal\/note\/(.+)$/, id => noteEditPage(app, id),  'goal'],
  [/^#\/one$/,        () => onePage(app),                   'goal'],
  [/^#\/one\/(.+)$/,  id => has(id) ? practicePage(app, id, { easy: true }) : notFound(), 'goal'],
  [/^#\/folders$/,    () => foldersPage(app),               'folders'],
  [/^#\/folders\/mine$/, () => foldersPage(app, true),      'folders'],
  [/^#\/folder\/(.+)$/, name => folderEditPage(app, name), 'folders'],
  [/^#\/exam\/(.+)$/, name => examPage(app, name),         'folders'],
  [/^#\/exam-result\/(.+)$/, p => examResultPage(app, p), 'folders'],
  [/^#\/questions$/,  () => questionsHub(app),              'questions'],
  [/^#\/bank$/,       () => bankPage(app),                  'questions', 'bank'],
  [/^#\/q\/(.+)$/,    id => has(id) ? practicePage(app, id) : notFound(), 'folders'],
  [/^#\/solutions$/,  () => bankPage(app),                  'questions', 'bank'], // ลิงก์เก่า
  [/^#\/sol\/(.+)$/,  id => has(id) ? solutionPage(app, id) : notFound(), 'questions', 'bank'],
  [/^#\/add$/,        () => editorPage(app),                'questions', 'add'],
  [/^#\/edit\/(.+)$/, id => has(id) ? editorPage(app, id) : notFound(), 'questions', 'bank'],
  [/^#\/scenes$/,     () => scenesPage(app),                'questions'],
  [/^#\/deck\/(.+)$/, name => name in allDecks() ? deckPage(app, name) : notFound(), 'questions'],
  [/^#\/deck-edit\/(.+)$/, name => name in allDecks() ? builderPage(app, name, true) : notFound(), 'questions'],
  [/^#\/scene\/new$/, () => builderPage(app),               'questions'],
  [/^#\/scene\/(.+)$/, name => builderPage(app, name),      'questions'],
  [/^#\/code\/new$/,  () => builderPage(app, '', false, true), 'drafts'], // presentation ใหม่ เริ่มที่โหมดโค้ด
  [/^#\/code\/(.+)$/, rel => codePage(app, rel),            'drafts'],
  [/^#\/teach$/,      () => teachPage(app),                 'teach'],
  [/^#\/lesson\/(.+)$/, id => id in allLessons() ? lessonPage(app, id) : notFound(), 'teach'],
  [/^#\/lesson-add$/, () => editorPage(app, null, 'lessons'), 'teach'],
  [/^#\/lesson-edit\/(.+)$/, id => id in allLessons() ? editorPage(app, id, 'lessons') : notFound(), 'teach'],
  [/^#\/classroom$/,  () => classroomPage(app),             'classroom'],
  [/^#\/classroom\/(.+)$/, p => roomPage(app, p),        'classroom'],
  [/^#\/test\/(.+)$/, p => testPage(app, p),          'classroom'],
  [/^#\/join\/(.+)$/, code => joinPage(app, code),      'classroom'],
  [/^#\/account$/,    () => accountPage(app),               'account'],
  [/^#\/admin$/,      () => adminPage(app),                 'account'],
  [/^#\/admin\/(.+)$/, uid => adminPage(app, uid),          'account'],
  [/^#\/bugs$/,       () => bugsPage(app),                  'bugs'],
  [/^#\/eval$/,       () => evalPage(app),                  'eval'],
  [/^#\/eval\/(.+)$/, key => evalPage(app, key),           'eval'],
  [/^#\/chance$/,     () => chancePage(app),                'eval'],
  [/^#\/drafts$/,     () => draftsPage(app),                'drafts'],
  [/^#\/guide$/,      () => guidePage(app),                 'guide'],
];

// หน้าสร้าง/แก้ไข: นักเรียนเปิดไม่ได้ (ลิงก์ไปหน้าเหล่านี้ซ่อนใน style.css ส่วน body.student)
const STAFF_ONLY = /^#\/(add|edit|scenes|scene|deck|deck-edit|code|lesson-add|lesson-edit|drafts|guide)(\/|$)/;
let cleanup = () => {}, shown = '', missing = '';
const state = () => [me.user?.uid, me.local, viewRole(), !!me.guest, !me.user && me.busy, !me.role && me.error].join('|');
function route({ keepScroll = false } = {}) {
  cleanup(); cleanup = () => {};
  const y = scrollY; shown = state();
  setRights(isStaff(), me.role === 'admin' || me.local);
  document.body.classList.toggle('student', !isStaff());
  const gated = gatePage(app); document.body.classList.toggle('gated', gated); viewBar();
  if (gated) return;
  if (!isStaff() && STAFF_ONLY.test(location.hash)) { app.innerHTML = '<h1>🔒 สำหรับครู</h1><p class="card">บัญชีนักเรียนสร้างหรือแก้ไขเนื้อหาไม่ได้<br><br><a class="btn primary" href="#/">← กลับหน้าแรก</a></p>'; return; }
  if (examLocked(location.hash)) { cleanup = () => {}; lockedPage(app); window.scrollTo(0, 0); return; }
  for (const [re, page, nav, sub] of ROUTES) {
    const m = location.hash.match(re);
    if (!m) continue;
    document.querySelectorAll('#sidebar nav a').forEach(a => a.classList.toggle('active', a.dataset.nav ? a.dataset.nav === nav : a.dataset.sub === sub));
    document.querySelectorAll('#sidebar .sub').forEach(d => { d.hidden = d.dataset.of !== nav; });
    cleanup = page(m[1] && decodeURIComponent(m[1])) || (() => {});
    window.scrollTo(0, keepScroll ? y : 0);
    return;
  }
  cleanup = notFound() || (() => {});
}

// แอดมิน: สลับดูเว็บแบบครู/นักเรียน (เปลี่ยนแค่หน้าจอ บัญชียังเป็นแอดมิน)
function viewBar() {
  const bar = document.getElementById('view-bar'), v = viewRole();
  bar.hidden = me.role !== 'admin' || document.body.classList.contains('gated'); if (bar.hidden) return;
  bar.className = v === 'admin' ? '' : 'other';
  bar.innerHTML = `<span>👁 มุมมอง</span><span class="seg" role="group" aria-label="สลับมุมมอง">${Object.entries(ROLES).reverse().map(([r, t]) => `<button data-v="${r}" class="${r === v ? 'on' : ''}" aria-pressed="${r === v}">${t}</button>`).join('')}</span>`;
  bar.querySelectorAll('button').forEach(b => b.onclick = async () => {
    if (b.dataset.v === viewRole()) return;
    if (/^#\/(q|one|exam|test|edit|add|scene|code|deck-edit|lesson-add|lesson-edit)\//.test(location.hash + '/') && !(await ask('สลับมุมมอง? งานในหน้านี้ที่ยังไม่บันทึกจะหาย', { ok: 'สลับ' }))) return;
    setView(b.dataset.v);
  });
}

function notFound(msg = 'ไม่พบหน้านี้') {
  missing = location.hash;
  app.innerHTML = `<h1>🛰️ ${msg}</h1><p><a href="#/">กลับหน้าแรก</a></p>`;
}

// ---------- เริ่มทำงาน ----------
app.innerHTML = '<p class="muted">กำลังโหลด...</p>';
await init();
await startCloud(hasServer());
window.addEventListener('hashchange', () => route());
route();
watchExam();
// เข้า/ออกจากระบบ หรือผลจากเครื่องอื่นเข้ามา → วาดหน้าที่แสดงข้อมูลนั้นใหม่ (ไม่แตะหน้าที่กำลังทำโจทย์อยู่)
function label() {
  const t = document.querySelector('[data-nav=account]'), name = me.user ? me.name || 'บัญชีของฉัน' : 'เข้าสู่ระบบ';
  t.querySelector('.tx').textContent = name; t.title = name;
  document.querySelector('[data-nav=classroom]').classList.toggle('dot', me.rooms.some(unread));
  document.querySelector('[data-nav=bugs]').classList.toggle('dot', me.role === 'admin' && me.bugs > 0);
  document.querySelector('.menu-btn').classList.toggle('dot', !!document.querySelector('#sidebar .dot'));
}
const redraw = re => () => {
  label();
  if (state() !== shown) route();
  else if (re.test(location.hash) && !document.body.classList.contains('gated')) route({ keepScroll: true });
};
window.addEventListener('cloud-user', redraw(/^#\/(account|admin|classroom|join|eval|bugs|chance)\b/));
window.addEventListener('cloud-data', redraw(/^(#\/?)?$|^#\/(goal|goal\/progress|eval|eval\/.+|folders|folders\/mine)$/));
window.addEventListener('cloud-questions', () => { if (missing === location.hash || /^#\/(questions|bank|solutions)$/.test(location.hash)) { missing = ''; route({ keepScroll: true }); } }); // โจทย์จากคลาวด์มาถึงทีหลัง
window.addEventListener('cloud-lessons', () => { if (missing === location.hash || location.hash === '#/teach') { missing = ''; route({ keepScroll: true }); } }); // บทเรียนจากคลาวด์มาถึงทีหลัง
window.addEventListener('cloud-rooms', redraw(/^(#\/?)?$|^#\/classroom$/));
label();
if (hasServer()) liveReload();

// แก้ไฟล์ใน VS Code → หน้าเว็บอัปเดตเอง
function liveReload() {
  // หน้าที่กำลังพิมพ์/แก้อยู่ ไม่รีเฟรชทับ
  const busy = () => /^#\/(q|one|exam|test|edit|add|scene|code|deck-edit|lesson-add|lesson-edit|goal\/note)\b/.test(location.hash);
  const es = new EventSource('api/events'); let seen = false;
  // หลุดจาก server แล้วต่อใหม่ (ปิดเปิด server / คอมหลับ) → ไฟล์อาจถูกลบหรือเพิ่มไประหว่างนั้น โหลดรายการใหม่ทั้งหมด
  es.onopen = async () => {
    if (!seen) { seen = true; return; }
    bumpScenes(); await Promise.all([loadQuestions(), loadLessons(), loadDecks()]);
    window.dispatchEvent(new Event('scenes-changed')); window.dispatchEvent(new Event('decks-changed'));
    if (!busy()) route({ keepScroll: true });
  };
  es.onmessage = async ({ data: file }) => {
    if (file.startsWith('scenes/')) {
      bumpScenes();
      window.dispatchEvent(new Event('scenes-changed'));
      if (location.hash === '#/scenes') route({ keepScroll: true });
    } else if (/^(questions|lessons)\/[^/]+\.js$/.test(file)) {
      await (file.startsWith('lessons/') ? loadLessons() : loadQuestions());
      if (!busy()) route({ keepScroll: true });
    } else if (file === 'questions/folders.json') {
      if (await reloadBank() && /^#\/(folders|bank|solutions|questions)?$/.test(location.hash)) route({ keepScroll: true });
    } else if (/^decks\/[^/]+\.js$/.test(file)) {
      await loadDecks(); window.dispatchEvent(new Event('decks-changed'));
      if (/^#\/(scenes$|deck\/)/.test(location.hash)) route({ keepScroll: true });
    } else if (file.endsWith('.css')) {
      document.querySelectorAll('link[rel=stylesheet][href^="style"]').forEach(l => l.href = 'style.css?v=' + Date.now());
    } else if (file.startsWith('js/') || file === 'index.html') {
      location.reload();
    }
  };
}

// ---------- หน้าแรก: หมวดหมู่ ----------
function homePage() {
  const qs = allQuestions(), nQ = Object.keys(qs).length, nSol = Object.values(qs).filter(hasSolution).length;
  const nAttempts = Object.keys(qs).reduce((n, id) => n + store.attempts(id).length, 0);
  const days = store.days(), today = days.get(new Date().toLocaleDateString('sv'))?.size;
  const cards = [
    ['#/goal', '🎯', 'Goal', today ? `วันนี้ทำแล้ว ${today} ข้อ 🎉` : 'วันนี้ขอแค่ข้อเดียว', 'โน้ต เป้าหมาย ปฏิทิน และดูว่ามาไกลแค่ไหน'],
    ['#/folders', '📁', 'แฟ้มโจทย์', `มาตรฐาน ${stdFolders().length} · ของฉัน ${myFolders().length}`, 'ฝึกทำพร้อมจับเวลา พิมพ์วิธีทำได้'],
    ['#/questions', '❓', 'โจทย์', `${nQ} ข้อ · มีเฉลย ${nSol}`,
      'เพิ่มโจทย์ · คลังโจทย์ ค้นหาด้วยแท็ก ดูเฉลยเป็นสไลด์'],
    ['#/teach', '🧑‍🏫', 'การสอน', `${Object.keys(topics()).length} หัวข้อ · ${Object.keys(allLessons()).length} บท`,
      isDev() ? 'สไลด์เนื้อหา · เพิ่ม/แก้ไขบทเรียน' : 'เนื้อหาแบบสไลด์ทีละขั้น'],
    ['#/classroom', '🏫', 'ห้องเรียนของฉัน', me.rooms.some(unread) ? `🔔 มีของใหม่ ${me.rooms.filter(unread).length} ห้อง` : me.rooms.length ? `เรียนอยู่ ${me.rooms.length} ห้อง` : isStaff() ? 'สร้างห้อง ดูผลนักเรียน' : 'เข้าห้องด้วยรหัสจากครู', 'ประกาศและ Test จากครู'],
    ['#/eval', '🕸️', 'ประเมิน', `ทำไปแล้ว ${nAttempts} ครั้ง`, 'กราฟใยแมงมุมจุดแข็ง–จุดอ่อน'],
  ];
  app.innerHTML = `
    <div class="hero">
      <a class="btn gaze-btn" href="#/sky" title="ลากเลื่อนท้องฟ้าเอง ชี้หรือแตะเพื่อดูชื่อกลุ่มดาว">✨ โหมดดูดาว</a>
      <h1>ทวน สอวน. ดาราศาสตร์ 🔭</h1>
      <p class="muted">เลือกหมวดที่ต้องการ${isDev() ? ' · <span class="dev-badge">โหมดนักพัฒนา</span>' : ''}</p>
    </div>
    <div id="countdown"></div>
    <div class="home-grid">${cards.map(([href, ic, title, stat, desc]) => `
      <a class="home-card" href="${href}">
        <span class="home-ic">${ic}</span>
        <b>${title}</b>
        <span class="stat">${stat}</span>
        <small>${desc}</small>
      </a>`).join('')}
    </div>`;
  return countdown(app.querySelector('#countdown'));
}
