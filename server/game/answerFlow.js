function createAnswerFlow({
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
  setLastAnswersRevealedAt,
}) {
  function closeAnswerWindowAndReveal() {
    if (gameState.currentQuestion < 0 || gameState.currentQuestion >= questions.length) return;
    if (gameState.phase !== "answerOpen") return;

    try {
      if (gameState.answerWindowTimeoutId) {
        clearTimeout(gameState.answerWindowTimeoutId);
        gameState.answerWindowTimeoutId = null;
      }

      gameState.phase = "answer";
      gameState.answerRevealedAt = Date.now();
      gameState.answerWindowOpenedAt = null;

      // Mark unanswered players as timed out so stats and analytics stay consistent.
      Object.values(gameState.players).forEach((player) => {
        if (player.answered) return;
        if (!player.answersByQuestion) player.answersByQuestion = {};
        if (player.answersByQuestion[gameState.currentQuestion]) return;

        player.wrongCount = (player.wrongCount || 0) + 1;
        player.answersByQuestion[gameState.currentQuestion] = {
          answerIndex: null,
          isCorrect: false,
          isTimeout: true,
          basePoints: 0,
          speedBonus: 0,
          awardedPoints: 0,
          serverReceivedAt: Date.now(),
        };
      });

      const q = questions[gameState.currentQuestion];
      const stats = q.answers.map((_, i) =>
        Object.values(gameState.answers).filter((a) => a === i).length
      );

      const fullLb = getFullLeaderboardWithIds();
      const correctIds = new Set(
        Object.entries(gameState.answers)
          .filter(([, answerIndex]) => answerIndex === q.correct)
          .map(([id]) => id)
      );

      const correctPlayers = fullLb
        .map((p, index) => ({
          name: p.name,
          score: p.score,
          correctCount: p.correctCount,
          wrongCount: p.wrongCount,
          rank: index + 1,
          isCorrect: correctIds.has(p.id),
        }))
        .filter((p) => p.isCorrect)
        .map(({ name, score, rank, correctCount, wrongCount }) => ({ name, score, rank, correctCount, wrongCount }));

      const topQuestionPoints = getTopQuestionPoints(gameState.currentQuestion);
      const overallLeaders = getOverallLeaders();

      gameState.latestRevealData = {
        questionIndex: gameState.currentQuestion,
        questionId: q.questionId || gameState.currentQuestion + 1,
        slideshowImages: q.slideshowImages || [],
        leaderboard: getLeaderboard(),
        topQuestionPoints,
        stats,
        correct: q.correct,
        correctPlayers,
        overallLeaders,
      };

      io.emit("answersRevealed", {
        questionIndex: gameState.latestRevealData.questionIndex,
        questionId: gameState.latestRevealData.questionId,
        slideshowImages: gameState.latestRevealData.slideshowImages,
        correct: q.correct,
        stats,
        leaderboard: gameState.latestRevealData.leaderboard,
        revealImage: q.revealImage || q.answerImages?.[q.correct] || q.questionImage || null,
        revealAudio: q.revealAudio || null,
        correctPlayers,
        topQuestionPoints,
        overallLeaders,
      });
      setLastAnswersRevealedAt(Date.now());
      broadcastRemoteState();
    } catch (err) {
      console.error("[closeAnswerWindowAndReveal] Critical error - attempting to keep game running:", err);
      gameState.phase = "answer";
      gameState.answerRevealedAt = Date.now();
      gameState.answerWindowTimeoutId = null;
    }
  }

  function getSpeedMultiplier(serverReceivedAt) {
    if (!gameState.answerWindowOpenedAt) return 1;

    const elapsedMs = Math.max(0, serverReceivedAt - gameState.answerWindowOpenedAt);
    const remainingRatio = Math.max(0, (ANSWER_WINDOW_DURATION_MS - elapsedMs) / ANSWER_WINDOW_DURATION_MS);
    return 1 + (MAX_SPEED_MULTIPLIER - 1) * remainingRatio;
  }

  return {
    closeAnswerWindowAndReveal,
    getSpeedMultiplier,
  };
}

module.exports = { createAnswerFlow };
