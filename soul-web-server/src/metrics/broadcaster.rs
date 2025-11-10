// WebSocket broadcaster implementation
// Manages WebSocket connections and broadcasts metrics to all connected clients

use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;
use uuid::Uuid;
use axum::extract::ws::Message;
use tokio::sync::mpsc;
use serde::{Deserialize, Serialize};

use soul_core::metrics::SystemMetrics;
use crate::error::{Result, ServerError};

/// WebSocket sender channel for sending messages to a client
/// Uses an unbounded channel to avoid blocking the broadcaster
pub type WebSocketSender = mpsc::UnboundedSender<Message>;

/// Connection metadata for WebSocket messages
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionMetadata {
    pub server_version: String,
    pub data_freshness_ms: u64,
    pub collection_time_ms: f64,
}

/// Message types for WebSocket communication
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum WebSocketMessage {
    /// System metrics update
    Metrics {
        data: SystemMetrics,
        timestamp: u64,
        connection_metadata: ConnectionMetadata,
    },
    /// Error message
    Error {
        message: String,
        code: String,
    },
    /// Ping message for keep-alive
    Ping {
        timestamp: u64,
    },
    /// Pong response
    Pong {
        timestamp: u64,
    },
}

impl WebSocketMessage {
    /// Create a metrics message
    pub fn metrics(data: SystemMetrics) -> Self {
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64;
        
        // Calculate data freshness (time since metrics were collected)
        let data_age = timestamp.saturating_sub(data.timestamp);
        
        let connection_metadata = ConnectionMetadata {
            server_version: env!("CARGO_PKG_VERSION").to_string(),
            data_freshness_ms: data_age,
            collection_time_ms: data.metadata.collection_time_ms,
        };
        
        Self::Metrics { 
            data, 
            timestamp,
            connection_metadata,
        }
    }

    /// Create an error message
    pub fn error(message: impl Into<String>, code: impl Into<String>) -> Self {
        Self::Error {
            message: message.into(),
            code: code.into(),
        }
    }

    /// Create a ping message
    pub fn ping() -> Self {
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64;
        
        Self::Ping { timestamp }
    }

    /// Create a pong message
    pub fn pong() -> Self {
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64;
        
        Self::Pong { timestamp }
    }

    /// Convert to JSON text message
    pub fn to_text_message(&self) -> Result<Message> {
        let json = serde_json::to_string(self)?;
        Ok(Message::Text(json))
    }
}

/// Manages WebSocket connections and broadcasts metrics
/// 
/// The broadcaster maintains a registry of all connected WebSocket clients
/// and provides methods to broadcast metrics updates to all clients simultaneously.
/// It uses unbounded channels to avoid blocking when sending to slow clients.
pub struct MetricsBroadcaster {
    /// Map of client IDs to their WebSocket sender channels
    clients: Arc<RwLock<HashMap<Uuid, WebSocketSender>>>,
}

impl MetricsBroadcaster {
    /// Create a new broadcaster
    /// 
    /// # Example
    /// ```no_run
    /// use soul_web_server::metrics::MetricsBroadcaster;
    /// 
    /// let broadcaster = MetricsBroadcaster::new();
    /// ```
    pub fn new() -> Self {
        Self {
            clients: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    /// Add a new client connection
    /// 
    /// Registers a new WebSocket client with the broadcaster. The client will
    /// receive all future metric broadcasts.
    /// 
    /// # Arguments
    /// * `id` - Unique identifier for the client
    /// * `sender` - Channel sender for sending messages to the client
    /// 
    /// # Example
    /// ```no_run
    /// use uuid::Uuid;
    /// use tokio::sync::mpsc;
    /// use soul_web_server::metrics::MetricsBroadcaster;
    /// 
    /// # async fn example() {
    /// let broadcaster = MetricsBroadcaster::new();
    /// let (tx, rx) = mpsc::unbounded_channel();
    /// let client_id = Uuid::new_v4();
    /// 
    /// broadcaster.add_client(client_id, tx).await;
    /// # }
    /// ```
    pub async fn add_client(&self, id: Uuid, sender: WebSocketSender) {
        self.clients.write().await.insert(id, sender);
        let client_count = self.clients.read().await.len();
        tracing::info!(
            "Client {} connected (total clients: {})",
            id,
            client_count
        );
    }

    /// Remove a client connection
    /// 
    /// Unregisters a WebSocket client from the broadcaster. The client will
    /// no longer receive metric broadcasts.
    /// 
    /// # Arguments
    /// * `id` - Unique identifier of the client to remove
    /// 
    /// # Example
    /// ```no_run
    /// use uuid::Uuid;
    /// use soul_web_server::metrics::MetricsBroadcaster;
    /// 
    /// # async fn example() {
    /// let broadcaster = MetricsBroadcaster::new();
    /// let client_id = Uuid::new_v4();
    /// 
    /// broadcaster.remove_client(&client_id).await;
    /// # }
    /// ```
    pub async fn remove_client(&self, id: &Uuid) {
        self.clients.write().await.remove(id);
        let client_count = self.clients.read().await.len();
        tracing::info!(
            "Client {} disconnected (remaining clients: {})",
            id,
            client_count
        );
    }

    /// Broadcast metrics to all connected clients
    /// 
    /// Sends the provided metrics to all registered WebSocket clients.
    /// If a client's channel is closed (client disconnected), it will be
    /// automatically removed from the registry.
    /// 
    /// # Arguments
    /// * `metrics` - System metrics to broadcast
    /// 
    /// # Returns
    /// The number of clients that successfully received the broadcast
    /// 
    /// # Example
    /// ```no_run
    /// use soul_web_server::metrics::{MetricsBroadcaster, MetricsCollector};
    /// use std::time::Duration;
    /// 
    /// # async fn example() {
    /// let broadcaster = MetricsBroadcaster::new();
    /// let collector = MetricsCollector::new(Duration::from_secs(1));
    /// collector.start().await.expect("Failed to start collector");
    /// 
    /// let metrics = collector.get_current().await;
    /// let sent_count = broadcaster.broadcast(&metrics).await;
    /// println!("Broadcast to {} clients", sent_count);
    /// # }
    /// ```
    pub async fn broadcast(&self, metrics: &SystemMetrics) -> usize {
        let message = WebSocketMessage::metrics(metrics.clone());
        
        // Convert to text message once for all clients
        let text_message = match message.to_text_message() {
            Ok(msg) => msg,
            Err(e) => {
                tracing::error!("Failed to serialize metrics for broadcast: {}", e);
                return 0;
            }
        };

        // Get read lock to access clients
        let clients = self.clients.read().await;
        let client_count = clients.len();
        
        if client_count == 0 {
            tracing::debug!("No clients connected, skipping broadcast");
            return 0;
        }

        // Track clients that need to be removed (disconnected)
        let mut disconnected_clients = Vec::new();
        let mut successful_sends = 0;

        // Broadcast to all clients
        for (client_id, sender) in clients.iter() {
            match sender.send(text_message.clone()) {
                Ok(_) => {
                    successful_sends += 1;
                }
                Err(e) => {
                    tracing::warn!(
                        "Failed to send to client {}: {} (client likely disconnected)",
                        client_id,
                        e
                    );
                    disconnected_clients.push(*client_id);
                }
            }
        }

        // Release read lock before acquiring write lock
        drop(clients);

        // Remove disconnected clients
        if !disconnected_clients.is_empty() {
            let mut clients = self.clients.write().await;
            for client_id in disconnected_clients {
                clients.remove(&client_id);
                tracing::info!("Removed disconnected client {}", client_id);
            }
        }

        tracing::debug!(
            "Broadcast metrics to {}/{} clients",
            successful_sends,
            client_count
        );

        successful_sends
    }

    /// Broadcast an error message to all connected clients
    /// 
    /// # Arguments
    /// * `message` - Error message text
    /// * `code` - Error code identifier
    pub async fn broadcast_error(&self, message: impl Into<String>, code: impl Into<String>) {
        let error_msg = WebSocketMessage::error(message, code);
        
        let text_message = match error_msg.to_text_message() {
            Ok(msg) => msg,
            Err(e) => {
                tracing::error!("Failed to serialize error message: {}", e);
                return;
            }
        };

        let clients = self.clients.read().await;
        for (client_id, sender) in clients.iter() {
            if let Err(e) = sender.send(text_message.clone()) {
                tracing::warn!("Failed to send error to client {}: {}", client_id, e);
            }
        }
    }

    /// Send a message to a specific client
    /// 
    /// # Arguments
    /// * `client_id` - ID of the client to send to
    /// * `message` - Message to send
    /// 
    /// # Returns
    /// Ok if the message was sent successfully, Err if the client is not found
    /// or the send failed
    pub async fn send_to_client(&self, client_id: &Uuid, message: WebSocketMessage) -> Result<()> {
        let text_message = message.to_text_message()?;
        
        let clients = self.clients.read().await;
        
        if let Some(sender) = clients.get(client_id) {
            sender
                .send(text_message)
                .map_err(|e| ServerError::websocket(format!("Failed to send to client: {}", e)))?;
            Ok(())
        } else {
            Err(ServerError::websocket(format!(
                "Client {} not found",
                client_id
            )))
        }
    }

    /// Get the number of connected clients
    /// 
    /// # Example
    /// ```no_run
    /// use soul_web_server::metrics::MetricsBroadcaster;
    /// 
    /// # async fn example() {
    /// let broadcaster = MetricsBroadcaster::new();
    /// let count = broadcaster.client_count().await;
    /// println!("Connected clients: {}", count);
    /// # }
    /// ```
    pub async fn client_count(&self) -> usize {
        self.clients.read().await.len()
    }

    /// Check if a specific client is connected
    pub async fn has_client(&self, client_id: &Uuid) -> bool {
        self.clients.read().await.contains_key(client_id)
    }

    /// Get a list of all connected client IDs
    pub async fn get_client_ids(&self) -> Vec<Uuid> {
        self.clients.read().await.keys().copied().collect()
    }
}

impl Default for MetricsBroadcaster {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tokio::sync::mpsc;

    #[tokio::test]
    async fn test_broadcaster_creation() {
        let broadcaster = MetricsBroadcaster::new();
        assert_eq!(broadcaster.client_count().await, 0);
    }

    #[tokio::test]
    async fn test_add_remove_client() {
        let broadcaster = MetricsBroadcaster::new();
        let (tx, _rx) = mpsc::unbounded_channel();
        let client_id = Uuid::new_v4();

        // Add client
        broadcaster.add_client(client_id, tx).await;
        assert_eq!(broadcaster.client_count().await, 1);
        assert!(broadcaster.has_client(&client_id).await);

        // Remove client
        broadcaster.remove_client(&client_id).await;
        assert_eq!(broadcaster.client_count().await, 0);
        assert!(!broadcaster.has_client(&client_id).await);
    }

    #[tokio::test]
    async fn test_multiple_clients() {
        let broadcaster = MetricsBroadcaster::new();
        let mut clients = Vec::new();

        // Add multiple clients
        for _ in 0..5 {
            let (tx, _rx) = mpsc::unbounded_channel();
            let client_id = Uuid::new_v4();
            broadcaster.add_client(client_id, tx).await;
            clients.push(client_id);
        }

        assert_eq!(broadcaster.client_count().await, 5);

        // Remove all clients
        for client_id in clients {
            broadcaster.remove_client(&client_id).await;
        }

        assert_eq!(broadcaster.client_count().await, 0);
    }

    #[tokio::test]
    async fn test_get_client_ids() {
        let broadcaster = MetricsBroadcaster::new();
        let (tx1, _rx1) = mpsc::unbounded_channel();
        let (tx2, _rx2) = mpsc::unbounded_channel();
        
        let client_id1 = Uuid::new_v4();
        let client_id2 = Uuid::new_v4();

        broadcaster.add_client(client_id1, tx1).await;
        broadcaster.add_client(client_id2, tx2).await;

        let ids = broadcaster.get_client_ids().await;
        assert_eq!(ids.len(), 2);
        assert!(ids.contains(&client_id1));
        assert!(ids.contains(&client_id2));
    }

    #[tokio::test]
    async fn test_websocket_message_serialization() {
        // Test metrics message
        let metrics = SystemMetrics {
            timestamp: 1234567890,
            metadata: soul_core::metrics::MetricsMetadata {
                collection_time_ms: 10.5,
                metrics_count: 5,
                library_version: "0.1.0".to_string(),
                platform: "test".to_string(),
                collection_interval_ms: Some(1000),
                server_version: Some("0.1.0".to_string()),
                data_freshness_ms: Some(0),
            },
            cpu_usage: vec![25.5, 30.2],
            memory: soul_core::metrics::MemoryMetrics {
                total: 16_000_000_000,
                used: 8_000_000_000,
                available: 8_000_000_000,
                free: 8_000_000_000,
                swap_total: 0,
                swap_used: 0,
                swap_free: 0,
                usage_percentage: 50.0,
            },
            disk: vec![],
            network: vec![],
            gpu: None,
            system_info: soul_core::metrics::SystemInfo {
                os_name: "Test OS".to_string(),
                os_version: "1.0".to_string(),
                kernel_version: "1.0.0".to_string(),
                hostname: "test-host".to_string(),
                uptime: 3600,
                boot_time: 1234567890,
                cpu_count: 4,
                cpu_arch: "x86_64".to_string(),
                process_count: 100,
                load_average: None,
                temperature: None,
                battery_level: None,
            },
            processes: Some(Vec::new()),
        };

        let msg = WebSocketMessage::metrics(metrics);
        let result = msg.to_text_message();
        assert!(result.is_ok());

        // Test error message
        let error_msg = WebSocketMessage::error("Test error", "TEST_ERROR");
        let result = error_msg.to_text_message();
        assert!(result.is_ok());

        // Test ping message
        let ping_msg = WebSocketMessage::ping();
        let result = ping_msg.to_text_message();
        assert!(result.is_ok());

        // Test pong message
        let pong_msg = WebSocketMessage::pong();
        let result = pong_msg.to_text_message();
        assert!(result.is_ok());
    }
}
