// 🔍 ช่องค้นหาคำสั่ง (Ctrl+K หรือปุ่ม 🔍)
// พิมพ์ไทยหรืออังกฤษ เช่น "รอ" → await, s.wait · กด ▸ เพื่อดูคำอธิบายและตัวอย่าง
// ↑↓ เลือก · → ขยาย/ย่อ · Enter = แทรกคำสั่ง · Esc = ปิด
import { esc } from './util.js';
import { highlight } from './highlight.js';
import { rank, markMatch, KIND_ICON, completions } from './completions.js';

/** groups = ปุ่มกรองหมวด · rank = ตัวค้นหา (ค่าเริ่มต้น: ค้นคำสั่ง) — คู่มือใช้ช่องนี้ด้วยรายการของตัวเอง
 *  onPick(item, mode) · mode = 'cmd' (คำสั่งสั้น) | 'example' (ตัวอย่างเต็มจากคู่มือ) · ปิดเฉยๆ = onPick(null) */
export function openPalette(onPick, { query = '', rank: find = rank, count = completions().length, groups = null, unit = 'คำสั่ง',
  placeholder = '🔍 ค้นหาคำสั่ง เช่น รอ, วงกลม, เลื่อน, สี, 3 มิติ, moveTo', foot = 'Enter / ⤵ แทรกคำสั่ง', use = '⤵', useTitle = 'แทรกคำสั่งนี้', example = '' } = {}) {
  document.querySelector('.palette-wrap')?.remove();
  const wrap = document.createElement('div');
  wrap.className = 'palette-wrap';
  wrap.innerHTML = `
    <div class="palette" role="dialog" aria-label="ค้นหาคำสั่ง">
      <input class="pal-q" placeholder="${esc(placeholder)}" autocomplete="off" spellcheck="false">
      ${groups ? `<div class="pal-chips"><button class="on" data-chip="">ทั้งหมด</button>${groups.map(g => `<button data-chip="${g.id}">${g.icon} ${g.title}</button>`).join('')}</div>` : ''}
      <ul class="pal-list"></ul>
      <div class="pal-foot muted">↑↓ เลือก · → หรือ ▸ ดูคำอธิบาย · ${foot} · Esc ปิด · <span class="pal-n">${count}</span> ${unit}</div>
    </div>`;
  document.body.appendChild(wrap);
  const q = wrap.querySelector('.pal-q'), list = wrap.querySelector('.pal-list');
  let shown = [], sel = 0, open = -1, group = '';

  const search = () => { shown = find(q.value, { limit: 200, group }); wrap.querySelector('.pal-n').textContent = shown.length; sel = 0; open = -1; draw(); };
  const detail = it => `
    <div class="pal-detail">
      <div class="mono pal-sig">${esc(it.sig)}</div>
      ${it.desc ? `<p>${esc(it.desc)}</p>` : ''}
      ${it.insert ? `<div class="pal-sub">แทรกคำสั่ง:</div><pre class="hl">${highlight(it.insert.trim())}</pre>` : ''}
      ${it.example ? `<div class="pal-sub">ตัวอย่างจากคู่มือ:</div><pre class="hl">${highlight(it.example)}</pre>
        <button class="pal-ex">${example || '⤵ แทรกตัวอย่างเต็ม' + (it.exampleWhole ? ' (แทนทั้งไฟล์)' : '')}</button>` : ''}
    </div>`;
  const draw = () => {
    list.innerHTML = shown.length ? shown.map((it, i) => `
      <li class="${i === sel ? 'on' : ''} ${i === open ? 'open' : ''}" data-i="${i}">
        <div class="pal-row">
          <span class="pal-ic">${it.icon || KIND_ICON[it.kind]}</span>
          <span class="mono pal-label">${markMatch(it.label, q.value, esc)}</span>
          <small class="pal-th">${esc(groups ? it.th : it.th.split(' ').slice(0, 3).join(' '))}</small>
          <button class="pal-more" title="ดูคำอธิบาย">${i === open ? '▾' : '▸'}</button>
          <button class="pal-use primary" title="${useTitle}">${use}</button>
        </div>
        ${i === open ? detail(it) : ''}
      </li>`).join('')
      : '<li class="muted">ไม่พบคำสั่ง — ลองคำอื่น เช่น "รอ", "วงกลม", "สี"</li>';
    list.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    list.querySelectorAll('[data-i]').forEach(li => {
      const i = +li.dataset.i;
      li.querySelector('.pal-row').onclick = e => {
        if (e.target.closest('.pal-use')) return pick(i, 'cmd');
        sel = i; open = open === i ? -1 : i; draw();
      };
      li.querySelector('.pal-ex')?.addEventListener('click', () => pick(i, 'example'));
    });
  };
  const close = () => wrap.remove();
  const pick = (i, mode) => { const it = shown[i]; if (!it) return; close(); onPick(it, mode); };

  wrap.querySelectorAll('[data-chip]').forEach(b => b.onclick = () => {
    group = b.dataset.chip;
    wrap.querySelectorAll('[data-chip]').forEach(x => x.classList.toggle('on', x === b));
    search(); q.focus();
  });
  q.oninput = search;
  q.onkeydown = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, shown.length - 1); if (open >= 0) open = sel; draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); if (open >= 0) open = sel; draw(); }
    else if (e.key === 'ArrowRight' && q.selectionStart === q.value.length) { e.preventDefault(); open = open === sel ? -1 : sel; draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(sel, 'cmd'); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); onPick(null); }
  };
  wrap.onclick = e => { if (e.target === wrap) { close(); onPick(null); } };
  q.value = query;
  search();
  q.focus();
}
