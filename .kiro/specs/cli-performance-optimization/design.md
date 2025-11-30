# Design Document

## Overview

This design addresses critical performance bottlenecks in the Soul Collector CLI metrics collection system. Current benchmarks show 344ms average collection time, which is unacceptable for real-time monitoring. The optimization strategy focuses on four key areas: parallel collection, configurable CPU sampling, smart caching, and platform-specific optimizations. The target is to achieve sub-100ms collection times, enabling 10+ Hz refresh rates.

## Architecture

### Current Architecture (Sequential)

```
┌─────────────────────────────────────────────────────────┐
│ collect_system_metrics()                                │
│                                                         │
│  1. CPU Collection (53ms) ──────────────────┐          │
│     └─ 50ms sleep for measurement           │          │
│                                              │          │
│  2. Memory Collection (<1ms) ────────────────┤          │
│                                              │          │
│  3. Disk Collection (10ms) ───────────────────┤         │
│                                              │          │
│  4. Network Collection (varies) ──────────────┤         │
│                                              │          │
│  5. GPU Collection (varies) ───────────────────┤        │
│                                              │          │
│  6. System Info (<1ms) ────────────────────────┤        │
│                                              │          │
│  Total: 344ms (sequential execution)        │          │
└─────────────────────────────────────────────────────────┘
```

**Bottleneck Analysis:**

- CPU collection blocks for 50ms (sleep required for accuracy)
- All other collections wait idle during CPU sleep
- Sequential execution wastes ~280ms of potential parallelism

### Optimized Architecture (Parallel)

```
┌─────────────────────────────────────────────────────────────────┐
│ collect_system_metrics_parallel()                               │
│                                                                 │
│  ┌─ CPU Collection (50ms) ─────────────────────────────┐       │
│  │  └─ 50ms sleep (async)                              │       │
│  │                                                      │       │
│  ├─ Memory Collection (<1ms) ─────────────┐            │       │
│  ├─ Disk Collection (10ms) ────────────────┤            │       │
│  ├─ Network Collection (varies) ───────────┤            │       │
│  ├─ GPU Collection (varies) ────────────────┤           │       │
│  └─ System Info (<1ms) ─────────────────────┘           │       │
│                                                          │       │
│  All execute concurrently via tokio::join!              │       │
│  Total: ~60ms (parallel execution)                      │       │
└─────────────────────────────────────────────────────────────────┘
```

**Optimization Benefits:**

- CPU sleep time is utilized for other collections
- Independent metrics collected concurrently
- Total time = max(individual times) instead of sum(individual times)

## Components and Interfaces

### 1. Parallel Collection Engine

**Location:** `soul-core-cli/src/metrics/mod.rs`

**Interface:**

```rust
/// Async parallel metrics collection
pub async fn collect_system_metrics_parallel() -> Result<SystemMetrics, SoulCollectorError> {
    let start_time = Instant::now();

    // Spawn all collection tasks concurrently
    let (cpu_result, memory_result, disk_result, network_result, gpu_result, sysinfo_result) =
        tokio::join!(
            tokio::spawn(async { cpu::collect_cpu_usage() }),
            tokio::spawn(async { memory::collect_memory_metrics() }),
            tokio::spawn(async { disk::collect_disk_metrics() }),
            tokio::spawn(async { network::collect_network_metrics() }),
            tokio::spawn(async { gpu::collect_gpu_metrics() }),
            tokio::spawn(async { system_info::collect_system_info() }),
        );

    // Unwrap results and handle errors
    let cpu_usage = cpu_result??;
    let memory = memory_result??;
    let disk = disk_result??;
    let network = network_result??;
    let gpu = gpu_result.ok().and_then(|r| r.ok());
    let system_info = sysinfo_result??;

    // Construct SystemMetrics
    Ok(SystemMetrics {
        timestamp: get_current_timestamp()?,
        metadata: create_metadata(start_time.elapsed()),
        cpu_usage,
        memory,
        disk,
        network,
        gpu,
        system_info,
        processes: None,
    })
}

/// Synchronous fallback for compatibility
pub fn collect_system_metrics() -> Result<SystemMetrics, SoulCollectorError> {
    // Try async first, fallback to sequential
    match tokio::runtime::Handle::try_current() {
        Ok(handle) => handle.block_on(collect_system_metrics_parallel()),
        Err(_) => collect_system_metrics_sequential(),
    }
}

/// Original sequential implementation (fallback)
fn collect_system_metrics_sequential() -> Result<SystemMetrics, SoulCollectorError> {
    // Original implementation unchanged
}
```

**Design Decisions:**

- Use `tokio::spawn` for true parallelism (not just concurrency)
- Provide both async and sync APIs for flexibility
- Automatic fallback to sequential if async runtime unavailable
- Maintain backward compatibility with existing code

### 2. CPU Sampling Modes

**Location:** `soul-core-cli/src/metrics/cpu.rs`

**Interface:**

```rust
/// CPU sampling accuracy modes
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CpuSamplingMode {
    /// 50ms sleep - most accurate, slowest (default)
    Accurate,
    /// 10ms sleep - good balance of speed and accuracy
    Fast,
    /// 0ms sleep - fastest, least accurate (single measurement)
    Instant,
}

impl CpuSamplingMode {
    pub fn sleep_duration(&self) -> Duration {
        match self {
            CpuSamplingMode::Accurate => Duration::from_millis(50),
            CpuSamplingMode::Fast => Duration::from_millis(10),
            CpuSamplingMode::Instant => Duration::from_millis(0),
        }
    }

    pub fn from_str(s: &str) -> Result<Self, String> {
        match s.to_lowercase().as_str() {
            "accurate" => Ok(CpuSamplingMode::Accurate),
            "fast" => Ok(CpuSamplingMode::Fast),
            "instant" => Ok(CpuSamplingMode::Instant),
            _ => Err(format!("Invalid CPU mode: {}. Use 'accurate', 'fast', or 'instant'", s)),
        }
    }
}

/// Collect CPU usage with specified sampling mode
pub fn collect_cpu_usage_with_mode(mode: CpuSamplingMode) -> Result<Vec<f64>, SoulCollectorError> {
    let mut system = System::new();
    system.refresh_cpu();

    let sleep_duration = mode.sleep_duration();
    if sleep_duration.as_millis() > 0 {
        thread::sleep(sleep_duration);
        system.refresh_cpu();
    }

    let cpu_usage: Vec<f64> = system
        .cpus()
        .iter()
        .map(|cpu| cpu.cpu_usage() as f64)
        .map(|usage| usage.clamp(0.0, 100.0))
        .collect();

    if cpu_usage.is_empty() {
        return Err(SoulCollectorError::SystemMetricsError(
            "Failed to collect CPU usage data".to_string(),
        ));
    }

    Ok(cpu_usage)
}

/// Default collection uses accurate mode
pub fn collect_cpu_usage() -> Result<Vec<f64>, SoulCollectorError> {
    collect_cpu_usage_with_mode(CpuSamplingMode::Accurate)
}
```

**Performance Characteristics:**

- **Accurate mode:** 50ms, ±2% accuracy
- **Fast mode:** 10ms, ±5% accuracy (5x faster)
- **Instant mode:** <1ms, ±15% accuracy (50x faster)

**Use Cases:**

- **Accurate:** Monitoring dashboards, detailed analysis
- **Fast:** High-frequency polling, general monitoring
- **Instant:** Snapshots, quick checks, low-overhead monitoring

### 3. Smart Caching System

**Location:** `soul-core-cli/src/metrics/cache.rs` (new file)

**Interface:**

```rust
use std::time::{Duration, Instant};
use std::sync::{Arc, Mutex};

/// Cache entry with TTL
#[derive(Debug, Clone)]
struct CacheEntry<T> {
    data: T,
    timestamp: Instant,
    ttl: Duration,
}

impl<T> CacheEntry<T> {
    fn is_valid(&self) -> bool {
        self.timestamp.elapsed() < self.ttl
    }
}

/// Metrics cache for static/slow-changing data
pub struct MetricsCache {
    system_info: Arc<Mutex<Option<CacheEntry<SystemInfo>>>>,
    disk_layout: Arc<Mutex<Option<CacheEntry<Vec<DiskMetrics>>>>>,
    network_interfaces: Arc<Mutex<Option<CacheEntry<Vec<String>>>>>,
    default_ttl: Duration,
}

impl MetricsCache {
    pub fn new(default_ttl: Duration) -> Self {
        Self {
            system_info: Arc::new(Mutex::new(None)),
            disk_layout: Arc::new(Mutex::new(None)),
            network_interfaces: Arc::new(Mutex::new(None)),
            default_ttl,
        }
    }

    pub fn get_system_info(&self) -> Result<Option<SystemInfo>, SoulCollectorError> {
        let cache = self.system_info.lock().unwrap();
        Ok(cache.as_ref().filter(|e| e.is_valid()).map(|e| e.data.clone()))
    }

    pub fn set_system_info(&self, data: SystemInfo) {
        let mut cache = self.system_info.lock().unwrap();
        *cache = Some(CacheEntry {
            data,
            timestamp: Instant::now(),
            ttl: self.default_ttl,
        });
    }

    pub fn invalidate_all(&self) {
        *self.system_info.lock().unwrap() = None;
        *self.disk_layout.lock().unwrap() = None;
        *self.network_interfaces.lock().unwrap() = None;
    }

    // Similar methods for disk_layout and network_interfaces
}

/// Global cache instance
lazy_static! {
    static ref METRICS_CACHE: MetricsCache = MetricsCache::new(Duration::from_secs(60));
}

/// Get or collect system info with caching
pub fn get_system_info_cached() -> Result<SystemInfo, SoulCollectorError> {
    if let Some(cached) = METRICS_CACHE.get_system_info()? {
        return Ok(cached);
    }

    let info = system_info::collect_system_info()?;
    METRICS_CACHE.set_system_info(info.clone());
    Ok(info)
}
```

**Cache Strategy:**

- **System Info:** 60s TTL (OS version, hostname, CPU count rarely change)
- **Disk Layout:** 30s TTL (mount points change infrequently)
- **Network Interfaces:** 10s TTL (interfaces can be added/removed)
- **Dynamic Metrics:** Never cached (CPU, memory, network traffic)

### 4. Optimized Network Collection

**Location:** `soul-core-cli/src/metrics/network.rs`

**macOS Optimization:**

```rust
/// Cached interface list for macOS
static INTERFACE_CACHE: Mutex<Option<(Vec<String>, Instant)>> = Mutex::new(None);

fn collect_network_metrics_macos_optimized() -> Result<Vec<NetworkMetrics>, SoulCollectorError> {
    // Check if we need to refresh interface list
    let mut cache = INTERFACE_CACHE.lock().unwrap();
    let should_refresh = cache.as_ref()
        .map(|(_, timestamp)| timestamp.elapsed() > Duration::from_secs(10))
        .unwrap_or(true);

    let interfaces = if should_refresh {
        // Full netstat parse to get interface list
        let interfaces = parse_netstat_interfaces()?;
        *cache = Some((interfaces.clone(), Instant::now()));
        interfaces
    } else {
        // Use cached interface list
        cache.as_ref().unwrap().0.clone()
    };

    // Only refresh traffic counters for known interfaces
    let metrics = refresh_traffic_counters(&interfaces)?;
    Ok(metrics)
}
```

**Linux Optimization:**

```rust
fn collect_network_metrics_linux_optimized() -> Result<Vec<NetworkMetrics>, SoulCollectorError> {
    // Direct /proc/net/dev parsing (no subprocess spawning)
    let proc_net_dev = std::fs::read_to_string("/proc/net/dev")?;

    // Parse in single pass
    let metrics: Vec<NetworkMetrics> = proc_net_dev
        .lines()
        .skip(2)
        .filter_map(|line| parse_proc_net_dev_line(line))
        .collect();

    Ok(metrics)
}
```

### 5. Optimized Disk Collection

**Location:** `soul-core-cli/src/metrics/disk.rs`

**Optimization:**

```rust
pub fn collect_disk_metrics_optimized() -> Result<Vec<DiskMetrics>, SoulCollectorError> {
    // Initialize System with only disk refresh
    let mut system = System::new_with_specifics(
        RefreshKind::new().with_disks_list()
    );

    // Single refresh operation
    system.refresh_disks();

    let mut disk_metrics: Vec<DiskMetrics> = system
        .disks()
        .iter()
        .filter(|disk| !is_virtual_filesystem(disk))  // Skip virtual filesystems
        .map(|disk| create_disk_metrics(disk))
        .collect();

    disk_metrics.sort_by(|a, b| a.mount_point.cmp(&b.mount_point));
    Ok(disk_metrics)
}

fn is_virtual_filesystem(disk: &Disk) -> bool {
    let fs_type = String::from_utf8_lossy(disk.file_system()).to_lowercase();
    matches!(fs_type.as_str(),
        "devfs" | "tmpfs" | "sysfs" | "proc" | "devtmpfs" | "cgroup" | "cgroup2"
    )
}
```

## Data Models

### Performance Metrics Tracking

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CollectionPerformanceMetrics {
    /// Total collection time in milliseconds
    pub total_time_ms: f64,
    /// Individual component times
    pub component_times: HashMap<String, f64>,
    /// Whether parallel collection was used
    pub parallel_collection: bool,
    /// CPU sampling mode used
    pub cpu_mode: String,
    /// Cache hit rate
    pub cache_hit_rate: f32,
    /// Number of metrics collected
    pub metrics_count: usize,
}
```

### Configuration Model

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceConfig {
    /// Enable parallel collection
    pub parallel_collection: bool,
    /// CPU sampling mode
    pub cpu_sampling_mode: CpuSamplingMode,
    /// Cache TTL in seconds
    pub cache_ttl_seconds: u64,
    /// Enable caching
    pub enable_cache: bool,
    /// Skip virtual filesystems
    pub skip_virtual_disks: bool,
}

impl Default for PerformanceConfig {
    fn default() -> Self {
        Self {
            parallel_collection: true,
            cpu_sampling_mode: CpuSamplingMode::Accurate,
            cache_ttl_seconds: 60,
            enable_cache: true,
            skip_virtual_disks: true,
        }
    }
}
```

## Error Handling

### Graceful Degradation Strategy

```rust
pub fn collect_system_metrics_with_fallback() -> Result<SystemMetrics, SoulCollectorError> {
    // Try parallel collection first
    match collect_system_metrics_parallel_safe() {
        Ok(metrics) => {
            log::debug!("Parallel collection succeeded");
            Ok(metrics)
        }
        Err(e) => {
            log::warn!("Parallel collection failed: {}, falling back to sequential", e);
            collect_system_metrics_sequential()
        }
    }
}

fn collect_system_metrics_parallel_safe() -> Result<SystemMetrics, SoulCollectorError> {
    // Check if tokio runtime is available
    let runtime = tokio::runtime::Handle::try_current()
        .or_else(|_| {
            // Create temporary runtime if needed
            tokio::runtime::Runtime::new()
                .map(|rt| rt.handle().clone())
                .map_err(|e| SoulCollectorError::SystemMetricsError(
                    format!("Failed to create async runtime: {}", e)
                ))
        })?;

    runtime.block_on(collect_system_metrics_parallel())
}
```

### Error Recovery

1. **Parallel Collection Failure:** Fall back to sequential
2. **Cache Corruption:** Invalidate and re-collect
3. **Platform-Specific Failure:** Use generic sysinfo fallback
4. **Async Runtime Unavailable:** Use synchronous collection

## Testing Strategy

### Unit Tests

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cpu_sampling_modes() {
        let accurate = collect_cpu_usage_with_mode(CpuSamplingMode::Accurate).unwrap();
        let fast = collect_cpu_usage_with_mode(CpuSamplingMode::Fast).unwrap();
        let instant = collect_cpu_usage_with_mode(CpuSamplingMode::Instant).unwrap();

        assert_eq!(accurate.len(), fast.len());
        assert_eq!(fast.len(), instant.len());

        // All modes should return valid percentages
        for usage in &accurate {
            assert!(*usage >= 0.0 && *usage <= 100.0);
        }
    }

    #[tokio::test]
    async fn test_parallel_collection() {
        let parallel_result = collect_system_metrics_parallel().await;
        assert!(parallel_result.is_ok());

        let sequential_result = collect_system_metrics_sequential();
        assert!(sequential_result.is_ok());

        // Both should return similar data structures
        let parallel = parallel_result.unwrap();
        let sequential = sequential_result.unwrap();

        assert_eq!(parallel.cpu_usage.len(), sequential.cpu_usage.len());
    }

    #[test]
    fn test_metrics_cache() {
        let cache = MetricsCache::new(Duration::from_secs(1));

        // First call should miss cache
        assert!(cache.get_system_info().unwrap().is_none());

        // Set cache
        let info = system_info::collect_system_info().unwrap();
        cache.set_system_info(info.clone());

        // Second call should hit cache
        assert!(cache.get_system_info().unwrap().is_some());

        // Wait for expiry
        std::thread::sleep(Duration::from_secs(2));
        assert!(cache.get_system_info().unwrap().is_none());
    }
}
```

### Performance Benchmarks

```rust
#[cfg(test)]
mod benchmarks {
    use super::*;
    use std::time::Instant;

    #[test]
    fn benchmark_parallel_vs_sequential() {
        let iterations = 10;

        // Benchmark sequential
        let start = Instant::now();
        for _ in 0..iterations {
            let _ = collect_system_metrics_sequential();
        }
        let sequential_time = start.elapsed().as_millis() / iterations;

        // Benchmark parallel
        let start = Instant::now();
        for _ in 0..iterations {
            let _ = collect_system_metrics_with_fallback();
        }
        let parallel_time = start.elapsed().as_millis() / iterations;

        println!("Sequential: {}ms, Parallel: {}ms", sequential_time, parallel_time);
        assert!(parallel_time < sequential_time * 60 / 100); // At least 40% faster
    }
}
```

### Integration Tests

```rust
#[cfg(test)]
mod integration_tests {
    #[test]
    fn test_cli_with_cpu_modes() {
        // Test accurate mode
        let output = Command::new("./target/release/soul-collector")
            .args(&["snapshot", "--cpu-mode", "accurate"])
            .output()
            .unwrap();
        assert!(output.status.success());

        // Test fast mode
        let output = Command::new("./target/release/soul-collector")
            .args(&["snapshot", "--cpu-mode", "fast"])
            .output()
            .unwrap();
        assert!(output.status.success());

        // Test instant mode
        let output = Command::new("./target/release/soul-collector")
            .args(&["snapshot", "--cpu-mode", "instant"])
            .output()
            .unwrap();
        assert!(output.status.success());
    }
}
```

## Implementation Plan

### Phase 1: Quick Wins (1-2 hours)

**Target: 344ms → 200-250ms (30% improvement)**

1. Implement CPU sampling modes
2. Add CLI flags for mode selection
3. Optimize disk refresh calls
4. Skip virtual filesystems by default

### Phase 2: Parallel Collection (2-3 hours)

**Target: 200ms → 80-120ms (65% improvement)**

1. Refactor metrics collection to async
2. Implement tokio::join! for parallel execution
3. Add fallback to sequential
4. Update tests for async behavior

### Phase 3: Smart Caching (1-2 hours)

**Target: 80-120ms → 60-90ms (75% improvement)**

1. Implement MetricsCache structure
2. Cache system_info and disk layout
3. Add cache TTL configuration
4. Add cache invalidation logic

### Phase 4: Network Optimization (2-3 hours)

**Target: 60-90ms → 50-70ms (80% improvement)**

1. Implement platform-specific optimizations
2. Cache interface lists
3. Optimize parsing logic
4. Add performance monitoring

## Risk Mitigation

### Potential Risks

1. **Async Runtime Overhead:** Tokio might add initialization cost

   - **Mitigation:** Reuse runtime, lazy initialization, fallback to sync

2. **Platform Compatibility:** Optimizations might not work on all platforms

   - **Mitigation:** Platform-specific code with fallbacks, comprehensive testing

3. **Cache Invalidation:** Stale cache might show incorrect data

   - **Mitigation:** Conservative TTLs, manual invalidation option, monitoring

4. **Breaking Changes:** API changes might break existing code
   - **Mitigation:** Maintain backward compatibility, deprecation warnings

### Testing Requirements

- Unit tests for all new components
- Integration tests for CLI flags
- Performance benchmarks for each phase
- Platform-specific testing (macOS, Linux, Windows)
- Stress testing for continuous monitoring

## Success Criteria

1. **Performance:** Sub-100ms average collection time achieved
2. **Reliability:** No data loss or accuracy degradation
3. **Compatibility:** Works on all supported platforms
4. **Maintainability:** Clean code with comprehensive tests
5. **Usability:** Clear CLI options and documentation

## Performance Targets Summary

| Phase    | Optimization                  | Target Time | Improvement |
| -------- | ----------------------------- | ----------- | ----------- |
| Baseline | Current implementation        | 344ms       | -           |
| Phase 1  | CPU modes + disk optimization | 200-250ms   | 30%         |
| Phase 2  | Parallel collection           | 80-120ms    | 65%         |
| Phase 3  | Smart caching                 | 60-90ms     | 75%         |
| Phase 4  | Network optimization          | 50-70ms     | 80%         |

**Final Target:** 50-70ms average collection time, enabling 10-20 Hz refresh rates for smooth real-time monitoring.
