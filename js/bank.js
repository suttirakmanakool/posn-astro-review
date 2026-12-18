// ❓ โจทย์ (เพิ่มโจทย์ / คลังโจทย์) และ 📁 แฟ้มโจทย์
// โจทย์ 1 ข้อ = ไฟล์ questions/<ชื่อ>.js · แฟ้ม + ดาว = questions/folders.json (แยกจากตัวโจทย์: ข้อเดียวอยู่ได้หลายแฟ้ม)
import { allQuestions, folderList, foldersOf, allTags, hasSolution, isStar, toggleStar, updateBank, store, isDev } from './data.js';
import { esc, fmt, toast, ask, askText } from './util.js';

const enc = encodeURIComponent;
const byTitle = ([, a], [, b]) => String(a.title).localeCompare(String(b.title), 'th', { numeric: true });

// ---------- ชิ้นส่วนที่ใช้ร่วมกัน ----------
export const tagsHTML = q => (q.tags?.length ? `<span class="tags">${q.tags.map(t => `<i>#${esc(t)}</i>`).join('')}</span>` : '');
export const solBadge = q => (hasSolution(q) ? `<span class="badge ok">✅ มีเฉลย · ${q.steps.length} สไลด์</span>` : '<span class="badge no">⬜ ยังไม่มีเฉลย</span>');
const starBtn = (kind, key, name) => {
  const on = isStar(kind, key);
  return `<button class="star ${on ? 'on' : ''}" data-star="${kind}" data-key="${esc(key)}" aria-pressed="${on}" aria-label="ติดดาว ${esc(name)}" title="${on ? 'เอาดาวออก' : 'ติดดาว'}">${on ? '★' : '☆'}</button>`;
};
function wireStars(box, after) {
  box.querySelectorAll('[data-star]').forEach(b => b.onclick = async e => {
    e.preventDefault(); e.stopPropagation(); // ดาวอยู่ในหัวแฟ้มที่พับได้
    try { await toggleStar(b.dataset.star, b.dataset.key); after(); } catch (err) { toast(err.message, 'err'); }
  });
}

/** ค้นหา: ทุกคำต้องเจอในชื่อ / เนื้อโจทย์ / แท็ก / แฟ้ม / เฉลย / ชื่อไฟล์ */
function search(text) {
  const words = text.toLowerCase().replace(/#/g, ' ').split(/\s+/).filter(Boolean);
  return ([id, q]) => {
    const s = [id, q.title, q.question, ...(q.tags || []), ...foldersOf(id), ...(q.steps || []).map(x => `${x.text || ''} ${x.math || ''}`)].join(' ').toLowerCase();
    return words.every(w => s.includes(w));
  };
}
const tagChips = (tags, on) => tags.map(([t, n]) => `<button data-tag="${esc(t)}" class="${on.includes(t) ? 'on' : ''}" aria-pressed="${on.includes(t)}">#${esc(t)} <small>${n}</small></button>`).join('');

/** ช่องใส่แท็ก: พิมพ์แล้วกด Enter หรือ , */
export function tagInput(box, values, onChange = () => {}) {
  const tags = [...values];
  const add = text => { for (const t of text.split(',').map(x => x.trim().replace(/^#+/, '')).filter(Boolean)) if (!tags.includes(t)) tags.push(t); };
  const draw = focus => {
    const rest = allTags().filter(([t]) => !tags.includes(t)).slice(0, 12);
    box.innerHTML = `<div class="chips-in">${tags.map((t, k) => `<span class="chip">#${esc(t)}<button type="button" data-k="${k}" aria-label="เอาแท็ก ${esc(t)} ออก">✕</button></span>`).join('')}
        <input placeholder="${tags.length ? 'เพิ่มแท็ก…' : 'เช่น เคปเลอร์, 2566, ยาก — กด Enter'}" aria-label="เพิ่มแท็ก" autocomplete="off"></div>
      ${rest.length ? `<div class="pal-chips tag-sug"><small class="muted">แท็กที่เคยใช้:</small>${rest.map(([t]) => `<button type="button" data-t="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}`;
    const inp = box.querySelector('input');
    const commit = keep => { if (!inp.value.trim()) return; add(inp.value); onChange(tags); draw(keep); };
    inp.onkeydown = e => {
      if (e.isComposing) return;
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(true); }
      if (e.key === 'Backspace' && !inp.value && tags.length) { tags.pop(); onChange(tags); draw(true); }
    };
    inp.onblur = () => setTimeout(() => { if (inp.isConnected) commit(false); }, 150); // รอให้ปุ่มที่กดอยู่ทำงานก่อน
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { tags.splice(+b.dataset.k, 1); onChange(tags); draw(true); });
    box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { add(b.dataset.t); onChange(tags); draw(true); });
    if (focus) inp.focus();
  };
  draw();
  return { get value() { const v = box.querySelector('input')?.value; if (v?.trim()) add(v); return [...tags]; } };
}

/** กล่องเลือกแฟ้ม (เลือกได้หลายแฟ้ม หรือสร้างแฟ้มใหม่) */
export function folderPicker(box, values, onChange = () => {}) {
  const chosen = [...values];
  const draw = () => {
    const all = folderList().map(f => f.name);
    box.innerHTML = `<select aria-label="เลือกแฟ้ม"><option value="">${chosen.length ? '＋ ใส่ในแฟ้มอื่นด้วย…' : '— ไม่ใส่แฟ้ม (อยู่ในคลังอย่างเดียว) —'}</option>
        ${all.filter(n => !chosen.includes(n)).map(n => `<option value="f:${esc(n)}">📁 ${esc(n)}</option>`).join('')}<option value="new">➕ สร้างแฟ้มใหม่…</option></select>
      ${chosen.length ? `<div class="chips-in plain">${chosen.map((n, k) => `<span class="chip">📁 ${esc(n)}${all.includes(n) ? '' : ' (ใหม่)'}<button type="button" data-k="${k}" aria-label="เอาออกจากแฟ้ม ${esc(n)}">✕</button></span>`).join('')}</div>` : ''}`;
    box.querySelector('select').onchange = async e => {
      let n = e.target.value;
      if (n === 'new') n = (await askText('ชื่อแฟ้มใหม่', { placeholder: 'เช่น กลศาสตร์ท้องฟ้า', ok: 'สร้างแฟ้ม' }))?.trim(); else n = n.slice(2);
      if (n && !chosen.includes(n)) { chosen.push(n); onChange(chosen); }
      draw();
    };
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { chosen.splice(+b.dataset.k, 1); onChange(chosen); draw(); });
  };
  draw();
  return { get value() { return [...chosen]; } };
}

/** หน้าต่างเลือกโจทย์จากคลัง → คืนรายชื่อ id ที่เลือก ([] = ยกเลิก) */
export function pickQuestions(folder, exclude = []) {
  return new Promise(done => {
    const items = Object.entries(allQuestions()).filter(([id]) => !exclude.includes(id)).sort(byTitle);
    const on = new Set(), tagOn = []; let result = [];
    const d = document.createElement('dialog');
    d.className = 'ask pick-dlg';
    d.innerHTML = `<b>เพิ่มโจทย์จากคลัง → 📁 ${esc(folder)}</b>
      <input type="search" placeholder="🔍 ค้นหาชื่อ เนื้อโจทย์ หรือแท็ก" aria-label="ค้นหาโจทย์" autocomplete="off">
      <div class="pal-chips"></div><div class="pick-list"></div>
      <div class="row-btns"><button data-a="no">ยกเลิก</button><button data-a="yes" class="primary"></button></div>`;
    const $ = s => d.querySelector(s), ok = $('[data-a=yes]');
    const count = () => { ok.textContent = on.size ? `เพิ่ม ${on.size} ข้อ` : 'เลือกโจทย์ก่อน'; ok.disabled = !on.size; };
    const draw = () => {
      $('.pal-chips').innerHTML = tagChips(allTags(), tagOn);
      $('.pal-chips').querySelectorAll('button').forEach(b => b.onclick = () => { const t = b.dataset.tag, k = tagOn.indexOf(t); k < 0 ? tagOn.push(t) : tagOn.splice(k, 1); draw(); });
      const hit = items.filter(search($('input[type=search]').value)).filter(([, q]) => tagOn.every(t => q.tags?.includes(t)));
      $('.pick-list').innerHTML = hit.map(([id, q]) => `<label class="pick-row"><input type="checkbox" value="${esc(id)}" ${on.has(id) ? 'checked' : ''}>
          <span><b>${isStar('q', id) ? '★ ' : ''}${esc(q.title)}</b> ${tagsHTML(q)}<small>${solBadge(q)}${foldersOf(id).length ? ' · 📁 ' + esc(foldersOf(id).join(', ')) : ''}</small></span></label>`).join('')
        || `<p class="muted">${items.length ? 'ไม่พบโจทย์ที่ตรงกับคำค้น' : 'โจทย์ทุกข้อในคลังอยู่ในแฟ้มนี้แล้ว'}</p>`;
      $('.pick-list').querySelectorAll('input').forEach(c => c.onchange = () => { c.checked ? on.add(c.value) : on.delete(c.value); count(); });
    };
    $('input[type=search]').oninput = draw;
    ok.onclick = () => { result = [...on]; d.close(); };
    $('[data-a=no]').onclick = () => d.close();
    d.onclose = () => { d.remove(); done(result); };
    document.body.appendChild(d); draw(); count(); d.showModal(); $('input[type=search]').focus();
  });
}
async function addToFolder(name) {
  const f = folderList().find(x => x.name === name), ids = await pickQuestions(name, f?.ids || []);
  if (!ids.length) return false;
  await updateBank(b => { const t = b.folders.find(x => x.name === name); if (t) t.questions.push(...ids.filter(i => !t.questions.includes(i))); });
  toast(`เพิ่ม ${ids.length} ข้อลงแฟ้มแล้ว ✓`);
  return true;
}
const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message, 'err'); } };

// ---------- ❓ โจทย์: เลือก เพิ่มโจทย์ / คลังโจทย์ ----------
export function questionsHub(app) {
  const qs = Object.values(allQuestions()), n = qs.filter(hasSolution).length;
  app.innerHTML = `<h1>❓ โจทย์</h1>
    <div class="home-grid hub">
      <a class="home-card" href="#/add"><span class="home-ic">➕</span><b>เพิ่มโจทย์</b><span class="stat">พิมพ์ หรือแปะรูปโจทย์</span><small>ใส่เฉลยเลย หรือบันทึกไว้ก่อนแบบไม่มีเฉลยก็ได้</small></a>
      <a class="home-card" href="#/bank"><span class="home-ic">🗃️</span><b>คลังโจทย์</b><span class="stat">${qs.length} ข้อ · มีเฉลย ${n} · ยังไม่มี ${qs.length - n}</span><small>ค้นหา กรองตามแท็ก ติดดาว ดูและแก้ไขเฉลย</small></a>
    </div>
    <p class="row-links"><a href="#/scenes">📽 Presentation</a><a href="#/folders">📁 แฟ้มโจทย์</a></p>`;
}

// ---------- 🗃️ คลังโจทย์ ----------
const F = { text: '', tags: [], sol: '', star: false, folder: '' }; // จำตัวกรองไว้ตอนกดเข้าไปดูแล้วกลับมา
export function bankPage(app) {
  const dev = isDev();
  app.innerHTML = `<div class="page-head"><h1>🗃️ คลังโจทย์</h1>
      <span class="row-btns"><a href="#/scenes" class="btn">📽 Presentation</a><a href="#/add" class="btn primary">＋ เพิ่มโจทย์</a></span></div>
    <input id="k-q" type="search" placeholder="🔍 ค้นหาชื่อ เนื้อโจทย์ แท็ก หรือแฟ้ม" aria-label="ค้นหาโจทย์" autocomplete="off">
    <div class="bank-filter">
      <select id="k-sol" aria-label="กรองตามเฉลย"><option value="">มี/ไม่มีเฉลย: ทั้งหมด</option><option value="y">✅ มีเฉลย</option><option value="n">⬜ ยังไม่มีเฉลย</option></select>
      <select id="k-folder" aria-label="กรองตามแฟ้ม"><option value="">ทุกแฟ้ม</option><option value="-">ยังไม่อยู่ในแฟ้มไหน</option>${folderList().map(f => `<option value="f:${esc(f.name)}">📁 ${esc(f.name)}</option>`).join('')}</select>
      <button id="k-star" aria-pressed="false">★ เฉพาะที่ติดดาว</button>
    </div>
    <div class="pal-chips" id="k-tags"></div>
    <p class="muted" id="k-n"></p><ul class="qlist" id="k-list"></ul>`;
  const $ = s => app.querySelector(s);
  $('#k-q').value = F.text; $('#k-sol').value = F.sol; $('#k-folder').value = F.folder;
  if ($('#k-folder').selectedIndex < 0) { F.folder = ''; $('#k-folder').value = ''; }
  F.tags = F.tags.filter(t => allTags().some(([x]) => x === t));
  const draw = () => {
    const all = Object.entries(allQuestions()).sort((a, b) => isStar('q', b[0]) - isStar('q', a[0]) || byTitle(a, b)); // ติดดาวขึ้นก่อน
    const hit = all.filter(search(F.text)).filter(([id, q]) => F.tags.every(t => q.tags?.includes(t))
      && (!F.sol || hasSolution(q) === (F.sol === 'y')) && (!F.star || isStar('q', id))
      && (!F.folder || (F.folder === '-' ? !foldersOf(id).length : foldersOf(id).includes(F.folder.slice(2)))));
    $('#k-star').classList.toggle('on', F.star); $('#k-star').setAttribute('aria-pressed', F.star);
    $('#k-tags').innerHTML = tagChips(allTags(), F.tags);
    $('#k-tags').querySelectorAll('button').forEach(b => b.onclick = () => { const t = b.dataset.tag, k = F.tags.indexOf(t); k < 0 ? F.tags.push(t) : F.tags.splice(k, 1); draw(); });
    const filtered = F.text || F.tags.length || F.sol || F.star || F.folder;
    $('#k-n').innerHTML = `${hit.length}${filtered ? ` จาก ${all.length}` : ''} ข้อ${filtered ? ' · <button id="k-clear">ล้างตัวกรอง</button>' : ''}`;
    if (filtered) $('#k-clear').onclick = () => { Object.assign(F, { text: '', tags: [], sol: '', star: false, folder: '' }); bankPage(app); };
    $('#k-list').innerHTML = hit.map(([id, q]) => `<li>${starBtn('q', id, q.title)}
        <a href="#/sol/${enc(id)}"><span>${q.images?.length ? '🖼️ ' : ''}${esc(q.title)} ${tagsHTML(q)}${foldersOf(id).length ? `<small class="in-f">📁 ${esc(foldersOf(id).join(', '))}</small>` : ''}</span><small>${solBadge(q)}</small></a>
        ${dev ? `<a href="#/edit/${enc(id)}" class="btn edit" title="แก้ไขโจทย์ แท็ก แฟ้ม และเฉลย" aria-label="แก้ไข ${esc(q.title)}">✏️</a>` : ''}</li>`).join('')
      || `<li class="card">${all.length ? 'ไม่พบโจทย์ที่ตรงกับตัวกรอง' : 'ยังไม่มีโจทย์ในคลัง — กด ＋ เพิ่มโจทย์'}</li>`;
    wireStars($('#k-list'), draw);
  };
  $('#k-q').oninput = e => { F.text = e.target.value; draw(); };
  $('#k-sol').onchange = e => { F.sol = e.target.value; draw(); };
  $('#k-folder').onchange = e => { F.folder = e.target.value; draw(); };
  $('#k-star').onclick = () => { F.star = !F.star; draw(); };
  draw();
}

// ---------- 📁 แฟ้มโจทย์ ----------
export function foldersPage(app) {
  const dev = isDev(), fs = folderList();
  app.innerHTML = `<div class="page-head"><h1>📁 แฟ้มโจทย์</h1>${dev ? '<span class="row-btns"><button id="f-new" class="primary">＋ สร้างแฟ้ม</button></span>' : ''}</div>
    <p class="muted">กดเลือกข้อเพื่อฝึกทำทีละข้อ (เวลาเริ่มจับทันที) หรือกด 📝 สอบทั้งแฟ้ม เพื่อทำทุกข้อแบบจำกัดเวลา</p>${fs.map(f => `
    <details class="folder" open>
      <summary>${starBtn('f', f.name, f.name)} 📁 ${esc(f.name)} <small>${f.items.length} ข้อ</small></summary>
      <ul class="qlist">${f.items.map(([id, q]) => {
        const at = store.attempts(id), last = at.at(-1);
        return `<li><a href="#/q/${enc(id)}"><span>${isStar('q', id) ? '<span class="star-mark">★</span> ' : ''}${q.images?.length ? '🖼️ ' : ''}${esc(q.title)} ${tagsHTML(q)}</span>
          <small>${hasSolution(q) ? '' : 'ยังไม่มีเฉลย · '}${at.length ? `ทำแล้ว ${at.length} ครั้ง ${last.seconds == null ? '' : ` · ล่าสุด ${fmt(last.seconds)}`}` : 'ยังไม่ทำ'}</small></a></li>`;
      }).join('') || '<li class="muted">ยังไม่มีโจทย์ในแฟ้มนี้</li>'}</ul>
      <div class="folder-tools">${f.items.length ? `<a class="btn primary" href="#/exam/${enc(f.name)}">📝 สอบทั้งแฟ้ม</a>` : ''}${dev ? `<button data-add="${esc(f.name)}">＋ เพิ่มโจทย์จากคลัง</button><a class="btn" href="#/folder/${enc(f.name)}">✏️ แก้ไขแฟ้ม</a>` : ''}</div>
    </details>`).join('') || `<p class="card">ยังไม่มีแฟ้ม ${dev ? '— กด ＋ สร้างแฟ้ม แล้วเลือกโจทย์จากคลังมาใส่' : ''}</p>`}`;
  const again = () => { const closed = [...app.querySelectorAll('details.folder')].map(d => !d.open), y = scrollY; foldersPage(app); if (closed.some(Boolean) && closed.length === folderList().length) app.querySelectorAll('details.folder').forEach((d, k) => { d.open = !closed[k]; }); scrollTo(0, y); };
  wireStars(app, () => foldersPage(app));
  app.querySelectorAll('[data-add]').forEach(b => b.onclick = guard(async () => { if (await addToFolder(b.dataset.add)) again(); }));
  if (dev) app.querySelector('#f-new').onclick = guard(async () => {
    const name = (await askText('ชื่อแฟ้มใหม่', { placeholder: 'เช่น กลศาสตร์ท้องฟ้า', ok: 'สร้างแฟ้ม' }))?.trim();
    if (!name) return;
    await updateBank(b => { if (b.folders.some(f => f.name === name)) throw new Error('มีแฟ้มชื่อนี้แล้ว'); b.folders.push({ name, questions: [] }); });
    location.hash = '#/folder/' + enc(name);
  });
}

/** แก้ไขแฟ้ม: เปลี่ยนชื่อ · เพิ่ม/ถอด/เรียงโจทย์ · ลบแฟ้ม (โจทย์ยังอยู่ในคลัง) */
export function folderEditPage(app, name) {
  const f = folderList().find(x => x.name === name);
  if (!f || !isDev()) {
    app.innerHTML = `<a href="#/folders" class="back">← แฟ้มโจทย์</a><h1>📁 ${esc(name)}</h1><p class="card">${f ? 'แก้ไขแฟ้มได้เฉพาะครู/แอดมิน บนคอมที่รัน server' : 'ไม่พบแฟ้มนี้ (อาจเปลี่ยนชื่อหรือลบไปแล้ว)'}</p>`;
    return;
  }
  const again = () => { const y = scrollY; folderEditPage(app, name); scrollTo(0, y); };
  const edit = fn => updateBank(b => { const t = b.folders.find(x => x.name === name); if (!t) throw new Error('ไม่พบแฟ้มนี้แล้ว'); fn(t, b); });
  app.innerHTML = `<a href="#/folders" class="back">← แฟ้มโจทย์</a>
    <div class="page-head"><h1>✏️ แก้ไขแฟ้ม</h1>${starBtn('f', name, name)}</div>
    <div class="card form"><label>ชื่อแฟ้ม <span class="inline-form"><input id="fe-name" value="${esc(name)}"><button id="fe-rename">เปลี่ยนชื่อ</button></span></label></div>
    <div class="page-head"><h2>โจทย์ในแฟ้ม <small>${f.items.length} ข้อ</small></h2><button id="fe-add" class="primary">＋ เพิ่มโจทย์จากคลัง</button></div>
    <ul class="qlist">${f.items.map(([id, q], k) => `<li>
        <a href="#/sol/${enc(id)}"><span>${esc(q.title)} ${tagsHTML(q)}</span><small>${solBadge(q)}</small></a>
        <button data-mv="-1" data-id="${esc(id)}" ${k ? '' : 'disabled'} title="เลื่อนขึ้น" aria-label="เลื่อน ${esc(q.title)} ขึ้น">↑</button><button data-mv="1" data-id="${esc(id)}" ${k < f.items.length - 1 ? '' : 'disabled'} title="เลื่อนลง" aria-label="เลื่อน ${esc(q.title)} ลง">↓</button>
        <button data-out="${esc(id)}" class="danger" title="ถอดออกจากแฟ้ม (โจทย์ยังอยู่ในคลัง)">ถอดออก</button></li>`).join('') || '<li class="card">ยังไม่มีโจทย์ในแฟ้มนี้ — กด ＋ เพิ่มโจทย์จากคลัง</li>'}</ul>
    <div class="actions"><button id="fe-del" class="danger">🗑 ลบแฟ้มนี้</button></div>`;
  const $ = s => app.querySelector(s);
  wireStars(app, again);
  $('#fe-add').onclick = guard(async () => { if (await addToFolder(name)) again(); });
  $('#fe-rename').onclick = guard(async () => {
    const to = $('#fe-name').value.trim(); if (!to || to === name) return;
    const star = isStar('f', name);
    await edit((t, b) => { if (b.folders.some(x => x.name === to)) throw new Error('มีแฟ้มชื่อนี้แล้ว'); t.name = to; });
    if (star !== isStar('f', to)) toggleStar('f', to);
    toast('เปลี่ยนชื่อแฟ้มแล้ว ✓'); location.replace('#/folder/' + enc(to));
  });
  $('#fe-name').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) $('#fe-rename').click(); };
  app.querySelectorAll('[data-out]').forEach(b => b.onclick = guard(async () => {
    await edit(t => { t.questions = t.questions.filter(i => i !== b.dataset.out); }); toast('ถอดออกจากแฟ้มแล้ว — โจทย์ยังอยู่ในคลัง'); again();
  }));
  app.querySelectorAll('[data-mv]').forEach(b => b.onclick = guard(async () => {
    const other = f.ids[f.ids.indexOf(b.dataset.id) + +b.dataset.mv];
    await edit(t => { const i = t.questions.indexOf(b.dataset.id), j = t.questions.indexOf(other); if (i >= 0 && j >= 0) [t.questions[i], t.questions[j]] = [t.questions[j], t.questions[i]]; }); again();
  }));
  $('#fe-del').onclick = guard(async () => {
    if (!(await ask(`ลบแฟ้ม "${name}"?\nโจทย์ ${f.items.length} ข้อในแฟ้มไม่ถูกลบ ยังอยู่ในคลังโจทย์`, { ok: '🗑 ลบแฟ้ม', danger: true }))) return;
    await updateBank(b => { b.folders = b.folders.filter(x => x.name !== name); }); toast('ลบแฟ้มแล้ว'); location.hash = '#/folders';
  });
}
