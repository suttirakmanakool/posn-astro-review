// ไฮไลต์สีโค้ด JavaScript แบบธีม Dark+ ของ VS Code (ไม่ต้องโหลดอะไรจากเน็ต)
// ใช้: el.innerHTML = highlight(code)   หรือ   highlight(code, { lines: false })  ถ้าไม่อยากได้เลขบรรทัด

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// คำสงวน: ม่วง = ควบคุมลำดับ, น้ำเงิน = ประกาศ/ค่าคงที่
const CONTROL = new Set(['await', 'return', 'for', 'while', 'if', 'else', 'import', 'export', 'from', 'default', 'break', 'continue', 'of', 'in', 'try', 'catch', 'throw']);
const DECL = new Set(['const', 'let', 'var', 'function', 'async', 'new', 'true', 'false', 'null', 'undefined', 'this', 'typeof']);
const GLOBALS = new Set(['Math', 'Number', 'String', 'Array', 'Object', 'JSON', 'Promise']);

// ลำดับสำคัญ: คอมเมนต์ → สตริง → ตัวเลข → คำ → วงเล็บ → ตัวดำเนินการ
const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)|([A-Za-z_$฀-๿][\w$฀-๿]*)|([()[\]{}])|(=>|[=+\-*/%<>!&|?:]+)/g;

export function highlight(code, { lines = true } = {}) {
  let out = '', last = 0, depth = 0, m;
  const span = (cls, text) => `<span class="hl-${cls}">${esc(text)}</span>`;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(code))) {
    out += esc(code.slice(last, m.index));
    last = TOKEN.lastIndex;
    const [tok, com, str, num, word, br, op] = m;
    if (com) out += span('com', tok);
    else if (str) out += span('str', tok);
    else if (num) out += span('num', tok);
    else if (word) {
      const before = code.slice(0, m.index), after = code.slice(last);
      if (CONTROL.has(word)) out += span('ctl', tok);
      else if (DECL.has(word)) out += span('kw', tok);
      else if (GLOBALS.has(word)) out += span('type', tok);
      else if (/^\s*\(/.test(after)) out += span('fn', tok);                               // เรียกฟังก์ชัน: name(
      else if (/^\s*=\s*(async\s*)?(\([^)]*\)|\w+)\s*=>/.test(after)) out += span('fn', tok);
      else if (/\.\s*$/.test(before)) out += span('prop', tok);
      else if (/^[A-Z][A-Z0-9_]+$/.test(word)) out += span('const', tok);
      else out += span('var', tok);
    }
    else if (br) {
      // สีวงเล็บเป็นคู่ (Bracket Pair Colorization)
      if ('([{'.includes(tok)) { out += span('br' + (depth % 3), tok); depth++; }
      else { depth = Math.max(0, depth - 1); out += span('br' + (depth % 3), tok); }
    }
    else if (op) out += span(op === '=>' ? 'kw' : 'op', tok);
  }
  out += esc(code.slice(last));
  if (!lines) return out;
  // แบ่งบรรทัด (span ที่ข้ามบรรทัด เช่น คอมเมนต์ /* */ ปิด-เปิดใหม่ให้)
  const rows = [];
  let open = [];
  for (const line of out.split('\n')) {
    let html = open.join('') + line;
    const tags = line.match(/<span[^>]*>|<\/span>/g) || [];
    for (const t of tags) t === '</span>' ? open.pop() : open.push(t);
    html += '</span>'.repeat(open.length);
    rows.push(`<span class="hl-line">${html || ' '}</span>`);
  }
  return rows.join('');   // แต่ละบรรทัดเป็น block อยู่แล้ว (ถ้าใส่ \n จะเว้นบรรทัดซ้ำ)
}

/** ไฮไลต์ทุก <pre class="code"> ภายใน root */
export function highlightAll(root = document) {
  root.querySelectorAll('pre.code:not(.hl)').forEach(pre => {
    pre.innerHTML = highlight(pre.textContent);
    pre.classList.add('hl');
  });
}
