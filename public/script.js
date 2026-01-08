// Works for localhost + Render
const BACKEND_URL = "";

document.addEventListener("DOMContentLoaded", () => {
  const chat = document.getElementById("chat");
  const input = document.getElementById("input");
  const languageSelect = document.getElementById("languageSelect");

  if (!chat || !input) {
    console.error("❌ Missing #chat or #input in HTML");
    return;
  }

  /* ================= UTIL: SCROLL ================= */
  function scrollBottom() {
    chat.scrollTop = chat.scrollHeight;
  }

  /* ================= BOT TYPING EFFECT ================= */
  function typeBotMessage(text) {
    const botDiv = document.createElement("div");
    botDiv.className = "bot";
    chat.appendChild(botDiv);

    let i = 0;
    const speed = 18;

    const typing = setInterval(() => {
      botDiv.innerHTML = text.slice(0, i);
      i++;
      scrollBottom();

      if (i > text.length) {
        clearInterval(typing);
      }
    }, speed);
  }

  /* ================= SEND MESSAGE ================= */
  window.sendMessage = async function () {
    const message = input.value.trim();
    if (!message) return;

    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login.html";
      return;
    }

    // Show user message
    const userDiv = document.createElement("div");
    userDiv.className = "user";
    userDiv.textContent = message;
    chat.appendChild(userDiv);

    input.value = "";
    scrollBottom();

    // Typing indicator
    const typingDiv = document.createElement("div");
    typingDiv.className = "bot";
    typingDiv.textContent = "⏳ one.ai is thinking...";
    chat.appendChild(typingDiv);
    scrollBottom();

    try {
      const res = await fetch(`${BACKEND_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          message,
          language: languageSelect ? languageSelect.value : "en-US"
        })
      });

      // JWT expired / invalid
      if (res.status === 401) {
        localStorage.removeItem("token");
        window.location.href = "/login.html";
        return;
      }

      const data = await res.json();
      let reply = data.reply || "⚠️ No response from AI";

      // Format numbered output line-by-line
      reply = reply
        .replace(/(\d+\.)/g, "<br>$1")
        .replace(/^<br>/, "");

      // Remove typing indicator
      typingDiv.remove();

      // Typing animation
      typeBotMessage(reply);

    } catch (err) {
      console.error("❌ Chat error:", err);
      typingDiv.remove();
      chat.innerHTML += `<div class="bot">⚠️ Server error</div>`;
      scrollBottom();
    }
  };

  /* ================= ENTER KEY SUPPORT ================= */
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      window.sendMessage();
    }
  });

  /* ================= CARD CLICK SUPPORT ================= */
  window.setPrompt = function (text) {
    input.value = text;
    window.sendMessage();
  };

  /* ================= MULTILINGUAL VOICE COMMANDS ================= */
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  let recognition;

  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
  }

  window.startVoice = function () {
    if (!recognition) {
      alert("Voice input is not supported in this browser");
      return;
    }

    // Set language from dropdown
    recognition.lang = languageSelect ? languageSelect.value : "en-US";

    const micBtn = document.querySelector(".mic-btn");
    micBtn.classList.add("listening");

    recognition.start();

    recognition.onresult = (event) => {
      const voiceText = event.results[0][0].transcript;
      input.value = voiceText;
      micBtn.classList.remove("listening");
      window.sendMessage();
    };

    recognition.onerror = () => {
      micBtn.classList.remove("listening");
    };

    recognition.onend = () => {
      micBtn.classList.remove("listening");
    };
  };
});

