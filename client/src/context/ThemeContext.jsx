import { createContext, useCallback, useContext, useEffect } from 'react';

const ThemeContext = createContext(null);

/**
 * Standardized Pure White Enterprise Light Theme provider.
 * Preserves the ThemeContext API so existing consumers remain compatible.
 */
export const ThemeProvider = ({ children }) => {
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    try {
      window.localStorage.setItem('devdesk_theme', 'light');
    } catch {
      // Ignore storage failures
    }
  }, []);

  const noop = useCallback(() => {}, []);

  return (
    <ThemeContext.Provider
      value={{
        theme: 'light',
        resolvedTheme: 'light',
        isDark: false,
        toggleTheme: noop,
        setTheme: noop,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside a ThemeProvider.');
  }
  return ctx;
};
