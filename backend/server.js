require("dotenv").config();

const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");

if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
  throw new Error("Set a long JWT_SECRET in backend/.env before starting the API.");
}

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(express.json({ limit: '15mb' }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "BoardBuddy API" });
});

app.use("/api/auth", authRoutes);
app.use('/api/connections', require('./routes/connections'));
app.use('/api/finance', require('./routes/finance'));
app.use('/api/maintenance', require('./routes/maintenance'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/applications', require('./routes/room-applications'));
app.use("/api", require('./routes/property'));

app.use((error, _req, res, _next) => {
  console.error("API error:", error);
  res.status(500).json({ message: "Something went wrong. Please try again." });
});

const server = app.listen(port, "0.0.0.0", () => {
  console.log(`BoardBuddy API is running on port ${port}`);
});

module.exports = server;
