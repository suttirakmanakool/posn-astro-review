// หน้าเพิ่ม/แก้ไขโจทย์และสไลด์เฉลย (ใช้ได้ตอนรัน server.js)
// กดบันทึก → server เขียนไฟล์ questions/<ชื่อไฟล์>.js และรูปลง questions/images/ ให้เลย
import { allQuestions, folders, loadQuestions, api } from './data.js';
import { esc, tex, toast } from './util.js';
import { sceneList } from './scenes.js';
import { slideshow } from './practice.js';
import { isBuilderCode } from './builder.js';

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
async function uploadImage(file, prefix) {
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
  return (await api('upload?name=' + encodeURIComponent(name), { method: 'POST', body: blob })).path;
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

export function editorPage(app, id) {
  const src = id ? allQuestions()[id] : null;

  // โจทย์ที่เขียนฉากเป็นฟังก์ชันไว้ในไฟล์ → ต้องแก้ใน VS Code (หน้าเว็บบันทึกโค้ดไม่ได้)
  if (src?.steps?.some(s => typeof s.scene === 'function')) {
    app.innerHTML = `<a href="#/solutions" class="back">← เฉลยทั้งหมด</a><h1>✏️ ${esc(src.title)}</h1>
      <p class="card">ข้อนี้มีโค้ดฉากเขียนไว้ในไฟล์โจทย์โดยตรง จึงแก้ได้ใน VS Code เท่านั้น
      <br><br><button class="primary" id="open">🧩 เปิด questions/${esc(id)}.js ใน VS Code</button></p>`;
    app.querySelector('#open').onclick = () => api(`open?path=questions/${id}.js`, { method: 'POST' }).catch(e => toast(e.message, 'err'));
    return;
  }

  const q = src ? JSON.parse(JSON.stringify(src)) : { folder: '', title: '', question: '', images: [], steps: [{ text: '' }] };
  let images = [...(q.images || [])];
  let steps = q.steps.map(s => ({ text: s.text || '', math: s.math || '', image: s.image || '', scene: s.scene || '', params: paramsText(s.params) }));
  let scenes = [];

  app.innerHTML = `
    <a href="#/solutions" class="back">← เฉลยทั้งหมด</a>
    ${id ? `<a href="#/sol/${encodeURIComponent(id)}" class="back" style="margin-left:16px">🎬 ดูสไลด์ข้อนี้</a>` : ''}
    <div class="page-head"><h1>${id ? '✏️ แก้ไขโจทย์' : '✏️ เพิ่มโจทย์ใหม่'}</h1>
      ${id ? `<button id="open-file" title="เปิดไฟล์โจทย์ใน VS Code">🧩 เปิดไฟล์ใน VS Code</button>` : ''}</div>

    <div class="card form">
      <div class="two">
        <label>แฟ้ม <small>พิมพ์ชื่อใหม่ = สร้างแฟ้มใหม่</small>
          <input id="f-folder" list="folder-list" placeholder="เช่น กลศาสตร์ท้องฟ้า"></label>
        <label>ชื่อไฟล์ <small>${id ? 'เปลี่ยนไม่ได้' : 'a-z 0-9 - (เว้นว่าง = ตั้งให้)'}</small>
          <input id="f-id" class="mono" placeholder="เช่น 2566-r1-q5" ${id ? 'disabled' : ''}></label>
      </div>
      <datalist id="folder-list">${Object.keys(folders()).map(f => `<option value="${esc(f)}">`).join('')}</datalist>
      <label>ชื่อโจทย์ <input id="f-title" placeholder="เช่น คาบของดาวเคราะห์น้อย"></label>
      <label>โจทย์ (ข้อความ) <small>ใส่สมการใน $...$ ได้ · ถ้ามีรูปโจทย์แล้วจะเว้นว่างก็ได้</small>
        <textarea id="f-question" rows="3"></textarea></label>
      <div class="lbl">รูปโจทย์ <small>เลือกไฟล์ · ลากมาวาง · หรือกด Ctrl+V วางภาพที่แคปไว้</small></div>
      <div class="drop" id="q-drop">
        <div class="thumbs" id="q-thumbs"></div>
        <button class="pick" type="button">＋ เพิ่มรูป</button>
        <input type="file" accept="image/*" multiple hidden>
      </div>
    </div>

    <h2>🎬 สไลด์เฉลย</h2>
    <p class="muted">แต่ละสไลด์มี: คำอธิบาย · สมการ · รูป และ/หรือ ภาพเคลื่อนไหว (เขียนโค้ดใน VS Code)</p>
    <div id="steps"></div>
    <button id="add-step">＋ เพิ่มสไลด์</button>

    <div class="actions sticky">
      <button id="preview-btn">👁 ดูตัวอย่างสไลด์</button>
      <button id="save" class="primary">💾 บันทึกลงไฟล์</button>
      ${id ? '<button id="del" class="danger">🗑 ลบโจทย์นี้</button>' : ''}
    </div>
    <div id="preview"></div>`;

  const $ = s => app.querySelector(s);
  $('#f-folder').value = q.folder || ''; $('#f-title').value = q.title || ''; $('#f-question').value = q.question || '';
  if (id) $('#f-id').value = id;
  const prefix = () => id || $('#f-id').value.trim() || 'q';
  const busy = async (msg, fn) => { toast(msg, 'info'); try { return await fn(); } catch (e) { toast(e.message, 'err'); } };

  // ---------- รูปโจทย์ ----------
  function renderImages() {
    $('#q-thumbs').innerHTML = images.map((src, k) => `
      <div class="thumb"><img src="${esc(src)}"><button data-k="${k}" title="เอาออก">✕</button></div>`).join('');
    $('#q-thumbs').querySelectorAll('button').forEach(b => b.onclick = () => { images.splice(+b.dataset.k, 1); renderImages(); });
  }
  const addQuestionImages = files => busy('กำลังอัปโหลดรูป...', async () => {
    for (const f of files) images.push(await uploadImage(f, prefix()));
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

  function renderSteps() {
    stepsBox.innerHTML = steps.map((s, k) => `
      <div class="step-edit card" data-k="${k}">
        <div class="step-head"><b>สไลด์ ${k + 1}</b>
          <span><button data-act="up" ${k === 0 ? 'disabled' : ''} title="เลื่อนขึ้น">↑</button>
          <button data-act="down" ${k === steps.length - 1 ? 'disabled' : ''} title="เลื่อนลง">↓</button>
          <button data-act="rm" ${steps.length === 1 ? 'disabled' : ''} title="ลบสไลด์นี้">✕</button></span></div>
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
            <div class="scene-tools">
              <button class="build-scene" type="button" title="เปิดตัวช่วยในแท็บใหม่ บันทึกแล้วกลับมาเลือกที่นี่">🎨 สร้างฉาก (ไม่ต้องเขียนโค้ด)</button>
              <button class="new-scene" type="button">🧩 เขียนโค้ดเอง</button>
              <button class="open-scene" type="button" ${s.scene ? '' : 'disabled'}>✏️ แก้ฉากนี้</button>
            </div>
            <label class="params">ค่าที่ส่งให้ฉาก <input data-f="params" class="mono"></label>
          </div>
        </div>
      </div>`).join('');

    stepsBox.querySelectorAll('.step-edit').forEach(div => {
      const k = +div.dataset.k, s = steps[k];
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
          if (inp.dataset.f === 'scene') hint();
        };
      });
      showMath(); hint();

      dropZone(div.querySelector('.drop'), files => busy('กำลังอัปโหลดรูป...', async () => {
        s.image = await uploadImage(files[0], prefix()); renderSteps();
      }));
      const rmImg = div.querySelector('.rm-img');
      if (rmImg) rmImg.onclick = () => { s.image = ''; renderSteps(); };

      div.querySelector('.new-scene').onclick = async () => {
        const name = prompt('ตั้งชื่อฉากใหม่ (ภาษาอังกฤษ ไม่มีเว้นวรรค เช่น parallax, lightCurve)');
        if (!name) return;
        try {
          await api('scene?name=' + encodeURIComponent(name.trim()), { method: 'POST' });
          scenes = await sceneList();
          s.scene = name.trim(); renderSteps();
          toast(`สร้าง scenes/${name.trim()}.js แล้ว — แก้โค้ดใน VS Code แล้วกด Ctrl+S`);
        } catch (e) { toast(e.message, 'err'); }
      };
      div.querySelector('.build-scene').onclick = () => window.open('#/scene/new', '_blank');
      // ฉากจากตัวช่วย → เปิดตัวช่วย · ฉากที่เขียนโค้ด → เปิดใน VS Code
      div.querySelector('.open-scene').onclick = async () => {
        const text = await fetch(`scenes/${encodeURIComponent(s.scene)}.js`, { cache: 'no-store' }).then(r => r.text()).catch(() => '');
        if (isBuilderCode(text)) window.open('#/scene/' + encodeURIComponent(s.scene), '_blank');
        else api(`open?path=scenes/${encodeURIComponent(s.scene)}.js`, { method: 'POST' }).catch(e => toast(e.message, 'err'));
      };

      div.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
        const act = b.dataset.act;
        if (act === 'rm') steps.splice(k, 1);
        else { const j = act === 'up' ? k - 1 : k + 1; [steps[k], steps[j]] = [steps[j], steps[k]]; }
        renderSteps();
      });
    });
  }
  renderSteps();
  const refreshScenes = () => sceneList().then(list => { scenes = list; renderSteps(); });
  refreshScenes();
  window.addEventListener('scenes-changed', refreshScenes); // บันทึกฉากใหม่จากแท็บอื่น → ขึ้นในรายการทันที

  $('#add-step').onclick = () => {
    steps.push({ text: '', math: '', image: '', scene: '', params: '' }); renderSteps();
    stepsBox.lastElementChild.querySelector('textarea').focus();
  };

  // ---------- รวมข้อมูลจากฟอร์ม ----------
  function build() {
    const out = {
      folder: $('#f-folder').value.trim(),
      title: $('#f-title').value.trim(),
      question: $('#f-question').value.trim(),
    };
    if (images.length) out.images = images;
    out.steps = steps.map((s, k) => {
      const o = { text: s.text.trim() };
      if (s.math.trim()) o.math = s.math.trim();
      if (s.image) o.image = s.image;
      if (s.scene) o.scene = s.scene;
      try { const p = parseParams(s.params); if (p) o.params = p; }
      catch { throw new Error(`สไลด์ ${k + 1}: "ค่าที่ส่งให้ฉาก" เขียนไม่ถูก (ตัวอย่าง { a: 4 })`); }
      return o;
    });
    if (!out.folder || !out.title) throw new Error('กรอก แฟ้ม และ ชื่อโจทย์ ให้ครบ');
    if (!out.question && !images.length) throw new Error('ใส่ข้อความโจทย์ หรือ รูปโจทย์ อย่างน้อยหนึ่งอย่าง');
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

  $('#save').onclick = async () => {
    try {
      const data = build();
      const fileId = id || $('#f-id').value.trim() || suggestId(data.title);
      if (!ID_RE.test(fileId)) throw new Error('ชื่อไฟล์ใช้ได้เฉพาะ a-z 0-9 และ -');
      if (!id && fileId in allQuestions()) throw new Error(`มีไฟล์ questions/${fileId}.js อยู่แล้ว — เปลี่ยนชื่อไฟล์`);
      await api('question?id=' + fileId, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      await loadQuestions();
      toast(`บันทึกลง questions/${fileId}.js แล้ว ✓`);
      if (!id) location.hash = '#/edit/' + fileId;
    } catch (e) { toast(e.message, 'err'); }
  };

  if (id) {
    $('#open-file').onclick = () => api(`open?path=questions/${id}.js`, { method: 'POST' }).catch(e => toast(e.message, 'err'));
    $('#del').onclick = async () => {
      if (!confirm(`ลบโจทย์ "${q.title}" และรูปของข้อนี้ออกจากโปรเจกต์?`)) return;
      const imgs = [...(q.images || []), ...q.steps.map(s => s.image).filter(Boolean)];
      try {
        await api('question?id=' + id, { method: 'DELETE', body: JSON.stringify({ images: imgs }) });
        await loadQuestions(); toast('ลบแล้ว'); location.hash = '#/solutions';
      } catch (e) { toast(e.message, 'err'); }
    };
  }

  return () => {
    stopPreview();
    document.removeEventListener('paste', onPaste);
    window.removeEventListener('scenes-changed', refreshScenes);
  };
}
