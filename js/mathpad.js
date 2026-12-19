// ∑ แป้นสมการแบบ Desmos: พิมพ์แล้วเห็นเป็นสมการเลย ไม่ต้องพิมพ์ $ หรือจำคำสั่ง LaTeX
// ช่องสมการด้านบนแป้นใช้ MathLive (โหลดจากเน็ตเมื่อเปิดแป้นครั้งแรก) · พิมพ์ / = เศษส่วน ^ = ยกกำลัง sqrt = รูท pi = π
// ทุกครั้งที่แก้ สมการจะถูกเขียนลงช่องข้อความเป็น $...$ ให้เอง (ช่องสมการล้วน data-f=math ไม่ใส่ $)
// มือถือ: ตอนแป้นนี้เปิด ช่องพิมพ์ถูกตั้ง inputmode="none" แป้นของเครื่องจึงไม่เด้งขึ้นมาทับ · กด "⌨ พิมพ์ข้อความ" เพื่อสลับกลับ
import { tex, esc, toast } from './util.js';

const ML = 'https://cdn.jsdelivr.net/npm/mathlive@0.111.4/mathlive.min.mjs'; // MIT License
const FIELDS = '#ans, #x-ans, .t-q textarea, #g-note, #f-question, #p-text, #n-text, .step-edit textarea, input[data-f=math]';
// ปุ่ม = [ที่แสดงบนปุ่ม (LaTeX), ที่ใส่] · □ = ช่องที่ต้องเติม (เคอร์เซอร์ไปช่องแรก) · ป้ายที่ขึ้นต้นด้วย ! = ตัวหนังสือธรรมดา
const fn = n => ['\\' + n, `\\${n}\\left(□\\right)`], op = n => ['\\operatorname{' + n + '}', `\\operatorname{${n}}\\left(□\\right)`], sym = n => ['\\' + n, '\\' + n + ' '];
const MAIN = [['x', 'x'], ['y', 'y'], ['a^2', '^2'], ['a^b', '^{□}'], ['(', '\\left(□\\right)'], [')', ')'], ['<', '<'], ['>', '>'], ['|a|', '\\left|□\\right|'], [',', ','], ['\\le', '\\le '], ['\\ge', '\\ge '], ['!ABC', 'abc'], ['\\frac{a}{b}', '\\frac{□}{□}'], ['\\sqrt{\\,}', '\\sqrt{□}'], ['\\pi', '\\pi ']];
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
  'กรีก': ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta', 'theta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'rho', 'sigma', 'tau', 'upsilon', 'phi', 'varphi', 'chi', 'psi', 'omega', 'Gamma', 'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Phi', 'Psi', 'Omega'].map(sym),
  'ดาราศาสตร์ · หน่วย': [['M_\\odot', 'M_\\odot '], ['L_\\odot', 'L_\\odot '], ['R_\\odot', 'R_\\odot '], ['T_\\odot', 'T_\\odot '], ['M_\\oplus', 'M_\\oplus '], ['R_\\oplus', 'R_\\oplus '], ['\\text{AU}', '\\ \\text{AU}'], ['\\text{pc}', '\\ \\text{pc}'], ['\\text{ly}', '\\ \\text{ly}'], ['\\text{m/s}', '\\ \\text{m/s}'], ['\\text{W/m}^2', '\\ \\text{W/m}^2'], ['\\text{K}', '\\ \\text{K}'], ['12^{h}', '^{\\text{h}}'], ['12^{m}', '^{\\text{m}}'], ['12^{s}', '^{\\text{s}}']],
  'ดาราศาสตร์ · สูตร': [['T^2=a^3', 'T^2=a^3'], ['F=\\frac{GMm}{r^2}', 'F=\\frac{GMm}{r^2}'], ['T^2=\\frac{4\\pi^2a^3}{GM}', 'T^2=\\frac{4\\pi^2a^3}{GM}'], ['v=\\sqrt{\\frac{GM}{r}}', 'v=\\sqrt{\\frac{GM}{r}}'], ['v=\\sqrt{\\frac{2GM}{r}}', 'v=\\sqrt{\\frac{2GM}{r}}'], ['v^2=GM\\left(\\frac2r-\\frac1a\\right)', 'v^2=GM\\left(\\frac{2}{r}-\\frac{1}{a}\\right)'], ['r=\\frac{a(1-e^2)}{1+e\\cos\\theta}', 'r=\\frac{a(1-e^2)}{1+e\\cos\\theta}'], ['L=4\\pi R^2\\sigma T^4', 'L=4\\pi R^2\\sigma T^4'], ['F=\\frac{L}{4\\pi d^2}', 'F=\\frac{L}{4\\pi d^2}'], ['m_1-m_2=-2.5\\log\\frac{F_1}{F_2}', 'm_1-m_2=-2.5\\log\\frac{F_1}{F_2}'], ['m-M=5\\log d-5', 'm-M=5\\log d-5'], ['d=\\frac1p', 'd=\\frac{1}{p}'], ['\\lambda_{max}T=b', '\\lambda_{max}T=b'], ['\\frac{\\Delta\\lambda}{\\lambda}=\\frac vc', '\\frac{\\Delta\\lambda}{\\lambda}=\\frac{v}{c}'], ['v=H_0d', 'v=H_0d'], ['\\theta=1.22\\frac\\lambda D', '\\theta=1.22\\frac{\\lambda}{D}'], ['\\frac1S=\\left|\\frac1{P_1}-\\frac1{P_2}\\right|', '\\frac{1}{S}=\\left|\\frac{1}{P_1}-\\frac{1}{P_2}\\right|'], ['\\sin h=\\dots', '\\sin h=\\sin\\phi\\sin\\delta+\\cos\\phi\\cos\\delta\\cos H']],
};
const WIDE = 'ดาราศาสตร์ · สูตร';
let pad = null, el = null, mf = null, cur = null, abc = false, caps = false, lib = null, quiet = false;
const raw = () => el?.matches('input[data-f=math]');
const btn = ([show, code], cls = '') => `<button type="button" class="${cls}" data-in="${esc(code)}" aria-label="${esc(show.startsWith('!') ? show.slice(1) : code.replaceAll('□', ' '))}">${show.startsWith('!') ? esc(show.slice(1)) : tex(show)}</button>`;

/** ช่วง $...$ ที่เคอร์เซอร์ในช่องข้อความอยู่ → { from, to } (ไม่รวม $) หรือ null */
function zone() {
  const s = el.value, at = el.selectionStart; if (raw()) return { from: 0, to: s.length };
  let on = false, from = 0; for (let i = 0; i < at; i++) if (s[i] === '$' && s[i - 1] !== '\\') { if (s[i + 1] === '$' && i + 1 < at) i++; on = !on; from = i + 1; }
  if (!on) return null;
  const end = s.indexOf('$', at); return { from, to: end < 0 ? s.length : end };
}
/** สมการในช่องบน → เขียนลงช่องข้อความ */
function push() {
  if (quiet || !el) return;
  const latex = mf.getValue('latex').replace(/\\placeholder(\[[^\]]*\])?\{\}/g, '').replace(/^\\\s*$/, '');
  if (!cur) {
    if (!latex) return; const at = el.selectionEnd, s = el.value;
    // ติด $ ของสมการข้างๆ จะกลายเป็น $$ (สมการบรรทัดเดี่ยว) → เว้นวรรคคั่น
    const pre = !raw() && s[at - 1] === '$' ? ' ' : '', post = !raw() && s[at] === '$' ? ' ' : '';
    el.setRangeText(raw() ? latex : `${pre}$${latex}$${post}`, at, at, 'end'); const f = at + (raw() ? 0 : 1 + pre.length); cur = { from: f, to: f + latex.length };
  }
  else if (!latex && !raw() && el.value[cur.from - 1] === '$' && el.value[cur.to] === '$') { // ลบหมด → เอา $ $ ออกด้วย
    el.setRangeText('', cur.from - 1, cur.to + 1); el.setSelectionRange(cur.from - 1, cur.from - 1); cur = null; el.dispatchEvent(new Event('input', { bubbles: true })); return;
  } else { el.setRangeText(latex, cur.from, cur.to); cur.to = cur.from + latex.length; }
  const p = raw() ? cur.to : cur.to + 1; el.setSelectionRange(p, p);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
/** เคอร์เซอร์ในช่องข้อความย้ายไป → โหลดสมการตรงนั้นขึ้นมาแก้ (ไม่อยู่ในสมการ = เริ่มสมการใหม่) */
function pull() {
  if (!mf) return; cur = zone(); quiet = true; mf.setValue(cur ? el.value.slice(cur.from, cur.to) : '', { silenceNotifications: true }); quiet = false;
}
/** จบสมการนี้: เคอร์เซอร์ไปหลัง $ ปิด · ครั้งต่อไปเริ่มสมการใหม่ */
function done() {
  if (raw()) { close(); return; }
  if (cur) { const p = Math.min(el.value.length, cur.to + 1); el.setSelectionRange(p, p); }
  cur = null; quiet = true; mf.setValue('', { silenceNotifications: true }); quiet = false; focusMf();
}
function focusMf() { if (!mf) return; mf.focus({ preventScroll: true }); if (coarse()) mf.shadowRoot?.querySelector('textarea')?.setAttribute('inputmode', 'none'); }
const coarse = () => matchMedia('(pointer: coarse)').matches;
function insert(code) {
  if (el.readOnly || el.disabled) return;
  if (code === 'abc') { abc = !abc; keys(); return; }
  focusMf(); mf.insert(code.replaceAll('□', '#?'), { selectionMode: 'placeholder', format: 'latex' }); fnPanel(false);
}
const ACT = {
  left: () => { focusMf(); mf.executeCommand('moveToPreviousChar'); },
  right: () => { focusMf(); mf.executeCommand('moveToNextChar'); },
  back: () => { focusMf(); mf.executeCommand('deleteBackward'); },
  next: () => { focusMf(); if (mf.getValue('latex').includes('\\placeholder')) mf.executeCommand('moveToNextPlaceholder'); else done(); },
  caps: () => { caps = !caps; keys(); },
  fn: () => fnPanel(),
  close: () => close(),
  text: () => { const t = el; close(); t.blur(); setTimeout(() => t.focus(), 60); },
};
const REPEAT = new Set(['left', 'right', 'back']); // กดค้างได้

function keys() {
  const box = pad.querySelector('.mp-main');
  const letters = [...'qwertyuiopasdfghjklzxcvbnm'].map(c => (caps ? c.toUpperCase() : c));
  box.className = 'mp-main' + (abc ? ' abc' : '');
  box.innerHTML = abc
    ? `<div class="mp-abc">${letters.map(c => btn([c, c])).join('')}<button type="button" data-do="caps" class="${caps ? 'on' : ''}" aria-pressed="${caps}" aria-label="ตัวพิมพ์ใหญ่">⇧</button>${btn(['!123', 'abc'], 'dark')}</div>`
    : `<div class="mp-a">${MAIN.map(k => btn(k, k[1] === 'abc' ? 'dark' : '')).join('')}</div><div class="mp-b">${NUM.map(k => btn(k, /^[\d.]$/.test(k[1]) ? 'num' : '')).join('')}</div>`;
}
function fnPanel(on = !pad.querySelector('.mp-fn').classList.contains('open')) {
  const p = pad.querySelector('.mp-fn'); p.classList.toggle('open', on); pad.querySelector('[data-do=fn]').setAttribute('aria-expanded', on);
  if (on && !p.innerHTML) p.innerHTML = Object.entries(FN).map(([t, list]) => `<h4>${t}</h4><div class="mp-grid${t === WIDE ? ' wide' : ''}">${list.map(k => btn(k)).join('')}</div>`).join('');
}

async function open(target) {
  if (el && el !== target) el.removeAttribute('inputmode');
  el = target; cur = null;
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
  el.setAttribute('inputmode', 'none'); el.blur(); // ปิดแป้นของเครื่องก่อน
  try { await load(); } catch (err) { console.error(err); toast('โหลดแป้นสมการไม่ได้ — เช็กอินเทอร์เน็ตแล้วลองใหม่', 'err'); close(); return; }
  if (!pad || el !== target) return;
  pull(); focusMf();
  const r = el.getBoundingClientRect(), room = innerHeight - pad.offsetHeight; if (r.top < 60 || r.top + Math.min(r.height, 120) > room) scrollBy({ top: r.top - Math.max(60, room - Math.min(r.height, room - 80) - 16), behavior: 'smooth' });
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
function close() { if (!pad) return; pad.remove(); pad = null; mf = null; cur = null; el?.removeAttribute('inputmode'); document.body.classList.remove('pad-open'); document.querySelectorAll('.mp-open.on').forEach(b => b.classList.remove('on')); }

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
// แตะช่องข้อความ = ย้ายไปแก้สมการตรงนั้น
document.addEventListener('selectionchange', () => { if (pad && mf && document.activeElement === el) pull(); });
document.addEventListener('focusin', e => { if (pad && e.target !== el && !pad.contains(e.target) && e.target !== mf && e.target.matches('input, textarea, select')) { if (e.target.matches(FIELDS)) e.target.previousElementSibling?.click(); else close(); } });
document.addEventListener('keydown', e => { if (pad && e.key === 'Escape') close(); });
new MutationObserver(() => { if (pad && (!el.isConnected || el.readOnly)) close(); }).observe(document.getElementById('app'), { childList: true, subtree: true });
