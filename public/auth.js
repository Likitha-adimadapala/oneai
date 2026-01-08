const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const msg = document.getElementById("msg");

/* ================= SIGNUP ================= */
async function signup() {
  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();

  if (!email || !password) {
    msg.textContent = "Email and password required";
    msg.style.color = "red";
    return;
  }

  try {
    const res = await fetch(`/api/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    msg.textContent = data.message;
    msg.style.color = res.ok ? "green" : "red";
  } catch (error) {
    console.error("Signup Error:", error);
    msg.textContent = "Connection error. Try again.";
    msg.style.color = "red";
  }
}

/* ================= LOGIN (JWT CREATED & STORED) ================= */
async function login() {
  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();

  if (!email || !password) {
    msg.textContent = "Email and password required";
    msg.style.color = "red";
    return;
  }

  try {
    const res = await fetch(`/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      msg.textContent = data.message || "Login failed";
      msg.style.color = "red";
      return;
    }

    // 🔐 SAVE JWT TOKEN
    localStorage.setItem("token", data.token);

    msg.textContent = "Login successful";
    msg.style.color = "green";

    window.location.href = "/";
  } catch (error) {
    console.error("Login Error:", error);
    msg.textContent = "Connection error. Try again.";
    msg.style.color = "red";
  }
}

/* ================= PROTECTED API (JWT USED) ================= */
async function getHistory() {
  const token = localStorage.getItem("token");

  if (!token) {
    window.location.href = "/login.html";
    return;
  }

  try {
    const res = await fetch(`/api/history`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    if (res.status === 401) {
      throw new Error("Unauthorized");
    }

    const data = await res.json();
    console.log("Chat History:", data);
    return data;
  } catch (err) {
    console.error("History Error:", err);
    alert("Session expired. Please login again.");
    logout();
  }
}

/* ================= LOGOUT (GLOBAL) ================= */
window.logout = function () {
  localStorage.removeItem("token");
  window.location.href = "/login.html";
};
