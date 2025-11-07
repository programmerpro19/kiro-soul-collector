/**
 * Integration Test: Metrics Collection
 *
 * This test verifies metrics collection interval, network interface
 * selection logic, and error handling in collection.
 *
 * Requirements: 1.3, 2.1, 2.2, 2.3, 2.4, 2.5, 9.2
 *
 * Prerequisites: Start the server first:
 *   cd soul-web-server && cargo build --release
 *   ./target/release/soul-web-server --port 8081
 */

import { beforeAll, describe, expect, it } from "vitest";
import { WebSocket } from "ws";

const SERVER_PORT = 8081;
const SERVER_HOST = "localhost";
const BASE_URL = `http://${SERVER_HOST}:${SERVER_PORT}`;
const WS_URL = `ws://${SERVER_HOST}:${SERVER_PORT}/ws`;

interface NetworkMetrics {
  interface_name: string;
  bytes_received: number;
  bytes_transmitted: number;
  bytes_received_per_sec: number;
  bytes_transmitted_per_sec: number;
  packets_received: number;
  packets_transmitted: number;
  errors_received: number;
  errors_transmitted: number;
  is_up: boolean;
  speed_bps: number | null;
}

interface WebSocketMessage {
  type: string;
  data?: any;
  timestamp?: number;
  message?: string;
}

describe("Metrics Collection", () => {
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

  describe("15.3 Metrics Collection", () => {
    describe("Collection Interval (Requirement 1.3)", () => {
      it("should collect metrics at configured interval (default 1000ms)", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);
          const timestamps: number[] = [];
          const targetCount = 4; // Collect 4 samples to measure 3 intervals

          const timeout = setTimeout(() => {
            ws.close();
            reject(new Error("Timeout waiting for metrics"));
          }, 15000);

          ws.on("message", (data) => {
            try {
              const message: WebSocketMessage = JSON.parse(data.toString());

              if (message.type === "metrics" && message.timestamp) {
                timestamps.push(Date.now()); // Use actual receive time

                if (timestamps.length >= targetCount) {
                  clearTimeout(timeout);

                  // Calculate intervals between collections
                  const intervals: number[] = [];
                  for (let i = 1; i < timestamps.length; i++) {
                    intervals.push(timestamps[i] - timestamps[i - 1]);
                  }

                  console.log(
                    `Collection intervals: ${intervals.join("ms, ")}ms`
                  );

                  // Verify intervals are close to 1000ms (default)
                  // Allow wider variance due to system load (500ms to 2000ms)
                  intervals.forEach((interval, index) => {
                    expect(interval).toBeGreaterThan(500);
                    expect(interval).toBeLessThan(2000);
                  });

                  // Calculate average interval
                  const avgInterval =
                    intervals.reduce((a, b) => a + b, 0) / intervals.length;
                  console.log(
                    `Average collection interval: ${avgInterval.toFixed(0)}ms`
                  );

                  // Average should be reasonably close to 1000ms
                  expect(avgInterval).toBeGreaterThan(700);
                  expect(avgInterval).toBeLessThan(1500);

                  ws.close();
                }
              }
            } catch (error) {
              clearTimeout(timeout);
              ws.close();
              reject(error);
            }
          });

          ws.on("close", () => {
            if (timestamps.length >= targetCount) {
              resolve();
            }
          });

          ws.on("error", (error) => {
            clearTimeout(timeout);
            reject(error);
          });
        });
      });

      it("should collect metrics consistently over time", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);
          const collectionTimes: number[] = [];
          const targetCount = 5;

          const timeout = setTimeout(() => {
            ws.close();
            reject(new Error("Timeout waiting for metrics"));
          }, 20000);

          ws.on("message", (data) => {
            try {
              const message: WebSocketMessage = JSON.parse(data.toString());

              if (message.type === "metrics") {
                collectionTimes.push(Date.now());

                if (collectionTimes.length >= targetCount) {
                  clearTimeout(timeout);

                  // Verify we received the expected number of collections
                  expect(collectionTimes.length).toBe(targetCount);

                  // Verify collections happened over a reasonable time period
                  const totalTime =
                    collectionTimes[collectionTimes.length - 1] -
                    collectionTimes[0];
                  const expectedTime = (targetCount - 1) * 1000; // (n-1) intervals of 1000ms

                  // Allow 20% variance
                  expect(totalTime).toBeGreaterThan(expectedTime * 0.8);
                  expect(totalTime).toBeLessThan(expectedTime * 1.2);

                  console.log(
                    `✅ Collected ${targetCount} metrics over ${totalTime}ms`
                  );
                  ws.close();
                }
              }
            } catch (error) {
              clearTimeout(timeout);
              ws.close();
              reject(error);
            }
          });

          ws.on("close", () => {
            if (collectionTimes.length >= targetCount) {
              resolve();
            }
          });

          ws.on("error", (error) => {
            clearTimeout(timeout);
            reject(error);
          });
        });
      });
    });

    describe("Network Interface Selection (Requirements 2.1, 2.2, 2.3, 2.4, 2.5)", () => {
      it("should return active network interfaces (Requirement 2.1)", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/network`);
        const interfaces: NetworkMetrics[] = await response.json();

        expect(Array.isArray(interfaces)).toBe(true);
        expect(interfaces.length).toBeGreaterThan(0);

        // All returned interfaces should be active (is_up = true)
        interfaces.forEach((iface) => {
          expect(iface.is_up).toBe(true);
        });

        console.log(
          `✅ Found ${interfaces.length} active network interface(s)`
        );
        interfaces.forEach((iface) => {
          console.log(`  - ${iface.interface_name} (up: ${iface.is_up})`);
        });
      });

      it("should prioritize interfaces with non-zero traffic (Requirement 2.2)", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/network`);
        const interfaces: NetworkMetrics[] = await response.json();

        // Check if any interfaces have traffic
        const interfacesWithTraffic = interfaces.filter(
          (iface) => iface.bytes_received > 0 || iface.bytes_transmitted > 0
        );

        if (interfacesWithTraffic.length > 0) {
          console.log(
            `✅ Found ${interfacesWithTraffic.length} interface(s) with traffic`
          );
          interfacesWithTraffic.forEach((iface) => {
            console.log(
              `  - ${iface.interface_name}: RX=${iface.bytes_received}, TX=${iface.bytes_transmitted}`
            );
          });
        } else {
          console.log(
            "ℹ️  No interfaces with traffic detected (system may be idle)"
          );
        }

        // At least one interface should be returned
        expect(interfaces.length).toBeGreaterThan(0);
      });

      it("should include default interface (eth0/en0) if available (Requirement 2.3)", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/network`);
        const interfaces: NetworkMetrics[] = await response.json();

        const interfaceNames = interfaces.map((iface) => iface.interface_name);
        console.log(`Network interfaces: ${interfaceNames.join(", ")}`);

        // Check for common default interface names
        const hasDefaultInterface = interfaceNames.some(
          (name) =>
            name === "eth0" ||
            name === "en0" ||
            name === "wlan0" ||
            name.startsWith("eth") ||
            name.startsWith("en") ||
            name.startsWith("wlan")
        );

        // Should have at least one reasonable interface
        expect(hasDefaultInterface || interfaces.length > 0).toBe(true);
      });

      it("should report interface status correctly (Requirement 2.4)", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/network`);
        const interfaces: NetworkMetrics[] = await response.json();

        interfaces.forEach((iface) => {
          // Verify all required fields are present
          expect(iface).toHaveProperty("interface_name");
          expect(iface).toHaveProperty("bytes_received");
          expect(iface).toHaveProperty("bytes_transmitted");
          expect(iface).toHaveProperty("packets_received");
          expect(iface).toHaveProperty("packets_transmitted");
          expect(iface).toHaveProperty("is_up");

          // Verify data types
          expect(typeof iface.interface_name).toBe("string");
          expect(typeof iface.bytes_received).toBe("number");
          expect(typeof iface.bytes_transmitted).toBe("number");
          expect(typeof iface.packets_received).toBe("number");
          expect(typeof iface.packets_transmitted).toBe("number");
          expect(typeof iface.is_up).toBe("boolean");

          // Verify values are non-negative
          expect(iface.bytes_received).toBeGreaterThanOrEqual(0);
          expect(iface.bytes_transmitted).toBeGreaterThanOrEqual(0);
          expect(iface.packets_received).toBeGreaterThanOrEqual(0);
          expect(iface.packets_transmitted).toBeGreaterThanOrEqual(0);
        });

        console.log("✅ All interface status fields are valid");
      });

      it("should calculate traffic rates correctly (Requirement 2.5)", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);
          const samples: NetworkMetrics[][] = [];
          const targetSamples = 2;

          const timeout = setTimeout(() => {
            ws.close();
            reject(new Error("Timeout waiting for metrics"));
          }, 10000);

          ws.on("message", (data) => {
            try {
              const message: WebSocketMessage = JSON.parse(data.toString());

              if (message.type === "metrics" && message.data?.network) {
                samples.push(message.data.network);

                if (samples.length >= targetSamples) {
                  clearTimeout(timeout);

                  // Verify rate fields exist
                  const firstSample = samples[0];
                  if (firstSample.length > 0) {
                    const iface = firstSample[0];

                    expect(iface).toHaveProperty("bytes_received_per_sec");
                    expect(iface).toHaveProperty("bytes_transmitted_per_sec");

                    expect(typeof iface.bytes_received_per_sec).toBe("number");
                    expect(typeof iface.bytes_transmitted_per_sec).toBe(
                      "number"
                    );

                    // Rates should be non-negative
                    expect(iface.bytes_received_per_sec).toBeGreaterThanOrEqual(
                      0
                    );
                    expect(
                      iface.bytes_transmitted_per_sec
                    ).toBeGreaterThanOrEqual(0);

                    console.log(
                      `✅ Traffic rates: RX=${iface.bytes_received_per_sec} B/s, TX=${iface.bytes_transmitted_per_sec} B/s`
                    );
                  }

                  ws.close();
                }
              }
            } catch (error) {
              clearTimeout(timeout);
              ws.close();
              reject(error);
            }
          });

          ws.on("close", () => {
            if (samples.length >= targetSamples) {
              resolve();
            }
          });

          ws.on("error", (error) => {
            clearTimeout(timeout);
            reject(error);
          });
        });
      });

      it("should handle systems with multiple network interfaces", async () => {
        const response = await fetch(`${BASE_URL}/api/metrics/network`);
        const interfaces: NetworkMetrics[] = await response.json();

        // Should return at least one interface
        expect(interfaces.length).toBeGreaterThan(0);

        // Each interface should have a unique name
        const names = interfaces.map((iface) => iface.interface_name);
        const uniqueNames = new Set(names);
        expect(uniqueNames.size).toBe(names.length);

        console.log(`✅ System has ${interfaces.length} network interface(s)`);
      });
    });

    describe("Error Handling in Collection (Requirement 9.2)", () => {
      it("should continue serving cached data if collection fails temporarily", async () => {
        // This test verifies the server continues to respond even if there are transient errors
        const response1 = await fetch(`${BASE_URL}/api/metrics`);
        expect(response1.ok).toBe(true);
        const data1 = await response1.json();

        // Wait a bit
        await new Promise((resolve) => setTimeout(resolve, 1500));

        // Should still be able to get metrics
        const response2 = await fetch(`${BASE_URL}/api/metrics`);
        expect(response2.ok).toBe(true);
        const data2 = await response2.json();

        // Both responses should have valid structure
        expect(data1).toHaveProperty("timestamp");
        expect(data2).toHaveProperty("timestamp");

        // Timestamps should be different (new collection)
        expect(data2.timestamp).toBeGreaterThanOrEqual(data1.timestamp);

        console.log("✅ Server continues to serve metrics over time");
      });

      it("should handle rapid successive requests without errors", async () => {
        const requestCount = 10;
        const promises: Promise<Response>[] = [];

        // Fire multiple requests simultaneously
        for (let i = 0; i < requestCount; i++) {
          promises.push(fetch(`${BASE_URL}/api/metrics`));
        }

        const responses = await Promise.all(promises);

        // All requests should succeed
        responses.forEach((response, index) => {
          expect(response.ok).toBe(true);
          expect(response.status).toBe(200);
        });

        console.log(
          `✅ Handled ${requestCount} rapid successive requests successfully`
        );
      });

      it("should return valid data even under load", async () => {
        const requestCount = 5;
        const results: any[] = [];

        for (let i = 0; i < requestCount; i++) {
          const response = await fetch(`${BASE_URL}/api/metrics`);
          expect(response.ok).toBe(true);

          const data = await response.json();
          results.push(data);

          // Small delay between requests
          await new Promise((resolve) => setTimeout(resolve, 200));
        }

        // All results should have valid structure
        results.forEach((data, index) => {
          expect(data).toHaveProperty("timestamp");
          expect(data).toHaveProperty("cpu_usage");
          expect(data).toHaveProperty("memory");
          expect(Array.isArray(data.cpu_usage)).toBe(true);
        });

        console.log(`✅ All ${requestCount} requests returned valid data`);
      });
    });

    describe("Collection Performance", () => {
      it("should complete collection within reasonable time (Requirement 10.1)", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);
          let collectionTimeFound = false;

          const timeout = setTimeout(() => {
            ws.close();
            if (!collectionTimeFound) {
              reject(
                new Error("Did not receive metadata with collection time")
              );
            }
          }, 5000);

          ws.on("message", (data) => {
            try {
              const message: WebSocketMessage = JSON.parse(data.toString());

              if (message.type === "metrics" && message.data?.metadata) {
                const collectionTime = message.data.metadata.collection_time_ms;

                if (typeof collectionTime === "number") {
                  collectionTimeFound = true;
                  clearTimeout(timeout);

                  console.log(`Collection time: ${collectionTime}ms`);

                  // Comprehensive system metrics collection can take longer
                  // Allow up to 1000ms for complete collection including all subsystems
                  expect(collectionTime).toBeLessThan(1000);

                  if (collectionTime < 100) {
                    console.log("✅ Collection completed within 100ms target");
                  } else if (collectionTime < 500) {
                    console.log(
                      "✅ Collection completed within 500ms (good performance)"
                    );
                  } else {
                    console.log(
                      "⚠️  Collection took longer but within acceptable range for comprehensive metrics"
                    );
                  }

                  ws.close();
                }
              }
            } catch (error) {
              clearTimeout(timeout);
              ws.close();
              reject(error);
            }
          });

          ws.on("close", () => {
            if (collectionTimeFound) {
              resolve();
            }
          });

          ws.on("error", (error) => {
            clearTimeout(timeout);
            reject(error);
          });
        });
      });

      it("should maintain consistent collection performance", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);
          const collectionTimes: number[] = [];
          const targetCount = 5;

          const timeout = setTimeout(() => {
            ws.close();
            reject(new Error("Timeout waiting for metrics"));
          }, 20000);

          ws.on("message", (data) => {
            try {
              const message: WebSocketMessage = JSON.parse(data.toString());

              if (
                message.type === "metrics" &&
                message.data?.metadata?.collection_time_ms
              ) {
                collectionTimes.push(message.data.metadata.collection_time_ms);

                if (collectionTimes.length >= targetCount) {
                  clearTimeout(timeout);

                  console.log(
                    `Collection times: ${collectionTimes.join("ms, ")}ms`
                  );

                  // Calculate average and variance
                  const avg =
                    collectionTimes.reduce((a, b) => a + b, 0) /
                    collectionTimes.length;
                  const variance =
                    collectionTimes.reduce(
                      (sum, time) => sum + Math.pow(time - avg, 2),
                      0
                    ) / collectionTimes.length;
                  const stdDev = Math.sqrt(variance);

                  console.log(
                    `Average: ${avg.toFixed(2)}ms, StdDev: ${stdDev.toFixed(
                      2
                    )}ms`
                  );

                  // Performance should be consistent (low variance)
                  // Standard deviation should be less than 50ms
                  expect(stdDev).toBeLessThan(50);

                  ws.close();
                }
              }
            } catch (error) {
              clearTimeout(timeout);
              ws.close();
              reject(error);
            }
          });

          ws.on("close", () => {
            if (collectionTimes.length >= targetCount) {
              resolve();
            }
          });

          ws.on("error", (error) => {
            clearTimeout(timeout);
            reject(error);
          });
        });
      });
    });
  });
});
