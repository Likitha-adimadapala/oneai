console.log("RUNNING THIS SERVER FILE");

require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const cors = require("cors");
const path = require("path");
const jwt = require("jsonwebtoken");
const OpenAI = require("openai");

const app = express();

/* ================= MODELS ================= */
const User = require("./models/User");
const Chat = require("./models/Chat");

/* ================= OPENROUTER SETUP ================= */
const openai = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
  defaultHeaders: {
    "HTTP-Referer": "http://localhost:3000",
    "X-Title": "one.ai"
  }
});

/* ================= MIDDLEWARE ================= */
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

/* ================= ROUTES ================= */
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/login.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

/* ================= DATABASE ================= */
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.error("❌ MongoDB error:", err.message));

/* ================= JWT AUTH MIDDLEWARE ================= */
const auth = (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
};

/* ================= SIGNUP ================= */
app.post("/api/signup", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email & password required" });
  }

  try {
    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);
    await User.create({ email, password: hashed });

    res.json({ message: "Signup successful" });
  } catch {
    res.status(500).json({ message: "Signup failed" });
  }
});

/* ================= LOGIN ================= */
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ message: "Login successful", token });
  } catch {
    res.status(500).json({ message: "Login failed" });
  }
});

/* ================= AI CHAT (OPENROUTER + GEMMA) ================= */
app.post("/api/chat", auth, async (req, res) => {
  try {
    const { message, language } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ reply: "Invalid request" });
    }

    /* 🌍 Language mapping */
    const languageMap = {
      "en-US": "English",
      "hi-IN": "Hindi",
      "te-IN": "Telugu",
      "ta-IN": "Tamil",
      "kn-IN": "Kannada",
      "ml-IN": "Malayalam"
    };

    const selectedLanguage = languageMap[language] || "English";

    /* 🧠 System prompt */
    const systemPrompt = `
You are an AI Career Guidance Assistant.

STRICT RULES:
1. Reply STRICTLY in ${selectedLanguage}
2. Each point MUST be on a new line
3. Each line MUST start with a number (1., 2., 3.)
4. Maximum one sentence per line
5. DO NOT use markdown
`;

    const completion = await openai.chat.completions.create({
      model: "google/gemma-2-9b-it",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      temperature: 0.4
    });

    const reply = completion.choices[0].message.content;
    res.json({ reply });

  } catch (err) {
    console.error("🔥 OPENROUTER ERROR:", err);
    res.status(500).json({ reply: "AI response failed" });
  }
});

/* ================= HISTORY ================= */
app.get("/api/history", auth, async (req, res) => {
  try {
    const chats = await Chat.find({ userId: req.user.id }).sort({
      createdAt: 1
    });
    res.json(chats);
  } catch {
    res.status(500).json({ message: "History fetch failed" });
  }
});

/* ================= SERVER ================= */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ one.ai running at http://localhost:${PORT}`);
});

