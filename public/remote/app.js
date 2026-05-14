window.RemoteApp = (() => {
  const auth = window.RemoteAuth;
  const remoteState = window.RemoteState;
  const { registerRemoteSocketHandlers } = window.RemoteSocketHandlers;

  let remoteToken = null;
  let socket = null;

  function setToken(token) {
    remoteToken = token;
  }

  function getToken() {
    return remoteToken;
  }

  function setLoginError(message) {
    document.getElementById('loginError').textContent = message || '';
  }

  async function attemptLogin() {
    const password = document.getElementById('passwordInput').value;
    const data = await auth.login(password);
    if (data.ok) {
      setToken(data.token);
      auth.persistToken(data.token);
      initRemote();
    } else {
      setLoginError(data.message || 'Incorrect password');
    }
  }

  function bindLoginEvents() {
    document.getElementById('btnLogin').addEventListener('click', attemptLogin);
    document.getElementById('passwordInput').addEventListener('keydown', (event) => {
      if (event.key === 'Enter') attemptLogin();
    });
  }

  function bindRemoteControls() {
    document.getElementById('btnStart').addEventListener('click', () => {
      socket.emit('nextQuestion');
    });
    document.getElementById('btnReveal').addEventListener('click', () => {
      socket.emit('revealNextOption');
      remoteState.incrementRevealStep();
    });
    document.getElementById('btnNext').addEventListener('click', () => {
      if (Date.now() < remoteState.state.preventNextQuestionUntil) return;
      socket.emit('nextQuestion');
      remoteState.setNextQuestionCooldown(500);
    });
    document.getElementById('btnOpen').addEventListener('click', () => {
      socket.emit('openAnswerWindow');
    });
    document.getElementById('btnClose').addEventListener('click', () => {
      socket.emit('closeAnswerWindow');
      remoteState.setNextQuestionCooldown(1200);
    });
  }

  function initRemote() {
    remoteState.showScreen('remote');
    remoteState.updateButtons();

    if (!socket) {
      socket = io();
      registerRemoteSocketHandlers({
        socket,
        auth,
        remoteState,
        getToken,
        setToken,
        setLoginError,
      });
      bindRemoteControls();
    }
  }

  function init() {
    bindLoginEvents();
    // Restore a previous remote session when a valid token exists in storage.
    const storedToken = auth.getStoredToken();
    if (storedToken) {
      setToken(storedToken);
      initRemote();
    } else {
      auth.clearToken();
      remoteState.showScreen('login');
    }
  }

  return { init };
})();
