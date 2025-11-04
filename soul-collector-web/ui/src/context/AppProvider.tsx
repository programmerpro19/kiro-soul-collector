/**
 * App Provider
 *
 * Root application provider that combines all context providers
 * and manages the overall application state.
 */

import React from 'react';
import { ThemeProvider } from '../components/themes';
import { MetricsCacheProvider } from './MetricsCache';
import { MetricsProvider } from './MetricsContext';

/**
 * App Provider Props
 */
export interface AppProviderProps {
  children: React.ReactNode;
}

/**
 * App Provider Component
 *
 * Combines all context providers in the correct order to provide
 * complete application state management.
 *
 * Provider hierarchy:
 * 1. ThemeProvider - Theme and styling context
 * 2. MetricsProvider - Metrics management and settings
 * 3. MetricsCacheProvider - Data caching and history
 */
export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  return (
    <ThemeProvider>
      <MetricsProvider>
        <MetricsCacheProvider>{children}</MetricsCacheProvider>
      </MetricsProvider>
    </ThemeProvider>
  );
};

/**
 * Higher-order component for wrapping components with app providers
 */
export const withAppProviders = <P extends object>(
  Component: React.ComponentType<P>
): React.FC<P> => {
  const WrappedComponent: React.FC<P> = props => (
    <AppProvider>
      <Component {...props} />
    </AppProvider>
  );

  WrappedComponent.displayName = `withAppProviders(${Component.displayName || Component.name})`;

  return WrappedComponent;
};
