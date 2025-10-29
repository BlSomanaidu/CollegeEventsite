// public/js/quiz.js
document.addEventListener("DOMContentLoaded", async () => {
  // Get event ID from URL safely
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  const eventId = pathParts[pathParts.length - 1];

  const form = document.getElementById("quizForm");
  const submitBtn = document.getElementById("submitQuiz");
  const titleEl = document.getElementById("eventTitle");
  const timerEl = document.getElementById("timer");
  const resultMsg = document.getElementById("resultMessage");
  const errorBox = document.getElementById("errorBox");
  const loadingMsg = document.getElementById("loadingMsg");

  let timer;

  try {
    // Load event metadata
    const metaRes = await fetch(`/api/events/${eventId}`);
    if (!metaRes.ok) {
      throw new Error("Event not found or server error.");
    }

    const meta = await metaRes.json();

    if (!meta.allowed) {
      titleEl.textContent = "⚠️ This event is not available or has ended.";
      return;
    }

    titleEl.textContent = `🧩 ${meta.title}`;

    // Load questions
    const res = await fetch(`/api/events/${eventId}/questions`);
    if (!res.ok) {
      throw new Error("Failed to fetch quiz questions.");
    }

    const data = await res.json();

    if (!data.questions || data.questions.length === 0) {
      form.innerHTML = "<p>No questions found for this event.</p>";
      loadingMsg?.remove();
      return;
    }

    // Render questions dynamically
    form.innerHTML = data.questions
      .map(
        (q, idx) => `
      <div class="question-block">
        <h4>Q${idx + 1}. ${q.text}</h4>
        ${q.options
          .map(
            (opt, i) => `
            <label>
              <input type="radio" name="q${q._id || q.id}" value="${i}" required />
              ${opt}
            </label>
          `
          )
          .join("")}
      </div>
    `
      )
      .join("");

    loadingMsg?.remove();
    submitBtn.disabled = false;

    // Timer countdown (use event duration or default 5 min)
    const duration = data.durationMinutes || meta.durationMinutes || 5;
    const endTime = new Date(Date.now() + duration * 60000);

    timer = setInterval(() => {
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

    // Handle quiz submission
    submitBtn.addEventListener("click", async () => {
      const answers = data.questions.map((q) => {
        const selected = form.querySelector(
          `input[name="q${q._id || q.id}"]:checked`
        );
        return selected ? parseInt(selected.value) : null;
      });

      // Prevent submitting if unanswered
      if (answers.includes(null)) {
        alert("Please answer all questions before submitting.");
        return;
      }

      try {
        const res = await fetch(`/api/events/${eventId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers }),
        });

        const result = await res.json();

        if (res.ok) {
          resultMsg.textContent = `✅ Submitted! You scored ${result.score}/${result.maxScore}`;
          submitBtn.disabled = true;
          clearInterval(timer);
        } else {
          resultMsg.textContent = result.message || "Error submitting quiz.";
        }
      } catch (err) {
        console.error("Submit error:", err);
        resultMsg.textContent = "⚠️ Failed to submit quiz.";
      }
    });
  } catch (err) {
    console.error("Quiz load error:", err);
    titleEl.textContent = "❌ Error loading quiz.";
    if (errorBox) {
      errorBox.textContent = err.message;
      errorBox.style.display = "block";
    }
  }
});
