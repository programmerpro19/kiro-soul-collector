/**
 * Theme Persistence Hook
 * Manages theme state with localStorage persistence
 */

import { useState, useEffect } from 'react';
import { ThemeType } from '../styles/themes';

/**
 * Local storage key for theme persistence
 */
const THEME_STORAGE_KEY = 'soul-collector-theme';

/**
 * Theme persistence hook interface
 */
interface UseThemePersistenceReturn {
  theme: ThemeType;
  setTheme: (theme: ThemeType) => void;
}

/**
 * Hook for theme persistence with localStorage
 * Automatically saves and restores theme selection across sessions
 */
export const useThemePersistence = (
  defaultTheme: ThemeType = 'retro-green'
): UseThemePersistenceReturn => {
  /**
   * Initialize theme from localStorage or use default
   */
  const [theme, setThemeState] = useState<ThemeType>(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      
      // Validate saved theme is a valid ThemeType
      if (savedTheme === 'retro-green' || savedTheme === 'kiro-purple-ghost') {
        return savedTheme;
      }
      
      return defaultTheme;
    } catch (error) {
      console.warn('Failed to load theme from localStorage:', error);
      return defaultTheme;
    }
  });

  /**
   * Set theme and persist to localStorage
   */
  const setTheme = (newTheme: ThemeType) => {
    try {
      setThemeState(newTheme);
      localStorage.setItem(THEME_STORAGE_KEY, newTheme);
    } catch (error) {
      console.warn('Failed to save theme to localStorage:', error);
      // Still update state even if localStorage fails
      setThemeState(newTheme);
    }
  };

  /**
   * Listen for storage changes from other tabs/windows
   */
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY && event.newValue) {
        const newTheme = event.newValue as ThemeType;
        
        // Validate the new theme value
        if (newTheme === 'retro-green' || newTheme === 'kiro-purple-ghost') {
          setThemeState(newTheme);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  return {
    theme,
    setTheme,
  };
};

/**
 * Utility function to get current theme from localStorage
 */
export const getCurrentTheme = (): ThemeType => {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    
    if (savedTheme === 'retro-green' || savedTheme === 'kiro-purple-ghost') {
      return savedTheme;
    }
    
    return 'retro-green';
  } catch (error) {
    console.warn('Failed to get current theme from localStorage:', error);
    return 'retro-green';
  }
};

/**
 * Utility function to clear theme from localStorage
 */
export const clearTheme = (): void => {
  try {
    localStorage.removeItem(THEME_STORAGE_KEY);
  } catch (error) {
    console.warn('Failed to clear theme from localStorage:', error);
  }
};