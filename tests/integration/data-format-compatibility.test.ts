/**
 * Integration Test: Backend-Frontend Data Format Compatibility
 */

import { describe, it, expect, beforeAll } from 'vitest';

const SERVER_PORT = 8081;
const SERVER_HOST = 'localhost';
const BASE_URL = `http://${SERVER_HOST}:${SERVER_PORT}`;

describe('Backend-Frontend Data Format Compatibility', () => {
  beforeAll(async () => {
    console.log(`Checking if server is running on ${BASE_URL}...`);
    
    let retries = 5;
    while (retries > 0) {
      try {
        const response = await fetch(`${BASE_URL}/api/health`, { signal: AbortSignal.timeout(2000) });
        if (response.ok) {
          console.log('✅ Server is ready!');
          return;
        }
      } catch (error) {
        // Server not ready yet
      }
      
      retries--;
      if (retries > 0) {
        console.log(`Waiting for server... (${retries} retries left)`);
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
    
    throw new Error(`❌ Server is not running on ${BASE_URL}.`);
  }, 15000);

  describe('14.1 Data Format Compatibility', () => {
    it('should return valid SystemMetrics from /api/metrics endpoint', async () => {
      const response = await fetch(`${BASE_URL}/api/metrics`);
      expect(response.ok).toBe(true);
      expect(response.headers.get('content-type')).toContain('application/json');

      const data = await response.json();

      expect(data).toHaveProperty('timestamp');
      expect(data).toHaveProperty('metadata');
      expect(data).toHaveProperty('cpu_usage');
      expect(data).toHaveProperty('memory');
      expect(data).toHaveProperty('disk');
      expect(data).toHaveProperty('network');
      expect(data).toHaveProperty('system_info');

      expect(typeof data.timestamp).toBe('number');
      expect(Array.isArray(data.cpu_usage)).toBe(true);
      expect(Array.isArray(data.disk)).toBe(true);
      expect(Array.isArray(data.network)).toBe(true);
    });

    it('should have valid NetworkMetrics structure', async () => {
      const response = await fetch(`${BASE_URL}/api/metrics`);
      const data = await response.json();

      expect(Array.isArray(data.network)).toBe(true);
      
      if (data.network.length > 0) {
        const networkInterface = data.network[0];
        
        expect(networkInterface).toHaveProperty('interface_name');
        expect(networkInterface).toHaveProperty('bytes_received');
        expect(networkInterface).toHaveProperty('bytes_transmitted');
        expect(networkInterface).toHaveProperty('is_up');

        expect(typeof networkInterface.interface_name).toBe('string');
        expect(networkInterface.interface_name.length).toBeGreaterThan(0);
        expect(typeof networkInterface.bytes_received).toBe('number');
        expect(typeof networkInterface.is_up).toBe('boolean');
      }
    });

    it('should serialize and deserialize correctly', async () => {
      const response = await fetch(`${BASE_URL}/api/metrics`);
      const data = await response.json();

      const serialized = JSON.stringify(data);
      expect(serialized.length).toBeGreaterThan(0);

      const deserialized = JSON.parse(serialized);
      expect(deserialized.timestamp).toBe(data.timestamp);
      expect(deserialized.cpu_usage.length).toBe(data.cpu_usage.length);
    });

    it('should have consistent field naming (snake_case)', async () => {
      const response = await fetch(`${BASE_URL}/api/metrics`);
      const data = await response.json();

      expect(data).toHaveProperty('cpu_usage');
      expect(data).toHaveProperty('system_info');
      expect(data.memory).toHaveProperty('usage_percentage');
      
      if (data.network.length > 0) {
        expect(data.network[0]).toHaveProperty('interface_name');
        expect(data.network[0]).toHaveProperty('bytes_received');
      }
    });
  });
});
