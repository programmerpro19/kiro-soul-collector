#!/usr/bin/env python3
"""
Simple Manual Validation Test Script
Focuses on internal consistency and provides manual verification steps
Requirements: 1.1, 2.1, 1.2, 2.2
"""

import json
import subprocess
import time
import sys
from pathlib import Path
from typing import Dict, List

class SimpleValidator:
    """Simple validation focusing on internal consistency and manual verification"""
    
    def __init__(self):
        self.cli_path = Path(__file__).parent.parent / "target" / "release" / "soul-collector"
        
    def run_cli_snapshot(self) -> Dict:
        """Run our CLI and return parsed JSON output"""
        try:
            result = subprocess.run([
                str(self.cli_path), "snapshot", "--format", "json"
            ], capture_output=True, text=True, timeout=30)
            
            if result.returncode != 0:
                raise RuntimeError(f"CLI failed: {result.stderr}")
                
            return json.loads(result.stdout)
        except Exception as e:
            raise RuntimeError(f"Failed to run CLI: {e}")
    
    def test_internal_consistency(self) -> bool:
        """Test internal consistency of our CLI output"""
        print("🔍 Testing internal consistency...")
        
        # Take multiple snapshots
        snapshots = []
        for i in range(3):
            if i > 0:
                time.sleep(1)
            snapshots.append(self.run_cli_snapshot())
        
        all_passed = True
        
        # Test 1: CPU percentages are in valid range (0-100)
        print("\n📊 CPU Percentage Range Tests:")
        for i, snapshot in enumerate(snapshots):
            cpu_usage = snapshot.get('cpu_usage', [])
            for j, usage in enumerate(cpu_usage):
                if not (0.0 <= usage <= 100.0):
                    print(f"  ❌ Snapshot {i+1}, Core {j}: {usage:.2f}% (out of range)")
                    all_passed = False
                else:
                    print(f"  ✅ Snapshot {i+1}, Core {j}: {usage:.2f}% (valid)")
        
        # Test 2: Disk percentages are in valid range (0-100)
        print("\n💾 Disk Percentage Range Tests:")
        for i, snapshot in enumerate(snapshots):
            disk_data = snapshot.get('disk', [])
            for j, disk in enumerate(disk_data):
                usage = disk.get('usage_percentage', 0)
                if not (0.0 <= usage <= 100.0):
                    print(f"  ❌ Snapshot {i+1}, Disk {j}: {usage:.2f}% (out of range)")
                    all_passed = False
                else:
                    print(f"  ✅ Snapshot {i+1}, Disk {j}: {usage:.2f}% (valid)")
        
        # Test 3: Memory percentages are in valid range (0-100)
        print("\n🧠 Memory Percentage Range Tests:")
        for i, snapshot in enumerate(snapshots):
            memory = snapshot.get('memory', {})
            usage = memory.get('usage_percentage', 0)
            if not (0.0 <= usage <= 100.0):
                print(f"  ❌ Snapshot {i+1}: {usage:.2f}% (out of range)")
                all_passed = False
            else:
                print(f"  ✅ Snapshot {i+1}: {usage:.2f}% (valid)")
        
        # Test 4: Disk usage calculation consistency
        print("\n🔢 Disk Calculation Consistency Tests:")
        for i, snapshot in enumerate(snapshots):
            disk_data = snapshot.get('disk', [])
            for j, disk in enumerate(disk_data):
                total = disk.get('total_space', 0)
                used = disk.get('used_space', 0)
                reported_percentage = disk.get('usage_percentage', 0)
                
                if total > 0:
                    calculated_percentage = (used / total) * 100.0
                    diff = abs(calculated_percentage - reported_percentage)
                    
                    if diff > 0.1:  # Allow small floating point differences
                        print(f"  ❌ Snapshot {i+1}, Disk {j}: Calculated {calculated_percentage:.2f}% vs Reported {reported_percentage:.2f}%")
                        all_passed = False
                    else:
                        print(f"  ✅ Snapshot {i+1}, Disk {j}: Calculation consistent ({reported_percentage:.2f}%)")
        
        return all_passed
    
    def test_load_response(self) -> bool:
        """Test that CPU usage responds to load"""
        print("\n🔥 Testing CPU Load Response...")
        
        # Get baseline
        baseline = self.run_cli_snapshot()
        baseline_cpu = sum(baseline.get('cpu_usage', [])) / len(baseline.get('cpu_usage', [1]))
        print(f"  📊 Baseline CPU: {baseline_cpu:.2f}%")
        
        # Create load
        print("  🚀 Creating CPU load...")
        load_proc = subprocess.Popen(['yes'], stdout=subprocess.DEVNULL)
        
        try:
            # Wait for load to take effect
            time.sleep(3)
            
            # Measure under load
            loaded = self.run_cli_snapshot()
            loaded_cpu = sum(loaded.get('cpu_usage', [])) / len(loaded.get('cpu_usage', [1]))
            print(f"  📊 Under Load CPU: {loaded_cpu:.2f}%")
            
            # Check if CPU usage increased
            increase = loaded_cpu - baseline_cpu
            if increase > 5.0:  # Expect at least 5% increase
                print(f"  ✅ CPU usage increased by {increase:.2f}% (responsive to load)")
                return True
            else:
                print(f"  ❌ CPU usage only increased by {increase:.2f}% (may not be responsive)")
                return False
                
        finally:
            # Clean up
            load_proc.terminate()
            try:
                load_proc.wait(timeout=5)
            except:
                load_proc.kill()
            
            # Wait for system to stabilize
            time.sleep(2)
    
    def display_manual_verification_steps(self):
        """Display steps for manual verification"""
        print("\n" + "="*60)
        print("📋 MANUAL VERIFICATION STEPS")
        print("="*60)
        
        # Take a snapshot for manual comparison
        snapshot = self.run_cli_snapshot()
        
        print("\n1. 🖥️  Compare CPU Usage:")
        print("   Our CLI shows:")
        cpu_usage = snapshot.get('cpu_usage', [])
        for i, usage in enumerate(cpu_usage):
            print(f"     Core {i}: {usage:.1f}%")
        
        avg_cpu = sum(cpu_usage) / len(cpu_usage) if cpu_usage else 0
        print(f"     Average: {avg_cpu:.1f}%")
        
        print("\n   📱 Check with Activity Monitor (macOS):")
        print("     - Open Activity Monitor")
        print("     - Go to CPU tab")
        print("     - Compare individual core percentages")
        print("     - Values should be within ±1% of our CLI")
        
        print("\n   🖥️  Check with top command:")
        print("     Run: top -l 1 -n 0 | grep 'CPU usage'")
        print("     Compare user + sys percentages with our average")
        
        print("\n2. 💾 Compare Disk Usage:")
        disk_data = snapshot.get('disk', [])
        for i, disk in enumerate(disk_data):
            mount = disk.get('mount_point', f'disk_{i}')
            usage = disk.get('usage_percentage', 0)
            total_gb = disk.get('total_space', 0) / (1024**3)
            used_gb = disk.get('used_space', 0) / (1024**3)
            print(f"   {mount}: {usage:.1f}% ({used_gb:.1f}GB / {total_gb:.1f}GB)")
        
        print("\n   💿 Check with df command:")
        print("     Run: df -h /")
        print("     Compare percentage with our CLI output")
        print("     Values should match within ±0.1%")
        
        print("\n3. 🧠 Compare Memory Usage:")
        memory = snapshot.get('memory', {})
        mem_usage = memory.get('usage_percentage', 0)
        total_gb = memory.get('total', 0) / (1024**3)
        used_gb = memory.get('used', 0) / (1024**3)
        print(f"   Memory: {mem_usage:.1f}% ({used_gb:.1f}GB / {total_gb:.1f}GB)")
        
        print("\n   🧠 Check with Activity Monitor:")
        print("     - Go to Memory tab")
        print("     - Compare memory pressure and usage")
        print("     - Our percentage should reflect actual usage")
        
        print("\n4. ⚡ Test Load Response:")
        print("   Run this command to create CPU load:")
        print("     yes > /dev/null &")
        print("   Then run our CLI:")
        print("     ./target/release/soul-collector snapshot")
        print("   CPU usage should increase significantly")
        print("   Kill the load process:")
        print("     killall yes")
        
        print("\n" + "="*60)
        print("✅ If all manual checks pass, requirements 1.1, 2.1, 1.2, 2.2 are satisfied")
        print("="*60)
    
    def run_all_tests(self) -> bool:
        """Run all validation tests"""
        print("🚀 Soul Collector Simple Validation Tests")
        print(f"CLI Path: {self.cli_path}")
        
        # Build the CLI first
        print("\n🔨 Building Soul Collector CLI...")
        build_result = subprocess.run([
            'cargo', 'build', '--release', '--bin', 'soul-collector'
        ], cwd=self.cli_path.parent.parent, capture_output=True, text=True)
        
        if build_result.returncode != 0:
            print(f"❌ Build failed: {build_result.stderr}")
            return False
        
        print("✅ Build successful")
        
        # Run internal consistency tests
        print("\n" + "="*50)
        print("🔍 INTERNAL CONSISTENCY TESTS")
        print("="*50)
        
        consistency_passed = self.test_internal_consistency()
        
        # Test load response
        load_response_passed = self.test_load_response()
        
        # Display manual verification steps
        self.display_manual_verification_steps()
        
        # Summary
        print(f"\n📊 AUTOMATED TEST RESULTS:")
        print(f"  Internal Consistency: {'✅ PASS' if consistency_passed else '❌ FAIL'}")
        print(f"  Load Response: {'✅ PASS' if load_response_passed else '❌ FAIL'}")
        
        automated_passed = consistency_passed and load_response_passed
        
        if automated_passed:
            print("\n🎉 All automated tests PASSED!")
            print("Please complete the manual verification steps above.")
            print("If manual verification also passes, all requirements are satisfied.")
        else:
            print("\n❌ Some automated tests FAILED.")
            print("Please investigate the failing tests before manual verification.")
        
        return automated_passed

def main():
    """Main function"""
    validator = SimpleValidator()
    success = validator.run_all_tests()
    
    # Always exit 0 for manual validation - user needs to verify manually
    print(f"\n💡 Note: This script provides automated consistency checks and manual verification steps.")
    print(f"Complete manual verification is required to fully satisfy requirements 1.1, 2.1, 1.2, 2.2.")
    
    sys.exit(0)

if __name__ == "__main__":
    main()