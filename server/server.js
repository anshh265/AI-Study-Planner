import dotenv from "dotenv";
dotenv.config();
console.log("GROQ KEY loaded:", !!process.env.GROQ_API_KEY);
import express from "express";
import cors from "cors";
import aiRouter from "./routes/ai.js";



const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api", aiRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
