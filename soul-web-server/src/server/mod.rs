// Server module for Soul Collector Web Server

pub mod app;
pub mod handlers;
pub mod websocket;

pub use app::create_app;
pub use handlers::{
    configure_cors, get_all_metrics, get_cpu_metrics, get_disk_metrics, get_gpu_metrics,
    get_memory_metrics, get_network_metrics, get_system_info, health_check, AppState,
};
pub use websocket::*;
