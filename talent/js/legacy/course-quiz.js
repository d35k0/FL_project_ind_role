
// Локальная проверка знаний: версия теста относится к попытке, а не к назначению.
const courseQuiz = (() => {
  const findCourse = id => db.courses.find(course => course.id === id);
  const findEnrollment = id => db.enrollments.find(enrollment => enrollment.id === id);

  function questionEditor(question = {text: '', choices: ['', ''], correct: 0}) {
    return `<fieldset class="s1-form"><legend>Вопрос</legend>
      <label>Формулировка<input class="field" name="question" required maxlength="500" value="${esc(question.text)}"></label>
      <label>Варианты ответа (каждый на отдельной строке)<textarea class="field" name="choices" rows="3" required>${esc(question.choices.join('\n'))}</textarea></label>
      <label>Номер правильного варианта<input class="field" name="correct" type="number" min="1" required value="${question.correct + 1}"></label>
      <label>Пояснение после ответа (необязательно)<textarea class="field" name="feedback" maxlength="800">${esc(question.feedback || '')}</textarea></label>
      <button type="button" class="btn" onclick="this.closest('fieldset').remove()">Удалить вопрос</button>
    </fieldset>`;
  }

  function edit(id) {
    const course = findCourse(id);
    if (!course) return;
    const quiz = course.quiz;
    modal('Тест курса', `<form class="s1-form" data-course="${esc(id)}" onsubmit="event.preventDefault();courseQuiz.publish(this)">
      <strong>${esc(course.title)}</strong><label>Проходной балл, %<input class="field" type="number" name="threshold" min="1" max="100" required value="${quiz?.threshold ?? 80}"></label>
      <div id="quiz-questions">${quiz ? quiz.questions.map(questionEditor).join('') : questionEditor()}</div>
      <button type="button" class="btn" onclick="courseQuiz.addQuestion()">Добавить вопрос</button>
      <button class="btn primary">Опубликовать тест</button></form>`);
  }

  function publish(form) {
    const course = findCourse(form.dataset.course);
    if (!course) return;
    const threshold = Number(form.elements.threshold.value);
    const questions = [];
    for (const group of form.querySelectorAll('fieldset')) {
      const text = group.elements.question.value.trim();
      const choices = group.elements.choices.value.trim().split(/\r?\n/).map(line => line.trim());
      const correct = Number(group.elements.correct.value) - 1;
      if (!text || choices.length < 2 || choices.some(choice => !choice) || new Set(choices).size !== choices.length ||
          !Number.isInteger(correct) || correct < 0 || correct >= choices.length) {
        return toast(`Вопрос ${questions.length + 1}: укажите текст, разные варианты и номер правильного ответа`);
      }
      questions.push({text, choices, correct, feedback: group.elements.feedback.value.trim()});
    }
    if (!questions.length || !Number.isInteger(threshold) || threshold < 1 || threshold > 100) {
      return toast('Нужны хотя бы один вопрос и проходной балл от 1 до 100');
    }
    course.quiz = {version: (course.quiz?.version || 0) + 1, threshold, questions};
    log(`Опубликован тест: ${course.title}, версия ${course.quiz.version}`, course.id);
    closeDrawer();
    renderContent();
    toast('Тест доступен в назначениях курса');
  }

  function start(id) {
    const enrollment = findEnrollment(id);
    const course = findCourse(enrollment?.courseId);
    if (!course?.quiz) return toast('Для курса пока нет теста');
    const {questions, threshold, version} = course.quiz;
    const person = db.people.find(item => item.id === enrollment.employeeId);
    modal('Проверка знаний', `<form class="s1-form" data-id="${esc(id)}" data-version="${version}" onsubmit="event.preventDefault();courseQuiz.submit(this)">
      <strong>${esc(course.title)} · ${esc(person?.name || 'Сотрудник')}</strong>
      <p>Версия ${version} · проходной балл ${threshold}% · один правильный ответ на вопрос.</p>
      ${questions.map((question, i) => `<fieldset><legend>${i + 1}. ${esc(question.text)}</legend>
        ${question.choices.map((choice, j) => `<label><input type="radio" name="q${i}" value="${j}" required> ${esc(choice)}</label>`).join('')}
      </fieldset>`).join('')}
      <button class="btn primary">Завершить попытку</button></form>`);
  }

  function submit(form) {
    const enrollment = findEnrollment(form.dataset.id);
    const quiz = findCourse(enrollment?.courseId)?.quiz;
    if (!quiz || quiz.version !== Number(form.dataset.version)) return toast('Тест изменился. Откройте его заново');
    if (form.dataset.submitted) return;
    const answers = quiz.questions.map((question, i) => form.querySelector(`input[name="q${i}"]:checked`)?.value);
    if (answers.some((answer, i) => answer == null || !quiz.questions[i].choices[answer])) return toast('Ответьте на каждый вопрос');
    const correct = answers.filter((answer, i) => Number(answer) === quiz.questions[i].correct).length;
    const total = answers.length;
    const passed = correct * 100 >= quiz.threshold * total;
    const score = Math.round(correct * 100 / total * 100) / 100;
    const responses = quiz.questions.map((question, i) => ({
      question: question.text,
      selected: question.choices[Number(answers[i])],
      expected: question.choices[question.correct],
      feedback: question.feedback || ''
    }));
    const attempt = {at: new Date().toISOString(), version: quiz.version, threshold: quiz.threshold, correct, total, score, passed, responses};
    form.dataset.submitted = 'true';
    (enrollment.quizAttempts ??= []).push(attempt);
    // Успешная сдача закрывает назначение. Пересдача не отзывает завершение.
    if (passed) Object.assign(enrollment, {status: 'Завершено', progress: 100});
    else if (enrollment.status !== 'Завершено') enrollment.status = 'В процессе';
    enrollment.score = score;
    log(`Тест: ${correct}/${total}, ${passed ? 'сдан' : 'не сдан'}`, enrollment.id);
    renderContent();
    history(enrollment.id);
  }

  function history(id) {
    const enrollment = findEnrollment(id);
    if (!enrollment) return;
    const attempts = enrollment.quizAttempts || [];
    modal('Попытки тестирования', `<div class="s1-form"><strong>${esc(findCourse(enrollment.courseId)?.title || 'Курс')}</strong>
      <ol>${attempts.map(attempt => `<li>${esc(new Date(attempt.at).toLocaleString('ru-RU'))} · версия ${esc(attempt.version)} ·
        ${esc(attempt.correct)}/${esc(attempt.total)} (${esc(attempt.score)}%) · порог ${esc(attempt.threshold)}% · <b>${attempt.passed ? 'Сдан' : 'Не сдан'}</b>
        <details><summary>Разбор ответов</summary><ol>${(attempt.responses || []).map(response => `<li>
          <strong>${esc(response.question)}</strong><br>Ваш ответ: ${esc(response.selected)}.
          ${response.selected === response.expected ? 'Верно.' : `Правильный ответ: ${esc(response.expected)}.`}
          ${esc(response.feedback)}</li>`).join('')}</ol></details></li>`).join('')}</ol>
      ${findCourse(enrollment.courseId)?.quiz ? `<button class="btn primary" data-id="${esc(id)}" onclick="courseQuiz.start(this.dataset.id)">Начать попытку</button>` : ''}</div>`);
  }

  function addQuestion() {
    document.getElementById('quiz-questions').insertAdjacentHTML('beforeend', questionEditor());
  }
  return {edit, addQuestion, publish, start, submit, history};
})();
