function registerHostHandlers({
  socket,
  io,
  isAuthorizedHost,
  deps,
}) {
  const {
    REMOTE_TOKEN,
    gameState,
    questions,
    MIN_ANSWER_REVEAL_DURATION_MS,
    getLastAnswersRevealedAt,
    getLeaderboard,
    broadcastPlayerCount,
    broadcastRemoteState,
    closeAnswerWindowAndReveal,
    ANSWER_WINDOW_DURATION_MS,
  } = deps;

  socket.on("hostJoin", ({ token } = {}) => {
    if (token !== REMOTE_TOKEN) {
      socket.emit("joinError", { message: "Invalid token - please log in again" });
      return;
    }
    gameState.hostSocketId = socket.id;
    socket.join("host");
    socket.emit("gameState", {
      phase: gameState.phase,
      players: getLeaderboard(),
      totalQuestions: questions.length,
      currentQuestion: gameState.currentQuestion,
    });
    if (gameState.remoteConnected) socket.emit("remoteConnected");
    broadcastPlayerCount();
    console.log("Host connected");
  });

  socket.on("nextQuestion", () => {
    if (!isAuthorizedHost()) return;

    if (Date.now() - getLastAnswersRevealedAt() < 1200) return;

    if (gameState.phase === "answer") {
      if (!gameState.answerRevealedAt) return;
      if (Date.now() - gameState.answerRevealedAt < MIN_ANSWER_REVEAL_DURATION_MS) return;

      gameState.phase = "leaderboard";
      io.to("host").emit("showLeaderboard", gameState.latestRevealData || null);
      broadcastRemoteState();
      return;
    }

    if (gameState.phase !== "lobby" && gameState.phase !== "leaderboard") {
      return;
    }

    gameState.currentQuestion++;
    if (gameState.currentQuestion >= questions.length) {
      gameState.phase = "final";

      if (gameState.answerWindowTimeoutId) {
        clearTimeout(gameState.answerWindowTimeoutId);
        gameState.answerWindowTimeoutId = null;
      }

      const lb = getLeaderboard();
      io.emit("gameFinal", { leaderboard: lb });
      broadcastRemoteState();
      return;
    }

    const q = questions[gameState.currentQuestion];
    gameState.phase = "question";
    gameState.answers = {};
    gameState.latestRevealData = null;
    gameState.answerRevealedAt = null;
    gameState.answerWindowOpenedAt = null;

    if (gameState.answerWindowTimeoutId) {
      clearTimeout(gameState.answerWindowTimeoutId);
      gameState.answerWindowTimeoutId = null;
    }

    Object.keys(gameState.players).forEach((id) => {
      gameState.players[id].answered = false;
    });

    io.to("host").emit("newQuestion", {
      question: q.question,
      questionImage: q.questionImage || null,
      answerImages: q.answerImages || [],
      revealImage: q.revealImage || null,
      revealAudio: q.revealAudio || null,
      answers: q.answers,
      correct: q.correct,
      questionNumber: gameState.currentQuestion + 1,
      totalQuestions: questions.length,
    });
    broadcastRemoteState();
  });

  socket.on("openAnswerWindow", () => {
    if (!isAuthorizedHost()) return;
    if (gameState.phase !== "question") return;
    if (gameState.currentQuestion < 0 || gameState.currentQuestion >= questions.length) return;

    gameState.phase = "answerOpen";
    gameState.answerWindowOpenedAt = Date.now();

    if (gameState.answerWindowTimeoutId) {
      clearTimeout(gameState.answerWindowTimeoutId);
      gameState.answerWindowTimeoutId = null;
    }

    gameState.answerWindowTimeoutId = setTimeout(() => {
      closeAnswerWindowAndReveal();
    }, ANSWER_WINDOW_DURATION_MS);

    const q = questions[gameState.currentQuestion];

    io.to("players").emit("newQuestion", {
      questionNumber: gameState.currentQuestion + 1,
      totalQuestions: questions.length,
      answerCount: q.answers.length,
    });

    io.to("host").emit("answerWindowState", {
      isOpen: true,
      answered: 0,
      total: Object.keys(gameState.players).length,
      openedAt: gameState.answerWindowOpenedAt,
      durationMs: ANSWER_WINDOW_DURATION_MS,
    });

    io.to("players").emit("answerWindowState", {
      isOpen: true,
      answered: 0,
      total: Object.keys(gameState.players).length,
      openedAt: gameState.answerWindowOpenedAt,
      durationMs: ANSWER_WINDOW_DURATION_MS,
    });
    broadcastRemoteState();
  });

  socket.on("closeAnswerWindow", () => {
    if (!isAuthorizedHost()) return;
    closeAnswerWindowAndReveal();
  });
}

module.exports = { registerHostHandlers };
