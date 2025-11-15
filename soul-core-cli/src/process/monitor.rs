//! Process Monitoring Implementation
//!
//! Provides efficient process enumeration and metrics collection.

use super::{DiskUsage, ProcessMetrics, ProcessStatus};
use crate::SoulCollectorError;
use sysinfo::{PidExt, ProcessExt, ProcessStatus as SysinfoProcessStatus, System, SystemExt};

/// Collect metrics for all running processes
pub fn collect_all_processes() -> Result<Vec<ProcessMetrics>, SoulCollectorError> {
    let mut system = System::new_all();

    // Initialize system information first
    system.refresh_system();

    // First refresh of processes
    system.refresh_processes();

    // Wait for accurate CPU measurement (longer interval for better accuracy)
    std::thread::sleep(std::time::Duration::from_millis(1000));

    // Second refresh to calculate CPU usage rates
    system.refresh_processes();

    let mut processes = Vec::new();

    for (pid, process) in system.processes() {
        let process_metrics = create_process_metrics(pid.as_u32(), process)?;
        processes.push(process_metrics);
    }

    Ok(processes)
}

/// Collect metrics for a specific process by PID
pub fn collect_process_by_pid(pid: u32) -> Result<Option<ProcessMetrics>, SoulCollectorError> {
    let mut system = System::new_all();

    // Initialize system information first
    system.refresh_system();

    // First refresh of processes
    system.refresh_processes();

    // Wait for accurate CPU measurement
    std::thread::sleep(std::time::Duration::from_millis(1000));

    // Second refresh to calculate CPU usage rates
    system.refresh_processes();

    if let Some(process) = system.process(sysinfo::Pid::from_u32(pid)) {
        let metrics = create_process_metrics(pid, process)?;
        Ok(Some(metrics))
    } else {
        Ok(None)
    }
}

/// Get top processes by CPU usage
pub fn get_top_cpu_processes(limit: usize) -> Result<Vec<ProcessMetrics>, SoulCollectorError> {
    let mut processes = collect_all_processes()?;

    // Sort by CPU usage in descending order
    processes.sort_by(|a, b| {
        b.cpu_usage
            .partial_cmp(&a.cpu_usage)
            .unwrap_or(std::cmp::Ordering::Equal)
    });

    // Take only the top N processes
    processes.truncate(limit);

    Ok(processes)
}

/// Get top processes by memory usage
pub fn get_top_memory_processes(limit: usize) -> Result<Vec<ProcessMetrics>, SoulCollectorError> {
    let mut processes = collect_all_processes()?;

    // Sort by memory usage in descending order
    processes.sort_by(|a, b| b.memory_usage.cmp(&a.memory_usage));

    // Take only the top N processes
    processes.truncate(limit);

    Ok(processes)
}

/// Filter processes by name pattern
pub fn filter_processes_by_name(
    name_pattern: &str,
) -> Result<Vec<ProcessMetrics>, SoulCollectorError> {
    let processes = collect_all_processes()?;

    let filtered: Vec<ProcessMetrics> = processes
        .into_iter()
        .filter(|p| p.name.to_lowercase().contains(&name_pattern.to_lowercase()))
        .collect();

    Ok(filtered)
}

/// Get processes consuming more than specified CPU percentage
pub fn get_high_cpu_processes(
    cpu_threshold: f32,
) -> Result<Vec<ProcessMetrics>, SoulCollectorError> {
    let processes = collect_all_processes()?;

    let high_cpu: Vec<ProcessMetrics> = processes
        .into_iter()
        .filter(|p| p.cpu_usage > cpu_threshold)
        .collect();

    Ok(high_cpu)
}

/// Get processes consuming more than specified memory (in bytes)
pub fn get_high_memory_processes(
    memory_threshold: u64,
) -> Result<Vec<ProcessMetrics>, SoulCollectorError> {
    let processes = collect_all_processes()?;

    let high_memory: Vec<ProcessMetrics> = processes
        .into_iter()
        .filter(|p| p.memory_usage > memory_threshold)
        .collect();

    Ok(high_memory)
}

/// Create ProcessMetrics from sysinfo Process
fn create_process_metrics(
    pid: u32,
    process: &sysinfo::Process,
) -> Result<ProcessMetrics, SoulCollectorError> {
    let name = process.name().to_string();
    let cpu_usage = process.cpu_usage();
    let memory_usage = process.memory(); // Returns bytes

    // Get disk I/O statistics
    let disk_usage = DiskUsage {
        read_bytes: process.disk_usage().read_bytes,
        write_bytes: process.disk_usage().written_bytes,
    };

    // Convert start time to Unix timestamp
    let start_time = process.start_time();

    // Convert sysinfo ProcessStatus to our ProcessStatus
    let status = match process.status() {
        SysinfoProcessStatus::Run => ProcessStatus::Running,
        SysinfoProcessStatus::Sleep => ProcessStatus::Sleeping,
        SysinfoProcessStatus::Stop => ProcessStatus::Stopped,
        SysinfoProcessStatus::Zombie => ProcessStatus::Zombie,
        SysinfoProcessStatus::Idle => ProcessStatus::Sleeping, // Treat idle as sleeping
        SysinfoProcessStatus::Dead => ProcessStatus::Zombie,   // Treat dead as zombie
        SysinfoProcessStatus::Wakekill => ProcessStatus::Sleeping, // Treat wakekill as sleeping
        SysinfoProcessStatus::Waking => ProcessStatus::Sleeping, // Treat waking as sleeping
        SysinfoProcessStatus::Parked => ProcessStatus::Sleeping, // Treat parked as sleeping
        SysinfoProcessStatus::LockBlocked => ProcessStatus::Sleeping, // Treat lock blocked as sleeping
        SysinfoProcessStatus::UninterruptibleDiskSleep => ProcessStatus::Sleeping, // Treat uninterruptible sleep as sleeping
        _ => ProcessStatus::Unknown,
    };

    Ok(ProcessMetrics {
        pid,
        name,
        cpu_usage,
        memory_usage,
        disk_usage,
        start_time,
        status,
    })
}

/// Get total system process count
pub fn get_process_count() -> Result<u32, SoulCollectorError> {
    let mut system = System::new_all();
    system.refresh_all();

    Ok(system.processes().len() as u32)
}

/// Get system-wide CPU and memory usage by all processes
pub fn get_system_process_summary() -> Result<ProcessSummary, SoulCollectorError> {
    let processes = collect_all_processes()?;

    let total_cpu: f32 = processes.iter().map(|p| p.cpu_usage).sum();
    let total_memory: u64 = processes.iter().map(|p| p.memory_usage).sum();
    let total_read_bytes: u64 = processes.iter().map(|p| p.disk_usage.read_bytes).sum();
    let total_write_bytes: u64 = processes.iter().map(|p| p.disk_usage.write_bytes).sum();

    let running_count = processes
        .iter()
        .filter(|p| matches!(p.status, ProcessStatus::Running))
        .count() as u32;
    let sleeping_count = processes
        .iter()
        .filter(|p| matches!(p.status, ProcessStatus::Sleeping))
        .count() as u32;
    let stopped_count = processes
        .iter()
        .filter(|p| matches!(p.status, ProcessStatus::Stopped))
        .count() as u32;
    let zombie_count = processes
        .iter()
        .filter(|p| matches!(p.status, ProcessStatus::Zombie))
        .count() as u32;
    let unknown_count = processes
        .iter()
        .filter(|p| matches!(p.status, ProcessStatus::Unknown))
        .count() as u32;

    Ok(ProcessSummary {
        total_processes: processes.len() as u32,
        running_processes: running_count,
        sleeping_processes: sleeping_count,
        stopped_processes: stopped_count,
        zombie_processes: zombie_count,
        unknown_processes: unknown_count,
        total_cpu_usage: total_cpu,
        total_memory_usage: total_memory,
        total_disk_read: total_read_bytes,
        total_disk_write: total_write_bytes,
    })
}

/// Summary of all process metrics
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct ProcessSummary {
    pub total_processes: u32,
    pub running_processes: u32,
    pub sleeping_processes: u32,
    pub stopped_processes: u32,
    pub zombie_processes: u32,
    pub unknown_processes: u32,
    pub total_cpu_usage: f32,
    pub total_memory_usage: u64,
    pub total_disk_read: u64,
    pub total_disk_write: u64,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_collect_all_processes() {
        let result = collect_all_processes();
        assert!(result.is_ok(), "Should be able to collect process metrics");

        let processes = result.unwrap();
        assert!(
            !processes.is_empty(),
            "Should have at least one process running"
        );

        // Verify that each process has valid data
        for process in &processes {
            // PID is u32, so it's always non-negative by type definition
            // On Windows, PID 0 is the System Idle Process, which is valid
            // On Unix systems, PID 0 is the kernel scheduler
            assert!(!process.name.is_empty(), "Process name should not be empty");
            assert!(process.cpu_usage >= 0.0, "CPU usage should not be negative");
            // memory_usage is u64, so it's always non-negative by type definition
        }
    }

    #[test]
    fn test_get_top_cpu_processes() {
        let result = get_top_cpu_processes(5);
        assert!(result.is_ok(), "Should be able to get top CPU processes");

        let processes = result.unwrap();
        assert!(processes.len() <= 5, "Should return at most 5 processes");

        // Verify processes are sorted by CPU usage (descending)
        for i in 1..processes.len() {
            assert!(
                processes[i - 1].cpu_usage >= processes[i].cpu_usage,
                "Processes should be sorted by CPU usage in descending order"
            );
        }
    }

    #[test]
    fn test_get_top_memory_processes() {
        let result = get_top_memory_processes(5);
        assert!(result.is_ok(), "Should be able to get top memory processes");

        let processes = result.unwrap();
        assert!(processes.len() <= 5, "Should return at most 5 processes");

        // Verify processes are sorted by memory usage (descending)
        for i in 1..processes.len() {
            assert!(
                processes[i - 1].memory_usage >= processes[i].memory_usage,
                "Processes should be sorted by memory usage in descending order"
            );
        }
    }

    #[test]
    fn test_get_process_count() {
        let result = get_process_count();
        assert!(result.is_ok(), "Should be able to get process count");

        let count = result.unwrap();
        assert!(count > 0, "Should have at least one process running");
    }

    #[test]
    fn test_get_system_process_summary() {
        let result = get_system_process_summary();
        assert!(result.is_ok(), "Should be able to get process summary");

        let summary = result.unwrap();
        assert!(
            summary.total_processes > 0,
            "Should have at least one process"
        );
        assert!(
            summary.total_cpu_usage >= 0.0,
            "Total CPU usage should not be negative"
        );
        // assert!(summary.total_memory_usage >= 0, "Total memory usage should not be negative"); // Removed useless comparison - u64 is always non-negative

        // Verify process counts add up
        let status_sum = summary.running_processes
            + summary.sleeping_processes
            + summary.stopped_processes
            + summary.zombie_processes
            + summary.unknown_processes;
        assert_eq!(
            status_sum, summary.total_processes,
            "Process status counts should add up to total processes"
        );
    }

    #[test]
    fn test_filter_processes_by_name() {
        // Test filtering by a common process name pattern
        let result = filter_processes_by_name("kernel");
        assert!(result.is_ok(), "Should be able to filter processes by name");

        let processes = result.unwrap();
        // Verify all returned processes contain the filter pattern
        for process in &processes {
            assert!(
                process.name.to_lowercase().contains("kernel"),
                "Filtered process '{}' should contain 'kernel'",
                process.name
            );
        }
    }
}
