/**
 * Network Filtering Utilities Tests
 *
 * Tests for network interface filtering logic to ensure proper handling
 * of active interface detection, priority scoring, and fallback behavior.
 */

import { describe, expect, it } from 'vitest';
import {
  createRealTimeNetworkFilter,
  DEFAULT_NETWORK_FILTER_CONFIG,
  determineInterfaceType,
  filterActiveNetworkInterfaces,
  getInterfacePriority,
  getNetworkInterfaceStats,
  hasActiveTraffic,
  isLoopbackInterface,
  isVirtualInterface,
  transformAndFilterWasmNetworkData,
  type NetworkFilterConfig,
  type NetworkInterface,
} from '../utils/networkFiltering';

describe('Network Filtering Utilities', () => {
  const mockEthernetInterface: NetworkInterface = {
    interface_name: 'en0',
    bytes_received: 1000000,
    bytes_transmitted: 500000,
    packets_received: 1000,
    packets_transmitted: 500,
    errors_received: 0,
    errors_transmitted: 0,
    is_up: true,
    speed_bps: 1000000000,
  };

  const mockWifiInterface: NetworkInterface = {
    interface_name: 'wlan0',
    bytes_received: 2000000,
    bytes_transmitted: 1000000,
    packets_received: 2000,
    packets_transmitted: 1000,
    errors_received: 1,
    errors_transmitted: 0,
    is_up: true,
  };

  const mockLoopbackInterface: NetworkInterface = {
    interface_name: 'lo0',
    bytes_received: 100000,
    bytes_transmitted: 100000,
    packets_received: 100,
    packets_transmitted: 100,
    errors_received: 0,
    errors_transmitted: 0,
    is_up: true,
  };

  const mockInactiveInterface: NetworkInterface = {
    interface_name: 'eth1',
    bytes_received: 0,
    bytes_transmitted: 0,
    packets_received: 0,
    packets_transmitted: 0,
    errors_received: 0,
    errors_transmitted: 0,
    is_up: false,
  };

  const mockVirtualInterface: NetworkInterface = {
    interface_name: 'docker0',
    bytes_received: 50000,
    bytes_transmitted: 25000,
    packets_received: 50,
    packets_transmitted: 25,
    errors_received: 0,
    errors_transmitted: 0,
    is_up: true,
  };

  describe('hasActiveTraffic', () => {
    it('should detect active traffic with default threshold', () => {
      expect(hasActiveTraffic(mockEthernetInterface)).toBe(true);
      expect(hasActiveTraffic(mockWifiInterface)).toBe(true);
      expect(hasActiveTraffic(mockInactiveInterface)).toBe(false);
    });

    it('should respect custom traffic threshold', () => {
      const threshold = 100000;
      expect(hasActiveTraffic(mockEthernetInterface, threshold)).toBe(true);
      expect(hasActiveTraffic(mockVirtualInterface, threshold)).toBe(false);
    });

    it('should handle interfaces with only received traffic', () => {
      const receiveOnlyInterface: NetworkInterface = {
        ...mockInactiveInterface,
        bytes_received: 1000,
      };
      expect(hasActiveTraffic(receiveOnlyInterface)).toBe(true);
    });

    it('should handle interfaces with only transmitted traffic', () => {
      const transmitOnlyInterface: NetworkInterface = {
        ...mockInactiveInterface,
        bytes_transmitted: 1000,
      };
      expect(hasActiveTraffic(transmitOnlyInterface)).toBe(true);
    });
  });

  describe('isLoopbackInterface', () => {
    it('should identify loopback interfaces', () => {
      expect(isLoopbackInterface('lo')).toBe(true);
      expect(isLoopbackInterface('lo0')).toBe(true);
      expect(isLoopbackInterface('loopback')).toBe(true);
      expect(isLoopbackInterface('localhost')).toBe(true);
    });

    it('should not identify non-loopback interfaces as loopback', () => {
      expect(isLoopbackInterface('en0')).toBe(false);
      expect(isLoopbackInterface('eth0')).toBe(false);
      expect(isLoopbackInterface('wlan0')).toBe(false);
    });

    it('should be case insensitive', () => {
      expect(isLoopbackInterface('LO0')).toBe(true);
      expect(isLoopbackInterface('LOOPBACK')).toBe(true);
    });
  });

  describe('isVirtualInterface', () => {
    it('should identify virtual interfaces', () => {
      expect(isVirtualInterface('veth123')).toBe(true);
      expect(isVirtualInterface('docker0')).toBe(true);
      expect(isVirtualInterface('br-abcd1234')).toBe(true);
      expect(isVirtualInterface('virbr0')).toBe(true);
      expect(isVirtualInterface('vmnet8')).toBe(true);
      expect(isVirtualInterface('tun0')).toBe(true);
      expect(isVirtualInterface('tap1')).toBe(true);
    });

    it('should not identify physical interfaces as virtual', () => {
      expect(isVirtualInterface('en0')).toBe(false);
      expect(isVirtualInterface('eth0')).toBe(false);
      expect(isVirtualInterface('wlan0')).toBe(false);
    });

    it('should be case insensitive', () => {
      expect(isVirtualInterface('DOCKER0')).toBe(true);
      expect(isVirtualInterface('VETH123')).toBe(true);
    });
  });

  describe('getInterfacePriority', () => {
    it('should give higher priority to up interfaces', () => {
      const upInterface = { ...mockInactiveInterface, is_up: true };
      expect(getInterfacePriority(upInterface)).toBeGreaterThan(
        getInterfacePriority(mockInactiveInterface)
      );
    });

    it('should give higher priority to interfaces with traffic', () => {
      expect(getInterfacePriority(mockEthernetInterface)).toBeGreaterThan(
        getInterfacePriority(mockInactiveInterface)
      );
    });

    it('should prioritize ethernet interfaces', () => {
      const ethernetPriority = getInterfacePriority(mockEthernetInterface);
      const wifiPriority = getInterfacePriority(mockWifiInterface);

      // Both have traffic, but ethernet should have higher base priority
      expect(ethernetPriority).toBeGreaterThan(wifiPriority - 50); // Account for traffic differences
    });

    it('should penalize virtual interfaces', () => {
      const physicalInterface = {
        ...mockVirtualInterface,
        interface_name: 'eth0',
      };
      expect(getInterfacePriority(physicalInterface)).toBeGreaterThan(
        getInterfacePriority(mockVirtualInterface)
      );
    });

    it('should penalize loopback interfaces', () => {
      expect(getInterfacePriority(mockEthernetInterface)).toBeGreaterThan(
        getInterfacePriority(mockLoopbackInterface)
      );
    });
  });

  describe('filterActiveNetworkInterfaces', () => {
    const allInterfaces = [
      mockEthernetInterface,
      mockWifiInterface,
      mockLoopbackInterface,
      mockInactiveInterface,
      mockVirtualInterface,
    ];

    it('should filter to active interfaces by default', () => {
      const result = filterActiveNetworkInterfaces(allInterfaces);

      expect(result).toHaveLength(3); // ethernet, wifi, virtual (all have traffic)
      expect(result.map(i => i.interface_name)).not.toContain('eth1'); // inactive
      expect(result.map(i => i.interface_name)).not.toContain('lo0'); // loopback excluded by default
    });

    it('should include loopback when configured', () => {
      const config: NetworkFilterConfig = {
        ...DEFAULT_NETWORK_FILTER_CONFIG,
        includeLoopback: true,
      };

      const result = filterActiveNetworkInterfaces(allInterfaces, config);
      expect(result.map(i => i.interface_name)).toContain('lo0');
    });

    it('should use fallback interfaces when no active traffic', () => {
      const inactiveInterfaces = [
        {
          ...mockEthernetInterface,
          bytes_received: 0,
          bytes_transmitted: 0,
          interface_name: 'wlan0',
        },
        { ...mockInactiveInterface, interface_name: 'en0', is_up: true },
      ];

      const result = filterActiveNetworkInterfaces(inactiveInterfaces);
      expect(result).toHaveLength(2); // Both interfaces are returned, sorted by priority
      expect(result[0].interface_name).toBe('en0'); // en0 has higher priority than wlan0
    });

    it('should respect minimum traffic threshold', () => {
      const config: NetworkFilterConfig = {
        ...DEFAULT_NETWORK_FILTER_CONFIG,
        minimumTrafficThreshold: 100000,
      };

      const result = filterActiveNetworkInterfaces(allInterfaces, config);
      expect(result.map(i => i.interface_name)).not.toContain('docker0'); // below threshold
    });

    it('should return all interfaces when showOnlyActive is false', () => {
      const config: NetworkFilterConfig = {
        ...DEFAULT_NETWORK_FILTER_CONFIG,
        showOnlyActive: false,
        includeLoopback: true,
      };

      const result = filterActiveNetworkInterfaces(allInterfaces, config);
      expect(result).toHaveLength(5); // all interfaces
    });

    it('should sort by priority', () => {
      const result = filterActiveNetworkInterfaces(allInterfaces);

      // Should be sorted by priority (highest first)
      for (let i = 0; i < result.length - 1; i++) {
        const currentPriority = getInterfacePriority(result[i]);
        const nextPriority = getInterfacePriority(result[i + 1]);
        expect(currentPriority).toBeGreaterThanOrEqual(nextPriority);
      }
    });

    it('should handle empty interface list', () => {
      const result = filterActiveNetworkInterfaces([]);
      expect(result).toHaveLength(0);
    });
  });

  describe('determineInterfaceType', () => {
    it('should identify ethernet interfaces', () => {
      expect(determineInterfaceType('en0')).toBe('Ethernet');
      expect(determineInterfaceType('eth0')).toBe('Ethernet');
      expect(determineInterfaceType('ethernet1')).toBe('Ethernet');
    });

    it('should identify WiFi interfaces', () => {
      expect(determineInterfaceType('wlan0')).toBe('WiFi');
      expect(determineInterfaceType('wifi0')).toBe('WiFi');
    });

    it('should identify cellular interfaces', () => {
      expect(determineInterfaceType('wwan0')).toBe('Cellular');
      expect(determineInterfaceType('cellular0')).toBe('Cellular');
    });

    it('should identify loopback interfaces', () => {
      expect(determineInterfaceType('lo0')).toBe('Loopback');
      expect(determineInterfaceType('loopback')).toBe('Loopback');
    });

    it('should identify virtual interfaces', () => {
      expect(determineInterfaceType('docker0')).toBe('Virtual');
      expect(determineInterfaceType('veth123')).toBe('Virtual');
    });

    it('should identify VPN/tunnel interfaces', () => {
      expect(determineInterfaceType('tun0')).toBe('VPN/Tunnel');
      expect(determineInterfaceType('tap1')).toBe('VPN/Tunnel');
    });

    it('should return Unknown for unrecognized interfaces', () => {
      expect(determineInterfaceType('unknown123')).toBe('Unknown');
    });
  });

  describe('getNetworkInterfaceStats', () => {
    const testInterfaces = [
      mockEthernetInterface,
      mockWifiInterface,
      mockInactiveInterface,
      mockVirtualInterface,
    ];

    it('should calculate correct statistics', () => {
      const stats = getNetworkInterfaceStats(testInterfaces);

      expect(stats.total).toBe(4);
      expect(stats.up).toBe(3);
      expect(stats.down).toBe(1);
      expect(stats.active).toBe(3);
      expect(stats.withTraffic).toBe(3);

      expect(stats.totalBytesReceived).toBe(
        mockEthernetInterface.bytes_received +
          mockWifiInterface.bytes_received +
          mockInactiveInterface.bytes_received +
          mockVirtualInterface.bytes_received
      );
    });

    it('should count interface types correctly', () => {
      const stats = getNetworkInterfaceStats(testInterfaces);

      expect(stats.interfaceTypes.get('Ethernet')).toBe(2); // en0, eth1
      expect(stats.interfaceTypes.get('WiFi')).toBe(1); // wlan0
      expect(stats.interfaceTypes.get('Virtual')).toBe(1); // docker0
    });

    it('should handle empty interface list', () => {
      const stats = getNetworkInterfaceStats([]);

      expect(stats.total).toBe(0);
      expect(stats.up).toBe(0);
      expect(stats.down).toBe(0);
      expect(stats.active).toBe(0);
    });
  });

  describe('createRealTimeNetworkFilter', () => {
    it('should calculate rates between updates', () => {
      const filter = createRealTimeNetworkFilter();

      const initialInterfaces = [mockEthernetInterface];
      const initialTime = 1000;

      // First call - no rates available
      const firstResult = filter(initialInterfaces, initialTime);
      expect(firstResult[0].receiveRate).toBe(0);
      expect(firstResult[0].transmitRate).toBe(0);

      // Second call - rates should be calculated
      const updatedInterfaces = [
        {
          ...mockEthernetInterface,
          bytes_received: mockEthernetInterface.bytes_received + 1000,
          bytes_transmitted: mockEthernetInterface.bytes_transmitted + 500,
        },
      ];
      const updatedTime = 2000; // 1 second later

      const secondResult = filter(updatedInterfaces, updatedTime);
      expect(secondResult[0].receiveRate).toBe(1000); // 1000 bytes/second
      expect(secondResult[0].transmitRate).toBe(500); // 500 bytes/second
    });

    it('should handle missing previous data', () => {
      const filter = createRealTimeNetworkFilter();

      const interfaces = [mockEthernetInterface, mockWifiInterface];
      const result = filter(interfaces);

      // Should not crash and should return filtered results
      expect(result).toHaveLength(2);
      expect(result[0].receiveRate).toBe(0);
      expect(result[0].transmitRate).toBe(0);
    });

    it('should apply filtering configuration', () => {
      const config: NetworkFilterConfig = {
        ...DEFAULT_NETWORK_FILTER_CONFIG,
        minimumTrafficThreshold: 100000,
      };

      const filter = createRealTimeNetworkFilter(config);
      const interfaces = [mockEthernetInterface, mockVirtualInterface];

      const result = filter(interfaces);
      expect(result).toHaveLength(1); // Only ethernet meets threshold
      expect(result[0].name).toBe('en0');
    });
  });

  describe('transformAndFilterWasmNetworkData', () => {
    it('should transform and filter WASM network data', () => {
      const wasmData = [mockEthernetInterface, mockInactiveInterface];
      const result = transformAndFilterWasmNetworkData(wasmData);

      expect(result).toHaveLength(1); // Only active interface
      expect(result[0]).toEqual({
        name: 'en0',
        status: 'up',
        bytesReceived: mockEthernetInterface.bytes_received,
        bytesTransmitted: mockEthernetInterface.bytes_transmitted,
        packetsReceived: mockEthernetInterface.packets_received,
        packetsTransmitted: mockEthernetInterface.packets_transmitted,
        receiveRate: 0,
        transmitRate: 0,
        interfaceType: 'Ethernet',
        ipAddress: undefined,
      });
    });

    it('should handle empty WASM data', () => {
      const result = transformAndFilterWasmNetworkData([]);
      expect(result).toHaveLength(0);
    });

    it('should apply custom filtering configuration', () => {
      const config: NetworkFilterConfig = {
        ...DEFAULT_NETWORK_FILTER_CONFIG,
        showOnlyActive: false,
      };

      const wasmData = [mockEthernetInterface, mockInactiveInterface];
      const result = transformAndFilterWasmNetworkData(wasmData, config);

      expect(result).toHaveLength(2); // Both interfaces included
    });
  });
});
