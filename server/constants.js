const crypto = require("crypto");

// One-time token generated at startup - required for remoteJoin
const REMOTE_TOKEN = crypto.randomBytes(24).toString("hex");
const MAX_PLAYERS = 150;

const ANSWER_WINDOW_DURATION_MS = 30_000;
const MAX_SPEED_MULTIPLIER = 1.5;
const MIN_ANSWER_REVEAL_DURATION_MS = 1_500;

module.exports = {
  REMOTE_TOKEN,
  MAX_PLAYERS,
  ANSWER_WINDOW_DURATION_MS,
  MAX_SPEED_MULTIPLIER,
  MIN_ANSWER_REVEAL_DURATION_MS,
};
