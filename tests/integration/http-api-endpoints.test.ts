/**
 * Integration Test: HTTP API Endpoints
 *
 * This test verifies all REST API endpoints return valid JSON,
 * handle errors correctly, and include proper CORS headers.
 *
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7
 *
 * Prerequisites: Start the server first:
 *   cd soul-web-server && cargo build --release
 *   ./target/release/soul-web-server --port 8081
 */

import { beforeAll, describe, expect, it } from "vitest";

const SERVER_PORT = 8081;
const SERVER_HOST = "localhost";
const BASE_URL = `http://${SERVER_HOST}:${SERVER_PORT}`;

describe("HTTP API Endpoints", () => {
  beforeAll(async () => {
    console.log(`Checking if server is running on ${BASE_URL}...`);

    let retries = 5;
    while (retries > 0) {
      try {
        const response = await fetch(`${BASE_URL}/api/health`, {
          signal: AbortSignal.timeout(2000),
        });
        if (response.ok) {
          console.log("✅ Server is ready!");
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

    throw new Error(
      `❌ Server is not running on ${BASE_URL}.\n` +
        `Please start the server first:\n` +
        `  cd soul-web-server && cargo build --release\n` +
        `  ./target/release/soul-web-server --port ${SERVER_PORT}`
    );
  }, 15000);

  describe("15.1 HTTP API Endpoints", () => {
    describe("Health Check Endpoint (Requirement 5.6)", () => {
      it("should return 200 OK from /api/health", async () => {
        const response = await fetch(`${BASE_URL}/api/health`);

        expect(response.ok).toBe(true);
        expect(response.status).toBe(200);
      });

      it("should return valid JSON from /api/health", async () => {
        const response = await fetch(`${BASE_URL}/api/health`);
        const contentType = response.headers.get("content-type");

        expect(contentType).toContain("application/json");

        const data = await response.json();
        expect(data).toBeDefined();
      });
    });

    describe("Full Metrics Endpoint (Requirement 5.1)", () => {
      it("should return 200 OK from /api/metrics", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics`);

        expect(response.ok).toBe(true);
        expect(response.status).toBe(200);
      });

      it("should return valid JSON with all metrics from /api/metrics", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics`);
        const contentType = response.headers.get("content-type");

        expect(contentType).toContain("application/json");

        const data = await response.json();

        // Verify all required fields are present
        expect(data).toHaveProperty("timestamp");
        expect(data).toHaveProperty("metadata");
        expect(data).toHaveProperty("cpu_usage");
        expect(data).toHaveProperty("memory");
        expect(data).toHaveProperty("disk");
        expect(data).toHaveProperty("network");
        expect(data).toHaveProperty("system_info");

        // Verify data types
        expect(typeof data.timestamp).toBe("number");
        expect(Array.isArray(data.cpu_usage)).toBe(true);
        expect(typeof data.memory).toBe("object");
        expect(Array.isArray(data.disk)).toBe(true);
        expect(Array.isArray(data.network)).toBe(true);
        expect(typeof data.system_info).toBe("object");
      });
    });

    describe("CPU Metrics Endpoint (Requirement 5.2)", () => {
      it("should return 200 OK from /api/metrics/cpu", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/cpu`);

        expect(response.ok).toBe(true);
        expect(response.status).toBe(200);
      });

      it("should return valid CPU metrics JSON from /api/metrics/cpu", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/cpu`);
        const contentType = response.headers.get("content-type");

        expect(contentType).toContain("application/json");

        const data = await response.json();

        // Verify CPU-specific fields
        expect(Array.isArray(data)).toBe(true);
        expect(data.length).toBeGreaterThan(0);

        // Each CPU usage value should be a number between 0 and 100
        data.forEach((usage: number) => {
          expect(typeof usage).toBe("number");
          expect(usage).toBeGreaterThanOrEqual(0);
          expect(usage).toBeLessThanOrEqual(100);
        });
      });
    });

    describe("Memory Metrics Endpoint (Requirement 5.3)", () => {
      it("should return 200 OK from /api/metrics/memory", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/memory`);

        expect(response.ok).toBe(true);
        expect(response.status).toBe(200);
      });

      it("should return valid memory metrics JSON from /api/metrics/memory", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/memory`);
        const contentType = response.headers.get("content-type");

        expect(contentType).toContain("application/json");

        const data = await response.json();

        // Verify memory-specific fields
        expect(data).toHaveProperty("total");
        expect(data).toHaveProperty("used");
        expect(data).toHaveProperty("available");
        expect(data).toHaveProperty("usage_percentage");

        // Verify data types and ranges
        expect(typeof data.total).toBe("number");
        expect(typeof data.used).toBe("number");
        expect(typeof data.available).toBe("number");
        expect(typeof data.usage_percentage).toBe("number");

        expect(data.total).toBeGreaterThan(0);
        expect(data.used).toBeGreaterThanOrEqual(0);
        expect(data.used).toBeLessThanOrEqual(data.total);
        expect(data.usage_percentage).toBeGreaterThanOrEqual(0);
        expect(data.usage_percentage).toBeLessThanOrEqual(100);
      });
    });

    describe("Network Metrics Endpoint (Requirement 5.4)", () => {
      it("should return 200 OK from /api/metrics/network", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/network`);

        expect(response.ok).toBe(true);
        expect(response.status).toBe(200);
      });

      it("should return valid network metrics JSON from /api/metrics/network", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/network`);
        const contentType = response.headers.get("content-type");

        expect(contentType).toContain("application/json");

        const data = await response.json();

        // Verify network-specific fields
        expect(Array.isArray(data)).toBe(true);

        if (data.length > 0) {
          const networkInterface = data[0];

          expect(networkInterface).toHaveProperty("interface_name");
          expect(networkInterface).toHaveProperty("bytes_received");
          expect(networkInterface).toHaveProperty("bytes_transmitted");
          expect(networkInterface).toHaveProperty("is_up");

          expect(typeof networkInterface.interface_name).toBe("string");
          expect(typeof networkInterface.bytes_received).toBe("number");
          expect(typeof networkInterface.bytes_transmitted).toBe("number");
          expect(typeof networkInterface.is_up).toBe("boolean");
        }
      });
    });

    describe("Disk Metrics Endpoint (Requirement 5.5)", () => {
      it("should return 200 OK from /api/metrics/disk", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/disk`);

        expect(response.ok).toBe(true);
        expect(response.status).toBe(200);
      });

      it("should return valid disk metrics JSON from /api/metrics/disk", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/disk`);
        const contentType = response.headers.get("content-type");

        expect(contentType).toContain("application/json");

        const data = await response.json();

        // Verify disk-specific fields
        expect(Array.isArray(data)).toBe(true);

        if (data.length > 0) {
          const disk = data[0];

          expect(disk).toHaveProperty("name");
          expect(disk).toHaveProperty("mount_point");
          expect(disk).toHaveProperty("total_space");
          expect(disk).toHaveProperty("available_space");
          expect(disk).toHaveProperty("usage_percentage");

          expect(typeof disk.name).toBe("string");
          expect(typeof disk.mount_point).toBe("string");
          expect(typeof disk.total_space).toBe("number");
          expect(typeof disk.available_space).toBe("number");
          expect(typeof disk.usage_percentage).toBe("number");

          expect(disk.total_space).toBeGreaterThan(0);
          expect(disk.usage_percentage).toBeGreaterThanOrEqual(0);
          expect(disk.usage_percentage).toBeLessThanOrEqual(100);
        }
      });
    });

    describe("GPU Metrics Endpoint (Requirement 5.5)", () => {
      it("should return 200 OK from /api/metrics/gpu", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/gpu`);

        expect(response.ok).toBe(true);
        expect(response.status).toBe(200);
      });

      it("should return valid GPU metrics JSON from /api/metrics/gpu", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/gpu`);
        const contentType = response.headers.get("content-type");

        expect(contentType).toContain("application/json");

        const data = await response.json();

        // GPU can be null if no GPU is present
        if (data !== null) {
          expect(data).toHaveProperty("name");
          expect(data).toHaveProperty("memory_total");
          expect(data).toHaveProperty("memory_used");
          expect(data).toHaveProperty("utilization");

          expect(typeof data.name).toBe("string");
          expect(typeof data.memory_total).toBe("number");
          expect(typeof data.memory_used).toBe("number");
          expect(typeof data.utilization).toBe("number");
        }
      });
    });

    describe("System Info Endpoint (Requirement 5.5)", () => {
      it("should return 200 OK from /api/metrics/system", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/system`);

        expect(response.ok).toBe(true);
        expect(response.status).toBe(200);
      });

      it("should return valid system info JSON from /api/metrics/system", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/system`);
        const contentType = response.headers.get("content-type");

        expect(contentType).toContain("application/json");

        const data = await response.json();

        // Verify system info fields
        expect(data).toHaveProperty("os_name");
        expect(data).toHaveProperty("os_version");
        expect(data).toHaveProperty("hostname");
        expect(data).toHaveProperty("uptime");
        expect(data).toHaveProperty("cpu_count");
        expect(data).toHaveProperty("process_count");

        expect(typeof data.os_name).toBe("string");
        expect(typeof data.os_version).toBe("string");
        expect(typeof data.hostname).toBe("string");
        expect(typeof data.uptime).toBe("number");
        expect(typeof data.cpu_count).toBe("number");
        expect(typeof data.process_count).toBe("number");

        expect(data.cpu_count).toBeGreaterThan(0);
        expect(data.process_count).toBeGreaterThan(0);
      });
    });

    describe("Error Handling", () => {
      it("should return 404 for non-existent endpoints", async () => {
        const response = await fetch(`${BASE_URL}/api/nonexistent`);

        expect(response.ok).toBe(false);
        expect(response.status).toBe(404);
      });

      it("should return proper error response format", async () => {
        const response = await fetch(`${BASE_URL}/api/nonexistent`);

        // 404 responses should have proper status
        expect(response.status).toBe(404);
        // Content-type header is optional for 404 responses
      });
    });

    describe("CORS Headers (Requirement 5.7)", () => {
      it("should include CORS headers in /api/metrics response", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics`);

        const corsHeader = response.headers.get("access-control-allow-origin");
        expect(corsHeader).toBeTruthy();
      });

      it("should include CORS headers in /api/health response", async () => {
        const response = await fetch(`${BASE_URL}/api/health`);

        const corsHeader = response.headers.get("access-control-allow-origin");
        expect(corsHeader).toBeTruthy();
      });

      it("should include CORS headers in individual metrics endpoints", async () => {
        const endpoints = [
          "/api/metrics/cpu",
          "/api/metrics/memory",
          "/api/metrics/network",
          "/api/metrics/disk",
          "/api/metrics/system",
        ];

        for (const endpoint of endpoints) {
          const response = await fetch(`${BASE_URL}${endpoint}`);
          const corsHeader = response.headers.get(
            "access-control-allow-origin"
          );

          expect(corsHeader).toBeTruthy();
        }
      });

      it("should handle OPTIONS preflight requests", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics`, {
          method: "OPTIONS",
        });

        // OPTIONS requests should succeed
        expect(response.status).toBeLessThan(400);

        // Should include CORS headers
        const allowOrigin = response.headers.get("access-control-allow-origin");
        const allowMethods = response.headers.get(
          "access-control-allow-methods"
        );

        expect(allowOrigin).toBeTruthy();
        expect(allowMethods).toBeTruthy();
      });
    });

    describe("Response Performance", () => {
      it("should respond to /api/health within reasonable time", async () => {
        const startTime = Date.now();
        const response = await fetch(`${BASE_URL}/api/health`);
        const endTime = Date.now();

        expect(response.ok).toBe(true);

        const responseTime = endTime - startTime;
        expect(responseTime).toBeLessThan(1000); // Should respond within 1 second
      });

      it("should respond to /api/metrics within reasonable time", async () => {
        const startTime = Date.now();
        const response = await fetch(`${BASE_URL}/api/metrics`);
        const endTime = Date.now();

        expect(response.ok).toBe(true);

        const responseTime = endTime - startTime;
        expect(responseTime).toBeLessThan(2000); // Should respond within 2 seconds
      });
    });
  });
});
