window.RemoteAuth = (() => {
  function getStoredToken() {
    const isAuthed = sessionStorage.getItem('remoteAuthed') === '1';
    const token = sessionStorage.getItem('remoteToken');
    return isAuthed && token ? token : null;
  }

  function persistToken(token) {
    sessionStorage.setItem('remoteAuthed', '1');
    sessionStorage.setItem('remoteToken', token);
  }

  function clearToken() {
    sessionStorage.removeItem('remoteAuthed');
    sessionStorage.removeItem('remoteToken');
  }

  async function login(password) {
    const response = await fetch('/api/host-auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    return response.json();
  }

  return {
    getStoredToken,
    persistToken,
    clearToken,
    login,
  };
})();
