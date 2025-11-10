# Soul Collector V2 Deployment Guide

## Overview

This guide provides comprehensive instructions for deploying Soul Collector V2 to various hosting platforms, including configuration for the enhanced versioned routing system and V2 features.

## Table of Contents

- [Quick Deployment](#quick-deployment)
- [V2 Features Overview](#v2-features-overview)
- [Build Process](#build-process)
- [Platform-Specific Deployment](#platform-specific-deployment)
- [Backend Server Deployment](#backend-server-deployment)
- [Testing and Validation](#testing-and-validation)
- [Troubleshooting](#troubleshooting)

## Quick Deployment

### One-Command Deployment

```bash
# Build and test V2 deployment
cd soul-collector-web
npm run build:production
npm run test:v2-deployment

# Deploy to Vercel (recommended)
npx vercel --prod

# Or deploy to Netlify
npx netlify deploy --prod --dir=dist
```

### Deployment Checklist

- [ ] V2 build completed successfully
- [ ] All V2 tests passing
- [ ] WASM files optimized and under 1MB
- [ ] Deployment configurations generated
- [ ] Local testing completed
- [ ] Platform-specific configuration verified

## V2 Features Overview

### Enhanced Routing System

Soul Collector V2 introduces a versioned routing system that maintains backward compatibility while providing enhanced features:

**V2 Routes (Enhanced - Default):**

- `/` → Redirects to `/wasm/v2`
- `/wasm/v2` → Enhanced WASM mode with active network filtering
- `/full-soul` → Redirects to `/full-soul/v2`
- `/full-soul/v2` → Enhanced backend mode with top processes

**V1 Routes (Preserved):**

- `/wasm/v1` → Original WASM mode (preserved functionality)
- `/full-soul/v1` → Original backend mode (preserved functionality)

### V2 Enhancements

1. **Enhanced Connection Status**: 5-state system with real-time updates
2. **GPU Temperature Resolution**: Conditional display, no misleading "0°C"
3. **UI Overlap Prevention**: CSS Grid layout prevents component overlap
4. **Active Network Filtering**: Shows only interfaces with traffic
5. **Top Processes Module**: Resource monitoring with smart sorting
6. **Compact UI Density**: 25-30% reduction in spacing
7. **Mobile Optimization**: Enhanced responsive design

## Build Process

### Production Build

```bash
# Navigate to web interface directory
cd soul-collector-web

# Run production build (includes all optimizations)
npm run build:production

# This will:
# 1. Build optimized WASM module from CLI project
# 2. Build TypeScript bridge with type definitions
# 3. Build React UI with code splitting
# 4. Generate deployment configurations
# 5. Create deployment report
# 6. Test local serving
```

### Build Artifacts

The production build generates:

```
dist/
├── index.html                 # Main HTML file
├── assets/                    # Optimized JS/CSS bundles
│   ├── index-[hash].js       # Main application bundle
│   ├── vendor-[hash].js      # Third-party dependencies
│   └── index-[hash].css      # Styled components CSS
├── wasm/                     # WASM module files
│   ├── soul_core.js          # WASM JavaScript bindings
│   ├── soul_core_bg.wasm     # Optimized WASM binary
│   └── soul_core.d.ts        # TypeScript definitions
├── deployment-info.json      # V2 deployment metadata
├── deployment-report.md      # Comprehensive deployment guide
├── .htaccess                 # Apache configuration
├── _headers                  # Netlify configuration
└── vercel.json              # Vercel configuration
```

### Build Verification

```bash
# Test the build locally
npm run test:v2-deployment

# This will verify:
# - V2 build artifacts are present
# - V2 routing configuration is correct
# - WASM integration is working
# - Deployment configurations are valid
# - Local serving works correctly
# - V2 features are documented
# - Bundle optimization is effective
```

## Platform-Specific Deployment

### Vercel (Recommended)

Vercel provides excellent support for React applications with WASM:

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy from dist directory
cd soul-collector-web
npm run build:production
npx vercel --prod

# Or deploy with custom configuration
npx vercel --prod --name soul-collector-v2
```

**Vercel Configuration (`vercel.json`):**

```json
{
  "version": 2,
  "routes": [
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ],
  "headers": [
    {
      "source": "/(.*\\.wasm)",
      "headers": [
        {
          "key": "Content-Type",
          "value": "application/wasm"
        },
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000"
        }
      ]
    }
  ]
}
```

### Netlify

Netlify offers simple drag-and-drop deployment:

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
cd soul-collector-web
npm run build:production
npx netlify deploy --prod --dir=dist

# Or drag and drop the dist folder to Netlify dashboard
```

**Netlify Configuration (`_headers`):**

```
# WASM MIME type and caching
/*.wasm
  Content-Type: application/wasm
  Cache-Control: public, max-age=31536000

# Security headers
/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
```

### GitHub Pages

GitHub Pages requires additional setup for WASM MIME types:

```bash
# Build the project
cd soul-collector-web
npm run build:production

# Deploy to gh-pages branch
git checkout -b gh-pages
cp -r dist/* .
git add .
git commit -m "Deploy V2 to GitHub Pages"
git push origin gh-pages
```

**GitHub Pages Limitations:**

- May require additional server configuration for WASM MIME types
- Consider using GitHub Actions for automated deployment

### Traditional Web Servers

#### Apache

The build includes `.htaccess` configuration:

```apache
# Enable WASM MIME type
AddType application/wasm .wasm

# Enable compression for WASM files
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE application/wasm
</IfModule>

# Cache static assets
<IfModule mod_expires.c>
    ExpiresActive on
    ExpiresByType application/wasm "access plus 1 month"
    ExpiresByType application/javascript "access plus 1 month"
    ExpiresByType text/css "access plus 1 month"
</IfModule>

# Handle client-side routing
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteBase /
    RewriteRule ^index\.html$ - [L]
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule . /index.html [L]
</IfModule>
```

#### Nginx

Add to your `nginx.conf`:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/dist;
    index index.html;

    # WASM MIME type
    location ~* \.wasm$ {
        add_header Content-Type application/wasm;
        expires 1M;
        add_header Cache-Control "public, immutable";
    }

    # Client-side routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Static asset caching
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1M;
        add_header Cache-Control "public, immutable";
    }
}
```

## Backend Server Deployment

### Integrated Deployment

Deploy the frontend to the soul-web-server backend:

```bash
# Build and copy to backend server
cd soul-collector-web
npm run build:server

# Start the backend server
cd ../soul-web-server
cargo run --release

# Access the application
# WASM Mode: http://localhost:8080/
# Backend Mode: http://localhost:8080/full-soul
```

### Production Backend Deployment

```bash
# Build backend server for production
cd soul-web-server
cargo build --release

# Copy frontend assets
cd ../soul-collector-web
npm run build:server

# Deploy backend server
cd ../soul-web-server
./target/release/soul-web-server --port 8080 --host 0.0.0.0
```

### Docker Deployment

```dockerfile
# Multi-stage build for complete deployment
FROM node:18.17.0-alpine AS frontend-builder

WORKDIR /app
COPY soul-collector-web/package*.json ./
RUN npm ci

COPY soul-collector-web/ ./
RUN npm run build:production

FROM rust:1.70.0 AS backend-builder

WORKDIR /app
COPY soul-web-server/Cargo.toml soul-web-server/Cargo.lock ./
RUN cargo fetch

COPY soul-web-server/src ./src
RUN cargo build --release

FROM alpine:latest AS runtime

RUN apk add --no-cache ca-certificates

WORKDIR /app

# Copy backend binary
COPY --from=backend-builder /app/target/release/soul-web-server ./

# Copy frontend assets
COPY --from=frontend-builder /app/dist ./static

EXPOSE 8080

CMD ["./soul-web-server", "--port", "8080", "--host", "0.0.0.0"]
```

## Testing and Validation

### Automated Testing

```bash
# Run comprehensive V2 tests
cd soul-collector-web
npm run test:v2-deployment

# Test specific aspects
npm run test:v2           # V2 functionality tests
npm run test:deployment   # General deployment tests
npm run build:production  # Build with validation
```

### Manual Testing Checklist

#### V2 Routing Tests

- [ ] `/` redirects to `/wasm/v2`
- [ ] `/wasm/v2` loads enhanced WASM dashboard
- [ ] `/full-soul` redirects to `/full-soul/v2`
- [ ] `/full-soul/v2` loads enhanced backend dashboard
- [ ] `/wasm/v1` loads preserved V1 WASM dashboard
- [ ] `/full-soul/v1` loads preserved V1 backend dashboard

#### V2 Feature Tests

- [ ] Enhanced connection status shows 5 states
- [ ] GPU temperature hides when unavailable (no "0°C")
- [ ] UI components don't overlap on any screen size
- [ ] Network filtering shows only active interfaces
- [ ] Top processes display in backend V2 mode
- [ ] Compact layout reduces spacing by ~25%
- [ ] Theme switching works in both V1 and V2

#### Performance Tests

- [ ] WASM module loads under 2 seconds
- [ ] Initial page load under 3 seconds
- [ ] Theme switching under 100ms
- [ ] Metrics updates under 100ms latency
- [ ] Mobile performance acceptable

### Browser Compatibility

Test in the following browsers:

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

**WASM Requirements:**

- WebAssembly support (available in all modern browsers)
- JavaScript enabled
- Local storage for theme persistence

## Troubleshooting

### Common Issues

#### WASM Loading Failures

**Symptoms:**

- "Failed to load WASM module" errors
- Blank dashboard with loading spinner
- Console errors about MIME types

**Solutions:**

```bash
# Check WASM file integrity
ls -la dist/wasm/soul_core_bg.wasm

# Verify MIME type configuration
curl -I http://your-domain.com/wasm/soul_core_bg.wasm

# Test local serving
cd dist && npx serve . -p 3000
```

#### V2 Routes Not Working

**Symptoms:**

- 404 errors on V2 routes
- Routes falling back to V1
- Navigation not updating

**Solutions:**

```bash
# Verify build includes routing
grep -r "wasm/v2\|full-soul/v2" dist/assets/

# Check client-side routing configuration
# Ensure server handles SPA routing correctly

# Test with hash routing if needed
# (modify React Router configuration)
```

#### Performance Issues

**Symptoms:**

- Slow initial load
- High memory usage
- Laggy theme switching

**Solutions:**

```bash
# Check bundle sizes
npm run build:production
ls -la dist/assets/

# Analyze bundle composition
npx vite-bundle-analyzer dist

# Enable compression on server
# Verify caching headers are set
```

#### Backend Connection Issues

**Symptoms:**

- "Server Offline" status in V2
- WebSocket connection failures
- No process data in backend V2

**Solutions:**

```bash
# Verify backend server is running
curl http://localhost:8080/api/health

# Check WebSocket connection
# Browser DevTools → Network → WS

# Verify backend supports V2 features
curl http://localhost:8080/api/metadata
```

### Debug Information

Enable debug mode for troubleshooting:

```javascript
// In browser console
localStorage.setItem("soul-collector-debug", "true");
location.reload();

// Check debug information
console.log("V2 Features:", window.__SOUL_COLLECTOR_V2__);
console.log("Route Info:", window.location.pathname);
console.log("WASM Status:", window.__WASM_BRIDGE_STATUS__);
```

### Support Resources

- **GitHub Issues**: Report bugs and request features
- **Documentation**: Comprehensive guides and API reference
- **Community**: Discussions and community support

## Performance Optimization

### Bundle Optimization

The V2 build includes several optimizations:

```bash
# Code splitting by version
# V1 components: separate chunk
# V2 components: separate chunk
# Common utilities: shared chunk

# WASM optimization
# Size optimization enabled
# Dead code elimination
# Compression ready

# Asset optimization
# CSS minification
# JavaScript minification
# Image optimization (if any)
```

### Caching Strategy

```bash
# Long-term caching for static assets
# WASM files: 1 year cache
# JS/CSS bundles: 1 year cache (with hash)
# HTML: No cache (for updates)

# CDN recommendations
# Use CDN for static assets
# Enable compression (gzip/brotli)
# Set appropriate cache headers
```

### Monitoring

```bash
# Performance monitoring
# Core Web Vitals tracking
# WASM load time monitoring
# Error rate tracking

# User experience metrics
# Theme switch performance
# Route transition speed
# Mobile performance
```

---

_This deployment guide ensures successful deployment of Soul Collector V2 with all enhanced features and proper configuration for various hosting platforms._
