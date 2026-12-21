// 📽 ตัวช่วยสร้าง presentation (หลายสไลด์) แบบไม่ต้องเขียนโค้ด หรือเขียนโค้ดก็ได้
// เลือกบล็อกทีละอัน → ได้โค้ดเป็นไฟล์ scenes/<ชื่อ>.js · สลับไปแก้เป็นโค้ดแล้วสลับกลับมาได้
// รายการบล็อกและการแปลงโค้ด↔บล็อกอยู่ใน blocks.js · ไฟล์นี้คือหน้าตาและการใช้งาน
import { api, isDev, allDecks, loadDecks, loadQuestions, loadLessons, sceneUsers } from './data.js';
import { draftBar, draftKey, takeOpenDraft, drafts } from './drafts.js';
import { esc, tex, toast, ask } from './util.js';
import { playScene, stopScene, sceneList, bumpScenes } from './scenes.js';
import { codeEditor, importCode } from './codeedit.js';
import { animOpts } from './anim.js';
import { uploadImage } from './editor.js';
import { slideshow } from './practice.js';
import { SNIPPETS } from './code.js';
import { CATS, COLORS, CMDS, TEMPLATES, fromTemplate, dimOf, choices, newBlock, nextId, termsAt, termKeys, splitTerms, parseExpr, problem, generate, parseCode, hydrate, isBuilderCode } from './blocks.js';

/** ลบไฟล์ภาพของหน้าใน presentation (เฉพาะที่สร้างมากับ presentation นั้น และไม่มีที่อื่นใช้) */
const ownScenes = (deck, names) => [...new Set(names)].filter(n => n && new RegExp(`^${deck}_\\d+$`).test(n) && !sceneUsers(n, deck).length);
const removeScenes = async names => { for (const n of names) await api('scene?name=' + encodeURIComponent(n), { method: 'DELETE' }); };
const reloadAll = () => Promise.all([loadQuestions(), loadLessons(), loadDecks()]);

// ---------------------------------------------------------------- หน้ารายการ presentation
export function scenesPage(app) {
  let dead = false;
  app.innerHTML = '<p class="muted">กำลังโหลด...</p>';
  (async () => {
    const dev = isDev(), decks = Object.entries(allDecks()), inDeck = new Set(decks.flatMap(([, d]) => (d.steps || []).map(s => s.scene)));
    const list = (await sceneList()).filter(sc => !inDeck.has(sc.name)); // หน้าของ presentation แก้ในตัว presentation
    if (dead) return;
    app.innerHTML = `
      <a href="#/questions" class="back">← โจทย์</a>
      <div class="page-head"><h1>📽 Presentation</h1>
        <span class="row-btns"><a href="#/code/new" class="btn">🧩 เขียนด้วยโค้ด</a><a href="#/scene/new" class="btn primary">＋ สร้าง presentation</a></span></div>
      <p class="muted">1 presentation = หลายสไลด์ต่อกัน · ใส่เป็นเฉลยหรือบทเรียนได้ทั้งชุดในหน้าแก้โจทย์</p>
      <ul class="qlist">${decks.map(([n, d]) => `<li><a href="#/deck/${encodeURIComponent(n)}"><span>📽 <b>${esc(n)}</b> ${d.title && d.title !== n ? esc(d.title) : ''}</span><small>${d.steps?.length || 0} สไลด์</small></a>
        <a class="btn edit" href="#/deck-edit/${encodeURIComponent(n)}" title="แก้ presentation" aria-label="แก้ presentation ${esc(n)}">🎨</a>${dev ? `<button class="btn edit" data-rmdeck="${esc(n)}" title="ลบ presentation" aria-label="ลบ presentation ${esc(n)}">🗑</button>` : ''}</li>`).join('') || '<li class="card">ยังไม่มี presentation — กด ＋ สร้าง presentation</li>'}</ul>
      ${list.length ? `<h2>🎬 ภาพเคลื่อนไหวเดี่ยว <small>ไม่ได้อยู่ใน presentation ไหน</small></h2>
      <p class="muted">กดชื่อเพื่อดูตัวอย่าง · 🎨 = เปิดแก้ แล้วกด ＋ เพิ่มหน้า ให้กลายเป็น presentation ได้ · 🧩 = แก้เป็นโค้ด</p>
      <div class="slides"><div class="stage"><svg id="sc-prev"></svg></div></div>
      <ul class="qlist" style="margin-top:14px">${list.map(sc => `<li>
          <button class="qbtn" data-play="${esc(sc.name)}"><span><b>${esc(sc.name)}</b></span><small>${esc(sc.desc)}</small></button>
          <a class="btn edit" href="#/scene/${encodeURIComponent(sc.name)}" title="แก้แบบบล็อก" aria-label="แก้ ${esc(sc.name)} แบบบล็อก">🎨</a>
          <a class="btn edit" href="#/code/scenes/${esc(sc.name)}.js" title="แก้โค้ดในเว็บ" aria-label="แก้โค้ด ${esc(sc.name)}">🧩</a>${dev ? `<button class="btn edit" data-rmscene="${esc(sc.name)}" title="ลบ" aria-label="ลบ ${esc(sc.name)}">🗑</button>` : ''}</li>`).join('')}</ul>` : ''}`;
    const del = fn => async () => { try { await reloadAll(); await fn(); } catch (e) { toast(e.message, 'err'); await reloadAll(); if (!dead) { stopScene(); scenesPage(app); } } };
    app.querySelectorAll('[data-rmdeck]').forEach(b => b.onclick = del(async () => {
      const n = b.dataset.rmdeck, names = (allDecks()[n]?.steps || []).map(s => s.scene).filter(Boolean), own = ownScenes(n, names), used = [...new Set(names.flatMap(x => sceneUsers(x, n)))];
      if (!(await ask(`ลบ presentation "${n}"${own.length ? ` และไฟล์ภาพ ${own.length} หน้า` : ''}? กู้คืนไม่ได้${used.length ? `\nที่ใช้อยู่ใน ${used.join(', ')} ยังเล่นได้เหมือนเดิม (เก็บไฟล์ภาพหน้าที่ใช้ไว้)` : ''}`, { ok: '🗑 ลบ', danger: true }))) return;
      await api('deck?name=' + encodeURIComponent(n), { method: 'DELETE' }); await removeScenes(own);
      drafts.remove(draftKey('builder', 'deck:' + n)); await loadDecks(); toast('ลบ presentation แล้ว'); if (!dead) { stopScene(); scenesPage(app); }
    }));
    app.querySelectorAll('[data-rmscene]').forEach(b => b.onclick = del(async () => {
      const n = b.dataset.rmscene, used = sceneUsers(n);
      if (!(await ask(`ลบ "${n}" (scenes/${n}.js)? กู้คืนไม่ได้${used.length ? `\n⚠ ยังใช้อยู่ใน ${used.join(', ')} — สไลด์นั้นจะเล่นภาพไม่ได้` : ''}`, { ok: '🗑 ลบ', danger: true }))) return;
      await removeScenes([n]); drafts.remove(draftKey('builder', n)); drafts.remove(`code:scenes/${n}.js`); toast('ลบแล้ว'); if (!dead) { stopScene(); scenesPage(app); }
    }));
    const svg = app.querySelector('#sc-prev');
    app.querySelectorAll('[data-play]').forEach(b => b.onclick = () => playScene(b.dataset.play, svg));
    if (list[0]) playScene(list[0].name, svg);
  })();
  return () => { dead = true; stopScene(); };
}

// ---------------------------------------------------------------- หน้าสร้าง/แก้ presentation
// ของใหม่ = presentation เสมอ (decks/<ชื่อ>.js + scenes/<ชื่อ>_1.js, _2.js, ...) · ภาพเดี่ยวเดิมเปิดแก้ได้ และเพิ่มหน้าแล้วกลายเป็น presentation
// codeFirst = เริ่มที่โหมดโค้ด (#/code/new)
// page = { code (null = ยังว่าง), scene: ชื่อไฟล์ฉากที่มีอยู่แล้ว, tab, hist, hi }
export function builderPage(app, name, isDeck = false, codeFirst = false) {
  let stop = () => {}, dead = false;
  const deck = { name: name || '', isNew: !name, isDeck, codeFirst, pages: [], cur: 0, dirty: false, key: draftKey('builder', isDeck ? 'deck:' + name : name), loaded: false };
  deck.open = k => { if (dead) return; stop(); deck.cur = Math.max(0, Math.min(k, deck.pages.length - 1)); stop = builderInner(app, deck) || (() => {}); };
  // เปิดแบบร่าง (รุ่นเก่าเก็บหน้าเดียว: code หรือ model)
  deck.load = data => {
    deck.pages = data.pages ? data.pages.map(p => ({ ...p })) : [{ code: data.code ?? (data.model ? generate(hydrate(data.model)) : null), tab: data.tab || (codeFirst ? 'code' : undefined), scene: isDeck ? null : name || null }];
    if (deck.isNew) deck.name = data.name || '';
    deck.loaded = true; deck.dirty = true; deck.open(data.cur || 0);
  };
  const opened = takeOpenDraft('builder', 'code');
  let from = null; // โค้ดที่ส่งมาจากหน้าเขียนโค้ด (ปุ่ม 🎨 สลับเป็นบล็อก)
  try { from = JSON.parse(sessionStorage.getItem('to-blocks')); } catch { /* ไม่มี */ }
  sessionStorage.removeItem('to-blocks');
  if (from && (isDeck || (from.isNew ? !!name : from.name !== name))) from = null;
  const read = sc => fetch(`scenes/${encodeURIComponent(sc)}.js`, { cache: 'no-store' }).then(r => (r.ok ? r.text() : null)).catch(() => null);
  (async () => {
    if (opened) { deck.key = opened.key; deck.load(opened.d.data); return; }
    if (from) { deck.name = from.name || ''; deck.dirty = !!from.dirty; deck.pages = [{ code: from.code, scene: name }]; }
    else if (isDeck) {
      deck.pages = await Promise.all(allDecks()[name].steps.map(async s => ({ code: s.scene ? await read(s.scene) : null, scene: s.scene || null, step: s })));
      const lost = deck.pages.filter(p => p.scene && p.code == null); // ไฟล์ฉากถูกลบไปแล้ว → เป็นหน้าว่าง
      let at = null; try { at = JSON.parse(sessionStorage.getItem('deck-at')); } catch { /* ไม่มี */ } // เพิ่งกดบันทึก → อยู่หน้าเดิม โหมดเดิม
      sessionStorage.removeItem('deck-at');
      if (at?.name === name) { deck.cur = at.cur; deck.pages.forEach((p, i) => { p.tab = at.tabs[i]; }); }
      if (lost.length) { toast(`ไม่พบไฟล์ฉาก: ${lost.map(p => p.scene).join(', ')} — เปิดเป็นหน้าว่าง`, 'err'); lost.forEach(p => { p.scene = null; }); }
    } else if (name) {
      const code = await read(name);
      if (code == null) { if (!dead) app.innerHTML = `<h1>ไม่พบฉาก ${esc(name)}</h1><a href="#/scenes">← ฉากทั้งหมด</a>`; return; }
      deck.pages = [{ code, scene: name }];
    } else deck.pages = [codeFirst ? { code: (await read('_template'))?.replace(/desc: '[^']*'/, "desc: ''") ?? null, scene: null, tab: 'code' } : { code: null, scene: null, tpl: true }];
    deck.open(deck.cur);
  })();
  return () => { dead = true; stop(); };
}

/** ข้อความใต้ภาพของหน้า = desc ในโค้ด */
const pageDesc = code => { const m = (code || '').match(/\bdesc:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/); if (!m) return ''; try { return m[1][0] === '"' ? JSON.parse(m[1]) : m[1].slice(1, -1).replace(/\\(.)/g, '$1'); } catch { return ''; } };

/** 📽 ดู presentation */
export function deckPage(app, name) {
  const d = allDecks()[name];
  app.innerHTML = `<a href="#/scenes" class="back">← presentation ทั้งหมด</a><div class="page-head"><h1>📽 ${esc(name)}</h1><a class="btn" href="#/deck-edit/${encodeURIComponent(name)}">🎨 แก้</a></div><div id="slides"></div>`;
  return slideshow(app.querySelector('#slides'), d);
}

const r2 = v => Math.round(v * 100) / 100;
const summary = (model, c) => {
  const d = CMDS[c.type], q = d.fields.find(a => ['text', 'tex', 'terms', 'expr'].includes(a.t) && a.k !== 'name' && !a.adv && (!a.when || a.when(c.v)));
  const ob = d.fields.find(a => a.t === 'obj' && (!a.when || a.when(c.v))), o = ob && choices(model, model.cmds.indexOf(c), ob.kinds).find(a => String(a.id) === String(c.v[ob.k]));
  if (o && !d.kind) return '→ ' + o.label + (q ? ' : ' + c.v[q.k] : '');
  return q && c.v[q.k] ? c.v[q.k] : (c.v.name !== d.label && c.v.name) || (d.fields.some(a => a.k === 'sec') ? `${c.v.sec} วินาที` : '');
};

function builderInner(app, deck) {
  const { name, isNew } = deck, dev = isDev(), page = deck.pages[deck.cur];
  let model = hydrate({}), tab = 'blocks', notice = '', bar;
  let dirty = deck.dirty, active = null, timer, runNo = 0, stage = null, ed = null, cat = null, speed = 1, libOpen = false, tplOpen = false;
  let errAt = null; // { id, msg } บล็อกที่เล่นแล้วผิดพลาด
  const cardEds = [];
  const cleanups = [() => stopScene(), () => document.body.classList.remove('wide'), () => clearTimeout(timer), () => { runNo = -1; animOpts.speed = 1; }, () => ed?.destroy(), () => cardEds.forEach(e => e.destroy())];
  const listen = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); cleanups.push(() => t.removeEventListener(ev, fn, o)); };
  listen(window, 'beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  listen(window, 'keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || !app.querySelector('.builder')) return;
    const k = e.key.toLowerCase();
    if (k === 's' && tab === 'blocks') { e.preventDefault(); dev ? save() : saveDraft(); }
    if (tab !== 'blocks' || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range') return;
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); travel(-1); }
    if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); travel(1); }
  });

  // ---------- ย้อนกลับ / ทำซ้ำ ----------
  const hist = []; let hi = -1, lastKey = '', lastT = 0;
  const snap = () => JSON.stringify({ cmds: model.cmds, mode: model.mode });
  function remember(key = '') {
    const s = snap(); if (hist[hi] === s) return;
    const merge = key && key === lastKey && Date.now() - lastT < 1200 && hi > 0; // พิมพ์ช่องเดิมต่อเนื่อง = ก้าวเดียว
    hist.length = hi + 1;
    if (merge) hist[hi] = s; else { hist.push(s); if (hist.length > 120) hist.shift(); hi = hist.length - 1; }
    lastKey = key; lastT = Date.now(); undoBtns();
  }
  function travel(d) {
    if (!hist[hi + d]) return;
    hi += d; lastKey = ''; Object.assign(model, JSON.parse(hist[hi])); dirty = true;
    if (!model.cmds.some(c => c.id === active)) active = null;
    undoBtns(); modeUI(); renderList(); schedule();
  }
  const undoBtns = () => { const u = app.querySelector('#b-undo'), r = app.querySelector('#b-redo'); if (u) { u.disabled = hi <= 0; r.disabled = hi >= hist.length - 1; } };

  // ---------- โหลด ----------
  (async () => {
    await null; // รอให้ฟังก์ชันด้านล่างพร้อมก่อน
    const code = page.code;
    if (code != null) {
      if (page.tab === 'code') tab = 'code';
      try {
        const r = parseCode(code); model = r.model;
        const own = model.cmds.filter(c => c.type === 'custom').length;
        if (tab === 'code') { /* ดูเป็นโค้ดอยู่ ไม่ต้องบอกเรื่องบล็อก */ } else if (!isBuilderCode(code)) notice = `ฉากนี้เขียนด้วยโค้ด — แบ่งเป็นบล็อก 🧩 ให้ ${own} ส่วน (ทำงานเหมือนเดิม) · เพิ่มบล็อกอื่นต่อท้ายหรือแทรกตรงกลางได้${dirty ? '' : ' · ไฟล์จริงยังไม่เปลี่ยนจนกว่าจะกดบันทึก'}`;
        else if (r.stats.custom || r.stats.changed) notice = backMsg(r.stats);
      } catch (e) { tab = 'code'; notice = 'โค้ดหน้านี้ยังเปิดเป็นบล็อกไม่ได้ จึงเปิดเป็นโค้ดให้: ' + e.message; }
    } else { if (page.tab === 'code') tab = 'code'; model = fromTemplate(TEMPLATES[page.three ? TEMPLATES.findIndex(t => t.mode === '3d') : 0]); tplOpen = !!page.tpl; }
    if (page.hist) { hist.push(...page.hist); hi = page.hi; remember(); } else { hist.push(snap()); hi = 0; }
    render(tab === 'code' ? code : null);
  })();
  const backMsg = s => `อ่านโค้ดกลับเป็นบล็อกแล้ว — เหมือนเดิม ${s.kept}${s.changed ? ` · อัปเดตค่าตามโค้ด ${s.changed}` : ''}${s.custom ? ` · ส่วนที่เขียนเองเก็บเป็นบล็อก 🧩 ${s.custom}` : ''}`;

  // ---------- หน้า ----------
  const $ = q => app.querySelector(q);
  function render(code) {
    document.body.classList.add('wide');
    app.innerHTML = `
      <div class="b-top"><h1>${isNew ? (deck.codeFirst ? '🧩 เขียน presentation ใหม่' : '📽 สร้าง presentation ใหม่') : (deck.isDeck ? '📽 แก้ presentation ' : '🎨 แก้ภาพ ') + esc(name)}</h1><a href="#/scenes" class="back">← presentation ทั้งหมด</a></div>
      <div id="b-draft"></div>
      ${dev ? '' : '<p class="card draft-note">📱 ตอนนี้ไม่ได้ต่อกับคอม (ไม่ได้รัน server.js) — สร้างและลองเล่นได้ตามปกติ แต่<b>บันทึกลงไฟล์ไม่ได้</b> · กด <b>📝 บันทึกแบบร่าง</b> เก็บไว้ แล้วไปเปิดบนคอมเพื่อบันทึกลงไฟล์</p>'}
      <p class="card draft-note" id="b-notice" ${notice ? '' : 'hidden'}></p>
      <div class="b-tools">
        <span class="seg" id="b-tab" role="group" aria-label="วิธีสร้าง"><button data-tab="blocks">🎨 บล็อก</button><button data-tab="code">🧩 โค้ด</button></span>
        <span class="seg blocks-only" id="b-mode" role="group" aria-label="มิติ"><button data-mode="2d">✏️ 2 มิติ</button><button data-mode="3d">🧊 3 มิติ</button></span>
        <span class="blocks-only"><button id="b-undo" title="ย้อนกลับ (Ctrl+Z)">↶ ย้อนกลับ</button> <button id="b-redo" title="ทำซ้ำ (Ctrl+Y)">↷</button></span>
        <button id="b-tpl-btn" class="blocks-only">📋 ฉากตัวอย่าง</button>
        <span class="code-only row-btns">${dev ? '<button id="b-vscode" title="บันทึกก่อน แล้วเปิดไฟล์ของหน้านี้ใน VS Code">🧩 เปิดใน VS Code</button>' : ''}<button id="b-copy">📋 คัดลอกโค้ด</button><a class="btn" href="#/guide" target="_blank">📖 คู่มือคำสั่ง</a></span>
      </div>
      <div class="b-pages" id="b-pages" role="group" aria-label="หน้าใน presentation"></div>
      <div id="b-tpl" class="card" hidden></div>
      <div class="builder">
          <div class="b-lib blocks-only" id="b-lib">
            <div class="b-libhead"><b>＋ เพิ่มบล็อก</b><small class="muted" id="b-where"></small><button id="b-libx" title="ปิด">✕</button></div>
            <input id="b-q" type="search" placeholder="🔍 ค้นหา เช่น วงกลม, ย้ายข้าง, กล้อง, หลุมดำ" autocomplete="off">
            <div class="pal-chips" id="b-cats"></div>
            <div id="b-items"></div>
          </div>
        <div class="b-stage">
          <div class="slides"><div class="stage b-wrap"><svg id="b-svg"></svg><svg id="b-grid" viewBox="0 0 640 360"></svg><svg id="b-hand" viewBox="0 0 640 360"></svg>
            <div class="b-cam" hidden><button id="b-usecam" class="primary"></button></div>
            <div class="b-zoom" hidden><button data-z="1.25" title="ซูมเข้า">＋</button><button data-z="0.8" title="ซูมออก">－</button></div></div></div>
          <div class="b-bar">
            <button id="b-play" class="primary" title="เล่นตั้งแต่ต้น">▶ เล่นทั้งหมด</button>
            <button id="b-play1" class="blocks-only" title="ข้ามไปเล่นตั้งแต่บล็อกที่เลือก">⏩ จากบล็อกที่เลือก</button>
            <select id="b-speed" title="ความเร็วตอนลองเล่น"><option value="0.5">🐢 ช้า</option><option value="1" selected>ปกติ</option><option value="2">🐇 เร็ว</option></select>
            <label class="chk" id="b-gridlab" title="เส้นช่วยวางตำแหน่ง เห็นเฉพาะตอนแก้ — ตอนนำเสนอและในเฉลยไม่มี"><input type="checkbox" id="b-showgrid" ${localStorage.getItem('b-grid') === '0' ? '' : 'checked'}> เส้นตาราง <small class="muted">(เห็นแค่ตอนแก้)</small></label>
            <span id="b-xy" class="mono"></span>
          </div>
          <p class="muted tip blocks-only" id="b-tip"></p>
        </div>
        <div class="b-cmds">
          <div class="b-err card warn" id="b-err" hidden></div>
          <div id="b-list" class="blocks-only"></div>
          <button id="b-more" class="blocks-only">＋ เพิ่มบล็อก</button>
          <div id="b-codebox" class="code-only"><div class="snips"><button id="b-pal" class="primary" title="ค้นหาคำสั่งทั้งหมด พร้อมคำอธิบาย (Ctrl+K)">🔍 ค้นหาคำสั่ง <kbd>Ctrl+K</kbd></button>${SNIPPETS.map(([l], i) => `<button data-snip="${i}">${l}</button>`).join('')}</div><div id="b-ed"></div>
            <p class="muted tip">แก้โค้ดได้อิสระ แล้วกด <b>🎨 บล็อก</b> เพื่อกลับ — ถ้าแก้แค่ตัวเลข สี ข้อความ ช่องในบล็อกจะเปลี่ยนตาม · โค้ดที่เขียนเพิ่มเองจะเก็บเป็นบล็อก 🧩 ไม่หาย
              · <b>Ctrl+K</b> = ค้นหาคำสั่ง · บรรทัด <code>// #เลข</code> คือป้ายบอกว่าเป็นของบล็อกไหน (อย่าลบ)</p></div>
        </div>
      </div>
      <div class="actions sticky b-save">
        <input id="b-name" class="mono" ${isNew ? '' : 'disabled'} placeholder="ชื่อ (อังกฤษ) เช่น lightCurve" aria-label="ชื่อ presentation ภาษาอังกฤษ ไม่มีเว้นวรรค" title="ภาษาอังกฤษ ไม่มีเว้นวรรค">
        <input id="b-desc" placeholder="${multi() ? `ข้อความใต้ภาพของหน้า ${deck.cur + 1} (ใส่ $สมการ$ ได้)` : 'คำอธิบาย — ฉากนี้แสดงอะไร'}" aria-label="คำอธิบายของหน้านี้">
        ${dev ? `<button id="b-save" class="primary" title="บันทึกแล้วไปเลือกใช้ในหน้าแก้โจทย์ได้เลย (Ctrl+S)">💾 ${multi() ? `บันทึก presentation (${deck.pages.length} หน้า)` : 'บันทึก'}</button>` : ''}
        <button id="b-draft-btn" class="${dev ? '' : 'primary'}">📝 บันทึกแบบร่าง</button></div>`;

    setNotice(notice);
    $('#b-name').value = deck.name; $('#b-name').oninput = e => { deck.name = e.target.value.trim(); };
    bar = draftBar($('#b-draft'), { key: deck.key, type: 'builder', onOpen: data => deck.load(data) });
    if (deck.loaded || deck.pages.length > 1 && dirty) bar.markLoaded();
    $('#b-draft-btn').onclick = saveDraft;
    if (dev) $('#b-save').onclick = save;
    $('#b-desc').value = model.desc;
    $('#b-desc').oninput = e => { model.desc = e.target.value; dirty = true; pagesUI(); };
    $('#b-pal').onclick = () => ed?.palette();
    app.querySelectorAll('[data-snip]').forEach(b => b.onclick = () => ed?.insert(SNIPPETS[+b.dataset.snip][1]));
    $('#b-copy').onclick = async () => { try { await navigator.clipboard.writeText(curCode()); toast('คัดลอกโค้ดแล้ว'); } catch { toast('เบราว์เซอร์ไม่ยอมให้คัดลอก — เลือกโค้ดแล้วกด Ctrl+C', 'err'); } };
    if (dev) $('#b-vscode').onclick = async () => {
      if ((dirty || !page.scene) && !(await save())) return; // VS Code อ่านจากไฟล์
      try { await api(`open?path=scenes/${page.scene}.js`, { method: 'POST' }); toast('เปิดใน VS Code แล้ว — แก้แล้วกด Ctrl+S จากนั้นรีเฟรชหน้านี้ก่อนแก้ต่อในเว็บ', 'info'); } catch (e) { toast(e.message, 'err'); }
    };
    $('#b-showgrid').onchange = e => { localStorage.setItem('b-grid', e.target.checked ? '1' : '0'); $('#b-grid').style.display = e.target.checked && model.mode === '2d' ? '' : 'none'; };
    $('#b-play').onclick = () => run();
    $('#b-play1').onclick = () => run(active);
    $('#b-speed').onchange = e => { speed = +e.target.value; run(); };
    $('#b-undo').onclick = () => travel(-1); $('#b-redo').onclick = () => travel(1);
    $('#b-tpl-btn').onclick = () => { tplOpen = !tplOpen; tplUI(); };
    app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => switchTab(b.dataset.tab));
    app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
    $('#b-more').onclick = () => { libOpen = true; $('#b-lib').classList.add('open'); if (!matchMedia('(max-width: 1000px)').matches) $('#b-q').focus(); };
    $('#b-libx').onclick = closeLib;
    $('#b-q').oninput = renderLib;
    $('#b-q').onkeydown = e => { if (e.key === 'Enter') $('#b-items [data-add]')?.click(); if (e.key === 'Escape') { e.target.value = ''; renderLib(); closeLib(); } };
    drawGrid(); stageInput(); undoBtns();
    if (tab === 'code') openCode(code ?? generate(model));
    modeUI(); tplUI(); tabUI(); renderList(); pagesUI();
    run();
  }
  const setNotice = t => { const n = $('#b-notice'); if (!n) return; n.hidden = !t; n.textContent = t ? 'ℹ️ ' + t : ''; };
  const closeLib = () => { libOpen = false; $('#b-lib').classList.remove('open'); };

  // ---------- หลายหน้า (presentation) ----------
  const multi = () => deck.isDeck || isNew || deck.pages.length > 1;
  /** เก็บหน้าที่แก้อยู่ก่อนสลับหน้า/บันทึก */
  function keep() { Object.assign(page, { code: curCode(), tab, hist: [...hist], hi, tpl: false }); deck.dirty = dirty; }
  const go = k => { keep(); deck.open(k); };
  const change = (fn, k) => { keep(); fn(); deck.dirty = true; deck.open(k); };
  function pagesUI() {
    const box = $('#b-pages'), k = deck.cur, n = deck.pages.length; if (!box) return;
    box.innerHTML = `${deck.pages.map((p, i) => { const t = i === k ? (tab === 'code' && ed ? pageDesc(ed.value) : model.desc) : pageDesc(p.code); return `<button class="pg ${i === k ? 'on' : ''}" data-pg="${i}" ${i === k ? 'aria-current="page"' : ''} title="${esc(t)}">หน้า ${i + 1}${t ? ' · ' + esc(t) : ''}</button>`; }).join('')}
      <button data-p="add" class="primary" title="เพิ่มหน้าว่างต่อจากหน้านี้">＋ เพิ่มหน้า</button>
      <button data-p="dup" title="คัดลอกหน้านี้ไปทำต่อ — ของที่เหมือนเดิมจะอยู่ต่อข้ามหน้า">⧉ ต่อจากหน้านี้</button>
      <button data-p="clear" title="เอาทุกอย่างในหน้านี้ออก เหลือหน้าว่าง">🧹 ล้างหน้า</button>
      ${n > 1 ? `<i class="sp"></i><button data-p="left" ${k ? '' : 'disabled'} title="เลื่อนหน้านี้ไปก่อนหน้า" aria-label="เลื่อนหน้านี้ไปก่อนหน้า">◀</button><button data-p="right" ${k < n - 1 ? '' : 'disabled'} title="เลื่อนหน้านี้ไปถัดไป" aria-label="เลื่อนหน้านี้ไปถัดไป">▶</button>
      <button data-p="rm" class="danger">🗑 ลบหน้านี้</button>` : ''}<i class="sp"></i><button data-p="show">📽 นำเสนอ</button>`;
    box.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { if (+b.dataset.pg !== k) go(+b.dataset.pg); });
    const swap = j => change(() => { [deck.pages[k], deck.pages[j]] = [deck.pages[j], deck.pages[k]]; }, j);
    const acts = {
      add: () => change(() => deck.pages.splice(k + 1, 0, { code: null, scene: null, tab, three: model.mode === '3d' }), k + 1),
      dup: () => change(() => deck.pages.splice(k + 1, 0, { code: page.code, tab, scene: null }), k + 1),
      left: () => swap(k - 1), right: () => swap(k + 1),
      rm: async () => { if (await ask(`ลบหน้า ${k + 1} ออกจาก presentation?`, { ok: '🗑 ลบหน้า', danger: true })) change(() => deck.pages.splice(k, 1), Math.max(0, k - 1)); },
      clear: async () => { if (await ask(`ล้างหน้า ${k + 1} ให้เป็นหน้าว่าง? (กดย้อนกลับไม่ได้)`, { ok: '🧹 ล้างหน้า', danger: true })) change(() => { deck.pages[k] = { code: null, scene: null, tab, three: model.mode === '3d' }; }, k); },
      show: present,
    };
    box.querySelectorAll('[data-p]').forEach(b => b.onclick = acts[b.dataset.p]);
  }
  const loadPages = () => Promise.all(deck.pages.map(p => importCode(p.code ?? generate(fromTemplate(TEMPLATES[0])), 'scenes/x.js').then(m => ({ fn: m.default, desc: m.info?.desc || '' }), e => ({ err: e.message, desc: pageDesc(p.code) }))));
  /** เล่นทุกหน้าต่อกันแบบตอนนำเสนอจริง */
  async function present() {
    keep(); clearTimeout(timer);
    const mods = await loadPages(), my = ++runNo;
    if (!$('#b-svg')) return;
    playing(null); animOpts.speed = 1;
    const d = document.createElement('dialog'); d.className = 'present';
    d.innerHTML = '<div class="pr-head"><b>📽 นำเสนอ</b><button>✕ ปิด</button></div><div></div>';
    document.body.appendChild(d); d.showModal();
    const stop = slideshow(d.lastElementChild, { steps: mods.map((m, i) => ({ ...deck.pages[i].step, text: m.desc, scene: m.fn || (() => { throw new Error('โค้ดหน้านี้ผิด: ' + (m.err || 'ไม่มี export default')); }) })) });
    let open = true;
    const end = () => { if (!open) return; open = false; stop(); d.remove(); if (my === runNo) run(); };
    d.querySelector('button').onclick = () => d.close(); d.onclose = end; cleanups.push(() => { runNo = -1; end(); });
  }

  // ---------- สลับ 2 มิติ / 3 มิติ ----------
  function setMode(m) {
    if (model.mode === m) return;
    model.mode = m; cat = null; dirty = true;
    if (m === '3d' && !model.cmds.some(c => CMDS[c.type].v3 || c.type === 'view3d')) {
      const k = model.cmds.findLastIndex(c => c.type === 'stars') + 1, v = newBlock(model, 'view3d', k); // ฉาก 3 มิติต้องมีมุมมองก่อน
      model.cmds.splice(k, 0, v); active = v.id;
      toast('เพิ่มบล็อก "ฉาก 3 มิติ" ให้แล้ว — บล็อก 2 มิติที่มีอยู่ยังใช้ร่วมกันได้', 'info');
    }
    remember(); modeUI(); renderList(); schedule();
  }
  function modeUI() {
    const three = model.mode === '3d';
    app.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === model.mode));
    $('#b-grid').style.display = !three && $('#b-showgrid').checked ? '' : 'none';
    $('#b-gridlab').hidden = three; $('.b-zoom').hidden = !three; $('.b-wrap').classList.toggle('three', three);
    $('#b-tip').innerHTML = three ? '💡 <b>ลากบนภาพ</b> = หมุนดูรอบฉาก · ลากจุดสีฟ้า = ย้ายตำแหน่งในแนวราบ (กด <b>Shift</b> ค้าง = ขึ้น-ลง)' : '💡 เลือกบล็อกทางขวา แล้ว<b>ลากจุดสีฟ้าบนภาพ</b> หรือคลิกที่ว่าง เพื่อใส่ตำแหน่ง';
    renderLib();
  }
  function tplUI() {
    const box = $('#b-tpl'); box.hidden = !tplOpen;
    if (!tplOpen) return;
    box.innerHTML = `<b>เริ่มจากฉากตัวอย่าง</b> <small class="muted">เลือกแล้วแก้ต่อได้ทุกอย่าง (กด ↶ เพื่อเอาของเดิมคืน)</small>
      ${[['2d', '✏️ 2 มิติ'], ['3d', '🧊 3 มิติ']].map(([m, l]) => `<div class="b-tplrow"><span>${l}</span>${TEMPLATES.map((t, i) => (t.mode === m ? `<button data-tpl="${i}">${t.icon} ${t.label}</button>` : '')).join('')}</div>`).join('')}`;
    box.querySelectorAll('[data-tpl]').forEach(b => b.onclick = () => {
      const t = fromTemplate(TEMPLATES[+b.dataset.tpl]);
      model.cmds = t.cmds; model.mode = t.mode; cat = null; active = null; dirty = true; tplOpen = false;
      remember(); tplUI(); modeUI(); renderList(); run();
    });
  }

  // ---------- คลังบล็อก ----------
  const okCat = k => !CATS[k].dim || CATS[k].dim === model.mode || ((k === 'phys' || k === 'shape') && model.mode === '3d');
  const okItem = d => !d.old && (!dimOf(d) || dimOf(d) === model.mode || (d.cat === 'shape' && model.mode === '3d')); // รูปทรง 2 มิติในฉาก 3 มิติ = วาดบนจอ ไม่หมุนตามกล้อง
  function renderLib() {
    const q = $('#b-q').value.trim().toLowerCase(), cats = Object.keys(CATS).filter(k => okCat(k) && Object.values(CMDS).some(d => d.cat === k && okItem(d)));
    if (!cats.includes(cat)) cat = cats[0];
    $('#b-cats').innerHTML = cats.map(k => `<button data-cat="${k}" class="${!q && k === cat ? 'on' : ''}">${CATS[k].icon} ${CATS[k].label}</button>`).join('');
    $('#b-cats').querySelectorAll('button').forEach(b => b.onclick = () => { cat = b.dataset.cat; $('#b-q').value = ''; renderLib(); });
    const words = q.split(/\s+/).filter(Boolean);
    const hit = Object.entries(CMDS).filter(([t, d]) => {
      if (d.old) return false;
      if (!q) return d.cat === cat && okItem(d);
      const s = `${t} ${d.label} ${d.kw || ''} ${CATS[d.cat].label}`.toLowerCase(); return words.every(w => s.includes(w));
    });
    if (q) { const rank = ([t, d]) => (okItem(d) ? 0 : 4) + (d.label.toLowerCase().includes(q) || t === q ? 0 : (d.kw || '').toLowerCase().includes(q) ? 1 : 2); hit.sort((a, b) => rank(a) - rank(b)); }
    $('#b-items').innerHTML = hit.map(([t, d]) => `<button data-add="${t}"><i>${d.icon}</i><span>${d.label}${okItem(d) ? '' : `<small>${dimOf(d) === '3d' ? '3 มิติ' : '2 มิติ'}</small>`}</span></button>`).join('')
      || '<p class="muted">ไม่พบบล็อกนี้ — ลองคำอื่น หรือใช้ 🧩 โค้ดของฉัน</p>';
    $('#b-items').querySelectorAll('button').forEach(b => b.onclick = () => add(b.dataset.add));
    where();
  }
  const where = () => { const w = $('#b-where'); if (!w) return; const i = model.cmds.findIndex(c => c.id === active); w.textContent = i >= 0 && i < model.cmds.length - 1 ? `จะแทรกหลังบล็อกที่ ${i + 1}` : 'จะต่อท้าย'; };
  function add(type) {
    const d = CMDS[type];
    if (dimOf(d) && dimOf(d) !== model.mode) { model.mode = dimOf(d); modeUI(); }
    let at = model.cmds.findIndex(c => c.id === active); at = at < 0 ? model.cmds.length : at + 1;
    const extra = [];
    const put = (ty, k = at) => { const b = newBlock(model, ty, k); model.cmds.splice(k, 0, b); extra.push(CMDS[ty].label); at = Math.max(at + 1, k + 1); };
    const hasView = n => model.cmds.slice(0, n).some(c => c.type === 'view3d' || c.type === 'custom');
    if (d.v3 && !hasView(model.cmds.length)) put('view3d', model.cmds.findLastIndex(c => c.type === 'stars') + 1);
    else if (d.v3 && !hasView(at)) at = model.cmds.findIndex(c => c.type === 'view3d' || c.type === 'custom') + 1;
    // บล็อกที่ต้องมีของอื่นก่อน (เช่น เส้นกราฟต้องมีแกน) → ย้ายไปหลังของนั้น หรือสร้างให้เลย
    const NEED = { ax: 'coords', plot: 'gplot', var: 'tracker', eq: 'eq', globe: 'globe', tess: 'tesseract', text: 'text', tex: 'tex', o3: 'ball' };
    const need = ty => CMDS[ty].fields.filter(q => q.t === 'obj' && !q.opt && !q.when && NEED[q.kinds[0]]).forEach(q => {
      if (choices(model, at, q.kinds).length) return;
      const k = model.cmds.findIndex((_, n) => choices(model, n + 1, q.kinds).length);
      if (k >= 0) at = k + 1; else { need(NEED[q.kinds[0]]); put(NEED[q.kinds[0]]); }
    });
    need(type);
    if (extra.length) toast(`เพิ่มบล็อกที่ต้องใช้ให้ด้วย: ${extra.join(', ')}`, 'info');
    const c = newBlock(model, type, at);
    model.cmds.splice(at, 0, c); active = c.id; tplOpen = false; tplUI();
    if ($('#b-q').value) { $('#b-q').value = ''; cat = d.cat; renderLib(); }
    closeLib(); changed(); renderList(); scrollTo(c.id);
  }
  const scrollTo = id => {
    const el = $(`.b-cmd[data-id="${id}"]`), box = $('.b-cmds'); if (!el) return;
    if (box.scrollHeight > box.clientHeight + 4) box.scrollTo({ top: el.offsetTop - box.offsetTop - 60, behavior: 'smooth' });
    else if (matchMedia('(max-width: 1000px)').matches) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - $('.b-stage').offsetHeight - 10, behavior: 'smooth' });
  };

  // ---------- สลับ บล็อก / โค้ด ----------
  function openCode(code) {
    ed?.destroy(); const box = $('#b-ed'); box.innerHTML = '';
    ed = codeEditor(box, code, { onChange: () => { dirty = true; clearTimeout(timer); timer = setTimeout(() => run(), 900); }, onRun: () => run(), onSave: () => (dev ? save() : saveDraft()) });
  }
  function tabUI() {
    app.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    app.classList.toggle('b-code-mode', tab === 'code'); cleanups.push(() => app.classList.remove('b-code-mode'));
    $('#b-desc').disabled = tab === 'code'; $('#b-desc').title = tab === 'code' ? 'ตอนนี้แก้ที่บรรทัด export const info ในโค้ด' : '';
  }
  async function switchTab(t) {
    if (t === tab) return;
    if (t === 'code') { tab = 'code'; active = null; openCode(generate(model)); tabUI(); setNotice(''); $('.b-cam').hidden = true; run(); return; }
    const code = ed.value;
    try { await importCode(code, 'scenes/x.js'); } catch (e) { showErr(`โค้ดยังมีที่ผิดอยู่ แก้ก่อนแล้วค่อยกลับเป็นบล็อก: ${e.message}`); toast('โค้ดยังมีที่ผิด — ดูข้อความเหนือช่องโค้ด', 'err'); return; }
    try {
      const r = parseCode(code); model = r.model; tab = 'blocks'; ed.destroy(); ed = null; $('#b-ed').innerHTML = ''; $('#b-ed').className = '';
      $('#b-desc').value = model.desc; if (r.stats.custom || r.stats.changed) setNotice(backMsg(r.stats)); else toast('กลับเป็นบล็อกแล้ว ✓');
      remember(); tabUI(); modeUI(); renderList(); run();
    } catch (e) { showErr(e.message); toast('แปลงกลับเป็นบล็อกไม่ได้', 'err'); }
  }

  // ---------- ช่องกรอก ----------
  function fieldHTML(c, q, i) {
    const v = c.v[q.k], id = `f${c.id}-${q.k}`, lab = q.label;
    let h = '';
    if (q.t === 'num') h = q.min != null && !q.opt ? `<span class="b-num2"><input type="range" data-for="${id}" min="${Math.min(q.min, v)}" max="${Math.max(q.max, v)}" step="${q.step || 1}" value="${esc(v)}" aria-label="${esc(lab)}"><input id="${id}" type="number" step="${q.step || 1}" value="${esc(v)}"></span>`
      : `<input id="${id}" type="number" step="${q.step || 1}" value="${esc(v)}" ${q.opt ? 'placeholder="(อัตโนมัติ)"' : ''}>`;
    else if (q.t === 'bool') return `<label class="chk"><input id="${id}" type="checkbox" ${v ? 'checked' : ''}> ${lab}</label>`;
    else if (q.t === 'sel') h = `<select id="${id}">${Object.entries(q.opts).map(([k, l]) => `<option value="${k}" ${k === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    else if (q.t === 'color') return `<div class="b-f wide"><span>${lab}</span><span class="b-cols" data-k="${q.k}">${Object.entries(COLORS).map(([k, [l, hex]]) => `<button type="button" data-c="${k}" title="${l}" aria-label="${l}" class="${k === v ? 'on' : ''}" style="background:${hex}"></button>`).join('')}
        <input type="color" title="สีอื่น" aria-label="สีอื่น" class="${v in COLORS ? '' : 'on'}" value="${v in COLORS ? COLORS[v][1] : esc(v)}"></span></div>`;
    else if (q.t === 'p3') return `<div class="b-f wide"><span>${lab}</span><span class="b-p3">${[0, 1, 2].map(n => `<input type="number" step="0.1" id="${id}-${n}" value="${esc(v?.[n] ?? 0)}" aria-label="${esc(lab)} ${'xyz'[n]}">`).join('')}</span></div>`;
    else if (q.t === 'obj') {
      const opts = choices(model, i, q.kinds);
      h = `<select id="${id}"><option value="">${q.opt ? '— ไม่ใช้ —' : '— เลือก —'}</option>${opts.map(o => `<option value="${esc(o.id)}" ${String(o.id) === String(v) ? 'selected' : ''}>${o.n}. ${o.icon} ${esc(o.label)}</option>`).join('')}</select>`;
      if (!opts.length && !q.opt) h += '<small class="warn-text">ยังไม่มีของให้เลือก — เพิ่มไว้ก่อนบล็อกนี้</small>';
    } else if (q.t === 'objs') {
      const opts = choices(model, i, q.kinds), on = (v || []).map(String);
      return `<div class="b-f wide"><span>${lab}</span><span class="b-objs" data-k="${q.k}">${opts.map(o => `<label class="chk"><input type="checkbox" value="${esc(o.id)}" ${on.includes(String(o.id)) ? 'checked' : ''}> ${o.n}. ${o.icon} ${esc(o.label)}</label>`).join('') || '<small class="muted">ยังไม่มีวัตถุก่อนหน้าบล็อกนี้</small>'}</span></div>`;
    } else if (q.t === 'term') {
      const ks = termKeys(termsAt(model, c.v.obj, i));
      h = ks.length ? `<select id="${id}"><option value="">— เลือก —</option>${[...new Set([...ks, ...(v ? [v] : [])])].map(k => `<option ${k === v ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>` : `<input id="${id}" class="mono" value="${esc(v)}">`;
    } else if (q.t === 'code') return `<div class="b-f wide" data-code="${q.k}"></div>`;
    else if (q.t === 'area') h = `<textarea id="${id}" rows="3" class="mono">${esc(v)}</textarea>`;
    else if (q.t === 'img') h = `<input id="${id}" class="mono" value="${esc(v)}" placeholder="questions/images/...">${dev ? `<span class="row-btns"><button type="button" data-up="${q.k}">📁 เลือกรูปจากเครื่อง</button><input type="file" accept="image/*" hidden></span>` : ''}`;
    else h = `<input id="${id}" class="${['tex', 'terms', 'expr'].includes(q.t) ? 'mono' : ''}" value="${esc(v)}" autocomplete="off" spellcheck="false">`;
    if (['tex', 'terms', 'expr'].includes(q.t)) h += `<div class="tex-prev" data-prev="${q.k}">${preview(q, v)}</div>`;
    return `<label class="${q.wide ? 'wide' : ''}">${lab}${h}</label>`;
  }
  const preview = (q, v) => {
    if (q.t === 'tex') return tex(String(v || ''), false);
    if (q.t === 'terms') return splitTerms(v).map(t => `<span class="b-term">${tex(t.num ? `\\frac{${t.num.join('')}}{${t.den.join('')}}` : t, false)}</span>`).join('');
    const e = parseExpr(v, q.vars).err; return e ? `<small class="warn-text">${esc(e)}</small>` : '';
  };

  // ---------- รายการบล็อก ----------
  function renderList() {
    if (tab === 'code') return;
    cardEds.splice(0).forEach(e => e.destroy());
    const list = $('#b-list');
    list.innerHTML = model.cmds.length ? model.cmds.map((c, i) => {
      const d = CMDS[c.type], open = c.id === active, sum = open ? '' : summary(model, c);
      const prevOk = model.cmds.slice(0, i).some(q => !q.off) && c.type !== 'custom' && model.cmds.slice(0, i).findLast(q => !q.off)?.type !== 'custom';
      const vis = d.fields.filter(q => !q.when || q.when(c.v)), adv = vis.filter(q => q.adv);
      return `<div class="b-cmd card ${open ? 'active' : ''} ${c.together && prevOk ? 'tog' : ''} ${c.off ? 'off' : ''}" data-id="${c.id}">
        <div class="b-head" tabindex="0" role="button" aria-expanded="${open}"><span class="b-grip" draggable="true" title="ลากเพื่อย้ายลำดับ">⠿</span><span class="b-num">${i + 1}</span><b>${d.icon} ${d.label}</b>
          <span class="b-sum muted">${esc(sum)}</span><span class="b-bad" title=""></span>
          ${open && d.kind?.length !== 0 && d.kind ? `<code class="b-var" title="ชื่อตัวแปรในโค้ด">${c.type === 'view3d' ? 'v' : 'o' + c.id}</code>` : ''}</div>
        ${open ? `<div class="b-body">
          ${d.help ? `<p class="muted b-help">${d.help}</p>` : ''}
          <p class="warn-text b-why" hidden></p>
          <div class="b-fields">${vis.filter(q => !q.adv).map(q => fieldHTML(c, q, i)).join('')}</div>
          ${adv.length ? `<details class="b-adv" ${c.__adv ? 'open' : ''}><summary>⚙ ปรับเพิ่มเติม</summary><div class="b-fields">${adv.map(q => fieldHTML(c, q, i)).join('')}</div></details>` : ''}
          ${prevOk ? `<div class="together"><label class="chk"><input type="checkbox" data-together ${c.together ? 'checked' : ''}> ▶▶ เล่นพร้อมกับบล็อกก่อนหน้า</label>${c.together ? `<label class="b-delay">เริ่มช้ากว่า <input type="number" data-delay min="0" step="0.1" value="${c.delay || 0}"> วินาที</label>` : ''}</div>` : ''}
          <div class="b-btns"><button data-act="up" ${i === 0 ? 'disabled' : ''} title="เลื่อนขึ้น">↑</button><button data-act="down" ${i === model.cmds.length - 1 ? 'disabled' : ''} title="เลื่อนลง">↓</button>
            <button data-act="dup">⧉ ทำซ้ำ</button><button data-act="off">${c.off ? '👁 เปิดใช้' : '🚫 ปิดไว้ก่อน'}</button><button data-act="rm" class="danger">🗑 ลบ</button></div>
        </div>` : ''}
      </div>`;
    }).join('') : '<p class="muted card">ยังไม่มีบล็อก — กดเลือกจาก "＋ เพิ่มบล็อก"</p>';
    list.querySelectorAll('.b-cmd').forEach(wire);
    badges(); where(); syncHandles();
  }
  function badges() {
    model.cmds.forEach((c, i) => {
      const el = $(`.b-cmd[data-id="${c.id}"]`); if (!el) return;
      const why = c.off ? null : problem(model, c, i) || (errAt?.id === c.id ? errAt.msg : null);
      el.classList.toggle('bad', !!why); const b = el.querySelector('.b-bad'); b.textContent = c.off ? 'ปิดอยู่' : why ? '⚠' : ''; b.title = why || '';
      const w = el.querySelector('.b-why'); if (w) { w.hidden = !why; w.textContent = why ? '⚠ ' + why : ''; }
    });
  }
  function wire(card) {
    const c = model.cmds.find(x => x.id === +card.dataset.id), d = CMDS[c.type], head = card.querySelector('.b-head');
    const toggle = () => { active = active === c.id ? null : c.id; renderList(); };
    head.onclick = e => { if (!e.target.closest('.b-grip')) toggle(); };
    head.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); $(`.b-cmd[data-id="${c.id}"] .b-head`)?.focus(); } };
    // ลากย้ายลำดับ (คอม) · มือถือใช้ ↑ ↓
    const grip = card.querySelector('.b-grip');
    grip.ondragstart = e => { e.dataTransfer.setData('text/b-block', String(c.id)); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setDragImage(card, 20, 20); };
    const side = e => { const r = card.getBoundingClientRect(); return e.clientY > r.top + r.height / 2; };
    card.ondragover = e => { if (!e.dataTransfer.types.includes('text/b-block')) return; e.preventDefault(); card.classList.toggle('drop-b', side(e)); card.classList.toggle('drop-t', !side(e)); };
    card.ondragleave = () => card.classList.remove('drop-b', 'drop-t');
    card.ondrop = e => {
      const id = +e.dataTransfer.getData('text/b-block'); if (!id || id === c.id) { card.classList.remove('drop-b', 'drop-t'); return; }
      e.preventDefault(); const after = side(e), [m] = model.cmds.splice(model.cmds.findIndex(q => q.id === id), 1);
      model.cmds.splice(model.cmds.indexOf(c) + (after ? 1 : 0), 0, m); changed(); renderList();
    };
    if (c.id !== active) return;

    const refreshKeep = id => { renderList(); const n = id && document.getElementById(id); n?.focus(); };
    d.fields.forEach(q => {
      const id = `f${c.id}-${q.k}`, set = (val, again) => { c.v[q.k] = val; changed(`${c.id}.${q.k}`); badges(); if (again) refreshKeep(id); };
      if (q.t === 'color') {
        const box = card.querySelector(`.b-cols[data-k="${q.k}"]`); if (!box) return;
        const mark = v => box.querySelectorAll('button,input').forEach(b => b.classList.toggle('on', b.dataset.c ? b.dataset.c === v : !(v in COLORS)));
        box.querySelectorAll('button').forEach(b => b.onclick = () => { set(b.dataset.c); mark(b.dataset.c); });
        box.querySelector('input').oninput = e => { set(e.target.value); mark(e.target.value); };
        return;
      }
      if (q.t === 'p3') { [0, 1, 2].forEach(n => { const inp = card.querySelector(`#${id}-${n}`); if (inp) inp.oninput = () => { const a = [...c.v[q.k]]; a[n] = +inp.value || 0; set(a); syncHandles(); }; }); return; }
      if (q.t === 'objs') { const box = card.querySelector(`.b-objs[data-k="${q.k}"]`); if (box) box.onchange = () => set([...box.querySelectorAll(':checked')].map(x => (/^\d+$/.test(x.value) ? +x.value : x.value))); return; }
      if (q.t === 'code') {
        const box = card.querySelector(`[data-code="${q.k}"]`); if (!box) return;
        const inner = document.createElement('div'); box.appendChild(inner);
        cardEds.push(codeEditor(inner, c.v[q.k], { onChange: val => set(val), onRun: () => run(), onSave: () => (dev ? save() : saveDraft()) }));
        return;
      }
      const inp = card.querySelector('#' + id); if (!inp) return;
      const rng = card.querySelector(`[data-for="${id}"]`), cond = d.fields.some(p => p.when) || q.t === 'obj';
      const read = () => (q.t === 'bool' ? inp.checked : q.t === 'num' ? (inp.value === '' ? (q.opt ? '' : 0) : +inp.value) : q.t === 'obj' ? (inp.value ? (/^\d+$/.test(inp.value) ? +inp.value : inp.value) : null) : inp.value);
      inp.addEventListener(['sel', 'obj', 'bool', 'term'].includes(q.t) ? 'change' : 'input', () => {
        set(read(), cond && ['sel', 'obj', 'bool'].includes(q.t));
        if (rng) { rng.max = Math.max(rng.max, inp.value); rng.min = Math.min(rng.min, inp.value); rng.value = inp.value; }
        const p = card.querySelector(`[data-prev="${q.k}"]`); if (p) p.innerHTML = preview(q, inp.value);
        syncHandles();
      });
      if (rng) rng.oninput = () => { inp.value = rng.value; set(+rng.value); syncHandles(); };
      const up = card.querySelector(`[data-up="${q.k}"]`);
      if (up) { const file = up.nextElementSibling; up.onclick = () => file.click(); file.onchange = async () => { try { const p = await uploadImage(file.files[0], ($('#b-name').value || 'scene').toLowerCase(), 'questions'); set(p, true); toast('อัปโหลดรูปแล้ว ✓'); } catch (e) { toast(e.message, 'err'); } }; }
    });
    const ad = card.querySelector('.b-adv'); if (ad) ad.ontoggle = () => Object.defineProperty(c, '__adv', { value: ad.open, enumerable: false, configurable: true, writable: true });
    const tg = card.querySelector('[data-together]'); if (tg) tg.onchange = () => { c.together = tg.checked; changed(); renderList(); };
    const dl = card.querySelector('[data-delay]'); if (dl) dl.oninput = () => { c.delay = Math.max(0, +dl.value || 0); changed(`${c.id}.delay`); };
    card.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const i = model.cmds.indexOf(c), act = b.dataset.act;
      if (act === 'rm') { model.cmds.splice(i, 1); active = (model.cmds[i] || model.cmds[i - 1])?.id ?? null; }
      else if (act === 'off') c.off = !c.off;
      else if (act === 'dup') {
        const copy = { ...structuredClone({ ...c, v: c.v }), id: nextId(model) };
        if (copy.v.name) copy.v.name += ' (สำเนา)';
        model.cmds.splice(i + 1, 0, copy); active = copy.id;
      } else { const j = act === 'up' ? i - 1 : i + 1; [model.cmds[i], model.cmds[j]] = [model.cmds[j], model.cmds[i]]; }
      changed(); renderList(); scrollTo(active);
    });
  }

  // ---------- ภาพ: ตาราง จุดลาก หมุนกล้อง ----------
  function drawGrid() {
    let h = '';
    for (let x = 40; x < 640; x += 40) h += `<line x1="${x}" y1="0" x2="${x}" y2="360" class="g${x % 80 ? '' : ' major'}"/>`;
    for (let y = 40; y < 360; y += 40) h += `<line x1="0" y1="${y}" x2="640" y2="${y}" class="g${y % 80 ? '' : ' major'}"/>`;
    for (let x = 80; x < 640; x += 80) h += `<text x="${x + 3}" y="12">${x}</text>`;
    for (let y = 80; y < 360; y += 80) h += `<text x="3" y="${y - 3}">${y}</text>`;
    $('#b-grid').innerHTML = h;
  }
  const view = () => { const vs = stage?.ctx.views || []; return vs.at(-1)?.v || null; };
  // จุดของบล็อกที่เลือก → [{ get(): [x, y] บนเวที, set(x, y, shift) }]
  function points() {
    const c = tab === 'blocks' && model.cmds.find(q => q.id === active), d = c && CMDS[c.type];
    if (!d?.pt || c.off) return [];
    if (d.sp === '3d') return d.pt.map(([k]) => ({
      three: true,
      get: () => view()?.project(c.v[k].map(Number)),
      set: (x, y, shift) => { const p = unproject(view(), c.v[k].map(Number), x, y, shift); if (p) c.v[k] = p.map(r2); },
    }));
    const ax = d.sp === 'ax' && model.cmds.find(q => q.id === c.v.ax && q.type === 'coords');
    if (d.sp === 'ax' && !ax) return [];
    const w = ax?.v, X = ax && (v => w.bx + (v - w.xa) / (w.xb - w.xa || 1) * w.bw), Y = ax && (v => w.by + w.bh - (v - w.ya) / (w.yb - w.ya || 1) * w.bh);
    return d.pt.map(([kx, ky]) => ({
      get: () => (ax ? [X(+c.v[kx]), Y(+c.v[ky])] : [+c.v[kx], +c.v[ky]]),
      set: (x, y) => { if (ax) { c.v[kx] = r2(w.xa + (x - w.bx) / w.bw * (w.xb - w.xa)); c.v[ky] = r2(w.ya + (w.by + w.bh - y) / w.bh * (w.yb - w.ya)); } else { c.v[kx] = Math.round(x); c.v[ky] = Math.round(y); } },
    }));
  }
  // จุดบนจอ → จุด 3 มิติ: เลื่อนในแนวราบ (z คงที่) · shift = ขึ้น-ลงอย่างเดียว · มองจากด้านข้าง = เลื่อนในระนาบจอ
  function unproject(v, p, x, y, shift) {
    if (!v) return null;
    let ks = [0, 1];
    const J = (q, k) => { const a = [...q]; a[k] += 1e-3; const A = v.project(q), B = v.project(a); return [(B[0] - A[0]) * 1e3, (B[1] - A[1]) * 1e3]; };
    p = [...p];
    if (shift) { for (let n = 0; n < 8; n++) { const [, b] = J(p, 2), e = y - v.project(p)[1]; if (Math.abs(b) < 1) break; p[2] += e / b; } return p; }
    const det = (a, b) => { const A = J(p, a), B = J(p, b); return Math.abs(A[0] * B[1] - A[1] * B[0]) / v.scale ** 2; };
    if (det(0, 1) < 0.12) ks = det(0, 2) > det(1, 2) ? [0, 2] : [1, 2];
    for (let n = 0; n < 10; n++) {
      const A = J(p, ks[0]), B = J(p, ks[1]), [cx, cy] = v.project(p), ex = x - cx, ey = y - cy, D = A[0] * B[1] - A[1] * B[0];
      if (Math.abs(D) < 1e-6) break;
      p[ks[0]] += (ex * B[1] - ey * B[0]) / D; p[ks[1]] += (A[0] * ey - A[1] * ex) / D;
    }
    return p.every(q => Number.isFinite(q) && Math.abs(q) < 100) ? p : null;
  }
  let hs = [];
  function syncHandles() {
    const g = $('#b-hand'); if (!g) return;
    hs = points();
    g.innerHTML = hs.map((_, i) => `<g class="b-h" data-h="${i}"><circle r="16" class="hit"/><circle r="6.5"/>${hs.length > 1 ? `<text y="-11">${i + 1}</text>` : ''}</g>`).join('');
    placeHandles();
  }
  // ตำแหน่งบนเวที → ตำแหน่งในกรอบจุดลาก (ตามกล้อง 2 มิติที่ซูม/แพลนอยู่)
  const toHand = p => { const m = stage?.root?.isConnected && stage.root.getScreenCTM(), h = $('#b-hand').getScreenCTM(); return m && h ? new DOMPoint(p[0], p[1]).matrixTransform(m).matrixTransform(h.inverse()) : { x: p[0], y: p[1] }; };
  function placeHandles() {
    const el = $('#b-hand')?.children; if (!el) return;
    hs.forEach((h, i) => { const p = h.get(); if (!p || !el[i]) { el[i]?.setAttribute('visibility', 'hidden'); return; } const q = toHand(p); el[i].setAttribute('visibility', 'visible'); el[i].setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`); });
  }
  let raf = 0; const follow = () => { if (hs.length) placeHandles(); raf = requestAnimationFrame(follow); }; raf = requestAnimationFrame(follow); cleanups.push(() => cancelAnimationFrame(raf));
  function stageInput() {
    const wrap = $('.b-wrap');
    const toXY = e => { const m = (stage?.root?.isConnected ? stage.root : $('#b-svg')).getScreenCTM(); const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [q.x, q.y]; };
    let drag = null;
    const apply = (h, x, y, e) => { h.set(x, y, e.shiftKey); changed(`${active}.drag`, true); fieldsFromModel(); placeHandles(); };
    wrap.onpointerdown = e => {
      if (tab !== 'blocks' || e.target.closest('button')) return;
      const h = e.target.closest('.b-h'), three = model.mode === '3d';
      if (h) { drag = { h: hs[+h.dataset.h], moved: false }; } else if (three && view()) drag = { cam: true, x: e.clientX, y: e.clientY, yaw: view().yaw, pitch: view().pitch, moved: false };
      else drag = { tap: true, x: e.clientX, y: e.clientY };
      wrap.setPointerCapture(e.pointerId); if (h || three) e.preventDefault();
    };
    wrap.onpointermove = e => {
      const [x, y] = toXY(e);
      if (model.mode === '2d') $('#b-xy').textContent = `x ${Math.round(x)}, y ${Math.round(y)}`;
      if (!drag) return;
      if (drag.h) { drag.moved = true; apply(drag.h, x, y, e); }
      else if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) {
        drag.moved = true;
        if (drag.cam && view()) { const v = view(), k = 180 / wrap.clientWidth * 1.4; v.yaw = drag.yaw + (e.clientX - drag.x) * k; v.pitch = Math.max(-90, Math.min(90, drag.pitch + (e.clientY - drag.y) * k)); v.render(); camBtn(); }
      }
    };
    wrap.onpointerup = e => {
      const g = drag; drag = null; if (!g) return;
      if (g.h) { if (g.moved) schedule(); return; }
      if (g.moved) return;
      const pts = hs; if (!pts.length || pts[0].three) { if (!pts.length && model.mode === '2d') toast('เลือกบล็อกที่มีตำแหน่งก่อน (เช่น วงกลม ข้อความ เลื่อนไปที่)', 'info'); return; }
      apply(e.shiftKey && pts[1] ? pts[1] : pts[0], ...toXY(e), {}); schedule();
    };
    wrap.onpointercancel = () => { drag = null; };
    wrap.onpointerleave = () => { if (!drag) $('#b-xy').textContent = ''; };
    app.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { const v = view(); if (!v) return; v.scale *= +b.dataset.z; v.render(); camBtn(); });
    $('#b-usecam').onclick = () => {
      const v = view(), c = camTarget(); if (!v || !c) return;
      const wrapA = a => ((a + 180) % 360 + 360) % 360 - 180;
      Object.assign(c.v, { yaw: Math.round(wrapA(v.yaw)), pitch: Math.round(v.pitch), scale: Math.round(v.scale) });
      $('.b-cam').hidden = true; changed(); active = c.id; renderList(); schedule(); toast('ใส่มุมกล้องแล้ว ✓');
    };
  }
  const camTarget = () => { const a = model.cmds.find(c => c.id === active); return a && ['view3d', 'cam3'].includes(a.type) ? a : model.cmds.find(c => c.type === 'view3d' && !c.off); };
  const camBtn = () => { const c = camTarget(); $('.b-cam').hidden = !c; if (c) $('#b-usecam').textContent = `📷 ใช้มุมนี้กับบล็อกที่ ${model.cmds.indexOf(c) + 1}`; };
  // ลากบนภาพ → ตัวเลขในช่องเปลี่ยนตาม (ไม่วาดการ์ดใหม่)
  function fieldsFromModel() {
    const c = model.cmds.find(q => q.id === active); if (!c) return;
    for (const q of CMDS[c.type].fields) {
      if (q.t === 'num') { const i = document.getElementById(`f${c.id}-${q.k}`); if (i) { i.value = c.v[q.k]; const r = $(`[data-for="${i.id}"]`); if (r) r.value = c.v[q.k]; } }
      if (q.t === 'p3') [0, 1, 2].forEach(n => { const i = document.getElementById(`f${c.id}-${q.k}-${n}`); if (i) i.value = c.v[q.k][n]; });
    }
  }

  // ---------- เล่น ----------
  function changed(key = '', quiet = false) { dirty = true; remember(key); errAt = null; where(); if (!quiet) schedule(); }
  function schedule() { clearTimeout(timer); timer = setTimeout(() => run(tab === 'blocks' ? active : null), 450); }
  const showErr = msg => { const e = $('#b-err'); if (!e) return; e.hidden = !msg; e.textContent = msg ? '⚠ ' + msg : ''; };
  const playing = id => app.querySelectorAll('.b-cmd').forEach(el => el.classList.toggle('playing', +el.dataset.id === id));

  /** เล่นฉาก · from = ข้ามเร็วๆ ไปเริ่มที่บล็อกนั้น */
  async function run(from = null) {
    clearTimeout(timer);
    if (!$('#b-svg')) return;
    const my = ++runNo, blocks = tab === 'blocks'; let cur = null;
    showErr(''); errAt = null; $('.b-cam').hidden = true;
    const i0 = from == null ? -1 : model.cmds.findIndex(c => c.id === from);
    let lead = i0; while (lead > 0 && (model.cmds[lead].together || model.cmds[lead].off)) lead--; // เล่นพร้อมกัน = เริ่มที่หัวกลุ่ม
    const ff = blocks && lead > 0;
    const fail = (id, msg) => { if (my !== runNo) return; errAt = id != null ? { id, msg } : null; showErr((id != null ? `บล็อกที่ ${model.cmds.findIndex(c => c.id === id) + 1}: ` : '') + msg); badges(); };
    let mod;
    try { mod = await importCode(blocks ? generate(model, { probe: true }) : ed.value, 'scenes/x.js'); if (typeof mod.default !== 'function') throw new Error('ไม่พบ export default async function (s) { ... }'); }
    catch (e) {
      const AF = (async () => {}).constructor, bad = blocks && model.cmds.find(c => { if (c.off || c.type !== 'custom') return false; try { new AF('s', c.v.code); return false; } catch { return true; } });
      fail(bad ? bad.id : null, 'โค้ดเขียนผิด: ' + e.message); return;
    }
    if (my !== runNo || !$('#b-svg')) return;
    animOpts.speed = ff ? 4000 : speed;
    if (blocks) badges();
    playScene(async (s, p) => {
      stage = s; syncHandles();
      let k = -1;
      s.__step = id => {
        if (my !== runNo) return;
        cur = id; k = model.cmds.findIndex(c => c.id === id);
        if (ff && k >= lead) animOpts.speed = speed;
        if (animOpts.speed === speed) playing(id);
      };
      try { await mod.default(s, p); if (my === runNo) { animOpts.speed = speed; playing(null); } }
      catch (e) { if (my === runNo) { animOpts.speed = speed; playing(null); if (blocks) fail(cur, e.message); else showErr(e.message); } throw e; }
    }, $('#b-svg'));
  }

  // ---------- บันทึก ----------
  const curCode = () => (tab === 'code' ? ed.value : generate(model));
  function saveDraft() {
    keep();
    const strip = ({ hist, hi, ...p }) => p; // ประวัติย้อนกลับไม่ต้องเก็บลงแบบร่าง
    bar.save(deck.isDeck ? 'deck:' + name : name, (deck.name || model.desc || 'presentation ใหม่') + (deck.pages.length > 1 ? ` (${deck.pages.length} หน้า)` : ''), { name: deck.name, pages: deck.pages.map(strip), cur: deck.cur });
    deck.loaded = true;
  }
  let saving = false;
  async function save() {
    if (saving) return false;
    const nm = deck.name, many = multi();
    if (!/^[A-Za-z][A-Za-z0-9_]{0,35}$/.test(nm)) { toast('ตั้งชื่อเป็นภาษาอังกฤษ ไม่มีเว้นวรรค ไม่เกิน 36 ตัว เช่น lightCurve', 'err'); $('#b-name').focus(); return false; }
    if (!many && tab === 'blocks' && !model.desc.trim()) { toast('ใส่คำอธิบายสั้นๆ ก่อน (จะได้จำได้ว่าฉากนี้คืออะไร)', 'err'); $('#b-desc').focus(); return false; }
    keep(); saving = true;
    try {
      const mods = await loadPages(), bad = mods.findIndex(m => m.err);
      if (bad >= 0 && !(await ask(`โค้ด${many ? `หน้า ${bad + 1} ` : ''}ยังมีที่ผิด (${mods[bad].err}) ฉากนี้จะเล่นไม่ได้ — บันทึกไว้ก่อนไหม?`, { ok: '💾 บันทึก' }))) return false;
      const put = (n, code, fresh) => api(`scene-save?name=${encodeURIComponent(n)}${fresh ? '&new=1' : ''}`, { method: 'POST', body: code });
      if (!many) await put(nm, page.code, isNew);
      else {
        if (!deck.isDeck && nm in allDecks()) throw new Error(`มี presentation ชื่อ ${nm} แล้ว — ${isNew ? 'ตั้งชื่ออื่น' : 'เปิดแก้จากรายการ presentation แทน'}`);
        const have = new Set((await fetch('scenes/index.json', { cache: 'no-store' }).then(r => r.json())).map(x => x.toLowerCase())); // Windows ไม่แยกตัวเล็ก/ใหญ่
        for (const [i, p] of deck.pages.entries()) {
          p.code ??= generate(fromTemplate(TEMPLATES[0]));
          let n = p.scene;
          if (!n) { let x = i + 1; do n = `${nm}_${x++}`; while (have.has(n.toLowerCase())); }
          await put(n, p.code, !p.scene); p.scene = n; have.add(n.toLowerCase());
        }
        const steps = deck.pages.map((p, i) => ({ ...p.step, text: mods[i].desc, scene: p.scene }));
        await api(`deck?name=${encodeURIComponent(nm)}${deck.isDeck ? '' : '&new=1'}`, { method: 'POST', body: JSON.stringify({ title: mods.map(m => m.desc).find(Boolean) || nm, steps }) });
        // หน้าที่เอาออกไปแล้ว → ลบไฟล์ภาพของหน้านั้นด้วย (ถ้าไม่มีที่อื่นใช้) ไม่ให้ค้างอยู่ในรายการ
        const gone = (allDecks()[nm]?.steps || []).map(s => s.scene).filter(x => !steps.some(s => s.scene === x));
        await reloadAll();
        await removeScenes(ownScenes(nm, gone)).catch(() => {});
      }
      dirty = deck.dirty = false; deck.loaded = false; bar.clear(); bumpScenes();
      toast(many ? `บันทึก presentation ${nm} (${deck.pages.length} หน้า) แล้ว ✓ — ใส่เป็นเฉลยได้ในหน้าแก้โจทย์` : `บันทึกลง scenes/${nm}.js แล้ว ✓`);
      const to = (many ? '#/deck-edit/' : '#/scene/') + nm;
      if (location.hash !== to) { if (many) sessionStorage.setItem('deck-at', JSON.stringify({ name: nm, cur: deck.cur, tabs: deck.pages.map(p => p.tab) })); location.hash = to; }
      return true;
    } catch (e) { toast(e.message, 'err'); return false; } finally { saving = false; }
  }

  return () => cleanups.forEach(fn => fn());
}
