# Design Document

## Overview

This design addresses critical percentage calculation bugs in the Soul Collector CLI where CPU core percentages and disk usage percentages display incorrect values. The root cause analysis reveals potential issues in data type conversions, mathematical operations, or display formatting logic.

## Architecture

The percentage calculation system involves three main components:

1. **Metrics Collection Layer**: Raw system data gathering (CPU, disk, memory)
2. **Data Processing Layer**: Mathematical calculations and conversions
3. **Display Formatting Layer**: Terminal output with progress bars and percentages

## Components and Interfaces

### 1. CPU Metrics Component (`src/metrics/cpu.rs`)

**Current Implementation Analysis:**

- Uses `sysinfo` crate to collect CPU usage data
- Returns `Vec<f64>` with values expected to be 0.0-100.0
- May have conversion issues from `sysinfo::Cpu::cpu_usage()` return type

**Interface:**

```rust
pub fn collect_cpu_usage() -> Result<Vec<f64>, SoulCollectorError>
```

**Potential Issues:**

- `sysinfo::Cpu::cpu_usage()` returns `f32` but we cast to `f64`
- Possible unit mismatch (0.0-1.0 vs 0.0-100.0)

### 2. Disk Metrics Component (`src/metrics/disk.rs`)

**Current Implementation Analysis:**

- Calculates `usage_percentage = (used_space / total_space) * 100.0`
- Uses proper f64 arithmetic for precision
- Casts final result to f32

**Interface:**

```rust
pub struct DiskMetrics {
    pub usage_percentage: f32,
    // ... other fields
}
```

**Potential Issues:**

- Premature f32 casting may cause precision loss
- Display formatting may have additional conversion bugs

### 3. Display Formatting Component (`src/cli/display.rs`)

**Current Implementation Analysis:**

- Formats CPU cores: `"C{:02}: {} {:.1}%"`
- Formats disk usage: `"{:.1}% ({:.1}/{:.1} GB)"`
- Uses progress bars that should match percentage values

**Potential Issues:**

- Type confusion in format string arguments
- Progress bar calculations may use different values than displayed percentages

## Data Models

### CPU Usage Data Flow

```
sysinfo::Cpu::cpu_usage() -> f32 (0.0-100.0)
    ↓ cast to f64
Vec<f64> in SystemMetrics
    ↓ iterate as &f64
Display formatting with {:.1}%
```

### Disk Usage Data Flow

```
(used_space as f64 / total_space as f64) * 100.0 -> f64
    ↓ cast to f32
DiskMetrics.usage_percentage: f32
    ↓ format in display
Display with {:.1}%
```

## Error Handling

### Root Cause Investigation Strategy

1. **Data Collection Verification**

   - Add debug logging to capture raw sysinfo values
   - Verify sysinfo API documentation for return value ranges
   - Test with known system states

2. **Mathematical Operation Validation**

   - Add intermediate value logging in calculations
   - Verify floating-point precision is maintained
   - Check for integer division errors

3. **Display Formatting Validation**
   - Ensure format string arguments match expected types
   - Verify progress bar calculations use same values as text

### Debugging Approach

```rust
// Add debug logging to identify the exact point of error
pub fn collect_cpu_usage() -> Result<Vec<f64>, SoulCollectorError> {
    // ... existing code ...
    let raw_usage = cpu.cpu_usage(); // f32 from sysinfo
    eprintln!("DEBUG: Raw CPU usage for core {}: {}", i, raw_usage);
    let converted_usage = raw_usage as f64;
    eprintln!("DEBUG: Converted CPU usage: {}", converted_usage);
    // ...
}
```

## Testing Strategy

### Unit Tests

1. **CPU Percentage Calculation Tests**

   ```rust
   #[test]
   fn test_cpu_percentage_accuracy() {
       // Mock sysinfo to return known values
       // Verify our conversion maintains accuracy
   }
   ```

2. **Disk Percentage Calculation Tests**

   ```rust
   #[test]
   fn test_disk_percentage_calculation() {
       let total = 460_400_000_000u64; // 460.4 GB
       let used = 319_100_000_000u64;  // 319.1 GB
       let expected = 69.3f32;
       let actual = calculate_disk_percentage(used, total);
       assert!((actual - expected).abs() < 0.1);
   }
   ```

3. **Display Formatting Tests**
   ```rust
   #[test]
   fn test_percentage_display_formatting() {
       // Verify format strings produce expected output
       // Test edge cases (0%, 100%, high precision values)
   }
   ```

### Integration Tests

1. **End-to-End Percentage Accuracy**

   - Run CLI with known system state
   - Capture output and verify percentages match expected values
   - Test across different system configurations

2. **Progress Bar Consistency**
   - Verify progress bar fill levels match displayed percentages
   - Test with various percentage ranges

### Manual Testing Protocol

1. **Before Fix Verification**

   - Document current incorrect behavior
   - Capture screenshots/output showing 9% vs 90% discrepancy
   - Record actual system utilization using external tools

2. **After Fix Validation**
   - Compare CLI output with system monitoring tools
   - Verify percentages are mathematically correct
   - Test edge cases (very low/high usage)

## Implementation Plan

### Phase 1: Root Cause Analysis

1. Add comprehensive debug logging to identify where values become incorrect
2. Research sysinfo API documentation for CPU usage return values
3. Create minimal reproduction test cases

### Phase 2: Fix Implementation

1. Correct any unit conversion issues (0.0-1.0 vs 0.0-100.0)
2. Fix mathematical calculation errors
3. Ensure consistent data types throughout the pipeline
4. Update display formatting if needed

### Phase 3: Testing and Validation

1. Implement comprehensive unit tests
2. Add integration tests for percentage accuracy
3. Manual testing across different systems
4. Performance impact assessment

### Phase 4: Documentation and Prevention

1. Document correct percentage calculation patterns
2. Add code comments explaining unit expectations
3. Create developer guidelines for percentage handling
4. Consider adding compile-time checks for percentage ranges

## Risk Mitigation

### Potential Risks

1. **Breaking Changes**: Fixes might affect other parts of the system
2. **Platform Differences**: Different behavior on macOS/Linux/Windows
3. **Performance Impact**: Additional validation might slow collection

### Mitigation Strategies

1. Comprehensive testing before deployment
2. Platform-specific testing
3. Benchmark performance impact
4. Gradual rollout with monitoring

## Success Criteria

1. **Accuracy**: CPU and disk percentages match external monitoring tools within ±0.1%
2. **Consistency**: All percentage displays use the same calculation method
3. **Reliability**: Tests prevent regression of percentage calculation bugs
4. **Performance**: No significant impact on metrics collection speed
