window.GuestApp = (() => {
  const socket = io();
  const storage = window.GuestSessionStorage;
  const analytics = window.GuestAnalytics;
  const { registerGuestSocketHandlers } = window.GuestSocketHandlers;

  const state = {
    myName: '',
    myScore: 0,
    totalQuestions: 1,
    answerTimerIntervalId: null,
    currentQuestionNumber: 0,
    pendingClientSentAt: 0,
    pendingAnswerIndex: -1,
    answerResultTimeoutId: null,
  };

  function getElements() {
    return {
      joinError: document.getElementById('joinError'),
      waitingName: document.getElementById('waitingName'),
      waitingCount: document.getElementById('waitingCount'),
      connBadge: document.getElementById('conn-badge'),
      connDot: document.getElementById('connDot'),
      connLabel: document.getElementById('connLabel'),
      qInfo: document.getElementById('qInfo'),
      qTimer: document.getElementById('qTimer'),
      resultEmoji: document.getElementById('resultEmoji'),
      resultLabel: document.getElementById('resultLabel'),
      resultPoints: document.getElementById('resultPoints'),
      finalScore: document.getElementById('finalScore'),
      analyticsBar: document.getElementById('analyticsBar'),
      screenAnswer: document.getElementById('screen-answer'),
      nameInput: document.getElementById('nameInput'),
      gameCodeInput: document.getElementById('gameCodeInput'),
    };
  }

  function showErrorToast(message) {
    let toast = document.getElementById('_errToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = '_errToast';
      Object.assign(toast.style, {
        position: 'fixed',
        bottom: '1rem',
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(220,50,50,.92)',
        color: '#fff',
        padding: '.6rem 1.2rem',
        borderRadius: '.8rem',
        fontSize: '.9rem',
        zIndex: '9999',
        fontFamily: 'sans-serif',
        maxWidth: '90vw',
        textAlign: 'center',
      });
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.display = 'block';
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.style.display = 'none';
    }, 5000);
  }

  function safeEmit(event, data) {
    if (!socket.connected) {
      console.warn('safeEmit: socket not connected, skipping', event);
      return;
    }
    socket.emit(event, data);
  }

  function showScreen(name) {
    ['join', 'waiting', 'answer', 'result', 'leaderboard', 'final'].forEach((screen) => {
      document.getElementById('screen-' + screen).style.display = 'none';
    });
    const screenEl = document.getElementById('screen-' + name);
    screenEl.style.display = 'flex';
    screenEl.style.flexDirection = 'column';
  }

  function stopAnswerTimer() {
    if (!state.answerTimerIntervalId) return;
    clearInterval(state.answerTimerIntervalId);
    state.answerTimerIntervalId = null;
  }

  function startAnswerTimer(openedAt, durationMs) {
    stopAnswerTimer();

    const startedAt = Number(openedAt || Date.now());
    const duration = Number(durationMs || 30000);
    const { qTimer } = getElements();
    let lastRenderedTime = null;

    const update = () => {
      const elapsed = Date.now() - startedAt;
      const remainingMs = Math.max(0, duration - elapsed);
      const text = (remainingMs / 1000).toFixed(1) + 's';
      if (text !== lastRenderedTime) {
        qTimer.textContent = text;
        lastRenderedTime = text;
      }

      if (remainingMs <= 0) {
        stopAnswerTimer();
      }
    };

    update();
    state.answerTimerIntervalId = setInterval(update, 100);
  }

  function esc(value) {
    const div = document.createElement('div');
    div.textContent = String(value ?? '');
    return div.innerHTML;
  }

  function renderLb(leaderboard, containerId) {
    const medals = ['🥇', '🥈', '🥉'];
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    const fragment = document.createDocumentFragment();
    leaderboard.forEach((player, index) => {
      const row = document.createElement('div');
      row.className = 'lb-row' + (player.name === state.myName ? ' lb-you' : '');
      row.style.animationDelay = `${index * 0.07}s`;
      row.addEventListener('animationend', () => {
        row.style.willChange = 'auto';
      }, { once: true });
      row.innerHTML = `
        <span class="lb-rank">${medals[index] || (index + 1)}</span>
        <span class="lb-name">${esc(player.name)}${player.name === state.myName ? ' 👈' : ''}</span>
        <span class="lb-score">${player.score.toLocaleString('en-US')} (${player.correctCount || 0} correct)</span>`;
      fragment.appendChild(row);
    });
    container.appendChild(fragment);
  }

  function updateConnectionBadge(isConnected) {
    const { connDot, connLabel } = getElements();
    connDot.classList.toggle('disconnected', !isConnected);
    connLabel.textContent = isConnected ? 'Connected' : 'Disconnected...';
  }

  function resetAnswerButtons(answerCount) {
    const buttons = document.querySelectorAll('.answer-btn');
    buttons.forEach((button, index) => {
      button.disabled = false;
      button.removeAttribute('data-locked');
      button.classList.remove('selected', 'pending');
      button.style.display = index < answerCount ? 'flex' : 'none';
    });
  }

  function setJoinError(message) {
    getElements().joinError.textContent = message || '';
  }

  function setWaitingPlayerCount(count) {
    getElements().waitingCount.textContent = count;
  }

  function handleJoin() {
    const { joinError, nameInput, gameCodeInput } = getElements();
    const name = nameInput.value.trim();
    if (!name) {
      joinError.textContent = 'Enter your name first';
      return;
    }

    if (!socket.connected) {
      joinError.textContent = 'Connecting to the quiz server... please try again in a moment';
      socket.connect();
      return;
    }

    const gameCode = gameCodeInput.value.trim();
    state.myName = name;
    storage.updateSessionState({ playerName: name, joinedAt: Date.now(), rounds: [] });
    joinError.textContent = '';
    socket.emit('joinGame', { name, gameCode });
  }

  function bindDomEvents() {
    const { nameInput, gameCodeInput, screenAnswer } = getElements();
    document.getElementById('btnJoin').addEventListener('click', handleJoin);
    nameInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') handleJoin();
    });
    gameCodeInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') handleJoin();
    });

    screenAnswer.addEventListener('click', (event) => {
      const button = event.target.closest('.answer-btn');
      if (!button || button.disabled || button.hasAttribute('data-locked')) return;

      document.querySelectorAll('.answer-btn').forEach((answerButton) => {
        answerButton.setAttribute('data-locked', '');
      });

      const index = parseInt(button.dataset.index, 10);
      state.pendingClientSentAt = Date.now();
      state.pendingAnswerIndex = index;
      safeEmit('submitAnswer', { answerIndex: index });

      document.querySelectorAll('.answer-btn').forEach((answerButton) => {
        answerButton.disabled = true;
        answerButton.classList.remove('selected', 'pending');
      });
      button.classList.add('pending');

      clearTimeout(state.answerResultTimeoutId);
      state.answerResultTimeoutId = setTimeout(() => {
        const answerScreen = getElements().screenAnswer;
        if (answerScreen && answerScreen.style.display !== 'none') {
          showErrorToast('Answer sent - waiting for server confirmation...');
        }
      }, 5000);
    });
  }

  function bindGlobalErrorHandlers() {
    window.addEventListener('error', (event) => {
      console.error('[window.error]', event.message, event.filename, event.lineno);
      showErrorToast('An error occurred. Reload the page if the quiz freezes.');
    });
    window.addEventListener('unhandledrejection', (event) => {
      console.error('[unhandledRejection]', event.reason);
      showErrorToast('An error occurred. Reload the page if the quiz freezes.');
    });
  }

  function hydrateGuestSession() {
    const hydrated = storage.hydrateFromLocalStorage();
    if (hydrated && storage.SessionState.playerName) {
      getElements().nameInput.value = storage.SessionState.playerName;
    }
  }

  function init() {
    bindGlobalErrorHandlers();
    bindDomEvents();
    registerGuestSocketHandlers({
      socket,
      state,
      storage,
      analytics,
      showScreen,
      stopAnswerTimer,
      startAnswerTimer,
      renderLb,
      showErrorToast,
      updateConnectionBadge,
      resetAnswerButtons,
      setJoinError,
      setWaitingPlayerCount,
      getElements,
    });
    hydrateGuestSession();
  }

  return { init };
})();
