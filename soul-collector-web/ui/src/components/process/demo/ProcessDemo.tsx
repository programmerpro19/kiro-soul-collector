/**
 * Process Monitoring Demo Component
 * Demonstrates process monitoring functionality with mock data
 */

import React, { useEffect, useState } from 'react';
import type { HighUsageAlert, ProcessData, ThresholdConfig } from '../';
import { AlertPanel, ProcessControls, ProcessList } from '../';

/**
 * Generate mock process data
 */
const generateMockProcesses = (): ProcessData[] => {
  const processNames = [
    'Chrome',
    'Firefox',
    'VSCode',
    'Node.js',
    'Python',
    'Rust Compiler',
    'Docker',
    'Postgres',
    'Redis',
    'Nginx',
    'Apache',
    'MySQL',
    'Electron',
    'Slack',
    'Discord',
    'Spotify',
    'Steam',
    'Terminal',
  ];

  return processNames.map((name, index) => ({
    pid: 1000 + index,
    name,
    cpu_usage: Math.random() * 100,
    memory_usage: Math.floor(Math.random() * 8 * 1024 * 1024 * 1024), // Up to 8GB
    disk_usage: {
      read_bytes: Math.floor(Math.random() * 1024 * 1024 * 100), // Up to 100MB
      write_bytes: Math.floor(Math.random() * 1024 * 1024 * 50), // Up to 50MB
    },
    start_time: Date.now() - Math.floor(Math.random() * 86400000), // Started within last day
    status: ['Running', 'Sleeping', 'Stopped', 'Zombie'][
      Math.floor(Math.random() * 4)
    ] as any,
  }));
};

/**
 * Generate mock alerts
 */
const generateMockAlerts = (
  processes: ProcessData[],
  thresholds: ThresholdConfig
): HighUsageAlert[] => {
  const alerts: HighUsageAlert[] = [];

  processes.forEach(process => {
    // Check CPU threshold
    if (process.cpu_usage > thresholds.cpu) {
      alerts.push({
        id: `cpu-${process.pid}-${Date.now()}`,
        process_name: process.name,
        pid: process.pid,
        resource_type: 'CPU',
        usage_percentage: process.cpu_usage,
        threshold: thresholds.cpu,
        timestamp: Date.now() - Math.floor(Math.random() * 3600000), // Within last hour
      });
    }

    // Check memory threshold (convert bytes to percentage for demo)
    const memoryPercentage =
      (process.memory_usage / (8 * 1024 * 1024 * 1024)) * 100;
    if (memoryPercentage > thresholds.memory) {
      alerts.push({
        id: `memory-${process.pid}-${Date.now()}`,
        process_name: process.name,
        pid: process.pid,
        resource_type: 'Memory',
        usage_percentage: memoryPercentage,
        threshold: thresholds.memory,
        timestamp: Date.now() - Math.floor(Math.random() * 3600000),
      });
    }
  });

  return alerts.slice(0, 10); // Limit to 10 alerts for demo
};

/**
 * Process Demo Component
 */
export const ProcessDemo: React.FC = () => {
  const [processes, setProcesses] = useState<ProcessData[]>([]);
  const [alerts, setAlerts] = useState<HighUsageAlert[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(true);
  const [thresholds, setThresholds] = useState<ThresholdConfig>({
    cpu: 80,
    memory: 85,
    disk: 90,
    enabled: true,
    checkInterval: 5,
    alertCooldown: 30,
  });

  /**
   * Update mock data periodically
   */
  useEffect(() => {
    const updateData = () => {
      const newProcesses = generateMockProcesses();
      setProcesses(newProcesses);

      if (isMonitoring) {
        const newAlerts = generateMockAlerts(newProcesses, thresholds);
        setAlerts(prev => {
          // Merge new alerts with existing ones, avoiding duplicates
          const existingIds = new Set(prev.map(alert => alert.id));
          const uniqueNewAlerts = newAlerts.filter(
            alert => !existingIds.has(alert.id)
          );
          return [...prev, ...uniqueNewAlerts].slice(-50); // Keep last 50 alerts
        });
      }
    };

    // Initial data
    updateData();

    // Update every 3 seconds for demo
    const interval = setInterval(updateData, 3000);
    return () => clearInterval(interval);
  }, [isMonitoring, thresholds]);

  /**
   * Handle process selection
   */
  const handleProcessSelect = (process: ProcessData) => {
    console.log('Selected process:', process);
    // In a real app, this might open a detailed view
  };

  /**
   * Handle alert dismissal
   */
  const handleAlertDismiss = (alertId: string) => {
    setAlerts(prev =>
      prev.map(alert =>
        alert.id === alertId ? { ...alert, dismissed: true } : alert
      )
    );
  };

  /**
   * Handle clear all alerts
   */
  const handleClearAllAlerts = () => {
    setAlerts(prev => prev.map(alert => ({ ...alert, dismissed: true })));
  };

  /**
   * Handle threshold changes
   */
  const handleThresholdsChange = (newThresholds: ThresholdConfig) => {
    setThresholds(newThresholds);
  };

  /**
   * Handle monitoring toggle
   */
  const handleMonitoringToggle = (enabled: boolean) => {
    setIsMonitoring(enabled);
  };

  /**
   * Handle data export
   */
  const handleExportProcessData = (format: 'json' | 'csv') => {
    const data =
      format === 'json'
        ? JSON.stringify(processes, null, 2)
        : 'PID,Name,CPU,Memory,Status\n' +
          processes
            .map(
              p =>
                `${p.pid},${p.name},${p.cpu_usage.toFixed(1)},${p.memory_usage},${p.status}`
            )
            .join('\n');

    const blob = new Blob([data], {
      type: format === 'json' ? 'application/json' : 'text/csv',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `processes.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /**
   * Handle alert export
   */
  const handleExportAlertData = (format: 'json' | 'csv') => {
    const data =
      format === 'json'
        ? JSON.stringify(alerts, null, 2)
        : 'Process,PID,Resource,Usage,Threshold,Timestamp\n' +
          alerts
            .map(
              a =>
                `${a.process_name},${a.pid},${a.resource_type},${a.usage_percentage.toFixed(1)},${a.threshold},${new Date(a.timestamp).toISOString()}`
            )
            .join('\n');

    const blob = new Blob([data], {
      type: format === 'json' ? 'application/json' : 'text/csv',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alerts.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeAlerts = alerts.filter(alert => !alert.dismissed);

  return (
    <div
      style={{
        display: 'grid',
        gap: '20px',
        gridTemplateColumns: '1fr 1fr',
        padding: '20px',
      }}
    >
      {/* Process Controls */}
      <div style={{ gridColumn: '1 / -1' }}>
        <ProcessControls
          thresholds={thresholds}
          isMonitoring={isMonitoring}
          onThresholdsChange={handleThresholdsChange}
          onMonitoringToggle={handleMonitoringToggle}
          onExportProcessData={handleExportProcessData}
          onExportAlertData={handleExportAlertData}
          activeProcessCount={processes.length}
          activeAlertCount={activeAlerts.length}
        />
      </div>

      {/* Process List */}
      <ProcessList
        processes={processes}
        onProcessSelect={handleProcessSelect}
        maxProcesses={20}
      />

      {/* Alert Panel */}
      <AlertPanel
        alerts={alerts}
        onAlertDismiss={handleAlertDismiss}
        onClearAll={handleClearAllAlerts}
        maxAlerts={20}
      />
    </div>
  );
};
