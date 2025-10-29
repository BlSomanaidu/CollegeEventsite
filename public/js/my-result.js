// public/js/my-result.js
document.addEventListener("DOMContentLoaded", async () => {
  const resultsDiv = document.getElementById("resultsList");

  try {
    const eventsRes = await fetch("/api/events");
    const events = await eventsRes.json();

    const resultCards = await Promise.all(
      events.map(async (event) => {
        const res = await fetch(`/api/my-result/${event._id}`);
        if (!res.ok) return "";
        const data = await res.json();

        return `
          <div class="result-card">
            <h3>${data.eventTitle}</h3>
            <p>Score: ${data.score}/${data.maxScore}</p>
            <p>Rank: ${data.rank}/${data.totalParticipants}</p>
          </div>`;
      })
    );

    resultsDiv.innerHTML =
      resultCards.filter((html) => html).join("") ||
      "<p>No published results yet.</p>";
  } catch (err) {
    console.error("Error loading results:", err);
    resultsDiv.innerHTML = "<p>❌ Error loading results.</p>";
  }
});
