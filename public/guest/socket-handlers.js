window.GuestSocketHandlers = (() => {
  function registerGuestSocketHandlers(context) {
    const {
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
    } = context;

    socket.on('joinError', ({ message }) => {
      setJoinError(message);
    });

    socket.on('joinedGame', ({ name }) => {
      storage.updateSessionState({ playerId: socket.id });
      const { waitingName, connBadge } = getElements();
      waitingName.textContent = '👋 Hej, ' + name + '!';
      connBadge.classList.remove('hidden');
      showScreen('waiting');
    });

    socket.on('playerCount', (count) => {
      setWaitingPlayerCount(count);
    });

    socket.on('newQuestion', ({ questionNumber, totalQuestions, answerCount }) => {
      state.totalQuestions = totalQuestions;
      state.currentQuestionNumber = questionNumber;
      const { qInfo, qTimer } = getElements();
      qInfo.textContent = `Question ${questionNumber} / ${totalQuestions}`;
      resetAnswerButtons(answerCount);
      qTimer.textContent = '30.0s';
      stopAnswerTimer();
      showScreen('answer');
    });

    socket.on('answerWindowState', ({ isOpen, openedAt, durationMs }) => {
      if (!isOpen) return;
      startAnswerTimer(openedAt, durationMs);
    });

    socket.on('answerResult', ({ correct, points, basePoints, speedBonus, serverReceivedAt }) => {
      clearTimeout(state.answerResultTimeoutId);
      try {
        if (state.pendingAnswerIndex >= 0) {
          storage.updateSessionState({
            rounds: [...storage.SessionState.rounds, {
              questionIndex: state.currentQuestionNumber - 1,
              answerIndex: state.pendingAnswerIndex,
              isCorrect: correct,
              clientSentAt: state.pendingClientSentAt,
              serverReceivedAt: serverReceivedAt || 0,
              basePoints: basePoints || 0,
              speedBonus: speedBonus || 0,
              awardedPoints: Number.isFinite(points) ? points : 0,
              isTimeout: false,
            }],
          });
          state.pendingClientSentAt = 0;
          state.pendingAnswerIndex = -1;
        }

        const safePoints = Number.isFinite(points) ? points : 0;
        state.myScore += safePoints;
        const { resultEmoji, resultLabel, resultPoints } = getElements();
        resultEmoji.textContent = correct ? '✅' : '❌';
        resultLabel.textContent = correct ? 'Correct! 🎉' : 'Incorrect...';
        resultPoints.textContent = correct
          ? `+${safePoints.toLocaleString('en-US')} points (${(basePoints || 0).toLocaleString('en-US')} + ${(speedBonus || 0).toLocaleString('en-US')} speed bonus)`
          : '0 points this round';
        stopAnswerTimer();
        showScreen('result');
      } catch (error) {
        console.error('[answerResult] Render error:', error);
        showErrorToast('Your answer was recorded, but a display error occurred.');
        stopAnswerTimer();
        showScreen('result');
      }
    });

    socket.on('answersRevealed', ({ leaderboard }) => {
      stopAnswerTimer();
      const { qTimer } = getElements();
      qTimer.textContent = '0.0s';
      renderLb(leaderboard, 'lbRows');
      // Keep the result screen visible briefly so the last responder can read it.
      const alreadyOnResult = document.getElementById('screen-result').style.display !== 'none';
      setTimeout(() => showScreen('leaderboard'), alreadyOnResult ? 1200 : 0);
    });

    socket.on('gameFinal', ({ leaderboard }) => {
      stopAnswerTimer();
      const me = leaderboard.find((player) => player.name === state.myName);
      const finalPoints = me ? me.score : state.myScore;
      const answered = me ? (me.totalAnswered || 0) : 0;
      const correct = me ? (me.correctCount || 0) : 0;
      const { finalScore, analyticsBar } = getElements();
      finalScore.textContent = `${finalPoints.toLocaleString('en-US')} points · ${answered} answers · ${correct} correct`;
      renderLb(leaderboard, 'finalLbRows');

      const analyticsData = analytics.computeAnalytics(storage.SessionState.rounds);
      analyticsBar.innerHTML = '';
      if (analyticsData.successRate !== null) {
        analyticsBar.innerHTML += `<div class="analytics-chip">Success rate <span class="val">${analyticsData.successRate}%</span></div>`;
      }
      if (analyticsData.avgLatency !== null) {
        analyticsBar.innerHTML += `<div class="analytics-chip">Reaction time <span class="val">${analyticsData.avgLatency}ms</span></div>`;
      }
      if (analyticsData.bestStreak > 0) {
        analyticsBar.innerHTML += `<div class="analytics-chip">Best streak <span class="val">${analyticsData.bestStreak} in a row</span></div>`;
      }

      storage.clearSession();
      showScreen('final');
    });

    socket.on('connect', () => {
      updateConnectionBadge(true);
    });

    socket.on('disconnect', () => {
      updateConnectionBadge(false);
    });
  }

  return { registerGuestSocketHandlers };
})();
