import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  updateUserProfile
} from '../lib/api.js';

const AuthContext = createContext(null);
const THEME_STORAGE_KEY = 'voice-verse:ui-theme';

function applyHtmlTheme(mode) {
  const root = document.documentElement;
  if (mode === 'light') {
    root.classList.remove('dark');
  } else {
    root.classList.add('dark');
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uiTheme, setUiThemeState] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    applyHtmlTheme(uiTheme);
  }, [uiTheme]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetchCurrentUser();
      setUser(res.user || null);
      if (res.user?.themePreference) {
        setUiThemeState(res.user.themePreference);
        try { localStorage.setItem(THEME_STORAGE_KEY, res.user.themePreference); } catch {}
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (creds) => {
    const res = await loginUser(creds);
    setUser(res.user);
    if (res.user?.themePreference) {
      setUiThemeState(res.user.themePreference);
      try { localStorage.setItem(THEME_STORAGE_KEY, res.user.themePreference); } catch {}
    }
    return res;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await registerUser(payload);
    setUser(res.user);
    return res;
  }, []);

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
  }, []);

  const setUiTheme = useCallback(async (mode) => {
    const next = mode === 'light' ? 'light' : 'dark';
    setUiThemeState(next);
    try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch {}
    if (user) {
      try {
        const res = await updateUserProfile({ themePreference: next });
        setUser(res.user);
      } catch {
        // Keep local preference even if offline
      }
    }
  }, [user]);

  const toggleUiTheme = useCallback(() => {
    setUiTheme(uiTheme === 'dark' ? 'light' : 'dark');
  }, [uiTheme, setUiTheme]);

  const saveProfile = useCallback(async (patch) => {
    const res = await updateUserProfile(patch);
    setUser(res.user);
    return res;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin: user?.role === 'admin',
        uiTheme,
        setUiTheme,
        toggleUiTheme,
        login,
        register,
        logout,
        saveProfile,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
