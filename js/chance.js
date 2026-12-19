// 🎲 โอกาสติด: แอดมินใส่สถิติการสอบ → ประมาณการกระจายคะแนนของผู้สอบแบบเบ้ขวา (log-normal) แล้วเทียบกับคะแนนที่คาดว่าจะได้
import { me, viewRole, explain, getChance, saveChance } from './cloud.js';
import { gate, act, oops, loading, when } from './classroom.js';
import { rated } from './evalpage.js';
import { esc, toast } from './util.js';

const cdf = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; };
const quantile = p => { let a = -8, b = 8; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (cdf(m) < p) a = m; else b = m; } return (a + b) / 2; };
const SIGMA = 0.5; // ความเบ้ที่ใช้เมื่อไม่รู้คะแนนเฉลี่ย (ไม่พบสถิติ สอวน. ดาราศาสตร์ที่เผยแพร่ จึงเป็นค่าสมมุติ)

/** หาเส้นโค้งที่ "สัดส่วนคนได้ตั้งแต่คะแนนต่ำสุดขึ้นไป = จำนวนรับ / ผู้สอบ" · รู้คะแนนเฉลี่ยด้วย → คำนวณความเบ้ได้จริง */
export function model({ cut, total, seats, mean }) {
  const z = quantile(1 - seats / total); let sigma = SIGMA, fitted = false;
  if (mean > 0 && mean !== cut) {
    const d = z * z - 2 * Math.log(cut / mean), r = d >= 0 ? [z - Math.sqrt(d), z + Math.sqrt(d)].filter(s => s > 0.05 && s < 2) : [];
    if (r.length) { sigma = r[0]; fitted = true; }
  }
  const mu = Math.log(cut) - sigma * z;
  return { mu, sigma, fitted, above: x => (x <= 0 ? 1 : 1 - cdf((Math.log(x) - mu) / sigma)), pdf: x => (x <= 0 ? 0 : Math.exp(-((Math.log(x) - mu) ** 2) / (2 * sigma * sigma)) / (x * sigma * Math.sqrt(2 * Math.PI))) };
}
/** โอกาสที่คะแนนวันสอบจริง (แกว่งรอบคะแนนที่คาด) จะถึงคะแนนต่ำสุด */
export const chance = (score, sd, cut) => cdf((score - cut) / sd);

const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
/** จากผลประเมินตัวเอง 15 ครั้งล่าสุด → สัดส่วน 0–1 และความแกว่ง */
function guess() {
  const v = rated().slice(-15).map(x => x.v / 5); if (!v.length) return null;
  const m = mean(v); return { m, sd: Math.sqrt(mean(v.map(x => (x - m) ** 2))), n: v.length };
}

function curve(c, m, score) {
  const W = 640, H = 210, x = v => 10 + (W - 20) * v / c.full, pts = Array.from({ length: 161 }, (_, i) => c.full * i / 160), top = Math.max(...pts.map(m.pdf)), y = v => H - 170 * v / top;
  const area = from => { const p = [from, ...pts.filter(v => v > from)]; return `M${x(from)} ${H}` + p.map(v => `L${x(v).toFixed(1)} ${y(m.pdf(v)).toFixed(1)}`).join('') + `L${x(c.full)} ${H}Z`; }, end = v => (x(v) > W - 130 ? 'end' : 'start'), dx = v => (x(v) > W - 130 ? -6 : 6);
  return `<svg class="chance-svg" viewBox="0 0 ${W} ${H + 24}" role="img" aria-label="กราฟประมาณการกระจายคะแนน คะแนนต่ำสุด ${c.cut} คะแนนของคุณ ${score}"><path d="${area(0)}" class="c-all"/><path d="${area(c.cut)}" class="c-in"/>
    <line x1="10" x2="${W - 10}" y1="${H}" y2="${H}" class="bar-grid"/><line x1="${x(c.cut)}" x2="${x(c.cut)}" y1="32" y2="${H}" class="c-cut"/><text x="${x(c.cut) + dx(c.cut)}" y="44" text-anchor="${end(c.cut)}" class="c-t">คะแนนต่ำสุด ${c.cut}</text>
    <line x1="${x(score)}" x2="${x(score)}" y1="8" y2="${H}" class="c-me"/><text x="${x(score) + dx(score)}" y="20" text-anchor="${end(score)}" class="c-t">คุณ ${score}</text>
    <text x="10" y="${H + 18}" class="c-t">0</text><text x="${W - 10}" y="${H + 18}" text-anchor="end" class="c-t">${c.full} คะแนน</text></svg>`;
}

export function chancePage(app) {
  if (gate(app, '🎲 โอกาสติด')) return;
  const admin = viewRole() === 'admin', back = '<a href="#/eval" class="back">← ประเมิน</a><h1>🎲 โอกาสติด</h1>'; let dead = false;
  app.innerHTML = back + loading;
  getChance().then(c => { if (dead) return; if (c?.cut > 0) show(c); else if (admin) form(c); else app.innerHTML = back + '<p class="card">แอดมินยังไม่ได้ใส่สถิติการสอบ — ใส่แล้วจะคำนวณได้ที่หน้านี้</p>'; }).catch(e => { console.error(e); if (!dead) app.innerHTML = back + oops(e); });

  function form(c) {
    const f = (k, t, hint, v) => `<label>${t} <small>${hint}</small><input id="c-${k}" type="number" min="0" step="any" inputmode="decimal" value="${v || ''}"></label>`;
    app.innerHTML = `${back}<form class="card form"><p><b>⚙ สถิติการสอบ</b> <span class="muted">แก้ได้เฉพาะแอดมิน · ดูจากประกาศผลของศูนย์ที่จะสอบ</span></p>
      ${f('cut', 'คะแนนต่ำสุดที่สอบติด', 'ปีล่าสุดของศูนย์นั้น', c?.cut)}${f('full', 'คะแนนเต็ม', '', c?.full || 100)}${f('total', 'ผู้เข้าสอบทั้งหมด (คน)', '', c?.total)}${f('seats', 'จำนวนที่รับ (คน)', '', c?.seats)}
      ${f('mean', 'คะแนนเฉลี่ยของผู้เข้าสอบ', 'ไม่บังคับ · ถ้ารู้จะแม่นขึ้น ไม่ใส่ = ใช้ความเบ้สมมุติ', c?.mean)}
      <label>ที่มา <small>เช่น ศูนย์ไหน ปีไหน</small><input id="c-note" maxlength="300" value="${esc(c?.note || '')}"></label>
      <div class="row-btns add-row"><button class="primary">💾 บันทึก</button>${c ? '<button type="button" id="c-no">ยกเลิก</button>' : ''}</div></form>`;
    const $ = s => app.querySelector(s); if (c) $('#c-no').onclick = () => show(c);
    $('form').onsubmit = async e => {
      e.preventDefault(); const n = Object.fromEntries(['cut', 'full', 'total', 'seats', 'mean'].map(k => [k, +$('#c-' + k).value || 0]));
      const bad = !(n.cut > 0 && n.full >= n.cut) ? 'คะแนนต่ำสุดต้องมากกว่า 0 และไม่เกินคะแนนเต็ม' : !(Number.isInteger(n.total) && Number.isInteger(n.seats) && n.seats > 0 && n.total > n.seats) ? 'ผู้เข้าสอบต้องมากกว่าจำนวนที่รับ (จำนวนเต็ม)' : n.mean && n.mean >= n.full ? 'คะแนนเฉลี่ยต้องน้อยกว่าคะแนนเต็ม' : n.mean && !model(n).fitted ? 'คะแนนเฉลี่ยนี้ไม่เข้ากับข้อมูลอื่น — เช็กตัวเลขอีกครั้ง หรือเว้นว่าง' : '';
      if (bad) { toast(bad, 'err'); return; }
      const b = $('button.primary'); b.disabled = true;
      try { const x = { ...n, note: $('#c-note').value.trim() }; await saveChance(x); toast('บันทึกแล้ว ✓'); if (!dead) show({ ...x, updated: Date.now() }); } catch (x) { console.error(x); toast(explain(x), 'err'); b.disabled = false; }
    };
  }

  function show(c) {
    const m = model(c), g = guess(), start = Math.round((g ? g.m : 0.5) * c.full), sd = Math.max(c.full * 0.08, (g?.sd || 0) * c.full);
    app.innerHTML = `${back}
      <div class="card grow"><b class="grow-n" id="c-p"></b><div><b>โอกาสติดโดยประมาณ</b><p class="muted" id="c-r"></p></div></div>
      <div class="card form" style="margin-top:14px"><label>คะแนนที่คาดว่าจะได้ <small>เต็ม ${c.full} · ${g ? `เริ่มจากผลประเมินตัวเอง ${g.n} ครั้งล่าสุด เลื่อนปรับได้` : 'ยังไม่มีผลประเมิน เลื่อนเลือกเอง'}</small>
        <span class="c-slide"><input type="range" id="c-s" min="0" max="${c.full}" step="1" value="${start}"><b id="c-v"></b></span></label><div id="c-g"></div>
        <ul class="legend"><li><i class="lg-all"></i>ผู้สอบทั้งหมด</li><li><i class="lg-in"></i>กลุ่มที่ติด</li></ul></div>
      <details class="card" style="margin-top:14px"><summary>คิดอย่างไร และเชื่อได้แค่ไหน</summary><ul><li>ผู้สอบ <b>${c.total.toLocaleString()}</b> คน รับ <b>${c.seats.toLocaleString()}</b> คน คะแนนต่ำสุด <b>${c.cut}</b>/${c.full}${c.note ? ` · ที่มา: ${esc(c.note)}` : ''} · ใส่เมื่อ ${when(c.updated)}</li>
        <li>สมมุติว่าคะแนนของผู้สอบกระจายแบบเบ้ขวา (คนส่วนใหญ่ได้น้อย มีไม่กี่คนที่ได้สูง) แล้วปรับเส้นให้สัดส่วนคนที่ถึงคะแนนต่ำสุดตรงกับจำนวนที่รับ${m.fitted ? ' และตรงกับคะแนนเฉลี่ย' : ' · <b>ไม่ได้ใส่คะแนนเฉลี่ย จึงใช้ความเบ้แบบสมมุติ</b>'}</li>
        <li>โอกาสติด = โอกาสที่คะแนนวันจริง ซึ่งแกว่งจากที่คาดได้ราว ±${Math.round(sd)} คะแนน จะถึงคะแนนต่ำสุด</li>
        <li><b>เป็นแค่ค่าประมาณ</b> คะแนนที่ประเมินตัวเองไม่ใช่คะแนนสอบจริง และคะแนนต่ำสุดเปลี่ยนทุกปีทุกศูนย์ ใช้ดูทิศทาง ไม่ใช่คำตัดสิน</li></ul></details>
      ${admin ? '<div class="actions"><button id="c-edit">⚙ แก้สถิติการสอบ</button></div>' : ''}`;
    const $ = s => app.querySelector(s);
    const draw = () => {
      const s = +$('#c-s').value, p = chance(s, sd, c.cut), rank = Math.max(1, Math.round(m.above(s) * c.total));
      $('#c-v').textContent = s; $('#c-p').textContent = p > 0.99 ? '>99%' : p < 0.01 ? '<1%' : Math.round(p * 100) + '%';
      $('#c-r').textContent = `ได้ ${s} คะแนน จะอยู่ราวอันดับ ${rank.toLocaleString()} จาก ${c.total.toLocaleString()} (รับ ${c.seats.toLocaleString()}) · ${s === c.cut ? 'ถึงคะแนนต่ำสุดพอดี' : s > c.cut ? `เกินคะแนนต่ำสุด ${+(s - c.cut).toFixed(1)}` : `อีก ${+(c.cut - s).toFixed(1)} คะแนนถึงคะแนนต่ำสุด`}`;
      $('#c-g').innerHTML = curve(c, m, s);
    };
    $('#c-s').oninput = draw; draw(); act($('#c-edit'), () => form(c));
  }
  return () => { dead = true; };
}
