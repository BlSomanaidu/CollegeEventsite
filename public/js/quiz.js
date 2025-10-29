// public/js/quiz.js

document.addEventListener("DOMContentLoaded", async () => {
  const eventId = window.location.pathname.split("/").pop();
  const form = document.getElementById("quizForm");
  const submitBtn = document.getElementById("submitQuiz");
  const titleEl = document.getElementById("eventTitle");
  const timerEl = document.getElementById("timer");
  const resultMsg = document.getElementById("resultMessage");

  try {
    // Load event metadata
    const metaRes = await fetch(`/api/events/${eventId}`);
    const meta = await metaRes.json();

    if (!meta.allowed) {
      titleEl.textContent = "Event not available yet or has ended.";
      return;
    }

    titleEl.textContent = meta.title;

    // Load questions
    const res = await fetch(`/api/events/${eventId}/questions`);
    const data = await res.json();

    if (!data.questions) {
      form.innerHTML = "<p>No questions found.</p>";
      return;
    }

    // Render questions
    form.innerHTML = data.questions
      .map(
        (q) => `
      <div class="question-block">
        <h4>${q.text}</h4>
        ${q.options
          .map(
            (opt, i) => `
          <label>
            <input type="radio" name="q${q.id}" value="${i}" required />
            ${opt}
          </label>
        `
          )
          .join("")}
      </div>
    `
      )
      .join("");

    submitBtn.disabled = false;

    // Timer countdown
    const endTime = new Date(new Date().getTime() + data.durationMinutes * 60000);
    const timer = setInterval(() => {
      const diff = endTime - new Date();
      if (diff <= 0) {
        clearInterval(timer);
        timerEl.textContent = "⏰ Time's up!";
        submitBtn.disabled = true;
        form.querySelectorAll("input").forEach((i) => (i.disabled = true));
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      timerEl.textContent = `⏱️ Time Left: ${mins}m ${secs}s`;
    }, 1000);

    // Handle submit
    submitBtn.addEventListener("click", async () => {
      const answers = data.questions.map((q) => {
        const selected = form.querySelector(`input[name="q${q.id}"]:checked`);
        return selected ? parseInt(selected.value) : null;
      });

      const res = await fetch(`/api/events/${eventId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });

      const result = await res.json();
      if (res.ok) {
        resultMsg.textContent = `✅ Submitted! You scored ${result.score}/${result.maxScore}`;
        submitBtn.disabled = true;
      } else {
        resultMsg.textContent = result.message || "Error submitting quiz.";
      }
    });
  } catch (err) {
    console.error("Quiz load error:", err);
    titleEl.textContent = "Error loading quiz.";
  }
});
