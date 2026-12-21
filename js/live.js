// เฝ้าดูหน้าเว็บ แล้วเติมของให้เอง: emoji → ไอคอนเส้น · รูปโจทย์จากคลาวด์ → รูปจริง · ปุ่มแป้นสมการเหนือช่องพิมพ์
// หน้าอื่นเขียน emoji ในข้อความได้ตามปกติ ไม่ต้องรู้จักไฟล์นี้ · emoji ที่ไม่มีในรายการใช้ฟอนต์ Noto Emoji (ขาวดำ) แทน
import { cloudImage } from './cloud.js';
import { addPadButtons } from './mathpad.js';

const P = { // เส้นบนตาราง 24×24
  home: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6', target: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 8a4 4 0 100 8 4 4 0 000-8M12 12h.01', folder: 'M3 6h6l2 2h10v11H3z', help: 'M12 3a9 9 0 100 18 9 9 0 000-18M9.5 9.5a2.5 2.5 0 115 0c0 1.7-2.5 2-2.5 3.8M12 16.8h.01',
  plus: 'M12 5v14M5 12h14', archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4', board: 'M3 4h18v12H3zM8 20l4-4 4 4M7 8h6M7 11h9', school: 'M3 20h18M5 20V10l7-5 7 5v10M10 20v-5h4v5M12 9.5h.01', radar: 'M12 3l8.5 6.2-3.2 10H6.7L3.5 9.2zM12 8l4 3-1.5 4.6h-5L8 11z', note: 'M5 3h10l4 4v14H5zM9 9h6M9 13h6M9 17h3',
  book: 'M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.600 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14', bug: 'M8 9a4 4 0 018 0v6a4 4 0 01-8 0zM8 12H4M20 12h-4M8 8L5 5M16 8l3-3M8 16l-3 3M16 16l3 3M12 11v8', user: 'M12 4a4 4 0 100 8 4 4 0 000-8M4 21c0-4 3.500-6 8-6s8 2 8 6', scope: 'M4 13l12-7 3 5-12 7zM11 15l-3 6M12 14l4 7M2 15l2-2 3 5-2 1z',
  check: 'M5 12.500l4.500 4.500L19 7', x: 'M6 6l12 12M18 6L6 18', trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6', pencil: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', save: 'M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6', search: 'M11 4a7 7 0 100 14 7 7 0 000-14M16 16l5 5', shield: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z',
  bag: 'M6 9a6 6 0 0112 0v12H6zM9 5V3h6v2M9 13h6v4H9z', eye: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7M12 9a3 3 0 100 6 3 3 0 000-6', lock: 'M5 11h14v10H5zM8 11V8a4 4 0 018 0v3', bell: 'M6 17V10a6 6 0 0112 0v7l2 1H4zM10 21h4', chat: 'M4 4h16v12H10l-5 4v-4H4z', horn: 'M4 10v4h3l9 5V5L7 10zM19 9c1.300 1.800 1.300 4.200 0 6M7 14l1 6h3l-1-5', pin: 'M9 3h6l-1 6 4 4H6l4-4zM12 13v8',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zM12 9.500a4 4 0 100 8 4 4 0 000-8', image: 'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M15.500 8.500h.01', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l3 2', hour: 'M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9', bulb: 'M9 18h6M10 21h4M8.500 15C6.500 13.500 6 12 6 10a6 6 0 0112 0c0 2-.5 3.500-2.500 5z', play: 'M7 4l13 8-13 8z', pause: 'M8 5v14M16 5v14',
  film: 'M3 5h18v14H3zM7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4', screen: 'M3 4h18v12H3zM12 16v4M8 20h8', cloud: 'M7 18a4.500 4.500 0 010-9 6 6 0 0111.500 1.500A3.800 3.800 0 0118 18z', refresh: 'M20 11a8 8 0 00-14-4L3 10M3 5v5h5M4 13a8 8 0 0014 4l3-3M21 19v-5h-5', door: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4', link: 'M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3A4 4 0 0011 18.700l1-1',
  flask: 'M9 3h6M10 3v6L4 20h16L14 9V3M7.500 14h9', paper: 'M6 3h9l4 4v14H6zM15 3v4h4', trophy: 'M7 4h10v6a5 5 0 01-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 15v5M8 20h8', medal: 'M12 9a6 6 0 100 12 6 6 0 000-12M8 10L5 3h5l2 5 2-5h5l-3 7', chart: 'M4 20V4M4 20h16M8 16l4-5 3 3 5-7', dice: 'M4 4h16v16H4zM8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01', cal: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
  leaf: 'M12 21v-8M12 13c0-5-3-7-8-7 0 5 3 7 8 7M12 11c0-4 3-6 8-6 0 4-3 6-8 6', hill: 'M2 20l7-12 4 6 2-3 7 9z', arm: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12', sos: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 8a4 4 0 100 8 4 4 0 000-8M5.600 5.600l3.600 3.600M14.800 14.800l3.600 3.600M18.400 5.600l-3.600 3.600M9.200 14.800l-3.600 3.600', star: 'M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8z', box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
  palette: 'M12 3a9 9 0 100 18c1.500 0 2-1 1.500-2-.600-1.500.5-3 2-3H18a3 3 0 003-3c0-5.500-4-10-9-10M8 10h.01M12 7.500h.01M16 10h.01', code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16', down: 'M12 4v12M7 11l5 5 5-5M4 20h16', up: 'M12 16V4M7 9l5-5 5 5M4 20h16', undo: 'M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-2', warn: 'M12 4l10 17H2zM12 10v5M12 18h.01', moon: 'M20 14A8.500 8.500 0 1110 4a7 7 0 0010 10', party: 'M4 20l5-13 8 8zM14 4v3M20 10h-3M18 6l-2 2', phone: 'M7 2h10v20H7zM11 18h2', laptop: 'M5 5h14v10H5zM2 19h20', copy: 'M8 8h12v13H8zM4 16V3h12', square: 'M5 5h14v14H5z', dot: 'M12 8a4 4 0 100 8 4 4 0 000-8', send: 'M3 11l18-8-7 18-3-7zM11 14l10-11', gear: 'M12 9a3 3 0 100 6 3 3 0 000-6M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.800 2.800M16.200 16.200L19 19M19 5l-2.800 2.800M7.800 16.200L5 19', shuffle: 'M3 7h4l10 10h4M3 17h4L17 7h4M18 4l3 3-3 3M18 14l3 3-3 3', list: 'M8 6h13M8 12h13M8 18h13M4 6h.01M4 12h.01M4 18h.01', key: 'M8 11a4 4 0 100 8 4 4 0 000-8M11 12l9-9M16 7l3 3',
};
const MAP = { '🏠': 'home', '🎯': 'target', '📁': 'folder', '📂': 'folder', '❓': 'help', '❔': 'help', '➕': 'plus', '🗃': 'archive', '🧑‍🏫': 'board', '🏫': 'school', '🕸': 'radar', '📝': 'note', '✍': 'pencil', '📖': 'book', '📚': 'book', '📓': 'book', '🐞': 'bug', '👤': 'user', '🔭': 'scope',
  '✅': 'check', '✔': 'check', '❌': 'x', '🗑': 'trash', '✏': 'pencil', '💾': 'save', '🔍': 'search', '🔎': 'search', '🛡': 'shield', '🎒': 'bag', '👁': 'eye', '🔒': 'lock', '🔐': 'lock', '🔔': 'bell', '💬': 'chat', '📢': 'horn', '📌': 'pin', '📷': 'camera', '🖼': 'image', '⏱': 'clock', '⏰': 'clock', '🕰': 'clock', '⏳': 'hour', '💡': 'bulb', '▶': 'play', '⏸': 'pause', '🎬': 'film', '🎞': 'film', '📽': 'screen',
  '☁': 'cloud', '🔄': 'refresh', '🚪': 'door', '🔗': 'link', '🧪': 'flask', '📄': 'paper', '🏆': 'trophy', '🏅': 'medal', '📈': 'chart', '📜': 'list', '🎲': 'dice', '📅': 'cal', '🌱': 'leaf', '⛰': 'hill', '💪': 'arm', '🆘': 'sos', '⭐': 'star', '📦': 'box', '🎨': 'palette', '🧩': 'code', '📥': 'down', '⬇': 'down', '📤': 'up', '↩': 'undo', '⚠': 'warn', '🌙': 'moon', '🎉': 'party', '👋': 'leaf', '📱': 'phone', '💻': 'laptop', '📋': 'copy', '⬜': 'square', '▫': 'square', '🟢': 'dot', '📨': 'send', '⚙': 'gear', '🔧': 'gear', '🔀': 'shuffle', '🛰': 'send', '🔑': 'key', '✨': 'star' };
const EMO = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?)*/gu, NS = 'http://www.w3.org/2000/svg';
// ข้อความที่ผู้ใช้พิมพ์เอง โค้ด และภาพ ไม่แตะ
const SKIP = 'svg, textarea, script, style, pre, code, select, .katex, .note-text, .q-text, .preview, .step-text, .palette, .sug, #b-items';
function icon(name) {
  const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i i-' + name); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', P[name]); s.append(p); return s;
}
function icons(t) {
  const s = t.nodeValue; EMO.lastIndex = 0; if (!EMO.test(s) || !t.parentElement || t.parentElement.closest(SKIP)) return;
  const out = []; let at = 0, hit = false; EMO.lastIndex = 0; // test() เลื่อน lastIndex ไปแล้ว
  for (const m of s.matchAll(EMO)) { const n = MAP[m[0].replace(/\uFE0F/g, '')]; if (!n) continue; hit = true; out.push(s.slice(at, m.index), icon(n)); at = m.index + m[0].length; }
  if (hit) t.replaceWith(...out, s.slice(at));
}
/** รูปโจทย์ที่เก็บบนคลาวด์ (ดู cloudSrc ใน cloud.js) */
const waiting = new Set();
async function photo(el) {
  const at = el.tagName === 'A' ? 'href' : 'src', pid = el.getAttribute(at)?.match(/^data:image\/gif;x=cloud-(\w+)/)?.[1]; if (!pid) return;
  try { const u = await cloudImage(pid); if (!u) { waiting.add(el); return; } if (el.getAttribute(at)?.includes('cloud-' + pid + ';')) el.setAttribute(at, u); }
  catch (e) { console.error(e); if (el.tagName === 'IMG') el.alt = '⚠ โหลดรูปไม่ได้'; }
}
window.addEventListener('cloud-user', () => { const w = [...waiting]; waiting.clear(); w.filter(e => e.isConnected).forEach(photo); });

function scan(n) {
  if (n.nodeType === 3) return icons(n);
  if (n.nodeType !== 1 || n.namespaceURI === NS) return;
  if (!n.closest(SKIP)) { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), list = []; while (w.nextNode()) list.push(w.currentNode); list.forEach(icons); }
  const q = 'img[src^="data:image/gif;x="], a[href^="data:image/gif;x="]'; if (n.matches(q)) photo(n); n.querySelectorAll(q).forEach(photo);
  addPadButtons(n);
}
// 📎 ปุ่มเลือกรูปทุกปุ่ม บนมือถือ/แท็บเล็ต: ถามก่อนว่าจะเอารูปจากไหน
// (Android: "คลังภาพ" = ตัวเลือกรูปของเครื่อง รวม Google Photos · "ไฟล์" = ตัวจัดการไฟล์ ที่กดเข้า Google Drive ได้ · "กล้อง" = ถ่ายใหม่)
const realClick = HTMLInputElement.prototype.click;
HTMLInputElement.prototype.click = function () {
  if (this.type !== 'file' || !/image/.test(this.accept) || !matchMedia('(any-pointer: coarse)').matches) return realClick.call(this);
  const input = this, base = input.dataset.accept ??= input.accept;
  const d = document.createElement('dialog'); d.className = 'pick-src'; d.setAttribute('aria-label', 'เลือกรูปจากไหน');
  d.innerHTML = `<h3>เลือกรูปจากไหน?</h3>
    <button type="button" data-s="gallery">🖼 คลังภาพ / Google Photos</button>
    <button type="button" data-s="files">📁 ไฟล์ / Google Drive</button>
    <button type="button" data-s="camera">📷 ถ่ายรูปใหม่</button>
    <button type="button" data-s="x" class="muted">ยกเลิก</button>`;
  document.body.append(d); d.showModal();
  d.addEventListener('close', () => d.remove());
  d.onclick = e => {
    const b = e.target.closest('button'); if (!b) { if (e.target === d) d.close(); return; }
    d.close(); const how = b.dataset.s; if (how === 'x') return;
    input.removeAttribute('capture');
    input.accept = how === 'files' ? '' : base; // ไม่จำกัดชนิด → Android เปิดตัวจัดการไฟล์เต็ม (มี Drive) · รูปผิดชนิดระบบจะเตือนตอนอัปโหลด
    if (how === 'camera') input.setAttribute('capture', 'environment');
    realClick.call(input);
    setTimeout(() => { input.accept = base; input.removeAttribute('capture'); }, 1500);
  };
};
scan(document.body);
new MutationObserver(list => { for (const m of list) if (m.type === 'attributes') photo(m.target); else m.addedNodes.forEach(x => x.isConnected && scan(x)); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
