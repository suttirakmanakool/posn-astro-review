export const esc = s =>
  String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const tex = (s, display = false) =>
  katex.renderToString(s, { displayMode: display, throwOnError: false, strict: false });

export const renderMath = el => renderMathInElement(el, {
  delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
  throwOnError: false, strict: false,
});

export const fmt = sec =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

/** กล่องถามยืนยันของเว็บเอง (confirm() ของเบราว์เซอร์ถูกปิดในบางแอป ทำให้ปุ่มเหมือนกดไม่ติด)
 *  ใช้: if (!(await ask('ลบไหม?', { ok: '🗑 ลบ', danger: true }))) return; */
export function ask(msg, { ok = 'ตกลง', cancel = 'ยกเลิก', danger = false } = {}) {
  return new Promise(done => {
    const d = document.createElement('dialog');
    d.className = 'ask';
    d.innerHTML = `<p></p><div class="row-btns"><button data-a="no">${esc(cancel)}</button><button data-a="yes" class="${danger ? 'danger' : 'primary'}">${esc(ok)}</button></div>`;
    d.querySelector('p').textContent = msg;
    let yes = false;
    d.querySelector('[data-a=yes]').onclick = () => { yes = true; d.close(); };
    d.querySelector('[data-a=no]').onclick = () => d.close();
    d.onclick = e => { if (e.target === d) d.close(); }; // แตะนอกกล่อง = ยกเลิก
    d.onclose = () => { d.remove(); done(yes); };
    document.body.appendChild(d);
    d.showModal(); // Esc = ยกเลิก · โฟกัสเริ่มที่ปุ่มยกเลิก
  });
}

/** กล่องถามข้อความ → คืนข้อความ หรือ null ถ้ายกเลิก */
export function askText(msg, { value = '', placeholder = '', ok = 'ตกลง' } = {}) {
  return new Promise(done => {
    const d = document.createElement('dialog');
    d.className = 'ask';
    d.innerHTML = '<form method="dialog"><label><span></span><input autocomplete="off"></label><div class="row-btns"><button type="button">ยกเลิก</button><button class="primary"></button></div></form>';
    const inp = d.querySelector('input'), [no, yes] = d.querySelectorAll('button');
    d.querySelector('span').textContent = msg; inp.value = value; inp.placeholder = placeholder; yes.textContent = ok;
    let out = null;
    d.querySelector('form').onsubmit = () => { out = inp.value; };
    no.onclick = () => d.close();
    d.onclose = () => { d.remove(); done(out); };
    document.body.appendChild(d); d.showModal(); inp.focus(); inp.select();
  });
}

export function toast(msg, kind = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2200);
  setTimeout(() => t.remove(), 2700);
}
