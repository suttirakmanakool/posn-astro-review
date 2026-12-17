// 🔍 ช่องค้นหาคำสั่งจากคู่มือ (คล้าย IntelliSense ของ VS Code)
// เปิดด้วย Ctrl+Space / Ctrl+K หรือปุ่ม 🔍 · พิมพ์ไทยหรืออังกฤษ เช่น วงกลม, เลื่อน, orbit
// ↑↓ เลือก · Enter = แทรก · Esc = ปิด
import { esc } from './util.js';
import { highlight } from './highlight.js';
import { guideSnippets } from './guide.js';

let items = null;

/** onPick(item) เรียกเมื่อเลือกคำสั่ง · item = { fn, desc, code, whole, sec } */
export function openPalette(onPick, { query = '' } = {}) {
  items ??= guideSnippets().map(it => ({ ...it, hay: `${it.fn} ${it.desc} ${it.params} ${it.sec}`.toLowerCase(), fnl: it.fn.toLowerCase() }));
  document.querySelector('.palette-wrap')?.remove();
  const wrap = document.createElement('div');
  wrap.className = 'palette-wrap';
  wrap.innerHTML = `
    <div class="palette" role="dialog" aria-label="ค้นหาคำสั่งจากคู่มือ">
      <input class="pal-q" placeholder="🔍 ค้นหาคำสั่ง เช่น วงกลม, สมการ, เลื่อน, วงโคจร, 3 มิติ" autocomplete="off" spellcheck="false">
      <div class="pal-body"><ul class="pal-list"></ul><div class="pal-prev"></div></div>
      <div class="pal-foot muted">↑↓ เลือก · Enter แทรกโค้ด · Esc ปิด · ${items.length} คำสั่งจากคู่มือ</div>
    </div>`;
  document.body.appendChild(wrap);
  const q = wrap.querySelector('.pal-q'), list = wrap.querySelector('.pal-list'), prev = wrap.querySelector('.pal-prev');
  let shown = [], sel = 0;

  const search = () => {
    const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    shown = items
      .map(it => {
        if (!words.every(w => it.hay.includes(w))) return null;
        // ชื่อคำสั่งตรง > ขึ้นต้นด้วย > อยู่ในคำอธิบาย
        const score = words.reduce((n, w) => n + (it.fnl.includes(w) ? 3 : 0) + (it.fnl.startsWith('s.' + w) || it.fnl.startsWith(w) ? 2 : 0), 0);
        return { it, score };
      })
      .filter(Boolean).sort((a, b) => b.score - a.score).map(x => x.it);
    sel = 0; draw();
  };
  const draw = () => {
    list.innerHTML = shown.length ? shown.map((it, i) => `
      <li class="${i === sel ? 'on' : ''}" data-i="${i}">
        <b class="mono">${esc(it.fn)}</b>${it.whole ? ' <span class="pal-tag">ไฟล์เต็ม</span>' : ''}
        <small>${esc(it.sec)} · ${esc(it.desc.slice(0, 70))}</small></li>`).join('')
      : '<li class="muted">ไม่พบคำสั่ง — ลองคำอื่น เช่น "วงกลม" หรือ "s.tex"</li>';
    list.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    const it = shown[sel];
    prev.innerHTML = it ? `<p>${esc(it.desc)}</p><pre class="hl">${highlight(it.code)}</pre>
      ${it.whole ? '<p class="warn-text">⚠ ตัวอย่างนี้เป็นไฟล์เต็ม — เลือกแล้วจะถามก่อนแทนโค้ดทั้งหมด</p>' : ''}
      <button class="primary pal-use">⤵ แทรกโค้ดนี้</button>` : '';
    prev.querySelector('.pal-use')?.addEventListener('click', () => pick(sel));
    list.querySelectorAll('[data-i]').forEach(li => {
      li.onmousemove = () => { if (sel !== +li.dataset.i) { sel = +li.dataset.i; draw(); } };
      li.onclick = () => { sel = +li.dataset.i; matchMedia('(hover: none)').matches ? draw() : pick(sel); };
    });
  };
  const close = () => { wrap.remove(); };
  const pick = i => { const it = shown[i]; if (!it) return; close(); onPick(it); };

  q.oninput = search;
  q.onkeydown = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, shown.length - 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); onPick(null); }
  };
  wrap.onclick = e => { if (e.target === wrap) { close(); onPick(null); } };
  q.value = query;
  search();
  q.focus();
}
