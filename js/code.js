// 🧩 หน้าเขียนโค้ดในเว็บ — ใช้แทน VS Code ได้ (คอม/มือถือ/แท็บเล็ต)
// (#/code/new = เขียน presentation ใหม่ อยู่ใน builder.js)
// #/code/scenes/ชื่อ.js       = แก้ไฟล์ฉาก
// #/code/questions/ชื่อ.js    = แก้ไฟล์โจทย์+เฉลยเป็นโค้ด (lessons/ ก็ได้)
// บันทึกลงไฟล์ได้เมื่อรัน server.js · ไม่มี server → บันทึกแบบร่าง / ดาวน์โหลดไฟล์ได้
import { esc, toast, ask } from './util.js';
import { api, isDev, loadQuestions, loadLessons } from './data.js';
import { playScene, stopScene, bumpScenes } from './scenes.js';
import { slideshow } from './practice.js';
import { codeEditor, importCode } from './codeedit.js';
import { draftBar, draftKey, takeOpenDraft } from './drafts.js';

export const FILE_RE = /^(scenes|questions|lessons)\/([\w-]+)\.js$/;
const SCENE_RE = /^[A-Za-z][A-Za-z0-9_]{0,40}$/;

// ปุ่มแทรกคำสั่ง (ฉาก) — กดแล้วได้โค้ดสำเร็จรูปที่ตำแหน่งเคอร์เซอร์
export const SNIPPETS = [
  ['✨ ดาวพื้นหลัง', 's.stars();'],
  ['⚪ วงกลม', "const c = s.circle(320, 180, 40, { fill: s.color.accent });\nawait s.grow(c);"],
  ['⭐ ดาว', 'const st = s.star(320, 180, 20);\nawait s.grow(st);'],
  ['🔤 ข้อความ', "await s.write(s.text(320, 60, 'ข้อความ', { size: 24 }));"],
  ['∑ สมการ', "await s.write(s.tex(320, 120, 'F = \\\\frac{G M m}{r^2}', { size: 30 }));"],
  ['➖ เส้น/ลูกศร', 'const ar = s.arrow(120, 300, 520, 300, { stroke: s.color.muted });\nawait s.draw(ar, 1);'],
  ['➡️ เลื่อน', 'await s.moveTo(c, 500, 180, 1.2);'],
  ['🪐 วงโคจร', 'const o = s.orbit({ e: 0.5 });\nawait s.all(s.draw(o.path, 1.2), s.grow(o.sun));\ns.loop(t => o.place(o.ast, t / 6));'],
  ['🔁 loop', 's.loop(t => {\n  // t = วินาที (นับต่อข้ามสไลด์)\n});'],
  ['⏱ รอ', 'await s.wait(1);'],
  ['▶▶ พร้อมกัน', 'await s.all(s.grow(a), s.grow(b));'],
];

const parseParams = t => (t.trim() ? JSON.parse(t.replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":').replace(/'/g, '"')) : {});

export function codePage(app, rel) {
  let stop = () => {};
  const start = init => { stop(); stop = page(app, rel, init, start) || (() => {}); };
  const opened = takeOpenDraft('code');
  start(opened ? { key: opened.key, ...opened.d.data } : null);
  return () => stop();
}

function page(app, rel, init, restart) {
  const isNew = !rel;
  const m = rel?.match(FILE_RE);
  if (!isNew && !m) { app.innerHTML = '<h1>🛰️ ไม่พบไฟล์</h1><a href="#/scenes">← ฉากทั้งหมด</a>'; return; }
  const dir = isNew ? 'scenes' : m[1], isScene = dir === 'scenes';
  const dev = isDev();
  let savedCode = null, dirty = false, timer, stopShow = () => {};
  let name = init?.name || (isNew ? '' : m[2]);
  const fileOf = () => `${dir}/${name || 'newScene'}.js`;

  const onBeforeUnload = e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', onBeforeUnload);
  let edRef = null;
  const cleanup = () => {
    clearTimeout(timer); stopShow(); stopScene(); edRef?.destroy();
    document.querySelector('.palette-wrap')?.remove();
    document.body.classList.remove('wide');
    window.removeEventListener('beforeunload', onBeforeUnload);
  };

  app.innerHTML = '<p class="muted">กำลังโหลดโค้ด...</p>';
  (async () => {
    const text = await fetch(isNew ? 'scenes/_template.js' : rel, { cache: 'no-store' }).then(r => (r.ok ? r.text() : null)).catch(() => null);
    if (text == null && !init) { app.innerHTML = `<h1>🛰️ ไม่พบไฟล์ ${esc(rel)}</h1><a href="#/scenes">← ฉากทั้งหมด</a>`; return; }
    savedCode = isNew ? null : text;
    render(init?.code ?? text ?? '');
  })();

  function render(code) {
    document.body.classList.add('wide');
    const back = isScene ? ['#/scenes', 'ฉากทั้งหมด'] : dir === 'lessons' ? ['#/teach', 'การสอน'] : ['#/bank', 'คลังโจทย์'];
    app.innerHTML = `
      <a href="${back[0]}" class="back">← ${back[1]}</a>
      <div class="page-head"><h1>🧩 ${isNew ? 'เขียนฉากใหม่' : esc(rel)}</h1>
        <span class="row-btns">
          ${isScene ? '<button id="c-blocks" title="แปลงโค้ดนี้เป็นบล็อกแล้วแก้ต่อแบบไม่เขียนโค้ด (สลับกลับได้)">🎨 สลับเป็นบล็อก</button>' : ''}
          ${dev ? `<button id="c-vscode" title="${isNew ? 'บันทึกเป็นไฟล์ก่อน แล้วเปิดใน VS Code' : 'เปิดไฟล์นี้ใน VS Code'}">🧩 เปิดใน VS Code</button>` : ''}
          <a class="btn" href="#/guide" target="_blank">📖 คู่มือคำสั่ง</a>
        </span></div>
      <div id="c-draft"></div>
      ${dev ? '' : '<p class="card draft-note">📱 ตอนนี้ไม่ได้ต่อกับคอม (ไม่ได้รัน server.js) — เขียนและลองเล่นได้ตามปกติ แต่<b>บันทึกลงไฟล์ไม่ได้</b> · กด <b>📝 บันทึกแบบร่าง</b> เก็บไว้ แล้วไปเปิดบนคอมเพื่อบันทึกลงไฟล์ (ย้ายเครื่องด้วย 📤 ส่งออก ในหน้า 📝 แบบร่าง)</p>'}
      ${isNew ? `<div class="card form"><label>ชื่อฉาก <small>ภาษาอังกฤษ ไม่มีเว้นวรรค เช่น parallax, lightCurve</small>
        <input id="c-name" class="mono" placeholder="เช่น lightCurve"></label></div>` : ''}
      <div class="code-page ${isScene ? '' : 'data'}">
        <div class="code-left">
          ${isScene ? `<div class="snips"><button id="c-pal" class="primary" title="ค้นหาคำสั่งทั้งหมด พร้อมคำอธิบาย (Ctrl+K)">🔍 ค้นหาคำสั่ง <kbd>Ctrl+K</kbd></button>${SNIPPETS.map(([l], i) => `<button data-snip="${i}">${l}</button>`).join('')}</div>` : ''}
          <div id="c-ed"></div>
          <p class="muted tip">✨ พิมพ์แล้วมีคำสั่งแนะนำขึ้นใต้เคอร์เซอร์ (พิมพ์ไทยได้ เช่น <code>รอ</code> → await) · ↑↓ เลือก · Enter/Tab แทรก
            · <b>Ctrl+Space</b> = เปิดคำแนะนำ · <b>Ctrl+K</b> = ค้นหาพร้อมคำอธิบาย
            · Ctrl+Enter = เล่น · Ctrl+S = บันทึก · Tab = เยื้อง</p>
        </div>
        <div class="code-right">
          ${isScene ? `<div class="slides"><div class="stage"><svg id="c-svg"></svg><button class="replay" title="เล่นใหม่">↻</button></div></div>
            <div class="b-bar"><label class="params">ค่าที่ส่งให้ฉาก <input id="c-params" class="mono" placeholder="เช่น { d: 10 }"></label>
              <label class="chk"><input type="checkbox" id="c-auto" checked> เล่นใหม่ขณะพิมพ์</label></div>`
            : '<div id="c-show"></div>'}
          <div id="c-err" class="card warn" hidden></div>
        </div>
      </div>
      <div class="actions sticky">
        <button id="c-run">▶ เล่น</button>
        ${dev ? '<button id="c-save" class="primary">💾 บันทึกลงไฟล์</button>' : ''}
        <button id="c-draft-btn" class="${dev ? '' : 'primary'}">📝 บันทึกแบบร่าง</button>
        <button id="c-copy">📋 คัดลอก</button>
        <button id="c-dl" title="ดาวน์โหลดเป็นไฟล์ .js">⬇ ดาวน์โหลด</button>
        <span class="muted" id="c-state"></span>
      </div>`;

    const $ = q => app.querySelector(q);
    if ($('#c-name')) { $('#c-name').value = name; $('#c-name').oninput = e => { name = e.target.value.trim(); dirty = true; }; }

    const bar = draftBar($('#c-draft'), {
      key: init?.key || draftKey('code', isNew ? null : rel), type: 'code',
      onOpen: data => restart({ key: bar.key, ...data }),
    });
    if (init) bar.markLoaded();

    const ed = codeEditor($('#c-ed'), code, {
      onChange: () => { dirty = true; state(); if (!isScene || $('#c-auto').checked) { clearTimeout(timer); timer = setTimeout(run, 900); } },
      onRun: run,
      onSave: () => (dev ? save() : saveDraft()),
    });
    const state = () => { $('#c-state').textContent = dirty ? '● ยังไม่ได้บันทึก' : ''; };
    dirty = !!init && init.code !== savedCode; state();

    app.querySelectorAll('[data-snip]').forEach(b => b.onclick = () => ed.insert(SNIPPETS[+b.dataset.snip][1]));
    edRef = ed;
    $('#c-pal')?.addEventListener('click', () => ed.palette());
    $('#c-run').onclick = run;
    if (isScene) {
      $('.replay').onclick = run;
      $('#c-params').value = init?.params || '';
      $('#c-params').onchange = run;
    }
    $('#c-save')?.addEventListener('click', save);
    $('#c-draft-btn').onclick = saveDraft;
    $('#c-copy').onclick = async () => { await navigator.clipboard.writeText(ed.value); toast('คัดลอกโค้ดแล้ว'); };
    $('#c-dl').onclick = () => {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ed.value], { type: 'text/javascript' })), download: fileOf().split('/')[1] });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    // สลับไปหน้าบล็อกพร้อมโค้ดที่แก้ค้างอยู่
    $('#c-blocks')?.addEventListener('click', () => {
      sessionStorage.setItem('to-blocks', JSON.stringify({ name, code: ed.value, isNew, dirty }));
      dirty = false; location.hash = isNew ? '#/scene/new' : '#/scene/' + encodeURIComponent(name);
    });
    // ฉากใหม่ยังไม่มีไฟล์ → บันทึกก่อน · แก้ค้างไว้ → ถามว่าจะบันทึกก่อนไหม (VS Code อ่านจากไฟล์)
    $('#c-vscode')?.addEventListener('click', async () => {
      if (isNew) {
        if (!SCENE_RE.test(name)) { toast('ตั้งชื่อฉากก่อน (ภาษาอังกฤษ ไม่มีเว้นวรรค) แล้วกดอีกครั้ง — ระบบจะบันทึกเป็นไฟล์แล้วเปิดใน VS Code', 'err'); $('#c-name')?.focus(); return; }
      } else if (dirty && await ask('โค้ดที่แก้ในเว็บยังไม่ได้บันทึก — บันทึกลงไฟล์ก่อนเปิดใน VS Code ไหม?', { ok: '💾 บันทึกก่อน', cancel: 'เปิดไฟล์เดิม' })) {
        if (!(await save())) return;
      }
      const target = fileOf();
      if (isNew && !(await save())) return;
      api(`open?path=${target}`, { method: 'POST' }).then(() => toast('เปิดใน VS Code แล้ว — แก้แล้วกด Ctrl+S หน้าเว็บนี้จะอัปเดตเอง', 'info')).catch(e => toast(e.message, 'err'));
    });

    // ---------- เล่น ----------
    async function run() {
      clearTimeout(timer);
      const err = $('#c-err'); err.hidden = true;
      const fail = e => { err.hidden = false; err.innerHTML = `⚠ โค้ดมีข้อผิดพลาด: <code>${esc(e.message)}</code>`; };
      let mod;
      try { mod = await importCode(ed.value, fileOf()); } catch (e) { fail(e); return; }
      if (isScene) {
        if (typeof mod.default !== 'function') { fail(new Error('ไม่พบ export default async function (s) { ... }')); return; }
        let params = {};
        try { params = parseParams($('#c-params').value); } catch { fail(new Error('"ค่าที่ส่งให้ฉาก" เขียนไม่ถูก (ตัวอย่าง { d: 10 })')); return; }
        playScene(mod.default, $('#c-svg'), params);
      } else {
        const q = mod.default;
        if (!q || !Array.isArray(q.steps)) { fail(new Error('ไฟล์ต้องมี export default { title, steps: [...] }')); return; }
        stopShow(); stopShow = slideshow($('#c-show'), q);
      }
    }

    // ---------- บันทึก ----------
    function check() {
      if (isNew && !SCENE_RE.test(name)) { toast('ตั้งชื่อฉากเป็นภาษาอังกฤษ ไม่มีเว้นวรรค เช่น lightCurve', 'err'); $('#c-name')?.focus(); return false; }
      return true;
    }
    async function save() {
      if (!check()) return false;
      try {
        await api(`file?path=${encodeURIComponent(fileOf())}${isNew ? '&new=1' : ''}${name.startsWith('_') ? '&helper=1' : ''}`, { method: 'POST', body: ed.value });
        savedCode = ed.value; dirty = false; state(); bar.clear();
        if (isScene) { bumpScenes(); window.dispatchEvent(new Event('scenes-changed')); }
        else await (dir === 'lessons' ? loadLessons() : loadQuestions());
        toast(`บันทึกลง ${fileOf()} แล้ว ✓`);
        if (isNew) location.hash = '#/code/' + fileOf();
        return true;
      } catch (e) { toast(e.message, 'err'); return false; }
    }
    function saveDraft() {
      bar.save(isNew ? null : rel, isNew ? (name || 'ฉากใหม่') : rel, { name, code: ed.value, params: $('#c-params')?.value || '' });
    }

    run();
  }

  return cleanup;
}
