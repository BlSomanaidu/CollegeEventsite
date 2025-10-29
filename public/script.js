// Handle Registration Form
document.addEventListener("DOMContentLoaded", () => {
  const regForm = document.getElementById("registerForm");
  const loginForm = document.getElementById("loginForm");

  if (regForm) {
    regForm.addEventListener("submit", (e) => {
      e.preventDefault();
      alert("Registration submitted! (Backend connection coming soon)");
    });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      alert("Login submitted! (Backend connection coming soon)");
    });
  }
});
