//! Performance Benchmarking Module
//!
//! Provides comprehensive performance assessment for metrics collection operations.
//! This module benchmarks the performance impact of percentage calculation fixes
//! and ensures that accuracy improvements don't significantly impact collection speed.

use crate::metrics::collect_system_metrics;
use crate::SoulCollectorError;
use serde::{Deserialize, Serialize};
use std::time::Instant;

/// Performance benchmark results
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BenchmarkResults {
    /// Test name/description
    pub test_name: String,
    /// Number of iterations performed
    pub iterations: usize,
    /// Total time for all iterations (milliseconds)
    pub total_time_ms: f64,
    /// Average time per iteration (milliseconds)
    pub avg_time_ms: f64,
    /// Minimum time recorded (milliseconds)
    pub min_time_ms: f64,
    /// Maximum time recorded (milliseconds)
    pub max_time_ms: f64,
    /// Standard deviation of times (milliseconds)
    pub std_dev_ms: f64,
    /// Operations per second
    pub ops_per_second: f64,
    /// Memory usage during benchmark (bytes)
    pub memory_usage_bytes: Option<u64>,
}

/// Comprehensive performance assessment results
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceAssessment {
    /// Timestamp when assessment was performed
    pub timestamp: u64,
    /// System information
    pub system_info: String,
    /// Benchmark results for different operations
    pub benchmarks: Vec<BenchmarkResults>,
    /// Overall performance summary
    pub summary: PerformanceSummary,
}

/// Performance summary comparing before/after fixes
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceSummary {
    /// Average collection time across all benchmarks (ms)
    pub avg_collection_time_ms: f64,
    /// Performance regression threshold (ms)
    pub regression_threshold_ms: f64,
    /// Whether performance is within acceptable limits
    pub performance_acceptable: bool,
    /// Performance impact percentage (positive = slower, negative = faster)
    pub performance_impact_percent: Option<f64>,
    /// Recommendations for optimization
    pub recommendations: Vec<String>,
}

/// Run comprehensive performance benchmarks
pub fn run_performance_assessment(
    iterations: usize,
) -> Result<PerformanceAssessment, SoulCollectorError> {
    println!("🔍 Starting comprehensive performance assessment...");
    println!("📊 Running {} iterations for each benchmark", iterations);

    let timestamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|e| SoulCollectorError::SystemMetricsError(e.to_string()))?
        .as_millis() as u64;

    let system_info = format!(
        "{} {} - {} cores",
        std::env::consts::OS,
        std::env::consts::ARCH,
        num_cpus::get()
    );

    let mut benchmarks = Vec::new();

    // Benchmark 1: Full system metrics collection
    println!("⏱️  Benchmarking full system metrics collection...");
    let full_metrics_benchmark = benchmark_full_metrics_collection(iterations)?;
    benchmarks.push(full_metrics_benchmark);

    // Benchmark 2: CPU metrics only
    println!("⏱️  Benchmarking CPU metrics collection...");
    let cpu_benchmark = benchmark_cpu_metrics(iterations)?;
    benchmarks.push(cpu_benchmark);

    // Benchmark 3: Disk metrics only
    println!("⏱️  Benchmarking disk metrics collection...");
    let disk_benchmark = benchmark_disk_metrics(iterations)?;
    benchmarks.push(disk_benchmark);

    // Benchmark 4: Memory metrics only
    println!("⏱️  Benchmarking memory metrics collection...");
    let memory_benchmark = benchmark_memory_metrics(iterations)?;
    benchmarks.push(memory_benchmark);

    // Benchmark 5: Percentage calculations
    println!("⏱️  Benchmarking percentage calculations...");
    let percentage_benchmark = benchmark_percentage_calculations(iterations)?;
    benchmarks.push(percentage_benchmark);

    // Benchmark 6: Serialization performance
    println!("⏱️  Benchmarking JSON serialization...");
    let serialization_benchmark = benchmark_serialization(iterations)?;
    benchmarks.push(serialization_benchmark);

    // Calculate summary
    let summary = calculate_performance_summary(&benchmarks);

    let assessment = PerformanceAssessment {
        timestamp,
        system_info,
        benchmarks,
        summary,
    };

    println!("✅ Performance assessment completed!");
    print_performance_summary(&assessment);

    Ok(assessment)
}

/// Benchmark full system metrics collection
fn benchmark_full_metrics_collection(
    iterations: usize,
) -> Result<BenchmarkResults, SoulCollectorError> {
    let mut times = Vec::with_capacity(iterations);

    // Warm-up run
    let _ = collect_system_metrics()?;

    for _ in 0..iterations {
        let start = Instant::now();
        let _metrics = collect_system_metrics()?;
        let elapsed = start.elapsed();
        times.push(elapsed.as_millis() as f64);
    }

    Ok(calculate_benchmark_results(
        "Full System Metrics Collection",
        times,
    ))
}

/// Benchmark CPU metrics collection only
fn benchmark_cpu_metrics(iterations: usize) -> Result<BenchmarkResults, SoulCollectorError> {
    let mut times = Vec::with_capacity(iterations);

    // Warm-up run
    let _ = crate::metrics::cpu::collect_cpu_usage()?;

    for _ in 0..iterations {
        let start = Instant::now();
        let _cpu_usage = crate::metrics::cpu::collect_cpu_usage()?;
        let elapsed = start.elapsed();
        times.push(elapsed.as_millis() as f64);
    }

    Ok(calculate_benchmark_results("CPU Metrics Collection", times))
}

/// Benchmark disk metrics collection only
fn benchmark_disk_metrics(iterations: usize) -> Result<BenchmarkResults, SoulCollectorError> {
    let mut times = Vec::with_capacity(iterations);

    // Warm-up run
    let _ = crate::metrics::disk::collect_disk_metrics()?;

    for _ in 0..iterations {
        let start = Instant::now();
        let _disk_metrics = crate::metrics::disk::collect_disk_metrics()?;
        let elapsed = start.elapsed();
        times.push(elapsed.as_millis() as f64);
    }

    Ok(calculate_benchmark_results(
        "Disk Metrics Collection",
        times,
    ))
}

/// Benchmark memory metrics collection only
fn benchmark_memory_metrics(iterations: usize) -> Result<BenchmarkResults, SoulCollectorError> {
    let mut times = Vec::with_capacity(iterations);

    // Warm-up run
    let _ = crate::metrics::memory::collect_memory_metrics()?;

    for _ in 0..iterations {
        let start = Instant::now();
        let _memory_metrics = crate::metrics::memory::collect_memory_metrics()?;
        let elapsed = start.elapsed();
        times.push(elapsed.as_millis() as f64);
    }

    Ok(calculate_benchmark_results(
        "Memory Metrics Collection",
        times,
    ))
}

/// Benchmark percentage calculation operations
fn benchmark_percentage_calculations(
    iterations: usize,
) -> Result<BenchmarkResults, SoulCollectorError> {
    let mut times = Vec::with_capacity(iterations);

    // Test data for percentage calculations
    let test_values = vec![
        (319_100_000_000u64, 460_400_000_000u64), // Disk usage example
        (4_000_000_000u64, 8_000_000_000u64),     // Memory usage example
        (75u64, 100u64),                          // CPU usage example
        (1_500_000_000u64, 2_000_000_000u64),     // Network usage example
    ];

    for _ in 0..iterations {
        let start = Instant::now();

        // Perform multiple percentage calculations
        for (used, total) in &test_values {
            let _percentage = crate::utils::percentage::calculate_percentage_u64(*used, *total);
        }

        let elapsed = start.elapsed();
        times.push(elapsed.as_nanos() as f64 / 1_000_000.0); // Convert to milliseconds
    }

    Ok(calculate_benchmark_results(
        "Percentage Calculations",
        times,
    ))
}

/// Benchmark JSON serialization performance
fn benchmark_serialization(iterations: usize) -> Result<BenchmarkResults, SoulCollectorError> {
    let mut times = Vec::with_capacity(iterations);

    // Get sample metrics for serialization
    let sample_metrics = collect_system_metrics()?;

    for _ in 0..iterations {
        let start = Instant::now();
        let _json = serde_json::to_string(&sample_metrics)
            .map_err(|e| SoulCollectorError::SerializationError(e.to_string()))?;
        let elapsed = start.elapsed();
        times.push(elapsed.as_millis() as f64);
    }

    Ok(calculate_benchmark_results("JSON Serialization", times))
}

/// Calculate benchmark statistics from timing data
fn calculate_benchmark_results(test_name: &str, times: Vec<f64>) -> BenchmarkResults {
    let iterations = times.len();
    let total_time_ms: f64 = times.iter().sum();
    let avg_time_ms = total_time_ms / iterations as f64;
    let min_time_ms = times.iter().fold(f64::INFINITY, |a, &b| a.min(b));
    let max_time_ms = times.iter().fold(0.0f64, |a, &b| a.max(b));

    // Calculate standard deviation
    let variance: f64 = times
        .iter()
        .map(|&x| (x - avg_time_ms).powi(2))
        .sum::<f64>()
        / iterations as f64;
    let std_dev_ms = variance.sqrt();

    let ops_per_second = if avg_time_ms > 0.0 {
        1000.0 / avg_time_ms
    } else {
        0.0
    };

    BenchmarkResults {
        test_name: test_name.to_string(),
        iterations,
        total_time_ms,
        avg_time_ms,
        min_time_ms,
        max_time_ms,
        std_dev_ms,
        ops_per_second,
        memory_usage_bytes: None, // Could be enhanced with memory profiling
    }
}

/// Calculate overall performance summary
fn calculate_performance_summary(benchmarks: &[BenchmarkResults]) -> PerformanceSummary {
    let avg_collection_time_ms = benchmarks
        .iter()
        .find(|b| b.test_name == "Full System Metrics Collection")
        .map(|b| b.avg_time_ms)
        .unwrap_or(0.0);

    // Performance regression threshold: 10% increase in collection time
    let regression_threshold_ms = avg_collection_time_ms * 0.1;

    // For now, we'll consider performance acceptable if collection time is under 100ms
    let performance_acceptable = avg_collection_time_ms < 100.0;

    let mut recommendations = Vec::new();

    if avg_collection_time_ms > 50.0 {
        recommendations.push(
            "Consider optimizing system metrics collection - average time exceeds 50ms".to_string(),
        );
    }

    if let Some(cpu_benchmark) = benchmarks
        .iter()
        .find(|b| b.test_name == "CPU Metrics Collection")
    {
        if cpu_benchmark.avg_time_ms > 20.0 {
            recommendations.push(
                "CPU metrics collection is slow - consider optimizing sysinfo usage".to_string(),
            );
        }
    }

    if let Some(disk_benchmark) = benchmarks
        .iter()
        .find(|b| b.test_name == "Disk Metrics Collection")
    {
        if disk_benchmark.avg_time_ms > 30.0 {
            recommendations.push(
                "Disk metrics collection is slow - consider caching or reducing refresh frequency"
                    .to_string(),
            );
        }
    }

    if recommendations.is_empty() {
        recommendations.push("Performance is within acceptable limits".to_string());
    }

    PerformanceSummary {
        avg_collection_time_ms,
        regression_threshold_ms,
        performance_acceptable,
        performance_impact_percent: None, // Would be calculated when comparing before/after
        recommendations,
    }
}

/// Print performance summary to console
fn print_performance_summary(assessment: &PerformanceAssessment) {
    println!("\n📊 PERFORMANCE ASSESSMENT SUMMARY");
    println!("═══════════════════════════════════");
    println!("🖥️  System: {}", assessment.system_info);
    println!("⏰ Timestamp: {}", assessment.timestamp);
    println!();

    println!("📈 BENCHMARK RESULTS:");
    println!("─────────────────────");
    for benchmark in &assessment.benchmarks {
        println!("🔹 {}", benchmark.test_name);
        println!("   Iterations: {}", benchmark.iterations);
        println!("   Average: {:.2}ms", benchmark.avg_time_ms);
        println!(
            "   Min/Max: {:.2}ms / {:.2}ms",
            benchmark.min_time_ms, benchmark.max_time_ms
        );
        println!("   Std Dev: {:.2}ms", benchmark.std_dev_ms);
        println!("   Ops/sec: {:.1}", benchmark.ops_per_second);
        println!();
    }

    println!("🎯 PERFORMANCE SUMMARY:");
    println!("─────────────────────");
    println!(
        "   Average Collection Time: {:.2}ms",
        assessment.summary.avg_collection_time_ms
    );
    println!(
        "   Regression Threshold: {:.2}ms",
        assessment.summary.regression_threshold_ms
    );
    println!(
        "   Performance Acceptable: {}",
        if assessment.summary.performance_acceptable {
            "✅ YES"
        } else {
            "❌ NO"
        }
    );

    if let Some(impact) = assessment.summary.performance_impact_percent {
        println!("   Performance Impact: {:.1}%", impact);
    }

    println!();
    println!("💡 RECOMMENDATIONS:");
    println!("─────────────────");
    for (i, rec) in assessment.summary.recommendations.iter().enumerate() {
        println!("   {}. {}", i + 1, rec);
    }
    println!();
}

/// Compare two performance assessments to measure impact
pub fn compare_performance_assessments(
    before: &PerformanceAssessment,
    after: &PerformanceAssessment,
) -> PerformanceComparison {
    let mut comparisons = Vec::new();

    for before_bench in &before.benchmarks {
        if let Some(after_bench) = after
            .benchmarks
            .iter()
            .find(|b| b.test_name == before_bench.test_name)
        {
            let time_diff_ms = after_bench.avg_time_ms - before_bench.avg_time_ms;
            let percent_change = if before_bench.avg_time_ms > 0.0 {
                (time_diff_ms / before_bench.avg_time_ms) * 100.0
            } else {
                0.0
            };

            comparisons.push(BenchmarkComparison {
                test_name: before_bench.test_name.clone(),
                before_avg_ms: before_bench.avg_time_ms,
                after_avg_ms: after_bench.avg_time_ms,
                time_diff_ms,
                percent_change,
                performance_impact: classify_performance_impact(percent_change),
            });
        }
    }

    let overall_impact = comparisons
        .iter()
        .find(|c| c.test_name == "Full System Metrics Collection")
        .map(|c| c.percent_change)
        .unwrap_or(0.0);

    PerformanceComparison {
        before_timestamp: before.timestamp,
        after_timestamp: after.timestamp,
        comparisons,
        overall_performance_impact: overall_impact,
        regression_detected: overall_impact > 10.0, // More than 10% slower
        summary: generate_comparison_summary(overall_impact),
    }
}

/// Performance comparison results
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceComparison {
    pub before_timestamp: u64,
    pub after_timestamp: u64,
    pub comparisons: Vec<BenchmarkComparison>,
    pub overall_performance_impact: f64,
    pub regression_detected: bool,
    pub summary: String,
}

/// Individual benchmark comparison
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BenchmarkComparison {
    pub test_name: String,
    pub before_avg_ms: f64,
    pub after_avg_ms: f64,
    pub time_diff_ms: f64,
    pub percent_change: f64,
    pub performance_impact: PerformanceImpact,
}

/// Performance impact classification
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum PerformanceImpact {
    SignificantImprovement, // > 20% faster
    Improvement,            // 5-20% faster
    Neutral,                // -5% to +5%
    Regression,             // 5-20% slower
    SignificantRegression,  // > 20% slower
}

fn classify_performance_impact(percent_change: f64) -> PerformanceImpact {
    match percent_change {
        p if p < -20.0 => PerformanceImpact::SignificantImprovement,
        p if p < -5.0 => PerformanceImpact::Improvement,
        p if p <= 5.0 => PerformanceImpact::Neutral,
        p if p <= 20.0 => PerformanceImpact::Regression,
        _ => PerformanceImpact::SignificantRegression,
    }
}

fn generate_comparison_summary(overall_impact: f64) -> String {
    match overall_impact {
        p if p < -20.0 => format!("Significant performance improvement: {:.1}% faster", -p),
        p if p < -5.0 => format!("Performance improvement: {:.1}% faster", -p),
        p if p <= 5.0 => format!("No significant performance impact: {:.1}% change", p),
        p if p <= 20.0 => format!("Minor performance regression: {:.1}% slower", p),
        p => format!("Significant performance regression: {:.1}% slower", p),
    }
}

/// Save performance assessment to JSON file
pub fn save_performance_assessment(
    assessment: &PerformanceAssessment,
    filename: &str,
) -> Result<(), SoulCollectorError> {
    let json = serde_json::to_string_pretty(assessment)
        .map_err(|e| SoulCollectorError::SerializationError(e.to_string()))?;

    std::fs::write(filename, json).map_err(|e| {
        SoulCollectorError::SystemMetricsError(format!(
            "Failed to write performance assessment: {}",
            e
        ))
    })?;

    println!("💾 Performance assessment saved to: {}", filename);
    Ok(())
}

/// Load performance assessment from JSON file
pub fn load_performance_assessment(
    filename: &str,
) -> Result<PerformanceAssessment, SoulCollectorError> {
    let json = std::fs::read_to_string(filename).map_err(|e| {
        SoulCollectorError::SystemMetricsError(format!(
            "Failed to read performance assessment: {}",
            e
        ))
    })?;

    serde_json::from_str(&json).map_err(|e| SoulCollectorError::SerializationError(e.to_string()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_performance_assessment() {
        let assessment = run_performance_assessment(5).unwrap();

        assert!(!assessment.benchmarks.is_empty());
        assert!(assessment.summary.avg_collection_time_ms > 0.0);
        assert!(!assessment.summary.recommendations.is_empty());
    }

    #[test]
    fn test_benchmark_calculation() {
        let times = vec![10.0, 12.0, 8.0, 15.0, 11.0];
        let results = calculate_benchmark_results("Test", times);

        assert_eq!(results.iterations, 5);
        assert_eq!(results.avg_time_ms, 11.2);
        assert_eq!(results.min_time_ms, 8.0);
        assert_eq!(results.max_time_ms, 15.0);
        assert!(results.std_dev_ms > 0.0);
        assert!(results.ops_per_second > 0.0);
    }

    #[test]
    fn test_performance_impact_classification() {
        assert!(matches!(
            classify_performance_impact(-25.0),
            PerformanceImpact::SignificantImprovement
        ));
        assert!(matches!(
            classify_performance_impact(-10.0),
            PerformanceImpact::Improvement
        ));
        assert!(matches!(
            classify_performance_impact(2.0),
            PerformanceImpact::Neutral
        ));
        assert!(matches!(
            classify_performance_impact(10.0),
            PerformanceImpact::Regression
        ));
        assert!(matches!(
            classify_performance_impact(25.0),
            PerformanceImpact::SignificantRegression
        ));
    }
}
