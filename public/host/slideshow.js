window.HostSlideshow = (() => {
  function createSlideshowController() {
    const state = {
      images: [],
      index: 0,
      durationMs: 3000,
      timerId: null,
    };

    function getElements() {
      return {
        wrap: document.getElementById('cvSlideshowWrap'),
        image: document.getElementById('cvSlideshowImage'),
        caption: document.getElementById('cvSlideshowCaption'),
      };
    }

    function hide() {
      const { wrap, image, caption } = getElements();
      if (wrap) wrap.style.display = 'none';
      if (image) {
        image.removeAttribute('src');
        image.alt = '';
      }
      if (caption) caption.textContent = '';
    }

    function stopTimer() {
      if (!state.timerId) return;
      clearInterval(state.timerId);
      state.timerId = null;
    }

    function render() {
      const { wrap, image, caption } = getElements();
      if (!wrap || !image || !caption) return;
      if (state.images.length === 0) {
        hide();
        return;
      }

      const currentSrc = state.images[state.index];
      image.src = currentSrc;
      image.alt = `Slideshow billede ${state.index + 1}`;
      caption.textContent = `${state.index + 1} / ${state.images.length}`;
      wrap.style.display = 'block';
    }

    function next() {
      if (state.images.length <= 1) return;
      state.index = (state.index + 1) % state.images.length;
      render();
    }

    function startTimer() {
      stopTimer();
      if (state.images.length <= 1) return;
      state.timerId = setInterval(() => {
        next();
      }, state.durationMs);
    }

    function init(images, durationMs = 3000) {
      stopTimer();
      state.images = Array.isArray(images) ? images.filter(Boolean) : [];
      state.index = 0;
      state.durationMs = durationMs;

      if (state.images.length === 0) {
        hide();
        return;
      }

      render();
      startTimer();
    }

    function destroy() {
      stopTimer();
      state.images = [];
      state.index = 0;
      hide();
    }

    return {
      init,
      destroy,
      next,
    };
  }

  return { createSlideshowController };
})();
