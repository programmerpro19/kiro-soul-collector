// Configuration module for Soul Collector Web Server

use clap::Parser;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::fs;
use std::env;

/// Server configuration with support for multiple sources
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServerConfig {
    /// Host address to bind to
    pub host: String,
    
    /// Port to listen on
    pub port: u16,
    
    /// Metrics collection interval in milliseconds
    pub metrics_interval: u64,
    
    /// Log level (trace, debug, info, warn, error)
    pub log_level: String,
    
    /// Static files directory
    pub static_dir: PathBuf,
    
    /// Enable CORS
    pub enable_cors: bool,
}

impl Default for ServerConfig {
    fn default() -> Self {
        Self {
            host: "0.0.0.0".to_string(),
            port: 8080,
            metrics_interval: 1000,
            log_level: "info".to_string(),
            static_dir: PathBuf::from("./static"),
            enable_cors: true,
        }
    }
}

impl ServerConfig {
    /// Create a new configuration with default values
    pub fn new() -> Self {
        Self::default()
    }
    
    /// Load configuration from all sources with priority:
    /// CLI args > env vars > config file > defaults
    pub fn load() -> Result<Self, ConfigError> {
        // Start with defaults
        let mut config = Self::default();
        
        // Load from config file if it exists
        if let Some(file_config) = Self::load_from_file()? {
            config = config.merge(file_config);
        }
        
        // Load from environment variables
        config = config.merge_from_env();
        
        // Load from CLI arguments (highest priority)
        let cli_args = CliArgs::parse();
        config = config.merge_from_cli(cli_args);
        
        Ok(config)
    }
    
    /// Load configuration from TOML file
    fn load_from_file() -> Result<Option<Self>, ConfigError> {
        let config_path = Self::get_config_path();
        
        if !config_path.exists() {
            return Ok(None);
        }
        
        let contents = fs::read_to_string(&config_path)
            .map_err(|e| ConfigError::FileReadError(config_path.clone(), e))?;
        
        let config: Self = toml::from_str(&contents)
            .map_err(|e| ConfigError::ParseError(config_path.clone(), e))?;
        
        Ok(Some(config))
    }
    
    /// Get the default config file path (~/.soul-collector/server.toml)
    fn get_config_path() -> PathBuf {
        let home = env::var("HOME")
            .or_else(|_| env::var("USERPROFILE"))
            .unwrap_or_else(|_| ".".to_string());
        
        PathBuf::from(home)
            .join(".soul-collector")
            .join("server.toml")
    }
    
    /// Merge configuration from environment variables
    fn merge_from_env(mut self) -> Self {
        if let Ok(host) = env::var("SOUL_SERVER_HOST") {
            self.host = host;
        }
        
        if let Ok(port) = env::var("SOUL_SERVER_PORT") {
            if let Ok(port_num) = port.parse::<u16>() {
                self.port = port_num;
            }
        }
        
        if let Ok(interval) = env::var("SOUL_SERVER_METRICS_INTERVAL") {
            if let Ok(interval_num) = interval.parse::<u64>() {
                self.metrics_interval = interval_num;
            }
        }
        
        if let Ok(log_level) = env::var("SOUL_SERVER_LOG_LEVEL") {
            self.log_level = log_level;
        }
        
        if let Ok(static_dir) = env::var("SOUL_SERVER_STATIC_DIR") {
            self.static_dir = PathBuf::from(static_dir);
        }
        
        if let Ok(enable_cors) = env::var("SOUL_SERVER_ENABLE_CORS") {
            if let Ok(cors_bool) = enable_cors.parse::<bool>() {
                self.enable_cors = cors_bool;
            }
        }
        
        self
    }
    
    /// Merge configuration from CLI arguments
    fn merge_from_cli(mut self, args: CliArgs) -> Self {
        if let Some(host) = args.host {
            self.host = host;
        }
        
        if let Some(port) = args.port {
            self.port = port;
        }
        
        if let Some(interval) = args.interval {
            self.metrics_interval = interval;
        }
        
        if let Some(log_level) = args.log_level {
            self.log_level = log_level;
        }
        
        if let Some(static_dir) = args.static_dir {
            self.static_dir = static_dir;
        }
        
        if let Some(enable_cors) = args.enable_cors {
            self.enable_cors = enable_cors;
        }
        
        self
    }
    
    /// Merge with another configuration (other takes priority)
    fn merge(mut self, other: Self) -> Self {
        // Only override if the other value is not the default
        let defaults = Self::default();
        
        if other.host != defaults.host {
            self.host = other.host;
        }
        if other.port != defaults.port {
            self.port = other.port;
        }
        if other.metrics_interval != defaults.metrics_interval {
            self.metrics_interval = other.metrics_interval;
        }
        if other.log_level != defaults.log_level {
            self.log_level = other.log_level;
        }
        if other.static_dir != defaults.static_dir {
            self.static_dir = other.static_dir;
        }
        if other.enable_cors != defaults.enable_cors {
            self.enable_cors = other.enable_cors;
        }
        
        self
    }
}

/// Command-line arguments for the server
#[derive(Parser, Debug)]
#[command(name = "soul-web-server")]
#[command(about = "Soul Collector Web Server - Native system metrics over HTTP/WebSocket")]
#[command(version)]
pub struct CliArgs {
    /// Host address to bind to
    #[arg(long, env = "SOUL_SERVER_HOST")]
    pub host: Option<String>,
    
    /// Port to listen on
    #[arg(short, long, env = "SOUL_SERVER_PORT")]
    pub port: Option<u16>,
    
    /// Metrics collection interval in milliseconds
    #[arg(short, long, env = "SOUL_SERVER_METRICS_INTERVAL")]
    pub interval: Option<u64>,
    
    /// Log level (trace, debug, info, warn, error)
    #[arg(short, long, env = "SOUL_SERVER_LOG_LEVEL")]
    pub log_level: Option<String>,
    
    /// Static files directory
    #[arg(short, long, env = "SOUL_SERVER_STATIC_DIR")]
    pub static_dir: Option<PathBuf>,
    
    /// Enable CORS
    #[arg(long, env = "SOUL_SERVER_ENABLE_CORS")]
    pub enable_cors: Option<bool>,
    
    /// Path to config file (overrides default ~/.soul-collector/server.toml)
    #[arg(short, long)]
    pub config: Option<PathBuf>,
}

/// Configuration errors
#[derive(Debug, thiserror::Error)]
pub enum ConfigError {
    #[error("Failed to read config file {0}: {1}")]
    FileReadError(PathBuf, std::io::Error),
    
    #[error("Failed to parse config file {0}: {1}")]
    ParseError(PathBuf, toml::de::Error),
    
    #[error("Invalid configuration: {0}")]
    ValidationError(String),
}

#[cfg(test)]
mod tests;
