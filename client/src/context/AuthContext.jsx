import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { tokenStorage } from '../services/api.js';
import { authService } from '../services/authService.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => tokenStorage.get());
  const [loading, setLoading] = useState(Boolean(tokenStorage.get()));

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setToken(null);
    setUser(null);
  }, []);

  const syncUserTheme = useCallback((profile) => {
    const preferredTheme = profile?.preferences?.theme;
    if (preferredTheme && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('devdesk:theme-sync', { detail: preferredTheme }));
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const profile = await authService.getMe();
    setUser(profile);
    syncUserTheme(profile);
    return profile;
  }, [syncUserTheme]);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      if (!tokenStorage.get()) {
        setLoading(false);
        return;
      }

      try {
        const profile = await authService.getMe();
        if (active) {
          setUser(profile);
          syncUserTheme(profile);
        }
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    bootstrap();
    return () => {
      active = false;
    };
  }, [clearSession, syncUserTheme]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener('devdesk:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('devdesk:unauthorized', handleUnauthorized);
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const result = await authService.login(credentials);
    tokenStorage.set(result.token);
    setToken(result.token);
    setUser(result.user);
    syncUserTheme(result.user);
    return result.user;
  }, [syncUserTheme]);

  const register = useCallback(async (payload) => {
    const result = await authService.register(payload);
    tokenStorage.set(result.token);
    setToken(result.token);
    setUser(result.user);
    syncUserTheme(result.user);
    return result.user;
  }, [syncUserTheme]);

  const logout = useCallback(async () => {
    try {
      if (tokenStorage.get()) {
        await authService.logout();
      }
    } catch {
      // Stateless logout: clear client token regardless of network outcome
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
};
