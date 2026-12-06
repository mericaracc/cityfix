import { createContext, useContext, useEffect, useState } from 'react';
import * as api from '../api.js';

// Who is signed in, shared with every page (SPEC v7).
// `user` is { id, name, email, role, municipality } or null.
// `checking` is true while a saved token is being checked on page load,
// so route guards wait instead of sending a signed-in user to /login.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(api.getSessionToken()));

  useEffect(() => {
    // api.js calls this when the server refuses our token.
    api.whenSessionExpires(() => setUser(null));

    if (!api.getSessionToken()) return;
    api
      .getMe()
      .then((result) => setUser(result.user))
      // A 401 already cleared the token in api.js; on a network error we keep it and try again next load.
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  async function signIn(email, password) {
    const result = await api.login({ email, password });
    api.setSessionToken(result.token);
    setUser(result.user);
    return result.user;
  }

  async function register(account) {
    const result = await api.register(account);
    api.setSessionToken(result.token);
    setUser(result.user);
    return result.user;
  }

  async function signOut() {
    try {
      await api.logout();
    } catch {
      // Signing out locally is enough even if the server cannot be reached.
    }
    api.setSessionToken(null);
    setUser(null);
  }

  const value = { user, checking, signIn, register, signOut };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
