// Temporary store for disconnected players: name -> { playerData, expiresAt }
const disconnectedPlayers = new Map();
const DISCONNECT_TTL_MS = 5 * 60 * 1000; // 5 minutes

function registerGuestHandlers({
  socket,
  io,
  deps,
}) {
  const {
    MAX_PLAYERS,
    gameState,
    questions,
    answerProcessing,
    getSpeedMultiplier,
    closeAnswerWindowAndReveal,
    getLiveTopQuestionPoints,
    getAnswerProgressDebounceId,
    setAnswerProgressDebounceId,
    broadcastPlayerCount,
  } = deps;

  socket.on("joinGame", ({ name, gameCode }) => {
    const trimmed = name.trim().slice(0, 20);
    if (!trimmed) return;

    const expectedCode = process.env.GAME_CODE;
    if (expectedCode && gameCode !== expectedCode) {
      socket.emit("joinError", { message: "Incorrect game code" });
      return;
    }

    // Clean up stale disconnected-player snapshots before handling this join.
    const now = Date.now();
    for (const [key, val] of disconnectedPlayers) {
      if (now > val.expiresAt) disconnectedPlayers.delete(key);
    }

    // Restore a recent session if this player reconnects within the TTL window.
    const existing = disconnectedPlayers.get(trimmed);
    if (existing) {
      disconnectedPlayers.delete(trimmed);
      gameState.players[socket.id] = { ...existing.playerData, answered: false };
      socket.join("players");
      socket.emit("joinedGame", { name: trimmed, phase: gameState.phase, resumed: true });
      io.to("host").emit("playerJoined", { name: trimmed, total: Object.keys(gameState.players).length });
      broadcastPlayerCount();
      console.log(`${trimmed} resumed their session (score: ${existing.playerData.score})`);
      return;
    }

    if (Object.keys(gameState.players).length >= MAX_PLAYERS) {
      socket.emit("joinError", { message: "The game is full" });
      return;
    }

    gameState.players[socket.id] = {
      name: trimmed,
      score: 0,
      answered: false,
      correctCount: 0,
      wrongCount: 0,
      totalAnswered: 0,
      answersByQuestion: {},
    };
    socket.join("players");

    socket.emit("joinedGame", { name: trimmed, phase: gameState.phase });
    io.to("host").emit("playerJoined", { name: trimmed, total: Object.keys(gameState.players).length });
    broadcastPlayerCount();
    console.log(`${trimmed} joined`);
  });

  socket.on("submitAnswer", ({ answerIndex }) => {
    if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= questions[gameState.currentQuestion].answers.length) return;

    if (gameState.phase !== "answerOpen") return;
    if (gameState.players[socket.id]?.answered) return;

    if (answerProcessing.has(socket.id)) return;
    answerProcessing.add(socket.id);

    const q = questions[gameState.currentQuestion];
    const player = gameState.players[socket.id];
    if (!player) {
      answerProcessing.delete(socket.id);
      return;
    }

    try {
      const serverReceivedAt = Date.now();
      const isCorrect = answerIndex === q.correct;
      const speedMultiplier = isCorrect ? getSpeedMultiplier(serverReceivedAt) : 1;
      const safeMultiplier = Number.isFinite(speedMultiplier) ? speedMultiplier : 1;
      const points = isCorrect ? Math.round(q.points * safeMultiplier) : 0;
      const speedBonus = Math.max(0, points - q.points);

      player.answered = true;
      player.score += points;
      player.totalAnswered += 1;
      if (isCorrect) player.correctCount += 1;
      if (!isCorrect) player.wrongCount += 1;

      player.answersByQuestion[gameState.currentQuestion] = {
        answerIndex,
        isCorrect,
        basePoints: isCorrect ? q.points : 0,
        speedBonus,
        awardedPoints: points,
        serverReceivedAt,
      };

      gameState.answers[socket.id] = answerIndex;

      socket.emit("answerResult", {
        correct: isCorrect,
        points,
        basePoints: isCorrect ? q.points : 0,
        speedBonus,
        speedMultiplier: Number(safeMultiplier.toFixed(3)),
        serverReceivedAt,
      });

      const answeredCount = Object.values(gameState.players).filter((p) => p.answered).length;
      const totalPlayers = Object.keys(gameState.players).length;

      const existingDebounceId = getAnswerProgressDebounceId();
      if (existingDebounceId) clearTimeout(existingDebounceId);
      setAnswerProgressDebounceId(setTimeout(() => {
        setAnswerProgressDebounceId(null);
        const liveAnswered = Object.values(gameState.players).filter((p) => p.answered).length;
        const liveTotal = Object.keys(gameState.players).length;
        io.to("host").emit("answerProgress", {
          answered: liveAnswered,
          total: liveTotal,
          topQuestionPoints: getLiveTopQuestionPoints(gameState.currentQuestion),
        });
      }, 200));

      if (answeredCount >= totalPlayers) {
        closeAnswerWindowAndReveal();
      }
    } catch (err) {
      console.error("[submitAnswer] Error while processing answer - awarding base points:", err);
      if (!player.answered) {
        player.answered = true;
        const isCorrect = answerIndex === q.correct;
        const fallbackPoints = isCorrect ? (q.points || 0) : 0;
        player.score += fallbackPoints;
        player.totalAnswered += 1;
        gameState.answers[socket.id] = answerIndex;
        socket.emit("answerResult", { correct: isCorrect, points: fallbackPoints, basePoints: fallbackPoints, speedBonus: 0, speedMultiplier: 1 });
      }
    } finally {
      answerProcessing.delete(socket.id);
    }
  });

  socket.on("disconnect", () => {
    answerProcessing.delete(socket.id);
    if (gameState.players[socket.id]) {
      const player = gameState.players[socket.id];
      console.log(`${player.name} disconnected - storing session for ${DISCONNECT_TTL_MS / 60000} min`);
      disconnectedPlayers.set(player.name, {
        playerData: { ...player },
        expiresAt: Date.now() + DISCONNECT_TTL_MS,
      });
      delete gameState.players[socket.id];
      broadcastPlayerCount();
      io.to("host").emit("playerLeft", { total: Object.keys(gameState.players).length });
    }
  });
}

module.exports = { registerGuestHandlers };
