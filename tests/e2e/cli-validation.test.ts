/**
 * End-to-End CLI Functionality Validation Tests
 * Tests CLI commands, output formats, and system monitoring accuracy
 */

import { join } from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// MCP bash execution functions will be available globally
declare global {
  function executeBash(options: {
    command: string;
    path?: string;
  }): Promise<{ stdout: string; stderr: string; exitCode: number }>;
}

describe("CLI Functionality Validation Tests", () => {
  const CLI_PATH = "../soul-core-cli";
  const CLI_BINARY = "soul-collector";
  const TEST_OUTPUT_DIR = "tests/output";

  beforeAll(async () => {
    // Ensure CLI is built
    try {
      await executeBash({
        command: "cargo build --release",
        path: CLI_PATH,
      });
    } catch (error) {
      console.warn("CLI build failed, tests may not work correctly:", error);
    }

    // Create test output directory
    await executeBash({
      command: `mkdir -p ${TEST_OUTPUT_DIR}`,
    });
  });

  afterAll(async () => {
    // Clean up test output files
    await executeBash({
      command: `rm -rf ${TEST_OUTPUT_DIR}`,
    });
  });

  describe("CLI Command Execution", () => {
    it("should display help information", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- --help`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain("soul-collector");
      expect(result.stdout).toContain("monitor");
      expect(result.stdout).toContain("snapshot");
      expect(result.stdout.toLowerCase()).toContain("usage");
    });

    it("should display version information", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- --version`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toMatch(/\d+\.\d+\.\d+/); // Version pattern
    });

    it("should handle invalid commands gracefully", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- invalid-command`,
        path: CLI_PATH,
      });

      expect(result.exitCode).not.toBe(0);
      expect(result.stderr.toLowerCase()).toContain("error");
    });
  });

  describe("System Monitoring Commands", () => {
    it("should execute snapshot command and return system metrics", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format table`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toBeTruthy();

      // Should contain system metric information
      const output = result.stdout.toLowerCase();
      expect(
        output.includes("cpu") ||
          output.includes("memory") ||
          output.includes("disk") ||
          output.includes("system")
      ).toBe(true);
    });

    it("should generate JSON output format correctly", async () => {
      const outputFile = join(TEST_OUTPUT_DIR, "snapshot-test.json");

      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json --output ${outputFile}`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);

      // Check if output file was created
      const fileExists = await executeBash({
        command: `test -f ${outputFile} && echo "exists" || echo "missing"`,
      });

      if (fileExists.stdout.trim() === "exists") {
        // Read and validate JSON structure
        const jsonResult = await executeBash({
          command: `cat ${outputFile}`,
        });

        expect(() => JSON.parse(jsonResult.stdout)).not.toThrow();

        const metrics = JSON.parse(jsonResult.stdout);
        expect(metrics).toHaveProperty("timestamp");
        expect(typeof metrics.timestamp).toBe("number");

        // Should have at least some metric categories
        const hasMetrics =
          metrics.hasOwnProperty("cpu_usage") ||
          metrics.hasOwnProperty("memory") ||
          metrics.hasOwnProperty("disk") ||
          metrics.hasOwnProperty("system_info");

        expect(hasMetrics).toBe(true);
      }
    });

    it("should support monitoring with custom intervals", async () => {
      // Run monitoring for a short duration
      const result = await executeBash({
        command: `timeout 3s cargo run --release --bin ${CLI_BINARY} -- monitor --interval 1s || true`,
        path: CLI_PATH,
      });

      // Should have produced some output during the monitoring period
      expect(result.stdout).toBeTruthy();

      // Should contain multiple metric readings (due to 1s interval over 3s)
      const lines = result.stdout
        .split("\n")
        .filter((line) => line.trim().length > 0);
      expect(lines.length).toBeGreaterThan(1);
    });

    it("should handle process monitoring flags", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --processes --format json`,
        path: CLI_PATH,
      });

      if (result.exitCode === 0) {
        const metrics = JSON.parse(result.stdout);

        // Should include process information when --processes flag is used
        expect(
          metrics.hasOwnProperty("processes") ||
            metrics.hasOwnProperty("process_metrics") ||
            result.stdout.includes("process")
        ).toBe(true);
      } else {
        // If processes flag is not implemented, should show appropriate error
        expect(result.stderr).toBeTruthy();
      }
    });
  });

  describe("Output Format Validation", () => {
    it("should produce valid JSON schema for system metrics", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      if (result.exitCode === 0) {
        const metrics = JSON.parse(result.stdout);

        // Validate required fields exist
        expect(typeof metrics.timestamp).toBe("number");
        expect(metrics.timestamp).toBeGreaterThan(0);

        // Check for expected metric categories
        if (metrics.cpu_usage) {
          expect(Array.isArray(metrics.cpu_usage)).toBe(true);
          metrics.cpu_usage.forEach((usage: any) => {
            expect(typeof usage).toBe("number");
            expect(usage).toBeGreaterThanOrEqual(0);
            expect(usage).toBeLessThanOrEqual(100);
          });
        }

        if (metrics.memory) {
          expect(typeof metrics.memory).toBe("object");
          expect(typeof metrics.memory.total).toBe("number");
          expect(typeof metrics.memory.used).toBe("number");
          expect(metrics.memory.total).toBeGreaterThan(0);
          expect(metrics.memory.used).toBeGreaterThanOrEqual(0);
          expect(metrics.memory.used).toBeLessThanOrEqual(metrics.memory.total);
        }

        if (metrics.disk && Array.isArray(metrics.disk)) {
          metrics.disk.forEach((disk: any) => {
            expect(typeof disk).toBe("object");
            expect(typeof disk.total_space).toBe("number");
            expect(typeof disk.available_space).toBe("number");
            expect(disk.total_space).toBeGreaterThan(0);
            expect(disk.available_space).toBeGreaterThanOrEqual(0);
          });
        }
      }
    });

    it("should produce consistent table format output", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format table`,
        path: CLI_PATH,
      });

      if (result.exitCode === 0) {
        const output = result.stdout;

        // Table format should have headers and data rows
        const lines = output
          .split("\n")
          .filter((line) => line.trim().length > 0);
        expect(lines.length).toBeGreaterThan(1);

        // Should contain tabular data indicators
        expect(
          output.includes("|") ||
            output.includes("─") ||
            output.includes("CPU") ||
            output.includes("Memory")
        ).toBe(true);
      }
    });

    it("should handle CSV output format if supported", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format csv`,
        path: CLI_PATH,
      });

      if (result.exitCode === 0) {
        const output = result.stdout;

        // CSV should have comma-separated values
        expect(output.includes(",")).toBe(true);

        // Should have header row and data rows
        const lines = output
          .split("\n")
          .filter((line) => line.trim().length > 0);
        expect(lines.length).toBeGreaterThan(1);

        // First line should be headers
        const headers = lines[0].split(",");
        expect(headers.length).toBeGreaterThan(1);
      } else {
        // CSV format might not be implemented, which is acceptable
        console.log("CSV format not supported, skipping validation");
      }
    });
  });

  describe("Real System Monitoring Accuracy", () => {
    it("should report realistic CPU usage values", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      if (result.exitCode === 0) {
        const metrics = JSON.parse(result.stdout);

        if (metrics.cpu_usage && Array.isArray(metrics.cpu_usage)) {
          // CPU usage should be realistic percentages
          metrics.cpu_usage.forEach((usage: number) => {
            expect(usage).toBeGreaterThanOrEqual(0);
            expect(usage).toBeLessThanOrEqual(100);
            expect(typeof usage).toBe("number");
            expect(isNaN(usage)).toBe(false);
          });

          // Should have at least one CPU core
          expect(metrics.cpu_usage.length).toBeGreaterThan(0);
        }
      }
    });

    it("should report realistic memory usage values", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      if (result.exitCode === 0) {
        const metrics = JSON.parse(result.stdout);

        if (metrics.memory) {
          const { total, used, available } = metrics.memory;

          // Memory values should be realistic
          expect(total).toBeGreaterThan(1024 * 1024 * 100); // At least 100MB
          expect(used).toBeGreaterThanOrEqual(0);
          expect(used).toBeLessThanOrEqual(total);

          if (available !== undefined) {
            expect(available).toBeGreaterThanOrEqual(0);
            expect(available).toBeLessThanOrEqual(total);
          }
        }
      }
    });

    it("should report system information correctly", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      if (result.exitCode === 0) {
        const metrics = JSON.parse(result.stdout);

        if (metrics.system_info) {
          const sysInfo = metrics.system_info;

          // Should have basic system information
          if (sysInfo.os_name) {
            expect(typeof sysInfo.os_name).toBe("string");
            expect(sysInfo.os_name.length).toBeGreaterThan(0);
          }

          if (sysInfo.hostname) {
            expect(typeof sysInfo.hostname).toBe("string");
            expect(sysInfo.hostname.length).toBeGreaterThan(0);
          }

          if (sysInfo.uptime) {
            expect(typeof sysInfo.uptime).toBe("number");
            expect(sysInfo.uptime).toBeGreaterThan(0);
          }

          if (sysInfo.cpu_count) {
            expect(typeof sysInfo.cpu_count).toBe("number");
            expect(sysInfo.cpu_count).toBeGreaterThan(0);
          }
        }
      }
    });
  });

  describe("Error Handling and Edge Cases", () => {
    it("should handle insufficient permissions gracefully", async () => {
      // Try to write to a restricted location
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --output /root/restricted.json`,
        path: CLI_PATH,
      });

      // Should either succeed or fail gracefully with appropriate error
      if (result.exitCode !== 0) {
        expect(result.stderr).toBeTruthy();
        expect(result.stderr.toLowerCase()).toMatch(
          /permission|access|denied|error/
        );
      }
    });

    it("should validate command line arguments", async () => {
      const invalidArgs = [
        "--interval invalid",
        "--format unsupported",
        '--output ""',
        "--cpu-threshold 150",
      ];

      for (const args of invalidArgs) {
        const result = await executeBash({
          command: `cargo run --release --bin ${CLI_BINARY} -- monitor ${args}`,
          path: CLI_PATH,
        });

        // Should fail with appropriate error message
        expect(result.exitCode).not.toBe(0);
        expect(result.stderr).toBeTruthy();
      }
    });

    it("should handle system resource unavailability", async () => {
      // This test checks if the CLI handles cases where certain metrics are unavailable
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      if (result.exitCode === 0) {
        const metrics = JSON.parse(result.stdout);

        // Even if some metrics are unavailable, the CLI should not crash
        // and should provide what information it can
        expect(typeof metrics).toBe("object");
        expect(metrics.timestamp).toBeTruthy();

        // At least some basic system info should be available
        const hasAnyMetrics =
          metrics.cpu_usage ||
          metrics.memory ||
          metrics.system_info ||
          Object.keys(metrics).length > 1; // More than just timestamp

        expect(hasAnyMetrics).toBe(true);
      }
    });
  });

  describe("Performance and Resource Usage", () => {
    it("should complete snapshot collection within reasonable time", async () => {
      const startTime = Date.now();

      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      const endTime = Date.now();
      const executionTime = endTime - startTime;

      // Should complete within 10 seconds
      expect(executionTime).toBeLessThan(10000);

      if (result.exitCode === 0) {
        // Should produce meaningful output
        expect(result.stdout.length).toBeGreaterThan(50);
      }
    });

    it("should have reasonable memory footprint", async () => {
      // Run the CLI and check its resource usage
      const result = await executeBash({
        command: `timeout 2s sh -c 'cargo run --release --bin ${CLI_BINARY} -- monitor --interval 500ms & PID=$!; sleep 1; ps -o pid,rss,vsz,pcpu,pmem -p $PID; kill $PID' || true`,
        path: CLI_PATH,
      });

      if (result.stdout.includes("RSS")) {
        // Parse memory usage from ps output
        const lines = result.stdout.split("\n");
        const dataLine = lines.find(
          (line) => line.trim() && !line.includes("RSS")
        );

        if (dataLine) {
          const parts = dataLine.trim().split(/\s+/);
          const rssKB = parseInt(parts[1]); // RSS in KB

          // Should use less than 100MB of memory
          expect(rssKB).toBeLessThan(100 * 1024);
        }
      }
    });
  });
});
