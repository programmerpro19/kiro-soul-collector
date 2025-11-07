# Deployment Quick Start

Choose your deployment method and follow the corresponding guide.

## 🚀 Deployment Options

### 1. Systemd Service (Linux) - Recommended for Production

**Best for**: Linux servers, VPS, dedicated machines

**Quick Start**:

```bash
# Install and enable service
sudo cp soul-web-server.service /etc/systemd/system/
sudo systemctl enable soul-web-server
sudo systemctl start soul-web-server
```

**Full Guide**: See [DEPLOYMENT.md](DEPLOYMENT.md#systemd-service-linux)

**Pros**:

- Native performance
- System integration
- Auto-start on boot
- Easy log management with journalctl

---

### 2. Docker - Recommended for Containers

**Best for**: Containerized environments, cloud platforms, easy deployment

**Quick Start**:

```bash
# Using Docker
docker build -f Dockerfile -t soul-web-server:latest ..
docker run -d --name soul-web-server -p 8080:8080 soul-web-server:latest

# Or using Docker Compose
docker-compose up -d
```

**Full Guide**: See [DOCKER.md](DOCKER.md) or [DEPLOYMENT.md](DEPLOYMENT.md#docker-deployment)

**Pros**:

- Isolated environment
- Easy updates
- Portable across platforms
- Consistent deployment

---

### 3. Direct Binary - Recommended for Development

**Best for**: Local development, testing, quick setup

**Quick Start**:

```bash
# Build and run
cargo build --release
./target/release/soul-web-server
```

**Full Guide**: See [BUILD.md](BUILD.md)

**Pros**:

- Fastest startup
- No overhead
- Easy debugging
- Simple configuration

---

## 📋 Comparison Table

| Feature          | Systemd | Docker | Direct Binary |
| ---------------- | ------- | ------ | ------------- |
| Production Ready | ✅      | ✅     | ⚠️            |
| Auto-restart     | ✅      | ✅     | ❌            |
| Resource Limits  | ✅      | ✅     | ❌            |
| Easy Updates     | ⚠️      | ✅     | ⚠️            |
| Isolation        | ❌      | ✅     | ❌            |
| Performance      | ✅      | ⚠️     | ✅            |
| Setup Complexity | Medium  | Low    | Low           |
| Platform Support | Linux   | All    | All           |

---

## 🎯 Recommended Setup by Use Case

### Production Server (Linux)

```bash
# Use systemd for best integration
sudo systemctl enable soul-web-server
sudo systemctl start soul-web-server
```

See: [DEPLOYMENT.md - Systemd](DEPLOYMENT.md#systemd-service-linux)

### Cloud/Container Platform

```bash
# Use Docker for portability
docker-compose up -d
```

See: [DOCKER.md](DOCKER.md)

### Development/Testing

```bash
# Use direct binary for speed
cargo run --release
```

See: [BUILD.md](BUILD.md)

### Multi-Server Deployment

```bash
# Use Kubernetes or Docker Swarm
kubectl apply -f deployment.yaml
```

See: [DEPLOYMENT.md - Kubernetes](DEPLOYMENT.md#kubernetes-deployment)

---

## 🔧 Configuration

All deployment methods support the same configuration options:

**Via Environment Variables**:

```bash
SOUL_SERVER_PORT=8080
SOUL_SERVER_LOG_LEVEL=info
SOUL_SERVER_METRICS_INTERVAL=1000
```

**Via Config File** (`~/.soul-collector/server.toml`):

```toml
host = "0.0.0.0"
port = 8080
metrics_interval = 1000
log_level = "info"
```

**Via Command Line**:

```bash
soul-web-server --port 8080 --log-level info --interval 1000
```

See [CONFIG.md](CONFIG.md) for all options.

---

## 🔍 Verification

After deployment, verify the server is running:

```bash
# Check health
curl http://localhost:8080/api/health

# Check metrics
curl http://localhost:8080/api/metrics

# Open in browser
open http://localhost:8080/full-soul
```

---

## 📚 Complete Documentation

- **[README.md](README.md)** - Overview, features, API reference
- **[BUILD.md](BUILD.md)** - Building from source
- **[CONFIG.md](CONFIG.md)** - Configuration options
- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Complete deployment guide
- **[DOCKER.md](DOCKER.md)** - Docker quick reference

---

## 🆘 Need Help?

1. Check the troubleshooting sections in each guide
2. Review logs:
   - Systemd: `sudo journalctl -u soul-web-server -f`
   - Docker: `docker logs -f soul-web-server`
   - Direct: Check console output
3. Verify configuration: `soul-web-server --help`
4. Check GitHub issues

---

## ⚡ Quick Commands

### Systemd

```bash
sudo systemctl start soul-web-server    # Start
sudo systemctl stop soul-web-server     # Stop
sudo systemctl status soul-web-server   # Status
sudo journalctl -u soul-web-server -f   # Logs
```

### Docker

```bash
docker-compose up -d        # Start
docker-compose down         # Stop
docker-compose ps           # Status
docker-compose logs -f      # Logs
```

### Makefile (if available)

```bash
make deploy                 # Build and deploy
make docker-run             # Run with Docker
make compose-up             # Run with Docker Compose
make verify                 # Verify deployment
```
