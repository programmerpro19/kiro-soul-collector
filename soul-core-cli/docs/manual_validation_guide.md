# Manual Validation Guide

This guide explains how to perform manual validation testing of the Soul Collector CLI to verify percentage calculation accuracy against external system monitoring tools.

## Overview

The manual validation tests verify that our CLI's percentage calculations for CPU and disk usage match external system monitoring tools within a ±0.1% tolerance, satisfying requirements:

- **Requirement 1.1**: CPU core usage percentages match actual CPU utilization
- **Requirement 2.1**: Disk usage percentages calculated as (used_space / total_space) \* 100
- **Requirement 1.2**: CPU percentages preserved from system across different load states
- **Requirement 2.2**: Disk usage accuracy across different system configurations

## Test Scripts

### 1. Basic Shell Script (`manual_validation_test.sh`)

A comprehensive bash script that compares our CLI output with system tools like `top`, `df`, and creates artificial load conditions.

**Usage:**

```bash
cd soul-core-cli
./scripts/manual_validation_test.sh
```

**Features:**

- Compares CPU usage with `top` command
- Compares disk usage with `df` command
- Creates artificial CPU load (low, medium, high)
- Tests disk usage with temporary file creation
- Provides color-coded pass/fail results

### 2. Detailed Python Script (`detailed_validation_test.py`)

A more sophisticated Python script with better statistical analysis and multiple system tool integration.

**Usage:**

```bash
cd soul-core-cli
python3 scripts/detailed_validation_test.py [tolerance]
```

**Parameters:**

- `tolerance`: Optional tolerance percentage (default: 0.1)

**Features:**

- Multiple sampling for statistical accuracy
- Fallback to different system monitoring tools
- Detailed comparison reporting
- Structured test result logging
- Better error handling and cleanup

## Test Categories

### Test 6.1: Accuracy Against External Tools

**Baseline Accuracy Test:**

- Compares CPU usage with system tools during idle state
- Compares disk usage with `df` command
- Verifies measurements are within ±0.1% tolerance

**External Tools Used:**

- `top`: CPU usage monitoring (macOS/Linux)
- `iostat`: Alternative CPU monitoring (if available)
- `sar`: System activity reporter (if available)
- `df`: Disk usage reporting

### Test 6.2: Different System States

**CPU Load Testing:**

- **Low Load**: Single CPU-intensive process (~25% usage)
- **Medium Load**: Multiple processes (~50% usage)
- **High Load**: Many processes (~75%+ usage)

**Disk Edge Cases:**

- Creates temporary files to test disk usage changes
- Verifies accuracy with dynamic disk usage

**System Configuration Testing:**

- Tests across different CPU core counts
- Verifies accuracy on different filesystem types
- Tests with various memory pressure conditions

## Running the Tests

### Prerequisites

**Required Tools:**

- `bc`: Basic calculator for floating-point arithmetic
- `top`: CPU monitoring (usually pre-installed)
- `df`: Disk usage reporting (usually pre-installed)

**Installation on macOS:**

```bash
brew install bc
```

**Installation on Linux:**

```bash
# Ubuntu/Debian
sudo apt-get install bc

# CentOS/RHEL
sudo yum install bc
```

### Step-by-Step Execution

1. **Build the CLI:**

   ```bash
   cd soul-core-cli
   cargo build --release --bin soul-collector
   ```

2. **Run Basic Validation:**

   ```bash
   ./scripts/manual_validation_test.sh
   ```

3. **Run Detailed Validation:**

   ```bash
   python3 scripts/detailed_validation_test.py
   ```

4. **Run with Custom Tolerance:**
   ```bash
   python3 scripts/detailed_validation_test.py 0.2  # ±0.2% tolerance
   ```

## Expected Results

### Successful Test Output

```
=== Soul Collector Manual Validation Test ===
Testing percentage accuracy against external tools
Tolerance: ±0.1%

🔍 Testing baseline accuracy (idle system)...
  CPU Usage (baseline):
    Our CLI:    5.2%
    System:     5.1%
    Difference: +0.1%
    Status:     ✅ PASS (within ±0.1%)

💾 Testing disk usage accuracy
  Disk Usage (averaged over 5 samples):
    Our CLI:    69.3%
    System:     69.2%
    Difference: +0.1%
    Status:     ✅ PASS (within ±0.1%)

🎉 All manual validation tests PASSED!
Requirements 1.1, 2.1, 1.2, 2.2 are satisfied.
```

### Failure Investigation

If tests fail, check:

1. **Large CPU Differences (>1%):**

   - Verify sysinfo API usage in `src/metrics/cpu.rs`
   - Check for unit conversion issues (0.0-1.0 vs 0.0-100.0)
   - Review CPU percentage calculation logic

2. **Large Disk Differences (>1%):**

   - Verify disk space calculation in `src/metrics/disk.rs`
   - Check floating-point precision in calculations
   - Review filesystem-specific handling

3. **Inconsistent Results:**
   - Run tests multiple times to check for timing issues
   - Verify system load during testing
   - Check for background processes affecting measurements

## Troubleshooting

### Common Issues

**"bc calculator not found":**

```bash
# Install bc calculator
brew install bc  # macOS
sudo apt-get install bc  # Ubuntu
```

**"Permission denied" errors:**

```bash
# Make scripts executable
chmod +x scripts/manual_validation_test.sh
chmod +x scripts/detailed_validation_test.py
```

**High CPU differences during load tests:**

- This is expected during artificial load creation
- The test creates known load patterns to verify accuracy
- Differences should still be within tolerance after load stabilizes

**Python script fails:**

```bash
# Ensure Python 3 is available
python3 --version

# Install required modules (usually built-in)
# No additional packages required
```

### Platform-Specific Notes

**macOS:**

- Uses `top -l 1 -n 0` for CPU monitoring
- Activity Monitor can be used for manual verification
- Some system tools may require developer tools

**Linux:**

- Uses standard `top`, `iostat`, `sar` commands
- `htop` can be used for manual verification
- May need to install `sysstat` package for `iostat`/`sar`

## Manual Verification Steps

For additional confidence, manually verify results:

1. **Run our CLI:**

   ```bash
   ./target/release/soul-collector snapshot --format table
   ```

2. **Compare with Activity Monitor (macOS):**

   - Open Activity Monitor
   - Check CPU tab for overall usage
   - Compare individual core percentages

3. **Compare with htop (Linux):**

   ```bash
   htop
   ```

   - Check CPU usage bars
   - Compare with our CLI output

4. **Verify disk usage:**
   ```bash
   df -h /
   ```
   - Compare percentage with our CLI output

## Test Result Documentation

The validation tests automatically generate results that should be documented:

### Test Results Template

```
Manual Validation Test Results
Date: [DATE]
System: [OS VERSION]
CLI Version: [VERSION]

Test 6.1 - Accuracy Against External Tools:
✅ CPU baseline accuracy: PASS (difference: +0.05%)
✅ Disk usage accuracy: PASS (difference: -0.02%)

Test 6.2 - Different System States:
✅ Low CPU load accuracy: PASS (difference: +0.08%)
✅ Medium CPU load accuracy: PASS (difference: -0.03%)
✅ High CPU load accuracy: PASS (difference: +0.12%)
✅ Disk edge case accuracy: PASS (difference: +0.01%)

Overall: 6/6 tests PASSED
Requirements 1.1, 2.1, 1.2, 2.2: SATISFIED
```

This documentation ensures that the percentage calculation fixes are properly validated against real system monitoring tools and work correctly across different system states.
