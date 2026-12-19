// หน้าทำโจทย์ (จับเวลา + ตอบ) · หน้าดูเฉลย · สไลด์นำเสนอ · ประเมินตัวเองหลังทำ
import { allQuestions, foldersOf, hasSolution, store } from './data.js';
import { canSaveQ } from './cloud.js';
import { esc, tex, renderMath, fmt } from './util.js';
import { playScene, stopScene } from './scenes.js';
import { AXES, radarSVG } from './radar.js';

export const imagesHTML = imgs => imgs?.length
  ? `<div class="q-images">${imgs.map(src => `<a href="${esc(src)}" target="_blank"><img src="${esc(src)}" alt="รูปโจทย์" loading="lazy"></a>`).join('')}</div>`
  : '';

const header = (id, q, back, backText) => `
  <a href="${back}" class="back">← ${backText}</a>
  <p class="crumb">${foldersOf(id).length ? `📁 ${esc(foldersOf(id).join(', '))}` : ''} ${(q.tags || []).map(t => `#${esc(t)}`).join(' ')}</p>
  <h1>${esc(q.title)}</h1>
  <div class="card question">${q.question ? `<div class="q-text">${esc(q.question)}</div>` : ''}${imagesHTML(q.images)}</div>`;

// ---------- หน้าทำโจทย์ ----------
// easy = โหมด "ขอแค่ข้อเดียว" (Goal): ไม่จับเวลา
export function practicePage(app, id, { easy = false } = {}) {
  const q = allQuestions()[id];
  app.innerHTML = header(id, q, easy ? '#/goal' : '#/folders', easy ? 'Goal' : 'แฟ้มโจทย์') + `
    <div class="timer">${easy ? `<span class="muted">🌱 ไม่จับเวลา ทำเท่าที่ไหว ส่งแล้วนับว่าวันนี้สำเร็จ</span>${Object.keys(allQuestions()).length > 1 ? '<a class="btn" href="#/one" id="other">🔀 เปลี่ยนข้อ</a>' : ''}`
      : '<span class="clock">⏱ <b id="clock">00:00</b></span>\n      <button id="pause">⏸ พัก</button>'}
      <button id="stuck">🆘 ติดตรงนี้</button></div>
    <div id="hint" class="hint" hidden></div>
    <section>
      <label class="lbl" for="ans">แสดงวิธีทำ / บรรยาย
        <small>พิมพ์สมการใน $...$ เช่น $T^2 = a^3$ (บันทึกร่างอัตโนมัติ)</small></label>
      <textarea id="ans" rows="9" placeholder="เริ่มจาก... ใช้กฎ... แทนค่า..."></textarea>
      <div class="card preview" id="preview"></div>
      <button id="submit" class="primary">✅ ส่งคำตอบ${hasSolution(q) ? ' & ดูเฉลย' : ''}</button>
    </section>
    <section id="after"></section>`;
  renderMath(app.querySelector('.question'));

  let seconds = 0, running = true;
  const clock = app.querySelector('#clock'), pauseBtn = app.querySelector('#pause');
  const iv = easy ? 0 : setInterval(() => { if (running) clock.textContent = fmt(++seconds); }, 1000);
  if (pauseBtn) pauseBtn.onclick = () => { running = !running; pauseBtn.textContent = running ? '⏸ พัก' : '▶ ทำต่อ'; };

  const ans = app.querySelector('#ans'), preview = app.querySelector('#preview');
  const updatePreview = () => {
    if (!ans.value) { preview.innerHTML = '<span class="muted">ตัวอย่างการแสดงผลจะขึ้นที่นี่</span>'; return; }
    preview.textContent = ans.value; renderMath(preview);
  };
  ans.value = store.draft(id); updatePreview();
  let t; ans.oninput = () => { store.setDraft(id, ans.value); clearTimeout(t); t = setTimeout(updatePreview, 250); };

  // ---------- 🆘 ติดตรงนี้: เปิดเฉลยทีละสไลด์เป็นคำใบ้ ----------
  let hints = 0, stopHint = () => {};
  const stuck = app.querySelector('#stuck'), hintBox = app.querySelector('#hint'), total = hasSolution(q) ? q.steps.length : 0;
  const showHint = () => {
    stopHint(); stopHint = () => {}; hintBox.hidden = false; stuck.hidden = true;
    hintBox.innerHTML = `<p><b>${total ? `💡 คำใบ้ ${hints} / ${total}` : '💡 ลองไล่ทีละข้อนี้ดู'}</b> <span class="muted">ติดเป็นเรื่องปกติ ไม่ได้แปลว่าไม่เก่ง</span></p>
      ${total ? '<div id="hint-slides"></div>' : '<ol><li>เขียนว่าโจทย์ให้อะไรมา และถามหาอะไร</li><li>วาดรูป ใส่ตัวแปรลงไป</li><li>เขียนสูตรที่มีตัวแปรพวกนั้น แม้ยังไม่แน่ใจ</li><li>เช็กหน่วยว่าไปทางเดียวกันไหม</li></ol>'}
      <div class="row-btns add-row"><button id="hint-ok" class="primary">✍️ เข้าใจแล้ว กลับไปทำต่อ</button>${hints < total ? `<button id="hint-next">💡 ใบ้อีกนิด${hints === total - 1 ? ' (สไลด์สุดท้าย มักเป็นคำตอบ)' : ''}</button>` : ''}</div>`;
    if (total) stopHint = slideshow(hintBox.querySelector('#hint-slides'), { ...q, steps: q.steps.slice(0, hints) }, hints - 1);
    hintBox.querySelector('#hint-ok').onclick = () => { closeHint(); ans.focus(); };
    if (hints < total) hintBox.querySelector('#hint-next').onclick = () => { hints++; showHint(); };
  };
  const closeHint = () => { stopHint(); stopHint = () => {}; hintBox.hidden = true; hintBox.innerHTML = ''; stuck.hidden = false; stuck.textContent = hints ? '💡 เปิดคำใบ้อีกครั้ง' : '🆘 ติดตรงนี้'; };
  stuck.onclick = () => { if (total && !hints) hints = 1; showHint(); };

  const extra = [];
  app.querySelector('#submit').onclick = e => {
    running = false; pauseBtn?.remove(); ans.readOnly = true; e.target.remove(); closeHint(); stuck.remove(); app.querySelector('#other')?.remove();
    store.logAct(id, { hints });
    const after = app.querySelector('#after');
    after.innerHTML = `${easy ? `<div class="card one-card done"><div><b>🎉 วันนี้สำเร็จแล้ว!</b><p class="muted">จะดูเฉลยต่อ หรือพักเลยก็ได้</p></div><span class="row-btns"><a class="btn primary" href="#/goal">พอแค่นี้ 🌙</a><a class="btn" href="#/one">อีกสักข้อ</a></span></div>` : ''}<h2>🎬 เฉลยทีละขั้น</h2><div id="slides"></div>
                       <h2>🕸️ ประเมินตัวเอง</h2><div id="eval"></div>`;
    if (hasSolution(q)) extra.push(slideshow(after.querySelector('#slides'), q)); else after.querySelector('#slides').innerHTML = noSolution(id);
    selfEvaluation(after.querySelector('#eval'), id, () => ({ seconds: easy ? null : seconds, answer: ans.value, hints }));
    after.scrollIntoView({ behavior: 'smooth' });
  };
  return () => { clearInterval(iv); stopHint(); extra.forEach(f => f()); };
}

export const noSolution = id => `<p class="card">⬜ ข้อนี้ยังไม่มีเฉลย${canSaveQ(id) ? ` — <a href="#/edit/${encodeURIComponent(id)}">เพิ่มเฉลย</a>` : ''}</p>`;

// ---------- หน้าดูเฉลยอย่างเดียว ----------
export function solutionPage(app, id) {
  const q = allQuestions()[id];
  app.innerHTML = header(id, q, '#/bank', 'คลังโจทย์') + `
    <div class="row-links">
      <a href="#/q/${encodeURIComponent(id)}">📝 ลองทำข้อนี้</a>
      <span id="s-edit"></span>
    </div>
    <div id="slides"></div>`;
  renderMath(app.querySelector('.question'));
  const edit = () => { app.querySelector('#s-edit').innerHTML = canSaveQ(id) ? `<a href="#/edit/${encodeURIComponent(id)}">✏️ แก้ไขโจทย์/เฉลย</a>` : ''; if (!hasSolution(q)) app.querySelector('#slides').innerHTML = noSolution(id); };
  const stop = hasSolution(q) ? slideshow(app.querySelector('#slides'), q) : () => {};
  edit(); window.addEventListener('cloud-user', edit); // ต่อฐานข้อมูลเสร็จ → ปุ่มแก้ไขเพิ่งขึ้นได้
  return () => { window.removeEventListener('cloud-user', edit); stop(); };
}

// ---------- สไลด์นำเสนอเฉลย ----------
// แต่ละขั้น: text (คำอธิบาย) · math (LaTeX) · image (รูป) · scene (ภาพเคลื่อนไหว) · params
export function slideshow(box, q, start = 0) {
  if (!q.steps?.length) { box.innerHTML = '<p class="muted">ยังไม่มีขั้นตอนเฉลย</p>'; return () => {}; }
  box.innerHTML = `
    <div class="slides">
      <div class="stage">
        <svg></svg>
        <img class="stage-img" alt="">
        <button class="replay" title="เล่นภาพเคลื่อนไหวใหม่">↻</button>
      </div>
      <div class="slide-body">
        <div class="step-no"></div>
        <p class="step-text"></p>
        <div class="step-math"></div>
        <img class="body-img" alt="">
      </div>
      <div class="nav">
        <button class="prev">← ก่อนหน้า</button>
        <div class="dots">${q.steps.map((_, k) => `<i data-k="${k}" title="ขั้นที่ ${k + 1}"></i>`).join('')}</div>
        <span>
          <button class="cap" title="พับ/แสดงคำอธิบาย (H)"></button>
          <button class="full" title="เต็มจอ (F)">⛶</button>
          <button class="next primary">ต่อไป →</button>
        </span>
      </div>
    </div>`;
  const $ = s => box.querySelector(s);
  const slides = $('.slides'), stage = $('.stage'), svg = $('svg'), stageImg = $('.stage-img'), bodyImg = $('.body-img');
  const body = $('.slide-body'), prev = $('.prev'), next = $('.next');
  let i = start;

  // carry = ต่อเนื่องจากสไลด์ก่อน (กดถัดไป/ก่อนหน้า) · ปุ่ม ↻ = เล่นใหม่ตั้งแต่ต้น
  const play = (carry = false) => { const s = q.steps[i]; if (s.scene) playScene(s.scene, svg, s.params || {}, { carry }); };

  // พับแผงคำอธิบาย (จำไว้ในเครื่อง) — เหลือแค่ภาพกับปุ่มเลื่อน
  const capBtn = $('.cap');
  const setCap = off => {
    slides.classList.toggle('cap-off', off);
    capBtn.textContent = off ? '▴ คำอธิบาย' : '▾ ซ่อนคำอธิบาย';
    localStorage.setItem('caption-off', off ? '1' : '0');
  };
  setCap(localStorage.getItem('caption-off') === '1');
  capBtn.onclick = () => setCap(!slides.classList.contains('cap-off'));
  const show = () => {
    const s = q.steps[i];
    body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    $('.step-no').textContent = `ขั้นที่ ${i + 1} / ${q.steps.length}`;
    $('.step-text').textContent = s.text || '';
    $('.step-math').innerHTML = s.math ? tex(s.math, true) : '';
    renderMath($('.step-text'));
    // จอบน: ภาพเคลื่อนไหวก่อน ถ้าไม่มีใช้รูป · ถ้ามีทั้งคู่ รูปไปอยู่ใต้คำอธิบาย
    stage.hidden = !s.scene && !s.image;
    svg.style.display = s.scene ? '' : 'none';
    $('.replay').style.display = s.scene ? '' : 'none';
    stageImg.style.display = !s.scene && s.image ? '' : 'none';
    bodyImg.style.display = s.scene && s.image ? '' : 'none';
    if (s.image) { stageImg.src = s.image; bodyImg.src = s.image; }
    box.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k <= i));
    prev.disabled = i === 0;
    next.disabled = i === q.steps.length - 1;
    if (s.scene) play(true); else stopScene();
  };
  const go = k => { if (k >= 0 && k < q.steps.length) { i = k; show(); } };
  prev.onclick = () => go(i - 1);
  next.onclick = () => go(i + 1);
  box.querySelectorAll('.dots i').forEach(d => d.onclick = () => go(+d.dataset.k));
  const replay = () => play(false);
  $('.replay').onclick = replay;
  $('.full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : slides.requestFullscreen();

  const onKey = e => {
    if (['TEXTAREA', 'INPUT', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowRight' || (e.key === ' ' && document.fullscreenElement)) { e.preventDefault(); go(i + 1); }
    if (e.key === 'ArrowLeft') go(i - 1);
    if (e.key === 'f' || e.key === 'F') $('.full').onclick();
    if (e.key === 'h' || e.key === 'H') capBtn.onclick();
  };
  document.addEventListener('keydown', onKey);
  window.addEventListener('scenes-changed', replay); // แก้ไฟล์ฉากใน VS Code → เล่นใหม่
  show();
  return () => {
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('scenes-changed', replay);
    stopScene();
  };
}

// ---------- ให้คะแนนตัวเองหลังทำ ----------
// onSaved = ทำแทนการล้างร่างคำตอบของหน้าฝึกทำ (ใช้ในผลสอบ)
export function selfEvaluation(box, id, getResult, onSaved = () => store.setDraft(id, '')) {
  const prevAttempt = store.attempts(id).filter(a => a.scores).at(-1);
  const scores = AXES.map(() => 3); // เก็บ 0–5 (ทีละ 0.5) · แถบเลื่อนแสดงเต็ม 10
  box.innerHTML = `
    <div class="eval">
      <div class="radar"></div>
      <div class="sliders">
        <p class="muted">ให้คะแนนตัวเอง 0–10 หลังเทียบกับเฉลย
          ${prevAttempt ? '<br>เส้นประ = ครั้งก่อน' : ''}<br>(เฟสถัดไป: ให้ AI ประเมินแทน)</p>
        ${AXES.map((a, k) => `<label>${a}<input type="range" min="0" max="10" step="1" value="6" data-k="${k}"><b>6</b></label>`).join('')}
        <button id="save" class="primary">💾 บันทึกผลครั้งนี้</button>
      </div>
    </div>`;
  const radar = box.querySelector('.radar');
  const draw = () => radar.innerHTML = radarSVG(scores, prevAttempt?.scores);
  box.querySelectorAll('input').forEach(inp => inp.oninput = () => {
    scores[inp.dataset.k] = inp.value / 2; inp.nextElementSibling.textContent = inp.value; draw();
  });
  box.querySelector('#save').onclick = e => {
    store.addAttempt(id, { date: new Date().toISOString(), ...getResult(), scores: [...scores] });
    onSaved();
    e.target.disabled = true; e.target.textContent = '✔ บันทึกแล้ว — ดูภาพรวมที่หน้า "ประเมิน"';
  };
  draw();
}
