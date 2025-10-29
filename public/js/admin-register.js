// public/js/admin-register.js

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("adminRegisterForm");
  const message = document.getElementById("message");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    message.innerHTML = "";

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!username || !password) {
      message.innerHTML = '<span class="text-danger">⚠️ All fields are required.</span>';
      return;
    }

    try {
      const res = await fetch("/api/admin/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (res.ok) {
        message.innerHTML =
          '<span class="text-success">✅ Registration successful! Redirecting...</span>';
        setTimeout(() => {
          window.location.href = "/admin-login";
        }, 1500);
      } else {
        message.innerHTML = `<span class="text-danger">❌ ${data.message || "Registration failed."}</span>`;
      }
    } catch (err) {
      console.error("Error registering admin:", err);
      message.innerHTML = '<span class="text-danger">⚠️ Server error. Please try again later.</span>';
    }
  });
});
