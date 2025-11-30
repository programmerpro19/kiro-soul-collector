# Implementation Plan

## Phase 1: Quick Wins (1-2 hours)

### Task 1.1: Implement CPU Sampling Modes

- [ ] 1.1.1 Create CpuSamplingMode enum in `src/metrics/cpu.rs`

  - Add Accurate, Fast, and Instant variants
  - Implement sleep_duration() method
  - Implement from_str() for CLI parsing
  - _Requirements: 2.1, 2.2, 2.3, 2.6_

- [ ] 1.1.2 Implement collect_cpu_usage_with_mode() function

  - Accept CpuSamplingMode parameter
  - Use configurable sleep duration
  - Maintain accuracy validation
  - _Requirements: 2.1, 2.2, 2.3_

- [ ] 1.1.3 Add unit tests for CPU sampling modes
  - Test all three modes return valid data
  - Verify sleep durations are correct
  - Test mode parsing from strings
  - _Requirements: 10.1_

### Task 1.2: Add CLI Flags for CPU Modes

- [ ] 1.2.1 Add --cpu-mode flag to monitor command in `src/main.rs`

  - Accept "accurate", "fast", "instant" values
  - Default to "accurate" for backward compatibility
  - Add validation and error messages
  - _Requirements: 2.1, 2.2, 2.3, 2.6_

- [ ] 1.2.2 Add --cpu-mode flag to snapshot command

  - Consistent with monitor command
  - Update help text and examples
  - _Requirements: 2.1, 2.2, 2.3_

- [ ] 1.2.3 Add environment variable support

  - Read SOUL_COLLECTOR_CPU_MODE
  - CLI flag overrides environment variable
  - Document in help text
  - _Requirements: 8.4_

- [ ] 1.2.4 Update CLI runner to pass CPU mode to collection
  - Modify runner::run_monitoring_loop()
  - Pass mode to metrics collection
  - _Requirements: 2.1, 2.2, 2.3_

### Task 1.3: Optimize Disk Collection

- [ ] 1.3.1 Use System::new_with_specifics() in `src/metrics/disk.rs`

  - Initialize with RefreshKind::new().with_disks_list()
  - Remove redundant refresh_disks_list() call
  - Benchmark performance improvement
  - _Requirements: 5.1, 5.2_

- [ ] 1.3.2 Implement virtual filesystem filtering

  - Create is_virtual_filesystem() helper function
  - Filter out devfs, tmpfs, sysfs, proc, etc.
  - Make filtering optional via flag
  - _Requirements: 5.4_

- [ ] 1.3.3 Add --all-disks flag to CLI

  - Include virtual filesystems when specified
  - Update help text
  - _Requirements: 5.5_

- [ ] 1.3.4 Add unit tests for disk optimization
  - Test virtual filesystem detection
  - Verify filtering works correctly
  - Test --all-disks flag behavior
  - _Requirements: 10.1_

### Task 1.4: Phase 1 Performance Validation

- [ ] 1.4.1 Run benchmark suite

  - Measure collection time with each CPU mode
  - Verify disk optimization impact
  - Compare against baseline (344ms)
  - _Requirements: 6.1, 6.2, 9.1_

- [ ] 1.4.2 Validate accuracy is maintained

  - Compare CPU readings across modes
  - Verify disk metrics are correct
  - Test on multiple systems
  - _Requirements: 2.5, 5.5_

- [ ] 1.4.3 Document Phase 1 results
  - Record performance improvements
  - Note any issues or limitations
  - Update benchmark baseline
  - _Requirements: 6.3_

## Phase 2: Parallel Collection (2-3 hours)

### Task 2.1: Create Async Collection Infrastructure

- [ ] 2.1.1 Add tokio dependency features to Cargo.toml

  - Ensure rt-multi-thread feature is enabled
  - Verify compatibility with existing code
  - _Requirements: 1.1_

- [ ] 2.1.2 Create async wrapper functions for each metric type

  - Wrap cpu::collect_cpu_usage() in async block
  - Wrap memory::collect_memory_metrics() in async block
  - Wrap disk::collect_disk_metrics() in async block
  - Wrap network::collect_network_metrics() in async block
  - Wrap gpu::collect_gpu_metrics() in async block
  - Wrap system_info::collect_system_info() in async block
  - _Requirements: 1.1, 1.2_

- [ ] 2.1.3 Add unit tests for async wrappers
  - Verify each wrapper returns correct data
  - Test error handling
  - _Requirements: 10.1_

### Task 2.2: Implement Parallel Collection Function

- [ ] 2.2.1 Create collect_system_metrics_parallel() in `src/metrics/mod.rs`

  - Use tokio::spawn for each collection task
  - Use tokio::join! to await all tasks
  - Handle task join errors properly
  - _Requirements: 1.1, 1.2_

- [ ] 2.2.2 Implement result unwrapping and error aggregation

  - Unwrap each task result
  - Propagate errors appropriately
  - Maintain error context
  - _Requirements: 1.4_

- [ ] 2.2.3 Construct SystemMetrics from parallel results

  - Ensure all fields are populated correctly
  - Calculate metadata (collection time, etc.)
  - _Requirements: 1.1, 1.5_

- [ ] 2.2.4 Add comprehensive tests for parallel collection
  - Test successful parallel execution
  - Test error handling in parallel context
  - Verify data consistency with sequential
  - _Requirements: 10.2_

### Task 2.3: Implement Fallback Mechanism

- [ ] 2.3.1 Create collect_system_metrics_sequential() function

  - Rename current collect_system_metrics() implementation
  - Keep as fallback for compatibility
  - _Requirements: 1.4, 7.2_

- [ ] 2.3.2 Implement collect_system_metrics_with_fallback()

  - Try parallel collection first
  - Fall back to sequential on error
  - Log fallback events for monitoring
  - _Requirements: 1.4, 7.2, 7.4_

- [ ] 2.3.3 Update main collect_system_metrics() function

  - Check for tokio runtime availability
  - Use parallel if available, sequential otherwise
  - Maintain backward compatibility
  - _Requirements: 7.1, 7.2, 7.3_

- [ ] 2.3.4 Add tests for fallback behavior
  - Test fallback when async runtime unavailable
  - Test fallback on parallel collection error
  - Verify no data loss during fallback
  - _Requirements: 10.1, 10.2_

### Task 2.4: CLI Integration for Parallel Collection

- [ ] 2.4.1 Add --parallel-collection flag to CLI

  - Enable explicit parallel collection
  - _Requirements: 8.2_

- [ ] 2.4.2 Add --sequential-collection flag to CLI

  - Disable parallel collection explicitly
  - Useful for debugging or compatibility
  - _Requirements: 8.3_

- [ ] 2.4.3 Update CLI runner to use parallel collection

  - Modify runner::run_monitoring_loop()
  - Use async runtime in monitoring loop
  - _Requirements: 1.1, 1.2_

- [ ] 2.4.4 Add integration tests for CLI flags
  - Test --parallel-collection flag
  - Test --sequential-collection flag
  - Verify output is correct in both modes
  - _Requirements: 10.1_

### Task 2.5: Phase 2 Performance Validation

- [ ] 2.5.1 Run comprehensive benchmark suite

  - Measure parallel vs sequential performance
  - Test with different CPU modes
  - Verify 60%+ improvement achieved
  - _Requirements: 6.1, 6.2, 9.2_

- [ ] 2.5.2 Validate data consistency

  - Compare parallel and sequential results
  - Ensure no data loss or corruption
  - Test across multiple platforms
  - _Requirements: 1.5, 10.2, 10.5_

- [ ] 2.5.3 Stress test parallel collection

  - Run continuous monitoring for extended periods
  - Monitor for memory leaks or performance degradation
  - Test high-frequency collection (10+ Hz)
  - _Requirements: 10.4_

- [ ] 2.5.4 Document Phase 2 results
  - Record performance improvements
  - Document any platform-specific issues
  - Update benchmark baseline
  - _Requirements: 6.3_

## Phase 3: Smart Caching (1-2 hours)

### Task 3.1: Implement Caching Infrastructure

- [ ] 3.1.1 Create `src/metrics/cache.rs` module

  - Define CacheEntry<T> struct with TTL
  - Implement is_valid() method
  - Add to module exports
  - _Requirements: 3.1, 3.2, 3.3_

- [ ] 3.1.2 Implement MetricsCache struct

  - Add fields for system_info, disk_layout, network_interfaces
  - Implement new() constructor with configurable TTL
  - Add thread-safe access with Arc<Mutex<>>
  - _Requirements: 3.1, 3.2_

- [ ] 3.1.3 Implement cache getter methods

  - get_system_info() with validity check
  - get_disk_layout() with validity check
  - get_network_interfaces() with validity check
  - _Requirements: 3.3_

- [ ] 3.1.4 Implement cache setter methods

  - set_system_info() with timestamp
  - set_disk_layout() with timestamp
  - set_network_interfaces() with timestamp
  - _Requirements: 3.1, 3.2_

- [ ] 3.1.5 Implement cache invalidation

  - invalidate_all() method
  - Individual invalidation methods
  - _Requirements: 3.4_

- [ ] 3.1.6 Add unit tests for caching
  - Test cache hit/miss behavior
  - Test TTL expiration
  - Test invalidation
  - Test thread safety
  - _Requirements: 10.1_

### Task 3.2: Integrate Caching into Collection

- [ ] 3.2.1 Create global METRICS_CACHE instance

  - Use lazy_static! for initialization
  - Configure default TTL (60s)
  - _Requirements: 3.1_

- [ ] 3.2.2 Implement get_system_info_cached() function

  - Check cache first
  - Collect and cache on miss
  - Return cached data on hit
  - _Requirements: 3.1, 3.3_

- [ ] 3.2.3 Implement get_disk_layout_cached() function

  - Similar pattern to system_info
  - Use 30s TTL for disk layout
  - _Requirements: 3.2, 3.3_

- [ ] 3.2.4 Update collect_system_metrics_parallel() to use cache

  - Use cached system_info when available
  - Use cached disk_layout when available
  - Collect fresh data for dynamic metrics
  - _Requirements: 3.1, 3.2, 3.3, 3.5_

- [ ] 3.2.5 Add tests for cached collection
  - Verify cache is used when valid
  - Verify fresh collection when cache expired
  - Test cache hit rate calculation
  - _Requirements: 10.1_

### Task 3.3: CLI Integration for Caching

- [ ] 3.3.1 Add --no-cache flag to CLI

  - Disable all caching when specified
  - Useful for debugging or ensuring fresh data
  - _Requirements: 3.6_

- [ ] 3.3.2 Add --cache-ttl flag to CLI

  - Accept TTL value in seconds
  - Override default cache TTL
  - _Requirements: 8.1_

- [ ] 3.3.3 Add environment variable support

  - Read SOUL_COLLECTOR_CACHE_TTL
  - CLI flag overrides environment variable
  - _Requirements: 8.5_

- [ ] 3.3.4 Add cache statistics to output

  - Show cache hit rate in metadata
  - Optional --show-cache-stats flag
  - _Requirements: 6.5_

- [ ] 3.3.5 Add integration tests for cache flags
  - Test --no-cache flag
  - Test --cache-ttl flag
  - Verify cache behavior
  - _Requirements: 10.1_

### Task 3.4: Phase 3 Performance Validation

- [ ] 3.4.1 Run benchmark suite with caching

  - Measure first collection (cache miss)
  - Measure subsequent collections (cache hit)
  - Calculate average improvement
  - _Requirements: 6.1, 6.2, 9.3_

- [ ] 3.4.2 Validate cache accuracy

  - Ensure cached data is correct
  - Test cache invalidation scenarios
  - Verify TTL behavior
  - _Requirements: 3.3, 3.4_

- [ ] 3.4.3 Test cache hit rate in real scenarios

  - Run continuous monitoring
  - Measure cache effectiveness
  - Tune TTL values if needed
  - _Requirements: 3.5_

- [ ] 3.4.4 Document Phase 3 results
  - Record performance improvements
  - Document cache hit rates
  - Update benchmark baseline
  - _Requirements: 6.3_

## Phase 4: Network Optimization (2-3 hours)

### Task 4.1: Implement macOS Network Optimization

- [ ] 4.1.1 Create interface cache for macOS in `src/metrics/network.rs`

  - Add static INTERFACE_CACHE with Mutex
  - Store interface list with timestamp
  - _Requirements: 4.1_

- [ ] 4.1.2 Implement collect_network_metrics_macos_optimized()

  - Check interface cache validity
  - Refresh interface list only when needed (10s TTL)
  - Refresh traffic counters for known interfaces
  - _Requirements: 4.1, 4.3_

- [ ] 4.1.3 Optimize netstat parsing

  - Cache parsed interface list
  - Only parse traffic counters on subsequent calls
  - _Requirements: 4.1_

- [ ] 4.1.4 Add interface change detection

  - Detect when interfaces are added/removed
  - Invalidate cache on changes
  - _Requirements: 4.4_

- [ ] 4.1.5 Add tests for macOS optimization
  - Test interface caching
  - Test cache invalidation
  - Verify accuracy maintained
  - _Requirements: 10.1, 10.5_

### Task 4.2: Implement Linux Network Optimization

- [ ] 4.2.1 Optimize /proc/net/dev parsing in collect_network_metrics_linux()

  - Use single-pass parsing
  - Avoid unnecessary allocations
  - Cache interface list
  - _Requirements: 4.2, 4.3_

- [ ] 4.2.2 Implement efficient line parsing

  - Create parse_proc_net_dev_line() helper
  - Use zero-copy parsing where possible
  - _Requirements: 4.2_

- [ ] 4.2.3 Add interface change detection for Linux

  - Monitor /proc/net/dev for changes
  - Invalidate cache when needed
  - _Requirements: 4.4_

- [ ] 4.2.4 Add tests for Linux optimization
  - Test /proc/net/dev parsing
  - Test interface caching
  - Verify accuracy maintained
  - _Requirements: 10.1, 10.5_

### Task 4.3: Update Network Collection Entry Point

- [ ] 4.3.1 Update collect_network_metrics() to use optimized versions

  - Use platform-specific optimized functions
  - Fall back to sysinfo on error
  - _Requirements: 4.1, 4.2, 4.5_

- [ ] 4.3.2 Add performance logging

  - Log collection time for network metrics
  - Track optimization effectiveness
  - _Requirements: 6.5_

- [ ] 4.3.3 Add integration tests
  - Test optimized network collection
  - Verify fallback behavior
  - Test across platforms
  - _Requirements: 10.5_

### Task 4.4: Phase 4 Performance Validation

- [ ] 4.4.1 Run final benchmark suite

  - Measure all optimizations combined
  - Test on macOS, Linux, and Windows
  - Verify sub-100ms target achieved
  - _Requirements: 6.1, 6.2, 9.4, 9.5_

- [ ] 4.4.2 Validate network accuracy

  - Compare with external tools
  - Verify traffic counters are correct
  - Test interface detection
  - _Requirements: 4.5_

- [ ] 4.4.3 Stress test complete system

  - Run continuous monitoring at 10+ Hz
  - Monitor resource usage
  - Test for memory leaks
  - Verify stability over extended periods
  - _Requirements: 10.4_

- [ ] 4.4.4 Document Phase 4 results
  - Record final performance metrics
  - Document platform-specific behavior
  - Create performance comparison chart
  - _Requirements: 6.3_

## Phase 5: Documentation and Polish (1 hour)

### Task 5.1: Update Documentation

- [ ] 5.1.1 Update README.md with performance information

  - Document new CLI flags
  - Explain CPU sampling modes
  - Show performance benchmarks
  - _Requirements: 2.1, 2.2, 2.3_

- [ ] 5.1.2 Update CLI help text

  - Add detailed descriptions for new flags
  - Provide usage examples
  - Document environment variables
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ] 5.1.3 Create performance tuning guide

  - Explain when to use each CPU mode
  - Document cache configuration
  - Provide optimization tips
  - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2_

- [ ] 5.1.4 Update API documentation
  - Document new async functions
  - Explain caching behavior
  - Add code examples
  - _Requirements: 7.5_

### Task 5.2: Create Configuration File Support

- [ ] 5.2.1 Define configuration file format

  - Create PerformanceConfig struct
  - Support TOML format
  - Define default values
  - _Requirements: 8.6_

- [ ] 5.2.2 Implement config file loading

  - Read from ~/.soul-collector/config.toml
  - Parse performance settings
  - Merge with CLI flags and env vars
  - _Requirements: 8.6_

- [ ] 5.2.3 Add config file examples

  - Create example config files
  - Document all options
  - _Requirements: 8.6_

- [ ] 5.2.4 Add tests for config loading
  - Test config file parsing
  - Test precedence (CLI > env > config > default)
  - _Requirements: 10.1_

### Task 5.3: Performance Monitoring Features

- [ ] 5.3.1 Add --show-performance flag

  - Display collection time statistics
  - Show component breakdown
  - Display cache hit rates
  - _Requirements: 6.5_

- [ ] 5.3.2 Implement performance tracking

  - Track collection times over time
  - Calculate moving averages
  - Detect performance degradation
  - _Requirements: 6.5_

- [ ] 5.3.3 Add performance metrics to JSON output
  - Include CollectionPerformanceMetrics in output
  - Make optional via flag
  - _Requirements: 6.5_

### Task 5.4: Final Testing and Validation

- [ ] 5.4.1 Run complete test suite

  - All unit tests pass
  - All integration tests pass
  - All platform tests pass
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [ ] 5.4.2 Perform manual testing

  - Test all CLI flags
  - Test on different systems
  - Verify user experience
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [ ] 5.4.3 Run final performance benchmarks

  - Document baseline vs optimized
  - Create performance comparison charts
  - Verify all targets met
  - _Requirements: 6.1, 6.2, 6.3, 9.1, 9.2, 9.3, 9.4, 9.5_

- [ ] 5.4.4 Code review and cleanup
  - Review all changes
  - Remove debug code
  - Ensure code quality
  - Update comments
  - _Requirements: 7.1_

### Task 5.5: Release Preparation

- [ ] 5.5.1 Update CHANGELOG.md

  - Document all performance improvements
  - List new CLI flags
  - Note breaking changes (if any)
  - _Requirements: 7.1_

- [ ] 5.5.2 Update version numbers

  - Bump version in Cargo.toml
  - Update version in documentation
  - _Requirements: 7.1_

- [ ] 5.5.3 Create migration guide

  - Document changes from previous version
  - Provide upgrade instructions
  - Explain new features
  - _Requirements: 7.1_

- [ ] 5.5.4 Prepare release notes
  - Highlight performance improvements
  - Showcase new features
  - Include benchmark results
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

## Success Metrics

### Performance Targets

- [ ] Phase 1: 200-250ms average collection time (30% improvement)
- [ ] Phase 2: 80-120ms average collection time (65% improvement)
- [ ] Phase 3: 60-90ms average collection time (75% improvement)
- [ ] Phase 4: 50-70ms average collection time (80% improvement)
- [ ] Final: Support 10+ Hz refresh rate (100ms intervals)

### Quality Targets

- [ ] 100% test coverage for new code
- [ ] All platforms tested (macOS, Linux, Windows)
- [ ] No data accuracy regressions
- [ ] Backward compatibility maintained
- [ ] Documentation complete and accurate

### Deliverables

- [ ] Optimized CLI with sub-100ms collection time
- [ ] Comprehensive test suite
- [ ] Updated documentation
- [ ] Performance benchmarks and comparison charts
- [ ] Migration guide for users
- [ ] Release notes with performance highlights
