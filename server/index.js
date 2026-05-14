const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const questions = require('./questions');
const { setupSocketHandlers } = require('./socket');
const { createLeaderboardHelpers } = require('./leaderboard');
const { createBroadcastHelpers } = require('./broadcast');
const { createAnswerFlow } = require('./game/answerFlow');
const {
  REMOTE_TOKEN,
  MAX_PLAYERS,
  ANSWER_WINDOW_DURATION_MS,
  MAX_SPEED_MULTIPLIER,
  MIN_ANSWER_REVEAL_DURATION_MS,
} = require('./constants');
const { getLanIp } = require('./utils/network');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  // Allow polling fallback for stricter mobile networks (notably some iPhone setups).
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e6,
});

app.use(express.static(path.join(__dirname, "../public")));
app.use(express.json());

// Simple in-memory rate limiter for auth endpoint (max 10 attempts per IP per minute)
const authAttempts = new Map();
function checkAuthRateLimit(ip) {
  const now = Date.now();
  const entry = authAttempts.get(ip) || { count: 0, resetAt: now + 60_000 };
  if (now > entry.resetAt) { entry.count = 0; entry.resetAt = now + 60_000; }
  entry.count++;
  authAttempts.set(ip, entry);
  return entry.count <= 10;
}

app.post('/api/host-auth', (req, res) => {
  const ip = req.ip || req.socket.remoteAddress;
  if (!checkAuthRateLimit(ip)) {
    return res.status(429).json({ ok: false, message: 'Too many attempts - wait one minute' });
  }
  const { password } = req.body || {};
  const expected = process.env.HOST_PASSWORD;
  if (!expected || password === expected) {
    res.json({ ok: true, token: REMOTE_TOKEN });
  } else {
    res.status(401).json({ ok: false, message: 'Incorrect password' });
  }
});

app.get('/api/url', (_req, res) => {
  if (process.env.PUBLIC_URL) {
    res.json({ url: `${process.env.PUBLIC_URL}/guest` });
  } else {
    const ip = getLanIp();
    const port = process.env.PORT || 3000;
    res.json({ url: `http://${ip}:${port}/guest` });
  }
});

// ─── Concurrency guard ──────────────────────────────────────────────────────
// Prevents two submitAnswer events from the same socket being processed
// simultaneously (e.g. double-tap under high latency).
const answerProcessing = new Set();

// Debounce handle for answerProgress broadcasts (max 1 per 200ms under high load)
let answerProgressDebounceId = null;
let lastAnswersRevealedAt = 0;

// ─── Game State ──────────────────────────────────────────────────────────────
let gameState = {
  phase: "lobby",       // lobby | question | answer | leaderboard | final
  players: {},          // { socketId: { name, score, answered, correctCount, totalAnswered, answersByQuestion } }
  currentQuestion: -1,
  answers: {},          // { socketId: answerIndex }
  latestRevealData: null,
  hostSocketId: null,
  answerWindowOpenedAt: null,
  answerRevealedAt: null,
  answerWindowTimeoutId: null,
  remoteConnected: false,
};

const {
  getLeaderboard,
  getFullLeaderboardWithIds,
  getOverallLeaders,
  getTopQuestionPoints,
  getLiveTopQuestionPoints,
} = createLeaderboardHelpers(gameState);

const {
  broadcastPlayerCount,
  broadcastRemoteState,
} = createBroadcastHelpers({ io, gameState, questions });
const {
  closeAnswerWindowAndReveal,
  getSpeedMultiplier,
} = createAnswerFlow({
  io,
  gameState,
  questions,
  getLeaderboard,
  getFullLeaderboardWithIds,
  getOverallLeaders,
  getTopQuestionPoints,
  broadcastRemoteState,
  ANSWER_WINDOW_DURATION_MS,
  MAX_SPEED_MULTIPLIER,
  setLastAnswersRevealedAt: (value) => {
    lastAnswersRevealedAt = value;
  },
});

setupSocketHandlers(io, {
  REMOTE_TOKEN,
  MAX_PLAYERS,
  ANSWER_WINDOW_DURATION_MS,
  MIN_ANSWER_REVEAL_DURATION_MS,
  gameState,
  questions,
  answerProcessing,
  getLeaderboard,
  getLiveTopQuestionPoints,
  getSpeedMultiplier,
  closeAnswerWindowAndReveal,
  broadcastPlayerCount,
  broadcastRemoteState,
  getLastAnswersRevealedAt: () => lastAnswersRevealedAt,
  getAnswerProgressDebounceId: () => answerProgressDebounceId,
  setAnswerProgressDebounceId: (id) => {
    answerProgressDebounceId = id;
  },
});

// ─── Process-level error guard ──────────────────────────────────────────────
// Prevents the entire Node process from crashing on an unhandled exception.
// The game continues; the error is logged for diagnosis.
process.on('uncaughtException', (err) => {
  console.error('[uncaughtException] Quiz server continues running:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection] Quiz server continues running:', reason);
});

// ─── Start server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;

if (require.main === module) {
  server.listen(PORT, "0.0.0.0", () => {
    const ip = getLanIp();
    console.log(`\nQuiz is running on port ${PORT}`);
    console.log(`   Host-panel:  http://localhost:${PORT}/host`);
    console.log(`   Guest link:  http://${ip}:${PORT}/guest\n`);
  });
}

module.exports = { app, server, io, PORT };
