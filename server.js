// เซิร์ฟเวอร์สำหรับพัฒนา (ใช้แทน Live Server)
// - เสิร์ฟเว็บที่ http://localhost:5500
// - ให้หน้าเว็บบันทึกโจทย์/รูปลงไฟล์ในโปรเจกต์โดยตรง
// - เปิดไฟล์ใน VS Code จากปุ่มในเว็บ
// - แก้ไฟล์ใน VS Code แล้วกดบันทึก → หน้าเว็บอัปเดตเอง
// วิธีรัน: npm run dev  (หรือ node server.js [port])
// ไม่ต้องติดตั้งอะไรเพิ่ม ใช้แค่ Node.js
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = +(process.argv[2] || process.env.PORT || 5500);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8',
};
const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const SCENE_RE = /^[A-Za-z][A-Za-z0-9_]{0,40}$/;
const IMG_RE = /^[a-z0-9][\w.-]{0,100}\.(png|jpe?g|webp|gif)$/i;

class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const abs = rel => {
  const p = path.resolve(ROOT, rel);
  if (p !== ROOT && !p.startsWith(ROOT + path.sep)) throw new HttpError(403, 'forbidden');
  return p;
};
// ลบไฟล์ (ไม่มีอยู่แล้ว = ถือว่าสำเร็จ) · ลบไม่ได้จริงๆ ต้องบอก ไม่อย่างนั้นไฟล์จะยังอยู่ทั้งที่เว็บขึ้นว่าลบแล้ว
const remove = p => fsp.unlink(p).catch(e => { if (e.code !== 'ENOENT') throw new HttpError(500, `ลบไฟล์ ${path.basename(p)} ไม่ได้ (${e.code}) — ปิดโปรแกรมที่เปิดไฟล์นี้อยู่ แล้วลองใหม่`); });
const exists = p => fsp.access(p).then(() => true, () => false);
const json = (res, obj, code = 200) => {
  res.writeHead(code, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
};
function readBody(req, limit, raw = false) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(new HttpError(413, 'ไฟล์ใหญ่เกินไป')); req.destroy(); }
      else chunks.push(c);
    });
    req.on('end', () => { const b = Buffer.concat(chunks); resolve(raw ? b : b.toString('utf8')); });
    req.on('error', reject);
  });
}

// questions / lessons (บทเรียน) ใช้ API ชุดเดียวกัน เลือกด้วย ?kind=lessons
const kindDir = q => (q.get('kind') === 'lessons' ? 'lessons' : 'questions');

// <โฟลเดอร์>/index.json = รายชื่อไฟล์ .js (ยกเว้นที่ขึ้นต้นด้วย _)
// GitHub Pages อ่านรายชื่อโฟลเดอร์เองไม่ได้ จึงต้องมีไฟล์นี้ (สร้างอัตโนมัติ)
async function rebuildIndexes() {
  for (const dir of ['questions', 'lessons', 'scenes', 'decks']) {
    await fsp.mkdir(abs(dir), { recursive: true });
    const names = (await fsp.readdir(abs(dir)))
      .filter(f => f.endsWith('.js') && !f.startsWith('_')).map(f => f.slice(0, -3)).sort();
    const file = abs(`${dir}/index.json`), text = JSON.stringify(names, null, 2) + '\n';
    if ((await fsp.readFile(file, 'utf8').catch(() => '')) !== text) await fsp.writeFile(file, text);
  }
}

function openInCode(rel) {
  return new Promise((resolve, reject) => exec(`code -g "${abs(rel)}"`, err => err
    ? reject(new HttpError(500, 'เปิด VS Code ไม่ได้ — ใน VS Code กด Ctrl+Shift+P แล้วเลือก "Shell Command: Install \'code\' command in PATH"'))
    : resolve()));
}

// ---------- รีโหลดอัตโนมัติ (Server-Sent Events) ----------
const clients = new Set();
const timers = new Map();
fs.watch(ROOT, { recursive: true }, (_ev, f) => {
  if (!f) return;
  f = f.split(path.sep).join('/');
  if (f.split('/').some(seg => seg.startsWith('.') || seg === 'node_modules')) return;
  clearTimeout(timers.get(f));
  timers.set(f, setTimeout(async () => {
    timers.delete(f);
    if (/^(questions|lessons|scenes|decks)\/[^/]+\.js$/.test(f)) await rebuildIndexes().catch(() => {});
    for (const c of clients) c.write(`data: ${f}\n\n`);
  }, 120));
});
setInterval(() => { for (const c of clients) c.write(': ping\n\n'); }, 25000);

// ---------- API ----------
async function api(req, res, url) {
  const q = url.searchParams, p = url.pathname, m = req.method;

  if (p === '/api/ping') return json(res, { ok: true });

  // กันเว็บอื่นแอบสั่งบันทึกไฟล์ผ่านเครื่องเรา: ทุกคำสั่งที่เขียนไฟล์ต้องมาจากหน้าเว็บของเราเอง
  if (m !== 'GET') {
    const origin = req.headers.origin;
    if (req.headers['x-dev'] !== '1' || (origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))) {
      throw new HttpError(403, 'forbidden');
    }
  }

  if (p === '/api/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write(': hi\n\n');
    clients.add(res); req.on('close', () => clients.delete(res));
    return;
  }

  if (m === 'POST' && p === '/api/question') {
    const id = q.get('id') || '', dir = kindDir(q);
    if (!ID_RE.test(id)) throw new HttpError(400, 'ชื่อไฟล์ใช้ได้เฉพาะ a-z 0-9 และ - (ขึ้นต้นด้วยตัวอักษรหรือตัวเลข)');
    const data = JSON.parse(await readBody(req, 2e6));
    const text = `// แก้ได้ทั้งในหน้าเว็บ (${dir === 'lessons' ? 'การสอน' : 'โจทย์ → คลังโจทย์'} → ✏️) และใน VS Code\n`
      + `export default ${JSON.stringify(data, null, 2)};\n`;
    await fsp.writeFile(abs(`${dir}/${id}.js`), text);
    await rebuildIndexes();
    return json(res, { ok: true, file: `${dir}/${id}.js` });
  }

  if (m === 'DELETE' && p === '/api/question') {
    const id = q.get('id') || '', dir = kindDir(q);
    if (!ID_RE.test(id)) throw new HttpError(400, 'bad id');
    const { images = [] } = JSON.parse((await readBody(req, 1e5)) || '{}');
    await remove(abs(`${dir}/${id}.js`));
    for (const img of images) if (/^(questions|lessons)\/images\/[^/\\]+$/.test(img)) await fsp.unlink(abs(img)).catch(() => {});
    await rebuildIndexes();
    return json(res, { ok: true });
  }

  // แฟ้มโจทย์ + ดาว (questions/folders.json)
  if (m === 'POST' && p === '/api/folders') {
    const b = JSON.parse(await readBody(req, 1e6)), strs = a => Array.isArray(a) && a.every(x => typeof x === 'string');
    if (!Array.isArray(b.folders) || !strs(b.stars) || !b.folders.every(f => f && typeof f.name === 'string' && f.name.trim() && strs(f.questions))
      || new Set(b.folders.map(f => f.name)).size !== b.folders.length) throw new HttpError(400, 'ข้อมูลแฟ้มไม่ถูกต้อง');
    const out = { folders: b.folders.map(f => ({ name: f.name, ...(f.star ? { star: true } : {}), questions: [...new Set(f.questions)] })), stars: [...new Set(b.stars)] };
    await fsp.writeFile(abs('questions/folders.json'), JSON.stringify(out, null, 2) + '\n');
    return json(res, { ok: true });
  }

  // presentation (decks/<ชื่อ>.js): { title, steps: [{ text, scene }] } · ?new=1 = ห้ามทับไฟล์เดิม
  if (p === '/api/deck' && (m === 'POST' || m === 'DELETE')) {
    const name = q.get('name') || '', file = abs(`decks/${name}.js`);
    if (!SCENE_RE.test(name)) throw new HttpError(400, 'ชื่อ presentation ใช้ได้เฉพาะ A-Z a-z 0-9 _ (ขึ้นต้นด้วยตัวอักษร)');
    if (m === 'DELETE') await remove(file);
    else {
      if (q.get('new') && await exists(file)) throw new HttpError(409, 'มี presentation ชื่อนี้แล้ว — ตั้งชื่ออื่น');
      const data = JSON.parse(await readBody(req, 1e6));
      await fsp.writeFile(file, `// presentation — แก้ในหน้าเว็บ (โจทย์ → Presentation → 🎨)\nexport default ${JSON.stringify(data, null, 2)};\n`);
    }
    await rebuildIndexes();
    return json(res, { ok: true });
  }

  if (m === 'POST' && p === '/api/upload') {
    const name = q.get('name') || '', dir = kindDir(q);
    if (!IMG_RE.test(name)) throw new HttpError(400, 'รองรับเฉพาะรูป png, jpg, webp, gif');
    const buf = await readBody(req, 15e6, true);
    await fsp.mkdir(abs(`${dir}/images`), { recursive: true });
    await fsp.writeFile(abs(`${dir}/images/${name}`), buf);
    return json(res, { ok: true, path: `${dir}/images/${name}` });
  }

  if (m === 'DELETE' && p === '/api/scene') {
    const name = q.get('name') || '';
    if (!SCENE_RE.test(name)) throw new HttpError(400, 'bad name');
    await remove(abs(`scenes/${name}.js`));
    await rebuildIndexes();
    return json(res, { ok: true });
  }

  if (m === 'POST' && p === '/api/scene') {
    const name = q.get('name') || '';
    if (!SCENE_RE.test(name)) throw new HttpError(400, 'ชื่อฉากใช้ได้เฉพาะ A-Z a-z 0-9 _ (ขึ้นต้นด้วยตัวอักษร)');
    const rel = `scenes/${name}.js`;
    if (await exists(abs(rel))) throw new HttpError(409, 'มีฉากชื่อนี้แล้ว');
    await fsp.copyFile(abs('scenes/_template.js'), abs(rel));
    await rebuildIndexes();
    await openInCode(rel).catch(() => {});
    return json(res, { ok: true, file: rel });
  }

  // บันทึกฉากจากตัวช่วยสร้างฉาก (?new=1 = ห้ามทับไฟล์เดิม)
  if (m === 'POST' && p === '/api/scene-save') {
    const name = q.get('name') || '';
    if (!SCENE_RE.test(name)) throw new HttpError(400, 'ชื่อฉากใช้ได้เฉพาะ A-Z a-z 0-9 _ (ขึ้นต้นด้วยตัวอักษร)');
    const rel = `scenes/${name}.js`;
    if (q.get('new') && await exists(abs(rel))) throw new HttpError(409, 'มีฉากชื่อนี้แล้ว — ตั้งชื่ออื่น');
    await fsp.writeFile(abs(rel), await readBody(req, 5e5));
    await rebuildIndexes();
    return json(res, { ok: true, file: rel });
  }

  // บันทึกไฟล์จากหน้าเขียนโค้ดในเว็บ (?new=1 = ห้ามทับไฟล์เดิม)
  if (m === 'POST' && p === '/api/file') {
    const rel = q.get('path') || '';
    const mm = rel.match(/^(questions|lessons|scenes)\/([\w-]+)\.js$/);
    if (!mm || mm[2].startsWith('_') && !q.get('helper')) throw new HttpError(400, 'ชื่อไฟล์ไม่ถูกต้อง');
    if (mm[1] === 'scenes' ? !SCENE_RE.test(mm[2]) && !/^_\w+$/.test(mm[2]) : !ID_RE.test(mm[2])) throw new HttpError(400, 'ชื่อไฟล์ไม่ถูกต้อง');
    if (q.get('new') && await exists(abs(rel))) throw new HttpError(409, 'มีไฟล์ชื่อนี้แล้ว — ตั้งชื่ออื่น');
    await fsp.writeFile(abs(rel), await readBody(req, 1e6));
    await rebuildIndexes();
    return json(res, { ok: true, file: rel });
  }

  // รายงาน Debug จากแถบ 🐞 (รวมเป็นไฟล์เดียว · อยู่ใน .gitignore ไม่ขึ้น GitHub)
  if (m === 'POST' && p === '/api/debug-report') {
    const body = await readBody(req, 1e8);
    await fsp.mkdir(abs('debug'), { recursive: true });
    await fsp.writeFile(abs('debug/report.html'), body);
    return json(res, { ok: true, file: 'debug/report.html' });
  }

  if (m === 'POST' && p === '/api/open') {
    const rel = q.get('path') || '';
    if (!/^(questions|lessons|scenes)\/[\w.-]+\.js$/.test(rel) || !(await exists(abs(rel)))) throw new HttpError(404, 'ไม่พบไฟล์');
    await openInCode(rel);
    return json(res, { ok: true });
  }

  throw new HttpError(404, 'not found');
}

// ---------- ไฟล์เว็บ ----------
async function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
  if (rel.split('/').some(seg => seg.startsWith('.'))) throw new HttpError(404, 'not found');
  let file = abs(rel || 'index.html');
  const st = await fsp.stat(file).catch(() => null);
  if (!st) throw new HttpError(404, 'not found');
  if (st.isDirectory()) file = path.join(file, 'index.html');
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).on('error', () => res.end()).pipe(res);
}

await rebuildIndexes();
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else await serveStatic(req, res, url);
  } catch (e) {
    if (!res.headersSent) json(res, { error: e.message }, e.code || 500);
    if (!e.code) console.error(e);
  }
}).on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `พอร์ต ${PORT} ถูกใช้อยู่ — ลอง: node server.js ${PORT + 1}` : e);
  process.exit(1);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`\n  🔭 เปิดเว็บที่  http://localhost:${PORT}\n  (โหมดนักพัฒนา: เพิ่ม/แก้โจทย์ได้ · หยุดด้วย Ctrl+C)\n`);
});
