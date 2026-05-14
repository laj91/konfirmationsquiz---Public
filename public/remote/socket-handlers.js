window.RemoteSocketHandlers = (() => {
  function registerRemoteSocketHandlers({ socket, auth, remoteState, getToken, setToken, setLoginError }) {
    function doJoin() {
      socket.emit('remoteJoin', { token: getToken() });
    }

    socket.on('connect', doJoin);

    socket.on('joinError', ({ message } = {}) => {
      auth.clearToken();
      setToken(null);
      remoteState.showScreen('login');
      setLoginError(message || 'Session expired - log in again');
    });

    socket.on('gameState', ({ phase, players, currentQuestion, totalQuestions, answerCount }) => {
      remoteState.applyState({
        phase,
        playerCount: players.length,
        currentQuestion,
        totalQuestions,
        answerCount,
      });
    });

    socket.on('remoteState', (state) => {
      remoteState.applyState(state);
    });

    socket.on('playerCount', (count) => {
      document.getElementById('statusPlayers').textContent = `${count} player${count === 1 ? '' : 's'}`;
    });

    return { doJoin };
  }

  return { registerRemoteSocketHandlers };
})();
