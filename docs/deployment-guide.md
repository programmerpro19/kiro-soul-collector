# Soul Collector - Deployment Guide

This guide covers deployment strategies for both the CLI tool and web interface across different environments and platforms.

## Table of Contents

1. [CLI Tool Deployment](#cli-tool-deployment)
2. [Web Interface Deployment](#web-interface-deployment)
3. [Container Deployment](#container-deployment)
4. [Cloud Platform Deployment](#cloud-platform-deployment)
5. [Enterprise Deployment](#enterprise-deployment)
6. [Monitoring and Maintenance](#monitoring-and-maintenance)
7. [Security Considerations](#security-considerations)
8. [Performance Optimization](#performance-optimization)

## CLI Tool Deployment

### Single Server Deployment

#### Direct Installation

```bash
# Install from crates.io
cargo install soul-core-cli

# Verify installation
soul-collector --version

# Create configuration directory
mkdir -p ~/.config/soul-collector

# Create basic configuration
cat > ~/.config/soul-collector/config.toml << EOF
[monitoring]
default_interval = 1000
enable_processes = true

[thresholds]
cpu_warning = 70.0
memory_warning = 80.0
disk_warning = 85.0

[logging]
log_level = "info"
log_file = "/var/log/soul-collector/soul-collector.log"
EOF
```

#### Systemd Service Setup

Create a systemd service for continuous monitoring:

```bash
# Create service user
sudo useradd -r -s /bin/false soul-collector

# Create log directory
sudo mkdir -p /var/log/soul-collector
sudo chown soul-collector:soul-collector /var/log/soul-collector

# Create systemd service file
sudo tee /etc/systemd/system/soul-collector.service << EOF
[Unit]
Description=Soul Collector System Monitor
After=network.target
Wants=network.target

[Service]
Type=simple
User=soul-collector
Group=soul-collector
ExecStart=/usr/local/bin/soul-collector monitor --format json --output /var/log/soul-collector/metrics.log
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

# Security settings
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/log/soul-collector

[Install]
WantedBy=multi-user.target
EOF

# Enable and start service
sudo systemctl daemon-reload
sudo systemctl enable soul-collector
sudo systemctl start soul-collector

# Check status
sudo systemctl status soul-collector
```

#### Cron-based Deployment

For periodic monitoring instead of continuous:

```bash
# Add to crontab
crontab -e

# Add these lines:
# Collect metrics every 5 minutes
*/5 * * * * /usr/local/bin/soul-collector snapshot --format json >> /var/log/soul-collector/metrics.log 2>&1

# Daily system health check
0 9 * * * /usr/local/bin/soul-collector snapshot --format json | /usr/local/bin/health-check.sh

# Weekly performance report
0 0 * * 0 /usr/local/bin/soul-collector benchmark --format json > /var/log/soul-collector/weekly-benchmark.json
```

### Multi-Server Deployment

#### Configuration Management with Ansible

Create an Ansible playbook for deploying across multiple servers:

```yaml
# soul-collector-playbook.yml
---
- name: Deploy Soul Collector
  hosts: monitoring_targets
  become: yes
  vars:
    soul_collector_version: "0.1.0"
    monitoring_interval: 5000
    log_retention_days: 30

  tasks:
    - name: Install Rust and Cargo
      shell: curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
      args:
        creates: /home/{{ ansible_user }}/.cargo/bin/cargo
      become_user: "{{ ansible_user }}"

    - name: Install Soul Collector
      shell: /home/{{ ansible_user }}/.cargo/bin/cargo install soul-core-cli --version {{ soul_collector_version }}
      become_user: "{{ ansible_user }}"

    - name: Create soul-collector user
      user:
        name: soul-collector
        system: yes
        shell: /bin/false
        home: /var/lib/soul-collector

    - name: Create directories
      file:
        path: "{{ item }}"
        state: directory
        owner: soul-collector
        group: soul-collector
        mode: "0755"
      loop:
        - /var/log/soul-collector
        - /etc/soul-collector
        - /var/lib/soul-collector

    - name: Deploy configuration
      template:
        src: config.toml.j2
        dest: /etc/soul-collector/config.toml
        owner: soul-collector
        group: soul-collector
        mode: "0644"
      notify: restart soul-collector

    - name: Deploy systemd service
      template:
        src: soul-collector.service.j2
        dest: /etc/systemd/system/soul-collector.service
        mode: "0644"
      notify:
        - reload systemd
        - restart soul-collector

    - name: Enable and start service
      systemd:
        name: soul-collector
        enabled: yes
        state: started
        daemon_reload: yes

  handlers:
    - name: reload systemd
      systemd:
        daemon_reload: yes

    - name: restart soul-collector
      systemd:
        name: soul-collector
        state: restarted
```

#### Centralized Log Collection

Set up centralized logging with rsyslog or similar:

```bash
# On monitoring servers - configure rsyslog
sudo tee /etc/rsyslog.d/50-soul-collector.conf << EOF
# Soul Collector logs
if \$programname == 'soul-collector' then /var/log/soul-collector/soul-collector.log
& stop
EOF

# On log server - configure to receive logs
sudo tee /etc/rsyslog.d/10-soul-collector-server.conf << EOF
# Enable UDP syslog reception
\$ModLoad imudp
\$UDPServerRun 514
\$UDPServerAddress 0.0.0.0

# Soul Collector logs from remote hosts
:programname, isequal, "soul-collector" /var/log/soul-collector/remote/%HOSTNAME%/soul-collector.log
& stop
EOF

sudo systemctl restart rsyslog
```

### Package Distribution

#### Creating DEB Package

```bash
# Create package structure
mkdir -p soul-collector-deb/DEBIAN
mkdir -p soul-collector-deb/usr/local/bin
mkdir -p soul-collector-deb/etc/soul-collector
mkdir -p soul-collector-deb/etc/systemd/system
mkdir -p soul-collector-deb/var/log/soul-collector

# Copy files
cp target/release/soul-collector soul-collector-deb/usr/local/bin/
cp config.toml soul-collector-deb/etc/soul-collector/
cp soul-collector.service soul-collector-deb/etc/systemd/system/

# Create control file
cat > soul-collector-deb/DEBIAN/control << EOF
Package: soul-collector
Version: 0.1.0
Section: utils
Priority: optional
Architecture: amd64
Depends: libc6 (>= 2.17)
Maintainer: Soul Collector Team <team@soulcollector.dev>
Description: High-performance system monitoring tool
 Soul Collector provides comprehensive system monitoring with CLI and web interfaces.
 Collects CPU, memory, disk, network, and process metrics with configurable thresholds.
EOF

# Create postinst script
cat > soul-collector-deb/DEBIAN/postinst << EOF
#!/bin/bash
set -e

# Create user
if ! getent passwd soul-collector > /dev/null; then
    useradd -r -s /bin/false soul-collector
fi

# Set permissions
chown -R soul-collector:soul-collector /var/log/soul-collector
chmod 755 /usr/local/bin/soul-collector

# Enable service
systemctl daemon-reload
systemctl enable soul-collector

echo "Soul Collector installed successfully"
echo "Start with: sudo systemctl start soul-collector"
EOF

chmod 755 soul-collector-deb/DEBIAN/postinst

# Build package
dpkg-deb --build soul-collector-deb soul-collector_0.1.0_amd64.deb
```

#### Creating RPM Package

```bash
# Create RPM build environment
mkdir -p ~/rpmbuild/{BUILD,RPMS,SOURCES,SPECS,SRPMS}

# Create spec file
cat > ~/rpmbuild/SPECS/soul-collector.spec << EOF
Name:           soul-collector
Version:        0.1.0
Release:        1%{?dist}
Summary:        High-performance system monitoring tool
License:        MIT
URL:            https://github.com/your-org/frankenstein-soul-collector
Source0:        %{name}-%{version}.tar.gz

BuildRequires:  rust cargo
Requires:       systemd

%description
Soul Collector provides comprehensive system monitoring with CLI and web interfaces.
Collects CPU, memory, disk, network, and process metrics with configurable thresholds.

%prep
%setup -q

%build
cargo build --release

%install
mkdir -p %{buildroot}%{_bindir}
mkdir -p %{buildroot}%{_sysconfdir}/soul-collector
mkdir -p %{buildroot}%{_unitdir}
mkdir -p %{buildroot}%{_localstatedir}/log/soul-collector

install -m 755 target/release/soul-collector %{buildroot}%{_bindir}/
install -m 644 config.toml %{buildroot}%{_sysconfdir}/soul-collector/
install -m 644 soul-collector.service %{buildroot}%{_unitdir}/

%pre
getent group soul-collector >/dev/null || groupadd -r soul-collector
getent passwd soul-collector >/dev/null || \
    useradd -r -g soul-collector -d /var/lib/soul-collector -s /sbin/nologin \
    -c "Soul Collector service account" soul-collector

%post
%systemd_post soul-collector.service

%preun
%systemd_preun soul-collector.service

%postun
%systemd_postun_with_restart soul-collector.service

%files
%{_bindir}/soul-collector
%config(noreplace) %{_sysconfdir}/soul-collector/config.toml
%{_unitdir}/soul-collector.service
%attr(755,soul-collector,soul-collector) %{_localstatedir}/log/soul-collector

%changelog
* Mon Nov 04 2024 Soul Collector Team <team@soulcollector.dev> - 0.1.0-1
- Initial package release
EOF

# Build RPM
rpmbuild -ba ~/rpmbuild/SPECS/soul-collector.spec
```

## Web Interface Deployment

### Static Hosting Deployment

#### Vercel Deployment

```bash
# Install Vercel CLI
npm install -g vercel

# Navigate to web project
cd soul-collector-web

# Build production version
npm run build:production

# Deploy to Vercel
vercel --prod

# Configure custom domain (optional)
vercel domains add monitoring.yourdomain.com
vercel alias set your-deployment-url.vercel.app monitoring.yourdomain.com
```

#### Netlify Deployment

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Build production version
cd soul-collector-web
npm run build:production

# Deploy to Netlify
netlify deploy --prod --dir=dist

# Configure custom domain
netlify sites:update --name=your-site-name --custom-domain=monitoring.yourdomain.com
```

#### GitHub Pages Deployment

```yaml
# .github/workflows/deploy.yml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "18"
          cache: "npm"
          cache-dependency-path: "soul-collector-web/package-lock.json"

      - name: Setup Rust
        uses: actions-rs/toolchain@v1
        with:
          toolchain: stable
          target: wasm32-unknown-unknown

      - name: Install wasm-pack
        run: curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh

      - name: Build
        run: |
          cd soul-collector-web
          npm ci
          npm run build:production

      - name: Setup Pages
        uses: actions/configure-pages@v4

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: "soul-collector-web/dist"

  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

### Self-Hosted Deployment

#### Nginx Configuration

```nginx
# /etc/nginx/sites-available/soul-collector
server {
    listen 80;
    server_name monitoring.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name monitoring.yourdomain.com;

    # SSL configuration
    ssl_certificate /etc/letsencrypt/live/monitoring.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/monitoring.yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Security headers
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Root directory
    root /var/www/soul-collector;
    index index.html;

    # WASM files
    location ~* \.wasm$ {
        add_header Content-Type application/wasm;
        expires 1M;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # Static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot)$ {
        expires 1M;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # Client-side routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Health check
    location /health {
        access_log off;
        return 200 "healthy\n";
        add_header Content-Type text/plain;
    }

    # Optional: Basic authentication
    # auth_basic "Soul Collector Monitoring";
    # auth_basic_user_file /etc/nginx/.htpasswd;

    # Logging
    access_log /var/log/nginx/soul-collector.access.log;
    error_log /var/log/nginx/soul-collector.error.log;
}
```

#### Apache Configuration

```apache
# /etc/apache2/sites-available/soul-collector.conf
<VirtualHost *:80>
    ServerName monitoring.yourdomain.com
    Redirect permanent / https://monitoring.yourdomain.com/
</VirtualHost>

<VirtualHost *:443>
    ServerName monitoring.yourdomain.com
    DocumentRoot /var/www/soul-collector

    # SSL configuration
    SSLEngine on
    SSLCertificateFile /etc/letsencrypt/live/monitoring.yourdomain.com/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/monitoring.yourdomain.com/privkey.pem

    # Security headers
    Header always set X-Frame-Options "DENY"
    Header always set X-Content-Type-Options "nosniff"
    Header always set Referrer-Policy "strict-origin-when-cross-origin"
    Header always set X-XSS-Protection "1; mode=block"
    Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"

    # WASM MIME type
    AddType application/wasm .wasm

    # Caching for static assets
    <LocationMatch "\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|wasm)$">
        ExpiresActive On
        ExpiresDefault "access plus 1 month"
        Header set Cache-Control "public, max-age=31536000, immutable"
    </LocationMatch>

    # Client-side routing
    <Directory /var/www/soul-collector>
        Options -Indexes
        AllowOverride All
        Require all granted

        RewriteEngine On
        RewriteBase /
        RewriteRule ^index\.html$ - [L]
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        RewriteRule . /index.html [L]
    </Directory>

    # Optional: Basic authentication
    # <Directory /var/www/soul-collector>
    #     AuthType Basic
    #     AuthName "Soul Collector Monitoring"
    #     AuthUserFile /etc/apache2/.htpasswd
    #     Require valid-user
    # </Directory>

    # Logging
    CustomLog /var/log/apache2/soul-collector.access.log combined
    ErrorLog /var/log/apache2/soul-collector.error.log
</VirtualHost>
```

## Container Deployment

### Docker Deployment

#### CLI Container

```dockerfile
# Dockerfile.cli
FROM rust:1.70-slim as builder

# Install dependencies
RUN apt-get update && apt-get install -y \
    pkg-config \
    libssl-dev \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy source code
COPY soul-core-cli/ .

# Build application
RUN cargo build --release --features cli

# Runtime stage
FROM debian:bookworm-slim

# Install runtime dependencies
RUN apt-get update && apt-get install -y \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Create user
RUN useradd -r -s /bin/false soul-collector

# Copy binary
COPY --from=builder /app/target/release/soul-collector /usr/local/bin/

# Set permissions
RUN chmod +x /usr/local/bin/soul-collector

# Switch to non-root user
USER soul-collector

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD soul-collector snapshot --quiet || exit 1

# Default command
CMD ["soul-collector", "monitor", "--format", "json", "--interval", "5000"]
```

#### Web Interface Container

```dockerfile
# Dockerfile.web
# Multi-stage build for web interface
FROM rust:1.70-slim as wasm-builder

# Install dependencies
RUN apt-get update && apt-get install -y \
    curl \
    pkg-config \
    libssl-dev \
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

# Node.js build stage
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

# Production stage
FROM nginx:alpine

# Copy custom nginx configuration
COPY deploy/docker/nginx.conf /etc/nginx/nginx.conf

# Copy built application
COPY --from=web-builder /app/soul-collector-web/dist /usr/share/nginx/html

# Add health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

# Expose port
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
```

#### Docker Compose

```yaml
# docker-compose.yml
version: "3.8"

services:
  soul-collector-cli:
    build:
      context: .
      dockerfile: Dockerfile.cli
    container_name: soul-collector-cli
    restart: unless-stopped
    volumes:
      - ./logs:/var/log/soul-collector
      - /proc:/host/proc:ro
      - /sys:/host/sys:ro
    environment:
      - SOUL_COLLECTOR_FORMAT=json
      - SOUL_COLLECTOR_INTERVAL=5000
    command:
      [
        "soul-collector",
        "monitor",
        "--format",
        "json",
        "--output",
        "/var/log/soul-collector/metrics.log",
      ]

  soul-collector-web:
    build:
      context: .
      dockerfile: Dockerfile.web
    container_name: soul-collector-web
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./ssl:/etc/nginx/ssl:ro
    environment:
      - NGINX_HOST=monitoring.yourdomain.com
    depends_on:
      - soul-collector-cli

  # Optional: Log aggregation
  fluentd:
    image: fluentd:v1.16-1
    container_name: soul-collector-fluentd
    restart: unless-stopped
    volumes:
      - ./fluentd/conf:/fluentd/etc
      - ./logs:/var/log/soul-collector:ro
    ports:
      - "24224:24224"
    depends_on:
      - soul-collector-cli

volumes:
  logs:
  ssl:
```

### Kubernetes Deployment

#### CLI Deployment

```yaml
# k8s/cli-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: soul-collector-cli
  namespace: monitoring
  labels:
    app: soul-collector-cli
spec:
  replicas: 1
  selector:
    matchLabels:
      app: soul-collector-cli
  template:
    metadata:
      labels:
        app: soul-collector-cli
    spec:
      serviceAccountName: soul-collector
      containers:
        - name: soul-collector
          image: soul-collector:latest
          imagePullPolicy: Always
          command:
            [
              "soul-collector",
              "monitor",
              "--format",
              "json",
              "--interval",
              "5000",
            ]
          env:
            - name: SOUL_COLLECTOR_LOG_LEVEL
              value: "info"
          resources:
            requests:
              memory: "64Mi"
              cpu: "50m"
            limits:
              memory: "128Mi"
              cpu: "100m"
          volumeMounts:
            - name: proc
              mountPath: /host/proc
              readOnly: true
            - name: sys
              mountPath: /host/sys
              readOnly: true
            - name: logs
              mountPath: /var/log/soul-collector
          livenessProbe:
            exec:
              command:
                - soul-collector
                - snapshot
                - --quiet
            initialDelaySeconds: 30
            periodSeconds: 60
          readinessProbe:
            exec:
              command:
                - soul-collector
                - snapshot
                - --quiet
            initialDelaySeconds: 5
            periodSeconds: 10
      volumes:
        - name: proc
          hostPath:
            path: /proc
        - name: sys
          hostPath:
            path: /sys
        - name: logs
          persistentVolumeClaim:
            claimName: soul-collector-logs
      nodeSelector:
        kubernetes.io/os: linux
      tolerations:
        - key: node-role.kubernetes.io/master
          operator: Exists
          effect: NoSchedule

---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: soul-collector
  namespace: monitoring

---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: soul-collector
rules:
  - apiGroups: [""]
    resources: ["nodes", "pods"]
    verbs: ["get", "list"]

---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: soul-collector
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: soul-collector
subjects:
  - kind: ServiceAccount
    name: soul-collector
    namespace: monitoring

---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: soul-collector-logs
  namespace: monitoring
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
```

#### Web Interface Deployment

```yaml
# k8s/web-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: soul-collector-web
  namespace: monitoring
  labels:
    app: soul-collector-web
spec:
  replicas: 2
  selector:
    matchLabels:
      app: soul-collector-web
  template:
    metadata:
      labels:
        app: soul-collector-web
    spec:
      containers:
        - name: soul-collector-web
          image: soul-collector-web:latest
          imagePullPolicy: Always
          ports:
            - containerPort: 80
          resources:
            requests:
              memory: "32Mi"
              cpu: "25m"
            limits:
              memory: "64Mi"
              cpu: "50m"
          livenessProbe:
            httpGet:
              path: /health
              port: 80
            initialDelaySeconds: 30
            periodSeconds: 60
          readinessProbe:
            httpGet:
              path: /health
              port: 80
            initialDelaySeconds: 5
            periodSeconds: 10

---
apiVersion: v1
kind: Service
metadata:
  name: soul-collector-web-service
  namespace: monitoring
spec:
  selector:
    app: soul-collector-web
  ports:
    - protocol: TCP
      port: 80
      targetPort: 80
  type: ClusterIP

---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: soul-collector-web-ingress
  namespace: monitoring
  annotations:
    kubernetes.io/ingress.class: nginx
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    nginx.ingress.kubernetes.io/force-ssl-redirect: "true"
spec:
  tls:
    - hosts:
        - monitoring.yourdomain.com
      secretName: soul-collector-tls
  rules:
    - host: monitoring.yourdomain.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: soul-collector-web-service
                port:
                  number: 80
```

## Cloud Platform Deployment

### AWS Deployment

#### ECS Deployment

```yaml
# aws/ecs-task-definition.json
{
  "family": "soul-collector",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "executionRoleArn": "arn:aws:iam::ACCOUNT:role/ecsTaskExecutionRole",
  "taskRoleArn": "arn:aws:iam::ACCOUNT:role/soulCollectorTaskRole",
  "containerDefinitions":
    [
      {
        "name": "soul-collector-cli",
        "image": "your-account.dkr.ecr.region.amazonaws.com/soul-collector:latest",
        "essential": true,
        "logConfiguration":
          {
            "logDriver": "awslogs",
            "options":
              {
                "awslogs-group": "/ecs/soul-collector",
                "awslogs-region": "us-west-2",
                "awslogs-stream-prefix": "ecs",
              },
          },
        "environment":
          [
            { "name": "SOUL_COLLECTOR_FORMAT", "value": "json" },
            { "name": "SOUL_COLLECTOR_INTERVAL", "value": "5000" },
          ],
      },
    ],
}
```

#### CloudFormation Template

```yaml
# aws/cloudformation-template.yaml
AWSTemplateFormatVersion: "2010-09-09"
Description: "Soul Collector monitoring infrastructure"

Parameters:
  VpcId:
    Type: AWS::EC2::VPC::Id
    Description: VPC ID for deployment
  SubnetIds:
    Type: List<AWS::EC2::Subnet::Id>
    Description: Subnet IDs for deployment
  DomainName:
    Type: String
    Description: Domain name for web interface
    Default: monitoring.yourdomain.com

Resources:
  # ECS Cluster
  ECSCluster:
    Type: AWS::ECS::Cluster
    Properties:
      ClusterName: soul-collector-cluster
      CapacityProviders:
        - FARGATE
        - FARGATE_SPOT

  # Application Load Balancer
  ApplicationLoadBalancer:
    Type: AWS::ElasticLoadBalancingV2::LoadBalancer
    Properties:
      Name: soul-collector-alb
      Scheme: internet-facing
      Type: application
      Subnets: !Ref SubnetIds
      SecurityGroups:
        - !Ref ALBSecurityGroup

  # Security Groups
  ALBSecurityGroup:
    Type: AWS::EC2::SecurityGroup
    Properties:
      GroupDescription: Security group for Soul Collector ALB
      VpcId: !Ref VpcId
      SecurityGroupIngress:
        - IpProtocol: tcp
          FromPort: 80
          ToPort: 80
          CidrIp: 0.0.0.0/0
        - IpProtocol: tcp
          FromPort: 443
          ToPort: 443
          CidrIp: 0.0.0.0/0

  # S3 Bucket for web interface
  WebInterfaceBucket:
    Type: AWS::S3::Bucket
    Properties:
      BucketName: !Sub "soul-collector-web-${AWS::AccountId}"
      WebsiteConfiguration:
        IndexDocument: index.html
        ErrorDocument: index.html
      PublicAccessBlockConfiguration:
        BlockPublicAcls: false
        BlockPublicPolicy: false
        IgnorePublicAcls: false
        RestrictPublicBuckets: false

  # CloudFront Distribution
  CloudFrontDistribution:
    Type: AWS::CloudFront::Distribution
    Properties:
      DistributionConfig:
        Origins:
          - Id: S3Origin
            DomainName: !GetAtt WebInterfaceBucket.DomainName
            S3OriginConfig:
              OriginAccessIdentity: !Sub "origin-access-identity/cloudfront/${CloudFrontOAI}"
        Enabled: true
        DefaultRootObject: index.html
        DefaultCacheBehavior:
          TargetOriginId: S3Origin
          ViewerProtocolPolicy: redirect-to-https
          AllowedMethods:
            - GET
            - HEAD
            - OPTIONS
          CachedMethods:
            - GET
            - HEAD
          Compress: true
          ForwardedValues:
            QueryString: false
        CustomErrorResponses:
          - ErrorCode: 404
            ResponseCode: 200
            ResponsePagePath: /index.html
        Aliases:
          - !Ref DomainName

  CloudFrontOAI:
    Type: AWS::CloudFront::OriginAccessIdentity
    Properties:
      OriginAccessIdentityConfig:
        Comment: !Sub "OAI for ${DomainName}"

Outputs:
  WebsiteURL:
    Description: URL of the web interface
    Value: !Sub "https://${DomainName}"

  S3BucketName:
    Description: S3 bucket for web interface
    Value: !Ref WebInterfaceBucket
```

### Google Cloud Platform Deployment

#### Cloud Run Deployment

```yaml
# gcp/cloud-run-service.yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: soul-collector-web
  annotations:
    run.googleapis.com/ingress: all
    run.googleapis.com/execution-environment: gen2
spec:
  template:
    metadata:
      annotations:
        autoscaling.knative.dev/maxScale: "10"
        run.googleapis.com/cpu-throttling: "false"
        run.googleapis.com/memory: "512Mi"
        run.googleapis.com/cpu: "1000m"
    spec:
      containers:
        - image: gcr.io/PROJECT_ID/soul-collector-web:latest
          ports:
            - containerPort: 80
          env:
            - name: PORT
              value: "80"
          resources:
            limits:
              cpu: 1000m
              memory: 512Mi
          livenessProbe:
            httpGet:
              path: /health
              port: 80
            initialDelaySeconds: 30
            periodSeconds: 60
          readinessProbe:
            httpGet:
              path: /health
              port: 80
            initialDelaySeconds: 5
            periodSeconds: 10
```

### Azure Deployment

#### Container Instances

```yaml
# azure/container-instances.yaml
apiVersion: 2019-12-01
location: eastus
name: soul-collector-group
properties:
  containers:
    - name: soul-collector-cli
      properties:
        image: your-registry.azurecr.io/soul-collector:latest
        resources:
          requests:
            cpu: 0.5
            memoryInGb: 0.5
        environmentVariables:
          - name: SOUL_COLLECTOR_FORMAT
            value: json
          - name: SOUL_COLLECTOR_INTERVAL
            value: "5000"
        volumeMounts:
          - name: logs
            mountPath: /var/log/soul-collector
    - name: soul-collector-web
      properties:
        image: your-registry.azurecr.io/soul-collector-web:latest
        resources:
          requests:
            cpu: 0.5
            memoryInGb: 0.5
        ports:
          - protocol: TCP
            port: 80
  osType: Linux
  restartPolicy: Always
  ipAddress:
    type: Public
    ports:
      - protocol: TCP
        port: 80
    dnsNameLabel: soul-collector-monitoring
  volumes:
    - name: logs
      azureFile:
        shareName: soul-collector-logs
        storageAccountName: your-storage-account
        storageAccountKey: your-storage-key
tags:
  Environment: Production
  Application: SoulCollector
```

## Enterprise Deployment

### High Availability Setup

#### Load Balancer Configuration

```nginx
# /etc/nginx/nginx.conf
upstream soul_collector_web {
    least_conn;
    server web1.internal:80 max_fails=3 fail_timeout=30s;
    server web2.internal:80 max_fails=3 fail_timeout=30s;
    server web3.internal:80 max_fails=3 fail_timeout=30s backup;
}

server {
    listen 443 ssl http2;
    server_name monitoring.company.com;

    # SSL configuration
    ssl_certificate /etc/ssl/certs/monitoring.company.com.crt;
    ssl_certificate_key /etc/ssl/private/monitoring.company.com.key;

    # Load balancing
    location / {
        proxy_pass http://soul_collector_web;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Health checks
        proxy_next_upstream error timeout invalid_header http_500 http_502 http_503;
        proxy_connect_timeout 5s;
        proxy_send_timeout 10s;
        proxy_read_timeout 10s;
    }

    # Health check endpoint
    location /health {
        access_log off;
        return 200 "healthy\n";
        add_header Content-Type text/plain;
    }
}
```

#### Database Integration

```yaml
# docker-compose.enterprise.yml
version: "3.8"

services:
  soul-collector-cli:
    image: soul-collector:latest
    deploy:
      replicas: 3
      restart_policy:
        condition: on-failure
        delay: 5s
        max_attempts: 3
    environment:
      - DATABASE_URL=postgresql://user:pass@postgres:5432/soul_collector
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - redis
    networks:
      - monitoring

  postgres:
    image: postgres:15
    environment:
      - POSTGRES_DB=soul_collector
      - POSTGRES_USER=soul_collector
      - POSTGRES_PASSWORD=secure_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
    networks:
      - monitoring

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    networks:
      - monitoring

  prometheus:
    image: prom/prometheus:latest
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus_data:/prometheus
    networks:
      - monitoring

  grafana:
    image: grafana/grafana:latest
    ports:
      - "3000:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin_password
    volumes:
      - grafana_data:/var/lib/grafana
      - ./grafana/dashboards:/etc/grafana/provisioning/dashboards
    networks:
      - monitoring

volumes:
  postgres_data:
  redis_data:
  prometheus_data:
  grafana_data:

networks:
  monitoring:
    driver: bridge
```

### Monitoring and Alerting

#### Prometheus Configuration

```yaml
# prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - "soul_collector_rules.yml"

alerting:
  alertmanagers:
    - static_configs:
        - targets:
            - alertmanager:9093

scrape_configs:
  - job_name: "soul-collector"
    static_configs:
      - targets: ["soul-collector:8080"]
    scrape_interval: 30s
    metrics_path: /metrics

  - job_name: "soul-collector-web"
    static_configs:
      - targets: ["soul-collector-web:80"]
    scrape_interval: 60s
    metrics_path: /health
```

#### Alert Rules

```yaml
# soul_collector_rules.yml
groups:
  - name: soul_collector_alerts
    rules:
      - alert: SoulCollectorDown
        expr: up{job="soul-collector"} == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "Soul Collector instance is down"
          description: "Soul Collector instance {{ $labels.instance }} has been down for more than 1 minute."

      - alert: HighCPUUsage
        expr: soul_collector_cpu_usage_percent > 90
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High CPU usage detected"
          description: "CPU usage is above 90% for more than 5 minutes on {{ $labels.instance }}."

      - alert: HighMemoryUsage
        expr: soul_collector_memory_usage_percent > 95
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "High memory usage detected"
          description: "Memory usage is above 95% for more than 2 minutes on {{ $labels.instance }}."
```

This deployment guide provides comprehensive coverage for deploying Soul Collector in various environments, from simple single-server setups to enterprise-grade high-availability configurations. Choose the deployment strategy that best fits your infrastructure requirements and scale.
