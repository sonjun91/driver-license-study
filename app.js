"use strict";

const bank = window.QUESTION_BANK;
const view = document.querySelector("#view");

if (!Array.isArray(bank) || bank.length !== 1136) {
  view.textContent = "문제은행을 열 수 없습니다. index.html, bank.js와 media 폴더를 같은 위치에 두세요.";
} else {
  startApp();
}

function startApp() {
  const questions = new Map(bank.map(question => [question.id, question]));
  const labels = {
    all: "전체 유형",
    text: "문장형",
    photo: "사진형",
    illustration: "일러스트형",
    sign: "안전표지형",
    video: "동영상형",
    heavy: "대형·특수 추가",
  };
  const titles = { practice: "문제 풀이", wrong: "오답 노트", saved: "중요 문제" };
  const number = new Intl.NumberFormat("ko-KR");
  const storageKey = "driver-study-ko-2026-11-30";
  // Latest entry for each question number in the official video board.
  const videoPosts = {
    966: 1301, 967: 1302, 968: 1303, 969: 563, 970: 1304, 971: 1305, 972: 564,
    973: 1526, 974: 1527, 975: 1528, 976: 1529, 977: 1530, 978: 1706, 979: 1306,
    980: 1307, 981: 1786, 982: 1787, 983: 1788, 984: 1789, 985: 1790, 986: 1710,
    987: 1308, 988: 1791, 989: 1707, 990: 1792, 991: 1309, 992: 566, 993: 1708,
    994: 1310, 995: 392, 996: 1793, 997: 1709, 998: 389, 999: 567, 1000: 1711,
  };
  const examGuide = "https://www.safedriving.or.kr/dtGuide/selectDtGuide08.do?menuCd=MN-PO-1114";
  const imageDialog = document.querySelector("#image-dialog");
  const notice = document.querySelector("#notice");
  const defaults = {
    screen: "home",
    kind: "all",
    order: "sequential",
    study: { practice: { ids: bank.map(q => q.id), index: 0, responses: {} } },
    attempts: {},
    starred: {},
    exam: null,
    licence: "1",
    includeVideo: false,
    showAllAnswers: false,
  };
  let data = defaults;
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (stored && stored.study?.practice && stored.attempts && stored.starred) {
      data = { ...defaults, ...stored };
    }
  } catch {
    notice.hidden = false;
  }

  let screen = ["home", "practice", "wrong", "saved", "exam"].includes(data.screen) ? data.screen : "home";
  let message = "";
  const escape = value => String(value).replace(/[&<>"']/g, character =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  const fmt = value => number.format(value);
  const same = (choice, answer) => choice.length === answer.length && answer.every(n => choice.includes(n));
  const studySession = () => data.study[screen];
  const isStudy = () => Object.hasOwn(titles, screen);
  const missed = id => data.attempts[id]?.correct === false;
  const currentExam = () => data.exam;
  const examActive = () => screen === "exam" && currentExam() && !currentExam().finished;
  const currentQuestion = () => {
    const s = isStudy() ? studySession() : currentExam();
    return s ? questions.get(s.ids[s.index]) : undefined;
  };

  function save() {
    data.screen = screen;
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      notice.hidden = false;
    }
  }

  function shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function practiceIds() {
    const ids = bank.filter(q => data.kind === "all" || q.kind === data.kind).map(q => q.id);
    return data.order === "random" ? shuffled(ids) : ids;
  }

  function openScreen(next) {
    if (screen !== next && (next === "wrong" || next === "saved")) {
      const existing = data.study[next];
      const previous = existing?.ids[existing.index];
      const ids = bank.filter(q => next === "wrong" ? missed(q.id) : data.starred[q.id]).map(q => q.id);
      data.study[next] = { ids, index: Math.max(0, ids.indexOf(previous)), responses: {} };
    }
    screen = next;
    message = "";
    save();
    render();
    focusHeading();
  }

  function focusHeading(selector = "h1") {
    const heading = view.querySelector(selector);
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: "nearest" });
    }
  }

  function intro(title, description) {
    return `<header class="intro"><h1>${title}</h1><p>${description}</p></header>`;
  }

  function home() {
    const checked = Object.values(data.attempts);
    const wrong = checked.filter(attempt => !attempt.correct).length;
    const starred = Object.values(data.starred).filter(Boolean).length;
    const percent = Math.round(checked.length / bank.length * 100);
    const nextId = data.study.practice.ids[data.study.practice.index] || 1;
    const mode = (action, icon, name, copy) => `
      <button class="mode" data-action="${action}">
        <span class="tile" aria-hidden="true">${icon}</span>
        <span><strong>${name}</strong><small>${copy}</small></span>
        <span class="arrow" aria-hidden="true">→</span>
      </button>`;
    return `
      ${intro("학과시험 공부하기", "1·2종 보통, 대형·특수 운전면허 문제은행")}
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-copy">
          <p class="edition">한국도로교통공단 · 2026.11.30 시행</p>
          <h2 id="hero-title">${checked.length || nextId !== 1 ? "하던 문제부터 계속 풀기" : "공식 문제은행으로 시작하기"}</h2>
          <p>총 ${fmt(bank.length)}문항 · 정답과 해설 포함</p>
          <button class="button light" data-action="practice">${checked.length || nextId !== 1 ? `${nextId}번 이어 풀기` : "문제 풀이 시작"} <span aria-hidden="true">→</span></button>
        </div>
        <div class="road" aria-hidden="true"></div>
      </section>
      <section aria-labelledby="progress-title">
        <div class="section-title"><h2 id="progress-title">내 학습 현황</h2><span>${percent}% 완료</span></div>
        <div class="progress-card">
          <div class="stats">
            <div><p>채점한 문제</p><strong>${fmt(checked.length)}</strong><small>/ ${fmt(bank.length)}</small></div>
            <div><p>복습할 오답</p><strong>${fmt(wrong)}</strong><small>문항</small></div>
            <div><p>중요 표시</p><strong>${fmt(starred)}</strong><small>문항</small></div>
          </div>
          <progress value="${checked.length}" max="${bank.length}" aria-label="채점한 문제 수"></progress>
        </div>
      </section>
      <section aria-labelledby="modes-title">
        <div class="section-title"><h2 id="modes-title">학습 모드</h2></div>
        <div class="mode-grid">
          ${mode("practice", "▤", "유형별 문제 풀이", "순서대로 또는 무작위")}
          ${mode("exam", "◷", "모의고사", "40문항 · 40분")}
          ${mode("wrong", "↺", "오답 노트", `${fmt(wrong)}문항 복습`)}
          ${mode("saved", "☆", "중요 문제", `${fmt(starred)}문항 저장`)}
        </div>
      </section>`;
  }

  function illustration(path, description) {
    return `<figure class="illustration"><button class="image-button" data-action="zoom" data-image="${escape(path)}"
      aria-label="${description} 확대"><img src="${escape(path)}" alt="${description}"></button></figure>`;
  }

  function videoLink(q) {
    const url = `https://www.safedriving.or.kr/subExamBoard/selectSubExamBoardMovie.do?bbscttSn=${videoPosts[q.id]}&menuCd=MN-PO-1153`;
    return `<div class="video-note"><a class="button" target="_blank" rel="noopener" href="${escape(url)}">${q.id}번 공식 영상 ↗</a><small>영상은 공단 사이트에서 열립니다.</small></div>`;
  }

  function card(q, chosen, result, mode) {
    const study = mode === "study";
    const review = mode === "review";
    const examView = !study;
    const s = examView ? currentExam() : studySession();
    const showAllAnswers = study && screen === "practice" && data.showAllAnswers;
    const showAnswer = showAllAnswers || Boolean(result) || review;
    const selectedCount = chosen.length;
    const options = q.choices.map((option, i) => {
      const correct = showAnswer && q.answer.includes(i + 1);
      const selected = showAllAnswers ? correct : chosen.includes(i + 1);
      const wrong = showAnswer && selected && !correct;
      const state = correct ? "correct" : wrong ? "incorrect" : selected ? "selected" : "";
      const label = correct ? "정답" : wrong ? "오답" : "";
      return `<button class="choice ${state}" data-action="choose" data-value="${i + 1}"
        aria-pressed="${selected}" ${showAnswer ? "disabled" : ""}>
        <span aria-hidden="true">${i + 1}</span><span>${escape(option)}</span>${label ? `<small>${label}</small>` : ""}
      </button>`;
    }).join("");
    const outcome = selectedCount !== q.answer.length ? "미응답" : same(chosen, q.answer) ? "정답입니다" : "틀렸습니다";
    const starred = data.starred[q.id];
    return `<article class="card question" aria-labelledby="question-heading">
      <div class="question-meta">
        <span class="type-label">${labels[q.kind]}</span><span>문제은행 ${q.id}번 · PDF ${q.page}쪽</span>
        ${(study || review) ? `<button class="button ${starred ? "starred" : ""}" data-action="star" aria-pressed="${!!starred}">${starred ? "★ 중요 표시됨" : "☆ 중요 표시"}</button>` : ""}
      </div>
      <h2 id="question-heading">${escape(q.prompt)}</h2>
      ${q.image ? illustration(q.image, "문제 자료") : ""}
      ${q.captions?.length ? `<ul class="captions">${q.captions.map(caption => `<li>${escape(caption)}</li>`).join("")}</ul>` : ""}
      ${q.kind === "video" ? videoLink(q) : ""}
      <p class="selection-caption" id="selection-caption">${showAllAnswers ? "공식 정답 표시 중" : `${q.answer.length}개 선택 · 현재 ${selectedCount}개`}</p>
      <div class="choices" role="group" aria-labelledby="selection-caption">${options}</div>
      ${showAnswer ? `<section class="answer-panel" aria-label="${showAllAnswers ? "공식 정답 및 해설" : "채점 결과"}">
        <h3>${showAllAnswers ? "" : `${outcome} · `}공식 정답 ${q.answer.join(", ")}번</h3>
        ${q.explanation ? `<p>${escape(q.explanation)}</p>` : ""}
        ${q.explanationImage ? illustration(q.explanationImage, "해설 자료") : ""}
      </section>` : ""}
      <div class="actions question-actions">
        <button class="button" data-action="previous" ${s.index === 0 ? "disabled" : ""}>← 이전</button>
        <button class="button" data-action="next" ${s.index === s.ids.length - 1 ? "disabled" : ""}>다음 →</button>
        <span class="spacer"></span>
        ${study && !showAnswer ? `<button class="button primary" data-action="check" ${selectedCount !== q.answer.length ? "disabled" : ""}>정답 확인</button>
          <button class="button" data-action="reveal">해설 보기</button>` : ""}
        ${study && showAnswer && !showAllAnswers ? `<button class="button" data-action="retry">이 문제 다시 풀기</button>` : ""}
        ${examView && !review ? `<button class="button primary" data-action="submit">시험 제출</button>` : ""}
      </div>
    </article>`;
  }

  function study() {
    const s = studySession();
    const q = currentQuestion();
    const descriptions = {
      practice: "문항 유형을 골라 풀고 바로 정답과 해설을 확인하세요.",
      wrong: "틀린 문제를 모았습니다. 맞히면 다음 복습에서 빠집니다.",
      saved: "중요 표시한 문항을 모았습니다.",
    };
    const filters = screen === "practice" ? `<div class="toolbar">
      <label class="field">문항 유형<select id="kind">${Object.entries(labels).map(([value, label]) =>
        `<option value="${value}" ${value === data.kind ? "selected" : ""}>${label}</option>`).join("")}</select></label>
      <label class="field">풀이 순서<select id="order">
        <option value="sequential">번호 순</option><option value="random" ${data.order === "random" ? "selected" : ""}>무작위</option>
      </select></label>
      <form id="jump" class="actions"><label class="field">문제 번호<input name="questionNumber" type="number" min="1" max="${bank.length}" required inputmode="numeric" placeholder="1–${bank.length}"></label>
        <button class="button" style="align-self: end">이동</button></form>
      <button class="button ${data.showAllAnswers ? "primary" : ""}" type="button"
        data-action="toggle-answers" aria-pressed="${data.showAllAnswers}">전체 정답 표시</button>
    </div>` : "";
    const response = q && s.responses[q.id];
    return `${intro(titles[screen], descriptions[screen])}${filters}
      ${message ? `<p class="status" role="status">${escape(message)}</p>` : ""}
      ${q ? `<div class="status">${fmt(s.index + 1)} / ${fmt(s.ids.length)}문항</div>
        ${card(q, response?.choices || [], response?.checked, "study")}`
        : `<div class="card empty"><h2>${screen === "wrong" ? "복습할 오답이 없습니다" : "저장한 문제가 없습니다"}</h2>
          <p>문제 풀이로 이동해 학습을 이어가세요.</p><button class="button primary" data-action="practice">문제 풀이</button></div>`}`;
  }

  function examSetup() {
    return `${intro("모의고사", "40문항을 40분 동안 풀어보세요.")}
      <section class="card setup">
        <h2>응시할 면허 선택</h2>
        <label class="field">면허 종류<select id="licence">
          <option value="1">1종 보통</option>
          <option value="2" ${data.licence === "2" ? "selected" : ""}>2종 보통</option>
        </select></label>
        <label class="checkbox"><input id="include-video" type="checkbox" ${data.includeVideo ? "checked" : ""}> 동영상형 1문항 포함 · 인터넷 필요</label>
        <p>1종 보통 70점 · 2종 보통 60점 이상 합격 <a href="${examGuide}" target="_blank" rel="noopener">공단 시험 안내 ↗</a></p>
        <p>오프라인 모의고사는 동영상형 1문항을 문장형으로 바꾸고 점수를 100점 기준으로 환산합니다.</p>
        <button class="button primary" data-action="start-exam">모의고사 시작</button>
      </section>`;
  }

  function startExam() {
    const picks = (kind, count, answerCount) => shuffled(
      bank.filter(q => q.kind === kind && (!answerCount || q.answer.length === answerCount)),
    ).slice(0, count);
    const selected = [
      ...picks("text", data.includeVideo ? 17 : 18, 1), ...picks("text", 4, 2), ...picks("photo", 6),
      ...picks("illustration", 7), ...picks("sign", 5, 1),
      ...picks("video", data.includeVideo ? 1 : 0),
    ];
    data.exam = {
      ids: selected.map(q => q.id), index: 0, answers: {}, finished: false,
      deadline: Date.now() + 40 * 60 * 1000, licence: data.licence, includeVideo: data.includeVideo,
    };
    save();
    render();
    focusHeading();
  }

  function examScore(exam) {
    let correct = 0;
    let answered = 0;
    let earned = 0;
    let total = 0;
    for (const id of exam.ids) {
      const q = questions.get(id);
      const choices = exam.answers[id] || [];
      const points = q.kind === "video" ? 5 : q.answer.length === 2 ? 3 : 2;
      total += points;
      if (choices.length === q.answer.length) answered++;
      if (same(choices, q.answer)) {
        correct++;
        earned += points;
      }
    }
    return { correct, answered, score: Math.floor(earned * 1000 / total) / 10 };
  }

  function submitExam() {
    const exam = currentExam();
    if (!exam || exam.finished) return;
    for (const id of exam.ids) {
      const q = questions.get(id);
      const choices = exam.answers[id] || [];
      if (choices.length === q.answer.length) data.attempts[id] = { correct: same(choices, q.answer) };
    }
    exam.finished = true;
    exam.index = 0;
    save();
  }

  function examView() {
    const exam = currentExam();
    if (!exam) return examSetup();
    const q = currentQuestion();
    const { correct, answered, score } = examScore(exam);
    const threshold = exam.licence === "2" ? 60 : 70;
    const overview = exam.finished
      ? `<section class="card summary"><h2>${score}점 · ${score >= threshold ? "합격 기준 충족" : "합격 기준 미달"}</h2>
          <p class="muted">정답 ${correct} / 40 · 미응답 ${40 - answered} · ${exam.licence}종 보통 기준 ${threshold}점</p>
          <div class="actions"><button class="button primary" data-action="new-exam">새 모의고사</button>
            <button class="button" data-action="wrong">오답 노트</button></div></section>`
      : `<div class="exam-head"><strong>응답 완료 ${answered} / 40</strong><span class="timer" id="timer" role="timer" aria-label="남은 시간"></span></div>`;
    return `${intro(exam.finished ? "모의고사 결과" : "모의고사", `${exam.licence}종 보통 · ${exam.includeVideo ? "동영상형 포함" : "오프라인 모의고사"}`)}
      ${overview}
      <div class="question-list" aria-label="모의고사 문항 선택">${exam.ids.map((id, i) => {
        const done = exam.answers[id]?.length === questions.get(id).answer.length;
        return `<button data-action="exam-jump" data-value="${i}" class="${done ? "done" : ""}"
          aria-label="${i + 1}번, ${done ? "응답 완료" : "미응답"}" ${i === exam.index ? 'aria-current="step"' : ""}>${i + 1}</button>`;
      }).join("")}</div>
      <div class="status">${exam.index + 1} / 40문항</div>
      ${card(q, exam.answers[q.id] || [], false, exam.finished ? "review" : "exam")}`;
  }

  function render() {
    document.querySelectorAll(".sidebar nav button").forEach(button => {
      if (button.dataset.action === screen) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    view.innerHTML = screen === "home" ? home() : screen === "exam" ? examView() : study();
    tick();
  }

  function tick() {
    const exam = currentExam();
    if (!exam || exam.finished) return;
    const seconds = Math.max(0, Math.ceil((exam.deadline - Date.now()) / 1000));
    if (seconds === 0) {
      submitExam();
      render();
      return;
    }
    const timer = document.querySelector("#timer");
    if (timer) {
      timer.textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
      timer.classList.toggle("urgent", seconds <= 300);
    }
  }

  function move(index) {
    const s = isStudy() ? studySession() : currentExam();
    if (!s || index < 0 || index >= s.ids.length) return;
    s.index = index;
    message = "";
    save();
    render();
    focusHeading("#question-heading");
  }

  function rerenderControl(action, value) {
    render();
    const valueSelector = value === undefined ? "" : `[data-value="${value}"]`;
    view.querySelector(`[data-action="${action}"]${valueSelector}`)?.focus({ preventScroll: true });
  }

  document.addEventListener("click", event => {
    const control = event.target.closest("button[data-action]");
    if (!control || control.disabled) return;
    const { action, value } = control.dataset;
    if (["home", "practice", "wrong", "saved", "exam"].includes(action)) {
      openScreen(action);
      return;
    }
    if (action === "zoom") {
      const image = imageDialog.querySelector("img");
      image.src = control.dataset.image;
      image.alt = control.querySelector("img").alt;
      imageDialog.showModal();
      return;
    }
    if (action === "toggle-answers") {
      data.showAllAnswers = !data.showAllAnswers;
      save();
      rerenderControl(action);
      return;
    }
    if (action === "start-exam") {
      startExam();
      return;
    }
    if (action === "new-exam") {
      data.exam = null;
      save();
      render();
      focusHeading();
      return;
    }
    if (action === "submit" && examActive()) {
      const remaining = 40 - examScore(currentExam()).answered;
      if (remaining && !window.confirm(`미응답 ${remaining}문항이 있습니다. 지금 제출할까요?`)) return;
      submitExam();
      render();
      focusHeading();
      return;
    }
    const q = currentQuestion();
    if (!q) return;
    const s = isStudy() ? studySession() : currentExam();
    if (action === "previous" || action === "next") move(s.index + (action === "next" ? 1 : -1));
    if (action === "exam-jump") move(Number(value));
    if (action === "star") {
      if (data.starred[q.id]) delete data.starred[q.id];
      else data.starred[q.id] = true;
      save();
      rerenderControl("star");
    }
    if (action === "choose") {
      const choice = Number(value);
      const prior = isStudy() ? (s.responses[q.id]?.choices || []) : (s.answers[q.id] || []);
      let choices = [choice];
      if (prior.includes(choice)) choices = prior.filter(n => n !== choice);
      else if (q.answer.length > 1) {
        if (prior.length >= q.answer.length) return;
        choices = [...prior, choice];
      }
      if (isStudy()) s.responses[q.id] = { choices };
      else s.answers[q.id] = choices;
      save();
      rerenderControl("choose", value);
    }
    if (isStudy() && (action === "check" || action === "reveal" || action === "retry")) {
      const choices = s.responses[q.id]?.choices || [];
      if (action === "retry") delete s.responses[q.id];
      else {
        if (action === "check") data.attempts[q.id] = { correct: same(choices, q.answer) };
        s.responses[q.id] = { choices, checked: true };
      }
      save();
      render();
      focusHeading(action === "retry" ? "#question-heading" : ".answer-panel h3");
    }
  });

  view.addEventListener("change", event => {
    const { id, value } = event.target;
    if (id === "licence") {
      data.licence = value;
      save();
    }
    if (id === "include-video") {
      data.includeVideo = event.target.checked;
      save();
    }
    if (id === "kind" || id === "order") {
      data[id] = value;
      data.study.practice = { ids: practiceIds(), index: 0, responses: data.study.practice.responses };
      message = "";
      save();
      render();
      document.getElementById(id).focus();
    }
  });

  view.addEventListener("submit", event => {
    if (event.target.id !== "jump") return;
    event.preventDefault();
    const id = Number(new FormData(event.target).get("questionNumber"));
    const index = studySession().ids.indexOf(id);
    if (index >= 0) move(index);
    else {
      message = `${id}번은 현재 유형에 포함되지 않습니다. 전체 유형에서 찾을 수 있습니다.`;
      render();
      const input = view.querySelector("#jump input");
      input.value = id;
      input.focus();
    }
  });

  if (isStudy() && !studySession()) data.study[screen] = { ids: [], index: 0, responses: {} };
  for (const session of Object.values(data.study)) session.responses ??= {};
  render();
  setInterval(tick, 250);
}
