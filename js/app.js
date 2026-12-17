// ตัวควบคุมหลัก: แถบเมนู + เปลี่ยนหน้าตาม #ลิงก์ + รีโหลดอัตโนมัติตอนพัฒนา
import { init, loadQuestions, loadLessons, allQuestions, allLessons, topics, folders, store, isDev } from './data.js';
import { teachPage, lessonPage } from './lessons.js';
import { esc, fmt } from './util.js';
import { bumpScenes } from './scenes.js';
import { practicePage, solutionPage } from './practice.js';
import { editorPage } from './editor.js';
import { evalPage } from './evalpage.js';
import { scenesPage, builderPage } from './builder.js';
import { guidePage } from './guide.js';
import { codePage } from './code.js';
import { draftsPage } from './drafts.js';

const app = document.getElementById('app');

// ---------- แถบเมนูพับได้ (สถานะเริ่มต้นตั้งไว้ใน index.html) ----------
const mobile = () => innerWidth < 700;
document.getElementById('toggle').onclick = () => {
  const c = document.body.classList.toggle('collapsed');
  localStorage.setItem('sidebar-collapsed', c ? '1' : '0');
};
document.querySelectorAll('#sidebar nav a').forEach(a => a.addEventListener('click', () => {
  if (mobile()) document.body.classList.add('collapsed');
}));

// ---------- เปลี่ยนหน้า ----------
const has = id => id in allQuestions();
// หน้าสร้าง/แก้ไข เปิดได้ทุกที่ (รวมมือถือ) — ไม่มี server = บันทึกได้แค่แบบร่าง
const ROUTES = [
  [/^#?\/?$/,         () => homePage(),                     'home'],
  [/^#\/folders$/,    () => foldersPage(),                  'folders'],
  [/^#\/q\/(.+)$/,    id => has(id) ? practicePage(app, id) : notFound(), 'folders'],
  [/^#\/solutions$/,  () => solutionsPage(),                'solutions'],
  [/^#\/sol\/(.+)$/,  id => has(id) ? solutionPage(app, id) : notFound(), 'solutions'],
  [/^#\/add$/,        () => editorPage(app),                'solutions'],
  [/^#\/edit\/(.+)$/, id => has(id) ? editorPage(app, id) : notFound(), 'solutions'],
  [/^#\/scenes$/,     () => scenesPage(app),                'solutions'],
  [/^#\/scene\/new$/, () => builderPage(app),               'solutions'],
  [/^#\/scene\/(.+)$/, name => builderPage(app, name),      'solutions'],
  [/^#\/code\/new$/,  () => codePage(app),                  'drafts'],
  [/^#\/code\/(.+)$/, rel => codePage(app, rel),            'drafts'],
  [/^#\/teach$/,      () => teachPage(app),                 'teach'],
  [/^#\/lesson\/(.+)$/, id => id in allLessons() ? lessonPage(app, id) : notFound(), 'teach'],
  [/^#\/lesson-add$/, () => editorPage(app, null, 'lessons'), 'teach'],
  [/^#\/lesson-edit\/(.+)$/, id => id in allLessons() ? editorPage(app, id, 'lessons') : notFound(), 'teach'],
  [/^#\/eval$/,       () => evalPage(app),                  'eval'],
  [/^#\/drafts$/,     () => draftsPage(app),                'drafts'],
  [/^#\/guide$/,      () => guidePage(app),                 'guide'],
];

let cleanup = () => {};
function route({ keepScroll = false } = {}) {
  cleanup();
  const y = scrollY;
  for (const [re, page, nav] of ROUTES) {
    const m = location.hash.match(re);
    if (!m) continue;
    document.querySelectorAll('#sidebar nav a').forEach(a => a.classList.toggle('active', a.dataset.nav === nav));
    cleanup = page(m[1] && decodeURIComponent(m[1])) || (() => {});
    window.scrollTo(0, keepScroll ? y : 0);
    return;
  }
  cleanup = notFound() || (() => {});
}

function notFound(msg = 'ไม่พบหน้านี้') {
  app.innerHTML = `<h1>🛰️ ${msg}</h1><p><a href="#/">กลับหน้าแรก</a></p>`;
}

// ---------- เริ่มทำงาน ----------
app.innerHTML = '<p class="muted">กำลังโหลด...</p>';
await init();
window.addEventListener('hashchange', () => route());
route();
if (isDev()) liveReload();

// แก้ไฟล์ใน VS Code → หน้าเว็บอัปเดตเอง
function liveReload() {
  const es = new EventSource('api/events');
  es.onmessage = async ({ data: file }) => {
    if (file.startsWith('scenes/')) {
      bumpScenes();
      window.dispatchEvent(new Event('scenes-changed'));
    } else if (/^(questions|lessons)\/[^/]+\.js$/.test(file)) {
      await (file.startsWith('lessons/') ? loadLessons() : loadQuestions());
      // ไม่รีเฟรชหน้าที่กำลังพิมพ์อยู่ (ทำโจทย์ / แก้ไข)
      if (!/^#\/(q|edit|add|scene|code|lesson-add|lesson-edit)\b/.test(location.hash)) route({ keepScroll: true });
    } else if (file.endsWith('.css')) {
      document.querySelectorAll('link[rel=stylesheet][href^="style"]').forEach(l => l.href = 'style.css?v=' + Date.now());
    } else if (file.startsWith('js/') || file === 'index.html') {
      location.reload();
    }
  };
}

// ---------- หน้าแรก: หมวดหมู่ ----------
function homePage() {
  const qs = allQuestions(), nFolders = Object.keys(folders()).length;
  const nAttempts = Object.keys(qs).reduce((n, id) => n + store.attempts(id).length, 0);
  const cards = [
    ['#/folders', '📁', 'แฟ้มโจทย์', `${nFolders} แฟ้ม · ${Object.keys(qs).length} ข้อ`, 'ฝึกทำพร้อมจับเวลา พิมพ์วิธีทำได้'],
    ['#/solutions', '🎬', 'เฉลย', 'สไลด์นำเสนอทีละขั้น',
      isDev() ? 'ดูเฉลย · เพิ่ม/แก้ไขโจทย์และเฉลย' : 'พร้อมภาพเคลื่อนไหวประกอบ'],
    ['#/teach', '🧑‍🏫', 'การสอน', `${Object.keys(topics()).length} หัวข้อ · ${Object.keys(allLessons()).length} บท`,
      isDev() ? 'สไลด์เนื้อหา · เพิ่ม/แก้ไขบทเรียน' : 'เนื้อหาแบบสไลด์ทีละขั้น'],
    ['#/eval', '🕸️', 'ประเมิน', `ทำไปแล้ว ${nAttempts} ครั้ง`, 'กราฟใยแมงมุมจุดแข็ง–จุดอ่อน'],
  ];
  app.innerHTML = `
    <div class="hero">
      <h1>ทวน สอวน. ดาราศาสตร์ 🔭</h1>
      <p class="muted">เลือกหมวดที่ต้องการ${isDev() ? ' · <span class="dev-badge">โหมดนักพัฒนา</span>' : ''}</p>
    </div>
    <div class="home-grid">${cards.map(([href, ic, title, stat, desc]) => `
      <a class="home-card" href="${href}">
        <span class="home-ic">${ic}</span>
        <b>${title}</b>
        <span class="stat">${stat}</span>
        <small>${desc}</small>
      </a>`).join('')}
    </div>`;
}

// ---------- รายการแบบจัดตามแฟ้ม (ใช้ทั้งแฟ้มโจทย์และเฉลย) ----------
function folderList(title, intro, linkFor, extraFor, { toolbar = '', actionFor = () => '' } = {}) {
  const fs = folders();
  app.innerHTML = `<div class="page-head"><h1>${title}</h1>${toolbar}</div><p class="muted">${intro}</p>` + (Object.keys(fs).length
    ? Object.entries(fs).map(([folder, items]) => `
      <details class="folder" open>
        <summary>📁 ${esc(folder)} <small>${items.length} ข้อ</small></summary>
        <ul class="qlist">${items.map(([id, q]) => `
          <li><a href="${linkFor(id)}"><span>${q.images?.length ? '🖼️ ' : ''}${esc(q.title)}</span><small>${extraFor(id, q)}</small></a>${actionFor(id)}</li>`).join('')}
        </ul>
      </details>`).join('')
    : `<p class="card">ยังไม่มีโจทย์ ${isDev() ? '— <a href="#/add">เพิ่มโจทย์แรก</a>' : ''}</p>`);
}

function foldersPage() {
  folderList('📁 แฟ้มโจทย์', 'กดเลือกข้อเพื่อเริ่มทำ เวลาจะเริ่มจับทันที',
    id => `#/q/${encodeURIComponent(id)}`,
    id => {
      const at = store.attempts(id), last = at.at(-1);
      return at.length ? `ทำแล้ว ${at.length} ครั้ง · ล่าสุด ${fmt(last.seconds)}` : 'ยังไม่ทำ';
    });
}

// เฉลย + เพิ่ม/แก้ไขโจทย์ (ปุ่มแก้ไขขึ้นเฉพาะโหมดนักพัฒนา)
function solutionsPage() {
  const dev = isDev();
  folderList('🎬 เฉลย', 'ดูวิธีทำทีละขั้นได้ทันที โดยไม่ต้องทำโจทย์ก่อน'
      + (dev ? ' · กด ✏️ เพื่อแก้ไขโจทย์และเฉลย' : ''),
    id => `#/sol/${encodeURIComponent(id)}`,
    (id, q) => `${q.steps?.length || 0} สไลด์`,
    dev ? {
      toolbar: '<span class="row-btns"><a href="#/scenes" class="btn">🎨 ฉากภาพเคลื่อนไหว</a><a href="#/add" class="btn primary">＋ เพิ่มโจทย์</a></span>',
      actionFor: id => `<a href="#/edit/${encodeURIComponent(id)}" class="btn edit" title="แก้ไขโจทย์และเฉลย">✏️</a>`,
    } : {});
}
