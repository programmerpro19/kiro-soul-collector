# Design Document

## Overview

The end-to-end browser setup fix addresses critical failures in the Soul Collector test framework by implementing proper browser environment initialization, MCP tool validation, and robust browser lifecycle management. The solution focuses on creating a reliable browser automation foundation that works consistently across development, CI/CD, and production testing environments.

The design eliminates the current mock-based fallback approach in favor of a fail-fast strategy that ensures tests only run when proper browser automation is available, providing clear guidance when setup requirements are not met.

## Architecture

### Browser Environment Manager

The core component responsible for browser lifecycle management and MCP tool integration:

```typescript
interface BrowserEnvironmentManager {
  // Browser instance management
  initializeBrowser(config: BrowserConfig): Promise<BrowserInstance>;
  validateBrowserCapabilities(): Promise<ValidationResult>;
  cleanupBrowser(instance: BrowserInstance): Promise<void>;

  // MCP tool integration
  validateMCPTools(): Promise<MCPValidationResult>;
  establishDevToolsConnection(): Promise<DevToolsConnection>;

  // Environment detection
  detectEnvironment(): EnvironmentType;
  configureForEnvironment(env: EnvironmentType): BrowserConfig;
}
```

### Test Environment Detection

Automatic detection and configuration for different execution environments:

- **Development Environment**: Local development with visible browser for debugging
- **CI/CD Environment**: Headless browser mode with screenshot capture capabilities
- **Docker Environment**: Containerized browser execution with proper display configuration

### MCP Tool Validation System

Comprehensive validation of required MCP tools before test execution:

```typescript
interface MCPToolValidator {
  validateChromeDevTools(): Promise<ChromeDevToolsStatus>;
  validateBashExecution(): Promise<BashExecutionStatus>;
  validateRequiredFunctions(): Promise<FunctionAvailabilityMap>;
  generateSetupInstructions(missing: string[]): SetupInstructions;
}
```

## Components and Interfaces

### BrowserInstance

Manages individual browser instances with proper resource tracking:

```typescript
interface BrowserInstance {
  id: string;
  processId: number;
  devToolsPort: number;
  pages: BrowserPage[];

  // Lifecycle methods
  createPage(url: string): Promise<BrowserPage>;
  closePage(pageId: string): Promise<void>;
  restart(): Promise<void>;
  terminate(): Promise<void>;

  // Health monitoring
  isHealthy(): Promise<boolean>;
  getResourceUsage(): Promise<ResourceUsage>;
}
```

### DevToolsConnection

Handles Chrome DevTools protocol communication:

```typescript
interface DevToolsConnection {
  // Connection management
  connect(port: number): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;

  // Command execution
  executeCommand(command: DevToolsCommand): Promise<DevToolsResponse>;
  subscribeToEvents(eventType: string, handler: EventHandler): void;

  // Error handling
  onConnectionLost(handler: ConnectionLostHandler): void;
  retry(
    command: DevToolsCommand,
    maxAttempts: number
  ): Promise<DevToolsResponse>;
}
```

### TestEnvironmentSetup

Orchestrates the complete test environment initialization:

```typescript
interface TestEnvironmentSetup {
  // Environment preparation
  detectAndConfigureEnvironment(): Promise<EnvironmentConfig>;
  installBrowserDependencies(): Promise<InstallationResult>;
  validateSystemRequirements(): Promise<SystemValidation>;

  // Test suite preparation
  prepareBrowserForTests(): Promise<BrowserInstance>;
  configureTestDirectories(): Promise<void>;
  setupScreenshotCapture(): Promise<ScreenshotConfig>;

  // Cleanup and teardown
  cleanupTestEnvironment(): Promise<void>;
  generateDiagnosticReport(): Promise<DiagnosticReport>;
}
```

## Data Models

### BrowserConfig

Configuration for browser initialization:

```typescript
interface BrowserConfig {
  headless: boolean;
  viewport: ViewportSize;
  userAgent: string;
  args: string[];
  timeout: number;
  devToolsPort?: number;
  screenshotPath: string;

  // Environment-specific settings
  dockerConfig?: DockerBrowserConfig;
  ciConfig?: CIBrowserConfig;
  debugConfig?: DebugBrowserConfig;
}
```

### ValidationResult

Results from browser and MCP tool validation:

```typescript
interface ValidationResult {
  success: boolean;
  browserVersion?: string;
  devToolsAvailable: boolean;
  mcpToolsStatus: MCPToolStatus;
  missingDependencies: string[];
  setupInstructions: SetupInstructions;
  diagnosticInfo: DiagnosticInfo;
}
```

### TestExecutionContext

Context information for test execution:

```typescript
interface TestExecutionContext {
  environment: EnvironmentType;
  browserInstance: BrowserInstance;
  devToolsConnection: DevToolsConnection;
  testConfig: TestConfig;

  // Resource tracking
  startTime: number;
  resourceUsage: ResourceUsage;
  screenshotCount: number;

  // Error tracking
  errors: TestError[];
  retryAttempts: number;
}
```

## Error Handling

### Hierarchical Error Strategy

1. **System-Level Errors**: Browser installation, MCP tool availability

   - Fail immediately with setup instructions
   - Generate diagnostic reports
   - Provide platform-specific guidance

2. **Connection-Level Errors**: DevTools connection, browser communication

   - Implement exponential backoff retry
   - Attempt browser restart
   - Escalate to system-level if persistent

3. **Test-Level Errors**: Individual test failures, timing issues
   - Retry with increased timeouts
   - Capture additional diagnostic information
   - Continue with remaining tests

### Error Recovery Mechanisms

```typescript
interface ErrorRecoveryManager {
  // Browser recovery
  restartBrowser(instance: BrowserInstance): Promise<BrowserInstance>;
  recreateDevToolsConnection(): Promise<DevToolsConnection>;

  // Test recovery
  retryWithBackoff(operation: TestOperation): Promise<TestResult>;
  captureFailureState(): Promise<FailureSnapshot>;

  // System recovery
  validateSystemHealth(): Promise<SystemHealthStatus>;
  repairEnvironment(): Promise<RepairResult>;
}
```

## Testing Strategy

### Browser Environment Testing

1. **Browser Installation Validation**

   - Verify Chrome/Chromium availability
   - Check version compatibility
   - Validate required flags and capabilities

2. **DevTools Connection Testing**

   - Test DevTools protocol communication
   - Validate command execution
   - Verify event subscription mechanisms

3. **MCP Tool Integration Testing**
   - Test all required MCP functions
   - Validate parameter passing
   - Verify response handling

### Test Suite Integration

1. **Pre-Test Validation**

   - Environment detection and configuration
   - Browser instance creation and validation
   - MCP tool availability confirmation

2. **Test Execution Monitoring**

   - Resource usage tracking
   - Error detection and recovery
   - Performance metrics collection

3. **Post-Test Cleanup**
   - Browser instance termination
   - Resource cleanup verification
   - Diagnostic report generation

### CI/CD Environment Testing

1. **Headless Browser Validation**

   - Verify headless mode functionality
   - Test screenshot capture capabilities
   - Validate DOM interaction in headless mode

2. **Container Environment Testing**

   - Docker browser configuration
   - Display server setup (Xvfb)
   - Resource constraint handling

3. **Parallel Test Execution**
   - Multiple browser instance management
   - Port conflict resolution
   - Resource isolation verification

## Implementation Phases

### Phase 1: Core Browser Management

- Implement BrowserEnvironmentManager
- Create browser instance lifecycle management
- Add basic error handling and recovery

### Phase 2: MCP Tool Integration

- Implement MCPToolValidator
- Add DevToolsConnection management
- Create comprehensive validation system

### Phase 3: Environment Detection

- Add environment detection logic
- Implement environment-specific configurations
- Create setup instruction generation

### Phase 4: Advanced Features

- Add resource monitoring and optimization
- Implement advanced error recovery
- Create comprehensive diagnostic reporting

### Phase 5: CI/CD Integration

- Add headless browser support
- Implement container-friendly configuration
- Create parallel test execution support

## Performance Considerations

### Browser Resource Management

- Implement browser instance pooling for test suite reuse
- Add memory usage monitoring and automatic restart thresholds
- Optimize screenshot capture and storage

### DevTools Communication Optimization

- Implement command batching for multiple operations
- Add connection pooling for concurrent tests
- Optimize event subscription and unsubscription

### Test Execution Efficiency

- Minimize browser startup overhead through instance reuse
- Implement intelligent wait strategies to reduce test execution time
- Add parallel test execution capabilities with proper resource isolation

## Security Considerations

### Browser Security

- Configure browser with minimal required permissions
- Disable unnecessary browser features and extensions
- Implement secure DevTools port management

### Test Environment Isolation

- Ensure proper cleanup of browser data between tests
- Implement secure temporary directory management
- Add protection against test data leakage

### MCP Tool Security

- Validate MCP tool authenticity and integrity
- Implement secure communication channels
- Add proper error message sanitization to prevent information disclosure
