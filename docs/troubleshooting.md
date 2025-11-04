# Soul Collector - Troubleshooting Guide

This guide helps you diagnose and resolve common issues with the Soul Collector system monitoring application.

## Table of Contents

1. [Installation Issues](#installation-issues)
2. [CLI Tool Problems](#cli-tool-problems)
3. [Web Interface Issues](#web-interface-issues)
4. [Performance Problems](#performance-problems)
5. [Data Collection Issues](#data-collection-issues)
6. [Integration Problems](#integration-problems)
7. [Platform-Specific Issues](#platform-specific-issues)
8. [Error Messages](#error-messages)
9. [Getting Help](#getting-help)

## Installation Issues

### CLI Tool Installation Problems

#### "cargo install" Fails

**Problem**: `cargo install soul-core-cli` fails with compilation errors.

**Solutions**:

```bash
# Update Rust toolchain
rustup update stable

# Clear cargo cache
cargo clean
rm -rf ~/.cargo/registry/cache

# Install with verbose output to see detailed errors
cargo install soul-core-cli --verbose

# Install specific version
cargo install soul-core-cli --version 0.1.0
```

#### Missing System Dependencies

**Problem**: Compilation fails due to missing system libraries.

**Solutions**:

**Ubuntu/Debian**:

```bash
sudo apt-get update
sudo apt-get install build-essential pkg-config libssl-dev
```

**CentOS/RHEL**:

```bash
sudo yum groupinstall "Development Tools"
sudo yum install openssl-devel
```

**macOS**:

```bash
# Install Xcode command line tools
xcode-select --install

# Install Homebrew if needed
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

#### Binary Not Found After Installation

**Problem**: `soul-collector: command not found` after successful installation.

**Solutions**:

```bash
# Check if cargo bin directory is in PATH
echo $PATH | grep -q "$HOME/.cargo/bin" || echo "Cargo bin not in PATH"

# Add cargo bin to PATH
echo 'export PATH="$HOME/.cargo/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc

# For zsh users
echo 'export PATH="$HOME/.cargo/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc

# Verify installation location
which soul-collector
ls -la ~/.cargo/bin/soul-collector
```

### Web Interface Installation Problems

#### WASM Build Failures

**Problem**: WebAssembly compilation fails during web interface build.

**Solutions**:

```bash
# Install wasm-pack
curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh

# Add WASM target
rustup target add wasm32-unknown-unknown

# Clean and rebuild
cd soul-core-cli
cargo clean
wasm-pack build --target web --features wasm

# Check for specific error messages
wasm-pack build --target web --features wasm --verbose
```

#### Node.js/npm Issues

**Problem**: npm install or build commands fail.

**Solutions**:

```bash
# Update Node.js and npm
nvm install --lts
nvm use --lts

# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Use specific npm version
npm install -g npm@9

# Check for permission issues
sudo chown -R $(whoami) ~/.npm
```

## CLI Tool Problems

### Permission Errors

#### "Permission denied" When Running

**Problem**: Cannot execute the binary or access system resources.

**Solutions**:

```bash
# Make binary executable
chmod +x /path/to/soul-collector

# For system-wide installation
sudo chmod +x /usr/local/bin/soul-collector

# On Linux, grant capabilities for system metrics
sudo setcap cap_sys_admin+ep /usr/local/bin/soul-collector

# Run with sudo if necessary (not recommended for regular use)
sudo soul-collector snapshot
```

#### Cannot Access System Metrics

**Problem**: Some metrics show as unavailable or zero.

**Solutions**:

```bash
# Check if running with sufficient privileges
soul-collector snapshot --verbose

# On Linux, check /proc and /sys accessibility
ls -la /proc/stat /proc/meminfo /sys/class/thermal/

# For Docker containers, mount host proc/sys
docker run -v /proc:/host/proc:ro -v /sys:/host/sys:ro your-image

# Check SELinux/AppArmor restrictions
getenforce  # SELinux
sudo aa-status  # AppArmor
```

### Output and Formatting Issues

#### Garbled or Missing Output

**Problem**: Output is corrupted, incomplete, or not displaying correctly.

**Solutions**:

```bash
# Check terminal encoding
echo $LANG
export LANG=en_US.UTF-8

# Use explicit output format
soul-collector snapshot --format json

# Redirect to file to check raw output
soul-collector snapshot > output.txt
cat output.txt

# Check for terminal size issues
export COLUMNS=120
export LINES=40
```

#### JSON Output Invalid

**Problem**: JSON output cannot be parsed.

**Solutions**:

```bash
# Validate JSON output
soul-collector snapshot --format json | jq .

# Check for mixed output (stdout/stderr)
soul-collector snapshot --format json 2>/dev/null | jq .

# Use quiet mode to suppress warnings
soul-collector snapshot --format json --quiet

# Save to file and validate
soul-collector snapshot --format json --output test.json
jq . test.json
```

### Performance Issues

#### High CPU Usage

**Problem**: soul-collector consumes excessive CPU resources.

**Solutions**:

```bash
# Increase monitoring interval
soul-collector monitor --interval 5000

# Monitor fewer metrics
soul-collector monitor --metrics cpu,memory

# Use lower process priority
nice -n 10 soul-collector monitor

# Limit with cgroups (Linux)
echo $$ > /sys/fs/cgroup/cpu/monitoring/cgroup.procs
```

#### High Memory Usage

**Problem**: Memory consumption grows over time.

**Solutions**:

```bash
# Enable log rotation
soul-collector monitor --log-rotation-size 5MB

# Reduce log retention
soul-collector monitor --log-retention-days 7

# Monitor memory usage
while true; do
    ps aux | grep soul-collector
    sleep 60
done

# Use memory profiling (if available)
valgrind --tool=memcheck soul-collector snapshot
```

## Web Interface Issues

### WASM Loading Problems

#### "Failed to load WASM module"

**Problem**: WebAssembly module fails to initialize.

**Solutions**:

1. **Check browser compatibility**:

   - Chrome 57+ ✓
   - Firefox 52+ ✓
   - Safari 11+ ✓
   - Edge 16+ ✓

2. **Verify WASM files**:

```bash
# Check if WASM files exist
ls -la dist/wasm/soul_core_bg.wasm
file dist/wasm/soul_core_bg.wasm

# Verify file size (should be > 100KB)
du -h dist/wasm/soul_core_bg.wasm
```

3. **Check server configuration**:

```nginx
# Nginx - ensure WASM MIME type
location ~* \.wasm$ {
    add_header Content-Type application/wasm;
}
```

```apache
# Apache - add to .htaccess
AddType application/wasm .wasm
```

4. **Check browser console**:
   - Open Developer Tools (F12)
   - Look for CORS errors
   - Check Network tab for failed requests

#### CORS Errors

**Problem**: Cross-Origin Resource Sharing errors prevent WASM loading.

**Solutions**:

```bash
# Serve from same origin
npx serve dist --cors

# Configure server headers
# Nginx
add_header Access-Control-Allow-Origin "*";
add_header Access-Control-Allow-Methods "GET, POST, OPTIONS";

# Apache
Header set Access-Control-Allow-Origin "*"
Header set Access-Control-Allow-Methods "GET, POST, OPTIONS"
```

### Theme and Display Issues

#### Theme Not Loading

**Problem**: CRT effects or theme colors not displaying correctly.

**Solutions**:

1. **Clear browser cache**:

   - Hard refresh: Ctrl+F5 (Windows/Linux) or Cmd+Shift+R (Mac)
   - Clear localStorage: Developer Tools > Application > Local Storage

2. **Check CSS loading**:

```javascript
// In browser console
console.log(
  getComputedStyle(document.body).getPropertyValue("--color-primary")
);
```

3. **Verify theme persistence**:

```javascript
// Check localStorage
console.log(localStorage.getItem("soul-collector-theme"));

// Reset theme
localStorage.removeItem("soul-collector-theme");
location.reload();
```

#### Responsive Layout Issues

**Problem**: Layout breaks on different screen sizes.

**Solutions**:

1. **Check viewport meta tag**:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
```

2. **Test different screen sizes**:

   - Use browser Developer Tools
   - Test on actual devices
   - Check CSS media queries

3. **Verify CSS Grid support**:

```javascript
// Check browser support
console.log(CSS.supports("display", "grid"));
```

### Data Display Problems

#### Metrics Not Updating

**Problem**: System metrics display but don't update in real-time.

**Solutions**:

1. **Check WASM bridge connection**:

```javascript
// In browser console
console.log(window.wasmBridge);
```

2. **Verify polling interval**:

```javascript
// Check current interval
console.log(localStorage.getItem("soul-collector-interval"));

// Reset to default
localStorage.setItem("soul-collector-interval", "1000");
```

3. **Check for JavaScript errors**:
   - Open Developer Tools
   - Look for errors in Console tab
   - Check Network tab for failed requests

#### Process List Empty

**Problem**: Process monitoring shows no processes.

**Solutions**:

1. **Check WASM permissions**:

   - Some browsers restrict system access
   - Try different browser
   - Check browser security settings

2. **Verify process monitoring is enabled**:

```javascript
// Enable process monitoring
localStorage.setItem("soul-collector-processes", "true");
```

## Performance Problems

### Slow Metric Collection

#### Long Collection Times

**Problem**: Metrics take a long time to collect.

**Solutions**:

```bash
# Check collection time
soul-collector snapshot --verbose

# Test individual metrics
soul-collector snapshot --metrics cpu
soul-collector snapshot --metrics memory
soul-collector snapshot --metrics disk

# Increase timeout
soul-collector snapshot --timeout 10000
```

#### System Becomes Unresponsive

**Problem**: System slows down during monitoring.

**Solutions**:

```bash
# Reduce monitoring frequency
soul-collector monitor --interval 10000

# Use ionice for lower I/O priority
ionice -c 3 soul-collector monitor

# Monitor system impact
top -p $(pgrep soul-collector)
iotop -p $(pgrep soul-collector)
```

### Memory Leaks

#### Growing Memory Usage

**Problem**: Memory usage increases over time.

**Solutions**:

```bash
# Monitor memory usage over time
while true; do
    ps -o pid,vsz,rss,comm -p $(pgrep soul-collector)
    sleep 60
done

# Use memory debugging tools
valgrind --tool=memcheck --leak-check=full soul-collector snapshot

# Check for file descriptor leaks
lsof -p $(pgrep soul-collector) | wc -l
```

## Data Collection Issues

### Missing Metrics

#### GPU Metrics Unavailable

**Problem**: GPU information shows as null or unavailable.

**Solutions**:

```bash
# Check GPU detection
lspci | grep -i vga
nvidia-smi  # For NVIDIA GPUs
lshw -c display  # General GPU info

# Verify drivers
lsmod | grep -i gpu
dmesg | grep -i gpu

# Test with verbose output
soul-collector snapshot --verbose --metrics gpu
```

#### Network Metrics Incomplete

**Problem**: Some network interfaces not showing or missing data.

**Solutions**:

```bash
# Check network interfaces
ip link show
ifconfig -a
cat /proc/net/dev

# Verify permissions
ls -la /sys/class/net/
cat /sys/class/net/*/statistics/rx_bytes

# Test specific interface
soul-collector snapshot --verbose --metrics network
```

### Inaccurate Data

#### CPU Usage Seems Wrong

**Problem**: CPU usage percentages don't match other tools.

**Solutions**:

```bash
# Compare with other tools
top -n 1
htop
cat /proc/stat

# Check calculation method
soul-collector snapshot --verbose --metrics cpu

# Verify over time
soul-collector monitor --interval 1000 --metrics cpu
```

#### Memory Values Inconsistent

**Problem**: Memory values don't match system tools.

**Solutions**:

```bash
# Compare with system tools
free -h
cat /proc/meminfo
vmstat

# Check calculation differences
soul-collector snapshot --verbose --metrics memory

# Understand memory types
# Available vs Free memory differences are normal
```

## Integration Problems

### JSON Parsing Issues

#### Invalid JSON Structure

**Problem**: JSON output cannot be parsed by other tools.

**Solutions**:

```bash
# Validate JSON structure
soul-collector snapshot --format json | python -m json.tool

# Check for mixed output
soul-collector snapshot --format json --quiet 2>/dev/null

# Use jq for validation and formatting
soul-collector snapshot --format json | jq .

# Save to file and inspect
soul-collector snapshot --format json > test.json
hexdump -C test.json | head
```

### API Integration Failures

#### Webhook/API Calls Failing

**Problem**: Integration with external APIs not working.

**Solutions**:

```bash
# Test API endpoint manually
curl -X POST https://your-api.com/metrics \
  -H "Content-Type: application/json" \
  -d "$(soul-collector snapshot --format json)"

# Check network connectivity
ping your-api.com
nslookup your-api.com

# Verify SSL certificates
curl -I https://your-api.com

# Test with verbose curl
curl -v -X POST https://your-api.com/metrics \
  -H "Content-Type: application/json" \
  -d "$(soul-collector snapshot --format json)"
```

## Platform-Specific Issues

### Linux Issues

#### systemd Service Problems

**Problem**: soul-collector service fails to start or crashes.

**Solutions**:

```bash
# Check service status
systemctl status soul-collector

# View service logs
journalctl -u soul-collector -f

# Check service file
cat /etc/systemd/system/soul-collector.service

# Reload systemd configuration
sudo systemctl daemon-reload
sudo systemctl restart soul-collector

# Test service manually
sudo -u soul-collector /usr/local/bin/soul-collector snapshot
```

#### Container Issues

**Problem**: Metrics collection fails in Docker containers.

**Solutions**:

```dockerfile
# Mount host proc and sys
docker run -v /proc:/host/proc:ro -v /sys:/host/sys:ro your-image

# Use host network
docker run --network host your-image

# Grant additional capabilities
docker run --cap-add SYS_ADMIN your-image
```

### macOS Issues

#### Security Restrictions

**Problem**: macOS security features block system access.

**Solutions**:

```bash
# Check Gatekeeper
spctl --status

# Allow unsigned binary (not recommended)
sudo spctl --master-disable

# Sign the binary (for distribution)
codesign -s "Developer ID" soul-collector

# Grant Full Disk Access
# System Preferences > Security & Privacy > Privacy > Full Disk Access
```

#### Permission Dialogs

**Problem**: macOS shows permission dialogs for system access.

**Solutions**:

1. Grant permissions when prompted
2. Check System Preferences > Security & Privacy
3. Add soul-collector to allowed applications
4. Use `sudo` for initial run to establish permissions

### Windows Issues

#### Windows Defender

**Problem**: Windows Defender flags the binary as suspicious.

**Solutions**:

1. Add exclusion in Windows Defender
2. Download from official sources only
3. Verify file signatures
4. Report false positive to Microsoft

#### PowerShell Execution Policy

**Problem**: Cannot run scripts or commands in PowerShell.

**Solutions**:

```powershell
# Check current policy
Get-ExecutionPolicy

# Set policy for current user
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser

# Bypass for single command
powershell -ExecutionPolicy Bypass -Command "soul-collector snapshot"
```

## Error Messages

### Common Error Messages and Solutions

#### "Failed to collect system metrics"

**Causes and Solutions**:

- **Insufficient permissions**: Run with appropriate privileges
- **System API unavailable**: Check OS compatibility
- **Timeout**: Increase collection timeout
- **Resource exhaustion**: Free up system resources

```bash
# Debug with verbose output
soul-collector snapshot --verbose

# Check system resources
free -h
df -h
uptime
```

#### "WASM module initialization failed"

**Causes and Solutions**:

- **Browser incompatibility**: Use supported browser
- **CORS issues**: Configure server properly
- **File corruption**: Re-download/rebuild WASM files
- **Network issues**: Check connectivity

```bash
# Rebuild WASM module
cd soul-core-cli
wasm-pack build --target web --features wasm

# Verify file integrity
sha256sum pkg/soul_core_bg.wasm
```

#### "Process monitoring unavailable"

**Causes and Solutions**:

- **Platform limitations**: Some platforms have restrictions
- **Permission issues**: Need elevated privileges
- **Resource constraints**: System under heavy load

```bash
# Test process access
ps aux | head
cat /proc/*/stat | head

# Check permissions
ls -la /proc/
```

### Debug Mode

#### Enable Verbose Logging

```bash
# CLI tool verbose mode
soul-collector snapshot --verbose

# Set log level
export SOUL_COLLECTOR_LOG_LEVEL=debug
soul-collector snapshot

# Web interface debug mode
# Open browser console and set:
localStorage.setItem('soul-collector-debug', 'true');
```

#### Collect Debug Information

```bash
# System information
uname -a
cat /etc/os-release
free -h
df -h

# Soul Collector information
soul-collector --version
soul-collector snapshot --verbose > debug-output.txt 2>&1

# Browser information (for web interface)
# In browser console:
console.log(navigator.userAgent);
console.log(navigator.platform);
console.log('WebAssembly' in window);
```

## Getting Help

### Before Asking for Help

1. **Check this troubleshooting guide**
2. **Search existing issues** on GitHub
3. **Collect debug information**:
   ```bash
   # Create debug report
   cat > debug-report.txt << EOF
   Soul Collector Version: $(soul-collector --version)
   Operating System: $(uname -a)
   Error Message: [paste error here]
   Command Used: [paste command here]
   Debug Output: $(soul-collector snapshot --verbose 2>&1)
   EOF
   ```

### Community Support

- **GitHub Issues**: [Report bugs and request features](https://github.com/your-org/frankenstein-soul-collector/issues)
- **GitHub Discussions**: [Community Q&A](https://github.com/your-org/frankenstein-soul-collector/discussions)
- **Discord Server**: [Real-time community support](https://discord.gg/soul-collector)

### Professional Support

For enterprise deployments and professional support:

- Email: [support@soulcollector.dev](mailto:support@soulcollector.dev)
- Include debug report and system information
- Describe business impact and urgency

### Contributing

If you've solved an issue not covered here:

1. **Document the solution**
2. **Submit a pull request** to update this guide
3. **Share in community discussions**

Your contributions help improve Soul Collector for everyone! 👻📊
