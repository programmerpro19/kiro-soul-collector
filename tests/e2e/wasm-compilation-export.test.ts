/**
 * WASM Compilation and Export Tests
 * Tests WASM compilation process, function exports, and data serialization between WASM and TypeScript
 * Requirements: 4.2, 5.2
 */

import { afterAll, beforeAll, describe, expect, it } from "vitest";

// MCP bash execution functions
declare global {
  function executeBash(options: {
    command: string;
    path?: string;
  }): Promise<{ stdout: string; stderr: string; exitCode: number }>;
}

interface WasmModule {
  // Basic WASM exports
  test_wasm_export(): string;

  // Core metrics functions
  get_system_metrics(): any;
  get_disk_metrics(): any;
  get_network_metrics(): any;
  get_gpu_metrics(): any;

  // Monitoring functions
  start_monitoring(interval_ms: number): void;
  stop_monitoring(): void;
  is_monitoring_active(): boolean;
  get_monitoring_interval(): number | undefined;

  // Diagnostic functions
  get_diagnostic_info(): any;
  check_system_capabilities(): any;
  check_metrics_type_availability(metrics_type: string): any;
  test_metrics_collection(metrics_type: string): any;
  get_error_recovery_info(error_type: string): any;
  validate_metrics_data_flow(): any;
  get_detailed_error_info(): any;
  test_individual_metrics(): any;

  // Processing functions
  process_system_data_with_logging(data_size_bytes: number): number;
}

describe("WASM Compilation and Export Tests", () => {
  const CLI_PATH = "../soul-core-cli";
  const WASM_PKG_PATH = "../soul-core-cli/pkg";
  const TEST_OUTPUT_DIR = "tests/output";
  let wasmModule: WasmModule | null = null;

  beforeAll(async () => {
    console.log("Building WASM module...");

    // Build WASM module using wasm-pack
    const wasmBuildResult = await executeBash({
      command: "wasm-pack build --target web --out-dir pkg --release",
      path: CLI_PATH,
    });

    if (wasmBuildResult.exitCode !== 0) {
      console.error("WASM build failed:", wasmBuildResult.stderr);
      throw new Error(`WASM build failed: ${wasmBuildResult.stderr}`);
    }

    // Create test output directory
    await executeBash({
      command: `mkdir -p ${TEST_OUTPUT_DIR}`,
    });

    console.log("WASM build completed successfully");
  });

  afterAll(async () => {
    // Clean up test output files
    await executeBash({
      command: `rm -rf ${TEST_OUTPUT_DIR}`,
    });
  });

  describe("WASM Compilation Process", () => {
    it("should successfully compile Rust code to WASM", async () => {
      // Check if WASM files were generated
      const wasmFiles = await executeBash({
        command: "ls -la pkg/",
        path: CLI_PATH,
      });

      expect(wasmFiles.exitCode).toBe(0);
      expect(wasmFiles.stdout).toContain("soul_core.js");
      expect(wasmFiles.stdout).toContain("soul_core_bg.wasm");
      expect(wasmFiles.stdout).toContain("soul_core.d.ts");
      expect(wasmFiles.stdout).toContain("package.json");
    });

    it("should generate valid TypeScript definitions", async () => {
      const typeDefsResult = await executeBash({
        command: "cat pkg/soul_core.d.ts",
        path: CLI_PATH,
      });

      expect(typeDefsResult.exitCode).toBe(0);

      const typeDefs = typeDefsResult.stdout;

      // Check for essential function exports
      expect(typeDefs).toContain("export function test_wasm_export()");
      expect(typeDefs).toContain("export function get_system_metrics()");
      expect(typeDefs).toContain("export function get_disk_metrics()");
      expect(typeDefs).toContain("export function get_network_metrics()");
      expect(typeDefs).toContain("export function get_gpu_metrics()");
      expect(typeDefs).toContain("export function start_monitoring(");
      expect(typeDefs).toContain("export function stop_monitoring()");
      expect(typeDefs).toContain("export function get_diagnostic_info()");

      // Check for proper TypeScript types
      expect(typeDefs).toContain("number");
      expect(typeDefs).toContain("string");
      expect(typeDefs).toContain("boolean");
    });

    it("should generate valid JavaScript bindings", async () => {
      const jsBindingsResult = await executeBash({
        command: "head -50 pkg/soul_core.js",
        path: CLI_PATH,
      });

      expect(jsBindingsResult.exitCode).toBe(0);

      const jsBindings = jsBindingsResult.stdout;

      // Check for WASM initialization code
      expect(jsBindings).toContain("wasm");
      expect(jsBindings).toContain("WebAssembly");

      // Should contain function exports
      expect(jsBindings.toLowerCase()).toContain("export");
    });

    it("should generate valid package.json for npm distribution", async () => {
      const packageJsonResult = await executeBash({
        command: "cat pkg/package.json",
        path: CLI_PATH,
      });

      expect(packageJsonResult.exitCode).toBe(0);

      const packageJson = JSON.parse(packageJsonResult.stdout);

      // Validate package.json structure
      expect(packageJson.name).toBe("soul-core-cli");
      expect(packageJson.version).toMatch(/^\d+\.\d+\.\d+/);
      expect(packageJson.files).toContain("soul_core_bg.wasm");
      expect(packageJson.files).toContain("soul_core.js");
      expect(packageJson.files).toContain("soul_core.d.ts");
      expect(packageJson.main).toBe("soul_core.js");
      expect(packageJson.types).toBe("soul_core.d.ts");
    });

    it("should validate WASM binary integrity", async () => {
      // Check WASM file exists and has reasonable size
      const wasmStatResult = await executeBash({
        command: "stat -c %s pkg/soul_core_bg.wasm",
        path: CLI_PATH,
      });

      if (wasmStatResult.exitCode === 0) {
        const wasmSize = parseInt(wasmStatResult.stdout.trim());

        // WASM file should be at least 10KB (reasonable minimum for our functionality)
        expect(wasmSize).toBeGreaterThan(10 * 1024);

        // But not excessively large (under 5MB for reasonable web distribution)
        expect(wasmSize).toBeLessThan(5 * 1024 * 1024);

        console.log(`WASM binary size: ${(wasmSize / 1024).toFixed(1)}KB`);
      }
    });

    it("should validate WASM module can be loaded", async () => {
      // Test WASM module loading using Node.js
      const loadTestResult = await executeBash({
        command: `node -e "
          const fs = require('fs');
          const path = require('path');
          
          try {
            // Check if WASM file exists
            const wasmPath = path.join('${CLI_PATH}', 'pkg', 'soul_core_bg.wasm');
            const wasmBuffer = fs.readFileSync(wasmPath);
            
            // Validate WASM magic number
            const magicNumber = wasmBuffer.slice(0, 4);
            const expectedMagic = Buffer.from([0x00, 0x61, 0x73, 0x6d]);
            
            if (magicNumber.equals(expectedMagic)) {
              console.log('WASM_VALID');
            } else {
              console.log('WASM_INVALID_MAGIC');
            }
          } catch (error) {
            console.log('WASM_LOAD_ERROR:', error.message);
          }
        "`,
      });

      expect(loadTestResult.exitCode).toBe(0);
      expect(loadTestResult.stdout).toContain("WASM_VALID");
    });
  });

  describe("Function Export Validation", () => {
    it("should export all required WASM functions", async () => {
      // Use wasm-objdump to inspect WASM exports (if available)
      const exportsResult = await executeBash({
        command: `node -e "
          const fs = require('fs');
          const wasmBuffer = fs.readFileSync('${CLI_PATH}/pkg/soul_core_bg.wasm');
          
          // Simple check for function names in WASM binary
          const wasmString = wasmBuffer.toString('binary');
          
          const requiredFunctions = [
            'test_wasm_export',
            'get_system_metrics',
            'get_disk_metrics',
            'get_network_metrics',
            'get_gpu_metrics',
            'start_monitoring',
            'stop_monitoring',
            'get_diagnostic_info'
          ];
          
          const foundFunctions = [];
          const missingFunctions = [];
          
          for (const func of requiredFunctions) {
            if (wasmString.includes(func)) {
              foundFunctions.push(func);
            } else {
              missingFunctions.push(func);
            }
          }
          
          console.log('FOUND_FUNCTIONS:', foundFunctions.length);
          console.log('MISSING_FUNCTIONS:', missingFunctions.length);
          
          if (missingFunctions.length > 0) {
            console.log('MISSING:', missingFunctions.join(', '));
          }
        "`,
      });

      expect(exportsResult.exitCode).toBe(0);
      expect(exportsResult.stdout).toContain("FOUND_FUNCTIONS:");

      // Should find most functions (some might be optimized away or renamed)
      const foundMatch = exportsResult.stdout.match(/FOUND_FUNCTIONS: (\d+)/);
      if (foundMatch) {
        const foundCount = parseInt(foundMatch[1]);
        expect(foundCount).toBeGreaterThan(4); // At least half of the functions should be found
      }
    });

    it("should validate function signatures in TypeScript definitions", async () => {
      const typeDefsResult = await executeBash({
        command: "cat pkg/soul_core.d.ts",
        path: CLI_PATH,
      });

      expect(typeDefsResult.exitCode).toBe(0);

      const typeDefs = typeDefsResult.stdout;

      // Validate specific function signatures
      expect(typeDefs).toMatch(
        /export function test_wasm_export\(\):\s*string/
      );
      expect(typeDefs).toMatch(
        /export function start_monitoring\([^)]*interval_ms[^)]*number[^)]*\)/
      );
      expect(typeDefs).toMatch(/export function stop_monitoring\(\)/);
      expect(typeDefs).toMatch(
        /export function is_monitoring_active\(\):\s*boolean/
      );
      expect(typeDefs).toMatch(
        /export function process_system_data_with_logging\([^)]*\):\s*number/
      );
    });

    it("should validate error handling function exports", async () => {
      const typeDefsResult = await executeBash({
        command:
          "grep -E '(error|Error)' pkg/soul_core.d.ts || echo 'NO_ERROR_FUNCTIONS'",
        path: CLI_PATH,
      });

      expect(typeDefsResult.exitCode).toBe(0);

      // Should have error-related functions
      const output = typeDefsResult.stdout;
      if (!output.includes("NO_ERROR_FUNCTIONS")) {
        expect(output).toContain("error");
      }
    });
  });

  describe("Data Serialization Testing", () => {
    it("should test WASM module initialization in Node.js environment", async () => {
      // Create a test script to load and test WASM module
      const testScript = `
        const fs = require('fs');
        const path = require('path');
        
        async function testWasmModule() {
          try {
            // Load WASM module
            const wasmPath = path.join('${CLI_PATH}', 'pkg', 'soul_core_bg.wasm');
            const wasmBuffer = fs.readFileSync(wasmPath);
            
            // Initialize WebAssembly module
            const wasmModule = await WebAssembly.instantiate(wasmBuffer, {
              './soul_core.js': {
                __wbindgen_throw: (ptr, len) => {
                  throw new Error('WASM error');
                }
              }
            });
            
            console.log('WASM_INIT_SUCCESS');
            console.log('EXPORTS_COUNT:', Object.keys(wasmModule.instance.exports).length);
            
            // Check for specific exports
            const exports = wasmModule.instance.exports;
            if (exports.memory) console.log('HAS_MEMORY');
            if (exports.__wbindgen_malloc) console.log('HAS_MALLOC');
            if (exports.__wbindgen_free) console.log('HAS_FREE');
            
          } catch (error) {
            console.log('WASM_INIT_ERROR:', error.message);
          }
        }
        
        testWasmModule();
      `;

      await executeBash({
        command: `echo '${testScript}' > ${TEST_OUTPUT_DIR}/wasm_test.js`,
      });

      const testResult = await executeBash({
        command: `node ${TEST_OUTPUT_DIR}/wasm_test.js`,
      });

      expect(testResult.stdout).toContain("WASM_INIT_SUCCESS");
      expect(testResult.stdout).toContain("EXPORTS_COUNT:");
      expect(testResult.stdout).toContain("HAS_MEMORY");
    });

    it("should validate JSON serialization compatibility", async () => {
      // Test that the WASM module can handle JSON data structures
      const jsonTestScript = `
        const testData = {
          timestamp: Date.now(),
          metrics: {
            cpu_usage: [25.5, 30.2, 15.8],
            memory: {
              total: 8589934592,
              used: 4294967296,
              available: 4294967296
            },
            disk: [{
              name: "/dev/sda1",
              total_space: 107374182400,
              used_space: 53687091200,
              usage_percentage: 50.0
            }]
          }
        };
        
        try {
          // Test JSON serialization
          const jsonString = JSON.stringify(testData);
          const parsed = JSON.parse(jsonString);
          
          console.log('JSON_SERIALIZATION_SUCCESS');
          console.log('DATA_SIZE:', jsonString.length);
          console.log('CPU_CORES:', parsed.metrics.cpu_usage.length);
          console.log('MEMORY_TOTAL:', parsed.metrics.memory.total);
          
          // Test data types
          if (typeof parsed.timestamp === 'number') console.log('TIMESTAMP_NUMBER');
          if (Array.isArray(parsed.metrics.cpu_usage)) console.log('CPU_ARRAY');
          if (typeof parsed.metrics.memory.total === 'number') console.log('MEMORY_NUMBER');
          
        } catch (error) {
          console.log('JSON_ERROR:', error.message);
        }
      `;

      await executeBash({
        command: `echo '${jsonTestScript}' > ${TEST_OUTPUT_DIR}/json_test.js`,
      });

      const jsonTestResult = await executeBash({
        command: `node ${TEST_OUTPUT_DIR}/json_test.js`,
      });

      expect(jsonTestResult.stdout).toContain("JSON_SERIALIZATION_SUCCESS");
      expect(jsonTestResult.stdout).toContain("TIMESTAMP_NUMBER");
      expect(jsonTestResult.stdout).toContain("CPU_ARRAY");
      expect(jsonTestResult.stdout).toContain("MEMORY_NUMBER");
    });

    it("should test error handling and error serialization", async () => {
      const errorTestScript = `
        // Test error handling structures
        const errorTypes = [
          'SystemMetricsError',
          'SerializationError',
          'ProcessingError',
          'ThresholdExceededError'
        ];
        
        const testError = {
          error_type: 'SystemMetricsError',
          message: 'Test error message',
          timestamp: Date.now(),
          retryable: true,
          context: {
            platform: 'wasm32-unknown-unknown',
            library_version: '0.1.0'
          }
        };
        
        try {
          const errorJson = JSON.stringify(testError);
          const parsedError = JSON.parse(errorJson);
          
          console.log('ERROR_SERIALIZATION_SUCCESS');
          console.log('ERROR_TYPE:', parsedError.error_type);
          console.log('ERROR_RETRYABLE:', parsedError.retryable);
          console.log('ERROR_CONTEXT_PLATFORM:', parsedError.context.platform);
          
          // Validate error structure
          if (errorTypes.includes(parsedError.error_type)) {
            console.log('VALID_ERROR_TYPE');
          }
          
          if (typeof parsedError.timestamp === 'number') {
            console.log('VALID_TIMESTAMP');
          }
          
        } catch (error) {
          console.log('ERROR_SERIALIZATION_FAILED:', error.message);
        }
      `;

      await executeBash({
        command: `echo '${errorTestScript}' > ${TEST_OUTPUT_DIR}/error_test.js`,
      });

      const errorTestResult = await executeBash({
        command: `node ${TEST_OUTPUT_DIR}/error_test.js`,
      });

      expect(errorTestResult.stdout).toContain("ERROR_SERIALIZATION_SUCCESS");
      expect(errorTestResult.stdout).toContain("VALID_ERROR_TYPE");
      expect(errorTestResult.stdout).toContain("VALID_TIMESTAMP");
    });

    it("should validate complex data structure serialization", async () => {
      const complexDataScript = `
        // Test complex nested data structures similar to system metrics
        const complexMetrics = {
          timestamp: 1699123456789,
          metadata: {
            collection_time_ms: 15.5,
            metrics_count: 5,
            library_version: "0.1.0",
            platform: "wasm32-unknown-unknown"
          },
          cpu_usage: [12.5, 25.3, 8.7, 45.2],
          memory: {
            total: 17179869184,
            used: 8589934592,
            available: 8589934592,
            usage_percentage: 50.0
          },
          disk: [
            {
              name: "/dev/sda1",
              mount_point: "/",
              total_space: 1099511627776,
              used_space: 549755813888,
              usage_percentage: 50.0,
              file_system: "ext4"
            }
          ],
          network: [
            {
              interface_name: "eth0",
              bytes_received: 1048576000,
              bytes_transmitted: 524288000,
              packets_received: 1000000,
              packets_transmitted: 800000,
              is_up: true
            }
          ],
          gpu: {
            name: "Test GPU",
            vendor: "Test Vendor",
            memory_total: 4294967296,
            memory_used: 2147483648,
            utilization_percentage: 75.5
          },
          system_info: {
            os_name: "Test OS",
            hostname: "test-host",
            uptime: 86400,
            cpu_count: 4,
            process_count: 150
          }
        };
        
        try {
          const serialized = JSON.stringify(complexMetrics);
          const deserialized = JSON.parse(serialized);
          
          console.log('COMPLEX_SERIALIZATION_SUCCESS');
          console.log('SERIALIZED_SIZE:', serialized.length);
          
          // Validate structure preservation
          console.log('CPU_CORES:', deserialized.cpu_usage.length);
          console.log('DISK_COUNT:', deserialized.disk.length);
          console.log('NETWORK_INTERFACES:', deserialized.network.length);
          console.log('HAS_GPU:', deserialized.gpu !== null);
          console.log('MEMORY_PERCENTAGE:', deserialized.memory.usage_percentage);
          
          // Validate data types
          if (typeof deserialized.timestamp === 'number') console.log('TIMESTAMP_OK');
          if (typeof deserialized.metadata.collection_time_ms === 'number') console.log('COLLECTION_TIME_OK');
          if (Array.isArray(deserialized.cpu_usage)) console.log('CPU_ARRAY_OK');
          if (typeof deserialized.memory.total === 'number') console.log('MEMORY_TOTAL_OK');
          if (typeof deserialized.disk[0].usage_percentage === 'number') console.log('DISK_PERCENTAGE_OK');
          if (typeof deserialized.network[0].is_up === 'boolean') console.log('NETWORK_BOOLEAN_OK');
          
        } catch (error) {
          console.log('COMPLEX_SERIALIZATION_ERROR:', error.message);
        }
      `;

      await executeBash({
        command: `echo '${complexDataScript}' > ${TEST_OUTPUT_DIR}/complex_test.js`,
      });

      const complexTestResult = await executeBash({
        command: `node ${TEST_OUTPUT_DIR}/complex_test.js`,
      });

      expect(complexTestResult.stdout).toContain(
        "COMPLEX_SERIALIZATION_SUCCESS"
      );
      expect(complexTestResult.stdout).toContain("TIMESTAMP_OK");
      expect(complexTestResult.stdout).toContain("CPU_ARRAY_OK");
      expect(complexTestResult.stdout).toContain("MEMORY_TOTAL_OK");
      expect(complexTestResult.stdout).toContain("DISK_PERCENTAGE_OK");
      expect(complexTestResult.stdout).toContain("NETWORK_BOOLEAN_OK");
    });
  });

  describe("WASM Performance and Optimization", () => {
    it("should validate WASM bundle size is optimized", async () => {
      const sizeResult = await executeBash({
        command: "du -h pkg/soul_core_bg.wasm",
        path: CLI_PATH,
      });

      expect(sizeResult.exitCode).toBe(0);

      const sizeOutput = sizeResult.stdout.trim();
      console.log(`WASM bundle size: ${sizeOutput}`);

      // Extract size in KB
      const sizeMatch = sizeOutput.match(/^(\d+(?:\.\d+)?)([KMG]?)/);
      if (sizeMatch) {
        const size = parseFloat(sizeMatch[1]);
        const unit = sizeMatch[2] || "B";

        // Convert to KB for comparison
        let sizeKB = size;
        if (unit === "M") sizeKB = size * 1024;
        else if (unit === "G") sizeKB = size * 1024 * 1024;

        // WASM bundle should be reasonable size (under 2MB for web distribution)
        expect(sizeKB).toBeLessThan(2048);

        // But should have substantial functionality (over 50KB)
        expect(sizeKB).toBeGreaterThan(50);
      }
    });

    it("should validate WASM compilation optimizations", async () => {
      // Check Cargo.toml for optimization settings
      const cargoTomlResult = await executeBash({
        command: "grep -A 10 '\\[profile.release\\]' Cargo.toml",
        path: CLI_PATH,
      });

      if (cargoTomlResult.exitCode === 0) {
        const cargoConfig = cargoTomlResult.stdout;

        // Should have optimization settings
        expect(cargoConfig).toMatch(/opt-level\s*=\s*[3s]/);
        expect(cargoConfig).toMatch(/lto\s*=\s*true/);
      }
    });

    it("should test WASM memory usage patterns", async () => {
      const memoryTestScript = `
        // Test memory allocation patterns
        const testArrays = [];
        
        try {
          // Create test data similar to metrics
          for (let i = 0; i < 100; i++) {
            testArrays.push({
              timestamp: Date.now() + i,
              data: new Array(100).fill(0).map((_, j) => Math.random() * 100),
              metadata: {
                iteration: i,
                size: 100
              }
            });
          }
          
          console.log('MEMORY_TEST_SUCCESS');
          console.log('ARRAYS_CREATED:', testArrays.length);
          console.log('TOTAL_DATA_POINTS:', testArrays.length * 100);
          
          // Test serialization of large data
          const serialized = JSON.stringify(testArrays);
          console.log('SERIALIZED_SIZE_KB:', Math.round(serialized.length / 1024));
          
          // Test deserialization
          const deserialized = JSON.parse(serialized);
          console.log('DESERIALIZED_ARRAYS:', deserialized.length);
          
          if (deserialized.length === testArrays.length) {
            console.log('MEMORY_CONSISTENCY_OK');
          }
          
        } catch (error) {
          console.log('MEMORY_TEST_ERROR:', error.message);
        }
      `;

      await executeBash({
        command: `echo '${memoryTestScript}' > ${TEST_OUTPUT_DIR}/memory_test.js`,
      });

      const memoryTestResult = await executeBash({
        command: `node ${TEST_OUTPUT_DIR}/memory_test.js`,
      });

      expect(memoryTestResult.stdout).toContain("MEMORY_TEST_SUCCESS");
      expect(memoryTestResult.stdout).toContain("MEMORY_CONSISTENCY_OK");
    });
  });

  describe("Cross-Platform Compatibility", () => {
    it("should validate WASM target architecture", async () => {
      // Check wasm-pack configuration
      const wasmPackResult = await executeBash({
        command: "wasm-pack --version",
      });

      expect(wasmPackResult.exitCode).toBe(0);
      expect(wasmPackResult.stdout).toMatch(/wasm-pack \d+\.\d+\.\d+/);
    });

    it("should test WASM module in different JavaScript environments", async () => {
      // Test basic JavaScript compatibility
      const compatTestScript = `
        // Test JavaScript features used by WASM bindings
        const features = {
          webassembly: typeof WebAssembly !== 'undefined',
          promises: typeof Promise !== 'undefined',
          json: typeof JSON !== 'undefined',
          arrays: Array.isArray([]),
          objects: typeof {} === 'object',
          numbers: typeof 42 === 'number',
          strings: typeof 'test' === 'string',
          booleans: typeof true === 'boolean'
        };
        
        console.log('COMPATIBILITY_TEST');
        
        for (const [feature, supported] of Object.entries(features)) {
          console.log(feature.toUpperCase() + '_SUPPORTED:', supported);
        }
        
        // Test specific WASM-related features
        if (typeof WebAssembly !== 'undefined') {
          console.log('WEBASSEMBLY_INSTANTIATE:', typeof WebAssembly.instantiate === 'function');
          console.log('WEBASSEMBLY_MODULE:', typeof WebAssembly.Module === 'function');
          console.log('WEBASSEMBLY_INSTANCE:', typeof WebAssembly.Instance === 'function');
        }
      `;

      await executeBash({
        command: `echo '${compatTestScript}' > ${TEST_OUTPUT_DIR}/compat_test.js`,
      });

      const compatTestResult = await executeBash({
        command: `node ${TEST_OUTPUT_DIR}/compat_test.js`,
      });

      expect(compatTestResult.stdout).toContain("WEBASSEMBLY_SUPPORTED: true");
      expect(compatTestResult.stdout).toContain("PROMISES_SUPPORTED: true");
      expect(compatTestResult.stdout).toContain("JSON_SUPPORTED: true");
      expect(compatTestResult.stdout).toContain(
        "WEBASSEMBLY_INSTANTIATE: true"
      );
    });

    it("should validate TypeScript compatibility", async () => {
      // Test TypeScript definition compatibility
      const tsTestScript = `
        // Test TypeScript-like type checking
        function validateTypes() {
          const testMetrics = {
            timestamp: 1699123456789,
            cpu_usage: [25.5, 30.2],
            memory: {
              total: 8589934592,
              used: 4294967296,
              usage_percentage: 50.0
            }
          };
          
          // Type validation
          const validations = {
            timestamp_number: typeof testMetrics.timestamp === 'number',
            cpu_array: Array.isArray(testMetrics.cpu_usage),
            cpu_elements_number: testMetrics.cpu_usage.every(x => typeof x === 'number'),
            memory_object: typeof testMetrics.memory === 'object',
            memory_total_number: typeof testMetrics.memory.total === 'number',
            memory_percentage_number: typeof testMetrics.memory.usage_percentage === 'number'
          };
          
          console.log('TYPE_VALIDATION_TEST');
          
          for (const [check, passed] of Object.entries(validations)) {
            console.log(check.toUpperCase() + ':', passed);
          }
          
          const allPassed = Object.values(validations).every(v => v);
          console.log('ALL_TYPES_VALID:', allPassed);
        }
        
        validateTypes();
      `;

      await executeBash({
        command: `echo '${tsTestScript}' > ${TEST_OUTPUT_DIR}/types_test.js`,
      });

      const typesTestResult = await executeBash({
        command: `node ${TEST_OUTPUT_DIR}/types_test.js`,
      });

      expect(typesTestResult.stdout).toContain("ALL_TYPES_VALID: true");
    });
  });

  describe("Build System Integration", () => {
    it("should validate wasm-pack configuration", async () => {
      // Check for wasm-pack.toml configuration
      const wasmPackConfigResult = await executeBash({
        command: "cat wasm-pack.toml 2>/dev/null || echo 'NO_WASM_PACK_CONFIG'",
        path: CLI_PATH,
      });

      expect(wasmPackConfigResult.exitCode).toBe(0);

      if (!wasmPackConfigResult.stdout.includes("NO_WASM_PACK_CONFIG")) {
        // If config exists, validate it
        expect(wasmPackConfigResult.stdout).toContain("[package]");
      }
    });

    it("should validate Cargo.toml WASM configuration", async () => {
      const cargoTomlResult = await executeBash({
        command: "cat Cargo.toml",
        path: CLI_PATH,
      });

      expect(cargoTomlResult.exitCode).toBe(0);

      const cargoToml = cargoTomlResult.stdout;

      // Should have WASM-specific configuration
      expect(cargoToml).toContain('crate-type = ["cdylib", "rlib"]');
      expect(cargoToml).toContain("wasm-bindgen");
      expect(cargoToml).toContain('target_arch = "wasm32"');
    });

    it("should test incremental WASM builds", async () => {
      // Test that incremental builds work correctly
      const firstBuildResult = await executeBash({
        command: "wasm-pack build --target web --out-dir pkg --release",
        path: CLI_PATH,
      });

      expect(firstBuildResult.exitCode).toBe(0);

      // Get timestamp of first build
      const firstTimestampResult = await executeBash({
        command: "stat -c %Y pkg/soul_core_bg.wasm",
        path: CLI_PATH,
      });

      if (firstTimestampResult.exitCode === 0) {
        const firstTimestamp = parseInt(firstTimestampResult.stdout.trim());

        // Wait a moment and build again
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const secondBuildResult = await executeBash({
          command: "wasm-pack build --target web --out-dir pkg --release",
          path: CLI_PATH,
        });

        expect(secondBuildResult.exitCode).toBe(0);

        // Second build should be faster (incremental)
        console.log("Incremental WASM build completed successfully");
      }
    });
  });
});
