# Multi-stage Dockerfile for Soul Collector Web Interface
# Builds WASM and React components in a containerized environment

# Stage 1: Build WASM
FROM rust:1.70-slim as wasm-builder

# Install required packages
RUN apt-get update && apt-get install -y \
    curl \
    pkg-config \
    && rm -rf /var/lib/apt/lists/*

# Install wasm-pack
RUN curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh

# Add WASM target
RUN rustup target add wasm32-unknown-unknown

# Set working directory
WORKDIR /app

# Copy CLI project
COPY soul-core-cli/ ./soul-core-cli/

# Build WASM
WORKDIR /app/soul-core-cli
RUN wasm-pack build --target web --out-dir pkg --features wasm --release

# Stage 2: Build web interface
FROM node:18-alpine as web-builder

# Set working directory
WORKDIR /app

# Copy web project
COPY soul-collector-web/ ./soul-collector-web/

# Copy WASM build from previous stage
COPY --from=wasm-builder /app/soul-core-cli/pkg ./soul-core-cli/pkg

# Install dependencies and build
WORKDIR /app/soul-collector-web
RUN npm ci --only=production
RUN npm run build:production

# Stage 3: Production server
FROM nginx:alpine

# Copy custom nginx configuration
COPY soul-collector-web/deploy/docker/nginx.conf /etc/nginx/nginx.conf

# Copy built application
COPY --from=web-builder /app/soul-collector-web/dist /usr/share/nginx/html

# Add health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

# Expose port
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]