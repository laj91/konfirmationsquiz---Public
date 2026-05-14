window.HostMedia = (() => {
  const VIDEO_FILE_REGEX = /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i;

  function createHostMedia({ AppState }) {
    function stopCurrentAudio() {
      if (!AppState.currentAudio) return;
      AppState.currentAudio.pause();
      AppState.currentAudio.currentTime = 0;
      AppState.currentAudio.src = '';
      AppState.update({ currentAudio: null });
    }

    function playQuestionAudio(src) {
      stopCurrentAudio();
      if (!src) return;

      const audio = new Audio(src);
      AppState.update({ currentAudio: audio });
      audio.play().catch((error) => {
        console.warn('Could not autoplay audio clip:', error);
      });
    }

    function isVideoSource(src) {
      return typeof src === 'string' && VIDEO_FILE_REGEX.test(src);
    }

    function stopQuestionVideo() {
      const video = document.getElementById('qVideo');
      video.pause();
      video.removeAttribute('src');
      video.load();
    }

    function showQuestionMedia(src) {
      const wrap = document.getElementById('qImageWrap');
      const img = document.getElementById('qImage');
      const video = document.getElementById('qVideo');

      if (!src) {
        stopQuestionVideo();
        img.style.display = 'none';
        video.style.display = 'none';
        wrap.style.display = 'none';
        return;
      }

      if (isVideoSource(src)) {
        img.style.display = 'none';
        video.style.display = 'block';
        stopQuestionVideo();
        video.muted = false;
        video.volume = 1;
        video.controls = true;
        video.autoplay = true;
        video.loop = true;
        video.src = src;
        wrap.style.display = 'flex';
        video.play().catch((error) => {
          console.warn('Could not autoplay video with audio:', error);
        });
        return;
      }

      stopQuestionVideo();
      video.style.display = 'none';
      img.style.display = 'block';
      img.src = src;
      wrap.style.display = 'flex';
    }

    function stopAnswerTimer() {
      if (!AppState.answerTimerIntervalId) return;
      clearInterval(AppState.answerTimerIntervalId);
      AppState.update({ answerTimerIntervalId: null });
    }

    function startAnswerTimer(openedAt, durationMs) {
      stopAnswerTimer();

      const timerEl = document.getElementById('answerTimer');
      const startedAt = Number(openedAt || Date.now());
      const duration = Number(durationMs || 30000);
      let lastRenderedTime = null;

      const update = () => {
        const elapsed = Date.now() - startedAt;
        const remainingMs = Math.max(0, duration - elapsed);
        const text = (remainingMs / 1000).toFixed(1) + 's';
        if (text !== lastRenderedTime) {
          timerEl.textContent = text;
          lastRenderedTime = text;
        }

        if (remainingMs <= 0) {
          stopAnswerTimer();
        }
      };

      update();
      AppState.update({ answerTimerIntervalId: setInterval(update, 100) });
    }

    return {
      stopCurrentAudio,
      playQuestionAudio,
      isVideoSource,
      showQuestionMedia,
      stopAnswerTimer,
      startAnswerTimer,
    };
  }

  return { createHostMedia };
})();