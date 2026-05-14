window.HostApp = (() => {
  const socket = io();
  const { AppState, state } = window.HostState;
  const { createCycleViewController } = window.HostCycleView;
  const { createSlideshowController } = window.HostSlideshow;
  const { createHostMedia } = window.HostMedia;
  const { registerHostSocketHandlers } = window.HostSocketHandlers;

  const SHAPES = ['▲', '◆', '●', '■'];
  const LABELS = ['A', 'B', 'C', 'D'];
  const media = createHostMedia({ AppState });

  function esc(value) {
    const div = document.createElement('div');
    div.textContent = String(value ?? '');
    return div.innerHTML;
  }

  function buildLbFragment(lb) {
    const medals = ['🥇', '🥈', '🥉'];
    const frag = document.createDocumentFragment();
    lb.slice(0, 5).forEach((player, index) => {
      const row = document.createElement('div');
      row.className = 'lb-row';
      row.style.animationDelay = `${index * 0.08}s`;
      row.addEventListener('animationend', () => { row.style.willChange = 'auto'; }, { once: true });
      row.innerHTML = `
        <span class="lb-rank">${medals[index] || (index + 1)}</span>
        <span class="lb-name">${esc(player.name)}</span>
        <span class="lb-score">${player.score.toLocaleString('en-US')} (${player.correctCount || 0} correct)</span>`;
      frag.appendChild(row);
    });
    return frag;
  }

  const cycleViewController = createCycleViewController({ buildLbFragment, esc });
  const slideshowController = createSlideshowController();

  function showScreen(name) {
    ['lobby', 'question', 'leaderboard', 'final'].forEach((screen) => {
      const el = document.getElementById('screen-' + screen);
      el.style.display = 'none';
    });
    const target = document.getElementById('screen-' + name);
    target.style.display = 'flex';
    target.style.flexDirection = 'column';
  }

  function addChip(name) {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.textContent = name;
    document.getElementById('playerChips').appendChild(chip);
  }

  function setStageMeta(text) {
    document.getElementById('stageMeta').textContent = text;
  }

  function renderRoundSummary(topQuestionPoints) {
    const wrap = document.getElementById('correctPlayers');
    if (!topQuestionPoints || topQuestionPoints.length === 0) {
      wrap.style.display = 'none';
      wrap.innerHTML = '';
      return;
    }

    wrap.style.display = 'flex';
    wrap.innerHTML = '';

    const title = document.createElement('div');
    title.className = 'correct-players-title';
    title.textContent = '⭐ Top 3 points this round';
    wrap.appendChild(title);

    const topBlock = document.createElement('div');
    topBlock.className = 'round-summary-block';
    topQuestionPoints.slice(0, 3).forEach((player, index) => {
      const row = document.createElement('div');
      row.className = 'correct-player-row';
      const statusIcon = player.isCorrect ? '✅' : '❌';
      row.innerHTML = `
        <span class="correct-player-rank">#${index + 1}</span>
        <span class="correct-player-name">${esc(player.name)}</span>
        <span class="correct-player-score">${(player.awardedPoints || 0).toLocaleString('en-US')} pts ${statusIcon}</span>`;
      topBlock.appendChild(row);
    });
    wrap.appendChild(topBlock);
  }

  function revealNextOption() {
    const { revealStep, questionAnswers, questionAnswerImages } = AppState;
    if (revealStep >= questionAnswers.length) return;

    const index = revealStep;
    const card = document.getElementById(`answerCard-${index}`);
    if (card) {
      card.classList.remove('hidden');
    }

    const optionMedia = questionAnswerImages[index] || null;
    if (optionMedia) media.showQuestionMedia(optionMedia);

    const nextStep = revealStep + 1;
    AppState.update({ revealStep: nextStep });
    setStageMeta(`Answer ${nextStep} of ${questionAnswers.length} revealed`);

    if (nextStep >= questionAnswers.length) {
      document.getElementById('btnReveal').classList.add('hidden');
      document.getElementById('btnOpenAnswers').classList.remove('hidden');
      setStageMeta('All answers are revealed. Open the answer window for guests.');
    }
  }

  function showLeaderboard(revealData) {
    const resolvedRevealData = revealData || {
      leaderboard: [],
      topQuestionPoints: [],
      stats: [],
      correct: -1,
      correctPlayers: [],
      overallLeaders: {},
    };
    media.showQuestionMedia(null);
    cycleViewController.init(resolvedRevealData);
    showScreen('leaderboard');
    if (resolvedRevealData.playRevealAudioOnLeaderboard) {
      media.playQuestionAudio(resolvedRevealData.revealAudio || null);
    }
  }

  function emitHostJoin() {
    if (state.hostToken) socket.emit('hostJoin', { token: state.hostToken });
  }

  function initJoinUrl() {
    fetch('/api/url')
      .then((response) => response.json())
      .then(({ url }) => {
        document.getElementById('joinUrl').textContent = url;
        new QRCode(document.getElementById('qrcode'), {
          text: url,
          width: 160,
          height: 160,
          colorDark: '#000',
          colorLight: '#fff',
          correctLevel: QRCode.CorrectLevel.M,
        });
      })
      .catch(() => {
        const fallback = window.location.origin.replace(/:\d+/, '') + ':' + (window.location.port || 3000) + '/guest';
        document.getElementById('joinUrl').textContent = fallback;
      });
  }

  function bindHostControls() {
    document.getElementById('btnStart').addEventListener('click', () => {
      socket.emit('nextQuestion');
    });
    document.getElementById('btnReveal').addEventListener('click', () => {
      revealNextOption();
    });
    document.getElementById('btnOpenAnswers').addEventListener('click', () => {
      socket.emit('openAnswerWindow');
    });
    document.getElementById('btnCloseAnswers').addEventListener('click', () => {
      socket.emit('closeAnswerWindow');
    });
    document.getElementById('btnNext').addEventListener('click', () => {
      socket.emit('nextQuestion');
    });
    document.getElementById('btnNextFromLb').addEventListener('click', () => {
      socket.emit('nextQuestion');
    });
  }

  function showHostErrorBanner(message) {
    let banner = document.getElementById('_hostErrBanner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = '_hostErrBanner';
      Object.assign(banner.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100%',
        background: 'rgba(200,30,30,.93)',
        color: '#fff',
        padding: '.5rem 1rem',
        fontSize: '.85rem',
        zIndex: '9999',
        fontFamily: 'sans-serif',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      });
      const close = document.createElement('button');
      close.textContent = '✕';
      Object.assign(close.style, {
        background: 'none',
        border: 'none',
        color: '#fff',
        cursor: 'pointer',
        fontSize: '1rem',
      });
      close.onclick = () => { banner.style.display = 'none'; };
      banner.appendChild(document.createElement('span'));
      banner.appendChild(close);
      document.body.appendChild(banner);
    }
    banner.querySelector('span').textContent = '⚠ ' + message;
    banner.style.display = 'flex';
  }

  function bindHostLogin() {
    const loginScreen = document.getElementById('screen-host-login');
    const quizApp = document.getElementById('quiz-app');
    const waitingScreen = document.getElementById('screen-waiting');

    function unlockApp() {
      loginScreen.style.display = 'none';
      waitingScreen.style.display = 'flex';
      waitingScreen.style.flexDirection = 'column';
    }

    const storedHostToken = sessionStorage.getItem('hostToken');
    if (sessionStorage.getItem('hostAuthed') === '1' && storedHostToken) {
      state.hostToken = storedHostToken;
      emitHostJoin();
      unlockApp();
      return;
    }

    sessionStorage.removeItem('hostAuthed');
    sessionStorage.removeItem('hostToken');

    async function attemptLogin() {
      const password = document.getElementById('hostPasswordInput').value;
      const response = await fetch('/api/host-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (data.ok) {
        state.hostToken = data.token;
        sessionStorage.setItem('hostAuthed', '1');
        sessionStorage.setItem('hostToken', data.token);
        emitHostJoin();
        unlockApp();
      } else {
        document.getElementById('hostLoginError').textContent = data.message || 'Incorrect password';
      }
    }

    document.getElementById('btnHostLogin').addEventListener('click', attemptLogin);
    document.getElementById('hostPasswordInput').addEventListener('keydown', (event) => {
      if (event.key === 'Enter') attemptLogin();
    });
  }

  function init() {
    initJoinUrl();
    bindHostControls();
    registerHostSocketHandlers({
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
    });
    bindHostLogin();
  }

  return { init };
})();