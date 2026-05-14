window.RemoteState = (() => {
  const PHASE_LABELS = {
    lobby: '🏠 Lobby - waiting for players',
    question: '❓ Question shown on screen',
    answerOpen: '⏱️ Answer window open',
    answer: '✅ Answer revealed',
    leaderboard: '📊 Scoreboard shown',
    final: '🏆 Game finished',
  };

  const state = {
    currentPhase: 'lobby',
    revealStep: 0,
    totalAnswers: 0,
    preventNextQuestionUntil: 0,
    unlockNextTimerId: null,
    lastQuestion: -99,
  };

  function showScreen(name) {
    document.getElementById('screen-login').style.display = name === 'login' ? 'flex' : 'none';
    document.getElementById('screen-remote').style.display = name === 'remote' ? 'flex' : 'none';
  }

  function updateButtons() {
    const btnStart = document.getElementById('btnStart');
    const btnReveal = document.getElementById('btnReveal');
    const btnOpen = document.getElementById('btnOpen');
    const btnClose = document.getElementById('btnClose');
    const btnNext = document.getElementById('btnNext');

    btnStart.style.display = 'none';
    btnReveal.style.display = 'none';
    btnOpen.style.display = 'none';
    btnClose.style.display = 'none';
    btnNext.style.display = 'none';

    // Only show controls relevant for the active game phase.
    if (state.currentPhase === 'lobby') {
      btnStart.style.display = 'block';
    } else if (state.currentPhase === 'question') {
      if (state.revealStep < state.totalAnswers) {
        btnReveal.style.display = 'block';
      } else {
        btnOpen.style.display = 'block';
      }
    } else if (state.currentPhase === 'answerOpen') {
      btnClose.style.display = 'block';
    } else if (state.currentPhase === 'answer' || state.currentPhase === 'leaderboard') {
      btnNext.style.display = 'block';
    }

    const nextBlocked = Date.now() < state.preventNextQuestionUntil;
    btnNext.disabled = nextBlocked;
    const nextActionLabel = state.currentPhase === 'answer'
      ? 'Show scoreboard 📊'
      : 'Next question ➡️';
    btnNext.textContent = nextBlocked ? 'Please wait a moment...' : nextActionLabel;
  }

  function setNextQuestionCooldown(ms) {
    state.preventNextQuestionUntil = Date.now() + ms;
    if (state.unlockNextTimerId) clearTimeout(state.unlockNextTimerId);
    state.unlockNextTimerId = setTimeout(() => {
      state.unlockNextTimerId = null;
      updateButtons();
    }, ms + 20);
    updateButtons();
  }

  function applyState({ phase, playerCount, currentQuestion, totalQuestions, answerCount }) {
    if (currentQuestion !== undefined && currentQuestion !== state.lastQuestion) {
      state.revealStep = 0;
      state.lastQuestion = currentQuestion;
    }
    if (answerCount !== undefined) state.totalAnswers = answerCount;

    state.currentPhase = phase;
    document.getElementById('statusPhase').textContent = PHASE_LABELS[phase] || phase;
    document.getElementById('statusPlayers').textContent = `${playerCount} player${playerCount === 1 ? '' : 's'}`;
    document.getElementById('statusQuestion').textContent =
      currentQuestion >= 0 && phase !== 'lobby'
        ? `Question ${currentQuestion + 1} / ${totalQuestions}`
        : '';
    updateButtons();
  }

  function incrementRevealStep() {
    state.revealStep += 1;
    updateButtons();
  }

  return {
    state,
    showScreen,
    updateButtons,
    setNextQuestionCooldown,
    applyState,
    incrementRevealStep,
  };
})();
