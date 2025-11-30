# CLI Performance Optimization Spec

## Overview

This specification details a comprehensive performance optimization plan for the Soul Collector CLI metrics collection system. The goal is to reduce average collection time from **344ms to 50-70ms** (80-85% improvement), enabling real-time monitoring at 10+ Hz refresh rates.

## Current Performance Profile

**Baseline Benchmarks (macOS M-series, 12 cores, 50 iterations):**

| Component                      | Time     | Impact |
| ------------------------------ | -------- | ------ |
| Full System Metrics Collection | 344.46ms | 100%   |
| CPU Metrics Collection         | 53.48ms  | 15.4%  |
| Disk Metrics Collection        | 10.42ms  | 3.0%   |
| Memory Metrics Collection      | <1ms     | <1%    |
| Network Metrics Collection     | varies   | varies |
| JSON Serialization             | <1ms     | <1%    |

**Status:** ❌ Performance Unacceptable (target: <100ms)

## Root Cause Analysis

### Primary Bottlenecks

1. **Sequential Collection Pattern (280ms wasted)**

   - All metrics collected sequentially
   - CPU sleep blocks other collections
   - No parallelization of independent operations

2. **CPU Measurement Sleep (53ms)**

   - Required 50ms sleep for accurate CPU readings
   - Blocks entire collection pipeline
   - No configurable accuracy/speed trade-off

3. **Redundant System Calls**

   - Multiple disk refresh operations
   - Repeated network interface queries
   - Re-collection of static system info

4. **Platform-Specific Inefficiencies**
   - macOS: subprocess spawning for netstat
   - Linux: inefficient /proc parsing
   - No caching of slowly-changing data

## Optimization Strategy

### Four-Phase Approach

```
Phase 1: Quick Wins (1-2 hours)
├─ CPU sampling modes (accurate/fast/instant)
├─ Disk collection optimization
└─ Virtual filesystem filtering
Target: 344ms → 200-250ms (30% improvement)

Phase 2: Parallel Collection (2-3 hours)
├─ Async/await refactoring
├─ Concurrent metric collection
└─ Graceful fallback mechanism
Target: 200ms → 80-120ms (65% improvement)

Phase 3: Smart Caching (1-2 hours)
├─ Cache static system info (60s TTL)
├─ Cache disk layout (30s TTL)
└─ Cache network interfaces (10s TTL)
Target: 80-120ms → 60-90ms (75% improvement)

Phase 4: Network Optimization (2-3 hours)
├─ Platform-specific optimizations
├─ Interface list caching
└─ Efficient parsing
Target: 60-90ms → 50-70ms (80% improvement)
```

## Key Features

### 1. Parallel Metrics Collection

**Before (Sequential):**

```rust
let cpu = collect_cpu_usage()?;        // 53ms - blocks
let memory = collect_memory()?;        // <1ms - waits
let disk = collect_disk()?;            // 10ms - waits
// Total: 63ms+ (sequential)
```

**After (Parallel):**

```rust
let (cpu, memory, disk, network, gpu, sysinfo) = tokio::join!(
    spawn(collect_cpu_usage()),
    spawn(collect_memory()),
    spawn(collect_disk()),
    spawn(collect_network()),
    spawn(collect_gpu()),
    spawn(collect_sysinfo()),
);
// Total: ~60ms (parallel, max of individual times)
```

### 2. Configurable CPU Sampling Modes

| Mode         | Sleep Time | Accuracy | Use Case                                   |
| ------------ | ---------- | -------- | ------------------------------------------ |
| **Accurate** | 50ms       | ±2%      | Monitoring dashboards, detailed analysis   |
| **Fast**     | 10ms       | ±5%      | High-frequency polling, general monitoring |
| **Instant**  | 0ms        | ±15%     | Snapshots, quick checks, low overhead      |

**CLI Usage:**

```bash
soul-collector monitor --cpu-mode fast    # 5x faster CPU collection
soul-collector monitor --cpu-mode instant # 50x faster CPU collection
```

### 3. Smart Caching System

**Cached Data:**

- System info (OS, hostname, CPU count) - 60s TTL
- Disk layout (mount points, filesystems) - 30s TTL
- Network interfaces (interface list) - 10s TTL

**Dynamic Data (Never Cached):**

- CPU usage percentages
- Memory usage
- Disk space usage
- Network traffic counters

**CLI Control:**

```bash
soul-collector monitor --no-cache           # Disable caching
soul-collector monitor --cache-ttl 120      # Custom TTL (seconds)
```

### 4. Platform-Specific Optimizations

**macOS:**

- Cache netstat interface list
- Only refresh traffic counters
- Avoid repeated subprocess spawning

**Linux:**

- Direct /proc/net/dev parsing
- Single-pass parsing
- Zero-copy optimizations

**Windows:**

- Optimized WMI queries
- Interface list caching

## Performance Targets

| Phase    | Target Time | Improvement | Status      |
| -------- | ----------- | ----------- | ----------- |
| Baseline | 344ms       | -           | ✅ Measured |
| Phase 1  | 200-250ms   | 30%         | ⏳ Planned  |
| Phase 2  | 80-120ms    | 65%         | ⏳ Planned  |
| Phase 3  | 60-90ms     | 75%         | ⏳ Planned  |
| Phase 4  | 50-70ms     | 80%         | ⏳ Planned  |

**Final Goal:** 50-70ms average collection time, enabling 10-20 Hz refresh rates

## New CLI Flags

### Performance Control

- `--cpu-mode <accurate|fast|instant>` - CPU sampling accuracy
- `--parallel-collection` - Force parallel collection
- `--sequential-collection` - Force sequential collection (debugging)
- `--no-cache` - Disable all caching
- `--cache-ttl <seconds>` - Custom cache TTL
- `--all-disks` - Include virtual filesystems

### Monitoring

- `--show-performance` - Display collection time statistics
- `--show-cache-stats` - Display cache hit rates

### Environment Variables

- `SOUL_COLLECTOR_CPU_MODE` - Default CPU sampling mode
- `SOUL_COLLECTOR_CACHE_TTL` - Default cache TTL

## Architecture Changes

### New Modules

- `src/metrics/cache.rs` - Caching infrastructure
- `src/metrics/parallel.rs` - Parallel collection logic (optional)

### Modified Modules

- `src/metrics/mod.rs` - Add parallel collection
- `src/metrics/cpu.rs` - Add sampling modes
- `src/metrics/disk.rs` - Optimize refresh calls
- `src/metrics/network.rs` - Platform-specific optimizations
- `src/main.rs` - Add new CLI flags

### Dependencies

- `tokio` - Already included, ensure rt-multi-thread feature
- `lazy_static` - For global cache instance (optional, can use once_cell)

## Testing Strategy

### Unit Tests

- CPU sampling mode accuracy
- Cache hit/miss behavior
- Parallel vs sequential result consistency
- Platform-specific optimizations

### Integration Tests

- CLI flag behavior
- End-to-end performance
- Fallback mechanisms
- Cross-platform compatibility

### Performance Tests

- Benchmark each optimization phase
- Compare against baseline
- Validate target achievement
- Stress test continuous monitoring

### Platform Tests

- macOS (M-series and Intel)
- Linux (Ubuntu, Fedora, Arch)
- Windows (10, 11)

## Risk Mitigation

### Potential Risks

1. **Async Runtime Overhead**

   - Mitigation: Reuse runtime, lazy initialization, fallback to sync

2. **Platform Compatibility**

   - Mitigation: Platform-specific code with fallbacks, comprehensive testing

3. **Cache Invalidation Issues**

   - Mitigation: Conservative TTLs, manual invalidation option

4. **Breaking Changes**
   - Mitigation: Maintain backward compatibility, deprecation warnings

### Fallback Strategy

```
Parallel Collection Attempt
    ↓ (if fails)
Sequential Collection Fallback
    ↓ (always works)
Original Implementation
```

## Success Criteria

### Performance

- ✅ Sub-100ms average collection time
- ✅ 80%+ improvement over baseline
- ✅ Support 10+ Hz refresh rate
- ✅ No accuracy degradation

### Quality

- ✅ 100% test coverage for new code
- ✅ All platforms tested and working
- ✅ Backward compatibility maintained
- ✅ Graceful degradation on errors

### Usability

- ✅ Clear CLI options and help text
- ✅ Comprehensive documentation
- ✅ Performance tuning guide
- ✅ Migration guide for users

## Timeline

**Total Estimated Time:** 8-10 hours

- **Phase 1:** 1-2 hours (Quick wins)
- **Phase 2:** 2-3 hours (Parallel collection)
- **Phase 3:** 1-2 hours (Smart caching)
- **Phase 4:** 2-3 hours (Network optimization)
- **Phase 5:** 1 hour (Documentation and polish)

## Files

- `requirements.md` - Detailed requirements with acceptance criteria
- `design.md` - Technical design and architecture
- `tasks.md` - Implementation tasks and checklist

## Related Specs

- `percentage-calculation-fix` - Accuracy improvements
- `cli-in-place-display` - Display optimizations
- `soul-collector-v2-upgrade` - Overall v2 improvements

## References

- Current benchmark results: `soul-collector benchmark --iterations 50 --analyze`
- Performance optimization module: `src/performance_optimization.rs`
- Performance benchmark module: `src/performance_benchmark.rs`
- Tokio documentation: https://tokio.rs/
- sysinfo crate: https://docs.rs/sysinfo/

## Status

**Current Phase:** Planning Complete ✅  
**Next Step:** Begin Phase 1 Implementation  
**Target Completion:** TBD

---

**Last Updated:** 2025-11-22  
**Spec Version:** 1.0  
**Author:** Kiro AI Assistant
