# Documentation Sources: Official References for Implementation

## Core Principle: Use Official Documentation

When helping with implementation tasks, always reference official documentation for accurate, up-to-date information about APIs, best practices, and configuration options. Use the fetch MCP tool to retrieve the latest documentation from official sources.

## Required Documentation Sources

### Rust Core Technologies

#### Rust Language and Standard Library
- **Rust Book**: https://doc.rust-lang.org/book/
- **Rust Reference**: https://doc.rust-lang.org/reference/
- **Rust Standard Library**: https://doc.rust-lang.org/std/
- **Cargo Book**: https://doc.rust-lang.org/cargo/

#### Key Rust Dependencies
- **sysinfo**: https://docs.rs/sysinfo/latest/sysinfo/
- **clap**: https://docs.rs/clap/latest/clap/
- **serde**: https://docs.rs/serde/latest/serde/
- **tokio**: https://docs.rs/tokio/latest/tokio/
- **console**: https://docs.rs/console/latest/console/

#### WebAssembly Integration
- **wasm-bindgen**: https://rustwasm.github.io/wasm-bindgen/
- **wasm-pack**: https://rustwasm.github.io/wasm-pack/
- **js-sys**: https://docs.rs/js-sys/latest/js_sys/
- **web-sys**: https://docs.rs/web-sys/latest/web_sys/
- **serde-wasm-bindgen**: https://docs.rs/serde-wasm-bindgen/latest/serde_wasm_bindgen/

### Frontend Technologies

#### React and TypeScript
- **React Documentation**: https://react.dev/
- **TypeScript Handbook**: https://www.typescriptlang.org/docs/
- **React TypeScript Cheatsheet**: https://react-typescript-cheatsheet.netlify.app/

#### Build Tools and Development
- **Vite**: https://vitejs.dev/guide/
- **npm Documentation**: https://docs.npmjs.com/
- **Node.js Documentation**: https://nodejs.org/en/docs/

#### Styling and UI Libraries
- **styled-components**: https://styled-components.com/docs
- **CSS-in-JS patterns**: https://cssinjs.org/

### Cross-Platform Build Tools
- **Rust Cross-compilation**: https://rust-lang.github.io/rustup/cross-compilation.html
- **WebAssembly**: https://webassembly.org/getting-started/developers-guide/

## Implementation Guidelines

### Before Starting Any Task
1. **Fetch Current Documentation**: Use the fetch MCP tool to get the latest documentation for relevant technologies
2. **Check Version Compatibility**: Verify that examples and APIs match the versions specified in project dependencies
3. **Reference Official Examples**: Use official code examples as the foundation for implementation

### When Implementing Rust Code
```bash
# Always check current documentation for:
# - API changes and deprecations
# - Best practices and performance recommendations  
# - Security considerations
# - Cross-platform compatibility notes
```

### When Implementing TypeScript/React Code
```bash
# Always reference official docs for:
# - React hooks patterns and lifecycle methods
# - TypeScript type definitions and generics
# - Performance optimization techniques
# - Accessibility guidelines
```

### When Configuring Build Tools
```bash
# Always fetch latest configuration guides for:
# - Vite configuration options and plugins
# - Cargo.toml workspace and dependency management
# - Cross-compilation targets and optimization flags
# - WASM build optimization settings
```

## Documentation Fetching Protocol

### Fetch Strategy
1. **Start with Overview Pages**: Get general concepts and architecture first
2. **Drill Down to Specifics**: Fetch detailed API documentation for specific functions/methods being implemented
3. **Check Examples**: Always look for official code examples that match the use case
4. **Verify Compatibility**: Cross-reference version requirements across dependencies

### Example Fetch Workflow
```typescript
// When implementing WASM bindings:
// 1. Fetch: https://rustwasm.github.io/wasm-bindgen/introduction.html
// 2. Fetch: https://rustwasm.github.io/wasm-bindgen/reference/types.html
// 3. Fetch: https://rustwasm.github.io/wasm-bindgen/examples/
// 4. Check specific API docs for functions being bound
```

### Documentation Validation
- **Always verify examples compile** with current dependency versions
- **Check for deprecation warnings** in official documentation
- **Reference migration guides** when updating between major versions
- **Validate security recommendations** for production deployments

## Forbidden Practices

### Never Use Outdated Sources
- ❌ Stack Overflow answers without version verification
- ❌ Blog posts more than 6 months old for rapidly evolving tools
- ❌ Unofficial documentation or tutorials as primary reference
- ❌ Deprecated API examples

### Always Use Official Sources
- ✅ Official documentation websites and docs.rs
- ✅ Official GitHub repositories and examples
- ✅ Official migration guides and changelogs
- ✅ Official best practices and security guidelines

## Documentation Update Protocol

### Before Major Implementation Phases
1. Fetch latest documentation for all core dependencies
2. Check for breaking changes in recent releases
3. Update project dependencies if security patches are available
4. Verify all examples still work with current versions

### During Implementation
1. Fetch specific API documentation as needed
2. Reference official examples for complex integrations
3. Check official troubleshooting guides for common issues
4. Validate configuration options against official schemas

This ensures all implementation guidance is based on current, accurate, and officially supported information rather than potentially outdated or incorrect third-party sources.