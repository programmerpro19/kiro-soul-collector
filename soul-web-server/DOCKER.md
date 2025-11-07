# Docker Deployment Guide

Quick reference guide for deploying Soul Web Server with Docker.

## Quick Start

```bash
# Build and run with one command
make deploy

# Or manually:
docker build -f soul-web-server/Dockerfile -t soul-web-server:latest .
docker run -d --name soul-web-server -p 8080:8080 soul-web-server:latest
```

Access at: `http://localhost:8080/full-soul`

## Docker Commands

### Build

```bash
# Build image
docker build -f soul-web-server/Dockerfile -t soul-web-server:latest .

# Build with no cache
docker build --no-cache -f soul-web-server/Dockerfile -t soul-web-server:latest .

# Build for specific platform
docker build --platform linux/amd64 -f soul-web-server/Dockerfile -t soul-web-server:latest .
```

### Run

```bash
# Basic run
docker run -d --name soul-web-server -p 8080:8080 soul-web-server:latest

# Run with custom port
docker run -d --name soul-web-server -p 3000:3000 \
  -e SOUL_SERVER_PORT=3000 \
  soul-web-server:latest

# Run with debug logging
docker run -d --name soul-web-server -p 8080:8080 \
  -e SOUL_SERVER_LOG_LEVEL=debug \
  -e RUST_LOG=debug \
  soul-web-server:latest

# Run with mounted config
docker run -d --name soul-web-server -p 8080:8080 \
  -v $(pwd)/server.toml:/etc/soul-collector/server.toml:ro \
  soul-web-server:latest

# Run with resource limits
docker run -d --name soul-web-server -p 8080:8080 \
  --memory="512m" \
  --cpus="1.0" \
  soul-web-server:latest
```

### Manage

```bash
# View logs
docker logs -f soul-web-server

# Check status
docker ps | grep soul-web-server

# Stop container
docker stop soul-web-server

# Start container
docker start soul-web-server

# Restart container
docker restart soul-web-server

# Remove container
docker rm -f soul-web-server

# Remove image
docker rmi soul-web-server:latest
```

## Docker Compose

### Production

```bash
# Start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down

# Rebuild and restart
docker-compose up -d --build
```

### Development

```bash
# Start with dev config
docker-compose -f docker-compose.dev.yml up -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Stop
docker-compose -f docker-compose.dev.yml down
```

## Environment Variables

| Variable                       | Default   | Description              |
| ------------------------------ | --------- | ------------------------ |
| `SOUL_SERVER_HOST`             | `0.0.0.0` | Host to bind to          |
| `SOUL_SERVER_PORT`             | `8080`    | Port to listen on        |
| `SOUL_SERVER_METRICS_INTERVAL` | `1000`    | Collection interval (ms) |
| `SOUL_SERVER_LOG_LEVEL`        | `info`    | Log level                |
| `SOUL_SERVER_ENABLE_CORS`      | `true`    | Enable CORS              |
| `RUST_LOG`                     | `info`    | Rust logging level       |
| `RUST_BACKTRACE`               | `0`       | Enable backtraces        |

## Volumes

```bash
# Persist logs
docker run -d --name soul-web-server -p 8080:8080 \
  -v soul-logs:/var/log/soul-collector \
  soul-web-server:latest

# Mount custom config
docker run -d --name soul-web-server -p 8080:8080 \
  -v $(pwd)/server.toml:/etc/soul-collector/server.toml:ro \
  soul-web-server:latest
```

## Networking

### Bridge Network (Default)

```bash
docker run -d --name soul-web-server -p 8080:8080 soul-web-server:latest
```

### Custom Network

```bash
# Create network
docker network create soul-network

# Run on custom network
docker run -d --name soul-web-server \
  --network soul-network \
  -p 8080:8080 \
  soul-web-server:latest
```

### Host Network (Linux only)

```bash
docker run -d --name soul-web-server \
  --network host \
  soul-web-server:latest
```

## Health Checks

```bash
# Check health status
docker inspect --format='{{.State.Health.Status}}' soul-web-server

# View health check logs
docker inspect --format='{{json .State.Health}}' soul-web-server | jq

# Manual health check
curl http://localhost:8080/api/health
```

## Troubleshooting

### Container won't start

```bash
# Check logs
docker logs soul-web-server

# Inspect container
docker inspect soul-web-server

# Check if port is in use
lsof -i :8080
```

### Build fails

```bash
# Clean build cache
docker builder prune -a

# Build with no cache
docker build --no-cache -f soul-web-server/Dockerfile -t soul-web-server:latest .
```

### Performance issues

```bash
# Check resource usage
docker stats soul-web-server

# Increase limits
docker update --memory="1g" --cpus="2.0" soul-web-server
```

## Makefile Commands

```bash
# Build and run
make deploy

# Docker operations
make docker-build
make docker-run
make docker-stop
make docker-logs

# Docker Compose
make compose-up
make compose-down
make compose-logs

# Development
make compose-dev
make compose-dev-logs
```

## Multi-Platform Builds

```bash
# Setup buildx
docker buildx create --name multiarch --use

# Build for multiple platforms
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -f soul-web-server/Dockerfile \
  -t soul-web-server:latest \
  --push \
  .
```

## Registry

### Docker Hub

```bash
# Tag
docker tag soul-web-server:latest yourusername/soul-web-server:latest

# Login
docker login

# Push
docker push yourusername/soul-web-server:latest
```

### Private Registry

```bash
# Tag
docker tag soul-web-server:latest registry.example.com/soul-web-server:latest

# Login
docker login registry.example.com

# Push
docker push registry.example.com/soul-web-server:latest
```

## Complete Documentation

For comprehensive deployment documentation including:

- Production configurations
- Security best practices
- Kubernetes deployment
- Monitoring and maintenance
- Advanced networking

See [DEPLOYMENT.md](DEPLOYMENT.md)

## Quick Links

- [README.md](README.md) - General usage and API reference
- [BUILD.md](BUILD.md) - Build instructions
- [CONFIG.md](CONFIG.md) - Configuration options
- [DEPLOYMENT.md](DEPLOYMENT.md) - Complete deployment guide
