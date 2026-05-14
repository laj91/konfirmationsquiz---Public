window.GuestAnalytics = (() => {
  const MAX_LATENCY_THRESHOLD_MS = 29000;

  function computeAnalytics(rounds) {
    const activeRounds = rounds.filter(
      (round) => !round.isTimeout && round.clientSentAt > 0 && round.serverReceivedAt > 0
    );
    const latencies = activeRounds
      .map((round) => round.serverReceivedAt - round.clientSentAt)
      .filter((latency) => latency >= 0 && latency < MAX_LATENCY_THRESHOLD_MS);
    const avgLatency = latencies.length > 0
      ? Math.round(latencies.reduce((sum, latency) => sum + latency, 0) / latencies.length)
      : null;

    const answeredRounds = rounds.filter((round) => !round.isTimeout);
    const successRate = answeredRounds.length > 0
      ? Math.round(rounds.filter((round) => round.isCorrect).length / answeredRounds.length * 100)
      : null;

    let bestStreak = 0;
    let tempStreak = 0;
    rounds.forEach((round) => {
      if (round.isCorrect) {
        tempStreak++;
        bestStreak = Math.max(bestStreak, tempStreak);
      } else {
        tempStreak = 0;
      }
    });

    return { avgLatency, successRate, bestStreak, currentStreak: tempStreak };
  }

  return { computeAnalytics };
})();
