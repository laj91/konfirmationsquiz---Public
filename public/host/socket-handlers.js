window.HostSocketHandlers = (() => {
  function registerHostSocketHandlers(context) {
    const {
      socket,
      AppState,
      state,
      media,
      cycleViewController,
      slideshowController,
      SHAPES,
      LABELS,
      emitHostJoin,
      showScreen,
      addChip,
      setStageMeta,
      renderRoundSummary,
      revealNextOption,
      showLeaderboard,
      esc,
      buildLbFragment,
      showHostErrorBanner,
    } = context;

    socket.on('connect', () => {
      if (state.hostToken) emitHostJoin();
    });

    socket.on('joinError', () => {
      sessionStorage.removeItem('hostAuthed');
      sessionStorage.removeItem('hostToken');
      state.hostToken = null;
      document.getElementById('quiz-app').style.display = 'none';
      document.getElementById('screen-waiting').style.display = 'none';
      document.getElementById('screen-host-login').style.display = 'flex';
      document.getElementById('hostLoginError').textContent = 'Session expired - log in again';
    });

    socket.on('gameState', ({ phase, players }) => {
      AppState.update({ currentPhase: phase, totalPlayers: players.length });
      if (phase === 'lobby') showScreen('lobby');
    });

    socket.on('showLeaderboard', (revealData) => {
      AppState.update({ currentPhase: 'leaderboard' });
      document.getElementById('btnNextFromLb').textContent = 'Next question ➡️';
      const resolvedRevealData = revealData
        ? { ...(state.storedRevealData || {}), ...revealData }
        : state.storedRevealData;
      showLeaderboard(resolvedRevealData);
      slideshowController.init(resolvedRevealData?.slideshowImages || [], 6000);
    });

    socket.on('playerJoined', ({ name, total }) => {
      AppState.update({ totalPlayers: total });
      document.getElementById('playerCount').textContent = total;
      addChip(name);
    });

    socket.on('playerLeft', ({ total }) => {
      AppState.update({ totalPlayers: total });
      document.getElementById('playerCount').textContent = total;
    });

    socket.on('playerCount', (count) => {
      AppState.update({ totalPlayers: count });
      document.getElementById('playerCount').textContent = count;
    });

    socket.on('newQuestion', (data) => {
      cycleViewController.destroy();
      slideshowController.destroy();
      AppState.update({
        currentPhase: 'question',
        correctIndex: data.correct,
        currentAnswerCount: 0,
        revealStep: 0,
        questionAnswers: data.answers || [],
        questionAnswerImages: data.answerImages || [],
      });
      media.stopAnswerTimer();
      document.getElementById('answerTimer').textContent = '30.0s';

      media.stopCurrentAudio();

      document.getElementById('qNumber').textContent = `Question ${data.questionNumber} / ${data.totalQuestions}`;
      document.getElementById('qText').textContent = data.question;
      document.getElementById('answerProgress').textContent = 'Answer window closed';
      setStageMeta('Press to reveal the first answer option');
      renderRoundSummary([]);
      media.showQuestionMedia(data.questionImage || null);

      const grid = document.getElementById('answersGrid');
      grid.innerHTML = '';
      const cardFrag = document.createDocumentFragment();
      AppState.questionAnswers.forEach((answer, index) => {
        const card = document.createElement('div');
        card.className = `answer-card ${LABELS[index]} hidden`;
        card.id = `answerCard-${index}`;
        card.style.position = 'relative';
        card.innerHTML = `<span class="shape">${SHAPES[index]}</span><span>${answer}</span>`;
        cardFrag.appendChild(card);
      });
      grid.appendChild(cardFrag);

      document.getElementById('btnReveal').classList.remove('hidden');
      document.getElementById('btnOpenAnswers').classList.add('hidden');
      document.getElementById('btnCloseAnswers').classList.add('hidden');
      document.getElementById('btnNext').textContent = 'Show scoreboard 📊';
      document.getElementById('btnNext').classList.add('hidden');

      showScreen('question');
    });

    socket.on('answerProgress', ({ answered, total, topQuestionPoints }) => {
      AppState.update({ currentAnswerCount: answered, totalPlayers: total });
      document.getElementById('answerProgress').textContent = `${answered} / ${total} answers`;
      renderRoundSummary(topQuestionPoints || []);
    });

    socket.on('answerWindowState', ({ isOpen, answered, total, openedAt, durationMs }) => {
      if (isOpen) {
        document.getElementById('answerProgress').textContent = `${answered} / ${total} answers`;
        setStageMeta('Answer window is open');
        document.getElementById('btnCloseAnswers').classList.remove('hidden');
        document.getElementById('btnOpenAnswers').classList.add('hidden');
        media.startAnswerTimer(openedAt, durationMs);
      }
    });

    socket.on('revealNextOption', () => {
      revealNextOption();
    });

    socket.on('answersRevealed', ({ questionIndex, questionId, slideshowImages, correct, stats, revealImage, revealAudio, topQuestionPoints, leaderboard, correctPlayers, overallLeaders }) => {
      media.stopCurrentAudio();
      media.stopAnswerTimer();
      document.getElementById('answerTimer').textContent = '0.0s';
      const playRevealAudioOnLeaderboard = media.isVideoSource(revealImage);

      requestAnimationFrame(() => {
        const cards = document.querySelectorAll('.answer-card');
        cards.forEach((card, index) => {
          if (index === correct) card.classList.add('revealed-correct');
          else card.classList.add('revealed-wrong');

          const bar = document.createElement('div');
          bar.className = 'bar-wrap';
          bar.textContent = stats[index] + ' answers';
          card.appendChild(bar);
        });
      });

      if (revealImage) {
        media.showQuestionMedia(revealImage);
      }

      if (!playRevealAudioOnLeaderboard) {
        media.playQuestionAudio(revealAudio);
      }
      renderRoundSummary(topQuestionPoints || []);
      setStageMeta('Showing the correct answer now');
      document.getElementById('answerProgress').textContent = 'Answer window is closed';

      state.storedRevealData = {
        questionIndex,
        questionId,
        revealAudio,
        playRevealAudioOnLeaderboard,
        slideshowImages: slideshowImages || [],
        leaderboard: leaderboard || [],
        topQuestionPoints: topQuestionPoints || [],
        stats: stats || [],
        correct,
        correctPlayers: correctPlayers || [],
        overallLeaders: overallLeaders || {},
      };

      document.getElementById('btnReveal').classList.add('hidden');
      document.getElementById('btnOpenAnswers').classList.add('hidden');
      document.getElementById('btnCloseAnswers').classList.add('hidden');
      document.getElementById('btnNext').textContent = 'Show scoreboard 📊';
      document.getElementById('btnNext').classList.remove('hidden');
    });

    socket.on('gameFinal', ({ leaderboard }) => {
      slideshowController.destroy();
      media.stopCurrentAudio();
      media.stopAnswerTimer();

      if (leaderboard.length > 0) {
        const winner = leaderboard[0];
        document.getElementById('winnerCard').innerHTML = `
          <div class="winner-label">🏆 Winner</div>
          <div class="winner-name">${esc(winner.name)}</div>
          <div class="winner-score">${winner.score.toLocaleString('en-US')} points · ${winner.totalAnswered || 0} answers · ${winner.correctCount || 0} correct</div>`;
      }

      const list = document.getElementById('finalLbList');
      list.innerHTML = '';
      const medals = ['🥇', '🥈', '🥉'];
      const frag = document.createDocumentFragment();
      leaderboard.slice(0, 10).forEach((player, index) => {
        const row = document.createElement('div');
        row.className = 'lb-row';
        row.style.animationDelay = `${index * 0.08}s`;
        row.addEventListener('animationend', () => { row.style.willChange = 'auto'; }, { once: true });
        row.innerHTML = `
          <span class="lb-rank">${medals[index] || (index + 1)}</span>
          <span class="lb-name">${esc(player.name)}</span>
          <span class="lb-score">${player.score.toLocaleString('en-US')} · ${player.totalAnswered || 0} answers · ${player.correctCount || 0} correct</span>`;
        frag.appendChild(row);
      });
      list.appendChild(frag);
      showScreen('final');
    });

    socket.on('remoteConnected', () => {
      document.getElementById('screen-waiting').style.display = 'none';
      document.getElementById('quiz-app').style.display = 'block';
    });

    socket.on('remoteDisconnected', () => {
      if (AppState.currentPhase === 'lobby') {
        document.getElementById('quiz-app').style.display = 'none';
        const waitingScreen = document.getElementById('screen-waiting');
        waitingScreen.style.display = 'flex';
        waitingScreen.style.flexDirection = 'column';
      }
    });

    window.addEventListener('error', (event) => {
      console.error('[host window.error]', event.message, event.filename, event.lineno);
      showHostErrorBanner('Host panel JS error: ' + event.message);
    });
    window.addEventListener('unhandledrejection', (event) => {
      console.error('[host unhandledRejection]', event.reason);
      showHostErrorBanner('Unexpected error: ' + (event.reason?.message || event.reason));
    });
  }

  return { registerHostSocketHandlers };
})();