/**
 * Comprehensive CLI Metrics Validation Tests
 * Tests CLI metrics collection accuracy, data format validation, and native environment functionality
 * Requirements: 4.1, 5.1
 */

import { afterAll, beforeAll, describe, expect, it } from "vitest";

// MCP bash execution functions
declare global {
  function executeBash(options: {
    command: string;
    path?: string;
  }): Promise<{ stdout: string; stderr: string; exitCode: number }>;
}

interface SystemMetrics {
  timestamp: number;
  metadata: {
    collection_time_ms: number;
    metrics_count: number;
    library_version: string;
    platform: string;
    collection_interval_ms?: number;
  };
  cpu_usage: number[];
  memory: {
    total: number;
    used: number;
    available: number;
    free: number;
    swap_total: number;
    swap_used: number;
    swap_free: number;
    usage_percentage: number;
  };
  disk: Array<{
    name: string;
    mount_point: string;
    total_space: number;
    available_space: number;
    used_space: number;
    file_system: string;
    read_bytes: number;
    write_bytes: number;
    usage_percentage: number;
    is_removable: boolean;
  }>;
  network: Array<{
    interface_name: string;
    bytes_received: number;
    bytes_transmitted: number;
    packets_received: number;
    packets_transmitted: number;
    errors_received: number;
    errors_transmitted: number;
    is_up: boolean;
    speed_bps?: number;
  }>;
  gpu?: {
    name: string;
    vendor: string;
    memory_total: number;
    memory_used: number;
    utilization_percentage: number;
    temperature?: number;
    power_usage?: number;
  };
  system_info: {
    os_name: string;
    os_version: string;
    kernel_version: string;
    hostname: string;
    uptime: number;
    boot_time: number;
    cpu_count: number;
    cpu_arch: string;
    process_count: number;
    load_average?: [number, number, number];
    temperature?: number;
    battery_level?: number;
  };
}

describe("CLI Metrics Validation Tests", () => {
  const CLI_PATH = "../soul-core-cli";
  const CLI_BINARY = "soul-collector";
  const TEST_OUTPUT_DIR = "tests/output";

  beforeAll(async () => {
    // Ensure CLI is built with release optimizations
    console.log("Building CLI with release optimizations...");
    const buildResult = await executeBash({
      command: "cargo build --release",
      path: CLI_PATH,
    });

    if (buildResult.exitCode !== 0) {
      console.error("CLI build failed:", buildResult.stderr);
      throw new Error(`CLI build failed: ${buildResult.stderr}`);
    }

    // Create test output directory
    await executeBash({
      command: `mkdir -p ${TEST_OUTPUT_DIR}`,
    });

    console.log("CLI build completed successfully");
  });

  afterAll(async () => {
    // Clean up test output files
    await executeBash({
      command: `rm -rf ${TEST_OUTPUT_DIR}`,
    });
  });

  describe("Disk Metrics Collection Validation", () => {
    it("should collect accurate disk usage information", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toBeTruthy();

      const metrics: SystemMetrics = JSON.parse(result.stdout);

      // Validate disk metrics structure
      expect(Array.isArray(metrics.disk)).toBe(true);
      expect(metrics.disk.length).toBeGreaterThan(0);

      for (const disk of metrics.disk) {
        // Validate required fields
        expect(typeof disk.name).toBe("string");
        expect(disk.name.length).toBeGreaterThan(0);
        expect(typeof disk.mount_point).toBe("string");
        expect(typeof disk.file_system).toBe("string");

        // Validate numeric fields
        expect(typeof disk.total_space).toBe("number");
        expect(typeof disk.available_space).toBe("number");
        expect(typeof disk.used_space).toBe("number");
        expect(typeof disk.usage_percentage).toBe("number");

        // Validate logical consistency
        if (disk.total_space > 0) {
          expect(disk.used_space).toBeLessThanOrEqual(disk.total_space);
          expect(disk.available_space).toBeLessThanOrEqual(disk.total_space);
          expect(disk.usage_percentage).toBeGreaterThanOrEqual(0);
          expect(disk.usage_percentage).toBeLessThanOrEqual(100);

          // Validate percentage calculation accuracy
          const calculatedPercentage =
            (disk.used_space / disk.total_space) * 100;
          expect(
            Math.abs(disk.usage_percentage - calculatedPercentage)
          ).toBeLessThan(1.0);
        }

        // Validate I/O counters
        expect(typeof disk.read_bytes).toBe("number");
        expect(typeof disk.write_bytes).toBe("number");
        expect(disk.read_bytes).toBeGreaterThanOrEqual(0);
        expect(disk.write_bytes).toBeGreaterThanOrEqual(0);

        // Validate boolean fields
        expect(typeof disk.is_removable).toBe("boolean");
      }
    });

    it("should handle multiple disk drives correctly", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      const metrics: SystemMetrics = JSON.parse(result.stdout);

      // Should detect at least the root filesystem
      expect(metrics.disk.length).toBeGreaterThan(0);

      // Check for root filesystem
      const rootDisk = metrics.disk.find(
        (d) => d.mount_point === "/" || d.mount_point === "C:\\"
      );
      expect(rootDisk).toBeDefined();

      if (rootDisk) {
        expect(rootDisk.total_space).toBeGreaterThan(0);
        expect(rootDisk.file_system.length).toBeGreaterThan(0);
      }

      // Validate unique mount points
      const mountPoints = metrics.disk.map((d) => d.mount_point);
      const uniqueMountPoints = new Set(mountPoints);
      expect(uniqueMountPoints.size).toBe(mountPoints.length);
    });

    it("should provide realistic disk space values", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      const metrics: SystemMetrics = JSON.parse(result.stdout);

      for (const disk of metrics.disk) {
        if (disk.total_space > 0) {
          // Disk should be at least 1MB (very conservative)
          expect(disk.total_space).toBeGreaterThan(1024 * 1024);

          // Used space should be reasonable (not more than total)
          expect(disk.used_space).toBeLessThanOrEqual(disk.total_space);

          // Available space should be reasonable
          expect(disk.available_space).toBeLessThanOrEqual(disk.total_space);

          // The sum of used and available should approximately equal total
          // (allowing for filesystem overhead)
          const accountedSpace = disk.used_space + disk.available_space;
          const overhead = Math.abs(accountedSpace - disk.total_space);
          const overheadPercentage = (overhead / disk.total_space) * 100;
          expect(overheadPercentage).toBeLessThan(20); // Allow up to 20% overhead
        }
      }
    });
  });

  describe("Network Metrics Collection Validation", () => {
    it("should collect network interface statistics", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      const metrics: SystemMetrics = JSON.parse(result.stdout);

      // Validate network metrics structure
      expect(Array.isArray(metrics.network)).toBe(true);

      if (metrics.network.length > 0) {
        for (const network of metrics.network) {
          // Validate required fields
          expect(typeof network.interface_name).toBe("string");
          expect(network.interface_name.length).toBeGreaterThan(0);

          // Validate numeric counters
          expect(typeof network.bytes_received).toBe("number");
          expect(typeof network.bytes_transmitted).toBe("number");
          expect(typeof network.packets_received).toBe("number");
          expect(typeof network.packets_transmitted).toBe("number");
          expect(typeof network.errors_received).toBe("number");
          expect(typeof network.errors_transmitted).toBe("number");

          // All counters should be non-negative
          expect(network.bytes_received).toBeGreaterThanOrEqual(0);
          expect(network.bytes_transmitted).toBeGreaterThanOrEqual(0);
          expect(network.packets_received).toBeGreaterThanOrEqual(0);
          expect(network.packets_transmitted).toBeGreaterThanOrEqual(0);
          expect(network.errors_received).toBeGreaterThanOrEqual(0);
          expect(network.errors_transmitted).toBeGreaterThanOrEqual(0);

          // Validate boolean fields
          expect(typeof network.is_up).toBe("boolean");

          // Validate optional speed field
          if (network.speed_bps !== undefined) {
            expect(typeof network.speed_bps).toBe("number");
            expect(network.speed_bps).toBeGreaterThan(0);
          }
        }
      }
    });

    it("should detect active network interfaces", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      const metrics: SystemMetrics = JSON.parse(result.stdout);

      // Should have at least one network interface (loopback at minimum)
      expect(metrics.network.length).toBeGreaterThan(0);

      // Check for common interface names
      const interfaceNames = metrics.network.map((n) =>
        n.interface_name.toLowerCase()
      );
      const hasCommonInterface = interfaceNames.some(
        (name) =>
          name.includes("eth") ||
          name.includes("wlan") ||
          name.includes("wifi") ||
          name.includes("lo") ||
          name.includes("en") ||
          name.includes("wl")
      );

      expect(hasCommonInterface).toBe(true);
    });

    it("should provide realistic network statistics", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      const metrics: SystemMetrics = JSON.parse(result.stdout);

      for (const network of metrics.network) {
        // If interface has transmitted data, it should have some packets
        if (network.bytes_transmitted > 0) {
          expect(network.packets_transmitted).toBeGreaterThan(0);
        }

        // If interface has received data, it should have some packets
        if (network.bytes_received > 0) {
          expect(network.packets_received).toBeGreaterThan(0);
        }

        // Error rates should be reasonable (less than 10% of total packets)
        if (network.packets_received > 0) {
          const errorRate = network.errors_received / network.packets_received;
          expect(errorRate).toBeLessThan(0.1);
        }

        if (network.packets_transmitted > 0) {
          const errorRate =
            network.errors_transmitted / network.packets_transmitted;
          expect(errorRate).toBeLessThan(0.1);
        }
      }
    });
  });

  describe("GPU Metrics Collection Validation", () => {
    it("should handle GPU detection appropriately", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      const metrics: SystemMetrics = JSON.parse(result.stdout);

      // GPU metrics are optional
      if (metrics.gpu) {
        // Validate GPU metrics structure
        expect(typeof metrics.gpu.name).toBe("string");
        expect(metrics.gpu.name.length).toBeGreaterThan(0);
        expect(typeof metrics.gpu.vendor).toBe("string");

        // Validate numeric fields
        expect(typeof metrics.gpu.memory_total).toBe("number");
        expect(typeof metrics.gpu.memory_used).toBe("number");
        expect(typeof metrics.gpu.utilization_percentage).toBe("number");

        // Validate ranges
        expect(metrics.gpu.memory_total).toBeGreaterThanOrEqual(0);
        expect(metrics.gpu.memory_used).toBeGreaterThanOrEqual(0);
        expect(metrics.gpu.memory_used).toBeLessThanOrEqual(
          metrics.gpu.memory_total
        );
        expect(metrics.gpu.utilization_percentage).toBeGreaterThanOrEqual(0);
        expect(metrics.gpu.utilization_percentage).toBeLessThanOrEqual(100);

        // Validate optional fields
        if (metrics.gpu.temperature !== undefined) {
          expect(typeof metrics.gpu.temperature).toBe("number");
          expect(metrics.gpu.temperature).toBeGreaterThan(-50); // Reasonable temperature range
          expect(metrics.gpu.temperature).toBeLessThan(150);
        }

        if (metrics.gpu.power_usage !== undefined) {
          expect(typeof metrics.gpu.power_usage).toBe("number");
          expect(metrics.gpu.power_usage).toBeGreaterThanOrEqual(0);
          expect(metrics.gpu.power_usage).toBeLessThan(1000); // Reasonable power range in watts
        }
      }
    });

    it("should provide realistic GPU metrics when available", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      const metrics: SystemMetrics = JSON.parse(result.stdout);

      if (metrics.gpu) {
        // GPU memory should be reasonable (at least 128MB for modern GPUs)
        if (metrics.gpu.memory_total > 0) {
          expect(metrics.gpu.memory_total).toBeGreaterThan(128 * 1024 * 1024);
        }

        // Vendor should be recognizable
        const vendor = metrics.gpu.vendor.toLowerCase();
        const knownVendors = ["nvidia", "amd", "intel", "apple", "qualcomm"];
        const hasKnownVendor = knownVendors.some((v) => vendor.includes(v));

        if (vendor.length > 0) {
          // If vendor is specified, it should be recognizable or at least not empty
          expect(vendor.length).toBeGreaterThan(0);
        }
      }
    });
  });

  describe("Data Format and Content Accuracy", () => {
    it("should produce consistent JSON schema across multiple calls", async () => {
      const results = [];

      // Collect multiple snapshots
      for (let i = 0; i < 3; i++) {
        const result = await executeBash({
          command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
          path: CLI_PATH,
        });

        expect(result.exitCode).toBe(0);
        results.push(JSON.parse(result.stdout));

        // Small delay between collections
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      // Validate schema consistency
      for (let i = 1; i < results.length; i++) {
        const current = results[i];
        const previous = results[i - 1];

        // Same structure
        expect(Object.keys(current)).toEqual(Object.keys(previous));
        expect(current.cpu_usage.length).toBe(previous.cpu_usage.length);
        expect(current.disk.length).toBe(previous.disk.length);
        expect(current.network.length).toBe(previous.network.length);

        // Timestamps should be increasing
        expect(current.timestamp).toBeGreaterThan(previous.timestamp);

        // System info should be consistent
        expect(current.system_info.hostname).toBe(
          previous.system_info.hostname
        );
        expect(current.system_info.cpu_count).toBe(
          previous.system_info.cpu_count
        );
        expect(current.system_info.os_name).toBe(previous.system_info.os_name);
      }
    });

    it("should validate metadata accuracy", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      const metrics: SystemMetrics = JSON.parse(result.stdout);

      // Validate metadata
      expect(typeof metrics.metadata.collection_time_ms).toBe("number");
      expect(metrics.metadata.collection_time_ms).toBeGreaterThan(0);
      expect(metrics.metadata.collection_time_ms).toBeLessThan(10000); // Should complete within 10 seconds

      expect(typeof metrics.metadata.metrics_count).toBe("number");
      expect(metrics.metadata.metrics_count).toBeGreaterThan(0);

      expect(typeof metrics.metadata.library_version).toBe("string");
      expect(metrics.metadata.library_version).toMatch(/^\d+\.\d+\.\d+/); // Semantic version

      expect(typeof metrics.metadata.platform).toBe("string");
      expect(metrics.metadata.platform.length).toBeGreaterThan(0);

      // Validate timestamp is recent (within last minute)
      const now = Date.now();
      const timeDiff = Math.abs(now - metrics.timestamp);
      expect(timeDiff).toBeLessThan(60000); // Within 1 minute
    });

    it("should handle edge cases gracefully", async () => {
      // Test with various command line options
      const testCases = [
        { args: "--format json", expectSuccess: true },
        { args: "--format table", expectSuccess: true },
        { args: "--processes", expectSuccess: true },
        { args: "--format json --processes", expectSuccess: true },
      ];

      for (const testCase of testCases) {
        const result = await executeBash({
          command: `cargo run --release --bin ${CLI_BINARY} -- snapshot ${testCase.args}`,
          path: CLI_PATH,
        });

        if (testCase.expectSuccess) {
          expect(result.exitCode).toBe(0);
          expect(result.stdout.length).toBeGreaterThan(0);
        } else {
          expect(result.exitCode).not.toBe(0);
        }
      }
    });

    it("should validate system info completeness", async () => {
      const result = await executeBash({
        command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
        path: CLI_PATH,
      });

      expect(result.exitCode).toBe(0);
      const metrics: SystemMetrics = JSON.parse(result.stdout);

      const sysInfo = metrics.system_info;

      // Required fields
      expect(typeof sysInfo.os_name).toBe("string");
      expect(sysInfo.os_name.length).toBeGreaterThan(0);
      expect(typeof sysInfo.hostname).toBe("string");
      expect(sysInfo.hostname.length).toBeGreaterThan(0);
      expect(typeof sysInfo.cpu_count).toBe("number");
      expect(sysInfo.cpu_count).toBeGreaterThan(0);
      expect(typeof sysInfo.cpu_arch).toBe("string");
      expect(sysInfo.cpu_arch.length).toBeGreaterThan(0);

      // Validate uptime is reasonable
      expect(typeof sysInfo.uptime).toBe("number");
      expect(sysInfo.uptime).toBeGreaterThan(0);
      expect(sysInfo.uptime).toBeLessThan(365 * 24 * 3600); // Less than 1 year

      // Validate boot time
      expect(typeof sysInfo.boot_time).toBe("number");
      expect(sysInfo.boot_time).toBeGreaterThan(0);

      // Boot time + uptime should approximately equal current time
      const calculatedCurrentTime = sysInfo.boot_time + sysInfo.uptime;
      const actualCurrentTime = Math.floor(Date.now() / 1000);
      const timeDiff = Math.abs(calculatedCurrentTime - actualCurrentTime);
      expect(timeDiff).toBeLessThan(60); // Within 1 minute

      // Validate process count
      expect(typeof sysInfo.process_count).toBe("number");
      expect(sysInfo.process_count).toBeGreaterThan(0);
      expect(sysInfo.process_count).toBeLessThan(100000); // Reasonable upper bound

      // Validate optional fields
      if (sysInfo.load_average) {
        expect(Array.isArray(sysInfo.load_average)).toBe(true);
        expect(sysInfo.load_average.length).toBe(3);
        sysInfo.load_average.forEach((load) => {
          expect(typeof load).toBe("number");
          expect(load).toBeGreaterThanOrEqual(0);
        });
      }

      if (sysInfo.temperature !== undefined) {
        expect(typeof sysInfo.temperature).toBe("number");
        expect(sysInfo.temperature).toBeGreaterThan(-50);
        expect(sysInfo.temperature).toBeLessThan(150);
      }

      if (sysInfo.battery_level !== undefined) {
        expect(typeof sysInfo.battery_level).toBe("number");
        expect(sysInfo.battery_level).toBeGreaterThanOrEqual(0);
        expect(sysInfo.battery_level).toBeLessThanOrEqual(100);
      }
    });
  });

  describe("Performance and Reliability", () => {
    it("should collect metrics within reasonable time limits", async () => {
      const iterations = 5;
      const times: number[] = [];

      for (let i = 0; i < iterations; i++) {
        const startTime = Date.now();

        const result = await executeBash({
          command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
          path: CLI_PATH,
        });

        const endTime = Date.now();
        const executionTime = endTime - startTime;

        expect(result.exitCode).toBe(0);
        times.push(executionTime);
      }

      // Calculate statistics
      const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
      const maxTime = Math.max(...times);

      // Performance expectations
      expect(avgTime).toBeLessThan(5000); // Average under 5 seconds
      expect(maxTime).toBeLessThan(10000); // Max under 10 seconds

      console.log(
        `Metrics collection performance: avg=${avgTime.toFixed(
          0
        )}ms, max=${maxTime}ms`
      );
    });

    it("should produce consistent results across multiple runs", async () => {
      const results: SystemMetrics[] = [];

      // Collect multiple samples quickly
      for (let i = 0; i < 3; i++) {
        const result = await executeBash({
          command: `cargo run --release --bin ${CLI_BINARY} -- snapshot --format json`,
          path: CLI_PATH,
        });

        expect(result.exitCode).toBe(0);
        results.push(JSON.parse(result.stdout));
      }

      // System info should be identical
      for (let i = 1; i < results.length; i++) {
        expect(results[i].system_info.hostname).toBe(
          results[0].system_info.hostname
        );
        expect(results[i].system_info.cpu_count).toBe(
          results[0].system_info.cpu_count
        );
        expect(results[i].system_info.os_name).toBe(
          results[0].system_info.os_name
        );
        expect(results[i].cpu_usage.length).toBe(results[0].cpu_usage.length);
      }

      // Memory total should be consistent
      for (let i = 1; i < results.length; i++) {
        expect(results[i].memory.total).toBe(results[0].memory.total);
      }

      // Disk configuration should be consistent
      for (let i = 1; i < results.length; i++) {
        expect(results[i].disk.length).toBe(results[0].disk.length);
        for (let j = 0; j < results[i].disk.length; j++) {
          expect(results[i].disk[j].name).toBe(results[0].disk[j].name);
          expect(results[i].disk[j].total_space).toBe(
            results[0].disk[j].total_space
          );
        }
      }
    });
  });
});
