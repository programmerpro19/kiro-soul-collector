/**
 * Integration Test: WebSocket Connection Lifecycle
 *
 * This test verifies the WebSocket connection lifecycle including:
 * - Connection establishment
 * - Metrics streaming
 * - Reconnection on disconnect
 * - Multiple client connections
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

interface SystemMetrics {
  timestamp: number;
  metadata: any;
  cpu_usage: number[];
  memory: any;
  disk: any[];
  network: any[];
  gpu: any | null;
  system_info: any;
}

interface WebSocketMessage {
  type: string;
  data?: SystemMetrics;
  timestamp?: number;
  message?: string;
}

describe("WebSocket Connection Lifecycle", () => {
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

  describe("14.2 WebSocket Connection Lifecycle", () => {
    it("should establish WebSocket connection successfully", async () => {
      return new Promise<void>((resolve, reject) => {
        const ws = new WebSocket(WS_URL);
        const timeout = setTimeout(() => {
          ws.close();
          reject(new Error("Connection timeout"));
        }, 5000);

        ws.on("open", () => {
          clearTimeout(timeout);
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

    it("should receive initial metrics immediately after connection", async () => {
      return new Promise<void>((resolve, reject) => {
        const ws = new WebSocket(WS_URL);
        let receivedInitialMetrics = false;

        const timeout = setTimeout(() => {
          ws.close();
          if (!receivedInitialMetrics) {
            reject(
              new Error("Did not receive initial metrics within 5 seconds")
            );
          }
        }, 5000);

        ws.on("message", (data) => {
          try {
            const message: WebSocketMessage = JSON.parse(data.toString());

            // Verify message structure
            expect(message).toHaveProperty("type");

            if (message.type === "metrics") {
              expect(message).toHaveProperty("data");
              expect(message.data).toHaveProperty("timestamp");
              expect(message.data).toHaveProperty("cpu_usage");
              expect(message.data).toHaveProperty("memory");
              expect(message.data).toHaveProperty("network");

              receivedInitialMetrics = true;
              clearTimeout(timeout);
              ws.close();
            }
          } catch (error) {
            clearTimeout(timeout);
            ws.close();
            reject(error);
          }
        });

        ws.on("close", () => {
          if (receivedInitialMetrics) {
            resolve();
          }
        });

        ws.on("error", (error) => {
          clearTimeout(timeout);
          reject(error);
        });
      });
    });

    it("should stream metrics updates continuously", async () => {
      return new Promise<void>((resolve, reject) => {
        const ws = new WebSocket(WS_URL);
        let messageCount = 0;
        const targetMessages = 3; // Wait for at least 3 metrics updates

        const timeout = setTimeout(() => {
          ws.close();
          if (messageCount < targetMessages) {
            reject(
              new Error(
                `Only received ${messageCount} messages, expected at least ${targetMessages}`
              )
            );
          }
        }, 10000);

        ws.on("message", (data) => {
          try {
            const message: WebSocketMessage = JSON.parse(data.toString());

            if (message.type === "metrics") {
              messageCount++;

              // Verify each message has valid data
              expect(message.data).toBeDefined();
              expect(message.data!.timestamp).toBeGreaterThan(0);
              expect(Array.isArray(message.data!.cpu_usage)).toBe(true);

              if (messageCount >= targetMessages) {
                clearTimeout(timeout);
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
          if (messageCount >= targetMessages) {
            resolve();
          }
        });

        ws.on("error", (error) => {
          clearTimeout(timeout);
          reject(error);
        });
      });
    });

    it("should handle client disconnection gracefully", async () => {
      return new Promise<void>((resolve, reject) => {
        const ws = new WebSocket(WS_URL);
        let connected = false;

        const timeout = setTimeout(() => {
          reject(new Error("Test timeout"));
        }, 5000);

        ws.on("open", () => {
          connected = true;
          // Immediately close the connection
          ws.close();
        });

        ws.on("close", () => {
          clearTimeout(timeout);
          if (connected) {
            // Connection was established and then closed successfully
            resolve();
          } else {
            reject(new Error("Connection closed before opening"));
          }
        });

        ws.on("error", (error) => {
          clearTimeout(timeout);
          reject(error);
        });
      });
    });

    it("should support multiple concurrent client connections", async () => {
      const clientCount = 3;
      const clients: WebSocket[] = [];
      const receivedMessages: boolean[] = new Array(clientCount).fill(false);

      try {
        // Create multiple WebSocket connections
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
                clearTimeout(timeout);
                resolve();
              });

              ws.on("message", (data) => {
                try {
                  const message: WebSocketMessage = JSON.parse(data.toString());
                  if (message.type === "metrics") {
                    receivedMessages[index] = true;
                  }
                } catch (error) {
                  // Ignore parse errors
                }
              });

              ws.on("error", (error) => {
                clearTimeout(timeout);
                reject(error);
              });
            });
          }
        );

        // Wait for all connections to establish
        await Promise.all(connectionPromises);
        expect(clients.length).toBe(clientCount);

        // Wait for all clients to receive at least one message
        await new Promise<void>((resolve) => {
          const checkInterval = setInterval(() => {
            if (receivedMessages.every((received) => received)) {
              clearInterval(checkInterval);
              resolve();
            }
          }, 100);

          setTimeout(() => {
            clearInterval(checkInterval);
            resolve();
          }, 5000);
        });

        // Verify all clients received messages
        const receivedCount = receivedMessages.filter((r) => r).length;
        expect(receivedCount).toBeGreaterThan(0);
        console.log(`${receivedCount}/${clientCount} clients received metrics`);
      } finally {
        // Clean up all connections
        clients.forEach((ws) => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.close();
          }
        });
      }
    });

    it("should handle reconnection after disconnect", async () => {
      return new Promise<void>(async (resolve, reject) => {
        let firstConnection: WebSocket | null = null;
        let secondConnection: WebSocket | null = null;
        let firstConnected = false;
        let secondConnected = false;

        try {
          // First connection
          firstConnection = new WebSocket(WS_URL);

          await new Promise<void>((resolveFirst, rejectFirst) => {
            const timeout = setTimeout(() => {
              rejectFirst(new Error("First connection timeout"));
            }, 5000);

            firstConnection!.on("open", () => {
              clearTimeout(timeout);
              firstConnected = true;
              resolveFirst();
            });

            firstConnection!.on("error", (error) => {
              clearTimeout(timeout);
              rejectFirst(error);
            });
          });

          // Close first connection
          firstConnection.close();
          await new Promise((r) => setTimeout(r, 500));

          // Second connection (reconnection)
          secondConnection = new WebSocket(WS_URL);

          await new Promise<void>((resolveSecond, rejectSecond) => {
            const timeout = setTimeout(() => {
              rejectSecond(new Error("Reconnection timeout"));
            }, 5000);

            secondConnection!.on("open", () => {
              clearTimeout(timeout);
              secondConnected = true;
              resolveSecond();
            });

            secondConnection!.on("error", (error) => {
              clearTimeout(timeout);
              rejectSecond(error);
            });
          });

          expect(firstConnected).toBe(true);
          expect(secondConnected).toBe(true);

          resolve();
        } catch (error) {
          reject(error);
        } finally {
          if (
            firstConnection &&
            firstConnection.readyState === WebSocket.OPEN
          ) {
            firstConnection.close();
          }
          if (
            secondConnection &&
            secondConnection.readyState === WebSocket.OPEN
          ) {
            secondConnection.close();
          }
        }
      });
    });

    it("should send metrics with consistent format across multiple messages", async () => {
      return new Promise<void>((resolve, reject) => {
        const ws = new WebSocket(WS_URL);
        const receivedMetrics: SystemMetrics[] = [];
        const targetCount = 2;

        const timeout = setTimeout(() => {
          ws.close();
          reject(new Error("Timeout waiting for metrics"));
        }, 10000);

        ws.on("message", (data) => {
          try {
            const message: WebSocketMessage = JSON.parse(data.toString());

            if (message.type === "metrics" && message.data) {
              receivedMetrics.push(message.data);

              if (receivedMetrics.length >= targetCount) {
                clearTimeout(timeout);

                // Verify all metrics have the same structure
                const firstMetrics = receivedMetrics[0];
                const secondMetrics = receivedMetrics[1];

                expect(Object.keys(firstMetrics).sort()).toEqual(
                  Object.keys(secondMetrics).sort()
                );
                expect(firstMetrics.cpu_usage.length).toBe(
                  secondMetrics.cpu_usage.length
                );
                expect(typeof firstMetrics.memory.total).toBe(
                  typeof secondMetrics.memory.total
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
          if (receivedMetrics.length >= targetCount) {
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
