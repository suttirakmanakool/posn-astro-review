// 🧑‍🏫 การสอน: บทเรียนแบบสไลด์ แบ่งตามหัวข้อ (ไฟล์อยู่ใน lessons/<ชื่อ>.js)
// รูปแบบไฟล์เหมือนโจทย์: { topic, title, intro, images, steps: [{ text, math, image, scene, params }] }
import { allLessons, topics, isDev } from './data.js';
import { canSaveL, refreshLessons } from './cloud.js';
import { esc, renderMath } from './util.js';
import { slideshow } from './practice.js';

const seenKey = id => 'lesson-seen:' + id;

// ---------- รายการบทเรียนตามหัวข้อ ----------
export function teachPage(app) {
  const dev = isDev() || !!canSaveL(), groups = topics();
  refreshLessons(); // มีบทเรียนใหม่จากครูคนอื่น → หน้านี้วาดใหม่เอง
  app.innerHTML = `
    <div class="page-head"><h1>🧑‍🏫 การสอน</h1>
      ${dev ? `<span class="row-btns">${isDev() ? '<a href="#/scenes" class="btn">📽 Presentation</a>' : ''}<a href="#/lesson-add" class="btn primary">＋ เพิ่มสไลด์การสอน</a></span>` : ''}</div>
    <p class="muted">เนื้อหาแบบสไลด์ทีละขั้น แบ่งตามหัวข้อ${dev ? ' · กด ✏️ เพื่อแก้ไข · ใส่เลขนำหน้าชื่อบท (1. 2. 3.) เพื่อเรียงลำดับ' : ''}</p>
    ${Object.keys(groups).length ? Object.entries(groups).map(([topic, items]) => `
      <details class="folder" open>
        <summary>📚 ${esc(topic)} <small>${items.length} บท</small></summary>
        <ul class="qlist">${items.map(([id, l]) => `
          <li><a href="#/lesson/${encodeURIComponent(id)}"><span>${localStorage.getItem(seenKey(id)) ? '✅ ' : ''}${esc(l.title)}</span>
            <small>${l.steps?.length || 0} สไลด์</small></a>
            ${canSaveL(id) ? `<a href="#/lesson-edit/${encodeURIComponent(id)}" class="btn edit" title="แก้ไขบทเรียน">✏️</a>` : ''}</li>`).join('')}
        </ul>
      </details>`).join('')
    : `<p class="card">ยังไม่มีบทเรียน ${dev ? '— <a href="#/lesson-add">เพิ่มบทเรียนแรก</a>' : ''}</p>`}`;
}

// ---------- หน้าเรียน 1 บท ----------
export function lessonPage(app, id) {
  const l = allLessons()[id];
  const list = topics()[l.topic || 'ทั่วไป'] || [];
  const k = list.findIndex(([x]) => x === id), prev = list[k - 1], next = list[k + 1];
  const link = (item, dir) => item
    ? `<a class="btn" href="#/lesson/${encodeURIComponent(item[0])}">${dir < 0 ? '← ' : ''}${esc(item[1].title)}${dir > 0 ? ' →' : ''}</a>` : '<span></span>';

  app.innerHTML = `
    <a href="#/teach" class="back">← การสอนทั้งหมด</a>
    <p class="crumb">📚 ${esc(l.topic || 'ทั่วไป')} · บทที่ ${k + 1} / ${list.length}</p>
    <div class="page-head"><h1>${esc(l.title)}</h1>
      ${canSaveL(id) ? `<a class="btn" href="#/lesson-edit/${encodeURIComponent(id)}">✏️ แก้ไขบทเรียน</a>` : ''}</div>
    ${l.intro || l.images?.length ? `<div class="card question">${l.intro ? `<div class="q-text">${esc(l.intro)}</div>` : ''}${
      (l.images || []).length ? `<div class="q-images">${l.images.map(src => `<a href="${esc(src)}" target="_blank"><img src="${esc(src)}" alt="" loading="lazy"></a>`).join('')}</div>` : ''}</div>` : ''}
    <div id="slides"></div>
    <div class="lesson-nav">${link(prev, -1)}${link(next, 1)}</div>`;
  renderMath(app.querySelector('.question') || app);
  localStorage.setItem(seenKey(id), '1');
  return slideshow(app.querySelector('#slides'), l);
}
