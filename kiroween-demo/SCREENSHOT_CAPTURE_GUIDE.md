# Screenshot Capture Guide for Kiroween Demo

This guide provides step-by-step instructions for capturing high-quality CLI screenshots for the Kiroween demo documentation.

## Prerequisites

- CLI built successfully: `cargo build --release` completed in `soul-core-cli/`
- Terminal emulator with good screenshot capabilities (iTerm2 on macOS, Windows Terminal on Windows, or GNOME Terminal on Linux)
- Screenshot directory created: `kiroween-demo/screenshots/cli/`

## Screenshot Requirements

All screenshots should be:

- **Resolution**: 1920x1080 or larger (full-screen terminal)
- **Format**: PNG
- **Quality**: High quality, no compression artifacts
- **Content**: Clear, readable text with proper color rendering

## Screenshot 1: Monitor Command Output (cli-monitor-fullscreen.png)

This screenshot shows the Soul Collector in action with full system metrics and process monitoring.

### Steps:

1. **Resize your terminal to full-screen**:

   - macOS: Press `Cmd+Enter` or manually resize to fill screen
   - Windows: Press `F11` or maximize window
   - Linux: Press `F11` or maximize window
   - Target size: 1920x1080 or larger

2. **Navigate to the CLI directory**:

   ```bash
   cd soul-core-cli
   ```

3. **Run the monitor command**:

   ```bash
   ./target/release/soul-collector monitor --display-mode in-place --processes --interval 2000
   ```

4. **Wait for 2-3 refresh cycles** (4-6 seconds) to ensure metrics are populated and stable

5. **Capture the screenshot**:

   - **macOS (iTerm2)**: `Cmd+Shift+4` then select the terminal window, or use iTerm2's built-in screenshot feature
   - **macOS (Terminal)**: `Cmd+Shift+4` then select the terminal window
   - **Windows**: Use Snipping Tool or `Win+Shift+S`
   - **Linux**: Use `gnome-screenshot` or `Shift+PrtScn`

6. **Save the screenshot** as `kiroween-demo/screenshots/cli/cli-monitor-fullscreen.png`

7. **Stop the monitor**: Press `Ctrl+C`

### What the screenshot should show:

- System information header (OS, host, uptime)
- CPU usage with per-core breakdown and visual bars
- Memory usage with available/total/used stats
- Disk usage for all mounted volumes
- Network interfaces with transfer stats
- GPU information (if available)
- Top processes table with PID, name, CPU%, memory, status
- Performance metrics at the bottom
- Colorful output with emojis and progress bars

## Screenshot 2: Help Command Output (cli-help-output.png)

This screenshot shows the comprehensive help documentation for the Soul Collector CLI.

### Steps:

1. **Ensure terminal is full-screen** (same as above)

2. **Navigate to the CLI directory** (if not already there):

   ```bash
   cd soul-core-cli
   ```

3. **Run the help command**:

   ```bash
   ./target/release/soul-collector --help
   ```

4. **Capture the screenshot immediately** (the help output is static)

5. **Save the screenshot** as `kiroween-demo/screenshots/cli/cli-help-output.png`

### What the screenshot should show:

- Soul Collector title and description
- Display modes explanation
- Environment variables section
- Usage examples
- Commands list (monitor, snapshot, debug, guide, benchmark, help)
- Options section
- Version information

## Screenshot 3: JSON Output Example (cli-json-output.png)

This screenshot shows the JSON output format for scripting and automation.

### Steps:

1. **Ensure terminal is full-screen** (same as above)

2. **Navigate to the CLI directory** (if not already there):

   ```bash
   cd soul-core-cli
   ```

3. **Run the snapshot command with JSON format**:

   ```bash
   ./target/release/soul-collector snapshot --format json
   ```

4. **Capture the screenshot** showing the JSON output

5. **Save the screenshot** as `kiroween-demo/screenshots/cli/cli-json-output.png`

### What the screenshot should show:

- Well-formatted JSON output with proper indentation
- System metrics in JSON structure
- Timestamp field
- CPU, memory, disk, network, and GPU data in JSON format
- Process information array (if included)
- Readable and properly syntax-highlighted (if your terminal supports it)

## Alternative: Using `script` Command for Text Capture

If you want to capture the exact terminal output as text (for reference):

```bash
# Start recording terminal session
script -q cli-output.txt

# Run the monitor command
./target/release/soul-collector monitor --display-mode in-place --processes --interval 2000

# Wait a few seconds, then press Ctrl+C

# Stop recording
exit

# The output is saved in cli-output.txt
```

## Tips for Best Results

1. **Use a dark terminal theme**: The Soul Collector output looks best on dark backgrounds
2. **Enable 256-color support**: Ensure your terminal supports full color output
3. **Disable terminal transparency**: Turn off transparency for clearer screenshots
4. **Use a monospace font**: Recommended fonts: Fira Code, JetBrains Mono, or Courier New
5. **Adjust font size**: Use a readable font size (12-14pt recommended)
6. **Clean terminal**: Clear the terminal before capturing (`clear` command)
7. **Stable metrics**: Wait for 2-3 refresh cycles before capturing to ensure stable data
8. **Good lighting**: If photographing a screen, ensure good lighting and no glare

## Verification Checklist

After capturing all screenshots, verify:

- [ ] All three screenshots are captured and saved in `kiroween-demo/screenshots/cli/`
- [ ] Screenshots are high resolution (1920x1080 or larger)
- [ ] Text is clear and readable
- [ ] Colors are properly rendered
- [ ] No terminal chrome/borders are visible (just the content)
- [ ] File names match exactly:
  - `cli-monitor-fullscreen.png`
  - `cli-help-output.png`
  - `cli-json-output.png`

## Next Steps

After capturing CLI screenshots, proceed to task 6 to capture web interface screenshots using Chrome DevTools MCP.
