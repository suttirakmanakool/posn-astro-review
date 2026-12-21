// หน้าเพิ่ม/แก้ไขโจทย์+เฉลย และบทเรียน (ใช้ได้ตอนรัน server.js)
// กดบันทึก → server เขียนไฟล์ questions/<ชื่อไฟล์>.js (หรือ lessons/...) และรูปลง <โฟลเดอร์>/images/ ให้เลย
import { allQuestions, stdFolders, updateBank, loadQuestions, allLessons, topics, loadLessons, allDecks, api, isDev, cloudL } from './data.js';
import { folderPicker, tagInput, editFolder, canEdit } from './bank.js';
import { me, explain, canSaveQ, saveQuestion, removeQuestion, canSaveL, saveLesson, removeLesson, uploadCloudImage, addStd } from './cloud.js';
import { draftBar, draftKey, takeOpenDraft, drafts } from './drafts.js';

// ข้อความ/ที่อยู่ ที่ต่างกันระหว่าง "โจทย์" กับ "บทเรียน"
const KINDS = {
  questions: {
    all: allQuestions, reload: loadQuestions, bodyKey: 'question', bank: true, // แฟ้มเก็บแยก (questions/folders.json)
    list: '#/bank', listName: 'คลังโจทย์', view: '#/sol/', edit: '#/edit/', noun: 'โจทย์',
    titleLabel: 'ชื่อโจทย์', titlePh: 'เช่น คาบของดาวเคราะห์น้อย',
    bodyLabel: 'โจทย์ (ข้อความ)', bodyHint: 'ใส่สมการใน $...$ ได้ · ถ้ามีรูปโจทย์แล้วจะเว้นว่างก็ได้', imgLabel: 'รูปโจทย์',
    stepsTitle: '🎬 เฉลย', idPh: 'เช่น 2566-r1-q5', bodyRequired: true,
  },
  lessons: {
    all: allLessons, groups: topics, reload: loadLessons, groupKey: 'topic', bodyKey: 'intro',
    list: '#/teach', listName: 'การสอนทั้งหมด', view: '#/lesson/', edit: '#/lesson-edit/', noun: 'บทเรียน',
    groupLabel: 'หัวข้อ', groupPh: 'เช่น กลศาสตร์ท้องฟ้า', titleLabel: 'ชื่อบทเรียน', titlePh: 'เช่น 1. กฎของเคปเลอร์ (ใส่เลขนำหน้าเพื่อเรียงลำดับ)',
    bodyLabel: 'บทนำ / จุดประสงค์', bodyHint: 'ไม่บังคับ · ขึ้นเหนือสไลด์ · ใส่สมการใน $...$ ได้', imgLabel: 'รูปประกอบบทนำ',
    stepsTitle: '🧑‍🏫 สไลด์การสอน', idPh: 'เช่น kepler-laws', bodyRequired: false,
  },
};
import { esc, tex, toast, ask } from './util.js';
import { sceneList } from './scenes.js';
import { slideshow } from './practice.js';
import { isBuilderCode } from './blocks.js';

const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

// รับได้ทั้ง {"a":4} และ { a: 4 }
function parseParams(s) {
  if (!s.trim()) return undefined;
  return JSON.parse(s.replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":').replace(/'/g, '"'));
}
const paramsText = p => (p ? JSON.stringify(p).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ') : '');
const rand = () => Math.random().toString(36).slice(2, 6);
function suggestId(title) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const d = new Date(), ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return slug || `q-${ymd}-${rand()}`;
}

// ย่อรูปใหญ่ให้ไม่เกิน 1600px (รูปถ่ายจากแท็บเล็ต/มือถือมักใหญ่มาก) แล้วอัปโหลด
export async function uploadImage(file, prefix, dir = 'questions') {
  if (!file.type.startsWith('image/')) throw new Error('รองรับเฉพาะไฟล์รูป');
  let blob = file, ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
  if (ext !== 'gif') {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (scale < 1 || file.size > 1.5e6) {
      const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) });
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(bmp, 0, 0, c.width, c.height);
      blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88));
      ext = 'jpg';
    }
  }
  if (!['png', 'jpg', 'webp', 'gif'].includes(ext)) throw new Error('รองรับเฉพาะ png, jpg, webp, gif');
  const name = `${prefix}-${Date.now().toString(36)}${rand()}.${ext}`;
  return (await api(`upload?kind=${dir}&name=` + encodeURIComponent(name), { method: 'POST', body: blob })).path;
}

// ปุ่มเลือกรูป + ลากมาวาง → เรียก onFiles(files)
function dropZone(el, onFiles) {
  const input = el.querySelector('input[type=file]');
  el.querySelector('.pick').onclick = () => input.click();
  input.onchange = () => { onFiles([...input.files]); input.value = ''; };
  el.ondragover = e => { e.preventDefault(); el.classList.add('over'); };
  el.ondragleave = () => el.classList.remove('over');
  el.ondrop = e => { e.preventDefault(); el.classList.remove('over'); onFiles([...e.dataTransfer.files]); };
}

export function editorPage(app, id, kind = 'questions') {
  let stop = () => {};
  const start = init => { stop(); stop = editorInner(app, id, kind, init, start) || (() => {}); };
  const opened = takeOpenDraft(kind);
  start(opened ? { key: opened.key, ...opened.d.data, fileId: opened.d.data.fileId || (id ? '' : opened.d.id || '') } : null); // ไฟล์เดิมถูกลบไปแล้ว → ใช้ชื่อเดิม
  return () => stop();
}

// init = ข้อมูลจากแบบร่าง (ถ้ามี) · restart(init) = วาดหน้าใหม่ด้วยแบบร่าง
function editorInner(app, id, kind, init, restart) {
  const K = KINDS[kind];
  const src = id ? K.all()[id] : null;
  // โจทย์: บันทึกขึ้นเว็บ (cloud) ทุกคนเห็นทันที หรือลงไฟล์ในคอมที่รัน server (file) · บทเรียน: ลงไฟล์เท่านั้น
  const canSave = kind === 'questions' ? canSaveQ : canSaveL;
  let dest = canSave(id);
  // เปิดหน้านี้ก่อนต่อฐานข้อมูลเสร็จ → พอต่อได้แล้ววาดใหม่พร้อมปุ่มบันทึก (สิ่งที่พิมพ์ไว้ยังอยู่)
  const wakeUp = data => { const first = dest, on = () => { if (canSave(id) !== first && (!first || (!id && !data()?.images?.length))) { off(); restart(data()); } }, off = () => window.removeEventListener('cloud-user', on); window.addEventListener('cloud-user', on); return off; };
  const dev = !!dest, pickDest = !id && dest === 'cloud' && isDev();
  if (id && !dest && (kind === 'questions' || !isDev())) {
    app.innerHTML = `<a href="${K.list}" class="back">← ${K.listName}</a><h1>✏️ ${esc(src.title)}</h1><p class="card">${me.online ? `แก้ได้เฉพาะครูที่สร้าง${K.noun}นี้ หรือแอดมิน${kind === 'lessons' && !cloudL(id) ? ' (บทเรียนนี้เป็นไฟล์ในโปรเจกต์ แอดมินแก้ได้)' : ''}` : 'ต้องต่ออินเทอร์เน็ตก่อนจึงแก้ได้'}<br><br><a class="btn" href="${K.view}${encodeURIComponent(id)}">🎬 ${kind === 'lessons' ? 'ดูบทเรียน' : 'ดูเฉลย'}</a></p>`;
    return wakeUp(() => init);
  }

  // ไฟล์ที่เขียนฉากเป็นฟังก์ชันไว้ในไฟล์ → แก้เป็นโค้ดในเว็บ (ฟอร์มนี้แสดงโค้ดฟังก์ชันไม่ได้)
  if (src?.steps?.some(s => typeof s.scene === 'function')) {
    app.innerHTML = `<a href="${K.list}" class="back">← ${K.listName}</a><h1>✏️ ${esc(src.title)}</h1>
      <p class="card">${K.noun}นี้มีโค้ดฉากเขียนไว้ในไฟล์โดยตรง จึงแก้เป็นโค้ด
      <br><br><a class="btn primary" href="#/code/${kind}/${esc(id)}.js">🧩 แก้โค้ด ${kind}/${esc(id)}.js ในเว็บ</a></p>`;
    return;
  }

  const q = init ? { ...(K.bank ? { tags: init.tags } : { [K.groupKey]: init.group }), title: init.title, [K.bodyKey]: init.body, images: init.images, steps: init.steps }
    : src ? JSON.parse(JSON.stringify(src)) : { title: '', images: [], steps: [] };
  let images = [...(q.images || [])];
  // สไลด์ที่มาจาก presentation เดียวกัน (deck) ที่ใส่พร้อมกัน = กลุ่มเดียวกัน (g)
  let gid = 0;
  const slide = (s = {}) => ({ text: s.text || '', math: s.math || '', image: s.image || '', scene: s.scene || '', params: typeof s.params === 'string' ? s.params : paramsText(s.params), deck: s.deck || '' });
  let steps = (q.steps || []).map(slide);
  steps.forEach((s, k) => {
    if (!s.deck) return;
    const p = steps[k - 1], same = p?.deck === s.deck && !steps.slice(0, k).some(x => x.g === p.g && x.scene === s.scene);
    s.g = same ? p.g : ++gid;
  });
  let scenes = [];

  app.innerHTML = `
    <a href="${K.list}" class="back">← ${K.listName}</a>
    ${id ? `<a href="${K.view}${encodeURIComponent(id)}" class="back" style="margin-left:16px">🎬 ดูสไลด์${K.noun}นี้</a>` : ''}
    <div class="page-head"><h1>${id ? `✏️ แก้ไข${K.noun}` : `✏️ เพิ่ม${K.noun}ใหม่`}</h1>
      ${id && dest === 'file' ? `<a class="btn" href="#/code/${kind}/${encodeURIComponent(id)}.js" title="แก้ไฟล์นี้เป็นโค้ดในเว็บ">🧩 แก้เป็นโค้ด</a>` : ''}</div>
    <div id="draft-box"></div>
    ${pickDest ? '<div class="row-btns add-row" style="margin-bottom:12px"><span class="muted">บันทึกไปที่</span><span class="seg" id="f-dest" role="group" aria-label="บันทึกไปที่"><button type="button" data-d="cloud" class="on">☁️ ขึ้นเว็บทันที</button><button type="button" data-d="file">💾 ไฟล์ในคอม</button></span></div>' : ''}
    ${dest === 'cloud' ? '<p class="muted">☁️ บันทึกแล้วทุกคนเห็นทันที ไม่ต้องผ่านแอดมิน</p>' : dev ? '' : `<p class="card draft-note">📱 ${kind === 'questions' ? 'ตอนนี้ยังต่อฐานข้อมูลไม่ได้' : 'ตอนนี้ไม่ได้ต่อกับคอม (ไม่ได้รัน server.js)'} — กรอกและดูตัวอย่างสไลด์ได้ แต่<b>บันทึกลงไฟล์และอัปโหลดรูปไม่ได้</b>
      · กด <b>📝 บันทึกแบบร่าง</b> เก็บไว้ แล้วไปเปิดบนคอมเพื่อบันทึกลงไฟล์ (ย้ายเครื่องด้วย 📤 ส่งออก ในหน้า 📝 แบบร่าง)</p>`}

    <div class="card form">
      <div class="two">
        ${K.bank ? '<div><div class="lbl">แฟ้ม</div><div id="f-folders"></div></div>' : `<label>${K.groupLabel} <small>พิมพ์ชื่อใหม่ = สร้าง${K.groupLabel}ใหม่</small>
          <input id="f-folder" list="folder-list" placeholder="${K.groupPh}"></label>`}
        <label id="f-idbox" ${dest === 'cloud' ? 'hidden' : ''}>ชื่อไฟล์ <small>${id ? 'เปลี่ยนไม่ได้' : 'a-z 0-9 - (เว้นว่าง = ตั้งให้)'}</small>
          <input id="f-id" class="mono" placeholder="${K.idPh}" ${id ? 'disabled' : ''}></label>
      </div>
      ${K.bank ? '' : `<datalist id="folder-list">${Object.keys(K.groups()).map(f => `<option value="${esc(f)}">`).join('')}</datalist>`}
      <label>${K.titleLabel} <input id="f-title" placeholder="${K.titlePh}"></label>
      <label>${K.bodyLabel} <small>${K.bodyHint}</small>
        <textarea id="f-question" rows="3"></textarea></label>
      <div class="lbl">${K.imgLabel} <small>เลือกไฟล์ · ลากมาวาง · หรือกด Ctrl+V วางภาพที่แคปไว้</small></div>
      <div class="drop" id="q-drop">
        <div class="thumbs" id="q-thumbs"></div>
        <button class="pick" type="button">＋ เพิ่มรูป</button>
        <input type="file" accept="image/*" multiple hidden>
      </div>
      ${K.bank ? '<div class="lbl" style="margin-top:14px">แท็ก <small>ใช้ค้นหาและกรองในคลังโจทย์</small></div><div id="f-tags"></div>' : ''}
    </div>

    <h2>${K.stepsTitle}</h2>
    <div class="card deck-add">
      <b>📽 เพิ่ม presentation</b> <small class="muted">ใส่หลายสไลด์รวดเดียว</small>
      <div class="row-btns add-row">
        <button id="new-deck" class="primary" type="button" title="เปิดในแท็บใหม่ · กดบันทึกแล้วสไลด์ทุกหน้าจะเข้ามาที่นี่เอง">🎨 สร้าง presentation ใหม่</button>
        <button id="new-deck-code" type="button" title="เปิดในแท็บใหม่ · กดบันทึกแล้วสไลด์ทุกหน้าจะเข้ามาที่นี่เอง">🧩 เขียนด้วยโค้ด</button>
        <select id="add-deck" aria-label="เลือก presentation ที่มีอยู่"></select>
        <button id="add-step" type="button">＋ สไลด์เดี่ยว (ข้อความ / รูป)</button>
      </div>
    </div>
    <div id="steps"></div>

    <div class="actions sticky">
      <button id="preview-btn">👁 ดูตัวอย่างสไลด์</button>
      ${dev ? '<button id="save" class="primary"></button>' : ''}
      ${dev && K.bank ? '<button id="save-q" title="เก็บโจทย์เข้าคลังก่อน แล้วค่อยกลับมาใส่เฉลยทีหลัง">💾 บันทึกแบบไม่ใส่เฉลย</button>' : ''}
      <button id="draft-btn" class="${dev ? '' : 'primary'}" title="เก็บงานที่ยังไม่เสร็จไว้ในเบราว์เซอร์นี้">📝 บันทึกแบบร่าง</button>
      ${id && dev ? `<button id="del" class="danger">🗑 ลบ${K.noun}นี้</button>` : ''}
    </div>
    <div id="preview"></div>`;

  const $ = s => app.querySelector(s);
  const showDest = () => { if ($('#save')) $('#save').textContent = dest === 'cloud' ? '☁️ บันทึกขึ้นเว็บ' : '💾 บันทึกลงไฟล์'; $('#f-idbox').hidden = dest === 'cloud'; app.querySelectorAll('#f-dest button').forEach(b => { b.classList.toggle('on', b.dataset.d === dest); b.setAttribute('aria-pressed', b.dataset.d === dest); }); };
  showDest();
  app.querySelectorAll('#f-dest button').forEach(b => b.onclick = () => {
    if (images.length || steps.some(s => s.image)) { toast('เอารูปออกก่อนเปลี่ยนที่เก็บ (รูปเก็บคนละที่กัน)', 'err'); return; }
    dest = b.dataset.d; showDest();
  });
  if (!K.bank) $('#f-folder').value = q[K.groupKey] || '';
  const folders = K.bank && folderPicker($('#f-folders'), init ? init.folders || [init.group].filter(Boolean) : id ? stdFolders().filter(f => canEdit(f) && f.ids.includes(id)).map(f => f.name) : []);
  const tags = K.bank && tagInput($('#f-tags'), q.tags || []);
  $('#f-title').value = q.title || ''; $('#f-question').value = q[K.bodyKey] || '';
  if (id) $('#f-id').value = id; else if (init?.fileId) $('#f-id').value = init.fileId;

  // ---------- แบบร่าง ----------
  const bar = draftBar($('#draft-box'), {
    key: init?.key || draftKey(kind, id), type: kind,
    onOpen: data => restart({ key: bar.key, ...data }),
  });
  if (init) bar.markLoaded();
  const snapshot = () => ({
    ...(K.bank ? { folders: folders.value, tags: tags.value } : { group: $('#f-folder').value }), fileId: id ? '' : $('#f-id').value, title: $('#f-title').value,
    body: $('#f-question').value, images: [...images], steps: steps.map(s => ({ ...s })),
  });
  $('#draft-btn').onclick = () => bar.save(id, $('#f-title').value.trim(), snapshot());
  const prefix = () => id || $('#f-id').value.trim() || (kind === 'lessons' ? 'l' : 'q');
  const upload = f => {
    if (dest === 'cloud') return uploadCloudImage(f);
    if (!dev) throw new Error(kind === 'questions' ? 'ต้องต่ออินเทอร์เน็ตก่อนจึงอัปโหลดรูปได้' : 'อัปโหลดรูปได้เฉพาะบนคอมที่รัน server — บันทึกแบบร่างไว้ แล้วไปใส่รูปบนคอม');
    return uploadImage(f, prefix(), kind);
  };
  const busy = async (msg, fn) => { toast(msg, 'info'); try { return await fn(); } catch (e) { console.error(e); toast(explain(e), 'err'); } };

  // ---------- รูปโจทย์ ----------
  function renderImages() {
    $('#q-thumbs').innerHTML = images.map((src, k) => `
      <div class="thumb"><img src="${esc(src)}"><button data-k="${k}" title="เอาออก">✕</button></div>`).join('');
    $('#q-thumbs').querySelectorAll('button').forEach(b => b.onclick = () => { images.splice(+b.dataset.k, 1); renderImages(); });
  }
  const addQuestionImages = files => busy('กำลังอัปโหลดรูป...', async () => {
    for (const f of files) images.push(await upload(f));
    renderImages(); toast('เพิ่มรูปแล้ว ✓');
  });
  dropZone($('#q-drop'), addQuestionImages);
  const onPaste = e => {
    const files = [...e.clipboardData.files].filter(f => f.type.startsWith('image/'));
    if (files.length) { e.preventDefault(); addQuestionImages(files); }
  };
  document.addEventListener('paste', onPaste);
  renderImages();

  // ---------- สไลด์ ----------
  const stepsBox = $('#steps');
  const sceneOptions = sel => `<option value="">— ไม่มีภาพเคลื่อนไหว —</option>` +
    scenes.map(sc => `<option value="${sc.name}" ${sc.name === sel ? 'selected' : ''}>${sc.name}${sc.desc ? ' · ' + esc(sc.desc) : ''}</option>`).join('') +
    (sel && !scenes.some(sc => sc.name === sel) ? `<option value="${esc(sel)}" selected>${esc(sel)} (ไม่พบไฟล์)</option>` : '');

  // ---------- presentation = หลายสไลด์ที่ใส่พร้อมกัน ----------
  const units = () => steps.reduce((u, s) => { const p = u.at(-1); if (s.deck && p?.[0].g === s.g) p.push(s); else u.push([s]); return u; }, []);
  /** สไลด์ทุกหน้าของ presentation · old = ของเดิมในโจทย์ (เก็บสมการ/รูปที่ใส่เพิ่มไว้) */
  const fromDeck = (name, old = []) => {
    const g = ++gid;
    return (allDecks()[name]?.steps || []).map(s => { const o = old.find(x => x.scene && x.scene === s.scene), n = slide(s); return { ...n, ...(o ? { math: o.math, image: o.image, params: o.params } : {}), deck: name, g }; });
  };
  const differs = u => { const d = allDecks()[u[0].deck]; return d && JSON.stringify((d.steps || []).map(s => [s.scene || '', (s.text || '').trim()])) !== JSON.stringify(u.map(s => [s.scene, s.text.trim()])); };
  function addDeck(name) {
    const add = fromDeck(name);
    if (!add.length) { toast('presentation นี้ยังไม่มีหน้า', 'err'); return; }
    steps = [...steps.filter(s => !blank(s)), ...add]; renderSteps(); toast(`เพิ่ม presentation ${name} (${add.length} สไลด์) แล้ว ✓`);
  }
  function deckOptions() {
    const all = Object.entries(allDecks()), sel = $('#add-deck'); sel.disabled = !all.length;
    sel.innerHTML = `<option value="">${all.length ? '📂 เลือกจากที่มีอยู่…' : '📂 ยังไม่มี presentation'}</option>${all.map(([n, d]) => `<option value="${esc(n)}">${esc(n)}${d.title && d.title !== n ? ' · ' + esc(d.title) : ''} (${d.steps?.length || 0} สไลด์)</option>`).join('')}`;
  }
  $('#add-deck').onchange = e => { const n = e.target.value; e.target.value = ''; if (n) addDeck(n); };
  // กดสร้างใหม่ → แท็บใหม่ · บันทึกเสร็จ สไลด์เข้ามาในหน้านี้เอง
  let before = null;
  const create = hash => () => { before = new Set(Object.keys(allDecks())); window.open(hash, '_blank'); };
  $('#new-deck').onclick = create('#/scene/new'); $('#new-deck-code').onclick = create('#/code/new');
  const onDecks = () => {
    deckOptions();
    const fresh = before && Object.keys(allDecks()).find(n => !before.has(n));
    if (fresh) { before = null; addDeck(fresh); } else if (steps.some(s => s.deck)) renderSteps();
  };
  window.addEventListener('decks-changed', onDecks);
  deckOptions();

  function renderSteps() {
    const U = units(); let n = 0;
    stepsBox.innerHTML = U.map((u, i) => {
      const name = u[0].deck, cards = u.map((s, j) => slideHTML(s, n++, name ? j === 0 : i === 0, name ? j === u.length - 1 : i === U.length - 1)).join('');
      if (!name) return cards;
      const there = name in allDecks();
      return `<section class="deck-group card" data-u="${i}"><div class="step-head"><b>📽 ${esc(name)} <small class="muted">${u.length} สไลด์${there ? '' : ' · ต้นฉบับถูกลบแล้ว'}</small></b>
          <span>${there ? `<button type="button" data-g="edit" title="เปิด presentation นี้ในแท็บใหม่">🎨 แก้</button>` : ''}${differs(u) ? '<button type="button" data-g="sync" title="เอาหน้าและข้อความล่าสุดจาก presentation มาแทน (สมการและรูปที่ใส่เพิ่มไว้ยังอยู่)">🔄 ดึงฉบับล่าสุด</button>' : ''}
          <button type="button" data-g="up" ${i ? '' : 'disabled'} title="เลื่อนทั้งชุดขึ้น" aria-label="เลื่อนทั้งชุดขึ้น">↑</button> <button type="button" data-g="down" ${i < U.length - 1 ? '' : 'disabled'} title="เลื่อนทั้งชุดลง" aria-label="เลื่อนทั้งชุดลง">↓</button>
          <button type="button" data-g="rm" title="เอาทั้งชุดออกจาก${K.noun}นี้" aria-label="เอาทั้งชุดออก">✕</button></span></div>${cards}</section>`;
    }).join('') || `<p class="card muted">ยังไม่มีสไลด์ — สร้างหรือเลือก presentation ด้านบน${K.bank ? ' หรือกด "บันทึกแบบไม่ใส่เฉลย" เพื่อเก็บโจทย์ไว้ก่อน' : ''}</p>`;
    const swap = (a, x, y) => { [a[x], a[y]] = [a[y], a[x]]; };
    const redraw = () => { steps = U.flat(); renderSteps(); };
    stepsBox.querySelectorAll('.deck-group').forEach(box => {
      const i = +box.dataset.u, u = U[i];
      box.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
        const a = b.dataset.g;
        if (a === 'edit') { window.open('#/deck-edit/' + encodeURIComponent(u[0].deck), '_blank'); return; }
        if (a === 'sync') { U[i] = fromDeck(u[0].deck, u); toast('ดึงฉบับล่าสุดแล้ว — กดบันทึกเพื่อเก็บลงไฟล์'); }
        else if (a === 'rm') U.splice(i, 1);
        else swap(U, i, a === 'up' ? i - 1 : i + 1);
        redraw();
      });
    });
    stepsBox.querySelectorAll('.step-edit').forEach(div => {
      const k = +div.dataset.k, s = steps[k];
      div.ontoggle = () => { s.open = div.open; };
      const prev = div.querySelector('.m-prev');
      const showMath = () => prev.innerHTML = s.math ? tex(s.math, true) : '';
      const paramsInput = div.querySelector('[data-f=params]');
      const hint = () => {
        const sc = scenes.find(x => x.name === s.scene);
        paramsInput.placeholder = sc?.params ? 'เช่น ' + sc.params : '(ไม่ต้องใส่)';
        div.querySelector('.open-scene').disabled = !s.scene;
      };
      div.querySelectorAll('[data-f]').forEach(inp => {
        inp.value = s[inp.dataset.f];
        inp.oninput = () => {
          s[inp.dataset.f] = inp.value;
          if (inp.dataset.f === 'math') showMath();
          div.querySelector('.s-sum').textContent = sumOf(s);
          if (inp.dataset.f === 'scene') hint();
        };
      });
      showMath(); hint();

      dropZone(div.querySelector('.drop'), files => busy('กำลังอัปโหลดรูป...', async () => {
        s.image = await upload(files[0]); renderSteps();
      }));
      const rmImg = div.querySelector('.rm-img');
      if (rmImg) rmImg.onclick = () => { s.image = ''; renderSteps(); };

      // ฉากจากตัวช่วย → เปิดตัวช่วย · ฉากที่เขียนโค้ด → เปิดหน้าเขียนโค้ด
      div.querySelector('.open-scene').onclick = async () => {
        const text = await fetch(`scenes/${encodeURIComponent(s.scene)}.js`, { cache: 'no-store' }).then(r => r.text()).catch(() => '');
        window.open(isBuilderCode(text) ? '#/scene/' + encodeURIComponent(s.scene) : `#/code/scenes/${s.scene}.js`, '_blank');
      };

      div.querySelectorAll('[data-act]').forEach(b => b.onclick = e => {
        e.preventDefault(); // ปุ่มอยู่ในหัวที่กดพับได้
        const act = b.dataset.act, i = U.findIndex(u => u.includes(s)), u = U[i], d = act === 'up' ? -1 : 1;
        if (act === 'rm') { u.splice(u.indexOf(s), 1); if (!u.length) U.splice(i, 1); }
        else if (s.deck) { const j = u.indexOf(s); swap(u, j, j + d); } // ในชุดเดียวกัน = สลับกันในชุด
        else swap(U, i, i + d);
        redraw();
      });
    });
  }
  const sumOf = s => s.text.trim() || s.math.trim() || (s.scene ? '🎞 ' + s.scene : s.image ? '🖼️ รูป' : '(ว่าง)');
  const slideHTML = (s, k, first, last) => `
      <details class="step-edit card" data-k="${k}" ${s.open ? 'open' : ''}>
        <summary class="step-head"><b>สไลด์ ${k + 1} <small class="muted s-sum">${esc(sumOf(s))}</small></b>
          <span><button data-act="up" ${first ? 'disabled' : ''} title="เลื่อนขึ้น" aria-label="เลื่อนสไลด์ ${k + 1} ขึ้น">↑</button>
          <button data-act="down" ${last ? 'disabled' : ''} title="เลื่อนลง" aria-label="เลื่อนสไลด์ ${k + 1} ลง">↓</button>
          <button data-act="rm" title="ลบสไลด์นี้" aria-label="ลบสไลด์ ${k + 1}">✕</button></span></summary>
        <label>คำอธิบาย <textarea data-f="text" rows="2" placeholder="เช่น ใช้กฎข้อที่ 3 ของเคปเลอร์"></textarea></label>
        <label>สมการ (LaTeX) <input data-f="math" class="mono" placeholder="เช่น T^2 = a^3"></label>
        <div class="m-prev"></div>
        <div class="two">
          <div>
            <div class="lbl">รูปประกอบ</div>
            <div class="drop small">
              <div class="thumbs">${s.image ? `<div class="thumb"><img src="${esc(s.image)}"><button class="rm-img" title="เอาออก">✕</button></div>` : ''}</div>
              <button class="pick" type="button">${s.image ? 'เปลี่ยนรูป' : '＋ รูป'}</button>
              <input type="file" accept="image/*" hidden>
            </div>
          </div>
          <div>
            <div class="lbl">ภาพเคลื่อนไหว</div>
            <select data-f="scene">${sceneOptions(s.scene)}</select>
            <div class="scene-tools"><button class="open-scene" type="button" ${s.scene ? '' : 'disabled'}>✏️ แก้ภาพนี้</button></div>
            <label class="params">ค่าที่ส่งให้ภาพ <input data-f="params" class="mono"></label>
          </div>
        </div>
      </details>`;
  renderSteps();
  const refreshScenes = () => sceneList().then(list => { scenes = list; renderSteps(); });
  refreshScenes();
  window.addEventListener('scenes-changed', refreshScenes); // บันทึกฉากใหม่จากแท็บอื่น → ขึ้นในรายการทันที

  $('#add-step').onclick = () => {
    steps.push({ ...slide(), open: true }); renderSteps();
    stepsBox.lastElementChild.querySelector('textarea').focus();
  };

  // ---------- รวมข้อมูลจากฟอร์ม ----------
  const blank = s => !s.text.trim() && !s.math.trim() && !s.image && !s.scene;
  function build(noSolution = false) {
    const out = { ...(K.bank ? {} : { [K.groupKey]: $('#f-folder').value.trim() }), title: $('#f-title').value.trim() };
    if (K.bank && tags.value.length) out.tags = tags.value;
    const body = $('#f-question').value.trim();
    if (body || K.bodyRequired) out[K.bodyKey] = body;
    if (images.length) out.images = images;
    out.steps = noSolution ? [] : steps.map((s, k) => {
      const o = { text: s.text.trim() };
      if (s.math.trim()) o.math = s.math.trim();
      if (s.image) o.image = s.image;
      if (s.scene) o.scene = s.scene;
      if (s.deck) o.deck = s.deck;
      try { const p = parseParams(s.params); if (p) o.params = p; }
      catch { throw new Error(`สไลด์ ${k + 1}: "ค่าที่ส่งให้ภาพ" เขียนไม่ถูก (ตัวอย่าง { a: 4 })`); }
      return o;
    });
    if (!out.title || (!K.bank && !out[K.groupKey])) throw new Error(`กรอก${K.bank ? '' : ` ${K.groupLabel} และ`} ${K.titleLabel} ให้ครบ`);
    if (K.bodyRequired && !body && !images.length) throw new Error('ใส่ข้อความโจทย์ หรือ รูปโจทย์ อย่างน้อยหนึ่งอย่าง');
    if (K.bank && !noSolution && steps.every(blank)) throw new Error('ยังไม่ได้ใส่เฉลย — ถ้าจะเก็บโจทย์ไว้ก่อน กด "บันทึกแบบไม่ใส่เฉลย"');
    if (!K.bank && !out.steps.length) throw new Error('ใส่สไลด์อย่างน้อย 1 สไลด์');
    if (out.steps.some(s => !s.text && !s.math && !s.image && !s.scene)) throw new Error('มีสไลด์ที่ว่างอยู่ — ใส่เนื้อหาหรือลบสไลด์นั้น');
    return out;
  }

  let stopPreview = () => {};
  $('#preview-btn').onclick = () => {
    try {
      stopPreview();
      stopPreview = slideshow($('#preview'), build());
      $('#preview').scrollIntoView({ behavior: 'smooth' });
    } catch (e) { toast(e.message, 'err'); }
  };

  /** ใส่/ถอดโจทย์ในแฟ้มตามที่เลือก */
  async function fileIn(qid, want) {
    const std = stdFolders(), cloud = std.filter(f => f.kind === 'std');
    if (isDev()) {
      const fresh = want.filter(n => !std.some(f => f.name === n));
      if (dest === 'file' || std.some(f => f.kind === 'file' && want.includes(f.name) !== f.ids.includes(qid))) await updateBank(b => {
        if (dest === 'file') for (const n of fresh) b.folders.push({ name: n, questions: [] });
        for (const f of b.folders) { const i = f.questions.indexOf(qid); if (want.includes(f.name) ? i < 0 : i >= 0) want.includes(f.name) ? f.questions.push(qid) : f.questions.splice(i, 1); }
      });
    }
    // แฟ้มมาตรฐานบนคลาวด์ · พลาดก็ไม่เป็นไร ตัวโจทย์บันทึกแล้ว
    try {
      if (dest === 'cloud') for (const n of want.filter(n => !std.some(f => f.name === n))) { const key = await addStd(n); await editFolder({ kind: 'std', id: key }, t => { t.questions.push(qid); }); }
      for (const f of cloud) if (canEdit(f) && want.includes(f.name) !== f.ids.includes(qid)) await editFolder(f, t => { t.questions = t.questions.filter(x => x !== qid); if (want.includes(f.name)) t.questions.push(qid); });
    } catch (e) { console.error(e); toast('โจทย์บันทึกแล้ว แต่ใส่แฟ้มมาตรฐานไม่สำเร็จ — ไปเพิ่มที่หน้าแฟ้มโจทย์อีกครั้ง', 'err'); }
  }
  async function save(noSolution = false) {
    const btns = [$('#save'), $('#save-q')].filter(Boolean); btns.forEach(b => { b.disabled = true; });
    try {
      const data = build(noSolution), filled = steps.filter(s => !blank(s)).length;
      if (noSolution && filled && !(await ask(`มีสไลด์เฉลยอยู่ ${filled} สไลด์ — บันทึกแบบไม่ใส่เฉลยจะไม่เก็บสไลด์พวกนี้`, { ok: 'ทิ้งเฉลย แล้วบันทึก', danger: true }))) return;
      if (dest === 'cloud') {
        const qid = kind === 'lessons' ? await saveLesson(id, data) : await saveQuestion(id, data); if (K.bank) await fileIn(qid, folders.value);
        bar.clear(); toast(noSolution ? 'เก็บโจทย์เข้าคลังแล้ว (ยังไม่มีเฉลย) ✓' : 'บันทึกขึ้นเว็บแล้ว ทุกคนเห็นทันที ✓');
        if (!id) location.hash = K.edit + encodeURIComponent(qid); else if (noSolution) { steps = []; renderSteps(); }
        return;
      }
      const fileId = id || $('#f-id').value.trim() || suggestId(data.title);
      if (!ID_RE.test(fileId)) throw new Error('ชื่อไฟล์ใช้ได้เฉพาะ a-z 0-9 และ -');
      if (!id && fileId in K.all()) throw new Error(`มีไฟล์ ${kind}/${fileId}.js อยู่แล้ว — เปลี่ยนชื่อไฟล์`);
      await api(`question?kind=${kind}&id=` + fileId, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (K.bank) await fileIn(fileId, folders.value);
      await K.reload();
      bar.clear(); // บันทึกลงไฟล์แล้ว แบบร่างไม่จำเป็นอีก
      toast(noSolution ? 'เก็บโจทย์เข้าคลังแล้ว (ยังไม่มีเฉลย) ✓' : `บันทึกลง ${kind}/${fileId}.js แล้ว ✓`);
      if (!id) location.hash = K.edit + fileId;
      else if (noSolution) { steps = []; renderSteps(); }
    } catch (e) { console.error(e); toast(explain(e), 'err'); } finally { btns.forEach(b => { b.disabled = false; }); }
  }
  if (dev) $('#save').onclick = () => save();
  if ($('#save-q')) $('#save-q').onclick = () => save(true);

  if (id && dev) {
    $('#del').onclick = async () => {
      if (!(await ask(`ลบ${K.noun} "${q.title}" รูป และแบบร่างของ${K.noun}นี้${dest === 'cloud' ? '? ทุกคนจะไม่เห็นอีก กู้คืนไม่ได้' : 'ออกจากโปรเจกต์?'}`, { ok: '🗑 ลบ', danger: true }))) return;
      if (dest === 'cloud') {
        try { await (kind === 'lessons' ? removeLesson : removeQuestion)(id); bar.clear(); toast('ลบแล้ว'); location.hash = K.list; } catch (e) { console.error(e); toast(explain(e), 'err'); }
        return;
      }
      const imgs = [...(q.images || []), ...(q.steps || []).map(s => s.image).filter(Boolean)];
      try {
        await api(`question?kind=${kind}&id=` + id, { method: 'DELETE', body: JSON.stringify({ images: imgs }) });
        if (K.bank) await updateBank(b => { b.stars = b.stars.filter(x => x !== id); for (const f of b.folders) f.questions = f.questions.filter(x => x !== id); });
        bar.clear(); drafts.remove(`code:${kind}/${id}.js`); // ไม่ให้เหลือแบบร่างของไฟล์ที่ลบแล้ว
        await K.reload(); toast('ลบแล้ว'); location.hash = K.list;
      } catch (e) { toast(e.message, 'err'); }
    };
  }

  const asleep = wakeUp(() => ({ key: bar.key, ...snapshot() }));
  return () => {
    asleep(); stopPreview();
    document.removeEventListener('paste', onPaste);
    window.removeEventListener('scenes-changed', refreshScenes);
    window.removeEventListener('decks-changed', onDecks);
  };
}
