/**
 * Resource Events Hook
 *
 * React hook for listening to resource events and alerts from the WASM bridge.
 * Handles resource logs, high usage alerts, and WASM errors through custom events.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
// Define types locally since they're simple
interface ResourceLog {
  timestamp: number;
  processing_time_ms: number;
  memory_usage_bytes: number;
  source_stream_id: string;
  event_type:
    | 'ProcessingThresholdExceeded'
    | 'MemoryThresholdExceeded'
    | 'SystemResourceAlert';
}

interface WasmError {
  type: string;
  message: string;
}

/**
 * High usage alert interface (matches WASM callback structure)
 */
interface HighUsageAlert {
  process_name: string;
  pid: number;
  resource_type: 'CPU' | 'Memory' | 'Disk';
  usage_percentage: number;
  threshold: number;
  timestamp: number;
}

/**
 * Resource events hook state
 */
interface UseResourceEventsState {
  /** Recent resource logs */
  resourceLogs: Array<ResourceLog & { id: string }>;
  /** Recent high usage alerts */
  alerts: Array<HighUsageAlert & { id: string }>;
  /** Recent WASM errors */
  errors: Array<WasmError & { id: string; timestamp: number }>;
  /** Total count of events received */
  totalEvents: number;
}

/**
 * Resource events hook configuration
 */
interface UseResourceEventsConfig {
  /** Maximum number of resource logs to keep (default: 100) */
  maxResourceLogs?: number;
  /** Maximum number of alerts to keep (default: 50) */
  maxAlerts?: number;
  /** Maximum number of errors to keep (default: 20) */
  maxErrors?: number;
  /** Whether to log events to console (default: false) */
  enableConsoleLogging?: boolean;
}

/**
 * Resource events hook return interface
 */
interface UseResourceEventsReturn extends UseResourceEventsState {
  /** Clear all resource logs */
  clearResourceLogs: () => void;
  /** Clear all alerts */
  clearAlerts: () => void;
  /** Clear all errors */
  clearErrors: () => void;
  /** Clear all events */
  clearAll: () => void;
  /** Get events by type */
  getEventsByType: (type: 'resourceLog' | 'alert' | 'error') => any[];
  /** Check if there are unread alerts */
  hasUnreadAlerts: boolean;
  /** Mark alerts as read */
  markAlertsAsRead: () => void;
}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: Required<UseResourceEventsConfig> = {
  maxResourceLogs: 100,
  maxAlerts: 50,
  maxErrors: 20,
  enableConsoleLogging: false,
};

/**
 * Generate unique ID for events
 */
const generateEventId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Hook for managing resource events from WASM bridge
 *
 * Listens to custom events dispatched by the WASM bridge callbacks
 * and maintains a history of resource logs, alerts, and errors.
 *
 * @param config - Configuration options
 * @returns Resource events state and control functions
 */
export const useResourceEvents = (
  config: UseResourceEventsConfig = {}
): UseResourceEventsReturn => {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };

  const [state, setState] = useState<UseResourceEventsState>({
    resourceLogs: [],
    alerts: [],
    errors: [],
    totalEvents: 0,
  });

  const [hasUnreadAlerts, setHasUnreadAlerts] = useState(false);
  const isUnmountedRef = useRef(false);

  /**
   * Handle resource log events
   */
  const handleResourceLog = useCallback(
    (event: CustomEvent<ResourceLog>) => {
      if (isUnmountedRef.current) return;

      const resourceLog = {
        ...event.detail,
        id: generateEventId(),
      };

      if (fullConfig.enableConsoleLogging) {
        console.log('Resource Log Event:', resourceLog);
      }

      setState(prev => {
        const newLogs = [resourceLog, ...prev.resourceLogs].slice(
          0,
          fullConfig.maxResourceLogs
        );
        return {
          ...prev,
          resourceLogs: newLogs,
          totalEvents: prev.totalEvents + 1,
        };
      });
    },
    [fullConfig.enableConsoleLogging, fullConfig.maxResourceLogs]
  );

  /**
   * Handle high usage alert events
   */
  const handleHighUsageAlert = useCallback(
    (event: CustomEvent<HighUsageAlert>) => {
      if (isUnmountedRef.current) return;

      const alert = {
        ...event.detail,
        id: generateEventId(),
      };

      if (fullConfig.enableConsoleLogging) {
        console.warn('High Usage Alert:', alert);
      }

      setState(prev => {
        const newAlerts = [alert, ...prev.alerts].slice(
          0,
          fullConfig.maxAlerts
        );
        return {
          ...prev,
          alerts: newAlerts,
          totalEvents: prev.totalEvents + 1,
        };
      });

      // Mark as having unread alerts
      setHasUnreadAlerts(true);
    },
    [fullConfig.enableConsoleLogging, fullConfig.maxAlerts]
  );

  /**
   * Handle WASM error events
   */
  const handleWasmError = useCallback(
    (event: CustomEvent<WasmError>) => {
      if (isUnmountedRef.current) return;

      const error = {
        ...event.detail,
        id: generateEventId(),
        timestamp: Date.now(),
      };

      if (fullConfig.enableConsoleLogging) {
        console.error('WASM Error Event:', error);
      }

      setState(prev => {
        const newErrors = [error, ...prev.errors].slice(
          0,
          fullConfig.maxErrors
        );
        return {
          ...prev,
          errors: newErrors,
          totalEvents: prev.totalEvents + 1,
        };
      });
    },
    [fullConfig.enableConsoleLogging, fullConfig.maxErrors]
  );

  /**
   * Clear resource logs
   */
  const clearResourceLogs = useCallback(() => {
    setState(prev => ({ ...prev, resourceLogs: [] }));
  }, []);

  /**
   * Clear alerts
   */
  const clearAlerts = useCallback(() => {
    setState(prev => ({ ...prev, alerts: [] }));
    setHasUnreadAlerts(false);
  }, []);

  /**
   * Clear errors
   */
  const clearErrors = useCallback(() => {
    setState(prev => ({ ...prev, errors: [] }));
  }, []);

  /**
   * Clear all events
   */
  const clearAll = useCallback(() => {
    setState({
      resourceLogs: [],
      alerts: [],
      errors: [],
      totalEvents: 0,
    });
    setHasUnreadAlerts(false);
  }, []);

  /**
   * Get events by type
   */
  const getEventsByType = useCallback(
    (type: 'resourceLog' | 'alert' | 'error') => {
      switch (type) {
        case 'resourceLog':
          return state.resourceLogs;
        case 'alert':
          return state.alerts;
        case 'error':
          return state.errors;
        default:
          return [];
      }
    },
    [state.resourceLogs, state.alerts, state.errors]
  );

  /**
   * Mark alerts as read
   */
  const markAlertsAsRead = useCallback(() => {
    setHasUnreadAlerts(false);
  }, []);

  /**
   * Set up event listeners
   */
  useEffect(() => {
    // Only set up listeners in browser environment
    if (typeof window === 'undefined') {
      return;
    }

    // Add event listeners for WASM bridge callbacks
    window.addEventListener('resourceLog', handleResourceLog as EventListener);
    window.addEventListener(
      'highUsageAlert',
      handleHighUsageAlert as EventListener
    );
    window.addEventListener('wasmError', handleWasmError as EventListener);

    console.log('Resource event listeners registered');

    return () => {
      window.removeEventListener(
        'resourceLog',
        handleResourceLog as EventListener
      );
      window.removeEventListener(
        'highUsageAlert',
        handleHighUsageAlert as EventListener
      );
      window.removeEventListener('wasmError', handleWasmError as EventListener);
      console.log('Resource event listeners cleaned up');
    };
  }, [handleResourceLog, handleHighUsageAlert, handleWasmError]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      isUnmountedRef.current = true;
    };
  }, []);

  return {
    ...state,
    clearResourceLogs,
    clearAlerts,
    clearErrors,
    clearAll,
    getEventsByType,
    hasUnreadAlerts,
    markAlertsAsRead,
  };
};

/**
 * Hook for filtering resource events
 *
 * Provides filtering capabilities for resource events based on various criteria.
 *
 * @param events - Array of events to filter
 * @param filters - Filter criteria
 * @returns Filtered events
 */
export const useResourceEventFilters = <T extends { timestamp: number }>(
  events: T[],
  filters: {
    timeRange?: { start: number; end: number };
    limit?: number;
    sortOrder?: 'asc' | 'desc';
  } = {}
) => {
  return events
    .filter(event => {
      // Time range filter
      if (filters.timeRange) {
        return (
          event.timestamp >= filters.timeRange.start &&
          event.timestamp <= filters.timeRange.end
        );
      }
      return true;
    })
    .sort((a, b) => {
      // Sort by timestamp
      const order = filters.sortOrder === 'asc' ? 1 : -1;
      return (a.timestamp - b.timestamp) * order;
    })
    .slice(0, filters.limit || events.length);
};

/**
 * Hook for resource event statistics
 *
 * Provides statistical information about resource events.
 *
 * @param events - Resource events state
 * @returns Event statistics
 */
export const useResourceEventStats = (events: UseResourceEventsState) => {
  return {
    totalEvents: events.totalEvents,
    resourceLogCount: events.resourceLogs.length,
    alertCount: events.alerts.length,
    errorCount: events.errors.length,

    // Recent activity (last 5 minutes)
    recentActivity: {
      resourceLogs: events.resourceLogs.filter(
        log => Date.now() - log.timestamp < 5 * 60 * 1000
      ).length,
      alerts: events.alerts.filter(
        alert => Date.now() - alert.timestamp < 5 * 60 * 1000
      ).length,
      errors: events.errors.filter(
        error => Date.now() - error.timestamp < 5 * 60 * 1000
      ).length,
    },

    // Alert breakdown by resource type
    alertsByResourceType: events.alerts.reduce(
      (acc, alert) => {
        acc[alert.resource_type] = (acc[alert.resource_type] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    ),
  };
};
