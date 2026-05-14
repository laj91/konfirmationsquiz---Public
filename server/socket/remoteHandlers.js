function registerRemoteHandlers({
  socket,
  io,
  deps,
}) {
  const {
    REMOTE_TOKEN,
    gameState,
    questions,
    getLeaderboard,
    broadcastPlayerCount,
  } = deps;

  socket.on("remoteJoin", ({ token } = {}) => {
    if (token !== REMOTE_TOKEN) {
      socket.emit("joinError", { message: "Invalid token - please log in again" });
      return;
    }
    socket.join("remote");
    gameState.remoteConnected = true;
    const answerCount = gameState.currentQuestion >= 0
      ? questions[gameState.currentQuestion].answers.length
      : 0;
    socket.emit("gameState", {
      phase: gameState.phase,
      players: getLeaderboard(),
      totalQuestions: questions.length,
      currentQuestion: gameState.currentQuestion,
      answerCount,
    });
    io.to("host").emit("remoteConnected");
    broadcastPlayerCount();
    console.log("Remote connected");

    socket.on("disconnect", () => {
      const remoteSockets = io.sockets.adapter.rooms.get("remote");
      if (!remoteSockets || remoteSockets.size === 0) {
        gameState.remoteConnected = false;
        io.to("host").emit("remoteDisconnected");
      }
    });
  });

  socket.on("revealNextOption", () => {
    if (!socket.rooms.has("remote")) return;
    io.to("host").emit("revealNextOption");
  });
}

module.exports = { registerRemoteHandlers };
