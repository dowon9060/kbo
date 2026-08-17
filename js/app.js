const quizState = {};

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleQuestion(q) {
  const indexed = q.options.map((opt, i) => ({ opt, isCorrect: i === q.answer }));
  const shuffled = shuffleArray(indexed);
  return {
    question: q.question,
    options: shuffled.map((x) => x.opt),
    answer: shuffled.findIndex((x) => x.isCorrect),
  };
}

function prepareQuestions(questions) {
  return shuffleArray(questions.map(shuffleQuestion));
}

function getActiveQuestions(section) {
  return quizState[section.id].questions;
}

function renderTeams() {
  const grid = document.getElementById("team-grid");
  grid.innerHTML = TEAMS.map(
    (team) => `
    <article class="team-card" style="--team-color: ${team.color}">
      <div class="team-card-top">
        <div class="team-card-header">
          <span class="team-badge">${team.city}</span>
          <h3>${team.name}</h3>
        </div>
        <div class="team-mascot">
          <img src="${team.mascot.image}" alt="${team.mascot.name} 마스코트" class="mascot-img" onerror="this.onerror=null;this.src='images/mascots/${team.id}.svg'" />
          <span class="mascot-name">마스코트 ${team.mascot.name}</span>
        </div>
      </div>
      <dl class="team-stats">
        <div>
          <dt>창단</dt>
          <dd>${team.founded}</dd>
        </div>
        <div>
          <dt>우승</dt>
          <dd>${team.titles}회</dd>
        </div>
        <div>
          <dt>연고지</dt>
          <dd>${team.city}</dd>
        </div>
      </dl>
      <p class="team-history">${team.former}</p>
      <p class="team-note">${team.note}</p>
      <div class="team-players">
        <h4>주요 선수</h4>
        <div class="player-list">
          ${team.players
            .map(
              (p) => `
            <figure class="player-card">
              <img src="${p.image}" alt="${p.name}" class="player-img" />
              <figcaption>
                <strong>${p.name}</strong>
                <span>${p.role}</span>
              </figcaption>
            </figure>
          `
            )
            .join("")}
        </div>
      </div>
    </article>
  `
  ).join("");
}

function renderGuide(section) {
  if (!section.guide) return "";

  const cards =
    section.id === "rules"
      ? section.guide
          .map(
            (item) => `
          <article class="guide-card">
            <span class="guide-icon">${item.icon}</span>
            <h4>${item.title}</h4>
            <p>${item.body}</p>
          </article>
        `
          )
          .join("")
      : section.guide
          .map(
            (item) => `
          <article class="guide-card guide-card-player">
            <div class="guide-player-head">
              <h4>${item.name}</h4>
              <span class="guide-badge">${item.team}</span>
            </div>
            <p class="guide-role">${item.role}</p>
            <p>${item.desc}</p>
          </article>
        `
          )
          .join("");

  return `
    <div class="guide-section" id="guide-${section.id}">
      <h4 class="guide-title">${section.guideTitle}</h4>
      <div class="guide-grid">${cards}</div>
    </div>
  `;
}

function renderQuizForm(section, questions) {
  return questions
    .map(
      (q, i) => `
    <div class="quiz-item" role="group" data-section="${section.id}" data-index="${i}">
      <div class="quiz-question">
        <span class="quiz-num">Q${i + 1}</span>
        <span class="quiz-question-text">${q.question}</span>
      </div>
      <div class="quiz-options">
        ${q.options
          .map(
            (opt, j) => `
          <label class="quiz-option">
            <input type="radio" name="${section.id}-q${i}" value="${j}" />
            <span class="quiz-option-text">${opt}</span>
          </label>
        `
          )
          .join("")}
      </div>
    </div>
  `
    )
    .join("");
}

function renderQuizSection(section) {
  const questions = getActiveQuestions(section);
  const total = questions.length;

  return `
    <div class="quiz-block" id="quiz-${section.id}">
      ${renderGuide(section)}
      <div class="quiz-block-header">
        <h3>${section.title}</h3>
        <p>${section.description}</p>
      </div>

      <div class="quiz-progress">
        <div class="quiz-progress-bar" id="progress-bar-${section.id}"></div>
        <span class="quiz-progress-text" id="progress-text-${section.id}">0 / ${total}</span>
      </div>

      <form id="quiz-form-${section.id}" class="quiz-form" data-section="${section.id}">
        ${renderQuizForm(section, questions)}
      </form>

      <div class="quiz-actions">
        <button type="button" class="btn btn-primary submit-btn" data-section="${section.id}">제출하기</button>
        <button type="button" class="btn btn-outline shuffle-btn" data-section="${section.id}">문제 섞기</button>
        <button type="button" class="btn btn-outline retry-btn hidden" data-section="${section.id}">다시 풀기</button>
      </div>

      <div id="quiz-result-${section.id}" class="quiz-result hidden" aria-live="polite"></div>
    </div>
  `;
}

function bindQuizSection(section) {
  document
    .getElementById(`quiz-form-${section.id}`)
    .addEventListener("change", () => updateProgress(section));

  document
    .querySelector(`.submit-btn[data-section="${section.id}"]`)
    .addEventListener("click", () => submitQuiz(section));

  document
    .querySelector(`.shuffle-btn[data-section="${section.id}"]`)
    .addEventListener("click", () => shuffleQuiz(section));

  document
    .querySelector(`.retry-btn[data-section="${section.id}"]`)
    .addEventListener("click", () => resetQuiz(section));
}

function mountQuizSection(section) {
  quizState[section.id] = {
    questions: prepareQuestions(section.questions),
  };

  const container = document.getElementById("quiz-container");
  const wrapper = document.createElement("div");
  wrapper.innerHTML = renderQuizSection(section);
  const block = wrapper.firstElementChild;
  container.appendChild(block);
  bindQuizSection(section);
  updateProgress(section);
}

function renderQuizzes() {
  QUIZ_SECTIONS.forEach(mountQuizSection);
}

function refreshQuizForm(section) {
  const form = document.getElementById(`quiz-form-${section.id}`);
  const questions = getActiveQuestions(section);
  form.innerHTML = renderQuizForm(section, questions);
  form.reset();

  document.querySelectorAll(`.quiz-item[data-section="${section.id}"]`).forEach((el) => {
    el.classList.remove("correct", "wrong");
  });

  document.getElementById(`quiz-result-${section.id}`).classList.add("hidden");
  document.querySelector(`.submit-btn[data-section="${section.id}"]`).classList.remove("hidden");
  document.querySelector(`.retry-btn[data-section="${section.id}"]`).classList.add("hidden");
  updateProgress(section);
}

function shuffleQuiz(section) {
  quizState[section.id].questions = prepareQuestions(section.questions);
  refreshQuizForm(section);
  document.getElementById(`quiz-${section.id}`).scrollIntoView({ behavior: "smooth" });
}

function updateProgress(section) {
  const questions = getActiveQuestions(section);
  const answered = questions.filter((_, i) => {
    return document.querySelector(`input[name="${section.id}-q${i}"]:checked`);
  }).length;

  const bar = document.getElementById(`progress-bar-${section.id}`);
  const text = document.getElementById(`progress-text-${section.id}`);
  const pct = (answered / questions.length) * 100;

  bar.style.setProperty("--progress", `${pct}%`);
  text.textContent = `${answered} / ${questions.length}`;
}

function getScoreMessage(score, total, hint) {
  const pct = (score / total) * 100;
  if (pct === 100) return "완벽해요! 야구 박사입니다! 🏆";
  if (pct >= 80) return "훌륭해요! 야구를 잘 알고 있네요! ⭐";
  if (pct >= 60) return "잘했어요! 조금만 더 공부해 봐요! 👍";
  if (pct >= 40) return `괜찮아요! ${hint} 📖`;
  return `다시 도전해 보세요! ${hint} 💪`;
}

function submitQuiz(section) {
  const questions = getActiveQuestions(section);
  let score = 0;
  const unanswered = [];

  questions.forEach((q, i) => {
    const selected = document.querySelector(`input[name="${section.id}-q${i}"]:checked`);
    const item = document.querySelector(
      `.quiz-item[data-section="${section.id}"][data-index="${i}"]`
    );

    item.classList.remove("correct", "wrong");
    item.querySelectorAll(".quiz-option").forEach((el) => {
      el.classList.remove("show-correct");
    });

    if (!selected) {
      unanswered.push(i + 1);
      return;
    }

    const chosen = Number(selected.value);
    if (chosen === q.answer) {
      score++;
      item.classList.add("correct");
    } else {
      item.classList.add("wrong");
      item.querySelectorAll(".quiz-option")[q.answer].classList.add("show-correct");
    }
  });

  const result = document.getElementById(`quiz-result-${section.id}`);
  const submitBtn = document.querySelector(`.submit-btn[data-section="${section.id}"]`);
  const retryBtn = document.querySelector(`.retry-btn[data-section="${section.id}"]`);

  if (unanswered.length > 0) {
    result.classList.remove("hidden");
    result.className = "quiz-result quiz-result-warn";
    result.innerHTML = `
      <p>아직 풀지 않은 문제가 있어요.</p>
      <p class="quiz-result-detail">미응답: ${unanswered.map((n) => `Q${n}`).join(", ")}</p>
    `;
    document
      .querySelector(`.quiz-item[data-section="${section.id}"][data-index="${unanswered[0] - 1}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const total = questions.length;
  result.classList.remove("hidden", "quiz-result-warn");
  result.className = "quiz-result";
  result.innerHTML = `
    <p class="quiz-result-title">${section.title} 결과</p>
    <p class="quiz-result-score"><strong>${score}</strong> / ${total} 문제 정답!</p>
    <p class="quiz-result-message">${getScoreMessage(score, total, section.hint)}</p>
  `;

  submitBtn.classList.add("hidden");
  retryBtn.classList.remove("hidden");
  result.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetQuiz(section) {
  quizState[section.id].questions = prepareQuestions(section.questions);
  refreshQuizForm(section);
  document.getElementById(`quiz-${section.id}`).scrollIntoView({ behavior: "smooth" });
}

renderTeams();
renderQuizzes();
