/**
 * Network Interface Filtering Utilities
 *
 * Utility functions for filtering network interfaces to show only active ones,
 * implementing the same logic as the CLI tool for consistency.
 */

import type { NetworkData } from '../components/metrics/network-display';

/**
 * Network interface from WASM/backend data
 */
export interface NetworkInterface {
  interface_name: string;
  bytes_received: number;
  bytes_transmitted: number;
  packets_received: number;
  packets_transmitted: number;
  errors_received: number;
  errors_transmitted: number;
  is_up: boolean;
  speed_bps?: number;
}

/**
 * Configuration for network filtering
 */
export interface NetworkFilterConfig {
  /** Show only interfaces with active traffic */
  showOnlyActive: boolean;
  /** Minimum traffic threshold in bytes */
  minimumTrafficThreshold: number;
  /** Fallback interface names to show when no active interfaces */
  fallbackInterfaces: string[];
  /** Whether to include loopback interfaces */
  includeLoopback: boolean;
}

/**
 * Default network filtering configuration
 */
export const DEFAULT_NETWORK_FILTER_CONFIG: NetworkFilterConfig = {
  showOnlyActive: true,
  minimumTrafficThreshold: 0,
  fallbackInterfaces: ['en0', 'eth0', 'wlan0', 'WiFi', 'Ethernet'],
  includeLoopback: false,
};

/**
 * Check if a network interface has active traffic
 *
 * @param iface - Network interface to check
 * @param threshold - Minimum traffic threshold in bytes
 * @returns True if interface has active traffic
 */
export const hasActiveTraffic = (
  iface: NetworkInterface,
  threshold: number = 0
): boolean => {
  const totalTraffic = iface.bytes_received + iface.bytes_transmitted;
  return totalTraffic > threshold;
};

/**
 * Check if a network interface is a loopback interface
 *
 * @param interfaceName - Name of the interface
 * @returns True if interface is loopback
 */
export const isLoopbackInterface = (interfaceName: string): boolean => {
  const loopbackNames = ['lo', 'lo0', 'loopback', 'localhost'];
  return loopbackNames.some(name =>
    interfaceName.toLowerCase().includes(name.toLowerCase())
  );
};

/**
 * Check if a network interface is a virtual interface
 *
 * @param interfaceName - Name of the interface
 * @returns True if interface is virtual
 */
export const isVirtualInterface = (interfaceName: string): boolean => {
  const virtualPrefixes = [
    'veth',
    'docker',
    'br-',
    'virbr',
    'vmnet',
    'tun',
    'tap',
  ];
  return virtualPrefixes.some(prefix =>
    interfaceName.toLowerCase().startsWith(prefix.toLowerCase())
  );
};

/**
 * Get priority score for interface selection
 * Higher score = higher priority
 *
 * @param iface - Network interface
 * @returns Priority score
 */
export const getInterfacePriority = (iface: NetworkInterface): number => {
  let score = 0;

  // Base score for being up
  if (iface.is_up) {
    score += 100;
  }

  // Traffic-based scoring
  const totalTraffic = iface.bytes_received + iface.bytes_transmitted;
  if (totalTraffic > 0) {
    score += 50;
    // Logarithmic scaling for traffic amount
    score += Math.min(50, Math.log10(totalTraffic + 1) * 5);
  }

  // Interface name priority (common physical interfaces get higher scores)
  const name = iface.interface_name.toLowerCase();
  if (name.startsWith('en') || name.startsWith('eth')) {
    score += 30; // Ethernet interfaces
  } else if (name.startsWith('wlan') || name.includes('wifi')) {
    score += 25; // WiFi interfaces
  } else if (name.startsWith('ww') || name.includes('cellular')) {
    score += 20; // Cellular interfaces
  }

  // Penalty for virtual interfaces
  if (isVirtualInterface(iface.interface_name)) {
    score -= 20;
  }

  // Penalty for loopback
  if (isLoopbackInterface(iface.interface_name)) {
    score -= 30;
  }

  return score;
};

/**
 * Filter network interfaces to show only active ones
 * Implements the same logic as the CLI tool
 *
 * @param interfaces - Array of network interfaces
 * @param config - Filtering configuration
 * @returns Filtered array of interfaces
 */
export const filterActiveNetworkInterfaces = (
  interfaces: NetworkInterface[],
  config: NetworkFilterConfig = DEFAULT_NETWORK_FILTER_CONFIG
): NetworkInterface[] => {
  if (!interfaces || interfaces.length === 0) {
    return [];
  }

  // Step 1: Filter out loopback interfaces if not included
  let filteredInterfaces = interfaces;
  if (!config.includeLoopback) {
    filteredInterfaces = filteredInterfaces.filter(
      iface => !isLoopbackInterface(iface.interface_name)
    );
  }

  // Step 2: If showOnlyActive is enabled, filter by traffic
  if (config.showOnlyActive) {
    const activeInterfaces = filteredInterfaces.filter(iface =>
      hasActiveTraffic(iface, config.minimumTrafficThreshold)
    );

    // If we have active interfaces, use them
    if (activeInterfaces.length > 0) {
      // Sort by priority (highest first)
      return activeInterfaces.sort(
        (a, b) => getInterfacePriority(b) - getInterfacePriority(a)
      );
    }

    // Step 3: No active interfaces found, use fallback logic
    // Look for fallback interfaces that are up
    const fallbackInterfaces = filteredInterfaces.filter(
      iface =>
        iface.is_up &&
        config.fallbackInterfaces.some(fallback =>
          iface.interface_name.toLowerCase().includes(fallback.toLowerCase())
        )
    );

    if (fallbackInterfaces.length > 0) {
      // Sort fallback interfaces by priority
      return fallbackInterfaces.sort(
        (a, b) => getInterfacePriority(b) - getInterfacePriority(a)
      );
    }

    // Step 4: Still no interfaces, return the highest priority interface that's up
    const upInterfaces = filteredInterfaces.filter(iface => iface.is_up);
    if (upInterfaces.length > 0) {
      const bestInterface = upInterfaces.reduce((best, current) =>
        getInterfacePriority(current) > getInterfacePriority(best)
          ? current
          : best
      );
      return [bestInterface];
    }

    // Step 5: Last resort - return the first interface
    return filteredInterfaces.slice(0, 1);
  }

  // If not filtering by active traffic, just sort by priority
  return filteredInterfaces.sort(
    (a, b) => getInterfacePriority(b) - getInterfacePriority(a)
  );
};

/**
 * Transform WASM network data to component format with active filtering
 *
 * @param wasmNetworks - Network data from WASM
 * @param config - Filtering configuration
 * @returns Transformed and filtered network data
 */
export const transformAndFilterWasmNetworkData = (
  wasmNetworks: NetworkInterface[],
  config: NetworkFilterConfig = DEFAULT_NETWORK_FILTER_CONFIG
): NetworkData[] => {
  const filteredInterfaces = filterActiveNetworkInterfaces(
    wasmNetworks,
    config
  );

  return filteredInterfaces.map(iface => ({
    name: iface.interface_name,
    status: iface.is_up ? 'up' : 'down',
    bytesReceived: iface.bytes_received,
    bytesTransmitted: iface.bytes_transmitted,
    packetsReceived: iface.packets_received,
    packetsTransmitted: iface.packets_transmitted,
    receiveRate: 0, // TODO: Calculate rate from previous measurements
    transmitRate: 0, // TODO: Calculate rate from previous measurements
    interfaceType: determineInterfaceType(iface.interface_name),
    ipAddress: undefined, // Not available in WASM data
  }));
};

/**
 * Transform backend network data to component format with active filtering
 *
 * @param backendNetworks - Network data from backend
 * @param config - Filtering configuration
 * @returns Transformed and filtered network data
 */
export const transformAndFilterBackendNetworkData = (
  backendNetworks: NetworkInterface[],
  config: NetworkFilterConfig = DEFAULT_NETWORK_FILTER_CONFIG
): NetworkData[] => {
  // Backend data has the same structure as WASM data
  return transformAndFilterWasmNetworkData(backendNetworks, config);
};

/**
 * Determine interface type based on interface name
 *
 * @param interfaceName - Name of the interface
 * @returns Interface type string
 */
export const determineInterfaceType = (interfaceName: string): string => {
  const name = interfaceName.toLowerCase();

  if (name.startsWith('en') || name.startsWith('eth')) {
    return 'Ethernet';
  } else if (name.startsWith('wlan') || name.includes('wifi')) {
    return 'WiFi';
  } else if (name.startsWith('ww') || name.includes('cellular')) {
    return 'Cellular';
  } else if (name.startsWith('ppp')) {
    return 'PPP';
  } else if (name.startsWith('tun') || name.startsWith('tap')) {
    return 'VPN/Tunnel';
  } else if (isLoopbackInterface(name)) {
    return 'Loopback';
  } else if (isVirtualInterface(name)) {
    return 'Virtual';
  } else {
    return 'Unknown';
  }
};

/**
 * Get network interface statistics
 *
 * @param interfaces - Array of network interfaces
 * @returns Statistics about the interfaces
 */
export const getNetworkInterfaceStats = (interfaces: NetworkInterface[]) => {
  const stats = {
    total: interfaces.length,
    active: 0,
    up: 0,
    down: 0,
    withTraffic: 0,
    totalBytesReceived: 0,
    totalBytesTransmitted: 0,
    totalPacketsReceived: 0,
    totalPacketsTransmitted: 0,
    interfaceTypes: new Map<string, number>(),
  };

  interfaces.forEach(iface => {
    if (iface.is_up) {
      stats.up++;
    } else {
      stats.down++;
    }

    if (hasActiveTraffic(iface)) {
      stats.active++;
      stats.withTraffic++;
    }

    stats.totalBytesReceived += iface.bytes_received;
    stats.totalBytesTransmitted += iface.bytes_transmitted;
    stats.totalPacketsReceived += iface.packets_received;
    stats.totalPacketsTransmitted += iface.packets_transmitted;

    const type = determineInterfaceType(iface.interface_name);
    stats.interfaceTypes.set(type, (stats.interfaceTypes.get(type) || 0) + 1);
  });

  return stats;
};

/**
 * Create a real-time filtering function that updates as traffic patterns change
 *
 * @param config - Filtering configuration
 * @returns Function that filters interfaces based on current traffic
 */
export const createRealTimeNetworkFilter = (
  config: NetworkFilterConfig = DEFAULT_NETWORK_FILTER_CONFIG
) => {
  let previousInterfaces: NetworkInterface[] = [];
  let previousTimestamp = 0;

  return (
    currentInterfaces: NetworkInterface[],
    currentTimestamp: number = Date.now()
  ): NetworkData[] => {
    // Calculate rates if we have previous data
    const interfacesWithRates = currentInterfaces.map(current => {
      const previous = previousInterfaces.find(
        prev => prev.interface_name === current.interface_name
      );

      let receiveRate = 0;
      let transmitRate = 0;

      if (previous && currentTimestamp > previousTimestamp) {
        const timeDelta = (currentTimestamp - previousTimestamp) / 1000; // seconds
        const receiveDelta = current.bytes_received - previous.bytes_received;
        const transmitDelta =
          current.bytes_transmitted - previous.bytes_transmitted;

        receiveRate = Math.max(0, receiveDelta / timeDelta);
        transmitRate = Math.max(0, transmitDelta / timeDelta);
      }

      return {
        ...current,
        receiveRate,
        transmitRate,
      };
    });

    // Store current data for next calculation
    previousInterfaces = [...currentInterfaces];
    previousTimestamp = currentTimestamp;

    // Filter and transform
    const filteredInterfaces = filterActiveNetworkInterfaces(
      interfacesWithRates,
      config
    );

    return filteredInterfaces.map(iface => ({
      name: iface.interface_name,
      status: iface.is_up ? 'up' : 'down',
      bytesReceived: iface.bytes_received,
      bytesTransmitted: iface.bytes_transmitted,
      packetsReceived: iface.packets_received,
      packetsTransmitted: iface.packets_transmitted,
      receiveRate: (iface as any).receiveRate || 0,
      transmitRate: (iface as any).transmitRate || 0,
      interfaceType: determineInterfaceType(iface.interface_name),
      ipAddress: undefined, // Not available in current data
    }));
  };
};
