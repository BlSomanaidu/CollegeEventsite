document.addEventListener("DOMContentLoaded", async () => {
  const eventId = new URLSearchParams(window.location.search).get("eventId");
  const titleEl = document.getElementById("eventTitle");
  const resultsDiv = document.getElementById("resultsTable");
  const publishBtn = document.getElementById("publishBtn");

  if (!eventId) {
    titleEl.textContent = "❌ No event selected.";
    return;
  }

  try {
    const res = await fetch(`/api/results/${eventId}`);
    if (!res.ok) throw new Error("Failed to load results");

    const data = await res.json();
    titleEl.textContent = `Results for ${data.eventTitle}`;

    if (!data.results.length) {
      resultsDiv.innerHTML = "<p>No submissions yet.</p>";
      return;
    }

    // Display results table
    const rows = data.results
      .map(
        (r, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${r.studentRoll}</td>
          <td>${r.score}/${r.maxScore}</td>
          <td>${new Date(r.submittedAt).toLocaleString()}</td>
        </tr>`
      )
      .join("");

    resultsDiv.innerHTML = `
      <table class="results-table">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Student Roll No</th>
            <th>Score</th>
            <th>Submitted At</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;

    // Fetch event to check publish status
    const eventRes = await fetch(`/api/admin/events`);
    const events = await eventRes.json();
    const currentEvent = events.find(e => e._id === eventId);

    if (currentEvent?.resultsPublished) {
      publishBtn.textContent = "Unpublish Results";
      publishBtn.classList.add("published");
    } else {
      publishBtn.textContent = "Publish Results";
      publishBtn.classList.remove("published");
    }

    publishBtn.addEventListener("click", async () => {
      const publish = !currentEvent.resultsPublished;

      const res = await fetch(`/api/admin/events/${eventId}/publish-results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publish }),
      });

      const result = await res.json();
      alert(result.message);

      // Update button text
      publishBtn.textContent = publish ? "Unpublish Results" : "Publish Results";
      currentEvent.resultsPublished = publish;
    });
  } catch (err) {
    console.error("Error loading results:", err);
    titleEl.textContent = "❌ Error loading results.";
  }
});
