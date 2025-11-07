// Server module for Soul Collector Web Server

pub mod app;
pub mod handlers;
pub mod websocket;

pub use app::create_app;
pub use handlers::{
    health_check, get_all_metrics, get_cpu_metrics, get_memory_metrics,
    get_network_metrics, get_disk_metrics, get_gpu_metrics, get_system_info,
    configure_cors, AppState,
};
pub use websocket::*;
