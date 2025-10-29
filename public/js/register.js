document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("registerForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("name").value.trim();
    const rollno = document.getElementById("rollno").value.trim();
    const email = document.getElementById("email").value.trim();
    const department = document.getElementById("department").value;
    const password = document.getElementById("password").value.trim();

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, rollno, email, department, password }),
      });

      const data = await response.json();

      if (response.ok) {
        alert("✅ Registration successful! Please login to continue.");
        window.location.href = "/login";
      } else {
        alert(`⚠️ ${data.message || "Registration failed!"}`);
      }
    } catch (err) {
      alert("❌ Server error. Please try again later.");
      console.error(err);
    }
  });
});
