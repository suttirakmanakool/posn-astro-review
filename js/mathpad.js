// ∑ แป้นสมการแบบ Desmos: พิมพ์แล้วเห็นเป็นสมการเลย ไม่ต้องพิมพ์ $ หรือจำคำสั่ง LaTeX
// ช่องสมการด้านบนแป้นใช้ MathLive (โหลดจากเน็ตเมื่อเปิดแป้นครั้งแรก) · พิมพ์ / = เศษส่วน ^ = ยกกำลัง sqrt = รูท pi = π
// ช่องพิมพ์โชว์สมการเป็นรูปแบบ Word (Alt+=) · กดที่รูปสมการเพื่อแก้ · ข้อมูลที่เก็บยังเป็นข้อความที่มี $...$ เหมือนเดิม
// มือถือ: ตอนแป้นนี้เปิด ช่องพิมพ์ถูกตั้ง inputmode="none" แป้นของเครื่องจึงไม่เด้งขึ้นมาทับ · กด "⌨ พิมพ์ข้อความ" เพื่อสลับกลับ
import { tex, esc, toast } from './util.js';

const ML = 'https://cdn.jsdelivr.net/npm/mathlive@0.111.4/mathlive.min.mjs'; // MIT License
const FIELDS = '#ans, #x-ans, .t-q textarea, #g-note, #f-question, #p-text, #n-text, .step-edit textarea, input[data-f=math]';
// ปุ่ม = [ที่แสดงบนปุ่ม (LaTeX), ที่ใส่] · □ = ช่องที่ต้องเติม (เคอร์เซอร์ไปช่องแรก) · ป้ายที่ขึ้นต้นด้วย ! = ตัวหนังสือธรรมดา
const fn = n => ['\\' + n, `\\${n}\\left(□\\right)`], op = n => ['\\operatorname{' + n + '}', `\\operatorname{${n}}\\left(□\\right)`], sym = n => ['\\' + n, '\\' + n + ' '];
const MAIN = [['x', 'x'], ['y', 'y'], ['a^2', '^2'], ['a^b', '^{□}'], ['!αβγ', 'greek'], ['(', '\\left(□\\right)'], [')', ')'], ['<', '<'], ['>', '>'], ['30^\\circ', '^{\\circ}'], ['|a|', '\\left|□\\right|'], [',', ','], ['\\le', '\\le '], ['\\ge', '\\ge '], ["30'", '^{\\prime}'], ['!ABC', 'abc'], ['\\frac{a}{b}', '\\frac{□}{□}'], ['\\sqrt{\\,}', '\\sqrt{□}'], ['\\pi', '\\pi '], ["30''", '^{\\prime\\prime}']];
const NUM = [...'789', ['\\div', '\\div '], ...'456', ['\\times', '\\times '], ...'123', ['-', '-'], '0', '.', '=', ['+', '+']].map(k => (Array.isArray(k) ? k : [k, k]));
const FN = {
  'ตรีโกณมิติ': ['sin', 'cos', 'tan', 'csc', 'sec', 'cot'].map(fn),
  'ตรีโกณมิติผกผัน': ['sin', 'cos', 'tan', 'csc', 'sec', 'cot'].map(n => [`\\${n}^{-1}`, `\\${n}^{-1}\\left(□\\right)`]),
  'ไฮเพอร์โบลิก': ['sinh', 'cosh', 'tanh'].map(fn),
  'ลอการิทึม · เลขยกกำลัง': [['\\log', '\\log\\left(□\\right)'], ['\\log_{a}', '\\log_{□}\\left(□\\right)'], ['\\ln', '\\ln\\left(□\\right)'], ['e^{x}', 'e^{□}'], ['10^{x}', '10^{□}'], ['\\times10^{n}', '\\times10^{□}'], ['\\sqrt[n]{x}', '\\sqrt[□]{□}'], ['x_{n}', '_{□}'], ['\\pm', '\\pm ']],
  'แคลคูลัส': [['\\frac{d}{dx}', '\\frac{d}{d□}'], ['\\frac{dy}{dx}', '\\frac{d□}{d□}'], ['\\frac{d^2y}{dx^2}', '\\frac{d^2□}{d□^2}'], ['\\frac{\\partial f}{\\partial x}', '\\frac{\\partial □}{\\partial □}'], ['\\int', '\\int □\\,d□'], ['\\int_a^b', '\\int_{□}^{□}□\\,d□'], ['\\lim_{x\\to a}', '\\lim_{□\\to □}'], ['\\sum_{i=1}^{n}', '\\sum_{□}^{□}'], ['\\prod', '\\prod_{□}^{□}'], ['\\dot{x}', '\\dot{□}'], ['\\ddot{x}', '\\ddot{□}'], ["f'", "'"], ['\\Delta x', '\\Delta '], ['\\nabla', '\\nabla '], ['\\infty', '\\infty '], ['\\oint', '\\oint ']],
  'สถิติ': [op('mean'), op('median'), fn('min'), fn('max'), op('stdev'), op('var'), ['\\bar{x}', '\\bar{□}'], ['\\hat{p}', '\\hat{□}'], ['\\mu', '\\mu '], ['\\sigma', '\\sigma '], ['\\sigma^2', '\\sigma^2'], ['s^2', 's^2'], ['P(A)', 'P\\left(□\\right)'], ['E(X)', 'E\\left(□\\right)'], ['\\binom{n}{r}', '\\binom{□}{□}'], ['n!', '!']],
  'ทฤษฎีจำนวน': [['\\gcd', '\\gcd\\left(□\\right)'], op('lcm'), ['a\\bmod b', '\\bmod '], ['\\pmod{n}', '\\pmod{□}'], sym('equiv'), sym('mid'), sym('nmid'), ['\\lfloor x\\rfloor', '\\left\\lfloor □\\right\\rfloor'], ['\\lceil x\\rceil', '\\left\\lceil □\\right\\rceil'], ['n!', '!'], ['\\mathbb{N}', '\\mathbb{N}'], ['\\mathbb{Z}', '\\mathbb{Z}'], ['\\mathbb{Q}', '\\mathbb{Q}'], ['\\mathbb{R}', '\\mathbb{R}'], sym('in'), ['\\{\\,\\}', '\\left\\{□\\right\\}']],
  'เมทริกซ์ · เวกเตอร์': [['\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}', '\\begin{pmatrix}□&□\\\\□&□\\end{pmatrix}'], ['\\begin{pmatrix}a&b&c\\\\d&e&f\\\\g&h&i\\end{pmatrix}', '\\begin{pmatrix}□&□&□\\\\□&□&□\\\\□&□&□\\end{pmatrix}'], ['\\begin{pmatrix}a\\\\b\\end{pmatrix}', '\\begin{pmatrix}□\\\\□\\end{pmatrix}'], ['\\begin{pmatrix}a\\\\b\\\\c\\end{pmatrix}', '\\begin{pmatrix}□\\\\□\\\\□\\end{pmatrix}'], ['\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}', '\\begin{vmatrix}□&□\\\\□&□\\end{vmatrix}'], ['A^{T}', '^{T}'], ['A^{-1}', '^{-1}'], ['\\vec{v}', '\\vec{□}'], ['\\hat{r}', '\\hat{□}'], ['\\overrightarrow{AB}', '\\overrightarrow{□}'], ['\\|v\\|', '\\left\\|□\\right\\|'], ['\\cdot', '\\cdot '], ['\\times', '\\times '], ['\\begin{cases}a\\\\b\\end{cases}', '\\begin{cases}□\\\\□\\end{cases}']],
  'สัญลักษณ์': [...['ne', 'approx', 'sim', 'propto', 'cong', 'll', 'gg', 'to', 'Rightarrow', 'Leftrightarrow', 'therefore', 'because', 'angle', 'triangle', 'perp', 'parallel', 'subset', 'cup', 'cap', 'forall', 'exists', 'hbar', 'ell', 'dots'].map(sym), ['\\%', '\\%'], ['30^\\circ', '^\\circ'], ["30'", "'"], ["30''", "''"], ['[\\,]', '\\left[□\\right]'], ['\\boxed{x}', '\\boxed{□}'], ['\\text{abc}', '\\text{□}']],
};
const GREEK = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta', 'theta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'rho', 'sigma', 'tau', 'upsilon', 'phi', 'varphi', 'chi', 'psi', 'omega', 'Gamma', 'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Phi', 'Psi', 'Omega'].map(sym);
const FN2 = {
  'ดาราศาสตร์ · หน่วย': [['M_\\odot', 'M_\\odot '], ['L_\\odot', 'L_\\odot '], ['R_\\odot', 'R_\\odot '], ['T_\\odot', 'T_\\odot '], ['M_\\oplus', 'M_\\oplus '], ['R_\\oplus', 'R_\\oplus '], ['\\text{AU}', '\\ \\text{AU}'], ['\\text{pc}', '\\ \\text{pc}'], ['\\text{ly}', '\\ \\text{ly}'], ['\\text{m/s}', '\\ \\text{m/s}'], ['\\text{W/m}^2', '\\ \\text{W/m}^2'], ['\\text{K}', '\\ \\text{K}'], ['12^{h}', '^{\\text{h}}'], ['12^{m}', '^{\\text{m}}'], ['12^{s}', '^{\\text{s}}']],
};
Object.assign(FN, FN2);
// คำที่พิมพ์จากแป้นตัวอักษรแล้วเปลี่ยนเป็นรูปเอง (ยาวก่อน)
const WORDS = ['arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'sin', 'cos', 'tan', 'csc', 'sec', 'cot', 'log', 'ln', 'exp', 'lim', 'max', 'min', 'gcd', 'det', 'sqrt',
  ...GREEK.map(([g]) => g.slice(1))].sort((a, b) => b.length - a.length);
function autoWord() {
  const before = mf.getValue(0, mf.position, 'latex');
  const h = before.match(/\\(sin|cos|tan)\s*h$/); // sin แล้วพิมพ์ h ต่อ = sinh
  if (h) { mf.executeCommand('deleteBackward'); mf.executeCommand('deleteBackward'); mf.insert(`\\${h[1]}h`, { format: 'latex' }); return; }
  const m = before.match(/(\\?)([a-zA-Z]+)$/); if (!m || m[1]) return;
  const run = m[2], name = WORDS.find(w => run.endsWith(w)); if (!name) return;
  if (WORDS.some(w => w.length > name.length + 1 && w.startsWith(run))) return; // เช่น epsi กำลังจะเป็น epsilon ไม่ใช่ e+psi
  for (let i = 0; i < name.length; i++) mf.executeCommand('deleteBackward');
  mf.insert(name === 'sqrt' ? '\\sqrt{#?}' : '\\' + name + (name.length > 2 && !GREEK.some(([g]) => g.slice(1) === name) ? '' : ' '), { format: 'latex', selectionMode: 'placeholder' });
}
let pad = null, el = null, mf = null, cur = null, pos = 0, page = 'main', caps = false, lib = null, quiet = false, chipAt = 0;
const raw = () => el?.matches('input[data-f=math]');
const btn = ([show, code], cls = '') => `<button type="button" class="${cls}" data-in="${esc(code)}" aria-label="${esc(show.startsWith('!') ? show.slice(1) : code.replaceAll('□', ' '))}">${show.startsWith('!') ? esc(show.slice(1)) : tex(show)}</button>`;

// ---------- ช่องพิมพ์แบบ Word: ข้อความธรรมดา + สมการที่โชว์เป็นรูป ----------
// ข้อมูลจริงยังอยู่ใน <textarea> เดิม (ซ่อนไว้) เป็นข้อความที่มี $...$ ส่วนอื่นของเว็บจึงทำงานเหมือนเดิม
const views = new WeakMap(); // textarea → ช่องที่โชว์
const VALUE = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');

/** ข้อความ → ชิ้นๆ: { s } = ข้อความ · { tex, d, from, to } = สมการ ($ หรือ $$ แบบ d) */
function parse(s) {
  const out = []; let i = 0, last = 0;
  while (i < s.length) {
    if (s[i] === '\\') { i += 2; continue; }
    if (s[i] !== '$') { i++; continue; }
    const k = s[i + 1] === '$' ? 2 : 1, mark = k === 2 ? '$$' : '$'; let j = i + k, end = -1;
    while (j < s.length) { if (s[j] === '\\') { j += 2; continue; } if (s.startsWith(mark, j)) { end = j; break; } j++; }
    if (end < 0) break;
    if (i > last) out.push({ s: s.slice(last, i) });
    out.push({ tex: s.slice(i + k, end), d: k === 2, from: i + k, to: end });
    i = last = end + k;
  }
  if (last < s.length) out.push({ s: s.slice(last) });
  return out;
}
/** ช่องที่โชว์ → ข้อความที่มี $...$ */
function ser(n, top = n) {
  let s = '';
  for (const c of n.childNodes) {
    if (c.nodeType === 3) s += c.data.replace(/\u200b/g, '');
    else if (c.nodeType !== 1) continue;
    else if (c.classList.contains('eq')) s += c.dataset.src;
    else if (c.tagName === 'BR') { if (c !== top.lastChild) s += '\n'; }
    else if (c.tagName === 'DIV' || c.tagName === 'P') s += (s && !s.endsWith('\n') ? '\n' : '') + ser(c, c);
    else s += ser(c, top);
  }
  return s;
}
const lenOf = (c, v) => (c.nodeType === 3 ? c.data.length : c.classList?.contains('eq') ? c.dataset.src.length : c.tagName === 'BR' ? (c === v.lastChild ? 0 : 1) : ser(c).length);
/** ตำแหน่งใน DOM → ตำแหน่งในข้อความ */
function offsetAt(v, node, off) { const r = document.createRange(); r.setStart(v, 0); r.setEnd(node, off); const d = document.createElement('div'); d.append(r.cloneContents()); return ser(d); }
function caretOf(v) { const s = getSelection(); return s.rangeCount && v.contains(s.anchorNode) ? offsetAt(v, s.anchorNode, s.anchorOffset).length : null; }
/** วางเคอร์เซอร์ที่ตำแหน่งในข้อความ (ตกในสมการ = หลังสมการ) */
function place(v, at) {
  const r = document.createRange(); let left = at, ok = false;
  for (const c of v.childNodes) {
    const n = lenOf(c, v);
    if (c.nodeType === 3 && left <= n) { r.setStart(c, left); ok = true; break; }
    if (left < n || (left === n && c.nodeType === 1 && c.tagName !== 'BR')) { r.setStartAfter(c); ok = true; break; }
    left -= n;
  }
  if (!ok) { r.selectNodeContents(v); r.collapse(false); } else r.collapse(true);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}
function render(v, caret = null) {
  const ta = v._src;
  v.replaceChildren(...parse(ta.value).map(p => {
    if (p.s !== undefined) return document.createTextNode(p.s);
    const c = document.createElement('span'), mark = p.d ? '$$' : '$';
    c.className = 'eq' + (p.d ? ' eq-d' : ''); c.contentEditable = 'false'; c.dataset.src = mark + p.tex + mark; c.dataset.from = p.from;
    c.title = 'กดเพื่อแก้สมการ'; c.setAttribute('aria-label', 'สมการ ' + p.tex);
    c.innerHTML = p.tex.trim() ? tex(p.tex, p.d) : '<span class="muted">□</span>';
    if (pad && el === ta && cur?.from === p.from) c.classList.add('editing');
    return c;
  }));
  if (ta.value.endsWith('\n')) v.append(document.createElement('br')); // ให้บรรทัดว่างสุดท้ายโชว์
  v.classList.toggle('blank', !ta.value);
  editable(v);
  if (caret != null) place(v, caret);
}
function editable(v) {
  const ro = v._src.readOnly || v._src.disabled;
  if (ro) { v.contentEditable = 'false'; return; }
  try { v.contentEditable = 'plaintext-only'; } catch { /* เบราว์เซอร์เก่า */ }
  if (v.contentEditable !== 'plaintext-only') v.contentEditable = 'true';
}
/** พิมพ์ในช่องที่โชว์ → เขียนกลับลง textarea */
function sync(v) {
  const ta = v._src, s = ser(v), at = caretOf(v);
  if (ta.maxLength > 0 && s.length > ta.maxLength) { render(v, Math.min(at ?? 0, ta.value.length)); return; } // ยาวเกิน → ย้อนกลับ
  v._busy = true; ta.value = s; v._busy = false;
  v.classList.toggle('blank', !s);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  // พิมพ์ $...$ เองครบคู่ → เปลี่ยนเป็นรูปสมการทันที
  if ([...v.childNodes].some(n => n.nodeType === 3 && parse(n.data).some(p => p.tex !== undefined))) render(v, at);
  if (pad && el === ta) { pos = at ?? s.length; if (cur) stopEditing(); }
}
function richify(ta) {
  if (views.has(ta)) return;
  const v = document.createElement('div'); v._src = ta; views.set(ta, v);
  v.className = 'rich'; v.setAttribute('role', 'textbox'); v.setAttribute('aria-multiline', 'true'); v.spellcheck = false;
  v.dataset.ph = ta.placeholder || ''; v.setAttribute('aria-label', (ta.labels?.[0]?.textContent || ta.placeholder || 'ช่องพิมพ์').trim().slice(0, 80));
  v.style.setProperty('--rows', ta.rows || 3);
  ta.classList.add('rich-src'); ta.after(v);
  // โค้ดส่วนอื่นตั้งค่า .value หรือเรียก .focus() ที่ textarea → ช่องที่โชว์ตามไปด้วย
  Object.defineProperty(ta, 'value', { configurable: true, get() { return VALUE.get.call(this); }, set(x) { VALUE.set.call(this, x); if (!v._busy) render(v); } });
  ta.focus = o => v.focus(o);
  v.addEventListener('input', e => { if (!e.isComposing) sync(v); });
  v.addEventListener('compositionend', () => sync(v));
  v.addEventListener('pointerdown', e => { if (e.target.closest('.eq')) chipAt = Date.now(); });
  v.addEventListener('click', e => { const c = e.target.closest('.eq'); if (c && v.isContentEditable) editChip(v, c); });
  v.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
  const copy = e => { const s = getSelection(); if (!s.rangeCount || s.isCollapsed) return; const d = document.createElement('div'); d.append(s.getRangeAt(0).cloneContents()); e.clipboardData.setData('text/plain', ser(d)); e.preventDefault(); if (e.type === 'cut' && v.isContentEditable) document.execCommand('delete'); };
  v.addEventListener('copy', copy); v.addEventListener('cut', copy);
  new MutationObserver(() => editable(v)).observe(ta, { attributes: true, attributeFilter: ['readonly', 'disabled'] });
  render(v);
}
/** กดที่รูปสมการ → เปิดแป้นแก้สมการนั้น */
function editChip(v, c) {
  const ta = v._src, k = c.classList.contains('eq-d') ? 2 : 1, i = [...v.childNodes].indexOf(c);
  const from = offsetAt(v, v, i).length + k, to = from + c.dataset.src.length - 2 * k;
  if (pad && el === ta && mf) { startEditing(from, to); return; }
  const b = ta.previousElementSibling; close(); open(ta, { from, to }); b?.classList.add('on');
}
function startEditing(from, to) {
  cur = { from, to }; pos = to + (el.value.startsWith('$$', to) ? 2 : 1);
  quiet = true; mf.setValue(el.value.slice(from, to), { silenceNotifications: true }); quiet = false;
  mark(); focusMf();
}
function stopEditing() { cur = null; quiet = true; mf?.setValue('', { silenceNotifications: true }); quiet = false; mark(); }
function mark() { const v = views.get(el); v?.querySelectorAll('.eq').forEach(c => c.classList.toggle('editing', !!cur && +c.dataset.from === cur.from)); }

/** สมการในช่องบนของแป้น → เขียนลงข้อความ */
function setVal(x) { el.value = x; el.dispatchEvent(new Event('input', { bubbles: true })); }
function push() {
  if (quiet || !el) return;
  const latex = mf.getValue('latex').replace(/\\placeholder(\[[^\]]*\])?\{\}/g, '').replace(/^\\\s*$/, ''), s = el.value;
  if (raw()) { setVal(latex); return; }
  if (!cur) {
    if (!latex) return; const at = Math.min(pos, s.length);
    // ติด $ ของสมการข้างๆ จะกลายเป็น $$ → เว้นวรรคคั่น
    const pre = s[at - 1] === '$' ? ' ' : '', post = s[at] === '$' ? ' ' : '', f = at + pre.length + 1;
    cur = { from: f, to: f + latex.length };
    setVal(s.slice(0, at) + pre + '$' + latex + '$' + post + s.slice(at));
    pos = cur.to + 1; return;
  }
  const k = s.startsWith('$$', cur.to) && s.startsWith('$$', cur.from - 2) ? 2 : 1, f0 = cur.from, t0 = cur.to;
  if (!latex) { cur = null; pos = f0 - k; setVal(s.slice(0, f0 - k) + s.slice(t0 + k)); return; } // ลบหมด → เอา $ ออกด้วย
  cur = { from: f0, to: f0 + latex.length }; setVal(s.slice(0, f0) + latex + s.slice(t0));
  pos = cur.to + k;
}
/** จบสมการนี้ · ครั้งต่อไปเริ่มสมการใหม่ต่อท้าย */
function done() { if (raw()) { close(); return; } stopEditing(); focusMf(); }
function focusMf() { if (!mf) return; mf.focus({ preventScroll: true }); if (coarse()) mf.shadowRoot?.querySelector('textarea')?.setAttribute('inputmode', 'none'); }
const coarse = () => matchMedia('(pointer: coarse)').matches;
function insert(code) {
  if (el.readOnly || el.disabled) return;
  if (code === 'abc' || code === 'greek' || code === 'main') { page = code; keys(); return; }
  focusMf();
  // ตัวอักษรเดี่ยว = พิมพ์เหมือนแป้นจริง → s i n กลายเป็น sin (ฟังก์ชัน) เอง
  if (/^[a-zA-Z]$/.test(code)) { mf.insert(code, { format: 'latex' }); autoWord(); return; }
  mf.insert(code.replaceAll('□', '#?'), { selectionMode: 'placeholder', format: 'latex' }); fnPanel(false);
}
const ACT = {
  left: () => { focusMf(); mf.executeCommand('moveToPreviousChar'); },
  right: () => { focusMf(); mf.executeCommand('moveToNextChar'); },
  back: () => { focusMf(); mf.executeCommand('deleteBackward'); },
  next: () => { focusMf(); if (mf.getValue('latex').includes('\\placeholder')) mf.executeCommand('moveToNextPlaceholder'); else done(); },
  caps: () => { caps = !caps; keys(); },
  fn: () => fnPanel(),
  close: () => close(),
  text: () => { const t = el, v = views.get(t), at = pos; close(); if (v) { v.focus(); place(v, at); } else { t.blur(); setTimeout(() => t.focus(), 60); } },
};
const REPEAT = new Set(['left', 'right', 'back']); // กดค้างได้

function keys() {
  const box = pad.querySelector('.mp-main');
  const letters = [...'qwertyuiopasdfghjklzxcvbnm'].map(c => (caps ? c.toUpperCase() : c));
  box.className = 'mp-main' + (page !== 'main' ? ' abc' : '');
  box.innerHTML = page === 'abc'
    ? `<div class="mp-abc">${letters.map(c => btn([c, c])).join('')}<button type="button" data-do="caps" class="${caps ? 'on' : ''}" aria-pressed="${caps}" aria-label="ตัวพิมพ์ใหญ่">⇧</button>${btn(['!αβγ', 'greek'], 'dark')}${btn(['!123', 'main'], 'dark')}</div>`
    : page === 'greek'
    ? `<div class="mp-abc">${GREEK.map(k => btn(k)).join('')}${btn(['!ABC', 'abc'], 'dark')}${btn(['!123', 'main'], 'dark')}</div>`
    : `<div class="mp-a">${MAIN.map(k => btn(k, k[1] === 'abc' || k[1] === 'greek' ? 'dark' : '')).join('')}</div><div class="mp-b">${NUM.map(k => btn(k, /^[\d.]$/.test(k[1]) ? 'num' : '')).join('')}</div>`;
}
function fnPanel(on = !pad.querySelector('.mp-fn').classList.contains('open')) {
  const p = pad.querySelector('.mp-fn'); p.classList.toggle('open', on); pad.querySelector('[data-do=fn]').setAttribute('aria-expanded', on);
  if (on && !p.innerHTML) p.innerHTML = Object.entries(FN).map(([t, list]) => `<h4>${t}</h4><div class="mp-grid">${list.map(k => btn(k)).join('')}</div>`).join('');
}

async function open(target, edit = null) {
  const view = views.get(target);
  el = target; cur = null; pos = view ? caretOf(view) ?? el.value.length : 0;
  if (!pad) {
    pad = document.createElement('div'); pad.id = 'mathpad'; pad.setAttribute('role', 'group'); pad.setAttribute('aria-label', 'แป้นสมการ');
    pad.innerHTML = `<div class="mp-top"><div class="mp-field"><span class="muted">กำลังโหลด...</span></div><button type="button" data-do="text">⌨ พิมพ์ข้อความ</button><button type="button" data-do="close" aria-label="ปิดแป้นสมการ">✕</button></div>
      <div class="mp-body"><div class="mp-main"></div>
      <div class="mp-c"><button type="button" data-do="fn" class="mp-fnbtn" aria-expanded="false">ฟังก์ชัน ▴</button><button type="button" data-do="left" aria-label="เลื่อนซ้าย">←</button><button type="button" data-do="right" aria-label="เลื่อนขวา">→</button><button type="button" data-do="back" class="mp-back" aria-label="ลบ">⌫</button><button type="button" data-do="next" class="primary mp-next" title="ไปช่องถัดไป · ไม่มีช่องว่างแล้ว = จบสมการนี้">↵</button></div></div><div class="mp-fn" role="region" aria-label="ฟังก์ชันทั้งหมด"></div>`;
    let hold = 0;
    const stop = () => { clearTimeout(hold); clearInterval(hold); hold = 0; };
    pad.addEventListener('pointerdown', e => {
      const b = e.target.closest('button'); if (!b) { if (!e.target.closest('.mp-fn, .mp-field')) fnPanel(false); return; }
      e.preventDefault(); // ไม่ให้ช่องพิมพ์เสียโฟกัส
      const a = b.dataset.do; if (!REPEAT.has(a) || !el?.isConnected || !mf) return;
      ACT[a](); stop(); hold = setTimeout(() => { hold = setInterval(ACT[a], 60); }, 420); // กดค้าง = ทำซ้ำ
    });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave', 'contextmenu']) pad.addEventListener(t, stop);
    pad.addEventListener('mousedown', e => { if (!e.target.closest('.mp-field')) e.preventDefault(); });
    pad.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !el?.isConnected || !mf) return; const d = b.dataset;
      if (d.in) return insert(d.in);
      if (REPEAT.has(d.do) && e.detail) return; // ทำไปแล้วตอนกดลง
      ACT[d.do]?.();
    });
    document.body.append(pad); keys();
  }
  document.body.classList.add('pad-open');
  const box = view || el; box.setAttribute('inputmode', 'none'); box.blur(); // ไม่ให้แป้นของเครื่องเด้งขึ้นมาทับ
  try { await load(); } catch (err) { console.error(err); toast('โหลดแป้นสมการไม่ได้ — เช็กอินเทอร์เน็ตแล้วลองใหม่', 'err'); close(); return; }
  if (!pad || el !== target) return;
  if (raw()) { quiet = true; mf.setValue(el.value, { silenceNotifications: true }); quiet = false; cur = { from: 0, to: el.value.length }; focusMf(); }
  else if (edit) startEditing(edit.from, edit.to);
  else { stopEditing(); focusMf(); }
  const r = box.getBoundingClientRect(), room = innerHeight - pad.offsetHeight; if (r.top < 60 || r.top + Math.min(r.height, 120) > room) scrollBy({ top: r.top - Math.max(60, room - Math.min(r.height, room - 80) - 16), behavior: 'smooth' });
}
/** โหลด MathLive แล้วสร้างช่องสมการ (ครั้งเดียวต่อแป้น) */
async function load() {
  lib ??= import(ML).catch(e => { lib = null; throw e; });
  const { MathfieldElement } = await lib; if (!pad) return;
  if (mf && pad.contains(mf)) return;
  MathfieldElement.soundsDirectory = null; MathfieldElement.keypressSound = null; MathfieldElement.plonkSound = null;
  mf = new MathfieldElement(); mf.mathVirtualKeyboardPolicy = 'manual'; mf.smartFence = true; mf.placeholder = '\\text{พิมพ์สมการได้เลย เช่น x^2 หรือ a/b}';
  mf.setAttribute('aria-label', 'ช่องสมการ');
  mf.addEventListener('input', push);
  mf.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ACT.next(); } else if (e.key === 'Escape') close(); }, { capture: true });
  pad.querySelector('.mp-field').replaceChildren(mf);
  try { mf.menuItems = []; } catch { /* เมนูคลิกขวาของ MathLive ไม่จำเป็น */ }
}
function close() {
  if (!pad) return; pad.remove(); pad = null; mf = null; cur = null;
  if (el) { const v = views.get(el); (v || el).removeAttribute('inputmode'); v?.querySelectorAll('.eq.editing').forEach(c => c.classList.remove('editing')); }
  document.body.classList.remove('pad-open'); document.querySelectorAll('.mp-open.on').forEach(b => b.classList.remove('on'));
}

export function addPadButtons(root) {
  if (root.id === 'mathpad' || root.classList?.contains('rich')) return;
  const list = [...(root.matches(FIELDS) ? [root] : []), ...root.querySelectorAll(FIELDS)];
  for (const f of list) {
    if (f.tagName === 'TEXTAREA') richify(f);
    if (f.previousElementSibling?.classList.contains('mp-open')) continue;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mp-open'; b.textContent = '∑ แป้นสมการ'; b.setAttribute('aria-label', 'เปิดแป้นสมการ');
    b.onpointerdown = e => e.preventDefault();
    b.onclick = e => { e.preventDefault(); const was = pad && el === f; close(); if (!was) { open(f); b.classList.add('on'); } };
    f.before(b);
  }
}
// แตะข้อความ (ไม่ใช่สมการ) ตอนแป้นเปิด = สมการถัดไปจะใส่ตรงนั้น
document.addEventListener('selectionchange', () => {
  if (!pad || !el || Date.now() - chipAt < 400) return; const v = views.get(el);
  if (!v || document.activeElement !== v) return; const at = caretOf(v); if (at == null) return;
  pos = at; if (cur) stopEditing();
});
document.addEventListener('focusin', e => {
  const t = e.target; if (!pad || t === el || pad.contains(t) || t === mf) return;
  const v = t.closest?.('.rich');
  if (v) { if (v._src !== el) v._src.previousElementSibling?.click(); return; }
  if (t.matches('input, textarea, select')) { if (t.matches(FIELDS)) t.previousElementSibling?.click(); else close(); }
});
document.addEventListener('keydown', e => { if (pad && e.key === 'Escape') close(); });
new MutationObserver(() => { if (pad && (!el.isConnected || el.readOnly)) close(); }).observe(document.getElementById('app'), { childList: true, subtree: true });
