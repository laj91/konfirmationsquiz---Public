window.HostState = (() => {
  const AppState = {
    currentAnswerCount: 0,
    totalPlayers: 0,
    currentPhase: 'lobby',
    correctIndex: -1,
    currentAudio: null,
    revealStep: 0,
    questionAnswers: [],
    questionAnswerImages: [],
    answerTimerIntervalId: null,

    update(patch) {
      Object.assign(this, patch);
    },

    reset() {
      this.update({
        currentAnswerCount: 0,
        correctIndex: -1,
        revealStep: 0,
        questionAnswers: [],
        questionAnswerImages: [],
      });
    },
  };

  const state = {
    storedRevealData: null,
    hostToken: null,
  };

  return {
    AppState,
    state,
  };
})();