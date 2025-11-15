//! Performance Optimization Module
//!
//! Provides analysis and recommendations for optimizing metrics collection performance.
//! This module identifies bottlenecks and suggests specific optimizations.

use crate::performance_benchmark::{BenchmarkResults, PerformanceAssessment};
use crate::SoulCollectorError;
use serde::{Deserialize, Serialize};

/// Performance optimization analysis results
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OptimizationAnalysis {
    /// Timestamp when analysis was performed
    pub timestamp: u64,
    /// System information
    pub system_info: String,
    /// Identified bottlenecks
    pub bottlenecks: Vec<PerformanceBottleneck>,
    /// Optimization recommendations
    pub recommendations: Vec<OptimizationRecommendation>,
    /// Estimated performance improvements
    pub estimated_improvements: Vec<PerformanceImprovement>,
    /// Overall optimization priority
    pub priority: OptimizationPriority,
}

/// Performance bottleneck identification
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceBottleneck {
    /// Component name
    pub component: String,
    /// Current performance metric
    pub current_time_ms: f64,
    /// Severity of the bottleneck
    pub severity: BottleneckSeverity,
    /// Root cause analysis
    pub root_cause: String,
    /// Impact on overall performance
    pub impact_percentage: f64,
}

/// Optimization recommendation
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OptimizationRecommendation {
    /// Target component
    pub component: String,
    /// Recommendation title
    pub title: String,
    /// Detailed description
    pub description: String,
    /// Implementation difficulty
    pub difficulty: ImplementationDifficulty,
    /// Expected performance gain
    pub expected_gain_percentage: f64,
    /// Implementation priority
    pub priority: RecommendationPriority,
}

/// Estimated performance improvement
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceImprovement {
    /// Component name
    pub component: String,
    /// Current time (ms)
    pub current_time_ms: f64,
    /// Estimated optimized time (ms)
    pub optimized_time_ms: f64,
    /// Improvement percentage
    pub improvement_percentage: f64,
}

/// Bottleneck severity levels
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum BottleneckSeverity {
    Critical, // > 100ms
    High,     // 50-100ms
    Medium,   // 20-50ms
    Low,      // < 20ms
}

/// Implementation difficulty levels
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ImplementationDifficulty {
    Easy,    // Simple configuration changes
    Medium,  // Code modifications required
    Hard,    // Significant refactoring needed
    Complex, // Architecture changes required
}

/// Recommendation priority levels
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum RecommendationPriority {
    Immediate, // Should be implemented ASAP
    High,      // Important for next release
    Medium,    // Nice to have
    Low,       // Future consideration
}

/// Overall optimization priority
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum OptimizationPriority {
    Critical, // Performance is unacceptable
    High,     // Significant improvements needed
    Medium,   // Some optimizations beneficial
    Low,      // Performance is acceptable
}

/// Analyze performance assessment and provide optimization recommendations
pub fn analyze_performance_optimization(
    assessment: &PerformanceAssessment,
) -> Result<OptimizationAnalysis, SoulCollectorError> {
    let timestamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|e| SoulCollectorError::SystemMetricsError(e.to_string()))?
        .as_millis() as u64;

    // Identify bottlenecks
    let bottlenecks = identify_bottlenecks(&assessment.benchmarks);

    // Generate recommendations
    let recommendations = generate_recommendations(&bottlenecks);

    // Estimate improvements
    let estimated_improvements = estimate_improvements(&assessment.benchmarks, &recommendations);

    // Determine overall priority
    let priority = determine_optimization_priority(&assessment.summary, &bottlenecks);

    Ok(OptimizationAnalysis {
        timestamp,
        system_info: assessment.system_info.clone(),
        bottlenecks,
        recommendations,
        estimated_improvements,
        priority,
    })
}

/// Identify performance bottlenecks from benchmark results
fn identify_bottlenecks(benchmarks: &[BenchmarkResults]) -> Vec<PerformanceBottleneck> {
    let mut bottlenecks = Vec::new();

    for benchmark in benchmarks {
        let severity = classify_bottleneck_severity(benchmark.avg_time_ms);

        if matches!(severity, BottleneckSeverity::Low) {
            continue; // Skip low-severity items
        }

        let (root_cause, impact_percentage) = analyze_root_cause(benchmark);

        bottlenecks.push(PerformanceBottleneck {
            component: benchmark.test_name.clone(),
            current_time_ms: benchmark.avg_time_ms,
            severity,
            root_cause,
            impact_percentage,
        });
    }

    // Sort by severity and impact
    bottlenecks.sort_by(|a, b| {
        let severity_order = |s: &BottleneckSeverity| match s {
            BottleneckSeverity::Critical => 0,
            BottleneckSeverity::High => 1,
            BottleneckSeverity::Medium => 2,
            BottleneckSeverity::Low => 3,
        };

        severity_order(&a.severity)
            .cmp(&severity_order(&b.severity))
            .then(
                b.impact_percentage
                    .partial_cmp(&a.impact_percentage)
                    .unwrap(),
            )
    });

    bottlenecks
}

/// Classify bottleneck severity based on timing
fn classify_bottleneck_severity(time_ms: f64) -> BottleneckSeverity {
    match time_ms {
        t if t > 100.0 => BottleneckSeverity::Critical,
        t if t > 50.0 => BottleneckSeverity::High,
        t if t > 20.0 => BottleneckSeverity::Medium,
        _ => BottleneckSeverity::Low,
    }
}

/// Analyze root cause of performance issues
fn analyze_root_cause(benchmark: &BenchmarkResults) -> (String, f64) {
    match benchmark.test_name.as_str() {
        "Full System Metrics Collection" => {
            let impact = 100.0; // Full collection impacts everything
            let cause = "Full system collection includes CPU measurement sleep (200ms) and multiple subsystem calls. Consider parallel collection or caching strategies.".to_string();
            (cause, impact)
        }
        "CPU Metrics Collection" => {
            let impact = 60.0; // CPU collection is a major component
            let cause = "CPU metrics require 200ms sleep for accurate measurement as per sysinfo documentation. This is necessary for precision but impacts performance.".to_string();
            (cause, impact)
        }
        "Disk Metrics Collection" => {
            let impact = 20.0; // Disk collection is moderate
            let cause = "Disk metrics collection involves filesystem queries. Consider caching disk information that changes infrequently.".to_string();
            (cause, impact)
        }
        "Memory Metrics Collection" => {
            let impact = 5.0; // Memory is usually fast
            let cause = "Memory metrics collection is generally fast. If slow, check for system memory pressure or sysinfo library issues.".to_string();
            (cause, impact)
        }
        "Percentage Calculations" => {
            let impact = 1.0; // Math operations should be very fast
            let cause = "Percentage calculations should be sub-millisecond. If slow, check for floating-point precision issues or excessive calculations.".to_string();
            (cause, impact)
        }
        "JSON Serialization" => {
            let impact = 10.0; // Serialization can add up
            let cause = "JSON serialization performance depends on data size and structure. Consider using more efficient serialization formats for high-frequency operations.".to_string();
            (cause, impact)
        }
        _ => {
            let impact = 5.0;
            let cause = "Unknown performance bottleneck. Requires detailed profiling to identify root cause.".to_string();
            (cause, impact)
        }
    }
}

/// Generate optimization recommendations based on bottlenecks
fn generate_recommendations(
    bottlenecks: &[PerformanceBottleneck],
) -> Vec<OptimizationRecommendation> {
    let mut recommendations = Vec::new();

    for bottleneck in bottlenecks {
        let component_recommendations = match bottleneck.component.as_str() {
            "Full System Metrics Collection" => vec![
                OptimizationRecommendation {
                    component: bottleneck.component.clone(),
                    title: "Implement Parallel Collection".to_string(),
                    description: "Collect independent metrics (memory, disk, network) in parallel while CPU metrics are sleeping. This can reduce overall collection time by 20-30%.".to_string(),
                    difficulty: ImplementationDifficulty::Medium,
                    expected_gain_percentage: 25.0,
                    priority: RecommendationPriority::High,
                },
                OptimizationRecommendation {
                    component: bottleneck.component.clone(),
                    title: "Implement Smart Caching".to_string(),
                    description: "Cache static or slowly-changing metrics (system info, disk layout) and refresh them less frequently. Update only dynamic metrics on each collection.".to_string(),
                    difficulty: ImplementationDifficulty::Medium,
                    expected_gain_percentage: 15.0,
                    priority: RecommendationPriority::Medium,
                },
            ],
            "CPU Metrics Collection" => vec![
                OptimizationRecommendation {
                    component: bottleneck.component.clone(),
                    title: "Optimize CPU Sleep Strategy".to_string(),
                    description: "The 200ms sleep is required for accurate CPU measurement. Consider using async sleep and collecting other metrics during this time, or provide a 'fast mode' with less accurate CPU readings.".to_string(),
                    difficulty: ImplementationDifficulty::Hard,
                    expected_gain_percentage: 0.0, // Can't eliminate the sleep
                    priority: RecommendationPriority::Low,
                },
                OptimizationRecommendation {
                    component: bottleneck.component.clone(),
                    title: "Implement CPU Sampling Modes".to_string(),
                    description: "Provide different CPU measurement modes: 'accurate' (200ms sleep), 'fast' (50ms sleep), and 'instant' (single measurement). Let users choose based on their accuracy vs speed requirements.".to_string(),
                    difficulty: ImplementationDifficulty::Medium,
                    expected_gain_percentage: 75.0, // For fast mode
                    priority: RecommendationPriority::High,
                },
            ],
            "Disk Metrics Collection" => vec![
                OptimizationRecommendation {
                    component: bottleneck.component.clone(),
                    title: "Cache Disk Layout Information".to_string(),
                    description: "Disk mount points and filesystem types rarely change. Cache this information and refresh only when disk configuration changes are detected.".to_string(),
                    difficulty: ImplementationDifficulty::Easy,
                    expected_gain_percentage: 40.0,
                    priority: RecommendationPriority::High,
                },
                OptimizationRecommendation {
                    component: bottleneck.component.clone(),
                    title: "Filter Irrelevant Disks".to_string(),
                    description: "Skip virtual, temporary, or system-only filesystems that users typically don't care about. Focus on main storage devices.".to_string(),
                    difficulty: ImplementationDifficulty::Easy,
                    expected_gain_percentage: 30.0,
                    priority: RecommendationPriority::Medium,
                },
            ],
            "JSON Serialization" => vec![
                OptimizationRecommendation {
                    component: bottleneck.component.clone(),
                    title: "Use Faster Serialization".to_string(),
                    description: "Consider using faster serialization formats like MessagePack or bincode for internal operations, keeping JSON only for user-facing output.".to_string(),
                    difficulty: ImplementationDifficulty::Medium,
                    expected_gain_percentage: 50.0,
                    priority: RecommendationPriority::Medium,
                },
            ],
            _ => vec![],
        };

        recommendations.extend(component_recommendations);
    }

    // Sort by priority and expected gain
    recommendations.sort_by(|a, b| {
        let priority_order = |p: &RecommendationPriority| match p {
            RecommendationPriority::Immediate => 0,
            RecommendationPriority::High => 1,
            RecommendationPriority::Medium => 2,
            RecommendationPriority::Low => 3,
        };

        priority_order(&a.priority)
            .cmp(&priority_order(&b.priority))
            .then(
                b.expected_gain_percentage
                    .partial_cmp(&a.expected_gain_percentage)
                    .unwrap(),
            )
    });

    recommendations
}

/// Estimate performance improvements from recommendations
fn estimate_improvements(
    benchmarks: &[BenchmarkResults],
    recommendations: &[OptimizationRecommendation],
) -> Vec<PerformanceImprovement> {
    let mut improvements = Vec::new();

    for benchmark in benchmarks {
        let component_recommendations: Vec<_> = recommendations
            .iter()
            .filter(|r| r.component == benchmark.test_name)
            .collect();

        if component_recommendations.is_empty() {
            continue;
        }

        // Calculate combined improvement (not simply additive due to diminishing returns)
        let total_improvement = component_recommendations
            .iter()
            .map(|r| r.expected_gain_percentage)
            .fold(0.0, |acc, gain| acc + gain * (1.0 - acc / 100.0));

        let optimized_time = benchmark.avg_time_ms * (1.0 - total_improvement / 100.0);
        let improvement_percentage =
            (benchmark.avg_time_ms - optimized_time) / benchmark.avg_time_ms * 100.0;

        improvements.push(PerformanceImprovement {
            component: benchmark.test_name.clone(),
            current_time_ms: benchmark.avg_time_ms,
            optimized_time_ms: optimized_time,
            improvement_percentage,
        });
    }

    improvements
}

/// Determine overall optimization priority
fn determine_optimization_priority(
    summary: &crate::performance_benchmark::PerformanceSummary,
    bottlenecks: &[PerformanceBottleneck],
) -> OptimizationPriority {
    // Check if performance is unacceptable
    if !summary.performance_acceptable {
        return OptimizationPriority::Critical;
    }

    // Check for critical bottlenecks
    let has_critical = bottlenecks
        .iter()
        .any(|b| matches!(b.severity, BottleneckSeverity::Critical));
    if has_critical {
        return OptimizationPriority::Critical;
    }

    // Check for high-severity bottlenecks
    let has_high = bottlenecks
        .iter()
        .any(|b| matches!(b.severity, BottleneckSeverity::High));
    if has_high {
        return OptimizationPriority::High;
    }

    // Check for medium-severity bottlenecks
    let has_medium = bottlenecks
        .iter()
        .any(|b| matches!(b.severity, BottleneckSeverity::Medium));
    if has_medium {
        return OptimizationPriority::Medium;
    }

    OptimizationPriority::Low
}

/// Print optimization analysis to console
pub fn print_optimization_analysis(analysis: &OptimizationAnalysis) {
    println!("\n🔧 PERFORMANCE OPTIMIZATION ANALYSIS");
    println!("═══════════════════════════════════════");
    println!("🖥️  System: {}", analysis.system_info);
    println!("⏰ Timestamp: {}", analysis.timestamp);
    println!("🎯 Priority: {:?}", analysis.priority);

    if !analysis.bottlenecks.is_empty() {
        println!("\n🚨 IDENTIFIED BOTTLENECKS:");
        println!("─────────────────────────");
        for bottleneck in &analysis.bottlenecks {
            let severity_icon = match bottleneck.severity {
                BottleneckSeverity::Critical => "🔴",
                BottleneckSeverity::High => "🟠",
                BottleneckSeverity::Medium => "🟡",
                BottleneckSeverity::Low => "🟢",
            };

            println!(
                "{} {} ({:.2}ms) - Impact: {:.1}%",
                severity_icon,
                bottleneck.component,
                bottleneck.current_time_ms,
                bottleneck.impact_percentage
            );
            println!("   Cause: {}", bottleneck.root_cause);
            println!();
        }
    }

    if !analysis.recommendations.is_empty() {
        println!("💡 OPTIMIZATION RECOMMENDATIONS:");
        println!("─────────────────────────────────");
        for (i, rec) in analysis.recommendations.iter().enumerate() {
            let priority_icon = match rec.priority {
                RecommendationPriority::Immediate => "🚨",
                RecommendationPriority::High => "⚡",
                RecommendationPriority::Medium => "💡",
                RecommendationPriority::Low => "💭",
            };

            let difficulty_icon = match rec.difficulty {
                ImplementationDifficulty::Easy => "🟢",
                ImplementationDifficulty::Medium => "🟡",
                ImplementationDifficulty::Hard => "🟠",
                ImplementationDifficulty::Complex => "🔴",
            };

            println!(
                "{}. {} {} [{}] {}",
                i + 1,
                priority_icon,
                difficulty_icon,
                rec.component,
                rec.title
            );
            println!("   Expected Gain: {:.1}%", rec.expected_gain_percentage);
            println!("   {}", rec.description);
            println!();
        }
    }

    if !analysis.estimated_improvements.is_empty() {
        println!("📈 ESTIMATED IMPROVEMENTS:");
        println!("─────────────────────────");
        for improvement in &analysis.estimated_improvements {
            println!(
                "🔹 {}: {:.2}ms → {:.2}ms ({:.1}% faster)",
                improvement.component,
                improvement.current_time_ms,
                improvement.optimized_time_ms,
                improvement.improvement_percentage
            );
        }
        println!();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::performance_benchmark::BenchmarkResults;

    #[test]
    fn test_bottleneck_classification() {
        assert!(matches!(
            classify_bottleneck_severity(150.0),
            BottleneckSeverity::Critical
        ));
        assert!(matches!(
            classify_bottleneck_severity(75.0),
            BottleneckSeverity::High
        ));
        assert!(matches!(
            classify_bottleneck_severity(35.0),
            BottleneckSeverity::Medium
        ));
        assert!(matches!(
            classify_bottleneck_severity(10.0),
            BottleneckSeverity::Low
        ));
    }

    #[test]
    fn test_bottleneck_identification() {
        let benchmarks = vec![
            BenchmarkResults {
                test_name: "CPU Metrics Collection".to_string(),
                iterations: 10,
                total_time_ms: 2000.0,
                avg_time_ms: 200.0,
                min_time_ms: 190.0,
                max_time_ms: 210.0,
                std_dev_ms: 5.0,
                ops_per_second: 5.0,
                memory_usage_bytes: None,
            },
            BenchmarkResults {
                test_name: "Memory Metrics Collection".to_string(),
                iterations: 10,
                total_time_ms: 50.0,
                avg_time_ms: 5.0,
                min_time_ms: 4.0,
                max_time_ms: 6.0,
                std_dev_ms: 0.5,
                ops_per_second: 200.0,
                memory_usage_bytes: None,
            },
        ];

        let bottlenecks = identify_bottlenecks(&benchmarks);

        // Should identify CPU as critical severity (200ms > 100ms threshold), skip memory as low severity
        assert_eq!(bottlenecks.len(), 1);
        assert_eq!(bottlenecks[0].component, "CPU Metrics Collection");
        assert!(matches!(
            bottlenecks[0].severity,
            BottleneckSeverity::Critical
        ));
    }

    #[test]
    fn test_recommendation_generation() {
        let bottlenecks = vec![PerformanceBottleneck {
            component: "CPU Metrics Collection".to_string(),
            current_time_ms: 200.0,
            severity: BottleneckSeverity::High,
            root_cause: "Test cause".to_string(),
            impact_percentage: 60.0,
        }];

        let recommendations = generate_recommendations(&bottlenecks);

        assert!(!recommendations.is_empty());
        assert!(recommendations
            .iter()
            .any(|r| r.component == "CPU Metrics Collection"));
    }
}
