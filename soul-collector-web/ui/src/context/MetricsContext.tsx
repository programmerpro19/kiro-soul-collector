/**
 * Metrics Context
 *
 * Global state management for metrics data, settings, and application state.
 * Provides centralized access to metrics manager and related functionality.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { WasmBridgeConfig } from '../../../wasm-bridge/dist';
import { useMetricsManager, useMetricsStatus } from '../hooks';

/**
 * Application settings interface
 */
export interface AppSettings {
  /** Polling interval in milliseconds */
  pollingInterval: number;
  /** Whether to enable real-time monitoring */
  enableMonitoring: boolean;
  /** Whether to enable resource event logging */
  enableResourceEvents: boolean;
  /** Maximum retries for failed operations */
  maxRetries: number;
  /** Whether to auto-start monitoring on app load */
  autoStart: boolean;
  /** WASM bridge configuration */
  wasmConfig: Partial<WasmBridgeConfig>;
}

/**
 * Metrics cache configuration
 */
export interface MetricsCacheConfig {
  /** Maximum number of metric snapshots to keep in history */
  maxHistorySize: number;
  /** How long to keep cached data in milliseconds */
  cacheRetentionTime: number;
  /** Whether to persist cache to localStorage */
  persistCache: boolean;
}

/**
 * Metrics context state
 */
export interface MetricsContextState {
  // Metrics manager instance
  metricsManager: ReturnType<typeof useMetricsManager>;
  metricsStatus: ReturnType<typeof useMetricsStatus>;

  // Application settings
  settings: AppSettings;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  resetSettings: () => void;

  // Cache management
  cacheConfig: MetricsCacheConfig;
  updateCacheConfig: (newConfig: Partial<MetricsCacheConfig>) => void;
  clearCache: () => void;

  // Connection state
  isOnline: boolean;
  lastConnectionCheck: number | null;

  // Error recovery
  retryConnection: () => Promise<void>;

  // Performance metrics
  performanceStats: {
    averageResponseTime: number;
    successRate: number;
    totalRequests: number;
    failedRequests: number;
  };
}

/**
 * Default application settings
 */
const DEFAULT_SETTINGS: AppSettings = {
  pollingInterval: 1000,
  enableMonitoring: true,
  enableResourceEvents: true,
  maxRetries: 3,
  autoStart: true,
  wasmConfig: {
    polling_interval_ms: 1000,
    enable_process_monitoring: true,
    enable_callbacks: true,
    resource_thresholds: {
      cpu_threshold: 80.0,
      memory_threshold: 90.0,
      disk_threshold: 95.0,
      monitor_cpu: true,
      monitor_memory: true,
      monitor_disk: true,
      alert_cooldown_seconds: 60,
      max_alerts_history: 100,
    },
  },
};

/**
 * Default cache configuration
 */
const DEFAULT_CACHE_CONFIG: MetricsCacheConfig = {
  maxHistorySize: 100,
  cacheRetentionTime: 5 * 60 * 1000, // 5 minutes
  persistCache: true,
};

/**
 * Settings storage key
 */
const SETTINGS_STORAGE_KEY = 'soul-collector-settings';
const CACHE_CONFIG_STORAGE_KEY = 'soul-collector-cache-config';

/**
 * Create metrics context
 */
const MetricsContext = createContext<MetricsContextState | null>(null);

/**
 * Metrics Provider Props
 */
export interface MetricsProviderProps {
  children: React.ReactNode;
  /** Initial settings override */
  initialSettings?: Partial<AppSettings>;
  /** Initial cache config override */
  initialCacheConfig?: Partial<MetricsCacheConfig>;
}

/**
 * Metrics Provider Component
 *
 * Provides global state management for metrics data and application settings.
 * Handles persistence, caching, and error recovery.
 */
export const MetricsProvider: React.FC<MetricsProviderProps> = ({
  children,
  initialSettings = {},
  initialCacheConfig = {},
}) => {
  // Load settings from localStorage
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      const savedSettings = saved ? JSON.parse(saved) : {};
      return { ...DEFAULT_SETTINGS, ...savedSettings, ...initialSettings };
    } catch (error) {
      console.warn('Failed to load settings from localStorage:', error);
      return { ...DEFAULT_SETTINGS, ...initialSettings };
    }
  });

  // Load cache config from localStorage
  const [cacheConfig, setCacheConfig] = useState<MetricsCacheConfig>(() => {
    try {
      const saved = localStorage.getItem(CACHE_CONFIG_STORAGE_KEY);
      const savedConfig = saved ? JSON.parse(saved) : {};
      return { ...DEFAULT_CACHE_CONFIG, ...savedConfig, ...initialCacheConfig };
    } catch (error) {
      console.warn('Failed to load cache config from localStorage:', error);
      return { ...DEFAULT_CACHE_CONFIG, ...initialCacheConfig };
    }
  });

  // Connection state
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastConnectionCheck, setLastConnectionCheck] = useState<number | null>(
    null
  );

  // Performance tracking
  const [performanceStats, setPerformanceStats] = useState({
    averageResponseTime: 0,
    successRate: 100,
    totalRequests: 0,
    failedRequests: 0,
  });

  // Initialize metrics manager with current settings
  const metricsManager = useMetricsManager({
    pollingInterval: settings.pollingInterval,
    enableMonitoring: settings.enableMonitoring,
    enableResourceEvents: settings.enableResourceEvents,
    maxRetries: settings.maxRetries,
    autoInitialize: settings.autoStart,
    wasmConfig: settings.wasmConfig,
  });

  const metricsStatus = useMetricsStatus(metricsManager);

  /**
   * Update application settings
   */
  const updateSettings = useCallback((newSettings: Partial<AppSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings };

      // Persist to localStorage
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
      } catch (error) {
        console.warn('Failed to save settings to localStorage:', error);
      }

      return updated;
    });
  }, []);

  /**
   * Reset settings to defaults
   */
  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    try {
      localStorage.removeItem(SETTINGS_STORAGE_KEY);
    } catch (error) {
      console.warn('Failed to clear settings from localStorage:', error);
    }
  }, []);

  /**
   * Update cache configuration
   */
  const updateCacheConfig = useCallback(
    (newConfig: Partial<MetricsCacheConfig>) => {
      setCacheConfig(prev => {
        const updated = { ...prev, ...newConfig };

        // Persist to localStorage
        try {
          localStorage.setItem(
            CACHE_CONFIG_STORAGE_KEY,
            JSON.stringify(updated)
          );
        } catch (error) {
          console.warn('Failed to save cache config to localStorage:', error);
        }

        return updated;
      });
    },
    []
  );

  /**
   * Clear cache
   */
  const clearCache = useCallback(() => {
    // Clear any cached metrics data
    // This would be implemented based on the specific caching strategy
    console.log('Clearing metrics cache');
  }, []);

  /**
   * Retry connection
   */
  const retryConnection = useCallback(async () => {
    try {
      await metricsManager.initialize();
      setLastConnectionCheck(Date.now());
    } catch (error) {
      console.error('Connection retry failed:', error);
      throw error;
    }
  }, [metricsManager]);

  /**
   * Monitor online/offline status
   */
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setLastConnectionCheck(Date.now());
    };

    const handleOffline = () => {
      setIsOnline(false);
      setLastConnectionCheck(Date.now());
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  /**
   * Update performance stats based on metrics manager state
   */
  useEffect(() => {
    if (metricsManager.lastFetch) {
      setPerformanceStats(prev => {
        const totalRequests = prev.totalRequests + 1;
        const failedRequests = metricsManager.hasErrors
          ? prev.failedRequests + 1
          : prev.failedRequests;
        const successRate =
          ((totalRequests - failedRequests) / totalRequests) * 100;

        return {
          ...prev,
          totalRequests,
          failedRequests,
          successRate: Math.round(successRate * 100) / 100,
        };
      });
    }
  }, [metricsManager.lastFetch, metricsManager.hasErrors]);

  /**
   * Context value
   */
  const contextValue: MetricsContextState = {
    metricsManager,
    metricsStatus,
    settings,
    updateSettings,
    resetSettings,
    cacheConfig,
    updateCacheConfig,
    clearCache,
    isOnline,
    lastConnectionCheck,
    retryConnection,
    performanceStats,
  };

  return (
    <MetricsContext.Provider value={contextValue}>
      {children}
    </MetricsContext.Provider>
  );
};

/**
 * Hook to use metrics context
 *
 * Provides access to the global metrics state and management functions.
 * Must be used within a MetricsProvider.
 */
export const useMetricsContext = (): MetricsContextState => {
  const context = useContext(MetricsContext);

  if (!context) {
    throw new Error('useMetricsContext must be used within a MetricsProvider');
  }

  return context;
};

/**
 * Hook for accessing only settings
 */
export const useAppSettings = () => {
  const { settings, updateSettings, resetSettings } = useMetricsContext();
  return { settings, updateSettings, resetSettings };
};

/**
 * Hook for accessing only cache configuration
 */
export const useCacheConfig = () => {
  const { cacheConfig, updateCacheConfig, clearCache } = useMetricsContext();
  return { cacheConfig, updateCacheConfig, clearCache };
};

/**
 * Hook for accessing connection state
 */
export const useConnectionState = () => {
  const { isOnline, lastConnectionCheck, retryConnection } =
    useMetricsContext();
  return { isOnline, lastConnectionCheck, retryConnection };
};

/**
 * Hook for accessing performance stats
 */
export const usePerformanceStats = () => {
  const { performanceStats } = useMetricsContext();
  return performanceStats;
};
