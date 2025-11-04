/**
 * Theme Provider Component
 * Manages theme state and provides CRT effects across the application
 */

import React, { createContext, ReactNode, useContext, useEffect } from 'react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { useThemePersistence } from '../../hooks/useThemePersistence';
import { applyResponsivePropertiesToDOM } from '../../styles/responsive';
import {
  applyThemeToDOM,
  ThemeConfig,
  themeConfigs,
  ThemeType,
} from '../../styles/themes';

/**
 * Theme Context Interface
 */
interface ThemeContextValue {
  currentTheme: ThemeType;
  setTheme: (theme: ThemeType) => void;
  themeConfig: ThemeConfig;
  toggleTheme: () => void;
}

/**
 * Theme Context
 */
const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

/**
 * Theme Provider Props
 */
interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: ThemeType;
}

/**
 * Theme Provider Component
 * Provides theme state management and applies CRT effects
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  defaultTheme = 'retro-green',
}) => {
  const { theme, setTheme } = useThemePersistence(defaultTheme);
  const themeConfig = themeConfigs[theme];

  /**
   * Apply theme to DOM on theme change
   */
  useEffect(() => {
    applyThemeToDOM(themeConfig);
  }, [themeConfig]);

  /**
   * Apply initial theme and CRT screen class on mount
   */
  useEffect(() => {
    // Apply theme to DOM
    applyThemeToDOM(themeConfig);

    // Apply responsive properties to DOM
    applyResponsivePropertiesToDOM();

    // Add CRT screen class to body
    document.body.classList.add('crt-screen');

    // Add scanlines class to root element
    const rootElement = document.getElementById('root');
    if (rootElement) {
      rootElement.classList.add('crt-scanlines');
    }

    // Cleanup on unmount
    return () => {
      document.body.classList.remove('crt-screen');
      if (rootElement) {
        rootElement.classList.remove('crt-scanlines');
      }
    };
  }, []);

  /**
   * Toggle between themes
   */
  const toggleTheme = () => {
    const newTheme: ThemeType =
      theme === 'retro-green' ? 'kiro-purple-ghost' : 'retro-green';
    setTheme(newTheme);
  };

  /**
   * Theme context value
   */
  const contextValue: ThemeContextValue = {
    currentTheme: theme,
    setTheme,
    themeConfig,
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      <StyledThemeProvider theme={themeConfig}>{children}</StyledThemeProvider>
    </ThemeContext.Provider>
  );
};

/**
 * Hook to use theme context
 * Provides access to current theme and theme switching functions
 */
export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }

  return context;
};

/**
 * Higher-order component for theme-aware components
 */
export const withTheme = <P extends object>(
  Component: React.ComponentType<P & { theme: ThemeConfig }>
) => {
  return (props: P) => {
    const { themeConfig } = useTheme();
    return <Component {...props} theme={themeConfig} />;
  };
};
