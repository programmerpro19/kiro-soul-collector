#!/usr/bin/env node

/**
 * Version Synchronization Script
 * Ensures version consistency across all package.json and Cargo.toml files
 */

const fs = require('fs');
const path = require('path');

// Read version from Cargo.toml
function getCargoVersion() {
    const cargoPath = path.join(__dirname, '..', 'Cargo.toml');
    const cargoContent = fs.readFileSync(cargoPath, 'utf8');
    const versionMatch = cargoContent.match(/^version = "([^"]+)"/m);
    return versionMatch ? versionMatch[1] : null;
}

// Read version from package.json
function getPackageVersion(packagePath) {
    const packageContent = fs.readFileSync(packagePath, 'utf8');
    const packageJson = JSON.parse(packageContent);
    return packageJson.version;
}

// Update package.json version
function updatePackageVersion(packagePath, version) {
    const packageContent = fs.readFileSync(packagePath, 'utf8');
    const packageJson = JSON.parse(packageContent);
    packageJson.version = version;
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2) + '\n');
}

function main() {
    const cargoVersion = getCargoVersion();
    if (!cargoVersion) {
        console.error('Could not read version from Cargo.toml');
        process.exit(1);
    }

    console.log(`Cargo version: ${cargoVersion}`);

    // List of package.json files to sync
    const packageFiles = [
        path.join(__dirname, '..', '..', 'package.json'),
        path.join(__dirname, '..', '..', 'soul-collector-web', 'package.json'),
        path.join(__dirname, '..', '..', 'soul-collector-web', 'wasm-bridge', 'package.json'),
        path.join(__dirname, '..', '..', 'soul-collector-web', 'ui', 'package.json'),
    ];

    let allSynced = true;

    packageFiles.forEach(packagePath => {
        if (fs.existsSync(packagePath)) {
            const currentVersion = getPackageVersion(packagePath);
            console.log(`${path.relative(process.cwd(), packagePath)}: ${currentVersion}`);
            
            if (currentVersion !== cargoVersion) {
                console.log(`Updating ${path.relative(process.cwd(), packagePath)} from ${currentVersion} to ${cargoVersion}`);
                updatePackageVersion(packagePath, cargoVersion);
                allSynced = false;
            }
        }
    });

    if (allSynced) {
        console.log('✅ All versions are synchronized');
    } else {
        console.log('✅ Version synchronization complete');
    }
}

if (require.main === module) {
    main();
}

module.exports = { getCargoVersion, getPackageVersion, updatePackageVersion };