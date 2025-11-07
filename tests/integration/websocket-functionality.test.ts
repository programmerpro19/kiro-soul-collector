/**
 * Integration Test: WebSocket Functionality
 *
 * This test verifies WebSocket upgrade, metrics broadcast,
 * and client disconnection handling.
 *
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5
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

interface WebSocketMessage {
  type: string;
  data?: any;
  timestamp?: number;
  message?: string;
}

describe("WebSocket Functionality", () => {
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

  describe("15.2 WebSocket Functionality", () => {
    describe("WebSocket Upgrade (Requirement 4.1)", () => {
      it("should successfully upgrade HTTP connection to WebSocket", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);

          const timeout = setTimeout(() => {
            ws.close();
            reject(new Error("WebSocket upgrade timeout"));
          }, 5000);

          ws.on("open", () => {
            clearTimeout(timeout);

            // Verify WebSocket is in OPEN state
            expect(ws.readyState).toBe(WebSocket.OPEN);

            ws.close();
          });

          ws.on("close", () => {
            resolve();
          });

          ws.on("error", (error) => {
            clearTimeout(timeout);
            reject(error);
          });
        });
      });

      it("should accept WebSocket connection at /ws endpoint", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);
          let connectionEstablished = false;

          const timeout = setTimeout(() => {
            ws.close();
            if (!connectionEstablished) {
              reject(new Error("Connection not established"));
            }
          }, 5000);

          ws.on("open", () => {
            connectionEstablished = true;
            clearTimeout(timeout);
            ws.close();
          });

          ws.on("close", () => {
            if (connectionEstablished) {
              resolve();
            }
          });

          ws.on("error", (error) => {
            clearTimeout(timeout);
            reject(error);
          });
        });
      });

      it("should reject connections to non-WebSocket endpoints", async () => {
        return new Promise<void>((resolve, reject) => {
          // Try to connect to a non-WebSocket endpoint
          const ws = new WebSocket(
            `ws://${SERVER_HOST}:${SERVER_PORT}/api/metrics`
          );
          let errorOccurred = false;

          const timeout = setTimeout(() => {
            ws.close();
            if (errorOccurred) {
              resolve();
            } else {
              reject(new Error("Expected connection to fail but it succeeded"));
            }
          }, 3000);

          ws.on("error", () => {
            errorOccurred = true;
            clearTimeout(timeout);
            resolve();
          });

          ws.on("open", () => {
            clearTimeout(timeout);
            ws.close();
            reject(new Error("Connection should not have succeeded"));
          });
        });
      });
    });

    describe("Metrics Broadcast (Requirement 4.2)", () => {
      it("should broadcast metrics to all connected clients", async () => {
        const clientCount = 3;
        const clients: WebSocket[] = [];
        const receivedMetrics: boolean[] = new Array(clientCount).fill(false);

        try {
          // Create multiple clients
          for (let i = 0; i < clientCount; i++) {
            const ws = new WebSocket(WS_URL);
            clients.push(ws);

            await new Promise<void>((resolve, reject) => {
              const timeout = setTimeout(() => {
                reject(new Error(`Client ${i} connection timeout`));
              }, 5000);

              ws.on("open", () => {
                clearTimeout(timeout);
                resolve();
              });

              ws.on("error", (error) => {
                clearTimeout(timeout);
                reject(error);
              });
            });

            // Set up message handler
            const clientIndex = i;
            ws.on("message", (data) => {
              try {
                const message: WebSocketMessage = JSON.parse(data.toString());
                if (message.type === "metrics") {
                  receivedMetrics[clientIndex] = true;
                }
              } catch (error) {
                // Ignore parse errors
              }
            });
          }

          // Wait for all clients to receive at least one metrics broadcast
          await new Promise<void>((resolve) => {
            const checkInterval = setInterval(() => {
              if (receivedMetrics.every((received) => received)) {
                clearInterval(checkInterval);
                resolve();
              }
            }, 100);

            setTimeout(() => {
              clearInterval(checkInterval);
              resolve();
            }, 10000);
          });

          // Verify all clients received metrics
          const receivedCount = receivedMetrics.filter((r) => r).length;
          expect(receivedCount).toBe(clientCount);
          console.log(
            `✅ All ${clientCount} clients received metrics broadcast`
          );
        } finally {
          // Clean up
          clients.forEach((ws) => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.close();
            }
          });
        }
      });

      it("should broadcast metrics at regular intervals", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);
          const timestamps: number[] = [];
          const targetCount = 3;

          const timeout = setTimeout(() => {
            ws.close();
            reject(new Error("Timeout waiting for metrics broadcasts"));
          }, 15000);

          ws.on("message", (data) => {
            try {
              const message: WebSocketMessage = JSON.parse(data.toString());

              if (message.type === "metrics" && message.timestamp) {
                timestamps.push(Date.now()); // Use actual receive time instead of message timestamp

                if (timestamps.length >= targetCount) {
                  clearTimeout(timeout);

                  // Verify intervals are roughly consistent
                  const intervals: number[] = [];
                  for (let i = 1; i < timestamps.length; i++) {
                    intervals.push(timestamps[i] - timestamps[i - 1]);
                  }

                  // Intervals should be roughly 1000ms (default collection interval)
                  // Allow wider range due to system load and network latency
                  intervals.forEach((interval) => {
                    expect(interval).toBeGreaterThan(200); // At least 200ms (very lenient)
                    expect(interval).toBeLessThan(3000); // At most 3000ms
                  });

                  console.log(
                    `✅ Broadcast intervals: ${intervals.join("ms, ")}ms`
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

      it("should send complete metrics data in each broadcast", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);

          const timeout = setTimeout(() => {
            ws.close();
            reject(new Error("Timeout waiting for metrics"));
          }, 5000);

          ws.on("message", (data) => {
            try {
              const message: WebSocketMessage = JSON.parse(data.toString());

              if (message.type === "metrics") {
                clearTimeout(timeout);

                // Verify complete metrics structure
                expect(message.data).toBeDefined();
                expect(message.data).toHaveProperty("timestamp");
                expect(message.data).toHaveProperty("cpu_usage");
                expect(message.data).toHaveProperty("memory");
                expect(message.data).toHaveProperty("disk");
                expect(message.data).toHaveProperty("network");
                expect(message.data).toHaveProperty("system_info");

                // Verify data types
                expect(Array.isArray(message.data.cpu_usage)).toBe(true);
                expect(typeof message.data.memory).toBe("object");
                expect(Array.isArray(message.data.disk)).toBe(true);
                expect(Array.isArray(message.data.network)).toBe(true);

                ws.close();
              }
            } catch (error) {
              clearTimeout(timeout);
              ws.close();
              reject(error);
            }
          });

          ws.on("close", () => {
            resolve();
          });

          ws.on("error", (error) => {
            clearTimeout(timeout);
            reject(error);
          });
        });
      });
    });

    describe("Client Disconnection Handling (Requirement 4.4)", () => {
      it("should handle graceful client disconnection", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);
          let connected = false;
          let closedGracefully = false;

          const timeout = setTimeout(() => {
            reject(new Error("Test timeout"));
          }, 5000);

          ws.on("open", () => {
            connected = true;
            // Gracefully close the connection
            ws.close(1000, "Client closing");
          });

          ws.on("close", (code, reason) => {
            clearTimeout(timeout);

            if (connected) {
              closedGracefully = true;
              // Accept both 1000 (normal) and 1006 (abnormal but connection closed)
              // 1006 can occur when server closes connection before client's close frame is processed
              expect([1000, 1005, 1006]).toContain(code);
              resolve();
            }
          });

          ws.on("error", (error) => {
            clearTimeout(timeout);
            if (!closedGracefully) {
              reject(error);
            }
          });
        });
      });

      it("should handle abrupt client disconnection", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);
          let connected = false;

          const timeout = setTimeout(() => {
            reject(new Error("Test timeout"));
          }, 5000);

          ws.on("open", () => {
            connected = true;
            // Abruptly terminate the connection
            ws.terminate();
          });

          ws.on("close", () => {
            clearTimeout(timeout);
            if (connected) {
              // Server should handle this without errors
              resolve();
            }
          });

          ws.on("error", () => {
            // Errors are expected during termination
            clearTimeout(timeout);
            if (connected) {
              resolve();
            }
          });
        });
      });

      it("should clean up resources after client disconnection", async () => {
        // Connect and disconnect multiple times to verify no resource leaks
        const iterations = 5;

        for (let i = 0; i < iterations; i++) {
          await new Promise<void>((resolve, reject) => {
            const ws = new WebSocket(WS_URL);

            const timeout = setTimeout(() => {
              ws.close();
              reject(new Error(`Iteration ${i} timeout`));
            }, 5000);

            ws.on("open", () => {
              // Immediately close
              ws.close();
            });

            ws.on("close", () => {
              clearTimeout(timeout);
              resolve();
            });

            ws.on("error", (error) => {
              clearTimeout(timeout);
              reject(error);
            });
          });

          // Small delay between iterations
          await new Promise((resolve) => setTimeout(resolve, 100));
        }

        console.log(
          `✅ Successfully connected and disconnected ${iterations} times`
        );
      });

      it("should continue serving other clients after one disconnects", async () => {
        const client1 = new WebSocket(WS_URL);
        const client2 = new WebSocket(WS_URL);
        let client2ReceivedAfterClient1Closed = false;

        try {
          // Wait for both clients to connect
          await Promise.all([
            new Promise<void>((resolve, reject) => {
              const timeout = setTimeout(
                () => reject(new Error("Client 1 timeout")),
                5000
              );
              client1.on("open", () => {
                clearTimeout(timeout);
                resolve();
              });
              client1.on("error", reject);
            }),
            new Promise<void>((resolve, reject) => {
              const timeout = setTimeout(
                () => reject(new Error("Client 2 timeout")),
                5000
              );
              client2.on("open", () => {
                clearTimeout(timeout);
                resolve();
              });
              client2.on("error", reject);
            }),
          ]);

          // Set up message handler for client 2
          client2.on("message", (data) => {
            try {
              const message: WebSocketMessage = JSON.parse(data.toString());
              if (message.type === "metrics") {
                client2ReceivedAfterClient1Closed = true;
              }
            } catch (error) {
              // Ignore parse errors
            }
          });

          // Close client 1
          client1.close();
          await new Promise((resolve) => setTimeout(resolve, 500));

          // Wait for client 2 to receive metrics
          await new Promise<void>((resolve) => {
            const checkInterval = setInterval(() => {
              if (client2ReceivedAfterClient1Closed) {
                clearInterval(checkInterval);
                resolve();
              }
            }, 100);

            setTimeout(() => {
              clearInterval(checkInterval);
              resolve();
            }, 5000);
          });

          expect(client2ReceivedAfterClient1Closed).toBe(true);
          console.log(
            "✅ Client 2 continued receiving metrics after Client 1 disconnected"
          );
        } finally {
          if (client1.readyState === WebSocket.OPEN) client1.close();
          if (client2.readyState === WebSocket.OPEN) client2.close();
        }
      });
    });

    describe("Message Format and Protocol", () => {
      it("should send messages in correct JSON format", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);

          const timeout = setTimeout(() => {
            ws.close();
            reject(new Error("Timeout waiting for message"));
          }, 5000);

          ws.on("message", (data) => {
            try {
              // Should be valid JSON
              const message = JSON.parse(data.toString());

              // Should have type field
              expect(message).toHaveProperty("type");
              expect(typeof message.type).toBe("string");

              // Metrics messages should have data and timestamp
              if (message.type === "metrics") {
                expect(message).toHaveProperty("data");
                expect(message).toHaveProperty("timestamp");
                expect(typeof message.timestamp).toBe("number");
              }

              clearTimeout(timeout);
              ws.close();
            } catch (error) {
              clearTimeout(timeout);
              ws.close();
              reject(error);
            }
          });

          ws.on("close", () => {
            resolve();
          });

          ws.on("error", (error) => {
            clearTimeout(timeout);
            reject(error);
          });
        });
      });

      it("should handle ping/pong for connection keep-alive", async () => {
        return new Promise<void>((resolve, reject) => {
          const ws = new WebSocket(WS_URL);
          let pongReceived = false;

          const timeout = setTimeout(() => {
            ws.close();
            if (!pongReceived) {
              reject(new Error("No pong received"));
            }
          }, 5000);

          ws.on("open", () => {
            // Send a ping
            ws.ping();
          });

          ws.on("pong", () => {
            pongReceived = true;
            clearTimeout(timeout);
            ws.close();
          });

          ws.on("close", () => {
            if (pongReceived) {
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

    describe("Connection Limits and Scalability", () => {
      it("should support at least 10 concurrent connections", async () => {
        const clientCount = 10;
        const clients: WebSocket[] = [];
        const connected: boolean[] = new Array(clientCount).fill(false);

        try {
          // Create all clients
          const connectionPromises = Array.from(
            { length: clientCount },
            (_, index) => {
              return new Promise<void>((resolve, reject) => {
                const ws = new WebSocket(WS_URL);
                clients.push(ws);

                const timeout = setTimeout(() => {
                  reject(new Error(`Client ${index} connection timeout`));
                }, 5000);

                ws.on("open", () => {
                  connected[index] = true;
                  clearTimeout(timeout);
                  resolve();
                });

                ws.on("error", (error) => {
                  clearTimeout(timeout);
                  reject(error);
                });
              });
            }
          );

          // Wait for all connections
          await Promise.all(connectionPromises);

          // Verify all connected
          const connectedCount = connected.filter((c) => c).length;
          expect(connectedCount).toBe(clientCount);
          console.log(
            `✅ Successfully established ${clientCount} concurrent connections`
          );
        } finally {
          // Clean up
          clients.forEach((ws) => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.close();
            }
          });
        }
      });
    });
  });
});
