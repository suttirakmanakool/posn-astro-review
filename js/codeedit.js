// ช่องเขียนโค้ดในหน้าเว็บ (ใช้แทน VS Code ได้ ทั้งบนคอมและมือถือ)
// ช่องพิมพ์โปร่งใสวางทับโค้ดที่ระบายสีแล้ว → พิมพ์ไป สีเปลี่ยนตาม
// ✨ พิมพ์แล้วมีกล่องแนะนำคำสั่งใต้เคอร์เซอร์ (แบบ VS Code) · Ctrl+Space = เปิดกล่องแนะนำ · Ctrl+K = ช่องค้นหา
import { esc, ask } from './util.js';
import { highlight } from './highlight.js';
import { openPalette } from './palette.js';
import { rank, markMatch, KIND_ICON } from './completions.js';

const THAI = /[฀-๿]/;
const WORD_RE = /(?:[A-Za-z_$][\w$]*(?:\.[\w$]*)*|[฀-๿]+)$/;

/**
 * box = กล่องที่จะใส่ช่องโค้ด · opts.onChange(code) · opts.onRun() (Ctrl+Enter) · opts.onSave() (Ctrl+S)
 * คืน { value, insert(text), palette(), suggest(), focus() }
 */
export function codeEditor(box, code, { onChange = () => {}, onRun = () => {}, onSave = () => {} } = {}) {
  box.classList.add('g-ed', 'code-ed');
  box.innerHTML = `<div class="g-ed-in"><pre class="hl" aria-hidden="true"></pre>
    <textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="ช่องเขียนโค้ด">${esc(code)}</textarea></div>`;
  const ta = box.querySelector('textarea'), pre = box.querySelector('pre');
  const paint = () => { pre.innerHTML = highlight(ta.value + (ta.value.endsWith('\n') ? ' ' : '')); };
  const changed = () => { paint(); onChange(ta.value); };
  paint();

  const lineStart = (pos = ta.selectionStart) => ta.value.lastIndexOf('\n', pos - 1) + 1;
  const indentOf = () => ta.value.slice(lineStart()).match(/^[ \t]*/)[0];
  const put = text => { ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end'); changed(); };

  // ================= กล่องแนะนำคำสั่ง (IntelliSense) =================
  const sug = document.createElement('div');
  sug.className = 'sug'; sug.hidden = true;
  document.body.appendChild(sug);
  let items = [], sel = 0, wordStart = 0, word = '';

  // คำที่กำลังพิมพ์หน้าเคอร์เซอร์ · ไม่แนะนำในคอมเมนต์และในข้อความ '...'
  function currentWord() {
    const pos = ta.selectionStart;
    const line = ta.value.slice(lineStart(pos), pos);
    if (line.includes('//')) return null;
    const quotes = (line.replace(/\\./g, '').match(/['"`]/g) || []).length;
    if (quotes % 2) return null;
    const w = (line.match(WORD_RE) || [''])[0];
    return { w, start: pos - w.length };
  }

  function suggest(force = false) {
    const cw = currentWord();
    if (!cw || (!force && (!cw.w || (THAI.test(cw.w) && cw.w.length < 2)))) return closeSug();
    word = cw.w; wordStart = cw.start;
    items = rank(word, { limit: 12, loose: THAI.test(word) || force });
    // พิมพ์ครบคำแล้วและตรงคำเดียว (เช่น "await") → ไม่ต้องแนะนำ
    if (!items.length || (!force && items.length === 1 && items[0].label === word)) return closeSug();
    sel = 0; drawSug();
  }
  function closeSug() { sug.hidden = true; items = []; }

  function caretXY() {
    const pos = ta.selectionStart, ls = lineStart(pos);
    const row = ta.value.slice(0, pos).split('\n').length - 1;
    const cs = getComputedStyle(ta);
    const ctx = (caretXY.c ??= document.createElement('canvas').getContext('2d'));
    ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
    const r = ta.getBoundingClientRect(), lh = parseFloat(cs.lineHeight);
    return {
      x: r.left + parseFloat(cs.paddingLeft) + ctx.measureText(ta.value.slice(ls, wordStart)).width,
      y: r.top + parseFloat(cs.paddingTop) + (row + 1) * lh, lh,
    };
  }

  function drawSug() {
    const it = items[sel];
    sug.innerHTML = `<ul>${items.map((c, i) => `
      <li class="${i === sel ? 'on' : ''}" data-i="${i}"><span class="ic">${KIND_ICON[c.kind]}</span>
        <span class="mono lb">${markMatch(c.label, word, esc)}</span><small>${esc(c.th.split(' ')[0])}</small></li>`).join('')}</ul>
      ${it ? `<div class="sug-doc"><div class="mono">${esc(it.sig)}</div>${it.desc ? `<p>${esc(it.desc)}</p>` : ''}
        <small class="muted">Enter/Tab = แทรก · Esc = ปิด · Ctrl+K = ค้นหาทั้งหมด</small></div>` : ''}`;
    sug.hidden = false;
    // วางใต้เคอร์เซอร์ · ชิดขอบจอ · ถ้าล้นด้านล่างให้ขึ้นไปอยู่เหนือบรรทัด
    const { x, y, lh } = caretXY(), w = sug.offsetWidth, h = sug.offsetHeight;
    sug.style.left = Math.max(4, Math.min(x, innerWidth - w - 4)) + 'px';
    sug.style.top = (y + h > innerHeight - 4 ? Math.max(4, y - lh - h) : y) + 'px';
    sug.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  }
  // กดด้วยเมาส์/นิ้ว (mousedown กันไม่ให้ช่องโค้ดหลุดโฟกัส)
  sug.addEventListener('mousedown', e => {
    e.preventDefault();
    const li = e.target.closest('[data-i]');
    if (li) accept(items[+li.dataset.i]);
  });

  /** แทรกคำสั่ง แทนคำที่พิมพ์ค้างไว้ (from..to) */
  function accept(item, from = wordStart, to = ta.selectionStart) {
    closeSug();
    if (!item) return;
    let text = item.insert;
    if (text.startsWith('.') && word.includes('.') && from === wordStart) from = wordStart + word.lastIndexOf('.');
    const before = ta.value.slice(lineStart(from), from);
    if (before.trim()) text = text.replace(/^const \w+ = /, '');           // เช่น "const x = s.ci|" ไม่ต้องมี const ซ้ำ
    if (/\bawait\s+$/.test(before)) text = text.replace(/^await /, '');   // "await s.wa|" ไม่ต้องมี await ซ้ำ
    if (/[(,]\s*$/.test(before)) text = text.replace(/;$/, '');           // อยู่ในวงเล็บ → ไม่ต้องมี ;
    const ind = ta.value.slice(lineStart(from)).match(/^[ \t]*/)[0];
    text = text.split('\n').join('\n' + ind);
    ta.focus();
    ta.setRangeText(text, from, to, 'end');
    changed();
  }

  ta.addEventListener('input', e => {
    changed();
    if (e.inputType?.startsWith('insert') || (e.inputType?.startsWith('delete') && !sug.hidden)) suggest();
    else closeSug();
  });
  ta.addEventListener('blur', () => setTimeout(closeSug, 120));
  ta.addEventListener('mousedown', closeSug);
  ta.addEventListener('click', closeSug);
  // เคอร์เซอร์ออกนอกคำที่กำลังพิมพ์ (ลูกศร, คลิก, เลือกข้อความ ฯลฯ) → ปิดกล่อง แบบ VS Code
  const onSel = () => {
    if (sug.hidden || document.activeElement !== ta) return;
    const cw = currentWord();
    if (ta.selectionStart !== ta.selectionEnd || !cw || cw.start !== wordStart) closeSug();
  };
  document.addEventListener('selectionchange', onSel);
  const onScroll = () => { if (!sug.hidden) closeSug(); };
  window.addEventListener('scroll', onScroll, true);

  ta.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    // ----- ขณะกล่องแนะนำเปิดอยู่ -----
    if (!sug.hidden && items.length) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % items.length; drawSug(); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + items.length) % items.length; drawSug(); return; }
      if ((e.key === 'Enter' && !mod) || e.key === 'Tab') { e.preventDefault(); accept(items[sel]); return; }
      if (e.key === 'Escape') { e.preventDefault(); closeSug(); return; }
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) closeSug();
    }
    if (e.key === 'Enter' && mod) { e.preventDefault(); onRun(); return; }
    if (e.key.toLowerCase() === 's' && mod) { e.preventDefault(); onSave(); return; }
    if (mod && (e.code === 'Space' || e.key === ' ')) { e.preventDefault(); suggest(true); return; }
    if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); return; }
    if (e.key === 'Tab') {
      e.preventDefault();
      const { selectionStart: a, selectionEnd: b } = ta;
      if (a === b && !e.shiftKey) { put('  '); return; }
      // เลือกหลายบรรทัด → เยื้องเข้า/ออกทั้งก้อน
      const s = ta.value.lastIndexOf('\n', a - 1) + 1, block = ta.value.slice(s, b);
      const out = e.shiftKey ? block.replace(/^ {1,2}/gm, '') : block.replace(/^/gm, '  ');
      ta.setRangeText(out, s, b, 'select'); changed();
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      // ขึ้นบรรทัดใหม่ → เยื้องเท่าบรรทัดก่อน (+2 ถ้าจบด้วย { ( [ )
      e.preventDefault();
      const before = ta.value.slice(lineStart(), ta.selectionStart).trimEnd();
      put('\n' + indentOf() + (/[{([]$/.test(before) ? '  ' : ''));
    }
  });

  // ================= ช่องค้นหาคำสั่ง (Ctrl+K / ปุ่ม 🔍) =================
  // คำที่พิมพ์ค้างไว้หน้าเคอร์เซอร์ (เช่น "รอ" หรือ "s.cir") = คำค้นเริ่มต้น
  function palette() {
    closeSug();
    const pos = ta.selectionStart, cw = currentWord() || { w: '', start: pos };
    openPalette(async (it, mode) => {
      ta.focus();
      if (!it) { ta.setSelectionRange(pos, pos); return; }
      if (mode === 'example') {
        if (it.exampleWhole) {
          if (!(await ask(`ตัวอย่างของ "${it.label}" เป็นไฟล์เต็ม — แทนโค้ดทั้งหมดในช่องนี้?`, { ok: 'แทนทั้งหมด' }))) return;
          ta.focus(); ta.select(); put(it.example); return;
        }
        ta.setRangeText('', cw.start, pos, 'end');
        api.insert(it.example);
        return;
      }
      accept(it, cw.start, pos);
    }, { query: cw.w.replace(/^s\./, '') });
  }

  const api = {
    palette,
    suggest: () => { ta.focus(); suggest(true); },
    get value() { return ta.value; },
    set value(v) { ta.value = v; paint(); },
    /** แทรกโค้ดที่เคอร์เซอร์ (ขึ้นบรรทัดใหม่ เยื้องตามบรรทัดปัจจุบัน) */
    insert(text) {
      // ยังไม่ได้คลิกในโค้ด (เคอร์เซอร์อยู่ต้นหรือท้ายไฟล์ นอกฟังก์ชัน) → แทรกท้ายฟังก์ชันแทน ไม่อย่างนั้นโค้ดจะผิด
      const end = ta.value.match(/\n\}\s*(?:\/\/ ข้อมูลของ[\s\S]*)?$/);
      if (end && (ta.selectionEnd === 0 || ta.selectionStart > end.index)) {
        ta.setSelectionRange(end.index, end.index); ta.focus(); put('\n  ' + text.split('\n').join('\n  ')); return;
      }
      const ind = indentOf(), atEmpty = !ta.value.slice(lineStart(), ta.selectionStart).trim();
      const body = text.split('\n').join('\n' + ind);
      ta.focus();
      put(atEmpty ? body : '\n' + ind + body);
    },
    focus: () => ta.focus(),
    textarea: ta,
    /** เรียกตอนออกจากหน้า */
    destroy() { sug.remove(); window.removeEventListener('scroll', onScroll, true); document.removeEventListener('selectionchange', onSel); },
  };
  return api;
}

/** เปลี่ยน import แบบ './x.js' ให้เป็นที่อยู่เต็ม เพื่อรันโค้ดจากในหน้าเว็บได้ (base = ที่อยู่ไฟล์จริง) */
export function toRunnable(code, filePath) {
  const base = new URL(filePath, location.href).href;
  return code.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"]+)\2/g, (_, a, q, spec) => a + q + new URL(spec, base).href + q);
}

/** รันโค้ดเป็นโมดูล คืน exports */
export async function importCode(code, filePath) {
  const url = URL.createObjectURL(new Blob([toRunnable(code, filePath)], { type: 'text/javascript' }));
  try { return await import(url); } finally { URL.revokeObjectURL(url); }
}
