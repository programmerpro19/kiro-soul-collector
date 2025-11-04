#!/usr/bin/env node

/**
 * Version synchronization script for Soul Collector projects
 * Ensures CLI and web projects maintain consistent versioning
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CLI_CARGO_TOML = path.join(__dirname, '../soul-core-cli/Cargo.toml');
const WEB_PACKAGE_JSON = path.join(__dirname, '../soul-collector-web/package.json');
const BRIDGE_PACKAGE_JSON = path.join(__dirname, '../soul-collector-web/wasm-bridge/package.json');
const UI_PACKAGE_JSON = path.join(__dirname, '../soul-collector-web/ui/package.json');

function readVersion(filePath, format) {
  const content = fs.readFileSync(filePath, 'utf8');
  
  if (format === 'toml') {
    const match = content.match(/version\s*=\s*"([^"]+)"/);
    return match ? match[1] : null;
  } else if (format === 'json') {
    const pkg = JSON.parse(content);
    return pkg.version;
  }
  
  throw new Error(`Unsupported format: ${format}`);
}

function updateVersion(filePath, newVersion, format) {
  let content = fs.readFileSync(filePath, 'utf8');
  
  if (format === 'toml') {
    content = content.replace(
      /version\s*=\s*"[^"]+"/,
      `version = "${newVersion}"`
    );
  } else if (format === 'json') {
    const pkg = JSON.parse(content);
    pkg.version = newVersion;
    content = JSON.stringify(pkg, null, 2) + '\n';
  }
  
  fs.writeFileSync(filePath, content);
  console.log(`Updated ${path.basename(filePath)} to version ${newVersion}`);
}

function validateVersion(version) {
  const semverRegex = /^(\d+)\.(\d+)\.(\d+)(?:-([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*))?(?:\+([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*))?$/;
  return semverRegex.test(version);
}

function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    // Check current versions
    console.log('Current versions:');
    console.log(`CLI (Cargo.toml): ${readVersion(CLI_CARGO_TOML, 'toml')}`);
    console.log(`Web (package.json): ${readVersion(WEB_PACKAGE_JSON, 'json')}`);
    
    if (fs.existsSync(BRIDGE_PACKAGE_JSON)) {
      console.log(`Bridge (package.json): ${readVersion(BRIDGE_PACKAGE_JSON, 'json')}`);
    }
    
    if (fs.existsSync(UI_PACKAGE_JSON)) {
      console.log(`UI (package.json): ${readVersion(UI_PACKAGE_JSON, 'json')}`);
    }
    
    return;
  }
  
  const command = args[0];
  
  if (command === 'set' && args.length === 2) {
    const newVersion = args[1];
    
    if (!validateVersion(newVersion)) {
      console.error(`Invalid version format: ${newVersion}`);
      console.error('Expected format: X.Y.Z or X.Y.Z-prerelease');
      process.exit(1);
    }
    
    // Update all project versions
    updateVersion(CLI_CARGO_TOML, newVersion, 'toml');
    updateVersion(WEB_PACKAGE_JSON, newVersion, 'json');
    
    if (fs.existsSync(BRIDGE_PACKAGE_JSON)) {
      updateVersion(BRIDGE_PACKAGE_JSON, newVersion, 'json');
    }
    
    if (fs.existsSync(UI_PACKAGE_JSON)) {
      updateVersion(UI_PACKAGE_JSON, newVersion, 'json');
    }
    
    console.log(`\nAll projects updated to version ${newVersion}`);
    
  } else if (command === 'check') {
    // Verify all versions are synchronized
    const cliVersion = readVersion(CLI_CARGO_TOML, 'toml');
    const webVersion = readVersion(WEB_PACKAGE_JSON, 'json');
    
    const versions = [cliVersion, webVersion];
    const files = ['CLI', 'Web'];
    
    if (fs.existsSync(BRIDGE_PACKAGE_JSON)) {
      versions.push(readVersion(BRIDGE_PACKAGE_JSON, 'json'));
      files.push('Bridge');
    }
    
    if (fs.existsSync(UI_PACKAGE_JSON)) {
      versions.push(readVersion(UI_PACKAGE_JSON, 'json'));
      files.push('UI');
    }
    
    const uniqueVersions = [...new Set(versions)];
    
    if (uniqueVersions.length === 1) {
      console.log(`✅ All projects synchronized at version ${uniqueVersions[0]}`);
    } else {
      console.error('❌ Version mismatch detected:');
      versions.forEach((version, index) => {
        console.error(`  ${files[index]}: ${version}`);
      });
      process.exit(1);
    }
    
  } else if (command === 'bump' && args.length === 2) {
    const bumpType = args[1];
    const currentVersion = readVersion(CLI_CARGO_TOML, 'toml');
    
    const [major, minor, patch] = currentVersion.split('.').map(Number);
    let newVersion;
    
    switch (bumpType) {
      case 'major':
        newVersion = `${major + 1}.0.0`;
        break;
      case 'minor':
        newVersion = `${major}.${minor + 1}.0`;
        break;
      case 'patch':
        newVersion = `${major}.${minor}.${patch + 1}`;
        break;
      default:
        console.error(`Invalid bump type: ${bumpType}`);
        console.error('Valid types: major, minor, patch');
        process.exit(1);
    }
    
    // Update all versions
    updateVersion(CLI_CARGO_TOML, newVersion, 'toml');
    updateVersion(WEB_PACKAGE_JSON, newVersion, 'json');
    
    if (fs.existsSync(BRIDGE_PACKAGE_JSON)) {
      updateVersion(BRIDGE_PACKAGE_JSON, newVersion, 'json');
    }
    
    if (fs.existsSync(UI_PACKAGE_JSON)) {
      updateVersion(UI_PACKAGE_JSON, newVersion, 'json');
    }
    
    console.log(`\nBumped ${bumpType} version: ${currentVersion} → ${newVersion}`);
    
  } else {
    console.log('Usage:');
    console.log('  node sync-versions.js                 # Show current versions');
    console.log('  node sync-versions.js check           # Verify versions are synchronized');
    console.log('  node sync-versions.js set <version>   # Set all projects to specific version');
    console.log('  node sync-versions.js bump <type>     # Bump version (major|minor|patch)');
    console.log('');
    console.log('Examples:');
    console.log('  node sync-versions.js set 1.0.0');
    console.log('  node sync-versions.js bump minor');
    console.log('  node sync-versions.js set 1.0.0-beta.1');
  }
}

// Run main function if this is the entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { readVersion, updateVersion, validateVersion };
