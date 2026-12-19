// ∑ แป้นสมการ: กดแล้วได้ LaTeX ไม่ต้องจำคำสั่ง
// มือถือ: ตอนแป้นนี้เปิด ช่องพิมพ์ถูกตั้ง inputmode="none" แป้นของเครื่องจึงไม่เด้งขึ้นมาทับ · กด "⌨ พิมพ์ข้อความ" เพื่อสลับกลับ
// ในช่องข้อความ ระบบใส่ $...$ ให้เอง · ในช่องสมการล้วน (data-f=math) ไม่ใส่
import { tex, esc } from './util.js';

const FIELDS = '#ans, #x-ans, .t-q textarea, #g-note, #f-question, #p-text, #n-text, .step-edit textarea, input[data-f=math]';
// ปุ่ม = LaTeX ที่ใส่ · □ = ช่องที่ต้องเติม (เคอร์เซอร์ไปช่องแรก) · [ที่แสดงบนปุ่ม, ที่ใส่] ถ้าไม่เหมือนกัน
const T = {
  'พื้นฐาน': [...'789'].concat(['+', '-', '4', '5', '6', ['\\times', '\\times '], ['\\div', '\\div '], '1', '2', '3', '=', ['\\frac{a}{b}', '\\frac{□}{□}'], '0', '.', ['x^{n}', '^{□}'], ['x^{2}', '^{2}'], ['x_{n}', '_{□}'], ['(\\,)', '\\left(□\\right)'], ['\\sqrt{x}', '\\sqrt{□}'], ['\\sqrt[n]{x}', '\\sqrt[□]{□}'], ['\\times 10^{n}', '\\times 10^{□}'], ['\\pm', '\\pm '], 'x', 'y', 'a', 'r', 't', 'v', 'm', 'F', ',', ['\\%', '\\%'], ['^\\circ', '^\\circ '], '/', ['|x|', '\\left|□\\right|'], ['\\text{ข้อความ}', '\\text{□}']]),
  'ดาราศาสตร์': [['M_\\odot', 'M_\\odot '], ['L_\\odot', 'L_\\odot '], ['R_\\odot', 'R_\\odot '], ['T_\\odot', 'T_\\odot '], ['M_\\oplus', 'M_\\oplus '], ['R_\\oplus', 'R_\\oplus '], ['\\text{AU}', '\\ \\text{AU}'], ['\\text{pc}', '\\ \\text{pc}'], ['\\text{ly}', '\\ \\text{ly}'], ['\\text{m/s}', '\\ \\text{m/s}'], ['\\text{W/m}^2', '\\ \\text{W/m}^2'], ['\\text{K}', '\\ \\text{K}'], ['30^\\circ', '^\\circ '], ["30'", "'"], ["30''", "''"], ['12^{h}', '^{\\text{h}}'], ['12^{m}', '^{\\text{m}}'], ['12^{s}', '^{\\text{s}}'],
    ['T^2=a^3', 'T^2 = a^3'], ['\\frac{GMm}{r^2}', 'F = \\frac{GMm}{r^2}'], ['T^2=\\frac{4\\pi^2a^3}{GM}', 'T^2 = \\frac{4\\pi^2 a^3}{GM}'], ['v=\\sqrt{\\frac{GM}{r}}', 'v = \\sqrt{\\frac{GM}{r}}'], ['v=\\sqrt{\\frac{2GM}{r}}', 'v = \\sqrt{\\frac{2GM}{r}}'], ['v^2=GM(\\frac2r-\\frac1a)', 'v^2 = GM\\left(\\frac{2}{r} - \\frac{1}{a}\\right)'], ['r=\\frac{a(1-e^2)}{1+e\\cos\\theta}', 'r = \\frac{a(1-e^2)}{1+e\\cos\\theta}'], ['L=4\\pi R^2\\sigma T^4', 'L = 4\\pi R^2 \\sigma T^4'], ['F=\\frac{L}{4\\pi d^2}', 'F = \\frac{L}{4\\pi d^2}'], ['m_1-m_2=-2.5\\log\\frac{F_1}{F_2}', 'm_1 - m_2 = -2.5\\log\\frac{F_1}{F_2}'], ['m-M=5\\log d-5', 'm - M = 5\\log d - 5'], ['d=\\frac1p', 'd = \\frac{1}{p}'], ['\\lambda_{max}T=b', '\\lambda_{max} T = b'], ['\\frac{\\Delta\\lambda}{\\lambda}=\\frac vc', '\\frac{\\Delta\\lambda}{\\lambda} = \\frac{v}{c}'], ['v=H_0d', 'v = H_0 d'], ['\\theta=1.22\\frac\\lambda D', '\\theta = 1.22\\frac{\\lambda}{D}'], ['\\frac1S=\\left|\\frac1{P_1}-\\frac1{P_2}\\right|', '\\frac{1}{S} = \\left|\\frac{1}{P_1} - \\frac{1}{P_2}\\right|'], ['\\sin h=\\dots', '\\sin h = \\sin\\phi\\sin\\delta + \\cos\\phi\\cos\\delta\\cos H']],
  'กรีก': ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta', 'theta', 'vartheta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'rho', 'sigma', 'tau', 'upsilon', 'phi', 'varphi', 'chi', 'psi', 'omega', 'Gamma', 'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Phi', 'Psi', 'Omega'].map(n => ['\\' + n, '\\' + n + ' ']),
  'ฟังก์ชัน': [...['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh'].map(n => ['\\' + n, '\\' + n + ' ']), ['\\sin^2', '\\sin^2 '], ['\\cos^2', '\\cos^2 '], ['\\sin^{-1}', '\\sin^{-1} '], ['\\log', '\\log '], ['\\log_{a}', '\\log_{□} '], ['\\ln', '\\ln '], ['e^{x}', 'e^{□}'], ['10^{x}', '10^{□}'], ['\\max', '\\max '], ['\\min', '\\min ']],
  'แคลคูลัส': [['\\int', '\\int □\\,dx'], ['\\int_a^b', '\\int_{□}^{□} □\\,dx'], ['\\oint', '\\oint '], ['\\iint', '\\iint '], ['\\sum_{i=1}^{n}', '\\sum_{□}^{□} '], ['\\prod', '\\prod_{□}^{□} '], ['\\lim_{x\\to a}', '\\lim_{□ \\to □} '], ['\\frac{d}{dx}', '\\frac{d□}{d□}'], ['\\frac{d^2y}{dx^2}', '\\frac{d^2□}{d□^2}'], ['\\frac{\\partial f}{\\partial x}', '\\frac{\\partial □}{\\partial □}'], ['\\dot{x}', '\\dot{□}'], ['\\ddot{x}', '\\ddot{□}'], ["f'", "'"], ['dx', '\\,dx'], ['\\nabla', '\\nabla '], ['\\Delta x', '\\Delta '], ['\\infty', '\\infty '], ['\\Big|_a^b', '\\Big|_{□}^{□}']],
  'สัญลักษณ์': [...['ne', 'approx', 'sim', 'equiv', 'propto', 'cong', 'leq', 'geq', 'll', 'gg', 'cdot', 'mp', 'to', 'Rightarrow', 'Leftrightarrow', 'therefore', 'because', 'angle', 'triangle', 'perp', 'parallel', 'in', 'notin', 'subset', 'cup', 'cap', 'forall', 'exists', 'hbar', 'ell', 'odot', 'oplus'].map(n => ['\\' + n, '\\' + n + ' ']), ['<', '<'], ['>', '>'], ['\\dots', '\\dots '], ['!', '!'], [':', ':'], ['\\{\\,\\}', '\\{□\\}'], ['[\\,]', '\\left[□\\right]'], ['n!', '!'], ['\\binom{n}{r}', '\\binom{□}{□}']],
  'เวกเตอร์/ตาราง': [['\\vec{v}', '\\vec{□}'], ['\\hat{r}', '\\hat{□}'], ['\\bar{x}', '\\bar{□}'], ['\\overrightarrow{AB}', '\\overrightarrow{□}'], ['\\overline{AB}', '\\overline{□}'], ['\\mathbf{F}', '\\mathbf{□}'], ['\\times', '\\times '], ['\\cdot', '\\cdot '], ['\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}', '\\begin{pmatrix} □ & □ \\\\ □ & □ \\end{pmatrix}'], ['\\begin{pmatrix}a\\\\b\\end{pmatrix}', '\\begin{pmatrix} □ \\\\ □ \\end{pmatrix}'], ['\\begin{cases}a\\\\b\\end{cases}', '\\begin{cases} □ \\\\ □ \\end{cases}'], ['\\begin{aligned}a&=b\\\\&=c\\end{aligned}', '\\begin{aligned} □ &= □ \\\\ &= □ \\end{aligned}'], ['\\underbrace{x}_{n}', '\\underbrace{□}_{□}'], ['\\boxed{x}', '\\boxed{□}'], ['\\cancel{x}', '\\cancel{□}']],
  'abc': null,
};
let pad = null, el = null, tab = 'พื้นฐาน', caps = false;
const raw = () => el?.matches('input[data-f=math]');

/** อยู่ใน $...$ ไหม → { in, from, to } ช่วงของสมการที่เคอร์เซอร์อยู่ */
function zone() {
  const s = el.value, at = el.selectionStart; if (raw()) return { in: true, from: 0, to: s.length };
  let on = false, from = 0; for (let i = 0; i < at; i++) if (s[i] === '$' && s[i - 1] !== '\\') { if (s[i + 1] === '$' && i + 1 < at) i++; on = !on; from = i + 1; }
  if (!on) return { in: false, from: at, to: at };
  const end = s.indexOf('$', at); return { in: true, from, to: end < 0 ? s.length : end };
}
/** ใส่ข้อความตรงเคอร์เซอร์ แบบที่กด Undo ได้ และหน้าเว็บรู้ว่ามีการพิมพ์ (event input) */
function put(text) {
  el.focus({ preventScroll: true });
  const before = el.value; if (text ? document.execCommand('insertText', false, text) : document.execCommand('delete')) return;
  if (el.value !== before) return;
  const a = el.selectionStart, b = el.selectionEnd, n = el.value.length - (b - a) + text.length; if (text && el.maxLength > 0 && n > el.maxLength) return;
  el.setRangeText(text, text || a !== b ? a : Math.max(0, a - 1), b, 'end'); el.dispatchEvent(new Event('input', { bubbles: true }));
}
function insert(code) {
  if (el.readOnly || el.disabled) return;
  const z = zone(), sel = el.value.slice(el.selectionStart, el.selectionEnd), start = el.selectionStart, wrap = !z.in;
  let text = code; if (sel && text.includes('□')) text = text.replace('□', () => sel); // เลือกข้อความไว้ → ใส่ในช่องแรก
  const hole = text.indexOf('□'), clean = text.replaceAll('□', ''), len = el.value.length;
  put(wrap ? `$${clean}$` : clean); if (el.value.length === len && !sel) return; // ยาวเกินที่ช่องรับได้
  const p = start + (wrap ? 1 : 0) + (hole < 0 ? clean.length : hole); el.setSelectionRange(p, p); paint();
}
// ช่องที่ยังว่าง: {} [] · ช่องในตาราง (เว้นวรรคสองครั้ง) · d/dx · ลิมิต · ตัวที่จะอินทิเกรต — เคอร์เซอร์ไปอยู่ก่อนตัวอักษรสุดท้ายของที่เจอ
const HOLE = /\{\}|\[\]| {2}|\{d\}|\{d\^2\}|\{\\partial \}|\\to \}|\} (?=\\,dx)/;
/** ไปช่องว่างถัดไป ไม่มีแล้ว = ออกจากวงเล็บ/สมการ */
function next() {
  const s = el.value, at = el.selectionStart, z = zone(); if (!z.in) return;
  const rest = s.slice(at, z.to), h = rest.slice(1).match(HOLE), m = h ? h.index + h[0].length - 2 : -1, close = rest.search(/[}\])]/);
  let p = h ? at + 1 + m + 1 : close >= 0 ? at + close + 1 : raw() ? z.to : Math.min(s.length, z.to + 1);
  if (!h && close < 0 && !raw() && s[z.to] !== '$') { el.setSelectionRange(z.to, z.to); put('$'); p = el.selectionStart; }
  el.setSelectionRange(p, p); paint();
}
const move = d => { const p = Math.max(0, Math.min(el.value.length, el.selectionStart + d)); el.setSelectionRange(p, p); paint(); };
/** ลบทีละคำสั่ง: \theta หายทั้งคำ · $$ ที่ว่างหายทั้งคู่ */
function back() {
  const a = el.selectionStart, b = el.selectionEnd, s = el.value; if (a !== b) { put(''); paint(); return; } if (!a) return;
  const cmd = s.slice(0, a).match(/\\(?:[a-zA-Z]+ ?|.)$/), pair = /^(\$\$|\{\}|\[\])$/.test(s.slice(a - 1, a + 1));
  el.setSelectionRange(a - (cmd ? cmd[0].length : 1), a + (pair ? 1 : 0)); put(''); paint();
}

function paint() {
  if (!pad || !el) return; const z = zone(), s = el.value.slice(z.from, z.to);
  const p = pad.querySelector('.mp-prev'); p.innerHTML = z.in && s.trim() ? tex(s) : `<span class="muted">${z.in ? 'พิมพ์สมการได้เลย' : 'กดปุ่มด้านล่างเพื่อเริ่มสมการ'}</span>`;
}
function keys() {
  const box = pad.querySelector('.mp-keys'), list = T[tab] || [...'qwertyuiopasdfghjklzxcvbnm'].map(c => (caps ? c.toUpperCase() : c));
  pad.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  box.className = 'mp-keys' + (tab === 'พื้นฐาน' ? ' five' : tab === 'ดาราศาสตร์' ? ' wide' : ''); box.scrollTop = 0;
  box.innerHTML = (tab === 'abc' ? `<button type="button" data-do="caps" class="${caps ? 'on' : ''}" aria-label="ตัวพิมพ์ใหญ่">⇧</button>` : '') + list.map(k => { const [show, code] = Array.isArray(k) ? k : [k, k]; return `<button type="button" data-in="${esc(code)}" aria-label="${esc(code.replaceAll('□', ' '))}">${tex(show)}</button>`; }).join('');
}
function open(target) {
  if (el && el !== target) el.removeAttribute('inputmode');
  el = target;
  if (!pad) {
    pad = document.createElement('div'); pad.id = 'mathpad'; pad.setAttribute('role', 'group'); pad.setAttribute('aria-label', 'แป้นสมการ');
    pad.innerHTML = `<div class="mp-top"><div class="mp-prev" aria-live="off"></div><button type="button" data-do="text">⌨ พิมพ์ข้อความ</button><button type="button" data-do="close" aria-label="ปิดแป้นสมการ">✕</button></div>
      <div class="mp-tabs">${Object.keys(T).map(t => `<button type="button" data-tab="${t}">${t}</button>`).join('')}</div><div class="mp-keys"></div>
      <div class="mp-foot"><button type="button" data-do="left" aria-label="เลื่อนซ้าย">◀</button><button type="button" data-do="right" aria-label="เลื่อนขวา">▶︎</button><button type="button" data-do="next" class="primary">ช่องถัดไป ⇥</button><button type="button" data-do="space">เว้นวรรค</button><button type="button" data-do="line" aria-label="ขึ้นบรรทัดใหม่">↵</button><button type="button" data-do="back" aria-label="ลบ">⌫</button></div>`;
    pad.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); }); // ไม่ให้ช่องพิมพ์เสียโฟกัส
    pad.addEventListener('mousedown', e => e.preventDefault());
    pad.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !el?.isConnected) return; const d = b.dataset;
      if (d.in) return insert(d.in);
      if (d.tab) { tab = d.tab; keys(); return; }
      ({ caps: () => { caps = !caps; keys(); }, left: () => move(-1), right: () => move(1), next, back, close, text: () => { const t = el; close(); t.blur(); setTimeout(() => t.focus(), 60); },
        space: () => { put(zone().in ? '\\ ' : ' '); paint(); }, line: () => { if (raw()) return; const z = zone(); if (z.in) { const p = Math.min(el.value.length, z.to + 1); el.setSelectionRange(p, p); } put('\n'); paint(); } })[d.do]?.();
    });
    document.body.append(pad);
  }
  document.body.classList.add('pad-open'); keys();
  el.setAttribute('inputmode', 'none'); el.blur(); // ปิดแป้นของเครื่องก่อน แล้วโฟกัสใหม่แบบไม่เรียกแป้นขึ้นมา
  setTimeout(() => { if (!pad) return; el.focus({ preventScroll: true }); paint(); const r = el.getBoundingClientRect(), room = innerHeight - pad.offsetHeight; if (r.top < 60 || r.top + Math.min(r.height, 120) > room) scrollBy({ top: r.top - Math.max(60, room - Math.min(r.height, room - 80) - 16), behavior: 'smooth' }); }, 60);
}
function close() { if (!pad) return; pad.remove(); pad = null; el?.removeAttribute('inputmode'); document.body.classList.remove('pad-open'); document.querySelectorAll('.mp-open.on').forEach(b => b.classList.remove('on')); }

export function addPadButtons(root) {
  if (root.id === 'mathpad') return;
  const list = [...(root.matches(FIELDS) ? [root] : []), ...root.querySelectorAll(FIELDS)];
  for (const f of list) {
    if (f.previousElementSibling?.classList.contains('mp-open')) continue;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mp-open'; b.textContent = '∑ แป้นสมการ'; b.setAttribute('aria-label', 'เปิดแป้นสมการ');
    b.onpointerdown = e => e.preventDefault();
    b.onclick = e => { e.preventDefault(); const was = pad && el === f; close(); if (!was) { open(f); b.classList.add('on'); } };
    f.before(b);
  }
}
document.addEventListener('selectionchange', () => { if (pad && document.activeElement === el) paint(); });
document.addEventListener('focusin', e => { if (pad && e.target !== el && !pad.contains(e.target) && e.target.matches('input, textarea, select')) { if (e.target.matches(FIELDS)) e.target.previousElementSibling?.click(); else close(); } });
document.addEventListener('keydown', e => { if (pad && e.key === 'Escape') close(); });
new MutationObserver(() => { if (pad && (!el.isConnected || el.readOnly)) close(); }).observe(document.getElementById('app'), { childList: true, subtree: true });
