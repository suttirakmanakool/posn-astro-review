// หน้าประเมินภาพรวม: ใยแมงมุมเฉลี่ยทั้งหมด + รายแฟ้ม + ประวัติการทำ
import { allQuestions, foldersOf, store } from './data.js';
import { esc, fmt } from './util.js';
import { AXES, radarSVG } from './radar.js';

const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
const avgScores = list => AXES.map((_, k) => mean(list.map(s => s[k])));

export function evalPage(app) {
  const qs = allQuestions();
  const history = [], latest = {}; // latest: id → คะแนนครั้งล่าสุด
  for (const [id, q] of Object.entries(qs)) {
    for (const a of store.attempts(id)) {
      history.push({ id, q, a });
      if (a.scores) latest[id] = a.scores;
    }
  }
  if (!Object.keys(latest).length) {
    app.innerHTML = `<h1>🕸️ ประเมิน</h1>
      <p class="card">ยังไม่มีผลประเมิน — ไปที่ <a href="#/folders">แฟ้มโจทย์</a> ทำสักข้อ แล้วกด "บันทึกผล" หลังดูเฉลย</p>`;
    return;
  }

  const overall = avgScores(Object.values(latest));
  const weakest = overall.indexOf(Math.min(...overall));
  const byFolder = {};
  for (const [id, s] of Object.entries(latest)) for (const f of foldersOf(id).length ? foldersOf(id) : ['ยังไม่อยู่ในแฟ้ม']) (byFolder[f] ??= []).push(s);
  history.sort((x, y) => y.a.date.localeCompare(x.a.date));

  app.innerHTML = `
    <h1>🕸️ ประเมิน</h1>
    <p class="muted">คิดจากคะแนนครั้งล่าสุดของแต่ละข้อ (${Object.keys(latest).length} ข้อ)</p>
    <div class="eval">
      <div class="radar">${radarSVG(overall)}</div>
      <div>
        <h3>ภาพรวม</h3>
        ${AXES.map((a, k) => `<div class="bar-row"><span>${a}</span>
          <div class="bar"><i style="width:${overall[k] / 5 * 100}%"></i></div><b>${overall[k].toFixed(1)}</b></div>`).join('')}
        <p class="tip">💡 ควรฝึกเพิ่ม: <b>${AXES[weakest]}</b></p>
      </div>
    </div>

    <h2>รายแฟ้ม</h2>
    <div class="folder-radars">${Object.entries(byFolder).map(([f, list]) => `
      <div class="card"><b>📁 ${esc(f)}</b> <small class="muted">${list.length} ข้อ</small>${radarSVG(avgScores(list))}</div>`).join('')}
    </div>

    <h2>ประวัติการทำ</h2>
    <table class="history">
      <thead><tr><th>วันที่</th><th>โจทย์</th><th>เวลา</th><th>คะแนนเฉลี่ย</th></tr></thead>
      <tbody>${history.slice(0, 30).map(({ id, q, a }) => `
        <tr><td>${new Date(a.date).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}</td>
          <td><a href="#/sol/${encodeURIComponent(id)}">${esc(q.title)}</a></td>
          <td>${a.seconds == null ? 'ไม่จับเวลา' : fmt(a.seconds)}</td>
          <td>${a.scores ? (mean(a.scores)).toFixed(1) + ' / 5' : '-'}</td></tr>`).join('')}
      </tbody>
    </table>`;
}
