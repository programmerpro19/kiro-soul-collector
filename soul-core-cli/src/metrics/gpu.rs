//! GPU Metrics Collection
//!
//! Collects GPU usage and memory statistics when available.
//!
//! Note: GPU metrics collection is platform-specific and may not be available
//! on all systems. This implementation provides basic detection and can be
//! enhanced with platform-specific GPU libraries in the future.

use crate::SoulCollectorError;
use serde::{Deserialize, Serialize};

#[cfg(target_arch = "wasm32")]
use wasm_bindgen::prelude::*;

/// GPU metrics structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GpuMetrics {
    /// GPU name/model
    pub name: String,
    /// Used GPU memory in bytes
    pub memory_used: u64,
    /// Total GPU memory in bytes
    pub memory_total: u64,
    /// GPU utilization percentage (0.0 to 100.0)
    pub utilization: f32,
    /// GPU temperature in Celsius (if available)
    pub temperature: Option<f32>,
    /// GPU power usage in watts (if available)
    pub power_usage: Option<f32>,
    /// GPU clock speed in MHz (if available)
    pub clock_speed: Option<u32>,
}

/// Collect GPU usage and memory statistics
///
/// This function attempts to detect and collect GPU information.
/// GPU metrics are highly platform-dependent and may not be available
/// on all systems or require additional libraries/drivers.
#[cfg(not(target_arch = "wasm32"))]
pub fn collect_gpu_metrics() -> Result<GpuMetrics, SoulCollectorError> {
    // Try different methods to detect GPU information
    if let Ok(gpu) = detect_integrated_gpu() {
        return Ok(gpu);
    }

    if let Ok(gpu) = detect_discrete_gpu() {
        return Ok(gpu);
    }

    // If no GPU detected or metrics unavailable
    Err(SoulCollectorError::SystemMetricsError(
        "GPU metrics not available on this system".to_string(),
    ))
}

/// Attempt to detect integrated GPU (Intel, AMD APU, Apple Silicon)
#[cfg(not(target_arch = "wasm32"))]
fn detect_integrated_gpu() -> Result<GpuMetrics, SoulCollectorError> {
    // Check for Apple Silicon GPU
    #[cfg(target_os = "macos")]
    {
        if let Ok(gpu) = detect_apple_gpu() {
            return Ok(gpu);
        }
    }

    // Check for Intel integrated graphics
    if let Ok(gpu) = detect_intel_gpu() {
        return Ok(gpu);
    }

    // Check for AMD integrated graphics
    if let Ok(gpu) = detect_amd_apu() {
        return Ok(gpu);
    }

    Err(SoulCollectorError::SystemMetricsError(
        "No integrated GPU detected".to_string(),
    ))
}

/// Attempt to detect discrete GPU (NVIDIA, AMD)
#[cfg(not(target_arch = "wasm32"))]
fn detect_discrete_gpu() -> Result<GpuMetrics, SoulCollectorError> {
    // Check for NVIDIA GPU
    if let Ok(gpu) = detect_nvidia_gpu() {
        return Ok(gpu);
    }

    // Check for AMD discrete GPU
    if let Ok(gpu) = detect_amd_gpu() {
        return Ok(gpu);
    }

    Err(SoulCollectorError::SystemMetricsError(
        "No discrete GPU detected".to_string(),
    ))
}

/// Detect Apple Silicon GPU (M1, M2, etc.)
#[cfg(target_os = "macos")]
fn detect_apple_gpu() -> Result<GpuMetrics, SoulCollectorError> {
    // Apple Silicon detection based on CPU architecture
    if std::env::consts::ARCH == "aarch64" {
        let gpu_name = detect_apple_gpu_model();
        let gpu_memory = estimate_apple_gpu_memory();
        
        // Get actual GPU utilization using system commands
        let utilization = get_apple_gpu_utilization().unwrap_or(0.0);
        let memory_used = get_apple_gpu_memory_usage().unwrap_or(0);

        Ok(GpuMetrics {
            name: gpu_name,
            memory_used,
            memory_total: gpu_memory,
            utilization,
            temperature: None, // Not easily accessible on Apple Silicon
            power_usage: None, // Not easily accessible on Apple Silicon
            clock_speed: None, // Not easily accessible on Apple Silicon
        })
    } else {
        Err(SoulCollectorError::SystemMetricsError(
            "Not an Apple Silicon Mac".to_string(),
        ))
    }
}

#[cfg(target_os = "macos")]
fn detect_apple_gpu_model() -> String {
    // Basic Apple Silicon GPU detection
    // This could be enhanced with system_profiler parsing or IOKit
    if std::env::consts::ARCH == "aarch64" {
        "Apple Silicon GPU".to_string()
    } else {
        "Unknown Apple GPU".to_string()
    }
}

#[cfg(target_os = "macos")]
fn estimate_apple_gpu_memory() -> u64 {
    // Apple Silicon uses unified memory architecture
    // GPU memory is shared with system RAM
    // This is a rough estimate - actual implementation would query system memory
    8 * 1024 * 1024 * 1024 // 8GB estimate
}

/// Get Apple GPU utilization using process monitoring
#[cfg(target_os = "macos")]
fn get_apple_gpu_utilization() -> Result<f32, SoulCollectorError> {
    // Directly use the activity monitor approach since it's working
    get_gpu_usage_from_activity_monitor()
}



/// Estimate GPU usage by checking for GPU-intensive processes
#[cfg(target_os = "macos")]
fn get_gpu_usage_from_activity_monitor() -> Result<f32, SoulCollectorError> {
    use std::process::Command;
    
    // Look for processes that typically use GPU, with different weights
    let gpu_processes = [
        ("WindowServer", 1.0),      // Primary graphics server - high correlation with GPU
        ("kernel_task", 0.1),       // Kernel - low correlation
        ("Chrome", 0.4),            // Browser - medium correlation
        ("Safari", 0.4),            // Browser - medium correlation
        ("Electron", 0.4),          // Electron apps - medium correlation
        ("Final Cut Pro", 0.8),     // Video editing - high correlation
        ("Compressor", 0.8),        // Video encoding - high correlation
        ("Motion", 0.8),            // Motion graphics - high correlation
        ("Blender", 0.9),           // 3D rendering - very high correlation
        ("Unity", 0.7),             // Game engine - high correlation
        ("Unreal", 0.7),            // Game engine - high correlation
    ];
    
    let mut total_gpu_score = 0.0;
    
    // Check if any GPU-intensive processes are running with high CPU usage
    let output = Command::new("ps")
        .args(&["-eo", "pid,pcpu,comm"])
        .output();
    
    if let Ok(output) = output {
        let output_str = String::from_utf8_lossy(&output.stdout);
        
        for line in output_str.lines().skip(1) { // Skip header
            let parts: Vec<&str> = line.split_whitespace().collect();
            if parts.len() >= 3 {
                if let Ok(cpu_usage) = parts[1].parse::<f32>() {
                    let process_name = parts[2];
                    
                    // Check if this is a GPU-intensive process
                    for (gpu_proc, weight) in &gpu_processes {
                        if process_name.contains(gpu_proc) && cpu_usage > 1.0 {
                            // Calculate GPU usage based on CPU usage and process type
                            let gpu_contribution = match *gpu_proc {
                                "WindowServer" => {
                                    // WindowServer CPU usage is highly correlated with GPU usage
                                    // Scale it more directly since it handles all graphics
                                    cpu_usage * 0.8 * weight
                                }
                                _ => {
                                    // Other processes: scale down CPU to estimate GPU
                                    cpu_usage * 0.3 * weight
                                }
                            };
                            
                            total_gpu_score += gpu_contribution;
                        }
                    }
                }
            }
        }
    }
    
    // Apply some baseline GPU usage if we detect any graphics activity
    if total_gpu_score > 0.0 {
        // Add a small baseline since there's always some GPU activity on macOS
        total_gpu_score += 2.0;
    }
    
    // Cap the estimated GPU usage at 100%
    Ok(total_gpu_score.min(100.0))
}

/// Get Apple GPU memory usage (estimated)
#[cfg(target_os = "macos")]
fn get_apple_gpu_memory_usage() -> Result<u64, SoulCollectorError> {
    use std::process::Command;
    
    // Try to get memory pressure information
    let output = Command::new("memory_pressure")
        .output();
    
    match output {
        Ok(output) => {
            let output_str = String::from_utf8_lossy(&output.stdout);
            
            // Look for memory pressure indicators
            if output_str.contains("System-wide memory free percentage") {
                // Parse memory pressure and estimate GPU memory usage
                // This is a rough heuristic
                let total_memory = estimate_apple_gpu_memory();
                
                // If system is under memory pressure, assume GPU is using more memory
                if output_str.contains("warn") || output_str.contains("critical") {
                    Ok(total_memory / 4) // Estimate 25% usage under pressure
                } else {
                    Ok(total_memory / 8) // Estimate 12.5% usage normally
                }
            } else {
                Ok(0)
            }
        }
        Err(_) => Ok(0),
    }
}

/// Detect Intel integrated GPU
#[cfg(not(target_arch = "wasm32"))]
fn detect_intel_gpu() -> Result<GpuMetrics, SoulCollectorError> {
    // Intel GPU detection is complex and platform-specific
    // This is a placeholder implementation
    Err(SoulCollectorError::SystemMetricsError(
        "Intel GPU detection not implemented".to_string(),
    ))
}

/// Detect AMD APU (integrated graphics)
#[cfg(not(target_arch = "wasm32"))]
fn detect_amd_apu() -> Result<GpuMetrics, SoulCollectorError> {
    // AMD APU detection would require platform-specific APIs
    Err(SoulCollectorError::SystemMetricsError(
        "AMD APU detection not implemented".to_string(),
    ))
}

/// Detect NVIDIA GPU
#[cfg(not(target_arch = "wasm32"))]
fn detect_nvidia_gpu() -> Result<GpuMetrics, SoulCollectorError> {
    // NVIDIA GPU detection would typically use NVML (NVIDIA Management Library)
    // This would require the nvidia-ml-py equivalent for Rust or direct NVML bindings
    Err(SoulCollectorError::SystemMetricsError(
        "NVIDIA GPU detection not implemented - would require NVML".to_string(),
    ))
}

/// Detect AMD discrete GPU
#[cfg(not(target_arch = "wasm32"))]
fn detect_amd_gpu() -> Result<GpuMetrics, SoulCollectorError> {
    // AMD GPU detection would require ROCm or similar AMD-specific APIs
    Err(SoulCollectorError::SystemMetricsError(
        "AMD GPU detection not implemented - would require ROCm APIs".to_string(),
    ))
}

/// Check if GPU metrics are supported on this platform
pub fn is_gpu_metrics_supported() -> bool {
    // Currently only basic Apple Silicon detection is implemented
    #[cfg(target_os = "macos")]
    {
        std::env::consts::ARCH == "aarch64"
    }

    #[cfg(not(target_os = "macos"))]
    {
        false
    }
}

/// Get available GPU detection methods
pub fn get_available_gpu_methods() -> Vec<String> {
    let mut methods = Vec::new();

    #[cfg(target_os = "macos")]
    {
        if std::env::consts::ARCH == "aarch64" {
            methods.push("Apple Silicon".to_string());
        }
    }

    // Future implementations would add:
    // - "NVML" for NVIDIA GPUs
    // - "ROCm" for AMD GPUs
    // - "Intel GPU Tools" for Intel GPUs
    // - "Vulkan" for cross-platform detection

    if methods.is_empty() {
        methods.push("None available".to_string());
    }

    methods
}

/// Create a mock GPU metrics for testing
#[cfg(test)]
pub fn create_mock_gpu_metrics() -> GpuMetrics {
    GpuMetrics {
        name: "Mock GPU".to_string(),
        memory_used: 2 * 1024 * 1024 * 1024,  // 2GB
        memory_total: 8 * 1024 * 1024 * 1024, // 8GB
        utilization: 45.5,
        temperature: Some(65.0),
        power_usage: Some(150.0),
        clock_speed: Some(1500),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_gpu_metrics_availability() {
        // Test that we can determine if GPU metrics are supported
        let supported = is_gpu_metrics_supported();
        println!("GPU metrics supported: {}", supported);

        let methods = get_available_gpu_methods();
        println!("Available GPU detection methods: {:?}", methods);

        assert!(
            !methods.is_empty(),
            "Should have at least one method listed"
        );
    }

    #[test]
    fn test_gpu_collection_graceful_failure() {
        // Test that GPU collection fails gracefully when not available
        let result = collect_gpu_metrics();

        // On most systems, this will fail gracefully
        match result {
            Ok(gpu) => {
                // If we got GPU metrics, validate them
                assert!(!gpu.name.is_empty(), "GPU name should not be empty");
                assert!(
                    gpu.memory_total > 0,
                    "GPU memory total should be greater than 0"
                );
                println!("GPU detected: {}", gpu.name);
            }
            Err(e) => {
                // Expected on most systems without GPU support
                println!("GPU metrics not available: {}", e);
                assert!(
                    e.to_string().contains("not available")
                        || e.to_string().contains("not implemented")
                );
            }
        }
    }

    #[test]
    fn test_mock_gpu_metrics() {
        let mock_gpu = create_mock_gpu_metrics();

        assert_eq!(mock_gpu.name, "Mock GPU");
        assert_eq!(mock_gpu.memory_total, 8 * 1024 * 1024 * 1024);
        assert_eq!(mock_gpu.utilization, 45.5);
        assert_eq!(mock_gpu.temperature, Some(65.0));
    }

    #[cfg(target_os = "macos")]
    #[test]
    fn test_apple_silicon_detection() {
        if std::env::consts::ARCH == "aarch64" {
            let result = detect_apple_gpu();
            match result {
                Ok(gpu) => {
                    assert!(gpu.name.contains("Apple"));
                    assert!(gpu.memory_total > 0);
                }
                Err(_) => {
                    // This might fail if we're not on Apple Silicon
                }
            }
        }
    }
}
/// WASM version: Collect GPU metrics using WebGL context for basic GPU detection
#[cfg(target_arch = "wasm32")]
pub fn collect_gpu_metrics() -> Result<GpuMetrics, SoulCollectorError> {
    match detect_webgl_gpu() {
        Ok(gpu_info) => Ok(gpu_info),
        Err(e) => Err(SoulCollectorError::SystemMetricsError(format!(
            "GPU metrics not available in browser environment: {}. Browser GPU information is limited to basic WebGL detection for security reasons.",
            e
        )))
    }
}

/// Browser GPU information from WebGL context
#[cfg(target_arch = "wasm32")]
#[derive(Debug, Clone)]
struct WebGLGpuInfo {
    renderer: String,
    vendor: String,
    #[allow(dead_code)]
    webgl_version: String,
    #[allow(dead_code)]
    max_texture_size: Option<i32>,
    #[allow(dead_code)]
    max_viewport_dims: Option<(i32, i32)>,
}

/// Detect GPU information using WebGL context
#[cfg(target_arch = "wasm32")]
fn detect_webgl_gpu() -> Result<GpuMetrics, String> {
    let window = web_sys::window().ok_or("No window object available")?;
    let document = window.document().ok_or("No document object available")?;
    
    // Create a canvas element for WebGL context
    let canvas = document
        .create_element("canvas")
        .map_err(|_| "Failed to create canvas element")?
        .dyn_into::<web_sys::HtmlCanvasElement>()
        .map_err(|_| "Failed to cast to canvas element")?;
    
    // Try WebGL2 first, then WebGL1
    let gl_context = canvas
        .get_context("webgl2")
        .ok()
        .and_then(|ctx| ctx)
        .or_else(|| {
            canvas
                .get_context("webgl")
                .ok()
                .and_then(|ctx| ctx)
        })
        .ok_or("WebGL not supported in this browser")?;
    
    let gl = gl_context
        .dyn_into::<web_sys::WebGlRenderingContext>()
        .map_err(|_| "Failed to get WebGL rendering context")?;
    
    // Get GPU information from WebGL
    let gpu_info = extract_webgl_gpu_info(&gl)?;
    
    // Convert to GpuMetrics structure
    Ok(GpuMetrics {
        name: format!("{} ({})", gpu_info.renderer, gpu_info.vendor),
        memory_used: 0, // Not available through WebGL
        memory_total: 0, // Not available through WebGL
        utilization: 0.0, // Not available through WebGL
        temperature: None, // Not available through WebGL
        power_usage: None, // Not available through WebGL
        clock_speed: None, // Not available through WebGL
    })
}

/// Extract GPU information from WebGL context
#[cfg(target_arch = "wasm32")]
fn extract_webgl_gpu_info(gl: &web_sys::WebGlRenderingContext) -> Result<WebGLGpuInfo, String> {
    // Get basic GPU information
    let renderer = gl
        .get_parameter(web_sys::WebGlRenderingContext::RENDERER)
        .map_err(|_| "Failed to get renderer info")?
        .as_string()
        .unwrap_or_else(|| "Unknown Renderer".to_string());
    
    let vendor = gl
        .get_parameter(web_sys::WebGlRenderingContext::VENDOR)
        .map_err(|_| "Failed to get vendor info")?
        .as_string()
        .unwrap_or_else(|| "Unknown Vendor".to_string());
    
    let version = gl
        .get_parameter(web_sys::WebGlRenderingContext::VERSION)
        .map_err(|_| "Failed to get WebGL version")?
        .as_string()
        .unwrap_or_else(|| "Unknown Version".to_string());
    
    // Get additional capabilities
    let max_texture_size = gl
        .get_parameter(web_sys::WebGlRenderingContext::MAX_TEXTURE_SIZE)
        .ok()
        .and_then(|v| v.as_f64())
        .map(|v| v as i32);
    
    let max_viewport_dims = gl
        .get_parameter(web_sys::WebGlRenderingContext::MAX_VIEWPORT_DIMS)
        .ok()
        .and_then(|v| {
            if let Ok(array) = v.dyn_into::<js_sys::Array>() {
                if array.length() >= 2 {
                    let width = array.get(0).as_f64().map(|v| v as i32)?;
                    let height = array.get(1).as_f64().map(|v| v as i32)?;
                    Some((width, height))
                } else {
                    None
                }
            } else {
                None
            }
        });
    
    Ok(WebGLGpuInfo {
        renderer,
        vendor,
        webgl_version: version,
        max_texture_size,
        max_viewport_dims,
    })
}

/// WASM export function to get detailed GPU information via WebGL
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn get_webgl_gpu_info() -> Result<JsValue, JsValue> {
    match detect_webgl_gpu() {
        Ok(gpu_metrics) => {
            let detailed_info = serde_json::json!({
                "gpu_name": gpu_metrics.name,
                "webgl_available": true,
                "limitations": [
                    "Memory usage not available through WebGL",
                    "GPU utilization not accessible in browser",
                    "Temperature and power data not available",
                    "Clock speed information not accessible",
                    "Only basic identification through WebGL renderer string"
                ],
                "available_info": [
                    "GPU renderer identification",
                    "GPU vendor information", 
                    "WebGL version support",
                    "Maximum texture size",
                    "Maximum viewport dimensions"
                ],
                "security_note": "Browser security restrictions limit GPU metrics to basic WebGL identification"
            });
            
            serde_wasm_bindgen::to_value(&detailed_info)
                .map_err(|e| JsValue::from_str(&format!("Serialization error: {}", e)))
        }
        Err(e) => {
            let error_info = serde_json::json!({
                "error": e,
                "webgl_available": false,
                "fallback_info": "No GPU information available",
                "limitations": [
                    "WebGL not supported in this browser",
                    "GPU detection not possible without WebGL",
                    "No alternative GPU detection methods in browser environment"
                ],
                "recommendations": [
                    "Use a WebGL-compatible browser for basic GPU detection",
                    "GPU monitoring is best done through native applications",
                    "Consider using the CLI version for detailed GPU metrics"
                ]
            });
            
            serde_wasm_bindgen::to_value(&error_info)
                .map_err(|e| JsValue::from_str(&format!("Serialization error: {}", e)))
        }
    }
}

/// Check if WebGL GPU detection is available
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn is_webgl_gpu_detection_available() -> bool {
    if let Some(window) = web_sys::window() {
        if let Some(document) = window.document() {
            if let Ok(canvas) = document.create_element("canvas") {
                if let Ok(canvas) = canvas.dyn_into::<web_sys::HtmlCanvasElement>() {
                    return canvas.get_context("webgl").is_ok() || canvas.get_context("webgl2").is_ok();
                }
            }
        }
    }
    false
}