# Multi-stage Dockerfile for Soul Collector Web Server
# Builds both the Rust backend server and React frontend

# Stage 1: Build Frontend
FROM node:20.19.0-alpine AS frontend-builder

# Install build dependencies
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    git

# Set working directory
WORKDIR /app

# Copy package files for caching
COPY soul-collector-web/package*.json ./soul-collector-web/
COPY soul-collector-web/ui/package*.json ./soul-collector-web/ui/

# Install dependencies
WORKDIR /app/soul-collector-web
RUN npm ci
RUN npm ci --prefix ui

# Copy WASM files (pre-built)
COPY soul-collector-web/ui/public/wasm ./ui/public/wasm

# Copy source code
COPY soul-collector-web/ui/src ./ui/src
COPY soul-collector-web/ui/public ./ui/public
COPY soul-collector-web/ui/index.html ./ui/
COPY soul-collector-web/ui/vite.config.ts ./ui/
COPY soul-collector-web/ui/tsconfig*.json ./ui/
COPY soul-collector-web/ui/.prettierrc ./ui/
COPY soul-collector-web/ui/.prettierignore ./ui/

# Build frontend
WORKDIR /app/soul-collector-web/ui
RUN npm run build

# Stage 2: Build Rust Backend
FROM rust:1.75.0 AS backend-builder

# Install system dependencies
RUN apt-get update && apt-get install -y \
    pkg-config \
    libssl-dev \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy workspace Cargo.toml first
COPY Cargo.toml Cargo.lock ./

# Copy soul-core-cli (dependency for soul-web-server)
COPY soul-core-cli ./soul-core-cli

# Copy soul-web-server
COPY soul-web-server ./soul-web-server

# Build dependencies first (cached layer)
WORKDIR /app/soul-web-server
RUN mkdir -p src && echo "fn main() {}" > src/main.rs
RUN cargo build --release
RUN rm -rf src

# Copy actual source code
COPY soul-web-server/src ./src

# Build the server binary
RUN cargo build --release

# Stage 3: Production Runtime
FROM debian:bookworm-slim AS production

# Install runtime dependencies
RUN apt-get update && apt-get install -y \
    ca-certificates \
    libssl3 \
    tini \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN useradd -r -s /bin/false -u 1001 soul-collector

# Create necessary directories
RUN mkdir -p /opt/soul-web-server/static \
    && mkdir -p /var/log/soul-collector \
    && chown -R soul-collector:soul-collector /opt/soul-web-server \
    && chown -R soul-collector:soul-collector /var/log/soul-collector

# Set working directory
WORKDIR /opt/soul-web-server

# Copy binary from builder
COPY --from=backend-builder /app/soul-web-server/target/release/soul-web-server /usr/local/bin/

# Copy frontend build from frontend-builder
COPY --from=frontend-builder /app/soul-collector-web/ui/dist ./static

# Set ownership
RUN chown -R soul-collector:soul-collector /opt/soul-web-server

# Switch to non-root user
USER soul-collector

# Expose port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:8080/api/health || exit 1

# Use tini as init system
ENTRYPOINT ["/usr/bin/tini", "--"]

# Default command
CMD ["/usr/local/bin/soul-web-server", "--host", "0.0.0.0", "--port", "8080"]

# Build metadata
LABEL maintainer="Soul Collector Team"
LABEL version="0.1.0"
LABEL description="Soul Collector Web Server - Native Rust backend with real-time system metrics"
LABEL org.opencontainers.image.source="https://github.com/your-org/soul-collector"
LABEL org.opencontainers.image.documentation="https://github.com/your-org/soul-collector/blob/main/soul-web-server/README.md"
LABEL org.opencontainers.image.licenses="MIT"
