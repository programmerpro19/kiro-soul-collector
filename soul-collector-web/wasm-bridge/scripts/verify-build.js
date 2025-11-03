#!/usr/bin/env node

/**
 * Build verification script for WASM bridge
 * 
 * This script verifies that:
 * 1. WASM module was built successfully
 * 2. TypeScript compilation completed
 * 3. All expected files are present
 */

import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

// Expected files after successful build
const expectedFiles = [
  'pkg/soul_core.js',
  'pkg/soul_core_bg.wasm',
  'pkg/soul_core.d.ts',
  'pkg/package.json',
  'dist/index.js',
  'dist/index.d.ts',
  'dist/types.js',
  'dist/types.d.ts',
  'dist/wasm-loader.js',
  'dist/wasm-loader.d.ts'
];

console.log('🔍 Verifying WASM bridge build...');

let allFilesPresent = true;

for (const file of expectedFiles) {
  const filePath = join(projectRoot, file);
  if (existsSync(filePath)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - MISSING`);
    allFilesPresent = false;
  }
}

if (allFilesPresent) {
  console.log('\n🎉 Build verification successful! All expected files are present.');
  process.exit(0);
} else {
  console.log('\n💥 Build verification failed! Some files are missing.');
  console.log('\nTo fix this, run:');
  console.log('  npm run build:wasm  # Compile CLI project to WASM');
  console.log('  npm run build:ts    # Compile TypeScript bridge');
  process.exit(1);
}