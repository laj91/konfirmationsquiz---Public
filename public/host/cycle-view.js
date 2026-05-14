window.HostCycleView = (() => {
  function createCycleViewController({ buildLbFragment, esc }) {
    function clearContainers() {
      const list = document.getElementById('lbList');
      const roundList = document.getElementById('cv-round-list');
      const statsGrid = document.getElementById('cv-stats-grid');
      const achievements = document.getElementById('cv-achievements-content');
      if (list) list.innerHTML = '';
      if (roundList) roundList.innerHTML = '';
      if (statsGrid) statsGrid.innerHTML = '';
      if (achievements) achievements.innerHTML = '';
    }

    return {
      _data: null,

      init(revealData) {
        this._data = revealData;
        this._render();
      },

      destroy() {
        this._data = null;
        clearContainers();
      },

      _render() {
        const titleEl = document.getElementById('cvTitle');
        if (titleEl) titleEl.textContent = '📊 Scoreboard';

        this._renderGlobalLeaderboard();
        this._renderLastRound();
        this._renderAchievements();
      },

      _renderGlobalLeaderboard() {
        const list = document.getElementById('lbList');
        if (!list || !this._data) return;
        list.innerHTML = '';
        list.appendChild(buildLbFragment(this._data.leaderboard || []));
      },

      _renderLastRound() {
        const list = document.getElementById('cv-round-list');
        const grid = document.getElementById('cv-stats-grid');
        if (!list || !this._data) return;

        list.innerHTML = '';
        const top = this._data.topQuestionPoints || [];
        const frag = document.createDocumentFragment();
        top.slice(0, 5).forEach((player, index) => {
          const row = document.createElement('div');
          row.className = 'lb-row';
          row.style.animationDelay = `${index * 0.07}s`;
          row.innerHTML = `
            <span class="lb-rank">${index + 1}</span>
            <span class="lb-name">${esc(player.name)}</span>
            <span class="lb-score">${(player.awardedPoints || 0).toLocaleString('da')} p ${player.isCorrect ? '✅' : '❌'}</span>`;
          frag.appendChild(row);
        });
        list.appendChild(frag);

        if (grid) {
          grid.innerHTML = '';
          const stats = this._data.stats || [];
          const labels = ['A', 'B', 'C', 'D'];
          const correct = this._data.correct;
          stats.forEach((count, index) => {
            const card = document.createElement('div');
            card.className = 'cv-stat-card';
            card.innerHTML = `<div class="cv-stat-val">${count}</div><div class="cv-stat-label">${labels[index]}${index === correct ? ' ✅' : ''}</div>`;
            grid.appendChild(card);
          });
        }
      },

      _renderAchievements() {
        const cont = document.getElementById('cv-achievements-content');
        if (!cont || !this._data) return;
        cont.innerHTML = '';
        const leaders = this._data.overallLeaders;
        if (!leaders) return;

        const split = document.createElement('div');
        split.className = 'cv-achievements-split';

        const mainCol = document.createElement('div');
        mainCol.className = 'cv-achievements-main';

        const rightCol = document.createElement('div');
        rightCol.className = 'cv-achievements-correct';

        const frag = document.createDocumentFragment();
        const addRow = (icon, label, names, count) => {
          if (!names || names.length === 0) return;
          const row = document.createElement('div');
          row.className = 'lb-row';
          row.innerHTML = `
            <span class="lb-rank">${icon}</span>
            <span class="lb-name">${esc(label)}</span>
            <span class="lb-score">${names.map(esc).join(', ')} (${count})</span>`;
          frag.appendChild(row);
        };

        addRow('🎯', 'Most correct', leaders.mostCorrect?.names, leaders.mostCorrect?.count);
        addRow('💥', 'Most incorrect', leaders.mostWrong?.names, leaders.mostWrong?.count);
        mainCol.appendChild(frag);

        const correctPlayers = (this._data.correctPlayers || []).slice(0, 3);
        if (correctPlayers.length > 0) {
          const header = document.createElement('div');
          header.className = 'leaderboard-panel-title cv-achievements-right-title';
          header.textContent = '✅ Correct answers this round';
          rightCol.appendChild(header);

          correctPlayers.forEach((player) => {
            const row = document.createElement('div');
            row.className = 'lb-row';
            row.innerHTML = `
              <span class="lb-rank">#${player.rank}</span>
              <span class="lb-name">${esc(player.name)}</span>
              <span class="lb-score">${player.score.toLocaleString('en-US')} pts</span>`;
            rightCol.appendChild(row);
          });
        }

        split.appendChild(mainCol);
        split.appendChild(rightCol);
        cont.appendChild(split);
      },
    };
  }

  return { createCycleViewController };
})();