# Multi-stage Dockerfile for Frankenstein Soul Collector
# Builds both CLI and web components with specific version pinning

# Stage 1: Rust CLI Build Environment  
FROM rust:1.75.0 AS rust-builder

# Install system dependencies for cross-compilation and WASM
RUN apt-get update && apt-get install -y \
    pkg-config \
    libssl-dev \
    curl \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Install wasm-pack with specific version
RUN curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh -s -- --version 0.12.1

# Set working directory for CLI project
WORKDIR /app/soul-core-cli

# Copy dependency files first for better caching
COPY soul-core-cli/Cargo.toml soul-core-cli/Cargo.lock ./
COPY soul-core-cli/rust-toolchain.toml ./
COPY soul-core-cli/wasm-pack.toml ./

# Copy .cargo directory if it exists
COPY soul-core-cli/.cargo ./.cargo

# Create a dummy main.rs to build dependencies
RUN mkdir src && echo "fn main() {}" > src/main.rs && echo "" > src/lib.rs

# Build dependencies first (this layer will be cached)
RUN cargo build --release --bin soul-collector
RUN rm -rf src

# Copy actual source code
COPY soul-core-cli/src ./src

# Build CLI binary for release
RUN cargo build --release --bin soul-collector

# Build WASM module for web integration
RUN wasm-pack build --target web --out-dir pkg --features wasm

# Stage 2: Node.js Web Build Environment
FROM node:20.19.0-alpine AS web-builder

# Install build dependencies
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    git

# Set working directory
WORKDIR /app/soul-collector-web

# Copy package files first for better caching
COPY soul-collector-web/package*.json ./
COPY soul-collector-web/wasm-bridge/package*.json ./wasm-bridge/
COPY soul-collector-web/ui/package*.json ./ui/

# Install dependencies (including dev dependencies needed for building)
RUN npm ci
RUN npm ci --workspace=wasm-bridge
RUN npm ci --workspace=ui

# Copy WASM build from rust-builder stage
COPY --from=rust-builder /app/soul-core-cli/pkg ./wasm-bridge/pkg

# Copy source code and configuration files
COPY soul-collector-web/wasm-bridge/src ./wasm-bridge/src
COPY soul-collector-web/wasm-bridge/tsconfig.json ./wasm-bridge/
COPY soul-collector-web/wasm-bridge/scripts ./wasm-bridge/scripts
COPY soul-collector-web/wasm-bridge/vitest.config.ts ./wasm-bridge/
COPY soul-collector-web/ui/src ./ui/src
COPY soul-collector-web/ui/public ./ui/public
COPY soul-collector-web/ui/index.html ./ui/
COPY soul-collector-web/ui/vite.config.ts ./ui/
COPY soul-collector-web/ui/tsconfig*.json ./ui/

# Build web components (WASM already copied from rust-builder stage)
# Go back to the workspace root to run the build commands
WORKDIR /app/soul-collector-web

# Build TypeScript bridge first
RUN npm run build:ts --workspace=wasm-bridge

# Build UI from the UI directory
WORKDIR /app/soul-collector-web/ui
RUN npx tsc --noEmit
RUN npx vite build

# Stage 3: Production Runtime
FROM node:20.19.0-alpine AS production

# Install runtime dependencies
RUN apk add --no-cache \
    ca-certificates \
    tini

# Create non-root user
RUN addgroup -g 1001 -S soulcollector && \
    adduser -S soulcollector -u 1001

# Set working directory
WORKDIR /app

# Copy CLI binary
COPY --from=rust-builder /app/soul-core-cli/target/release/soul-collector /usr/local/bin/

# Copy web build artifacts
COPY --from=web-builder /app/soul-collector-web/wasm-bridge/dist ./web/wasm-bridge/
COPY --from=web-builder /app/soul-collector-web/ui/dist ./web/ui/
COPY --from=web-builder /app/soul-collector-web/wasm-bridge/pkg ./web/wasm-bridge/pkg/

# Copy production package.json for web serving
COPY --from=web-builder /app/soul-collector-web/package.json ./web/

# Set ownership
RUN chown -R soulcollector:soulcollector /app

# Switch to non-root user
USER soulcollector

# Expose ports
EXPOSE 3000 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD /usr/local/bin/soul-collector --version || exit 1

# Use tini as init system
ENTRYPOINT ["/sbin/tini", "--"]

# Default command (can be overridden)
CMD ["/usr/local/bin/soul-collector", "monitor", "--interval", "5s", "--format", "json"]

# Build metadata
LABEL maintainer="Soul Collector Team <team@soulcollector.dev>"
LABEL version="0.1.0"
LABEL description="Frankenstein Soul Collector: High-performance system monitoring with CLI and web interface"
LABEL org.opencontainers.image.source="https://github.com/your-org/frankenstein-soul-collector"
LABEL org.opencontainers.image.documentation="https://github.com/your-org/frankenstein-soul-collector/blob/main/README.md"
LABEL org.opencontainers.image.licenses="MIT"