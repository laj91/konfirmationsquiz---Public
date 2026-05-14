window.GuestSessionStorage = (() => {
  const SESSION_KEY = 'quiz_session_v1';
  const SESSION_MAX_AGE_MS = 24 * 3600 * 1000;

  const SessionState = {
    playerName: '',
    playerId: '',
    joinedAt: 0,
    rounds: [],
  };

  function persistToLocalStorage() {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(SessionState));
    } catch (error) {
      console.warn('[SessionState] Could not persist to localStorage:', error);
    }
  }

  function updateSessionState(patch) {
    Object.assign(SessionState, patch);
    persistToLocalStorage();
  }

  function hydrateFromLocalStorage() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return false;

      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.playerName !== 'string' || !parsed.playerName || !Array.isArray(parsed.rounds) || typeof parsed.joinedAt !== 'number') {
        return false;
      }

      if (Date.now() - parsed.joinedAt > SESSION_MAX_AGE_MS) {
        localStorage.removeItem(SESSION_KEY);
        return false;
      }

      if (parsed.rounds.length > 50) return false;

      Object.assign(SessionState, {
        playerName: parsed.playerName,
        playerId: parsed.playerId || '',
        joinedAt: parsed.joinedAt,
        rounds: parsed.rounds,
      });
      return true;
    } catch (_error) {
      localStorage.removeItem(SESSION_KEY);
      return false;
    }
  }

  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (_error) {
      // ignore localStorage cleanup errors
    }
  }

  return {
    SessionState,
    updateSessionState,
    hydrateFromLocalStorage,
    clearSession,
  };
})();
