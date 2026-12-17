// ช่องเขียนโค้ดในหน้าเว็บ (ใช้แทน VS Code ได้ ทั้งบนคอมและมือถือ)
// ช่องพิมพ์โปร่งใสวางทับโค้ดที่ระบายสีแล้ว → พิมพ์ไป สีเปลี่ยนตาม
import { esc } from './util.js';
import { highlight } from './highlight.js';
import { openPalette } from './palette.js';

/**
 * box = กล่องที่จะใส่ช่องโค้ด · opts.onChange(code) · opts.onRun() (Ctrl+Enter) · opts.onSave() (Ctrl+S)
 * คืน { value, insert(text), focus() }
 */
export function codeEditor(box, code, { onChange = () => {}, onRun = () => {}, onSave = () => {} } = {}) {
  box.classList.add('g-ed', 'code-ed');
  box.innerHTML = `<div class="g-ed-in"><pre class="hl" aria-hidden="true"></pre>
    <textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="ช่องเขียนโค้ด">${esc(code)}</textarea></div>`;
  const ta = box.querySelector('textarea'), pre = box.querySelector('pre');
  const paint = () => { pre.innerHTML = highlight(ta.value + (ta.value.endsWith('\n') ? ' ' : '')); };
  const changed = () => { paint(); onChange(ta.value); };
  paint();

  const lineStart = () => ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1;
  const indentOf = () => ta.value.slice(lineStart()).match(/^[ \t]*/)[0];
  const put = text => { ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end'); changed(); };

  ta.addEventListener('input', changed);
  ta.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Enter' && mod) { e.preventDefault(); onRun(); return; }
    if (e.key.toLowerCase() === 's' && mod) { e.preventDefault(); onSave(); return; }
    if (mod && (e.code === 'Space' || e.key === ' ' || e.key.toLowerCase() === 'k')) { e.preventDefault(); palette(); return; }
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

  // 🔍 ค้นหาคำสั่งจากคู่มือ: คำที่พิมพ์ค้างไว้หน้าเคอร์เซอร์ (เช่น "วงกลม" หรือ "s.cir") = คำค้นเริ่มต้น
  function palette() {
    const pos = ta.selectionStart;
    const word = ta.value.slice(0, pos).match(/[\w.฀-๿]*$/)[0];
    const query = word.replace(/^s\./, '');
    openPalette(it => {
      ta.focus();
      if (!it) { ta.setSelectionRange(pos, pos); return; }
      if (it.whole) {
        if (!confirm(`"${it.fn}" เป็นตัวอย่างแบบไฟล์เต็ม — แทนโค้ดทั้งหมดในช่องนี้ด้วยตัวอย่างนี้?\n(ถ้าไม่ต้องการ กด ยกเลิก แล้วคัดลอกบางส่วนจากคู่มือแทน)`)) return;
        ta.select(); put(it.code); return;
      }
      ta.setSelectionRange(pos - word.length, pos);
      ta.setRangeText('', pos - word.length, pos, 'end');
      api.insert(it.code);
    }, { query });
  }

  const api = {
    palette,
    get value() { return ta.value; },
    set value(v) { ta.value = v; paint(); },
    /** แทรกโค้ดที่เคอร์เซอร์ (ขึ้นบรรทัดใหม่ เยื้องตามบรรทัดปัจจุบัน) */
    insert(text) {
      const ind = indentOf(), atEmpty = !ta.value.slice(lineStart(), ta.selectionStart).trim();
      const body = text.split('\n').join('\n' + ind);
      ta.focus();
      put(atEmpty ? body : '\n' + ind + body);
    },
    focus: () => ta.focus(),
    textarea: ta,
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
