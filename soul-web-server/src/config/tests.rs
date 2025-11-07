// Tests for configuration loading

#[cfg(test)]
mod tests {
    use super::super::*;
    use std::env;

    #[test]
    fn test_default_config() {
        let config = ServerConfig::default();
        
        assert_eq!(config.host, "0.0.0.0");
        assert_eq!(config.port, 8080);
        assert_eq!(config.metrics_interval, 1000);
        assert_eq!(config.log_level, "info");
        assert_eq!(config.static_dir, PathBuf::from("./static"));
        assert_eq!(config.enable_cors, true);
    }

    #[test]
    fn test_merge_from_env() {
        // Set environment variables
        env::set_var("SOUL_SERVER_HOST", "127.0.0.1");
        env::set_var("SOUL_SERVER_PORT", "3000");
        env::set_var("SOUL_SERVER_METRICS_INTERVAL", "500");
        env::set_var("SOUL_SERVER_LOG_LEVEL", "debug");
        
        let config = ServerConfig::default().merge_from_env();
        
        assert_eq!(config.host, "127.0.0.1");
        assert_eq!(config.port, 3000);
        assert_eq!(config.metrics_interval, 500);
        assert_eq!(config.log_level, "debug");
        
        // Clean up
        env::remove_var("SOUL_SERVER_HOST");
        env::remove_var("SOUL_SERVER_PORT");
        env::remove_var("SOUL_SERVER_METRICS_INTERVAL");
        env::remove_var("SOUL_SERVER_LOG_LEVEL");
    }

    #[test]
    fn test_merge_from_cli() {
        let cli_args = CliArgs {
            host: Some("localhost".to_string()),
            port: Some(9000),
            interval: Some(2000),
            log_level: Some("trace".to_string()),
            static_dir: Some(PathBuf::from("/custom/static")),
            enable_cors: Some(false),
            config: None,
        };
        
        let config = ServerConfig::default().merge_from_cli(cli_args);
        
        assert_eq!(config.host, "localhost");
        assert_eq!(config.port, 9000);
        assert_eq!(config.metrics_interval, 2000);
        assert_eq!(config.log_level, "trace");
        assert_eq!(config.static_dir, PathBuf::from("/custom/static"));
        assert_eq!(config.enable_cors, false);
    }

    #[test]
    fn test_config_priority() {
        // Test that CLI args override env vars
        env::set_var("SOUL_SERVER_PORT", "3000");
        
        let cli_args = CliArgs {
            host: None,
            port: Some(9000),
            interval: None,
            log_level: None,
            static_dir: None,
            enable_cors: None,
            config: None,
        };
        
        let config = ServerConfig::default()
            .merge_from_env()
            .merge_from_cli(cli_args);
        
        // CLI arg should override env var
        assert_eq!(config.port, 9000);
        
        // Clean up
        env::remove_var("SOUL_SERVER_PORT");
    }
}
