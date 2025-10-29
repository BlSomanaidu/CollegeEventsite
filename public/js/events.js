// public/js/events.js

document.addEventListener("DOMContentLoaded", async () => {
  const list = document.getElementById("eventsList");
  const logoutBtn = document.getElementById("logoutBtn");

  // 🚪 Handle Logout
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      try {
        const res = await fetch("/api/logout", { method: "POST" });
        if (res.ok) {
          window.location.href = "/login";
        } else {
          alert("Logout failed. Please try again.");
        }
      } catch (err) {
        console.error("Logout error:", err);
        alert("Error during logout. Please try again.");
      }
    });
  }

  // 🧠 Fetch and display events
  try {
    const res = await fetch("/api/events");
    if (!res.ok) {
      throw new Error(`Failed to load events (status: ${res.status})`);
    }

    const events = await res.json();

    // 🟡 No events found
    if (!Array.isArray(events) || events.length === 0) {
      list.innerHTML = "<p class='no-events'>No events available right now.</p>";
      return;
    }

    // ✅ Render event cards
    list.innerHTML = ""; // Clear container
    events.forEach((ev) => {
      const card = document.createElement("div");
      card.classList.add("event-card");

      card.innerHTML = `
        <h3>${ev.title || "Untitled Event"}</h3>
        <p>${ev.description || "No description provided."}</p>
        <p><strong>Starts:</strong> ${
          ev.startTime ? new Date(ev.startTime).toLocaleString() : "TBA"
        }</p>
        <p><strong>Duration:</strong> ${ev.durationMinutes || "—"} mins</p>
        <button class="join-btn" data-id="${ev._id}">Join Quiz</button>
      `;

      list.appendChild(card);
    });

    // 🎯 Add event listeners to buttons
    document.querySelectorAll(".join-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const id = e.target.dataset.id;
        if (id) {
          window.location.href = `/events/${id}`;
        } else {
          alert("Invalid event ID.");
        }
      });
    });
  } catch (err) {
    console.error("Error loading events:", err);
    list.innerHTML = `<p class="error">⚠️ Unable to load events. Please try again later.</p>`;
  }
});
