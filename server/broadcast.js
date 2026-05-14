function createBroadcastHelpers({ io, gameState, questions }) {
  function broadcastPlayerCount() {
    io.emit("playerCount", Object.keys(gameState.players).length);
  }

  function broadcastRemoteState() {
    const currentQuestion = questions[gameState.currentQuestion] || null;
    const answerCount = currentQuestion ? currentQuestion.answers.length : 0;
    io.to("remote").emit("remoteState", {
      phase: gameState.phase,
      playerCount: Object.keys(gameState.players).length,
      currentQuestion: gameState.currentQuestion,
      totalQuestions: questions.length,
      answerCount,
    });
  }

  return {
    broadcastPlayerCount,
    broadcastRemoteState,
  };
}

module.exports = { createBroadcastHelpers };