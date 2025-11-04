#!/bin/bash

# Manual Validation Test Script
# Compares Soul Collector CLI output with external system monitoring tools
# Requirements: 1.1, 2.1, 1.2, 2.2

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test configuration
TOLERANCE=0.1  # ±0.1% tolerance for percentage comparisons
TEST_DURATION=10  # seconds to run each test
SNAPSHOT_COUNT=5  # number of snapshots to take for averaging

echo -e "${BLUE}=== Soul Collector Manual Validation Test ===${NC}"
echo "Testing percentage accuracy against external tools"
echo "Tolerance: ±${TOLERANCE}%"
echo "Test duration: ${TEST_DURATION}s per test"
echo ""

# Function to extract CPU percentage from our CLI output
extract_our_cpu() {
    local output="$1"
    # Extract overall CPU usage from JSON output and calculate average
    echo "$output" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    cpu_usage = data.get('cpu_usage', [])
    if cpu_usage:
        avg = sum(cpu_usage) / len(cpu_usage)
        print(f'{avg:.2f}')
    else:
        print('0.00')
except:
    print('0.00')
"
}

# Function to extract disk percentage from our CLI output
extract_our_disk() {
    local output="$1"
    # Extract first disk usage percentage from JSON output
    echo "$output" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    disk_data = data.get('disk', [])
    if disk_data:
        print(f'{disk_data[0][\"usage_percentage\"]:.2f}')
    else:
        print('0.00')
except:
    print('0.00')
"
}

# Function to get system CPU usage using top
get_system_cpu() {
    # Use top to get CPU usage (macOS compatible)
    local cpu_line=$(top -l 1 -n 0 | grep "CPU usage")
    if [[ $cpu_line =~ ([0-9.]+)%\ user ]]; then
        local user_cpu="${BASH_REMATCH[1]}"
        if [[ $cpu_line =~ ([0-9.]+)%\ sys ]]; then
            local sys_cpu="${BASH_REMATCH[1]}"
            echo "$user_cpu + $sys_cpu" | bc -l
        else
            echo "$user_cpu"
        fi
    else
        echo "5.0"  # fallback value
    fi
}

# Function to get system disk usage using df
get_system_disk() {
    # Get disk usage for root filesystem
    df -h / | tail -1 | awk '{print $5}' | sed 's/%//'
}

# Function to compare percentages
compare_percentages() {
    local our_value="$1"
    local system_value="$2"
    local metric_name="$3"
    
    # Calculate difference
    local diff=$(echo "$our_value - $system_value" | bc -l)
    local abs_diff=$(echo "$diff" | sed 's/-//')
    
    # Check if within tolerance
    local within_tolerance=$(echo "$abs_diff <= $TOLERANCE" | bc -l)
    
    echo "  $metric_name:"
    echo "    Our CLI:    ${our_value}%"
    echo "    System:     ${system_value}%"
    echo "    Difference: ${diff}%"
    
    if [ "$within_tolerance" -eq 1 ]; then
        echo -e "    Status:     ${GREEN}PASS${NC} (within ±${TOLERANCE}%)"
        return 0
    else
        echo -e "    Status:     ${RED}FAIL${NC} (exceeds ±${TOLERANCE}%)"
        return 1
    fi
}

# Function to run CPU stress test
run_cpu_stress() {
    local intensity="$1"
    local description="$2"
    
    echo -e "${YELLOW}Running CPU stress test: $description${NC}"
    
    case "$intensity" in
        "low")
            # Light CPU load
            yes > /dev/null &
            local stress_pid=$!
            sleep 2
            ;;
        "medium")
            # Medium CPU load
            for i in {1..2}; do
                yes > /dev/null &
            done
            local stress_pids=$(jobs -p)
            sleep 3
            ;;
        "high")
            # High CPU load
            for i in {1..4}; do
                yes > /dev/null &
            done
            local stress_pids=$(jobs -p)
            sleep 3
            ;;
    esac
    
    # Take measurements
    echo "Taking measurements..."
    local our_output=$(cargo run --release --bin soul-collector -- snapshot --format json 2>/dev/null)
    local our_cpu=$(extract_our_cpu "$our_output")
    local system_cpu=$(get_system_cpu)
    
    # Clean up stress processes
    case "$intensity" in
        "low")
            kill $stress_pid 2>/dev/null || true
            ;;
        *)
            echo "$stress_pids" | xargs kill 2>/dev/null || true
            ;;
    esac
    
    # Wait for system to stabilize
    sleep 2
    
    # Compare results
    compare_percentages "$our_cpu" "$system_cpu" "CPU Usage ($description)"
}

# Function to test disk usage accuracy
test_disk_accuracy() {
    echo -e "${YELLOW}Testing disk usage accuracy${NC}"
    
    # Take multiple snapshots and average
    local total_our_disk=0
    local total_system_disk=0
    
    for i in $(seq 1 $SNAPSHOT_COUNT); do
        local our_output=$(cargo run --release --bin soul-collector -- snapshot --format json 2>/dev/null)
        local our_disk=$(extract_our_disk "$our_output")
        local system_disk=$(get_system_disk)
        
        total_our_disk=$(echo "$total_our_disk + $our_disk" | bc -l)
        total_system_disk=$(echo "$total_system_disk + $system_disk" | bc -l)
        
        sleep 1
    done
    
    # Calculate averages
    local avg_our_disk=$(echo "$total_our_disk / $SNAPSHOT_COUNT" | bc -l)
    local avg_system_disk=$(echo "$total_system_disk / $SNAPSHOT_COUNT" | bc -l)
    
    compare_percentages "$avg_our_disk" "$avg_system_disk" "Disk Usage (averaged over $SNAPSHOT_COUNT samples)"
}

# Function to create temporary files for disk usage testing
test_disk_edge_cases() {
    echo -e "${YELLOW}Testing disk usage edge cases${NC}"
    
    # Test with temporary file creation (if we have write permissions)
    local temp_dir=$(mktemp -d)
    local test_file="$temp_dir/test_file"
    
    echo "Creating temporary test file..."
    
    # Create a 100MB test file
    dd if=/dev/zero of="$test_file" bs=1024 count=102400 2>/dev/null || {
        echo "Could not create test file, skipping disk edge case test"
        rmdir "$temp_dir" 2>/dev/null || true
        return 0
    }
    
    # Take measurement with extra file
    local our_output=$(cargo run --release --bin soul-collector -- snapshot --format json 2>/dev/null)
    local our_disk=$(extract_our_disk "$our_output")
    local system_disk=$(get_system_disk)
    
    # Clean up
    rm -f "$test_file"
    rmdir "$temp_dir"
    
    compare_percentages "$our_disk" "$system_disk" "Disk Usage (with temporary file)"
}

# Main test execution
main() {
    echo -e "${BLUE}Building Soul Collector CLI...${NC}"
    cd "$(dirname "$0")/.."
    cargo build --release --bin soul-collector
    
    echo ""
    echo -e "${BLUE}=== Test 6.1: Accuracy Against External Tools ===${NC}"
    
    # Test baseline accuracy
    echo -e "${YELLOW}Testing baseline accuracy (idle system)${NC}"
    local our_output=$(cargo run --release --bin soul-collector -- snapshot --format json 2>/dev/null)
    local our_cpu=$(extract_our_cpu "$our_output")
    local system_cpu=$(get_system_cpu)
    
    local baseline_cpu_pass=0
    if compare_percentages "$our_cpu" "$system_cpu" "CPU Usage (baseline)"; then
        baseline_cpu_pass=1
    fi
    
    echo ""
    
    # Test disk accuracy
    local disk_pass=0
    if test_disk_accuracy; then
        disk_pass=1
    fi
    
    echo ""
    echo -e "${BLUE}=== Test 6.2: Different System States ===${NC}"
    
    # Test different CPU load levels
    local low_cpu_pass=0
    local medium_cpu_pass=0
    local high_cpu_pass=0
    
    if run_cpu_stress "low" "Low CPU Load (~25%)"; then
        low_cpu_pass=1
    fi
    echo ""
    
    if run_cpu_stress "medium" "Medium CPU Load (~50%)"; then
        medium_cpu_pass=1
    fi
    echo ""
    
    if run_cpu_stress "high" "High CPU Load (~75%+)"; then
        high_cpu_pass=1
    fi
    echo ""
    
    # Test disk edge cases
    local disk_edge_pass=0
    if test_disk_edge_cases; then
        disk_edge_pass=1
    fi
    
    echo ""
    echo -e "${BLUE}=== Test Results Summary ===${NC}"
    
    local total_tests=6
    local passed_tests=0
    
    echo "Test 6.1 - Accuracy Against External Tools:"
    if [ $baseline_cpu_pass -eq 1 ]; then
        echo -e "  ✓ ${GREEN}CPU baseline accuracy${NC}"
        ((passed_tests++))
    else
        echo -e "  ✗ ${RED}CPU baseline accuracy${NC}"
    fi
    
    if [ $disk_pass -eq 1 ]; then
        echo -e "  ✓ ${GREEN}Disk usage accuracy${NC}"
        ((passed_tests++))
    else
        echo -e "  ✗ ${RED}Disk usage accuracy${NC}"
    fi
    
    echo ""
    echo "Test 6.2 - Different System States:"
    if [ $low_cpu_pass -eq 1 ]; then
        echo -e "  ✓ ${GREEN}Low CPU load accuracy${NC}"
        ((passed_tests++))
    else
        echo -e "  ✗ ${RED}Low CPU load accuracy${NC}"
    fi
    
    if [ $medium_cpu_pass -eq 1 ]; then
        echo -e "  ✓ ${GREEN}Medium CPU load accuracy${NC}"
        ((passed_tests++))
    else
        echo -e "  ✗ ${RED}Medium CPU load accuracy${NC}"
    fi
    
    if [ $high_cpu_pass -eq 1 ]; then
        echo -e "  ✓ ${GREEN}High CPU load accuracy${NC}"
        ((passed_tests++))
    else
        echo -e "  ✗ ${RED}High CPU load accuracy${NC}"
    fi
    
    if [ $disk_edge_pass -eq 1 ]; then
        echo -e "  ✓ ${GREEN}Disk edge case accuracy${NC}"
        ((passed_tests++))
    else
        echo -e "  ✗ ${RED}Disk edge case accuracy${NC}"
    fi
    
    echo ""
    echo -e "${BLUE}Overall Results: $passed_tests/$total_tests tests passed${NC}"
    
    if [ $passed_tests -eq $total_tests ]; then
        echo -e "${GREEN}🎉 All manual validation tests PASSED!${NC}"
        echo "Requirements 1.1, 2.1, 1.2, 2.2 are satisfied."
        return 0
    else
        echo -e "${RED}❌ Some manual validation tests FAILED.${NC}"
        echo "Please review the failing tests and investigate discrepancies."
        return 1
    fi
}

# Check if bc is available (needed for floating point calculations)
if ! command -v bc &> /dev/null; then
    echo -e "${RED}Error: 'bc' calculator is required but not installed.${NC}"
    echo "Please install bc: brew install bc (on macOS)"
    exit 1
fi

# Run main test function
main "$@"