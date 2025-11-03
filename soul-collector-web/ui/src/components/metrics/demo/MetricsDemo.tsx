/**
 * Metrics Demo Component
 * Demonstrates all metrics components with sample data for theme validation
 */

import React from 'react';
import type {
  CpuCoreData,
  DiskData,
  GpuData,
  MemoryData,
  NetworkData,
  SystemData,
} from '../index';
import {
  CpuMonitor,
  DiskMonitor,
  GpuMonitor,
  MemoryDisplay,
  NetworkDisplay,
  SystemInfo,
} from '../index';

/**
 * Sample data for demonstration
 */
const sampleCpuCores: CpuCoreData[] = [
  { coreId: 0, usage: 45.2 },
  { coreId: 1, usage: 38.7 },
  { coreId: 2, usage: 52.1 },
  { coreId: 3, usage: 41.9 },
  { coreId: 4, usage: 67.3 },
  { coreId: 5, usage: 29.8 },
  { coreId: 6, usage: 84.5 },
  { coreId: 7, usage: 33.2 },
];

const sampleMemory: MemoryData = {
  total: 17179869184, // 16GB
  used: 8589934592, // 8GB
  available: 8589934592, // 8GB
  cached: 2147483648, // 2GB
  buffers: 536870912, // 512MB
  swapTotal: 2147483648, // 2GB
  swapUsed: 0,
};

const sampleDisks: DiskData[] = [
  {
    name: '/dev/disk1s1',
    mountPoint: '/',
    fileSystem: 'APFS',
    totalSpace: 1000204886016, // ~1TB
    usedSpace: 500102443008, // ~500GB
    availableSpace: 500102443008, // ~500GB
    readBytesPerSec: 1048576, // 1MB/s
    writeBytesPerSec: 524288, // 512KB/s
    readOpsPerSec: 100,
    writeOpsPerSec: 50,
  },
  {
    name: '/dev/disk2s1',
    mountPoint: '/home',
    fileSystem: 'ext4',
    totalSpace: 2000409772032, // ~2TB
    usedSpace: 1800368794829, // ~1.8TB (90% full)
    availableSpace: 200040977203, // ~200GB
    readBytesPerSec: 2097152, // 2MB/s
    writeBytesPerSec: 1048576, // 1MB/s
    readOpsPerSec: 200,
    writeOpsPerSec: 100,
  },
];

const sampleNetworks: NetworkData[] = [
  {
    name: 'en0',
    status: 'up',
    bytesReceived: 1048576000,
    bytesTransmitted: 524288000,
    packetsReceived: 1000000,
    packetsTransmitted: 800000,
    receiveRate: 10485760, // 10MB/s
    transmitRate: 5242880, // 5MB/s
    interfaceType: 'Ethernet',
    ipAddress: '192.168.1.100',
  },
  {
    name: 'wlan0',
    status: 'up',
    bytesReceived: 524288000,
    bytesTransmitted: 262144000,
    packetsReceived: 500000,
    packetsTransmitted: 400000,
    receiveRate: 2097152, // 2MB/s
    transmitRate: 1048576, // 1MB/s
    interfaceType: 'WiFi',
    ipAddress: '192.168.1.101',
  },
];

const sampleGpus: GpuData[] = [
  {
    name: 'NVIDIA GeForce RTX 4080',
    utilization: 75.5,
    memoryUsed: 8589934592, // 8GB
    memoryTotal: 17179869184, // 16GB
    temperature: 72,
    powerUsage: 280,
    clockSpeed: 2205,
    memoryClockSpeed: 11000,
    vendor: 'NVIDIA',
  },
];

const sampleSystem: SystemData = {
  osName: 'macOS',
  osVersion: '14.1',
  kernelVersion: '23.1.0',
  hostname: 'soul-collector-dev',
  uptime: 86400 * 7, // 7 days
  architecture: 'arm64',
  cpuCores: 8,
  totalMemory: 17179869184, // 16GB
  bootTime: Date.now() / 1000 - 86400 * 7,
  loadAverage: [1.2, 1.1, 0.9],
  processCount: 342,
  timezone: 'America/New_York',
};

/**
 * Metrics Demo Component
 */
export const MetricsDemo: React.FC = () => {
  return (
    <div
      style={{
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      <CpuMonitor
        cores={sampleCpuCores}
        overallUsage={48.7}
        temperature={65}
        frequency={3.2}
      />

      <MemoryDisplay memory={sampleMemory} />

      <DiskMonitor disks={sampleDisks} />

      <NetworkDisplay interfaces={sampleNetworks} />

      <GpuMonitor gpus={sampleGpus} />

      <SystemInfo system={sampleSystem} />
    </div>
  );
};
