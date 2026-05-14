function createLeaderboardHelpers(gameState) {
  function getLeaderboard() {
    return Object.entries(gameState.players)
      .map(([, p]) => ({
        name: p.name,
        score: p.score,
        correctCount: p.correctCount || 0,
        wrongCount: p.wrongCount || 0,
        totalAnswered: p.totalAnswered || 0,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }

  function getFullLeaderboardWithIds() {
    return Object.entries(gameState.players)
      .map(([id, p]) => ({
        id,
        name: p.name,
        score: p.score,
        correctCount: p.correctCount || 0,
        wrongCount: p.wrongCount || 0,
        totalAnswered: p.totalAnswered || 0,
      }))
      .sort((a, b) => b.score - a.score);
  }

  function getOverallLeaders() {
    const players = Object.values(gameState.players);
    if (players.length === 0) {
      return {
        mostCorrect: { names: [], count: 0 },
        mostWrong: { names: [], count: 0 },
      };
    }

    let maxCorrect = 0;
    let maxWrong = 0;
    players.forEach((p) => {
      maxCorrect = Math.max(maxCorrect, p.correctCount || 0);
      maxWrong = Math.max(maxWrong, p.wrongCount || 0);
    });

    return {
      mostCorrect: {
        names: maxCorrect > 0
          ? players.filter((p) => (p.correctCount || 0) === maxCorrect).map((p) => p.name)
          : [],
        count: maxCorrect,
      },
      mostWrong: {
        names: maxWrong > 0
          ? players.filter((p) => (p.wrongCount || 0) === maxWrong).map((p) => p.name)
          : [],
        count: maxWrong,
      },
    };
  }

  function getTopQuestionPoints(questionIndex) {
    return Object.values(gameState.players)
      .map((p) => {
        const round = p.answersByQuestion?.[questionIndex] || null;
        return {
          name: p.name,
          awardedPoints: round?.awardedPoints || 0,
          isCorrect: !!round?.isCorrect,
          isTimeout: !!round?.isTimeout,
        };
      })
      .sort((a, b) => b.awardedPoints - a.awardedPoints)
      .slice(0, 5);
  }

  function getLiveTopQuestionPoints(questionIndex) {
    return Object.values(gameState.players)
      .map((p) => {
        const round = p.answersByQuestion?.[questionIndex] || null;
        return {
          name: p.name,
          awardedPoints: round?.awardedPoints || 0,
          isCorrect: !!round?.isCorrect,
          isTimeout: !!round?.isTimeout,
          serverReceivedAt: round?.serverReceivedAt || Number.MAX_SAFE_INTEGER,
        };
      })
      .filter((p) => p.serverReceivedAt !== Number.MAX_SAFE_INTEGER)
      .sort((a, b) => {
        if (b.awardedPoints !== a.awardedPoints) return b.awardedPoints - a.awardedPoints;
        return a.serverReceivedAt - b.serverReceivedAt;
      })
      .slice(0, 5)
      .map(({ serverReceivedAt, ...p }) => p);
  }

  return {
    getLeaderboard,
    getFullLeaderboardWithIds,
    getOverallLeaders,
    getTopQuestionPoints,
    getLiveTopQuestionPoints,
  };
}

module.exports = { createLeaderboardHelpers };