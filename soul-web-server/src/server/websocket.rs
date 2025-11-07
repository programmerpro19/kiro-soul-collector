// WebSocket connection handling

use axum::{
    extract::{ws::{WebSocket, WebSocketUpgrade, Message}, State},
    response::IntoResponse,
};
use futures::{sink::SinkExt, stream::StreamExt};
use tokio::sync::mpsc;
use uuid::Uuid;

use crate::server::handlers::AppState;

/// WebSocket upgrade handler
pub async fn websocket_handler(
    ws: WebSocketUpgrade,
    State(state): State<AppState>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_socket(socket, state))
}

/// Handle individual WebSocket connection
async fn handle_socket(socket: WebSocket, state: AppState) {
    let client_id = Uuid::new_v4();
    tracing::info!("WebSocket connection established: client_id={}", client_id);
    
    let (mut sender, mut receiver) = socket.split();
    
    // Create a channel for this client
    let (tx, mut rx) = mpsc::unbounded_channel();
    
    // Add client to broadcaster
    state.broadcaster.add_client(client_id, tx).await;
    
    // Send initial metrics immediately
    tracing::debug!("Sending initial metrics to client {}", client_id);
    let metrics = state.collector.get_current().await;
    let message = serde_json::json!({
        "type": "metrics",
        "data": metrics,
        "timestamp": std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_millis() as u64,
    });
    
    match serde_json::to_string(&message) {
        Ok(json) => {
            if let Err(e) = sender.send(Message::Text(json)).await {
                tracing::error!(
                    "Failed to send initial metrics to client {}: {}",
                    client_id,
                    e
                );
            } else {
                tracing::trace!("Initial metrics sent successfully to client {}", client_id);
            }
        }
        Err(e) => {
            tracing::error!(
                "Failed to serialize initial metrics for client {}: {}",
                client_id,
                e
            );
        }
    }
    
    // Spawn task to send messages from broadcaster to client
    let send_client_id = client_id;
    let mut send_task = tokio::spawn(async move {
        let mut message_count = 0;
        while let Some(msg) = rx.recv().await {
            message_count += 1;
            if let Err(e) = sender.send(msg).await {
                tracing::warn!(
                    "Failed to send message {} to client {}: {}",
                    message_count,
                    send_client_id,
                    e
                );
                break;
            }
            tracing::trace!(
                "Sent message {} to client {}",
                message_count,
                send_client_id
            );
        }
        tracing::debug!(
            "Send task completed for client {} after {} messages",
            send_client_id,
            message_count
        );
    });
    
    // Handle incoming messages from client (ping/pong)
    let recv_client_id = client_id;
    let mut recv_task = tokio::spawn(async move {
        let mut message_count = 0;
        while let Some(result) = receiver.next().await {
            match result {
                Ok(msg) => {
                    message_count += 1;
                    match msg {
                        Message::Ping(data) => {
                            tracing::debug!(
                                "Received ping from client {} (message {})",
                                recv_client_id,
                                message_count
                            );
                            tracing::trace!("Ping data: {:?}", data);
                        }
                        Message::Pong(data) => {
                            tracing::trace!(
                                "Received pong from client {} (message {}): {:?}",
                                recv_client_id,
                                message_count,
                                data
                            );
                        }
                        Message::Close(frame) => {
                            tracing::info!(
                                "Client {} requested close (message {}): {:?}",
                                recv_client_id,
                                message_count,
                                frame
                            );
                            break;
                        }
                        Message::Text(text) => {
                            tracing::trace!(
                                "Received text message from client {} (message {}): {}",
                                recv_client_id,
                                message_count,
                                text
                            );
                        }
                        Message::Binary(data) => {
                            tracing::trace!(
                                "Received binary message from client {} (message {}): {} bytes",
                                recv_client_id,
                                message_count,
                                data.len()
                            );
                        }
                    }
                }
                Err(e) => {
                    tracing::error!(
                        "Error receiving message from client {} (message {}): {}",
                        recv_client_id,
                        message_count,
                        e
                    );
                    break;
                }
            }
        }
        tracing::debug!(
            "Receive task completed for client {} after {} messages",
            recv_client_id,
            message_count
        );
    });
    
    // Wait for either task to complete
    tokio::select! {
        _ = (&mut send_task) => {
            tracing::debug!("Send task completed first for client {}", client_id);
            recv_task.abort();
        }
        _ = (&mut recv_task) => {
            tracing::debug!("Receive task completed first for client {}", client_id);
            send_task.abort();
        }
    }
    
    // Remove client from broadcaster
    state.broadcaster.remove_client(&client_id).await;
    tracing::info!("WebSocket connection closed: client_id={}", client_id);
}
