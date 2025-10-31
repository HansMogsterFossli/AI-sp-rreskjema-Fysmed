import express from "express";
import cors from "cors";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
app.use(cors());
app.use(express.json());

// gjør at index.html vises automatisk
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(__dirname));

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

let sessions = {};

app.post("/ask", async (req, res) => {
  const { sessionId, answer } = req.body;

  if (!sessions[sessionId]) {
    sessions[sessionId] = [
      {
        role: "system",
        content:
          "Du er en fysioterapeut som kartlegger pasientens rygg- og nakkeplager. Still ett spørsmål av gangen. Ikke gi råd før oppsummering.",
      },
    ];
  }

  sessions[sessionId].push({ role: "user", content: answer });

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: sessions[sessionId],
  });

  const aiResponse = completion.choices[0].message.content;
  sessions[sessionId].push({ role: "assistant", content: aiResponse });

  res.json({ question: aiResponse });
});

app.post("/summary", async (req, res) => {
  const { sessionId } = req.body;
  const history = sessions[sessionId];
  if (!history) return res.status(400).json({ error: "Ingen data" });

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      ...history,
      {
        role: "system",
        content:
          "Lag en kort, medisinsk oppsummering til legen om pasientens rygg- og nakkeplager basert på samtalen.",
      },
    ],
  });

  res.json({ summary: completion.choices[0].message.content });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`✅ Serveren kjører på port ${PORT}`)
);
