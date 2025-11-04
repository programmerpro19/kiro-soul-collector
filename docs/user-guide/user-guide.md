# Soul Collector - User Guide

This comprehensive guide covers all features and functionality of the Soul Collector: Data-Mancy Bridge system monitoring application.

## Table of Contents

1. [Getting Started](#getting-started)
2. [CLI Tool Usage](#cli-tool-usage)
3. [Web Interface Usage](#web-interface-usage)
4. [System Metrics](#system-metrics)
5. [Process Monitoring](#process-monitoring)
6. [Data Export and Integration](#data-export-and-integration)
7. [Configuration](#configuration)
8. [Advanced Features](#advanced-features)
9. [Best Practices](#best-practices)

## Getting Started

Soul Collector provides comprehensive system monitoring through two interfaces:

- **CLI Tool**: Perfect for scripting, automation, and server monitoring
- **Web Interface**: Visual dashboard with retro-CRT styling for interactive monitoring

Both interfaces provide the same core functionality with different presentation methods.

### First Run

After installation, verify everything works:

```bash
# CLI tool
soul-collector --version
soul-collector snapshot

# Web interface
# Open your browser to the deployed URL or localhost:3000
```

## CLI Tool Usage

### Basic Commands

#### System Snapshot

Take a one-time snapshot of all system metrics:

```bash
# Basic snapshot
soul-collector snapshot

# JSON output
soul-collector snapshot --format json

# Save to file
soul-collector snapshot --output system-snapshot.json
```

#### Real-time Monitoring

Monitor system metrics continuously:

```bash
# Default monitoring (1-second intervals)
soul-collector monitor

# Custom interval (in milliseconds)
soul-collector monitor --interval 2000

# Monitor for specific duration
timeout 60s soul-collector monitor --interval 1000
```

#### Process Monitoring

Track individual process resource usage:

```bash
# Enable process monitoring
soul-collector monitor --processes

# Set resource thresholds
soul-collector monitor --processes --cpu-threshold 80 --memory-threshold 90

# Monitor specific processes
soul-collector monitor --processes --filter "chrome,firefox,code"
```

### Output Formats

#### Table Format (Default)

Human-readable table output perfect for terminal viewing:

```bash
soul-collector snapshot
```

```
╭─────────────────────────────────────────────────────────╮
│                    System Metrics                      │
├─────────────────────────────────────────────────────────┤
│ Timestamp: 2024-11-04 13:30:45 UTC                    │
│ Collection Time: 245ms                                  │
╰─────────────────────────────────────────────────────────╯

CPU Usage (12 cores):
Core 0:  ████████████████████████████████████████ 45.2%
Core 1:  ██████████████████████████████████ 38.7%
...

Memory Usage:
Total:     24.0 GB
Used:      15.8 GB (65.8%)
Available: 8.2 GB
Swap:      4.0 GB (61.2% used)
```

#### JSON Format

Structured data perfect for automation and integration:

```bash
soul-collector snapshot --format json
```

```json
{
  "timestamp": 1699123456789,
  "metadata": {
    "collection_time_ms": 245.0,
    "metrics_count": 25,
    "library_version": "0.1.0",
    "platform": "linux"
  },
  "cpu_usage": [45.2, 38.7, 52.1, 41.9],
  "memory": {
    "total": 25769803776,
    "used": 16985260032,
    "available": 8784543744,
    "usage_percentage": 65.91
  },
  "disk": [...],
  "network": [...],
  "gpu": {...},
  "system_info": {...},
  "processes": [...],
  "high_usage_alerts": [...]
}
```

#### CSV Format

Tabular data for spreadsheet analysis:

```bash
soul-collector monitor --format csv --output metrics.csv
```

### Command-Line Options

#### Global Options

```bash
--version, -V          Show version information
--help, -h             Show help message
--config <FILE>        Use custom configuration file
--verbose, -v          Enable verbose output
--quiet, -q            Suppress non-essential output
```

#### Monitoring Options

```bash
--interval <MS>        Set monitoring interval in milliseconds (default: 1000)
--output <FILE>        Save output to file
--format <FORMAT>      Output format: table, json, csv (default: table)
--metrics <LIST>       Comma-separated list of metrics to collect
--log-rotation-size    Maximum log file size before rotation
--log-retention-days   Number of days to retain log files
```

#### Process Monitoring Options

```bash
--processes            Enable process monitoring
--cpu-threshold <PCT>  CPU usage threshold for alerts (default: 80)
--memory-threshold <PCT> Memory usage threshold for alerts (default: 90)
--disk-threshold <PCT> Disk usage threshold for alerts (default: 95)
--filter <NAMES>       Monitor only specified process names
--top <N>              Show top N processes by resource usage
```

### Examples

#### Basic System Monitoring

```bash
# Monitor system every 5 seconds, save to JSON
soul-collector monitor --interval 5000 --format json --output system-metrics.json

# Take snapshot and show only CPU and memory
soul-collector snapshot --metrics cpu,memory

# Monitor with high verbosity
soul-collector monitor --verbose --interval 2000
```

#### Process Monitoring

```bash
# Monitor processes with custom thresholds
soul-collector monitor --processes --cpu-threshold 70 --memory-threshold 85

# Monitor specific applications
soul-collector monitor --processes --filter "chrome,firefox,code,docker"

# Show top 10 processes by CPU usage
soul-collector monitor --processes --top 10 --format json
```

#### Automation and Scripting

```bash
# Cron job for hourly system snapshots
0 * * * * /usr/local/bin/soul-collector snapshot --format json >> /var/log/system-metrics.log

# System health check script
#!/bin/bash
METRICS=$(soul-collector snapshot --format json)
CPU_USAGE=$(echo "$METRICS" | jq '.cpu_usage | add / length')
if (( $(echo "$CPU_USAGE > 90" | bc -l) )); then
    echo "High CPU usage detected: $CPU_USAGE%"
    # Send alert
fi
```

## Web Interface Usage

### Dashboard Overview

The web interface provides a comprehensive dashboard with real-time system monitoring:

#### Main Components

1. **Theme Switcher**: Toggle between Retro Green and Kiro Purple Ghost themes
2. **Metrics Grid**: Responsive grid showing all system metrics
3. **Process Monitor**: Scrollable list of running processes
4. **Alert Panel**: High resource usage notifications
5. **Log Viewer**: System monitoring logs and events

### Theme System

#### Retro Green Theme

- Classic terminal green-on-black color scheme
- Subtle scanline effects
- Phosphor glow on text elements
- Minimal screen flicker animation

#### Kiro Purple Ghost Theme

- Purple-on-dark color scheme with ghostly effects
- Enhanced glitch effects on interactive elements
- Stronger phosphor glow
- More pronounced screen effects

#### Theme Switching

- Click the theme switcher in the top navigation
- Swipe left/right on mobile devices
- Theme preference is saved automatically
- Changes apply instantly across all components

### Responsive Design

The interface adapts to different screen sizes:

#### Mobile (320px - 767px)

- Single-column layout
- Touch-friendly controls (44px minimum)
- Swipe gestures for theme switching
- Collapsible metric sections
- Optimized scrolling with momentum

#### Tablet (768px - 1023px)

- Two-column grid layout
- Larger touch targets
- Side-by-side metric displays
- Enhanced hover interactions

#### Desktop (1024px - 1439px)

- Three-column grid layout
- Keyboard navigation support
- Context menus on right-click
- Resizable panels

#### Wide Screen (1440px+)

- Four-column grid layout
- Maximum information density
- Multi-window support
- Advanced desktop features

### Metrics Display

#### CPU Monitor

- Real-time usage per core
- Average CPU usage
- Load average (when available)
- Temperature monitoring
- Interactive core selection

#### Memory Display

- Total, used, and available RAM
- Swap usage
- Memory breakdown (cached, buffers)
- Usage trends over time
- Memory pressure indicators

#### Disk Monitor

- Usage for all mounted drives
- Read/write I/O statistics
- Operations per second
- File system information
- Removable drive detection

#### Network Display

- Traffic for all interfaces
- Bytes sent/received rates
- Packet statistics
- Error rates
- Interface status and speed

#### GPU Monitor

- GPU utilization percentage
- Memory usage
- Temperature (when available)
- Power consumption
- Clock speeds

#### System Information

- Operating system details
- Kernel version
- Hostname and uptime
- Process counts
- Load averages

### Process Monitoring

#### Process List

- Comprehensive list of all running processes
- Sortable by CPU, memory, PID, name
- Search and filter functionality
- Process hierarchy display
- Resource usage bars

#### Process Details

- Command line arguments
- Parent process information
- Thread count
- Start time
- Process status

#### High Usage Alerts

- Configurable thresholds
- Real-time notifications
- Alert history
- Dismissible alerts
- Severity levels

### Data Export

#### Export Formats

- JSON: Structured data for APIs
- CSV: Spreadsheet-compatible format
- Text: Human-readable logs

#### Export Options

- Current snapshot
- Historical data (when available)
- Filtered data by time range
- Process-specific data
- Alert history

## System Metrics

### CPU Metrics

#### Collected Data

- **Per-core usage**: Individual CPU core utilization percentages
- **Average usage**: Overall CPU utilization across all cores
- **Load average**: System load over 1, 5, and 15-minute intervals
- **Context switches**: Number of context switches per second
- **Interrupts**: Hardware and software interrupts per second

#### Understanding CPU Data

- **Usage Percentage**: Time spent executing non-idle tasks
- **Load Average**: Number of processes waiting for CPU time
- **High Usage Indicators**: Sustained >80% usage may indicate bottlenecks

### Memory Metrics

#### Collected Data

- **Total RAM**: Physical memory installed in the system
- **Used Memory**: Currently allocated memory
- **Available Memory**: Memory available for new processes
- **Free Memory**: Completely unused memory
- **Cached Memory**: File system cache
- **Buffer Memory**: I/O buffers
- **Swap Usage**: Virtual memory usage

#### Memory Types

- **Physical RAM**: Fast system memory
- **Swap Space**: Disk-based virtual memory
- **Shared Memory**: Memory shared between processes
- **Kernel Memory**: Memory used by the operating system

### Disk Metrics

#### Collected Data

- **Disk Usage**: Space used vs. available for each mount point
- **Read/Write Bytes**: Data transfer rates
- **Read/Write Operations**: I/O operations per second
- **Queue Depth**: Number of pending I/O operations
- **Service Time**: Average time per I/O operation

#### File System Information

- **Mount Points**: Where file systems are mounted
- **File System Type**: ext4, NTFS, APFS, etc.
- **Device Information**: Physical device names
- **Removable Detection**: USB drives, external storage

### Network Metrics

#### Collected Data

- **Interface Traffic**: Bytes sent/received per interface
- **Packet Counts**: Packets transmitted/received
- **Error Rates**: Network errors and dropped packets
- **Interface Speed**: Link speed when available
- **Interface Status**: Up/down status

#### Network Interfaces

- **Ethernet**: Wired network connections
- **WiFi**: Wireless network connections
- **Loopback**: Local system communication
- **Virtual**: VPN, Docker, VM interfaces

### GPU Metrics

#### Collected Data

- **GPU Utilization**: Percentage of GPU compute usage
- **Memory Usage**: GPU memory allocation
- **Temperature**: GPU temperature sensors
- **Power Usage**: Power consumption
- **Clock Speeds**: GPU and memory clock frequencies

#### GPU Types

- **Integrated**: CPU-integrated graphics
- **Discrete**: Dedicated graphics cards
- **Multiple GPUs**: Support for multi-GPU systems

### System Information

#### Collected Data

- **Operating System**: OS name and version
- **Kernel Version**: System kernel information
- **Hostname**: System network name
- **Uptime**: Time since last boot
- **Boot Time**: System startup timestamp
- **Architecture**: CPU architecture (x86_64, ARM64)
- **Process Count**: Total number of running processes

## Process Monitoring

### Process Information

#### Basic Process Data

- **Process ID (PID)**: Unique process identifier
- **Process Name**: Executable name
- **Command Line**: Full command with arguments
- **Parent PID**: Parent process identifier
- **User**: Process owner
- **Start Time**: When the process started
- **Status**: Running, sleeping, stopped, zombie

#### Resource Usage

- **CPU Usage**: Percentage of CPU time used
- **Memory Usage**: RAM consumption in bytes
- **Memory Percentage**: Percentage of total system memory
- **Disk I/O**: Read/write operations and bytes
- **Network I/O**: Network traffic (when available)
- **Thread Count**: Number of threads

### Process Filtering and Sorting

#### Sorting Options

- **CPU Usage**: Highest CPU consumers first
- **Memory Usage**: Highest memory consumers first
- **Process Name**: Alphabetical order
- **PID**: Numerical order
- **Start Time**: Newest or oldest first

#### Filtering Options

- **Process Name**: Filter by executable name
- **User**: Filter by process owner
- **CPU Threshold**: Show only high CPU usage processes
- **Memory Threshold**: Show only high memory usage processes
- **Status**: Filter by process status

### High Usage Alerts

#### Alert Triggers

- **CPU Threshold**: Process exceeds CPU usage limit
- **Memory Threshold**: Process exceeds memory usage limit
- **Disk I/O Threshold**: Process exceeds disk I/O limit
- **Duration**: Sustained high usage over time

#### Alert Information

- **Process Details**: Name, PID, resource usage
- **Threshold Exceeded**: Which limit was crossed
- **Duration**: How long the condition persisted
- **Severity**: Warning, critical levels
- **Timestamp**: When the alert was triggered

#### Alert Management

- **Dismissal**: Mark alerts as acknowledged
- **History**: View past alerts
- **Configuration**: Adjust thresholds
- **Notifications**: Enable/disable alert types

## Data Export and Integration

### Export Formats

#### JSON Export

Perfect for API integration and programmatic processing:

```json
{
  "export_info": {
    "timestamp": "2024-11-04T13:30:45Z",
    "format": "json",
    "version": "0.1.0"
  },
  "metrics": {
    "cpu": {...},
    "memory": {...},
    "disk": [...],
    "network": [...],
    "processes": [...]
  }
}
```

#### CSV Export

Ideal for spreadsheet analysis and data visualization:

```csv
timestamp,cpu_avg,memory_used,memory_total,disk_used,network_rx,network_tx
2024-11-04T13:30:45Z,45.2,16985260032,25769803776,344558304878,1048576000,524288000
```

#### Text Export

Human-readable format for logs and reports:

```
Soul Collector System Report
Generated: 2024-11-04 13:30:45 UTC

CPU Usage: 45.2% average across 12 cores
Memory: 15.8 GB used of 24.0 GB total (65.8%)
Disk: 321 GB used of 461 GB total (69.7%)
Network: 1.0 MB/s received, 512 KB/s transmitted
```

### Integration Examples

#### Prometheus Integration

Export metrics in Prometheus format:

```bash
# Create Prometheus exporter script
#!/bin/bash
while true; do
    soul-collector snapshot --format json | \
    jq -r '
        "# HELP cpu_usage_percent CPU usage percentage",
        "# TYPE cpu_usage_percent gauge",
        ("cpu_usage_percent " + (.cpu_usage | add / length | tostring)),
        "# HELP memory_usage_bytes Memory usage in bytes",
        "# TYPE memory_usage_bytes gauge",
        ("memory_usage_bytes " + (.memory.used | tostring))
    ' > /var/lib/prometheus/soul_collector.prom
    sleep 30
done
```

#### Grafana Dashboard

Create Grafana dashboard using JSON data:

```json
{
  "dashboard": {
    "title": "Soul Collector Metrics",
    "panels": [
      {
        "title": "CPU Usage",
        "type": "graph",
        "targets": [
          {
            "expr": "cpu_usage_percent",
            "legendFormat": "CPU Usage %"
          }
        ]
      }
    ]
  }
}
```

#### InfluxDB Integration

Send metrics to InfluxDB:

```bash
#!/bin/bash
METRICS=$(soul-collector snapshot --format json)
CPU_USAGE=$(echo "$METRICS" | jq '.cpu_usage | add / length')
MEMORY_USED=$(echo "$METRICS" | jq '.memory.used')

curl -i -XPOST 'http://localhost:8086/write?db=system_metrics' \
  --data-binary "cpu_usage value=$CPU_USAGE
memory_used value=$MEMORY_USED"
```

## Configuration

### CLI Configuration File

Create `~/.config/soul-collector/config.toml`:

```toml
[general]
# Default output format
output_format = "json"
# Default monitoring interval in milliseconds
default_interval = 1000
# Enable verbose logging
verbose = false

[monitoring]
# Metrics to collect by default
default_metrics = ["cpu", "memory", "disk", "network", "gpu", "system"]
# Maximum collection time before timeout
collection_timeout_ms = 5000
# Enable process monitoring by default
enable_processes = false

[thresholds]
# CPU usage thresholds (percentage)
cpu_warning = 70.0
cpu_critical = 90.0
# Memory usage thresholds (percentage)
memory_warning = 80.0
memory_critical = 95.0
# Disk usage thresholds (percentage)
disk_warning = 85.0
disk_critical = 95.0

[output]
# Timestamp format: iso8601, unix, custom
timestamp_format = "iso8601"
# Include collection metadata
include_metadata = true
# Pretty-print JSON output
pretty_json = true
# Compress log files
compress_logs = true

[logging]
# Log level: error, warn, info, debug, trace
log_level = "info"
# Log file location
log_file = "~/.local/share/soul-collector/logs/soul-collector.log"
# Maximum log file size before rotation
max_log_size = "10MB"
# Number of rotated log files to keep
log_retention_count = 5
# Number of days to retain logs
log_retention_days = 30

[processes]
# Default process sorting: cpu, memory, name, pid
default_sort = "cpu"
# Number of top processes to show
top_count = 20
# Process name filters (regex supported)
name_filters = []
# User filters
user_filters = []
```

### Environment Variables

Override configuration with environment variables:

```bash
# Output format
export SOUL_COLLECTOR_FORMAT=json

# Monitoring interval
export SOUL_COLLECTOR_INTERVAL=2000

# Enable process monitoring
export SOUL_COLLECTOR_PROCESSES=true

# Set thresholds
export SOUL_COLLECTOR_CPU_THRESHOLD=80
export SOUL_COLLECTOR_MEMORY_THRESHOLD=90

# Log level
export SOUL_COLLECTOR_LOG_LEVEL=debug

# Configuration file location
export SOUL_COLLECTOR_CONFIG=/path/to/config.toml
```

### Web Interface Configuration

The web interface uses browser localStorage for configuration:

```javascript
// Theme preference
localStorage.setItem("soul-collector-theme", "kiro-purple-ghost");

// Metric refresh interval
localStorage.setItem("soul-collector-interval", "1000");

// Process monitoring settings
localStorage.setItem(
  "soul-collector-process-thresholds",
  JSON.stringify({
    cpu: 80,
    memory: 90,
    disk: 95,
  })
);
```

## Advanced Features

### Custom Metrics Collection

#### Selective Metric Collection

Collect only specific metrics for better performance:

```bash
# CPU and memory only
soul-collector monitor --metrics cpu,memory

# Exclude GPU metrics
soul-collector monitor --metrics cpu,memory,disk,network,system
```

#### Custom Collection Intervals

Different intervals for different use cases:

```bash
# High-frequency monitoring (every 100ms)
soul-collector monitor --interval 100

# Low-frequency monitoring (every 30 seconds)
soul-collector monitor --interval 30000

# Variable interval based on system load
#!/bin/bash
while true; do
    LOAD=$(uptime | awk '{print $10}' | sed 's/,//')
    if (( $(echo "$LOAD > 2.0" | bc -l) )); then
        INTERVAL=500  # High load: monitor more frequently
    else
        INTERVAL=2000  # Normal load: standard interval
    fi
    timeout 10s soul-collector monitor --interval $INTERVAL
done
```

### Process Monitoring Advanced Features

#### Process Hierarchy Tracking

Track parent-child process relationships:

```bash
# Show process tree
soul-collector monitor --processes --show-tree

# Monitor process families
soul-collector monitor --processes --filter "chrome" --include-children
```

#### Resource Limit Monitoring

Monitor processes approaching system limits:

```bash
# Monitor processes near memory limits
soul-collector monitor --processes --memory-threshold 90 --alert-on-approach

# Track file descriptor usage
soul-collector monitor --processes --track-fds
```

### Performance Optimization

#### Efficient Monitoring

Optimize for different scenarios:

```bash
# Server monitoring (minimal overhead)
soul-collector monitor --interval 5000 --metrics cpu,memory,disk --format json

# Development monitoring (detailed information)
soul-collector monitor --interval 1000 --processes --verbose

# Embedded systems (minimal resource usage)
soul-collector monitor --interval 10000 --metrics cpu,memory --quiet
```

#### Batch Processing

Process multiple snapshots efficiently:

```bash
# Collect multiple snapshots
for i in {1..10}; do
    soul-collector snapshot --format json >> batch-metrics.jsonl
    sleep 60
done

# Analyze batch data
jq -s 'map(.cpu_usage | add / length) | add / length' batch-metrics.jsonl
```

### Integration Patterns

#### Microservices Monitoring

Monitor containerized applications:

```bash
# Docker container monitoring
docker run --rm -v /proc:/host/proc:ro -v /sys:/host/sys:ro \
  soul-collector monitor --interval 5000 --format json

# Kubernetes pod monitoring
kubectl exec -it monitoring-pod -- soul-collector snapshot --format json
```

#### CI/CD Integration

Use in continuous integration pipelines:

```bash
# Performance regression testing
#!/bin/bash
BASELINE=$(cat baseline-metrics.json | jq '.cpu_usage | add / length')
CURRENT=$(soul-collector snapshot --format json | jq '.cpu_usage | add / length')

if (( $(echo "$CURRENT > $BASELINE * 1.2" | bc -l) )); then
    echo "Performance regression detected!"
    exit 1
fi
```

#### Alert System Integration

Connect with monitoring systems:

```bash
# PagerDuty integration
#!/bin/bash
METRICS=$(soul-collector snapshot --format json)
CPU_USAGE=$(echo "$METRICS" | jq '.cpu_usage | add / length')

if (( $(echo "$CPU_USAGE > 90" | bc -l) )); then
    curl -X POST https://events.pagerduty.com/v2/enqueue \
      -H 'Content-Type: application/json' \
      -d '{
        "routing_key": "YOUR_ROUTING_KEY",
        "event_action": "trigger",
        "payload": {
          "summary": "High CPU usage detected",
          "severity": "critical",
          "custom_details": {"cpu_usage": "'$CPU_USAGE'%"}
        }
      }'
fi
```

## Best Practices

### Monitoring Strategy

#### Baseline Establishment

Establish performance baselines:

```bash
# Collect baseline data during normal operation
for i in {1..100}; do
    soul-collector snapshot --format json >> baseline-$(date +%Y%m%d).jsonl
    sleep 300  # Every 5 minutes
done

# Calculate baseline statistics
jq -s 'map(.cpu_usage | add / length) | {
    min: min,
    max: max,
    avg: (add / length),
    p95: sort[length * 0.95 | floor]
}' baseline-*.jsonl
```

#### Threshold Setting

Set appropriate alert thresholds:

- **CPU**: 70% warning, 90% critical
- **Memory**: 80% warning, 95% critical
- **Disk**: 85% warning, 95% critical
- **Network**: Based on interface capacity

#### Monitoring Frequency

Choose appropriate intervals:

- **Production servers**: 30-60 seconds
- **Development systems**: 5-10 seconds
- **Embedded systems**: 2-5 minutes
- **High-performance systems**: 1-5 seconds

### Data Management

#### Log Rotation

Implement proper log rotation:

```bash
# Logrotate configuration
cat > /etc/logrotate.d/soul-collector << EOF
/var/log/soul-collector/*.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    create 644 soul-collector soul-collector
    postrotate
        systemctl reload soul-collector
    endscript
}
EOF
```

#### Data Retention

Manage historical data:

```bash
# Archive old metrics
find /var/log/soul-collector -name "*.log" -mtime +30 -exec gzip {} \;
find /var/log/soul-collector -name "*.gz" -mtime +90 -delete

# Database cleanup for integrated systems
# (Example for InfluxDB)
influx -execute "DROP SERIES FROM system_metrics WHERE time < now() - 90d"
```

### Security Considerations

#### Access Control

Secure monitoring data:

```bash
# Restrict file permissions
chmod 600 ~/.config/soul-collector/config.toml
chmod 700 ~/.local/share/soul-collector/

# Use dedicated monitoring user
sudo useradd -r -s /bin/false soul-collector
sudo chown -R soul-collector:soul-collector /opt/soul-collector/
```

#### Network Security

Secure web interface deployment:

```nginx
# Nginx configuration for web interface
server {
    listen 443 ssl http2;
    server_name monitoring.example.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header Referrer-Policy strict-origin-when-cross-origin;

    # Authentication
    auth_basic "Soul Collector Monitoring";
    auth_basic_user_file /etc/nginx/.htpasswd;

    location / {
        root /var/www/soul-collector;
        try_files $uri $uri/ /index.html;
    }
}
```

### Performance Optimization

#### System Impact Minimization

Reduce monitoring overhead:

```bash
# Use nice/ionice for lower priority
nice -n 10 ionice -c 3 soul-collector monitor --interval 5000

# Limit CPU usage with cgroups
echo $$ > /sys/fs/cgroup/cpu/monitoring/cgroup.procs
echo 10000 > /sys/fs/cgroup/cpu/monitoring/cpu.cfs_quota_us  # 10% CPU limit
```

#### Resource Optimization

Optimize for different environments:

```bash
# Minimal resource usage
soul-collector monitor \
  --interval 10000 \
  --metrics cpu,memory \
  --format json \
  --quiet \
  --output /dev/null  # Discard output if not needed

# Maximum information gathering
soul-collector monitor \
  --interval 1000 \
  --processes \
  --verbose \
  --format json \
  --output detailed-metrics.log
```

This comprehensive user guide covers all aspects of using Soul Collector effectively. For additional help, consult the troubleshooting guide or reach out to the community support channels.
