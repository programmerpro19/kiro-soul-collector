# Building Soul Web Server

This guide explains how to build and deploy the Soul Web Server with its frontend.

## Quick Start

```bash
# 1. Build frontend and copy to server
cd soul-collector-web
npm run build:server

# 2. Build and run server
cd ../soul-web-server
cargo run --release
```

Visit `http://localhost:8080` to access the web interface.

## Detailed Build Process

### Prerequisites

- **Node.js**: 18.17.0+ (for frontend build)
- **Rust**: Latest stable (for backend server)
- **npm**: 9.0.0+ (included with Node.js)

### Step 1: Build Frontend

The frontend must be built before the server can serve it:

```bash
cd soul-collector-web

# First time setup (install dependencies)
npm run install:all

# Build everything and copy to server
npm run build:server
```

This command does the following:

1. Builds the Rust WASM module from `soul-core-cli` (108KB optimized)
2. Builds the TypeScript WASM bridge
3. Builds the React UI with Vite
4. Copies all built files to `soul-web-server/static/`

**Alternative: Build and copy separately**

```bash
# Build only
npm run build

# Copy to server
npm run copy:server

# Or manually
bash scripts/copy-to-server.sh
```

### Step 2: Build Backend Server

```bash
cd soul-web-server

# Development build
cargo build
cargo run

# Production build (optimized)
cargo build --release
cargo run --release
```

### Step 3: Access the Interface

Once the server is running, open your browser to:

- **WASM Mode**: `http://localhost:8080/`

  - Browser-only metrics collection
  - Limited by browser security
  - Works offline

- **Backend Mode**: `http://localhost:8080/full-soul`
  - Native metrics via WebSocket
  - Full system access
  - Real network interfaces (eth0, en0, wlan0)

## Build Output

After building, the `static/` directory contains:

```
soul-web-server/static/
├── index.html                    # Main HTML file
├── assets/                       # JavaScript, CSS, and assets
│   ├── index-*.js               # Main application bundle
│   ├── vendor-*.js              # React and dependencies
│   ├── index-*.css              # Styled components CSS
│   └── soul_core_bg-*.wasm      # WASM module (in assets)
├── wasm/                         # WASM files for WASM mode
│   ├── soul_core.js             # WASM bindings
│   ├── soul_core_bg.wasm        # WebAssembly module
│   └── soul_core.d.ts           # TypeScript definitions
└── deployment-info.json          # Build metadata
```

## Configuration

### Server Configuration

The server can be configured via:

1. **Command-line arguments**:

   ```bash
   cargo run -- --port 3000 --host 0.0.0.0 --interval 500
   ```

2. **Environment variables**:

   ```bash
   SOUL_SERVER_PORT=3000 cargo run
   ```

3. **Config file** (`~/.soul-collector/server.toml`):
   ```toml
   [server]
   host = "0.0.0.0"
   port = 8080
   metrics_interval = 1000
   log_level = "info"
   enable_cors = true
   ```

See [CONFIG.md](CONFIG.md) for detailed configuration options.

### Frontend Configuration

The frontend build is configured in `soul-collector-web/ui/vite.config.ts`:

- **Base path**: `/` (works for both routes)
- **Output directory**: `dist/`
- **Asset handling**: Includes WASM files
- **Code splitting**: Vendor and application chunks

## Development Workflow

### Frontend Development

For frontend development with hot reload:

```bash
cd soul-collector-web/ui
npm run dev
```

This starts the Vite dev server at `http://localhost:3000` with:

- Hot module replacement
- WASM integration
- Live metrics (WASM mode only)

### Backend Development

For backend development:

```bash
cd soul-web-server
cargo watch -x run
```

This rebuilds and restarts the server on file changes.

### Full Stack Development

To develop both frontend and backend:

```bash
# Terminal 1: Frontend dev server
cd soul-collector-web/ui
npm run dev

# Terminal 2: Backend server
cd soul-web-server
cargo run

# Frontend: http://localhost:3000 (WASM mode)
# Backend: http://localhost:8080 (both modes)
```

## Troubleshooting

### Frontend Build Issues

**Problem**: WASM module not found

```bash
# Solution: Rebuild WASM
cd soul-collector-web
npm run build:wasm:optimized
```

**Problem**: TypeScript errors

```bash
# Solution: Clean and rebuild
npm run clean
npm run install:all
npm run build
```

### Backend Build Issues

**Problem**: Static files not found

```bash
# Solution: Rebuild and copy frontend
cd soul-collector-web
npm run build:server
```

**Problem**: Port already in use

```bash
# Solution: Use different port
cd soul-web-server
cargo run -- --port 3000
```

### Runtime Issues

**Problem**: WebSocket connection fails

- Check that the backend server is running
- Verify the WebSocket endpoint: `ws://localhost:8080/ws`
- Check browser console for errors

**Problem**: Metrics not updating

- Verify the server is collecting metrics (check logs)
- Check WebSocket connection status in browser
- Try refreshing the page

## Production Deployment

### Build for Production

```bash
# 1. Build optimized frontend
cd soul-collector-web
npm run build:server

# 2. Build optimized backend
cd ../soul-web-server
cargo build --release

# 3. The binary is at: target/release/soul-web-server
```

### Deploy

```bash
# Copy binary and static files to server
scp target/release/soul-web-server user@server:/opt/soul-collector/
scp -r static user@server:/opt/soul-collector/

# On server, run with systemd or similar
./soul-web-server --host 0.0.0.0 --port 8080
```

### Docker Deployment

The Soul Web Server can be deployed using Docker for easy containerized deployment.

#### Quick Docker Build and Run

```bash
# Build the Docker image (from project root)
docker build -f soul-web-server/Dockerfile -t soul-web-server:latest .

# Run the container
docker run -d \
  --name soul-web-server \
  -p 8080:8080 \
  --restart unless-stopped \
  soul-web-server:latest

# View logs
docker logs -f soul-web-server
```

#### Using Docker Compose

```bash
# Start with Docker Compose
cd soul-web-server
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

#### Docker Build Process

The Dockerfile uses a multi-stage build:

1. **Frontend Builder**: Builds the React UI with Vite
2. **Backend Builder**: Compiles the Rust server
3. **Production Runtime**: Minimal Debian image with only runtime dependencies

This results in a production-ready image (~200MB) with:

- Optimized Rust binary
- Built frontend assets
- Non-root user for security
- Health checks configured
- Minimal attack surface

For comprehensive Docker deployment documentation including:

- Production configurations
- Docker Compose examples
- Kubernetes deployment
- Security best practices
- Monitoring and troubleshooting

See [DEPLOYMENT.md](DEPLOYMENT.md) - Docker Deployment section.

## Verification

After building, verify everything works:

```bash
# 1. Check static files exist
ls -la soul-web-server/static/

# 2. Start server
cd soul-web-server
cargo run

# 3. Test endpoints
curl http://localhost:8080/api/health
curl http://localhost:8080/api/metrics

# 4. Open browser
open http://localhost:8080/
open http://localhost:8080/full-soul
```

## Build Scripts Reference

### Frontend Scripts (soul-collector-web)

```bash
npm run build              # Build WASM + bridge + UI
npm run build:server       # Build and copy to server
npm run copy:server        # Copy built files to server
npm run build:wasm         # Build WASM only
npm run build:ui           # Build UI only
npm run clean              # Clean build artifacts
```

### Backend Scripts (soul-web-server)

```bash
cargo build                # Development build
cargo build --release      # Production build
cargo run                  # Run development build
cargo run --release        # Run production build
cargo clean                # Clean build artifacts
```

## Next Steps

- Configure the server: See [CONFIG.md](CONFIG.md)
- Read the API documentation: See [README.md](README.md)
- Deploy to production: See deployment section above
- Customize the frontend: See `soul-collector-web/README.md`
