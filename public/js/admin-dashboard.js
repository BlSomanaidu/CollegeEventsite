// public/js/admin-dashboard.js
document.addEventListener("DOMContentLoaded", () => {
  // elements
  const links = document.querySelectorAll(".sidebar-link");
  const sectionTitle = document.getElementById("sectionTitle");
  const homeBtn = document.getElementById("homeBtn");
  const logoutTopBtn = document.getElementById("logoutTopBtn");

  const studentCountEl = document.getElementById("studentCount");
  const eventCountEl = document.getElementById("eventCount");
  const resultCountEl = document.getElementById("resultCount");

  // sections
  const sections = {
    dashboard: document.getElementById("dashboard"),
    manageStudents: document.getElementById("manageStudents"),
    manageEvents: document.getElementById("manageEvents"),
    viewResults: document.getElementById("viewResults"),
  };

  // helpers
  function showSection(sectionKey) {
    Object.values(sections).forEach((s) => (s.style.display = "none"));
    if (sections[sectionKey]) sections[sectionKey].style.display = "block";

    const titles = {
      dashboard: "Dashboard Overview",
      manageStudents: "Manage Students",
      manageEvents: "Manage Events",
      viewResults: "View Results",
    };
    sectionTitle.textContent = titles[sectionKey] || "Dashboard";

    links.forEach((l) => l.classList.remove("active"));
    document
      .querySelectorAll(`.sidebar-link[data-section="${sectionKey}"]`)
      .forEach((a) => a.classList.add("active"));

    if (sectionKey === "manageStudents") loadStudents();
    if (sectionKey === "manageEvents") {
      loadEvents();
      ensureDefaultQuestion();
    }
    if (sectionKey === "dashboard") loadCounts();
  }

  // sidebar click handlers
  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const section = link.getAttribute("data-section");
      showSection(section);
    });
  });

  // top buttons
  homeBtn.addEventListener("click", () => {
    window.location.href = "/";
  });

  logoutTopBtn.addEventListener("click", async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin-login";
  });

  // ---------- DASHBOARD COUNTS ----------
  async function loadCounts() {
    try {
      const [stuRes, evRes] = await Promise.all([
        fetch("/api/admin/students"),
        fetch("/api/admin/events"),
      ]);
      if (!stuRes.ok || !evRes.ok) throw new Error("Fetch error");

      const students = await stuRes.json();
      const events = await evRes.json();

      studentCountEl.textContent = Array.isArray(students)
        ? students.length
        : 0;
      eventCountEl.textContent = Array.isArray(events) ? events.length : 0;
      resultCountEl.textContent = "—";
    } catch (err) {
      console.error("loadCounts:", err);
    }
  }

  // ---------- STUDENT MANAGEMENT ----------
  async function loadStudents() {
    const tbody = document.getElementById("studentTableBody");
    tbody.innerHTML = "<tr><td colspan='6'>Loading students...</td></tr>";
    try {
      const res = await fetch("/api/admin/students");
      if (!res.ok) throw new Error("Unauthorized or fetch failed");
      const students = await res.json();
      if (!Array.isArray(students) || students.length === 0) {
        tbody.innerHTML = "<tr><td colspan='6'>No students found.</td></tr>";
        return;
      }

      tbody.innerHTML = students
        .map(
          (s) => `
        <tr>
          <td>${escapeHtml(s.rollno)}</td>
          <td>${escapeHtml(s.name)}</td>
          <td>${escapeHtml(s.department)}</td>
          <td>${escapeHtml(s.email)}</td>
          <td>${escapeHtml(s.eventDate || "")}</td>
          <td>
            <button class="btn-primary" onclick="removeStudent('${s.rollno}')">Remove</button>
          </td>
        </tr>
      `
        )
        .join("");
    } catch (err) {
      console.error("loadStudents:", err);
      tbody.innerHTML =
        "<tr><td colspan='6'>Error loading students (check console)</td></tr>";
    }
  }

  window.removeStudent = async function (rollno) {
    if (!confirm(`Delete student ${rollno}?`)) return;
    try {
      const res = await fetch(
        `/api/admin/students/${encodeURIComponent(rollno)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Delete failed");
      alert("Student removed");
      loadStudents();
      loadCounts();
    } catch (err) {
      console.error("removeStudent:", err);
      alert("Error removing student");
    }
  };

  // ---------- EVENT MANAGEMENT ----------
  async function loadEvents() {
    const tbody = document.getElementById("eventsTableBody");
    tbody.innerHTML = "<tr><td colspan='4'>Loading events...</td></tr>";
    try {
      const res = await fetch("/api/admin/events");
      if (!res.ok) throw new Error("fetch failed");
      const events = await res.json();
      if (!Array.isArray(events) || events.length === 0) {
        tbody.innerHTML = "<tr><td colspan='4'>No events found.</td></tr>";
        return;
      }
      tbody.innerHTML = events
        .map(
          (ev) => `
        <tr>
          <td>${escapeHtml(ev.title)}</td>
          <td>${new Date(ev.startTime).toLocaleString()}</td>
          <td>${ev.durationMinutes} min</td>
          <td>
            <button class="btn-primary" onclick="viewEvent('${ev._id}')">View</button>
            <button style="margin-left:8px;" onclick="deleteEvent('${ev._id}')">Delete</button>
            <button style="margin-left:8px;" onclick="goToResults('${ev._id}')">Results</button>
            <button style="margin-left:8px;" class="btn-publish" onclick="togglePublish('${ev._id}', ${ev.resultsPublished})">
              ${ev.resultsPublished ? "Unpublish" : "Publish"} Results
            </button>
          </td>
        </tr>
      `
        )
        .join("");
    } catch (err) {
      console.error("loadEvents:", err);
      tbody.innerHTML =
        "<tr><td colspan='4'>Error loading events (check console)</td></tr>";
    }
  }

  // 👉 NEW: navigate to admin-results.html
  window.goToResults = function (eventId) {
    window.location.href = `/admin-results.html?eventId=${eventId}`;
  };

  // publish/unpublish results
  window.togglePublish = async function (eventId, currentlyPublished) {
    const confirmMsg = currentlyPublished
      ? "Unpublish results for this event?"
      : "Publish results for this event?";
    if (!confirm(confirmMsg)) return;

    try {
      const res = await fetch(`/api/admin/events/${eventId}/publish-results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publish: !currentlyPublished }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to toggle");
      alert(data.message || "Status updated");
      await loadEvents();
    } catch (err) {
      console.error("togglePublish:", err);
      alert("Error updating publish status");
    }
  };

  window.viewEvent = function (id) {
    window.open(`/events/${id}`, "_blank");
  };

  window.deleteEvent = async function (id) {
    if (!confirm("Delete event? This will also remove results.")) return;
    try {
      const res = await fetch(`/api/admin/events/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Delete failed");
      alert("Event deleted");
      loadEvents();
      loadCounts();
    } catch (err) {
      console.error("deleteEvent:", err);
      alert("Error deleting event");
    }
  };

  // ---------- CREATE EVENT ----------
  const createEventForm = document.getElementById("createEventForm");
  const questionsList = document.getElementById("questionsList");
  const addQuestionBtn = document.getElementById("addQuestionBtn");

  function ensureDefaultQuestion() {
    if (!questionsList) return;
    if (questionsList.children.length === 0) addQuestionBlock();
  }

  function addQuestionBlock() {
    const idx = questionsList.children.length;
    const wrapper = document.createElement("div");
    wrapper.className = "question-block";
    wrapper.style =
      "margin-bottom:12px; padding:10px; background: rgba(255,255,255,0.95); border-radius:10px;";
    wrapper.innerHTML = `
      <label>Question ${idx + 1}</label>
      <input class="q-text" placeholder="Question text" required />
      <input class="opt" placeholder="Option 1" required />
      <input class="opt" placeholder="Option 2" required />
      <input class="opt" placeholder="Option 3" required />
      <input class="opt" placeholder="Option 4" required />
      <label>Correct option index (1-4)</label>
      <input class="correct" type="number" min="1" max="4" required />
      <button type="button" class="btn-primary remove-q" style="background:#ef4444; margin-top:8px;">Remove Question</button>
    `;
    questionsList.appendChild(wrapper);
    wrapper
      .querySelector(".remove-q")
      .addEventListener("click", () => wrapper.remove());
  }

  addQuestionBtn.addEventListener("click", addQuestionBlock);

  if (createEventForm) {
    createEventForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const title = document.getElementById("title").value.trim();
        const description = document.getElementById("description").value.trim();
        const startTime = document.getElementById("startTime").value;
        const durationMinutes = parseInt(
          document.getElementById("durationMinutes").value,
          10
        );

        const qBlocks = Array.from(questionsList.children);
        const questions = qBlocks.map((block) => {
          const text = block.querySelector(".q-text").value.trim();
          const opts = Array.from(block.querySelectorAll(".opt")).map((o) =>
            o.value.trim()
          );
          const correctIndex =
            parseInt(block.querySelector(".correct").value, 10) - 1;
          return { text, options: opts, correctIndex };
        });

        const payload = {
          title,
          description,
          startTime,
          durationMinutes,
          questions,
        };
        const res = await fetch("/api/admin/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Create failed");
        alert("Event created successfully!");
        createEventForm.reset();
        questionsList.innerHTML = "";
        addQuestionBlock();
        loadEvents();
        loadCounts();
      } catch (err) {
        console.error("create event error:", err);
        alert("Error creating event (see console)");
      }
    });
  }

  // escape HTML utility
  function escapeHtml(str) {
    if (!str && str !== 0) return "";
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  showSection("dashboard");
});
