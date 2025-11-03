/**
 * Basic usage example for Soul Collector WASM Bridge
 *
 * This example demonstrates how to initialize the WASM bridge,
 * collect system metrics, and handle callbacks.
 */
import { createWasmBridge, createDefaultWasmBridgeConfig, handleWasmCall, WasmBridgeError } from '../src/index';
// Example 1: Basic metrics collection
async function basicMetricsExample() {
    console.log('🚀 Basic Metrics Collection Example');
    try {
        // Create bridge with default configuration
        const config = createDefaultWasmBridgeConfig();
        const bridge = createWasmBridge(config);
        // Initialize WASM module
        console.log('Initializing WASM bridge...');
        await bridge.initialize();
        // Check if WASM is supported
        if (!bridge.isSupported()) {
            throw new Error('WebAssembly is not supported in this environment');
        }
        // Get system metrics
        console.log('Collecting system metrics...');
        const metrics = await bridge.getSystemMetrics();
        // Display some metrics
        console.log('📊 System Metrics:');
        console.log(`  CPU Cores: ${metrics.cpu_usage.length}`);
        console.log(`  Average CPU Usage: ${(metrics.cpu_usage.reduce((a, b) => a + b, 0) / metrics.cpu_usage.length).toFixed(1)}%`);
        console.log(`  Memory Usage: ${(metrics.memory.usage_percentage).toFixed(1)}%`);
        console.log(`  Total Memory: ${(metrics.memory.total / 1024 / 1024 / 1024).toFixed(1)} GB`);
        console.log(`  Uptime: ${Math.floor(metrics.system_info.uptime / 3600)} hours`);
        // Clean up
        bridge.cleanup();
        console.log('✅ Basic example completed successfully');
    }
    catch (error) {
        if (error instanceof WasmBridgeError) {
            console.error(`❌ WASM Bridge Error [${error.code}]:`, error.message);
        }
        else {
            console.error('❌ Unexpected error:', error);
        }
    }
}
// Example 2: Monitoring with callbacks
async function monitoringWithCallbacksExample() {
    console.log('🔄 Monitoring with Callbacks Example');
    // Set up event listeners for callbacks
    if (typeof window !== 'undefined') {
        window.addEventListener('resourceLog', (event) => {
            console.log('📝 Resource Event:', event.detail);
        });
        window.addEventListener('highUsageAlert', (event) => {
            console.warn('⚠️  High Usage Alert:', event.detail);
        });
        window.addEventListener('wasmError', (event) => {
            console.error('💥 WASM Error:', event.detail);
        });
    }
    try {
        // Create bridge with custom configuration
        const config = {
            polling_interval_ms: 2000,
            enable_process_monitoring: true,
            resource_thresholds: {
                cpu_threshold: 75.0, // Lower threshold for demo
                memory_threshold: 85.0,
                disk_threshold: 95.0,
                monitor_cpu: true,
                monitor_memory: true,
                monitor_disk: true,
                alert_cooldown_seconds: 30,
                max_alerts_history: 20
            },
            enable_callbacks: true
        };
        const bridge = createWasmBridge(config);
        await bridge.initialize();
        // Start monitoring
        console.log('Starting monitoring with 2-second interval...');
        await bridge.startMonitoring(2000);
        // Check monitoring status
        console.log(`Monitoring active: ${bridge.isMonitoringActive()}`);
        console.log(`Monitoring interval: ${bridge.getMonitoringInterval()}ms`);
        // Simulate some processing to trigger callbacks
        console.log('Processing system data to trigger callbacks...');
        const result = await bridge.processSystemDataWithLogging(1024 * 1024); // 1MB
        console.log(`Processing result: ${result}`);
        // Let it run for a few seconds
        await new Promise(resolve => setTimeout(resolve, 5000));
        // Stop monitoring
        console.log('Stopping monitoring...');
        await bridge.stopMonitoring();
        console.log(`Monitoring active: ${bridge.isMonitoringActive()}`);
        // Clean up
        bridge.cleanup();
        console.log('✅ Monitoring example completed successfully');
    }
    catch (error) {
        if (error instanceof WasmBridgeError) {
            console.error(`❌ WASM Bridge Error [${error.code}]:`, error.message);
        }
        else {
            console.error('❌ Unexpected error:', error);
        }
    }
}
// Example 3: Error handling with handleWasmCall
async function errorHandlingExample() {
    console.log('🛡️  Error Handling Example');
    try {
        const config = createDefaultWasmBridgeConfig();
        const bridge = createWasmBridge(config);
        // This will fail because we haven't initialized
        await handleWasmCall(() => bridge.getSystemMetrics(), 'Getting metrics without initialization');
    }
    catch (error) {
        if (error instanceof WasmBridgeError) {
            console.log(`✅ Caught expected error [${error.code}]:`, error.message);
        }
        else {
            console.error('❌ Unexpected error type:', error);
        }
    }
}
// Run examples
async function runExamples() {
    console.log('🎯 Soul Collector WASM Bridge Examples\n');
    await basicMetricsExample();
    console.log('\n' + '='.repeat(50) + '\n');
    await monitoringWithCallbacksExample();
    console.log('\n' + '='.repeat(50) + '\n');
    await errorHandlingExample();
    console.log('\n🎉 All examples completed!');
}
// Export for use in other modules
export { basicMetricsExample, monitoringWithCallbacksExample, errorHandlingExample, runExamples };
// Run examples if this file is executed directly
if (typeof window !== 'undefined' && window.runWasmBridgeExamples) {
    runExamples().catch(console.error);
}
