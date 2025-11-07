# Soul Collector Web Server - Deployment Guide

This guide covers various deployment options for the Soul Collector Web Server, including systemd service installation, Docker deployment, and production best practices.

## Table of Contents

- [Systemd Service (Linux)](#systemd-service-linux)
- [Docker Deployment](#docker-deployment)
- [Reverse Proxy Setup](#reverse-proxy-setup)
- [Security Considerations](#security-considerations)
- [Production Best Practices](#production-best-practices)
- [Monitoring and Maintenance](#monitoring-and-maintenance)

## Systemd Service (Linux)

### Prerequisites

- Linux system with systemd (most modern distributions)
- Root or sudo access
- Built binary of soul-web-server

### Installation Steps

#### 1. Create Service User

Create a dedicated user for running the service:

```bash
# Create system user (no login shell)
sudo useradd -r -s /bin/false soul-collector

# Create necessary directories
sudo mkdir -p /opt/soul-web-server
sudo mkdir -p /var/log/soul-collector

# Set ownership
sudo chown -R soul-collector:soul-collector /opt/soul-web-server
sudo chown -R soul-collector:soul-collector /var/log/soul-collector
```

#### 2. Install Binary and Static Files

```bash
# Copy the binary
sudo cp target/release/soul-web-server /usr/local/bin/
sudo chmod +x /usr/local/bin/soul-web-server

# Copy static files
sudo cp -r static /opt/soul-web-server/
sudo chown -R soul-collector:soul-collector /opt/soul-web-server/static
```

#### 3. Install Systemd Service File

```bash
# Copy service file
sudo cp soul-web-server.service /etc/systemd/system/

# Reload systemd to recognize new service
sudo systemctl daemon-reload
```

#### 4. Configure the Service (Optional)

Edit the service file if you need custom configuration:

```bash
sudo nano /etc/systemd/system/soul-web-server.service
```

Common customizations:

- **Change port**: Modify `--port 8080` in `ExecStart`
- **Change log level**: Modify `--log-level info` in `ExecStart`
- **Add config file**: Add `--config /etc/soul-collector/server.toml`
- **Change user**: Modify `User=` and `Group=` directives

#### 5. Enable and Start the Service

```bash
# Enable service to start on boot
sudo systemctl enable soul-web-server

# Start the service
sudo systemctl start soul-web-server

# Check status
sudo systemctl status soul-web-server
```

### Service Management

#### Check Service Status

```bash
# View current status
sudo systemctl status soul-web-server

# View logs
sudo journalctl -u soul-web-server -f

# View recent logs
sudo journalctl -u soul-web-server -n 100

# View logs since boot
sudo journalctl -u soul-web-server -b
```

#### Control the Service

```bash
# Start service
sudo systemctl start soul-web-server

# Stop service
sudo systemctl stop soul-web-server

# Restart service
sudo systemctl restart soul-web-server

# Reload configuration (if supported)
sudo systemctl reload soul-web-server

# Disable service (prevent auto-start)
sudo systemctl disable soul-web-server
```

#### Update the Service

```bash
# Stop the service
sudo systemctl stop soul-web-server

# Update binary
sudo cp target/release/soul-web-server /usr/local/bin/

# Update static files (if changed)
sudo cp -r static/* /opt/soul-web-server/static/

# Restart service
sudo systemctl start soul-web-server

# Verify it's running
sudo systemctl status soul-web-server
```

### Troubleshooting Systemd Service

#### Service fails to start

```bash
# Check detailed status
sudo systemctl status soul-web-server -l

# Check logs for errors
sudo journalctl -u soul-web-server -n 50

# Check if port is already in use
sudo lsof -i :8080

# Verify binary exists and is executable
ls -la /usr/local/bin/soul-web-server

# Verify static files exist
ls -la /opt/soul-web-server/static/
```

#### Permission issues

```bash
# Verify user exists
id soul-collector

# Check directory permissions
ls -la /opt/soul-web-server
ls -la /var/log/soul-collector

# Fix permissions if needed
sudo chown -R soul-collector:soul-collector /opt/soul-web-server
sudo chown -R soul-collector:soul-collector /var/log/soul-collector
```

#### Service crashes or restarts frequently

```bash
# Check crash logs
sudo journalctl -u soul-web-server --since "1 hour ago"

# Check system resources
top
free -h
df -h

# Increase restart delay if needed
sudo nano /etc/systemd/system/soul-web-server.service
# Change: RestartSec=10s
sudo systemctl daemon-reload
sudo systemctl restart soul-web-server
```

### Advanced Systemd Configuration

#### Running on Privileged Port (80 or 443)

Option 1: Use capabilities (recommended):

```bash
# Grant capability to bind to privileged ports
sudo setcap 'cap_net_bind_service=+ep' /usr/local/bin/soul-web-server

# Update service file to use port 80
sudo nano /etc/systemd/system/soul-web-server.service
# Change: ExecStart=/usr/local/bin/soul-web-server --port 80
```

Option 2: Run as root (not recommended):

```ini
[Service]
User=root
Group=root
ExecStart=/usr/local/bin/soul-web-server --port 80
```

#### Multiple Instances

Run multiple instances on different ports:

```bash
# Copy service file
sudo cp /etc/systemd/system/soul-web-server.service \
        /etc/systemd/system/soul-web-server@.service

# Edit template
sudo nano /etc/systemd/system/soul-web-server@.service
```

```ini
[Service]
ExecStart=/usr/local/bin/soul-web-server --port %i
```

```bash
# Start instances
sudo systemctl start soul-web-server@8080
sudo systemctl start soul-web-server@8081
sudo systemctl start soul-web-server@8082
```

#### Resource Limits

Add resource limits to the service file:

```ini
[Service]
# Memory limit
MemoryLimit=512M
MemoryMax=1G

# CPU limit (50% of one core)
CPUQuota=50%

# File descriptor limit
LimitNOFILE=65536

# Process limit
LimitNPROC=512
```

## Docker Deployment

The Soul Collector Web Server can be deployed using Docker for easy containerized deployment across different environments.

### Prerequisites

- Docker 20.10 or later
- Docker Compose 2.0 or later (optional, for compose deployment)
- At least 1GB of available disk space for the image

### Quick Start with Docker

#### Build the Image

From the project root directory:

```bash
# Build the image
docker build -f soul-web-server/Dockerfile -t soul-web-server:latest .

# Verify the image
docker images | grep soul-web-server
```

#### Run the Container

```bash
# Run with default settings
docker run -d \
  --name soul-web-server \
  -p 8080:8080 \
  --restart unless-stopped \
  soul-web-server:latest

# Run with custom configuration
docker run -d \
  --name soul-web-server \
  -p 3000:3000 \
  -e SOUL_SERVER_PORT=3000 \
  -e SOUL_SERVER_METRICS_INTERVAL=500 \
  -e SOUL_SERVER_LOG_LEVEL=debug \
  --restart unless-stopped \
  soul-web-server:latest

# Run with mounted configuration file
docker run -d \
  --name soul-web-server \
  -p 8080:8080 \
  -v $(pwd)/server.toml:/etc/soul-collector/server.toml:ro \
  --restart unless-stopped \
  soul-web-server:latest
```

#### Container Management

```bash
# View logs
docker logs -f soul-web-server

# View recent logs
docker logs --tail 100 soul-web-server

# Check container status
docker ps | grep soul-web-server

# Stop container
docker stop soul-web-server

# Start container
docker start soul-web-server

# Restart container
docker restart soul-web-server

# Remove container
docker rm -f soul-web-server
```

### Docker Compose Deployment

Docker Compose provides a more convenient way to manage the deployment.

#### Using Docker Compose

```bash
# Start the service
cd soul-web-server
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the service
docker-compose down

# Rebuild and restart
docker-compose up -d --build

# View status
docker-compose ps
```

#### Custom Docker Compose Configuration

Create a custom `docker-compose.override.yml`:

```yaml
version: "3.8"

services:
  soul-web-server:
    ports:
      - "3000:3000"

    environment:
      - SOUL_SERVER_PORT=3000
      - SOUL_SERVER_METRICS_INTERVAL=500
      - SOUL_SERVER_LOG_LEVEL=debug

    volumes:
      - ./server.toml:/etc/soul-collector/server.toml:ro
      - ./logs:/var/log/soul-collector
```

Then run:

```bash
docker-compose up -d
```

### Production Docker Deployment

#### Multi-Stage Build Optimization

The Dockerfile uses multi-stage builds to minimize the final image size:

1. **Frontend Builder**: Builds the React UI
2. **Backend Builder**: Compiles the Rust server
3. **Production Runtime**: Minimal Debian image with only runtime dependencies

#### Security Best Practices

The Docker image includes several security features:

- **Non-root user**: Runs as `soul-collector` user (UID 1001)
- **Read-only filesystem**: Root filesystem is read-only
- **No new privileges**: Prevents privilege escalation
- **Minimal base image**: Uses Debian slim for smaller attack surface
- **Health checks**: Built-in health monitoring

#### Resource Limits

Set resource limits in production:

```bash
docker run -d \
  --name soul-web-server \
  -p 8080:8080 \
  --memory="512m" \
  --memory-swap="512m" \
  --cpus="1.0" \
  --restart unless-stopped \
  soul-web-server:latest
```

Or in docker-compose.yml:

```yaml
services:
  soul-web-server:
    deploy:
      resources:
        limits:
          cpus: "1.0"
          memory: 512M
        reservations:
          cpus: "0.5"
          memory: 256M
```

#### Persistent Storage

Mount volumes for persistent data:

```bash
docker run -d \
  --name soul-web-server \
  -p 8080:8080 \
  -v soul-logs:/var/log/soul-collector \
  -v $(pwd)/server.toml:/etc/soul-collector/server.toml:ro \
  --restart unless-stopped \
  soul-web-server:latest
```

### Docker Networking

#### Bridge Network (Default)

The default bridge network works for single-host deployments:

```bash
docker run -d \
  --name soul-web-server \
  -p 8080:8080 \
  soul-web-server:latest
```

#### Custom Network

Create a custom network for better isolation:

```bash
# Create network
docker network create soul-network

# Run container on custom network
docker run -d \
  --name soul-web-server \
  --network soul-network \
  -p 8080:8080 \
  soul-web-server:latest
```

#### Host Network

For maximum performance (Linux only):

```bash
docker run -d \
  --name soul-web-server \
  --network host \
  soul-web-server:latest
```

### Docker with Reverse Proxy

#### Nginx Proxy

docker-compose.yml with Nginx:

```yaml
version: "3.8"

services:
  soul-web-server:
    build:
      context: ..
      dockerfile: soul-web-server/Dockerfile
    container_name: soul-web-server
    restart: unless-stopped
    expose:
      - "8080"
    networks:
      - soul-network

  nginx:
    image: nginx:alpine
    container_name: soul-nginx
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - soul-web-server
    networks:
      - soul-network

networks:
  soul-network:
    driver: bridge
```

nginx.conf:

```nginx
events {
    worker_connections 1024;
}

http {
    upstream soul_backend {
        server soul-web-server:8080;
    }

    server {
        listen 80;
        server_name metrics.example.com;

        location / {
            proxy_pass http://soul_backend;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        }
    }
}
```

#### Traefik Proxy

docker-compose.yml with Traefik:

```yaml
version: "3.8"

services:
  soul-web-server:
    build:
      context: ..
      dockerfile: soul-web-server/Dockerfile
    container_name: soul-web-server
    restart: unless-stopped
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.soul.rule=Host(`metrics.example.com`)"
      - "traefik.http.services.soul.loadbalancer.server.port=8080"
    networks:
      - traefik-network

  traefik:
    image: traefik:v2.10
    container_name: traefik
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - ./traefik.yml:/etc/traefik/traefik.yml:ro
    networks:
      - traefik-network

networks:
  traefik-network:
    driver: bridge
```

### Docker Swarm Deployment

For multi-host deployments:

```yaml
version: "3.8"

services:
  soul-web-server:
    image: soul-web-server:latest
    deploy:
      replicas: 3
      update_config:
        parallelism: 1
        delay: 10s
      restart_policy:
        condition: on-failure
        delay: 5s
        max_attempts: 3
      resources:
        limits:
          cpus: "1.0"
          memory: 512M
        reservations:
          cpus: "0.5"
          memory: 256M
    ports:
      - "8080:8080"
    networks:
      - soul-network

networks:
  soul-network:
    driver: overlay
```

Deploy to swarm:

```bash
docker stack deploy -c docker-compose.yml soul-stack
```

### Kubernetes Deployment

#### Deployment YAML

Create `soul-web-server-deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: soul-web-server
  labels:
    app: soul-web-server
spec:
  replicas: 3
  selector:
    matchLabels:
      app: soul-web-server
  template:
    metadata:
      labels:
        app: soul-web-server
    spec:
      containers:
        - name: soul-web-server
          image: soul-web-server:latest
          ports:
            - containerPort: 8080
          env:
            - name: SOUL_SERVER_HOST
              value: "0.0.0.0"
            - name: SOUL_SERVER_PORT
              value: "8080"
            - name: SOUL_SERVER_LOG_LEVEL
              value: "info"
          resources:
            limits:
              cpu: "1000m"
              memory: "512Mi"
            requests:
              cpu: "500m"
              memory: "256Mi"
          livenessProbe:
            httpGet:
              path: /api/health
              port: 8080
            initialDelaySeconds: 10
            periodSeconds: 30
          readinessProbe:
            httpGet:
              path: /api/health
              port: 8080
            initialDelaySeconds: 5
            periodSeconds: 10
---
apiVersion: v1
kind: Service
metadata:
  name: soul-web-server
spec:
  selector:
    app: soul-web-server
  ports:
    - protocol: TCP
      port: 80
      targetPort: 8080
  type: LoadBalancer
```

Deploy to Kubernetes:

```bash
kubectl apply -f soul-web-server-deployment.yaml
```

### Docker Build Optimization

#### Build Arguments

Customize the build with build arguments:

```bash
docker build \
  --build-arg RUST_VERSION=1.75.0 \
  --build-arg NODE_VERSION=20.19.0 \
  -f soul-web-server/Dockerfile \
  -t soul-web-server:latest \
  .
```

#### Multi-Platform Builds

Build for multiple architectures:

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

#### Build Cache

Use BuildKit cache for faster builds:

```bash
# Enable BuildKit
export DOCKER_BUILDKIT=1

# Build with cache
docker build \
  --cache-from soul-web-server:latest \
  -f soul-web-server/Dockerfile \
  -t soul-web-server:latest \
  .
```

### Monitoring Docker Containers

#### Container Stats

```bash
# Real-time stats
docker stats soul-web-server

# One-time stats
docker stats --no-stream soul-web-server
```

#### Health Checks

```bash
# Check health status
docker inspect --format='{{.State.Health.Status}}' soul-web-server

# View health check logs
docker inspect --format='{{json .State.Health}}' soul-web-server | jq
```

#### Logs Management

```bash
# Follow logs
docker logs -f soul-web-server

# Logs with timestamps
docker logs -t soul-web-server

# Last 100 lines
docker logs --tail 100 soul-web-server

# Logs since specific time
docker logs --since 2024-01-01T00:00:00 soul-web-server
```

### Troubleshooting Docker Deployment

#### Container won't start

```bash
# Check container logs
docker logs soul-web-server

# Inspect container
docker inspect soul-web-server

# Check if port is available
netstat -tuln | grep 8080
```

#### Build failures

```bash
# Clean build cache
docker builder prune -a

# Build with no cache
docker build --no-cache -f soul-web-server/Dockerfile -t soul-web-server:latest .

# Check build logs
docker build -f soul-web-server/Dockerfile -t soul-web-server:latest . 2>&1 | tee build.log
```

#### Performance issues

```bash
# Check resource usage
docker stats soul-web-server

# Increase resource limits
docker update --memory="1g" --cpus="2.0" soul-web-server

# Check for memory leaks
docker exec soul-web-server ps aux
```

#### Network connectivity issues

```bash
# Check container network
docker network inspect bridge

# Test connectivity
docker exec soul-web-server curl http://localhost:8080/api/health

# Check exposed ports
docker port soul-web-server
```

### Docker Registry

#### Push to Docker Hub

```bash
# Tag image
docker tag soul-web-server:latest yourusername/soul-web-server:latest
docker tag soul-web-server:latest yourusername/soul-web-server:0.1.0

# Login to Docker Hub
docker login

# Push image
docker push yourusername/soul-web-server:latest
docker push yourusername/soul-web-server:0.1.0
```

#### Push to Private Registry

```bash
# Tag for private registry
docker tag soul-web-server:latest registry.example.com/soul-web-server:latest

# Login to private registry
docker login registry.example.com

# Push image
docker push registry.example.com/soul-web-server:latest
```

### Docker Best Practices

1. **Use specific versions**: Pin base image versions for reproducibility
2. **Multi-stage builds**: Minimize final image size
3. **Layer caching**: Order Dockerfile commands for optimal caching
4. **Security scanning**: Scan images for vulnerabilities
5. **Health checks**: Always include health check endpoints
6. **Resource limits**: Set appropriate CPU and memory limits
7. **Logging**: Use structured logging and log rotation
8. **Secrets management**: Never hardcode secrets in images
9. **Non-root user**: Always run as non-root user
10. **Regular updates**: Keep base images and dependencies updated

## Reverse Proxy Setup

### Nginx

Create `/etc/nginx/sites-available/soul-web-server`:

```nginx
upstream soul_backend {
    server localhost:8080;
    keepalive 32;
}

server {
    listen 80;
    server_name metrics.example.com;

    # Redirect to HTTPS (if using SSL)
    # return 301 https://$server_name$request_uri;

    location / {
        proxy_pass http://soul_backend;
        proxy_http_version 1.1;

        # WebSocket support
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        # Headers
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

Enable and test:

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/soul-web-server \
            /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

### Apache

Enable required modules:

```bash
sudo a2enmod proxy
sudo a2enmod proxy_http
sudo a2enmod proxy_wstunnel
```

Create `/etc/apache2/sites-available/soul-web-server.conf`:

```apache
<VirtualHost *:80>
    ServerName metrics.example.com

    ProxyPreserveHost On
    ProxyRequests Off

    # WebSocket support
    RewriteEngine On
    RewriteCond %{HTTP:Upgrade} =websocket [NC]
    RewriteRule /(.*)           ws://localhost:8080/$1 [P,L]
    RewriteCond %{HTTP:Upgrade} !=websocket [NC]
    RewriteRule /(.*)           http://localhost:8080/$1 [P,L]

    ProxyPass / http://localhost:8080/
    ProxyPassReverse / http://localhost:8080/

    # Logging
    ErrorLog ${APACHE_LOG_DIR}/soul-web-server-error.log
    CustomLog ${APACHE_LOG_DIR}/soul-web-server-access.log combined
</VirtualHost>
```

Enable and reload:

```bash
sudo a2ensite soul-web-server
sudo systemctl reload apache2
```

### Caddy

Create `Caddyfile`:

```caddy
metrics.example.com {
    reverse_proxy localhost:8080
}
```

Run Caddy:

```bash
caddy run --config Caddyfile
```

## Security Considerations

### Firewall Configuration

#### UFW (Ubuntu/Debian)

```bash
# Allow SSH (if not already allowed)
sudo ufw allow ssh

# Allow HTTP
sudo ufw allow 80/tcp

# Allow HTTPS
sudo ufw allow 443/tcp

# Allow custom port (if not using reverse proxy)
sudo ufw allow 8080/tcp

# Enable firewall
sudo ufw enable

# Check status
sudo ufw status
```

#### firewalld (RHEL/CentOS/Fedora)

```bash
# Allow HTTP
sudo firewall-cmd --permanent --add-service=http

# Allow HTTPS
sudo firewall-cmd --permanent --add-service=https

# Allow custom port
sudo firewall-cmd --permanent --add-port=8080/tcp

# Reload firewall
sudo firewall-cmd --reload

# Check status
sudo firewall-cmd --list-all
```

### SSL/TLS Configuration

#### Using Let's Encrypt with Nginx

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d metrics.example.com

# Auto-renewal is configured automatically
# Test renewal
sudo certbot renew --dry-run
```

#### Using Let's Encrypt with Caddy

Caddy automatically obtains and renews SSL certificates:

```caddy
metrics.example.com {
    reverse_proxy localhost:8080
    # SSL is automatic!
}
```

### Network Security

#### Restrict Access by IP

In Nginx:

```nginx
location / {
    # Allow specific IPs
    allow 192.168.1.0/24;
    allow 10.0.0.0/8;
    deny all;

    proxy_pass http://localhost:8080;
}
```

In firewall:

```bash
# Allow only from specific subnet
sudo ufw allow from 192.168.1.0/24 to any port 8080
```

#### Rate Limiting

In Nginx:

```nginx
# Define rate limit zone
limit_req_zone $binary_remote_addr zone=soul_limit:10m rate=10r/s;

server {
    location /api/ {
        limit_req zone=soul_limit burst=20 nodelay;
        proxy_pass http://localhost:8080;
    }
}
```

## Production Best Practices

### 1. Use Configuration File

Create `/etc/soul-collector/server.toml`:

```toml
host = "127.0.0.1"  # Bind to localhost if using reverse proxy
port = 8080
metrics_interval = 1000
log_level = "info"
static_dir = "/opt/soul-web-server/static"
enable_cors = false  # Disable if using reverse proxy
```

Update systemd service:

```ini
[Service]
ExecStart=/usr/local/bin/soul-web-server --config /etc/soul-collector/server.toml
```

### 2. Logging Configuration

Configure log rotation in `/etc/logrotate.d/soul-web-server`:

```
/var/log/soul-collector/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 soul-collector soul-collector
    sharedscripts
    postrotate
        systemctl reload soul-web-server > /dev/null 2>&1 || true
    endscript
}
```

### 3. Monitoring

#### Health Check Script

Create `/usr/local/bin/check-soul-web-server.sh`:

```bash
#!/bin/bash

HEALTH_URL="http://localhost:8080/api/health"
TIMEOUT=5

if curl -sf --max-time $TIMEOUT "$HEALTH_URL" > /dev/null; then
    echo "OK: Soul Web Server is healthy"
    exit 0
else
    echo "CRITICAL: Soul Web Server is not responding"
    exit 2
fi
```

```bash
chmod +x /usr/local/bin/check-soul-web-server.sh
```

#### Cron Health Check

Add to crontab:

```bash
# Check every 5 minutes
*/5 * * * * /usr/local/bin/check-soul-web-server.sh || systemctl restart soul-web-server
```

### 4. Backup and Recovery

#### Backup Script

```bash
#!/bin/bash
BACKUP_DIR="/backup/soul-web-server"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p "$BACKUP_DIR"

# Backup configuration
cp /etc/soul-collector/server.toml "$BACKUP_DIR/server.toml.$DATE"

# Backup static files
tar -czf "$BACKUP_DIR/static.$DATE.tar.gz" /opt/soul-web-server/static

# Keep only last 7 days
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +7 -delete
find "$BACKUP_DIR" -name "server.toml.*" -mtime +7 -delete
```

### 5. Performance Tuning

#### System Limits

Edit `/etc/security/limits.conf`:

```
soul-collector soft nofile 65536
soul-collector hard nofile 65536
soul-collector soft nproc 4096
soul-collector hard nproc 4096
```

#### Kernel Parameters

Edit `/etc/sysctl.conf`:

```
# Increase connection tracking
net.netfilter.nf_conntrack_max = 262144

# TCP tuning
net.ipv4.tcp_max_syn_backlog = 4096
net.core.somaxconn = 4096
net.ipv4.tcp_fin_timeout = 30
```

Apply changes:

```bash
sudo sysctl -p
```

## Monitoring and Maintenance

### Log Analysis

```bash
# View error logs
sudo journalctl -u soul-web-server -p err -n 100

# View logs from last hour
sudo journalctl -u soul-web-server --since "1 hour ago"

# Follow logs in real-time
sudo journalctl -u soul-web-server -f

# Export logs
sudo journalctl -u soul-web-server --since "2024-01-01" > soul-web-server.log
```

### Performance Monitoring

```bash
# Check resource usage
systemctl status soul-web-server

# Detailed resource usage
systemd-cgtop

# Memory usage
ps aux | grep soul-web-server

# Network connections
ss -tunap | grep soul-web-server
```

### Maintenance Tasks

#### Regular Updates

```bash
# Update binary
sudo systemctl stop soul-web-server
sudo cp target/release/soul-web-server /usr/local/bin/
sudo systemctl start soul-web-server

# Verify version
soul-web-server --version
```

#### Database Cleanup (if applicable)

```bash
# Clear old logs
sudo journalctl --vacuum-time=30d

# Clear old backups
find /backup/soul-web-server -mtime +30 -delete
```

#### Health Checks

```bash
# API health check
curl http://localhost:8080/api/health

# WebSocket check
wscat -c ws://localhost:8080/ws

# Full metrics check
curl http://localhost:8080/api/metrics | jq .
```

## Troubleshooting

### Common Issues

#### Service won't start

1. Check logs: `sudo journalctl -u soul-web-server -n 50`
2. Verify binary: `ls -la /usr/local/bin/soul-web-server`
3. Check permissions: `sudo -u soul-collector /usr/local/bin/soul-web-server --version`
4. Verify port availability: `sudo lsof -i :8080`

#### High memory usage

1. Check metrics interval: Reduce frequency if too high
2. Check connected clients: `ss -tunap | grep :8080`
3. Review logs for errors: `sudo journalctl -u soul-web-server -p err`

#### WebSocket disconnections

1. Check reverse proxy timeout settings
2. Verify firewall isn't dropping connections
3. Check client-side connection handling
4. Review server logs for errors

## Additional Resources

- [README.md](README.md) - General usage and API reference
- [CONFIG.md](CONFIG.md) - Configuration options
- [BUILD.md](BUILD.md) - Build instructions
- [Design Document](../.kiro/specs/soul-collector-web-server/design.md) - Architecture details

## Support

For issues and questions:

1. Check the troubleshooting sections above
2. Review logs: `sudo journalctl -u soul-web-server`
3. Check GitHub issues
4. Consult the design documentation
