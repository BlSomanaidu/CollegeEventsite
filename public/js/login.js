// public/js/login.js

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const rollno = document.getElementById("rollno").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!rollno || !password) {
      alert("⚠️ Please enter both roll number and password!");
      return;
    }

    try {
      // ✅ Correct API endpoint (as per your server.js)
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rollno, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        alert("✅ Login successful! Redirecting to events page...");
        // ✅ Redirect to events page after successful login
        window.location.href = "/events";
      } else {
        alert(`❌ ${data.message || "Invalid roll number or password"}`);
      }
    } catch (err) {
      console.error("Login error:", err);
      alert("❌ Server error. Please try again later.");
    }
  });
});
