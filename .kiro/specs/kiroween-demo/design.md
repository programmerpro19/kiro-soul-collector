# Design Document: Kiroween Demo Documentation

## Overview

The Kiroween Demo Documentation is a comprehensive markdown document (KIROWEEN.md) that serves as both a technical guide and a compelling hackathon submission. The design focuses on creating a single, well-structured document that tells the project story, provides complete setup and usage instructions with visual documentation, and systematically addresses all judging criteria with specific evidence from the codebase.

### Design Goals

1. **Narrative Flow**: Begin with an engaging story that captures the essence of the Soul Collector project
2. **Practical Utility**: Provide actionable instructions that enable anyone to build and run the system
3. **Visual Evidence**: Include comprehensive screenshots demonstrating functionality and aesthetics
4. **Judging Alignment**: Structure content to directly address hackathon evaluation criteria
5. **Repository Integration**: Reference actual files and directories to provide verifiable evidence

## Architecture

### Document Structure

The KIROWEEN.md document follows a three-part architecture:

```
Part 1: Project Introduction and Story (Requirements 1)
├── Narrative hook about "soul reading" machines
├── Technical overview of CLI and web components
└── Architecture diagram or description

Part 2: Technical Documentation (Requirements 2-4)
├── Prerequisites and environment setup
├── CLI component setup, build, run, and test
├── Web component setup, build, run, and test
└── Visual documentation with embedded screenshots

Part 3: Judging Criteria Evidence (Requirements 5-12)
├── Potential Value section
├── Implementation section
├── Quality and Design section
├── Vibe Coding section
├── Agent Hooks section
├── Spec-Driven Development section
├── Steering Documents section
└── MCP Integration section
```

### File Organization

```
kiroween-demo/
├── KIROWEEN.md                    # Main documentation file
├── screenshots/                   # All visual assets
│   ├── cli/
│   │   ├── cli-monitor-fullscreen.png
│   │   ├── cli-help-output.png
│   │   └── cli-json-output.png
│   └── web/
│       ├── web-retro-green-full.png
│       ├── web-retro-green-metrics.png
│       ├── web-retro-green-processes.png
│       ├── web-kiro-purple-full.png
│       ├── web-kiro-purple-metrics.png
│       ├── web-kiro-purple-processes.png
│       └── web-theme-switcher.png
└── README.md                      # Optional quick reference
```

## Components and Interfaces

### Component 1: Document Generator

**Purpose**: Create the KIROWEEN.md file with all sections properly formatted

**Responsibilities**:

- Generate markdown content following the structured outline
- Embed screenshot references with proper relative paths
- Format code blocks and commands consistently
- Create cross-references to repository files

**Interface**:

```typescript
interface DocumentSection {
  title: string;
  content: string;
  subsections?: DocumentSection[];
  screenshots?: ScreenshotReference[];
  codeBlocks?: CodeBlock[];
  fileReferences?: FileReference[];
}

interface ScreenshotReference {
  path: string;
  caption: string;
  altText: string;
}

interface CodeBlock {
  language: string;
  code: string;
  caption?: string;
}

interface FileReference {
  path: string;
  description: string;
  lineRange?: { start: number; end: number };
}
```

### Component 2: Screenshot Capture System

**Purpose**: Automate the capture of terminal and browser screenshots using Chrome DevTools MCP

**Responsibilities**:

- Launch and configure terminal for CLI screenshots
- Start web development server
- Navigate browser to web interface
- Capture full-screen screenshots of both themes
- Save screenshots to organized directory structure
- Generate proper filenames and metadata

**Interface**:

```typescript
interface ScreenshotCapture {
  captureTerminal(command: string, outputFile: string): Promise<void>;
  captureBrowser(
    url: string,
    theme: "retro-green" | "kiro-purple",
    outputFile: string
  ): Promise<void>;
  captureFullPage(url: string, outputFile: string): Promise<void>;
  resizeViewport(width: number, height: number): Promise<void>;
}

interface ScreenshotMetadata {
  filename: string;
  timestamp: string;
  dimensions: { width: number; height: number };
  theme?: string;
  component: "cli" | "web";
}
```

### Component 3: Content Aggregator

**Purpose**: Gather information from the repository to populate judging criteria sections

**Responsibilities**:

- Read and reference steering documents from .kiro/steering/
- Reference spec files from .kiro/specs/
- Identify key code files demonstrating Kiro usage
- Extract relevant examples and evidence

**Interface**:

```typescript
interface ContentAggregator {
  getSteeringDocuments(): SteeringDoc[];
  getSpecFiles(specName: string): SpecFiles;
  getKeyCodeFiles(): CodeFile[];
  generateFileReference(path: string): string;
}

interface SteeringDoc {
  name: string;
  path: string;
  purpose: string;
  keyStrategies: string[];
}

interface SpecFiles {
  requirements: string;
  design: string;
  tasks: string;
}

interface CodeFile {
  path: string;
  language: string;
  purpose: string;
  kiroGenerated: boolean;
}
```

## Data Models

### Document Content Model

```typescript
interface KiroweenDocument {
  metadata: DocumentMetadata;
  sections: {
    introduction: IntroductionSection;
    technicalGuide: TechnicalGuideSection;
    judgingCriteria: JudgingCriteriaSection;
  };
}

interface DocumentMetadata {
  title: string;
  projectName: string;
  createdDate: string;
  version: string;
}

interface IntroductionSection {
  story: string;
  overview: string;
  architecture: string;
  keyFeatures: string[];
}

interface TechnicalGuideSection {
  prerequisites: Prerequisite[];
  cliInstructions: ComponentInstructions;
  webInstructions: ComponentInstructions;
  screenshots: ScreenshotGallery;
}

interface ComponentInstructions {
  setup: Step[];
  build: Step[];
  run: Step[];
  test: Step[];
  troubleshooting: TroubleshootingTip[];
}

interface Step {
  description: string;
  command?: string;
  workingDirectory?: string;
  expectedOutput?: string;
}

interface JudgingCriteriaSection {
  potentialValue: CriteriaEvidence;
  implementation: CriteriaEvidence;
  qualityAndDesign: CriteriaEvidence;
  vibeCoding: CriteriaEvidence;
  agentHooks: CriteriaEvidence;
  specDrivenDevelopment: CriteriaEvidence;
  steeringDocuments: CriteriaEvidence;
  mcpIntegration: CriteriaEvidence;
}

interface CriteriaEvidence {
  summary: string;
  keyPoints: string[];
  fileReferences: FileReference[];
  examples: string[];
}
```

### Screenshot Gallery Model

```typescript
interface ScreenshotGallery {
  cli: ScreenshotGroup;
  web: ScreenshotGroup;
}

interface ScreenshotGroup {
  title: string;
  description: string;
  images: Screenshot[];
}

interface Screenshot {
  filename: string;
  path: string;
  caption: string;
  altText: string;
  dimensions: { width: number; height: number };
}
```

## Error Handling

### Screenshot Capture Errors

```typescript
enum ScreenshotError {
  SERVER_NOT_RUNNING = "Web server is not running",
  BROWSER_NAVIGATION_FAILED = "Failed to navigate to URL",
  THEME_NOT_APPLIED = "Theme did not apply correctly",
  CAPTURE_FAILED = "Screenshot capture failed",
  FILE_WRITE_ERROR = "Failed to write screenshot file",
}

interface ErrorHandler {
  handleScreenshotError(error: ScreenshotError, context: string): void;
  retryCapture(
    captureFunction: () => Promise<void>,
    maxRetries: number
  ): Promise<void>;
  logError(error: Error, context: string): void;
}
```

### Document Generation Errors

```typescript
enum DocumentError {
  MISSING_SECTION = "Required section is missing",
  INVALID_SCREENSHOT_PATH = "Screenshot file does not exist",
  INVALID_FILE_REFERENCE = "Referenced file does not exist",
  FORMATTING_ERROR = "Markdown formatting error",
}

interface ValidationResult {
  isValid: boolean;
  errors: DocumentError[];
  warnings: string[];
}
```

## Testing Strategy

### Document Validation Tests

```typescript
describe("KIROWEEN.md Validation", () => {
  test("all required sections are present", () => {
    const doc = parseMarkdown("kiroween-demo/KIROWEEN.md");
    expect(doc).toHaveSection("Introduction");
    expect(doc).toHaveSection("Setup Instructions");
    expect(doc).toHaveSection("Judging Criteria");
  });

  test("all screenshot references point to existing files", () => {
    const screenshots = extractScreenshotPaths("kiroween-demo/KIROWEEN.md");
    screenshots.forEach((path) => {
      expect(fs.existsSync(path)).toBe(true);
    });
  });

  test("all file references point to existing repository files", () => {
    const fileRefs = extractFileReferences("kiroween-demo/KIROWEEN.md");
    fileRefs.forEach((ref) => {
      expect(fs.existsSync(ref.path)).toBe(true);
    });
  });

  test("all code blocks have proper syntax highlighting", () => {
    const codeBlocks = extractCodeBlocks("kiroween-demo/KIROWEEN.md");
    codeBlocks.forEach((block) => {
      expect(block.language).toBeDefined();
      expect(["bash", "rust", "typescript", "json"]).toContain(block.language);
    });
  });
});
```

### Screenshot Quality Tests

```typescript
describe("Screenshot Quality", () => {
  test("CLI screenshots are full-screen terminal size", () => {
    const cliScreenshots = getScreenshots("kiroween-demo/screenshots/cli/");
    cliScreenshots.forEach((screenshot) => {
      const dimensions = getImageDimensions(screenshot);
      expect(dimensions.width).toBeGreaterThanOrEqual(1920);
      expect(dimensions.height).toBeGreaterThanOrEqual(1080);
    });
  });

  test("web screenshots show both themes", () => {
    const webScreenshots = getScreenshots("kiroween-demo/screenshots/web/");
    const retroGreenScreenshots = webScreenshots.filter((s) =>
      s.includes("retro-green")
    );
    const kiroPurpleScreenshots = webScreenshots.filter((s) =>
      s.includes("kiro-purple")
    );

    expect(retroGreenScreenshots.length).toBeGreaterThan(0);
    expect(kiroPurpleScreenshots.length).toBeGreaterThan(0);
  });

  test("web screenshots are full-screen browser size", () => {
    const webScreenshots = getScreenshots("kiroween-demo/screenshots/web/");
    webScreenshots.forEach((screenshot) => {
      const dimensions = getImageDimensions(screenshot);
      expect(dimensions.width).toBeGreaterThanOrEqual(1920);
      expect(dimensions.height).toBeGreaterThanOrEqual(1080);
    });
  });
});
```

### Content Completeness Tests

```typescript
describe("Judging Criteria Coverage", () => {
  test("Potential Value section addresses usefulness, accessibility, and impact", () => {
    const section = getSection("kiroween-demo/KIROWEEN.md", "Potential Value");
    expect(section).toContain("useful");
    expect(section).toContain("accessible");
    expect(section).toContain("impact");
  });

  test("Vibe Coding section includes specific examples", () => {
    const section = getSection("kiroween-demo/KIROWEEN.md", "Vibe Coding");
    expect(section).toMatch(/example|instance|case/i);
    expect(section).toContain("Kiro");
  });

  test("Steering Documents section references actual steering files", () => {
    const section = getSection(
      "kiroween-demo/KIROWEEN.md",
      "Steering Documents"
    );
    expect(section).toContain(".kiro/steering");
    expect(section).toMatch(/tech\.md|structure\.md|aesthetic-guide\.md/);
  });

  test("MCP section describes Chrome DevTools usage", () => {
    const section = getSection("kiroween-demo/KIROWEEN.md", "MCP");
    expect(section).toContain("Chrome DevTools");
    expect(section).toContain("screenshot");
  });
});
```

## Implementation Details

### Section 1: Project Story

**Content Strategy**:

- Open with a compelling narrative about "reading the soul of a machine"
- Describe the CLI as a low-level system monitor with retro aesthetics
- Introduce Full Soul v2 as the web visualization layer
- Explain the dual-theme CRT aesthetic
- Include a high-level architecture description

**Tone**: Engaging and slightly poetic, transitioning to technical

**Length**: 3-5 paragraphs

### Section 2: Technical Documentation

**CLI Instructions**:

````markdown
## CLI Component: Soul Core

### Prerequisites

- Rust 1.70+ and Cargo
- wasm-pack (for WASM builds)

### Setup

```bash
cd soul-core-cli
cargo build --release
```
````

### Running

```bash
# Monitor system metrics
cargo run --release -- monitor --interval 1000

# View help
cargo run --release -- --help
```

### Testing

```bash
cargo test
```

````

**Web Instructions**:
```markdown
## Web Component: Full Soul v2

### Prerequisites
- Node.js 18.17+
- npm

### Setup
```bash
cd soul-collector-web
npm install
````

### Building

```bash
npm run build
```

### Running Development Server

```bash
npm run dev
```

Access at: http://localhost:5173

### Testing

```bash
npm test
```

````

### Section 3: Screenshot Integration

**CLI Screenshots**:
- Full-screen terminal showing `monitor` command output
- Help command output showing available options
- JSON output format example

**Web Screenshots**:
- Full-page view with Retro Green theme
- Metrics dashboard with Retro Green theme
- Process monitoring with Retro Green theme
- Full-page view with Kiro Purple Ghost theme
- Metrics dashboard with Kiro Purple Ghost theme
- Process monitoring with Kiro Purple Ghost theme
- Theme switcher UI element

**Screenshot Capture Process**:
1. Build both CLI and web components
2. Start web development server
3. Use Chrome DevTools MCP to navigate and capture web screenshots
4. Capture terminal screenshots using appropriate terminal emulator
5. Resize browser to 1920x1080 for consistency
6. Switch themes and recapture web interface
7. Save all screenshots to kiroween-demo/screenshots/

### Section 4: Judging Criteria Content

**Potential Value**:
- Explain real-time monitoring use cases for developers and sysadmins
- Highlight cross-platform support (Rust + WASM)
- Describe accessibility through dual interfaces (CLI + Web)
- Articulate impact of combining performance with visualization

**Implementation**:
- Reference Rust core in soul-core-cli/src/
- Reference WASM bridge in soul-collector-web/wasm-bridge/
- Reference React components in soul-collector-web/ui/src/
- Highlight FFI protocol implementation
- Mention sysinfo, wasm-bindgen, and React integration

**Quality and Design**:
- Reference aesthetic-guide.md steering document
- Describe CRT effect implementation (scanlines, phosphor glow, glitch)
- Explain theme system architecture
- Reference specific styled components
- Include screenshots demonstrating visual polish

**Vibe Coding**:
- Describe conversational approach with Kiro
- Provide example: "I asked Kiro to create a WASM bridge with TypeScript types matching Rust structs"
- Highlight impressive generation: Complete FFI protocol with error handling
- Explain iterative refinement process

**Agent Hooks**:
- Describe any hooks created (e.g., test runner on save, build automation)
- Explain workflow improvements
- Reference .kiro/hooks/ directory if applicable
- If no hooks: explain why vibe coding was sufficient for this project

**Spec-Driven Development**:
- Reference .kiro/specs/ directory structure
- Describe requirements → design → tasks workflow
- Compare with vibe coding: "Specs provided structure for complex features, vibe coding for rapid iteration"
- Reference specific spec files by name

**Steering Documents**:
- List all steering documents: tech.md, structure.md, aesthetic-guide.md, ffi-protocol.md, project-config.md, documentation-sources.md
- Explain strategy: "Steering docs ensured consistency across 1000+ lines of code"
- Highlight biggest impact: aesthetic-guide.md for theme consistency
- Provide specific example of how steering improved responses

**MCP Integration**:
- Describe Chrome DevTools MCP for screenshot automation
- Explain workflow: "Automated browser navigation and screenshot capture for documentation"
- Highlight difficulty without MCP: "Manual screenshot capture would be error-prone and time-consuming"
- Reference this documentation as evidence of MCP value

## Design Decisions and Rationales

### Decision 1: Single Document vs. Multiple Files

**Decision**: Use a single KIROWEEN.md file rather than splitting into multiple documents

**Rationale**:
- Easier for judges to review in one place
- Better narrative flow from story to technical details to judging criteria
- Simpler to maintain and update
- Standard markdown viewers handle long documents well

### Decision 2: Screenshot Organization

**Decision**: Organize screenshots in subdirectories by component (cli/ and web/)

**Rationale**:
- Clear separation of concerns
- Easier to locate specific screenshots
- Supports future expansion (e.g., adding architecture diagrams)
- Maintains clean kiroween-demo root directory

### Decision 3: Judging Criteria as Dedicated Sections

**Decision**: Create explicit sections for each judging criterion rather than weaving throughout

**Rationale**:
- Makes it easy for judges to find relevant information
- Ensures all criteria are addressed comprehensively
- Allows for focused, evidence-based responses
- Reduces risk of missing evaluation points

### Decision 4: Automated Screenshot Capture

**Decision**: Use Chrome DevTools MCP for web screenshots rather than manual capture

**Rationale**:
- Demonstrates MCP usage (addresses judging criterion)
- Ensures consistent screenshot dimensions and quality
- Enables reproducible documentation generation
- Reduces manual effort and human error

### Decision 5: File References Over Code Duplication

**Decision**: Reference repository files rather than duplicating code in documentation

**Rationale**:
- Keeps documentation concise and readable
- Ensures accuracy (references actual implementation)
- Encourages judges to explore the codebase
- Reduces maintenance burden (no need to sync code snippets)

## Visual Design

### Document Formatting

**Headers**:
- H1: Main title and major sections (Introduction, Technical Guide, Judging Criteria)
- H2: Subsections (CLI Setup, Web Setup, Potential Value, etc.)
- H3: Detailed steps and sub-topics

**Code Blocks**:
- Always specify language for syntax highlighting
- Include comments for complex commands
- Show expected output where helpful

**Screenshots**:
- Use descriptive filenames
- Include captions explaining what is shown
- Provide alt text for accessibility
- Maintain consistent dimensions (1920x1080 for full-screen)

**Lists**:
- Use numbered lists for sequential steps
- Use bullet points for features and key points
- Use checkboxes for optional items or verification steps

### Markdown Conventions

```markdown
# Main Section

## Subsection

### Detailed Topic

**Bold** for emphasis and labels
*Italic* for technical terms on first use
`inline code` for commands, file names, and code references

```bash
# Code blocks with language specification
command --flag value
````

![Screenshot Caption](./screenshots/web/example.png)
_Figure 1: Description of what the screenshot shows_

> Blockquotes for important notes or tips

---

Horizontal rules to separate major sections

````

## Dependencies and Integration Points

### External Dependencies

1. **Chrome DevTools MCP**: Required for automated browser screenshot capture
2. **Terminal Emulator**: Required for CLI screenshot capture (system-dependent)
3. **Running Application**: Both CLI and web components must be functional

### Repository Dependencies

1. **Steering Documents**: .kiro/steering/*.md files must exist
2. **Spec Files**: .kiro/specs/ directory structure must be present
3. **Source Code**: soul-core-cli/ and soul-collector-web/ directories must contain implementation
4. **Build Artifacts**: Compiled CLI and built web application

### Integration Points

```mermaid
graph TD
    A[KIROWEEN.md] --> B[Screenshots]
    A --> C[Repository Files]
    A --> D[Steering Docs]
    A --> E[Spec Files]

    B --> F[CLI Screenshots]
    B --> G[Web Screenshots]

    G --> H[Chrome DevTools MCP]

    C --> I[soul-core-cli/]
    C --> J[soul-collector-web/]

    D --> K[.kiro/steering/]
    E --> L[.kiro/specs/]
````

## Performance Considerations

### Screenshot Generation

- **Batch Capture**: Capture all screenshots in a single session to minimize setup time
- **Caching**: Reuse screenshots if application hasn't changed
- **Optimization**: Compress PNG files to reduce repository size without losing quality

### Document Generation

- **Incremental Updates**: Only regenerate sections that have changed
- **Template System**: Use templates for repetitive sections
- **Validation**: Run validation checks before committing to catch errors early

## Security Considerations

### Screenshot Content

- **No Sensitive Data**: Ensure screenshots don't contain personal information or secrets
- **Sanitized Output**: Review CLI output for any system-specific information
- **Public Repository**: All content must be suitable for public viewing

### File References

- **Relative Paths Only**: Use relative paths to maintain portability
- **No Absolute Paths**: Avoid exposing local file system structure
- **Verified References**: Ensure all referenced files exist in the repository

This design provides a comprehensive blueprint for creating the KIROWEEN.md documentation that effectively showcases the Soul Collector project while systematically addressing all hackathon judging criteria with concrete evidence from the development process.
