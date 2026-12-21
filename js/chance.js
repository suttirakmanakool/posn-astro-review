// 🎲 โอกาสติด: แอดมินใส่สถิติรอบก่อน → จำลองการสอบรอบหน้า 700 แบบ (การแจกแจงเบตา เบ้ขวา) แล้วดูว่าคะแนนเราถึงเส้นกี่ครั้ง
// โมเดลยกมาจากหน้า "โอกาสติด สอวน. ดาราศาสตร์" (ทำนาย cut-off) ตัดส่วนตัวอย่างผลสอบออก ให้นักเรียนใช้ง่าย
import { viewRole, explain, getChance, saveChance } from './cloud.js';
import { gate, act, oops, loading, when } from './classroom.js';
import { rated } from './evalpage.js';
import { esc, toast } from './util.js';

/* ---------- คณิตของโมเดล ---------- */
const lg = x => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953];
  let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const k of c) s += k / ++y; return -t + Math.log(2.5066282746310005 * s / x); };
function cf(a, b, x) {
  let c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d); let h = d;
  for (let m = 1; m < 200; m++) {
    const m2 = 2 * m; let u = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
    d = 1 / (1 + u * d); c = 1 + u / c; h *= d * c; u = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
    d = 1 / (1 + u * d); c = 1 + u / c; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-9) break;
  }
  return h;
}
/** สัดส่วนคนที่ได้มากกว่า x (0–1) ของการแจกแจงเบตา */
function tail(a, b, x) {
  if (x <= 0) return 1; if (x >= 1) return 0;
  const f = Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? 1 - f * cf(a, b, x) / a : f * cf(b, a, 1 - x) / b;
}
function root(g, lo, hi, tol) {
  let fl = g(lo), fh = g(hi); if (fl * fh > 0) return Math.abs(fl) < Math.abs(fh) ? lo : hi;
  for (let i = 0; i < 60 && hi - lo > tol; i++) {
    let m = (lo * fh - hi * fl) / (fh - fl); if (i % 4 === 3) m = (lo + hi) / 2; const f = g(m); if (Math.abs(f) < 1e-9) return m;
    if (f * fh < 0) { lo = hi; fl = fh; } else fl /= 2; hi = m; fh = f; if (lo > hi) { [lo, hi] = [hi, lo]; [fl, fh] = [fh, fl]; }
  }
  return (lo * fh - hi * fl) / (fh - fl);
}
const quant = (a, b, p) => root(x => Math.log(tail(a, b, x) + 1e-300) - Math.log(p), 1e-4, 0.9999, 1e-5);
const conc = (m, c, p) => Math.exp(root(l => { const k = Math.exp(l); return Math.log(tail(m * k, (1 - m) * k, c) + 1e-300) - Math.log(p); }, Math.log(1 / m), 6.5, 1e-4));
function nInv(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
    b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
    c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
    d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p > 0.97575) return -nInv(1 - p);
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const RUNS = 700, Z = Array.from({ length: RUNS }, (_, i) => [2, 3, 5, 7].map(b => nInv(halton(i + 20, b)))), U = Z.map((_, i) => halton(i + 20, 11));
// คนอันดับสุดท้ายที่ติดไม่ได้อยู่ที่สัดส่วน รับ/ผู้สอบ เป๊ะ ๆ ทุกครั้ง (แกว่งตามโชค)
const wh = (k, z) => k * (1 - 1 / (9 * k) + z / (3 * Math.sqrt(k))) ** 3;
const share = (K, N, z) => { const g = wh(K, z); return Math.min(0.95, g / (g + N - K + 1)); };
const adj = (m, k, m2, u) => Math.max(1.2, (k + 1) * ((1 - m2) * m / (m2 * (1 - m))) ** u - 1);
const logit = p => Math.log(p / (1 - p)), move = (m, d) => 1 / (1 + Math.exp(-logit(m) - d));
const ST = 0.25, GN = 400;
function dist(cuts) {
  const f = Array(GN).fill(0.002 / GN), hb = 0.8;
  for (const c of cuts) { const a = Math.max(0, Math.floor((c - 3) / ST)), b = Math.min(GN - 1, Math.ceil((c + 3) / ST)); for (let i = a; i <= b; i++) f[i] += Math.exp(-((((i + 0.5) * ST - c) / hb) ** 2) / 2) * ST / hb * 0.3989 / cuts.length; }
  const F = [0]; for (let i = 0; i < GN; i++) F.push(F[i] + f[i]); const T = F[GN];
  return {
    chance: x => { const t = Math.min(GN, Math.max(0, x / ST)), i = Math.min(GN - 1, Math.floor(t)); return (F[i] + (t - i) * (F[i + 1] - F[i])) / T; },
    q: p => { let a = 0, b = GN; while (b - a > 1) { const h = (a + b) >> 1; if (F[h] / T < p) a = h; else b = h; } return ST * (a + (p * T - F[a]) / (F[b] - F[a] || 1)); },
  };
}
let key = '', base = [];
/**
 * คะแนนทุกตัวคิดเป็นร้อยละของคะแนนเต็ม · s = { N0, K0, C0 (cut-off รอบก่อน), lo, hi (ช่วงคะแนนเฉลี่ย), conf (มั่นใจว่าเฉลี่ยอยู่ในช่วงกี่ %),
 * N, K (รอบหน้า), hard (log2 ของ "ยากขึ้นกี่เท่า"), tau (ความยากแกว่งได้ ± กี่คะแนน) }
 */
export function run(s) {
  const mid = (s.lo + s.hi) / 2, sd = (s.hi - s.lo) / 2 / nInv(0.5 + s.conf / 200), c0 = s.C0 / 100, kk = [s.N0, s.K0, s.C0, s.lo, s.hi, s.conf].join();
  if (kk !== key) {
    key = kk;
    base = Z.map(z => {
      let m = Math.min(Math.max(mid + sd * z[0], 5), s.C0 - 6) / 100; const p = share(s.K0, s.N0, z[1]);
      while (m < c0 - 0.07 && tail(1, (1 - m) / m, c0) < p) m += 0.004; // ค่าเฉลี่ยต่ำเกินจะอธิบาย cut-off ได้ → ขยับขึ้น
      return [m, conc(m, c0, p)];
    });
  }
  const dl = -s.hard * Math.LN2, tl = s.tau / 100 / (mid / 100 * (1 - mid / 100));
  const cuts = base.map(([m, k], i) => { const m2 = Math.min(0.95, Math.max(0.03, move(m, dl + tl * Z[i][2]))), k2 = adj(m, k, m2, U[i]); return 100 * quant(m2 * k2, (1 - m2) * k2, share(s.K, s.N, Z[i][3])); }).sort((a, b) => a - b);
  const m = mid / 100, k = conc(m, c0, s.K0 / s.N0), m2 = Math.min(0.95, Math.max(0.03, move(m, dl))), k2 = adj(m, k, m2, 0.5);
  return { ...dist(cuts), a: m2 * k2, b: (1 - m2) * k2 };
}

/* ---------- หน้าจอ ---------- */
const HARD = [[-0.58, 'ง่ายขึ้นมาก'], [-0.32, 'ง่ายขึ้น'], [0, 'พอ ๆ กัน'], [0.32, 'ยากขึ้น'], [0.58, 'ยากขึ้นมาก']];
const SURE = [[2, 'รู้แล้ว', 'สอบเสร็จแล้ว พอรู้คะแนนเฉลี่ย'], [3, 'ค่อนข้างแน่ใจ', 'แนวข้อสอบเหมือนเดิมทุกปี'], [5, 'ไม่รู้เลย', 'ค่าเริ่มต้น'], [8, 'เดายาก', 'ข้อสอบเปลี่ยนแนว หรือแต่ละปีต่างกันมาก']];
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
/** คะแนนเริ่มต้นจากผลประเมินตัวเอง 15 ครั้งล่าสุด (สัดส่วน 0–1) */
const guess = () => { const v = rated().slice(-15).map(x => x.v / 5); return v.length ? { m: mean(v), n: v.length } : null; };
const pct = p => (p > 0.99 ? '>99%' : p < 0.01 ? '<1%' : Math.round(p * 100) + '%');
const r1 = x => +x.toFixed(1);

export function chancePage(app) {
  if (gate(app, '🎲 โอกาสติด')) return;
  const admin = viewRole() === 'admin', back = '<a href="#/eval" class="back">← ประเมิน</a><h1>🎲 โอกาสติด</h1>'; let dead = false, ro = null;
  app.innerHTML = back + loading;
  getChance().then(c => { if (dead) return; if (c?.cut > 0) show(c); else if (admin) form(c); else app.innerHTML = back + '<p class="card">แอดมินยังไม่ได้ใส่ข้อมูลการสอบปีก่อน — ใส่แล้วจะคำนวณได้ที่หน้านี้</p>'; }).catch(e => { console.error(e); if (!dead) app.innerHTML = back + oops(e); });

  function form(c) {
    ro?.disconnect();
    const f = (k, t, hint, v) => `<label>${t} <small>${hint}</small><input id="c-${k}" type="number" min="0" step="any" inputmode="decimal" value="${v || ''}"></label>`;
    app.innerHTML = `${back}<form class="card form"><p><b>⚙ ข้อมูลการสอบปีก่อน</b> <span class="muted">แก้ได้เฉพาะแอดมิน · ดูจากประกาศผลของศูนย์ที่จะสอบ ต้องเป็นศูนย์และระดับชั้นเดียวกัน</span></p>
      ${f('cut', 'คะแนนของคนสุดท้ายที่ติด', 'คะแนนต่ำสุดที่ติด ปีล่าสุด', c?.cut)}${f('full', 'คะแนนเต็ม', '', c?.full || 100)}
      ${f('total', 'คนเข้าสอบ (คน)', 'นับคนที่มาสอบจริง', c?.total)}${f('seats', 'รับ (คน)', 'นับเฉพาะที่ติดด้วยคะแนน ไม่รวมโควตา/ตัวสำรอง', c?.seats)}
      ${f('mean', 'คะแนนเฉลี่ยของทุกคน', 'ไม่บังคับ · ใส่แล้วแม่นขึ้น', c?.mean)}
      <label>ที่มา <small>เช่น ศูนย์ไหน ปีไหน</small><input id="c-note" maxlength="300" value="${esc(c?.note || '')}"></label>
      <div class="row-btns add-row"><button class="primary">💾 บันทึก</button>${c ? '<button type="button" id="c-no">ยกเลิก</button>' : ''}</div></form>`;
    const $ = s => app.querySelector(s); if (c) $('#c-no').onclick = () => show(c);
    $('form').onsubmit = async e => {
      e.preventDefault(); const n = Object.fromEntries(['cut', 'full', 'total', 'seats', 'mean'].map(k => [k, +$('#c-' + k).value || 0]));
      const bad = !(n.cut > 0 && n.full >= n.cut) ? 'คะแนนคนสุดท้ายที่ติดต้องมากกว่า 0 และไม่เกินคะแนนเต็ม'
        : !(Number.isInteger(n.total) && Number.isInteger(n.seats) && n.seats > 0 && n.total > n.seats) ? 'คนเข้าสอบต้องมากกว่าจำนวนที่รับ (จำนวนเต็ม)'
          : n.mean && n.mean >= n.cut ? 'คะแนนเฉลี่ยควรน้อยกว่าคะแนนคนสุดท้ายที่ติด — เช็กอีกครั้ง หรือเว้นว่าง' : '';
      if (bad) { toast(bad, 'err'); return; }
      const b = $('button.primary'); b.disabled = true;
      try { const x = { ...n, note: $('#c-note').value.trim() }; await saveChance(x); toast('บันทึกแล้ว ✓'); if (!dead) show({ ...x, updated: Date.now() }); } catch (x) { console.error(x); toast(explain(x), 'err'); b.disabled = false; }
    };
  }

  function show(c) {
    const P = 100 / c.full, C0 = c.cut * P, g = guess();
    // ไม่รู้คะแนนเฉลี่ย → เดาช่วงกว้าง ๆ ราว 46–65% ของคะแนนคนสุดท้ายที่ติด
    const avg = c.mean > 0 ? [c.mean * P - 1.5, c.mean * P + 1.5, 90] : [C0 * 0.46, C0 * 0.65, 67.5];
    let st = {}; try { st = JSON.parse(localStorage.getItem('chance-me')) || {}; } catch { /* ไม่มี */ }
    const S = { N0: c.total, K0: c.seats, C0, lo: avg[0], hi: avg[1], conf: avg[2], N: c.total, K: c.seats, hard: HARD.some(h => h[0] === st.hard) ? st.hard : 0, tau: SURE.some(h => h[0] === st.tau) ? st.tau : 5 };
    let me = st.full === c.full && st.me >= 0 && st.me <= c.full ? st.me : Math.round((g ? g.m : C0 / 100) * c.full);
    const seg = (id, list, on) => `<div class="seg c-seg" id="${id}" role="group">${list.map(([v, t, n]) => `<button type="button" data-v="${v}" aria-pressed="${v === on}"${n ? ` title="${n}"` : ''}>${t}</button>`).join('')}</div>`;
    app.innerHTML = `${back}
      <div class="card c-top"><b class="c-big" id="c-p"></b><div class="c-me">
        <label for="c-s">ถ้าได้ <b id="c-v"></b> <span class="muted">จาก ${c.full} คะแนน</span></label>
        <input type="range" id="c-s" min="0" max="${c.full}" step="0.5" value="${me}">
        <p id="c-say" class="muted"></p><small class="muted">${g ? `เริ่มจากผลประเมินตัวเอง ${g.n} ครั้งล่าสุด · ` : ''}เลื่อนลองคะแนนที่คิดว่าได้ ทั้งแบบดีที่สุดและแย่ที่สุด</small></div></div>
      <div class="card c-plot"><svg id="c-dots" role="img" aria-label="ผู้สอบจำลอง 1 จุดต่อ 1 คน"></svg>
        <p class="muted c-cap">1 จุด = ผู้สอบ 1 คน (จำลอง ไม่ใช่คะแนนจริง) · <b class="c-hi">จุดสว่าง</b> = คนที่ติด · แถบจาง = ช่วงที่เส้นติดน่าจะอยู่</p></div>
      <div class="card"><b>ปีนี้ต้องได้ประมาณเท่าไรถึงติด</b> <span class="muted">(คะแนนของคนสุดท้ายที่ติด)</span>
        <div class="c-nums"><div><b id="c-q50"></b><span>น่าจะประมาณ</span></div><div><b id="c-r80"></b><span>อยู่ในช่วงนี้ 8 ใน 10 ครั้ง</span></div><div><b>${r1(c.cut)}</b><span>ปีก่อน</span></div></div></div>
      <div class="card"><b>ข้อสอบปีนี้ เทียบกับปีก่อน</b> <span class="muted">คิดแทนคนสอบทั้งหมด ไม่ใช่ตัวเรา · ไม่รู้ให้เลือก "พอ ๆ กัน"</span>${seg('c-hard', HARD, S.hard)}
        <b style="display:block;margin-top:14px">รู้ความยากของปีนี้แค่ไหน</b>${seg('c-sure', SURE, S.tau)}<p class="muted" id="c-sure-t"></p></div>
      <div class="card"><b>อยากมีโอกาสติด…ต้องได้กี่คะแนน</b><div class="c-nums" id="c-need"></div></div>
      <details class="card" style="margin-top:14px"><summary>คิดอย่างไร และเชื่อได้แค่ไหน</summary><ul>
        <li>ปีก่อน: สอบ <b>${c.total.toLocaleString()}</b> คน รับ <b>${c.seats.toLocaleString()}</b> คน คนสุดท้ายที่ติดได้ <b>${r1(c.cut)}</b>/${c.full}${c.mean > 0 ? ` เฉลี่ย ${r1(c.mean)}` : ''}${c.note ? ` · ที่มา: ${esc(c.note)}` : ''} · ใส่เมื่อ ${when(c.updated)}</li>
        <li>คะแนนสอบมักเป็นแบบ "คนส่วนใหญ่ได้น้อย มีไม่กี่คนได้สูง" เว็บจึงวาดเส้นแบบนี้ให้คนอันดับ ${c.seats} ได้ ${r1(c.cut)} พอดีเหมือนปีก่อน${c.mean > 0 ? ' และค่าเฉลี่ยตรงกับที่ใส่ไว้' : ' (ไม่รู้คะแนนเฉลี่ย จึงเดาช่วงกว้าง ๆ)'}</li>
        <li>แล้วลองจำลองการสอบปีนี้ 700 ครั้ง แต่ละครั้งสุ่มว่าข้อสอบยากง่ายแค่ไหนและใครมาสอบ · <b>โอกาสติด = จำนวนครั้งที่คะแนนของเราถึงเส้น ÷ 700</b></li>
        <li><b>เป็นแค่ค่าประมาณ</b> ไม่รวมโควตา การสละสิทธิ์ หรือเกณฑ์แยกวิชา ใช้ดูทิศทาง ไม่ใช่คำตัดสิน</li></ul></details>
      ${admin ? '<div class="actions"><button id="c-edit">⚙ แก้ข้อมูลการสอบ</button></div>' : ''}`;
    const $ = s => app.querySelector(s); let R = null, raf = 0;
    const save = () => { try { localStorage.setItem('chance-me', JSON.stringify({ me, full: c.full, hard: S.hard, tau: S.tau })); } catch { /* เต็ม */ } };
    const pts = x => r1(x / P); // ร้อยละ → คะแนนจริง
    function draw(again) {
      if (again || !R) R = run(S);
      const p = me * P, ch = R.chance(p), rank = Math.max(1, Math.round(S.N * tail(R.a, R.b, p / 100) + 0.5));
      $('#c-p').textContent = pct(ch); $('#c-v').textContent = r1(me);
      $('#c-p').className = 'c-big ' + (ch >= 0.75 ? 'good' : ch >= 0.4 ? 'mid' : 'low');
      $('#c-say').textContent = `โอกาสติดราว ${pct(ch)} · ถ้าข้อสอบยากง่ายตามที่เลือก จะอยู่ราวอันดับ ${rank.toLocaleString()} จาก ${S.N.toLocaleString()} คน (รับ ${S.K})`;
      $('#c-q50').textContent = pts(R.q(0.5)); $('#c-r80').textContent = `${Math.round(R.q(0.1) / P)}–${Math.round(R.q(0.9) / P)}`;
      $('#c-need').innerHTML = [[0.5, 'ครึ่งต่อครึ่ง'], [0.75, '3 ใน 4'], [0.9, '9 ใน 10'], [0.95, 'เกือบแน่']].map(([q, t]) => `<div><b>${pts(R.q(q))}</b><span>${t} (${q * 100}%)</span></div>`).join('');
      const m = (S.lo + S.hi) / 200, t = S.tau / 100 / (m * (1 - m)), d = -S.hard * Math.LN2;
      $('#c-sure-t').innerHTML = `แปลว่า คะแนนเฉลี่ยของทุกคนปีนี้น่าจะอยู่ราว <b>${pts(100 * move(m, d - t))}–${pts(100 * move(m, d + t))}</b> (ปีก่อน ${pts(100 * m)})`;
      dots(); save();
    }
    function dots() {
      const v = $('#c-dots'); if (!v) return; const W = v.clientWidth || 600, H = 240, T = 34, B = H - 24, x = s => 10 + s / 100 * (W - 20), nb = Math.max(40, Math.min(100, Math.floor((W - 20) / 7))), h = [];
      let prev = 0;
      for (let i = nb - 1; i >= 0; i--) { const cum = Math.round(S.N * tail(R.a, R.b, i / nb)), hot = Math.max(0, Math.min(cum, S.K) - prev); h[i] = [cum - prev, hot]; prev = cum; }
      const px = (W - 20) / nb, py = Math.min(px, (B - T) / Math.max(1, ...h.map(a => a[0]))), r = Math.max(1.6, Math.min(px, py) * 0.8); let d0 = '', d1 = '';
      h.forEach(([n, hot], i) => { for (let j = 0; j < n; j++) { const s = `M${r1(10 + (i + 0.5) * px)} ${r1(B - (j + 0.5) * py)}h0`; if (j >= n - hot) d1 += s; else d0 += s; } });
      const a = x(R.q(0.1)), b = x(R.q(0.9)), mx = x(me * P), e = mx > W - 90 ? 'end' : mx < 80 ? 'start' : 'middle';
      v.setAttribute('viewBox', `0 0 ${W} ${H}`);
      v.innerHTML = `<rect x="${a}" y="${T}" width="${Math.max(2, b - a)}" height="${B - T}" class="c-band"/>
        <g fill="none" stroke-linecap="round" stroke-width="${r}"><path d="${d0}" class="c-lo"/><path d="${d1}" class="c-in2"/></g>
        <path d="M10 ${B}H${W - 10}" class="bar-grid"/>${[0, 0.25, 0.5, 0.75, 1].map(t => `<text x="${x(t * 100)}" y="${H - 6}" text-anchor="${t ? (t === 1 ? 'end' : 'middle') : 'start'}" class="c-t">${r1(t * c.full)}</text>`).join('')}
        <path d="M${mx} 22V${B}" class="c-me"/><text x="${mx}" y="16" text-anchor="${e}" class="c-t"><tspan font-weight="700">คุณ ${r1(me)}</tspan></text>`;
    }
    const later = again => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => draw(again)); };
    $('#c-s').oninput = e => { me = +e.target.value; later(false); };
    const pick = (id, k) => { $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; S[k] = +b.dataset.v; $(id).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); later(true); }; };
    pick('#c-hard', 'hard'); pick('#c-sure', 'tau');
    draw(true); act($('#c-edit'), () => form(c));
    ro?.disconnect(); ro = new ResizeObserver(() => R && dots()); ro.observe($('#c-dots'));
  }
  return () => { dead = true; ro?.disconnect(); };
}
