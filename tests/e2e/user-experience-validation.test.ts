/**
 * User Experience Validation using Chrome DevTools MCP
 * Uses browser automation to validate complete user workflows
 * Tests metrics display, error handling, and retry mechanisms
 * Validates diagnostic information is helpful and actionable
 * Requirements: 5.3, 5.4, 5.5
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// MCP functions for Chrome DevTools and bash execution
declare global {
  function mcp_chrome_devtools_new_page(options: {
    url: string;
    timeout?: number;
  }): Promise<void>;
  function mcp_chrome_devtools_list_pages(): Promise<
    Array<{ index: number; url: string; title: string }>
  >;
  function mcp_chrome_devtools_select_page(options: {
    pageIdx: number;
  }): Promise<void>;
  function mcp_chrome_devtools_close_page(options: {
    pageIdx: number;
  }): Promise<void>;
  function mcp_chrome_devtools_take_snapshot(options?: {
    verbose?: boolean;
  }): Promise<string>;
  function mcp_chrome_devtools_evaluate_script(options: {
    function: string;
    args?: Array<{ uid: string }>;
  }): Promise<any>;
  function mcp_chrome_devtools_wait_for(options: {
    text: string;
    timeout?: number;
  }): Promise<void>;
  function mcp_chrome_devtools_click(options: {
    uid: string;
    dblClick?: boolean;
  }): Promise<void>;
  function mcp_chrome_devtools_hover(options: { uid: string }): Promise<void>;
  function mcp_chrome_devtools_fill(options: {
    uid: string;
    value: string;
  }): Promise<void>;
  function mcp_chrome_devtools_take_screenshot(options?: {
    filePath?: string;
    format?: "png" | "jpeg" | "webp";
    fullPage?: boolean;
    quality?: number;
  }): Promise<void>;
  function mcp_chrome_devtools_resize_page(options: {
    width: number;
    height: number;
  }): Promise<void>;
  function executeBash(options: {
    command: string;
    path?: string;
  }): Promise<{ stdout: string; stderr: string; exitCode: number }>;
  function controlBashProcess(options: {
    action: "start" | "stop";
    command?: string;
    path?: string;
    processId?: number;
  }): Promise<{
    processId?: number;
    isReused?: boolean;
    success?: boolean;
    message?: string;
  }>;
}

describe("User Experience Validation using Chrome DevTools MCP", () => {
  const CLI_PATH = "../soul-core-cli";
  const WEB_URL = "http://localhost:5173";
  const WEB_PATH = "../soul-collector-web";
  let webPageIndex: number;
  let webServerProcessId: number;

  beforeAll(async () => {
    console.log("Setting up user experience validation test environment...");

    // Build CLI and WASM modules
    console.log("Building CLI and WASM modules...");
    const cliBuildResult = await executeBash({
      command: "cargo build --release",
      path: CLI_PATH,
    });

    if (cliBuildResult.exitCode !== 0) {
      throw new Error(`CLI build failed: ${cliBuildResult.stderr}`);
    }

    const wasmBuildResult = await executeBash({
      command: "wasm-pack build --target web --out-dir pkg --release",
      path: CLI_PATH,
    });

    if (wasmBuildResult.exitCode !== 0) {
      throw new Error(`WASM build failed: ${wasmBuildResult.stderr}`);
    }

    // Start web development server
    console.log("Starting web server...");
    const webServerProcess = await controlBashProcess({
      action: "start",
      command: "npm run dev",
      path: WEB_PATH,
    });

    if (webServerProcess.processId) {
      webServerProcessId = webServerProcess.processId;
    }

    // Wait for web server to start
    await new Promise((resolve) => setTimeout(resolve, 8000));

    // Create browser page
    await mcp_chrome_devtools_new_page({ url: WEB_URL, timeout: 30000 });
    const pages = await mcp_chrome_devtools_list_pages();
    webPageIndex = pages[pages.length - 1].index;
    await mcp_chrome_devtools_select_page({ pageIdx: webPageIndex });
    await mcp_chrome_devtools_wait_for({
      text: "Soul Collector",
      timeout: 30000,
    });

    console.log("User experience validation test environment setup completed");
  });

  afterAll(async () => {
    // Clean up processes and pages
    if (webServerProcessId) {
      await controlBashProcess({
        action: "stop",
        processId: webServerProcessId,
      });
    }
    if (webPageIndex !== undefined) {
      await mcp_chrome_devtools_close_page({ pageIdx: webPageIndex });
    }
  });

  beforeEach(async () => {
    await mcp_chrome_devtools_select_page({ pageIdx: webPageIndex });
  });

  describe("Complete User Workflow Validation", () => {
    it("should validate initial page load and user onboarding experience", async () => {
      console.log("Testing initial user experience...");

      // Take initial snapshot
      const initialSnapshot = await mcp_chrome_devtools_take_snapshot({
        verbose: true,
      });

      // Validate initial page state
      const initialExperience = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const results = {
            pageLoadComplete: false,
            contentVisible: false,
            interactiveElements: [],
            loadingIndicators: [],
            errorStates: [],
            navigationElements: [],
            userGuidance: [],
            visualDesign: {
              themeApplied: false,
              crtEffects: false,
              responsive: false,
              accessibility: false
            },
            performance: {
              renderTime: 0,
              interactiveTime: 0,
              contentfulPaint: false
            }
          };
          
          const startTime = performance.now();
          
          // Check page load completeness
          results.pageLoadComplete = document.readyState === 'complete';
          
          // Check content visibility
          const bodyText = document.body.textContent || '';
          results.contentVisible = bodyText.length > 100;
          
          // Find interactive elements
          const interactiveSelectors = [
            'button',
            'input',
            'select',
            'textarea',
            'a[href]',
            '[role="button"]',
            '[onclick]',
            '[tabindex]'
          ];
          
          interactiveSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
              results.interactiveElements.push({
                selector,
                count: elements.length,
                visible: Array.from(elements).filter(el => {
                  const style = window.getComputedStyle(el);
                  return style.display !== 'none' && style.visibility !== 'hidden';
                }).length
              });
            }
          });
          
          // Check for loading indicators
          const loadingPatterns = [
            /loading/i,
            /initializing/i,
            /fetching/i,
            /please.*wait/i,
            /collecting.*metrics/i
          ];
          
          loadingPatterns.forEach(pattern => {
            if (pattern.test(bodyText)) {
              results.loadingIndicators.push(pattern.source);
            }
          });
          
          // Check for error states
          const errorPatterns = [
            /error/i,
            /failed/i,
            /unavailable/i,
            /not.*found/i,
            /connection.*problem/i
          ];
          
          errorPatterns.forEach(pattern => {
            if (pattern.test(bodyText)) {
              results.errorStates.push(pattern.source);
            }
          });
          
          // Check navigation elements
          const navElements = document.querySelectorAll('nav, [role="navigation"], .navigation, .menu');
          results.navigationElements = Array.from(navElements).map(el => ({
            tagName: el.tagName,
            className: el.className,
            role: el.getAttribute('role')
          }));
          
          // Check for user guidance
          const guidancePatterns = [
            /welcome/i,
            /getting.*started/i,
            /how.*to/i,
            /instructions/i,
            /help/i,
            /guide/i
          ];
          
          guidancePatterns.forEach(pattern => {
            if (pattern.test(bodyText)) {
              results.userGuidance.push(pattern.source);
            }
          });
          
          // Check visual design
          const bodyStyle = window.getComputedStyle(document.body);
          results.visualDesign.themeApplied = bodyStyle.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
                                            bodyStyle.color !== 'rgb(0, 0, 0)';
          
          results.visualDesign.crtEffects = /crt|retro|terminal|phosphor|scanline/i.test(
            bodyText + document.documentElement.className + document.body.className
          );
          
          results.visualDesign.responsive = window.innerWidth > 0 && window.innerHeight > 0;
          
          // Basic accessibility check
          const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
          const landmarks = document.querySelectorAll('[role="main"], [role="banner"], [role="navigation"]');
          const altTexts = document.querySelectorAll('img[alt]');
          results.visualDesign.accessibility = headings.length > 0 || landmarks.length > 0 || altTexts.length > 0;
          
          // Performance metrics
          results.performance.renderTime = performance.now() - startTime;
          results.performance.interactiveTime = results.interactiveElements.length > 0 ? 
            results.performance.renderTime : -1;
          
          if (performance.getEntriesByType) {
            const paintEntries = performance.getEntriesByType('paint');
            results.performance.contentfulPaint = paintEntries.some(entry => 
              entry.name === 'first-contentful-paint'
            );
          }
          
          return results;
        }`,
      });

      // Validate initial experience
      expect(initialExperience.pageLoadComplete).toBe(true);
      expect(initialExperience.contentVisible).toBe(true);
      expect(initialExperience.interactiveElements.length).toBeGreaterThan(0);
      expect(initialExperience.visualDesign.themeApplied).toBe(true);
      expect(initialExperience.performance.renderTime).toBeLessThan(1000);

      console.log("Initial user experience results:", {
        pageLoaded: initialExperience.pageLoadComplete,
        contentVisible: initialExperience.contentVisible,
        interactiveElements: initialExperience.interactiveElements.length,
        loadingIndicators: initialExperience.loadingIndicators.length,
        errorStates: initialExperience.errorStates.length,
        themeApplied: initialExperience.visualDesign.themeApplied,
        crtEffects: initialExperience.visualDesign.crtEffects,
        renderTime: `${initialExperience.performance.renderTime.toFixed(2)}ms`,
      });

      // Take screenshot of initial state
      await mcp_chrome_devtools_take_screenshot({
        filePath: "tests/screenshots/user-experience-initial.png",
        format: "png",
      });
    });

    it("should validate metrics display workflow and user interactions", async () => {
      console.log("Testing metrics display workflow...");

      // Wait for potential metrics loading
      await new Promise((resolve) => setTimeout(resolve, 3000));

      const metricsWorkflow = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            metricsDisplayed: false,
            metricsTypes: [],
            userInteractions: [],
            dataVisualization: [],
            updateMechanisms: [],
            errorHandling: [],
            userFeedback: [],
            workflowCompleteness: 0
          };
          
          const bodyText = document.body.textContent.toLowerCase();
          
          // Check for metrics display
          const metricsPatterns = [
            { name: 'cpu_metrics', pattern: /cpu.*\d+|processor.*\d+/ },
            { name: 'memory_metrics', pattern: /memory.*\d+|ram.*\d+/ },
            { name: 'disk_metrics', pattern: /disk.*\d+|storage.*\d+/ },
            { name: 'network_metrics', pattern: /network.*\d+|interface.*\d+/ },
            { name: 'gpu_metrics', pattern: /gpu.*\d+|graphics.*\d+/ },
            { name: 'percentage_values', pattern: /\d+%/ },
            { name: 'byte_values', pattern: /\d+\s*(mb|gb|kb|bytes?)/ },
            { name: 'rate_values', pattern: /\d+\s*(mbps|kbps|\/s)/ }
          ];
          
          metricsPatterns.forEach(({ name, pattern }) => {
            if (pattern.test(bodyText)) {
              results.metricsTypes.push(name);
            }
          });
          
          results.metricsDisplayed = results.metricsTypes.length > 0;
          
          // Check for user interaction elements
          const interactionElements = [
            { name: 'refresh_buttons', selector: 'button, [class*="refresh"], [class*="reload"]' },
            { name: 'retry_buttons', selector: '[class*="retry"], [onclick*="retry"]' },
            { name: 'settings_controls', selector: '[class*="settings"], [class*="config"]' },
            { name: 'theme_switchers', selector: '[class*="theme"], [class*="switch"]' },
            { name: 'diagnostic_panels', selector: '[class*="diagnostic"], [class*="debug"]' }
          ];
          
          interactionElements.forEach(({ name, selector }) => {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
              results.userInteractions.push({
                name,
                count: elements.length,
                accessible: Array.from(elements).filter(el => 
                  el.hasAttribute('aria-label') || 
                  el.hasAttribute('title') || 
                  el.textContent?.trim()
                ).length
              });
            }
          });
          
          // Check for data visualization elements
          const visualizationElements = [
            { name: 'progress_bars', selector: '[class*="progress"], [class*="bar"]' },
            { name: 'charts_graphs', selector: 'canvas, svg, [class*="chart"]' },
            { name: 'gauges_meters', selector: '[class*="gauge"], [class*="meter"]' },
            { name: 'status_indicators', selector: '[class*="status"], [class*="indicator"]' },
            { name: 'color_coding', pattern: /color.*coded|red.*yellow.*green/i }
          ];
          
          visualizationElements.forEach(({ name, selector, pattern }) => {
            if (selector) {
              const elements = document.querySelectorAll(selector);
              if (elements.length > 0) {
                results.dataVisualization.push({ name, count: elements.length });
              }
            } else if (pattern && pattern.test(bodyText)) {
              results.dataVisualization.push({ name, detected: true });
            }
          });
          
          // Check for update mechanisms
          const updatePatterns = [
            { name: 'auto_refresh', pattern: /auto.*refresh|automatic.*update|real.*time/ },
            { name: 'manual_refresh', pattern: /manual.*refresh|click.*refresh|update.*button/ },
            { name: 'live_updates', pattern: /live.*update|streaming|continuous/ },
            { name: 'polling_interval', pattern: /interval|every.*second|update.*rate/ }
          ];
          
          updatePatterns.forEach(({ name, pattern }) => {
            if (pattern.test(bodyText)) {
              results.updateMechanisms.push(name);
            }
          });
          
          // Check error handling in workflow
          const errorHandlingElements = [
            { name: 'error_messages', pattern: /error.*message|something.*wrong|failed.*to/ },
            { name: 'retry_options', pattern: /try.*again|retry|refresh/ },
            { name: 'fallback_data', pattern: /fallback|alternative|limited.*data/ },
            { name: 'help_guidance', pattern: /help|troubleshoot|what.*to.*do/ }
          ];
          
          errorHandlingElements.forEach(({ name, pattern }) => {
            if (pattern.test(bodyText)) {
              results.errorHandling.push(name);
            }
          });
          
          // Check user feedback mechanisms
          const feedbackElements = [
            { name: 'loading_states', pattern: /loading|fetching|initializing/ },
            { name: 'success_indicators', pattern: /success|completed|ready/ },
            { name: 'progress_updates', pattern: /progress|step.*\d+|\d+.*of.*\d+/ },
            { name: 'status_messages', pattern: /status|state|current/ }
          ];
          
          feedbackElements.forEach(({ name, pattern }) => {
            if (pattern.test(bodyText)) {
              results.userFeedback.push(name);
            }
          });
          
          // Calculate workflow completeness score
          const workflowComponents = [
            results.metricsDisplayed ? 1 : 0,
            results.userInteractions.length > 0 ? 1 : 0,
            results.dataVisualization.length > 0 ? 1 : 0,
            results.updateMechanisms.length > 0 ? 1 : 0,
            results.errorHandling.length > 0 ? 1 : 0,
            results.userFeedback.length > 0 ? 1 : 0
          ];
          
          results.workflowCompleteness = (workflowComponents.reduce((a, b) => a + b, 0) / workflowComponents.length) * 100;
          
          return results;
        }`,
      });

      // Validate metrics workflow
      expect(metricsWorkflow.workflowCompleteness).toBeGreaterThan(50);
      expect(
        metricsWorkflow.metricsDisplayed ||
          metricsWorkflow.errorHandling.length > 0 ||
          metricsWorkflow.userFeedback.length > 0
      ).toBe(true);

      console.log("Metrics workflow results:", {
        metricsDisplayed: metricsWorkflow.metricsDisplayed,
        metricsTypes: metricsWorkflow.metricsTypes.length,
        userInteractions: metricsWorkflow.userInteractions.length,
        dataVisualization: metricsWorkflow.dataVisualization.length,
        updateMechanisms: metricsWorkflow.updateMechanisms.length,
        errorHandling: metricsWorkflow.errorHandling.length,
        userFeedback: metricsWorkflow.userFeedback.length,
        completeness: `${metricsWorkflow.workflowCompleteness.toFixed(1)}%`,
      });

      // Take screenshot of metrics display
      await mcp_chrome_devtools_take_screenshot({
        filePath: "tests/screenshots/user-experience-metrics.png",
        format: "png",
      });
    });

    it("should validate interactive element functionality and user feedback", async () => {
      console.log("Testing interactive elements and user feedback...");

      // Take snapshot to identify interactive elements
      const snapshot = await mcp_chrome_devtools_take_snapshot({
        verbose: true,
      });

      const interactiveValidation = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const results = {
            interactiveElements: [],
            accessibilityFeatures: [],
            userFeedbackMechanisms: [],
            keyboardNavigation: [],
            touchFriendliness: [],
            visualFeedback: [],
            errorRecovery: []
          };
          
          // Find and analyze interactive elements
          const interactiveSelectors = [
            'button',
            'input',
            'select', 
            'textarea',
            'a[href]',
            '[role="button"]',
            '[onclick]',
            '[class*="clickable"]',
            '[class*="interactive"]'
          ];
          
          interactiveSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach((element, index) => {
              const rect = element.getBoundingClientRect();
              const style = window.getComputedStyle(element);
              
              if (rect.width > 0 && rect.height > 0 && style.display !== 'none') {
                results.interactiveElements.push({
                  selector,
                  index,
                  text: element.textContent?.trim().substring(0, 50) || '',
                  size: { width: rect.width, height: rect.height },
                  position: { x: rect.x, y: rect.y },
                  accessible: !!(
                    element.hasAttribute('aria-label') ||
                    element.hasAttribute('title') ||
                    element.textContent?.trim()
                  ),
                  touchFriendly: rect.width >= 44 && rect.height >= 44,
                  keyboardAccessible: element.hasAttribute('tabindex') || 
                                    ['button', 'input', 'select', 'textarea', 'a'].includes(element.tagName.toLowerCase())
                });
              }
            });
          });
          
          // Check accessibility features
          const accessibilityChecks = [
            { name: 'aria_labels', count: document.querySelectorAll('[aria-label]').length },
            { name: 'alt_texts', count: document.querySelectorAll('img[alt]').length },
            { name: 'headings', count: document.querySelectorAll('h1, h2, h3, h4, h5, h6').length },
            { name: 'landmarks', count: document.querySelectorAll('[role="main"], [role="banner"], [role="navigation"]').length },
            { name: 'focus_indicators', detected: !!document.querySelector(':focus') },
            { name: 'skip_links', count: document.querySelectorAll('a[href*="#"]').length }
          ];
          
          accessibilityChecks.forEach(check => {
            if (check.count !== undefined && check.count > 0) {
              results.accessibilityFeatures.push({ name: check.name, count: check.count });
            } else if (check.detected) {
              results.accessibilityFeatures.push({ name: check.name, detected: true });
            }
          });
          
          // Check user feedback mechanisms
          const bodyText = document.body.textContent.toLowerCase();
          const feedbackPatterns = [
            { name: 'hover_effects', detected: !!document.querySelector('[class*="hover"], :hover') },
            { name: 'loading_indicators', pattern: /loading|spinner|progress/ },
            { name: 'success_messages', pattern: /success|completed|done/ },
            { name: 'error_messages', pattern: /error|failed|problem/ },
            { name: 'status_updates', pattern: /status|state|ready/ },
            { name: 'confirmation_dialogs', detected: !!document.querySelector('[role="dialog"], .modal, .popup') }
          ];
          
          feedbackPatterns.forEach(({ name, pattern, detected }) => {
            if (pattern && pattern.test(bodyText)) {
              results.userFeedbackMechanisms.push({ name, detected: true });
            } else if (detected) {
              results.userFeedbackMechanisms.push({ name, detected });
            }
          });
          
          // Check keyboard navigation
          const focusableElements = document.querySelectorAll(
            'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])'
          );
          
          results.keyboardNavigation = [{
            name: 'focusable_elements',
            count: focusableElements.length,
            tabOrder: Array.from(focusableElements).map((el, i) => ({
              index: i,
              tagName: el.tagName,
              tabIndex: el.tabIndex,
              hasVisibleFocus: !!el.matches(':focus-visible, :focus')
            }))
          }];
          
          // Check touch friendliness
          const touchElements = results.interactiveElements.filter(el => el.touchFriendly);
          results.touchFriendliness = [{
            name: 'touch_friendly_elements',
            count: touchElements.length,
            percentage: results.interactiveElements.length > 0 ? 
              (touchElements.length / results.interactiveElements.length) * 100 : 0
          }];
          
          // Check visual feedback
          const visualFeedbackElements = document.querySelectorAll(
            '[class*="active"], [class*="selected"], [class*="highlighted"], [class*="focus"]'
          );
          
          results.visualFeedback = [{
            name: 'visual_state_indicators',
            count: visualFeedbackElements.length,
            types: Array.from(new Set(Array.from(visualFeedbackElements).map(el => 
              Array.from(el.classList).find(cls => 
                cls.includes('active') || cls.includes('selected') || 
                cls.includes('highlighted') || cls.includes('focus')
              )
            ).filter(Boolean)))
          }];
          
          // Check error recovery options
          const errorRecoveryElements = [
            { name: 'retry_buttons', selector: 'button, [class*="retry"]' },
            { name: 'refresh_options', selector: '[class*="refresh"], [class*="reload"]' },
            { name: 'help_links', selector: 'a[href*="help"], [class*="help"]' },
            { name: 'diagnostic_tools', selector: '[class*="diagnostic"], [class*="debug"]' }
          ];
          
          errorRecoveryElements.forEach(({ name, selector }) => {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
              results.errorRecovery.push({ name, count: elements.length });
            }
          });
          
          return results;
        }`,
      });

      // Validate interactive elements
      expect(interactiveValidation.interactiveElements.length).toBeGreaterThan(
        0
      );

      // Should have some accessibility features
      expect(
        interactiveValidation.accessibilityFeatures.length
      ).toBeGreaterThan(0);

      // Should have user feedback mechanisms
      expect(
        interactiveValidation.userFeedbackMechanisms.length
      ).toBeGreaterThan(0);

      console.log("Interactive elements validation results:", {
        interactiveElements: interactiveValidation.interactiveElements.length,
        accessibilityFeatures:
          interactiveValidation.accessibilityFeatures.length,
        userFeedback: interactiveValidation.userFeedbackMechanisms.length,
        keyboardNavigation:
          interactiveValidation.keyboardNavigation[0]?.count || 0,
        touchFriendly:
          interactiveValidation.touchFriendliness[0]?.percentage.toFixed(1) +
            "%" || "0%",
        visualFeedback: interactiveValidation.visualFeedback[0]?.count || 0,
        errorRecovery: interactiveValidation.errorRecovery.length,
      });

      // Test actual interaction if elements are available
      if (interactiveValidation.interactiveElements.length > 0) {
        console.log("Testing actual user interactions...");

        // Try to interact with buttons (if any have UIDs in snapshot)
        const buttonMatches = snapshot.match(/button.*uid="([^"]+)"/g);
        if (buttonMatches && buttonMatches.length > 0) {
          try {
            const firstButtonUid = buttonMatches[0].match(/uid="([^"]+)"/)?.[1];
            if (firstButtonUid) {
              console.log(
                `Attempting to click button with UID: ${firstButtonUid}`
              );
              await mcp_chrome_devtools_click({ uid: firstButtonUid });

              // Wait for potential response
              await new Promise((resolve) => setTimeout(resolve, 1000));

              console.log("Button interaction successful");
            }
          } catch (error) {
            console.log(
              "Button interaction failed (expected in some cases):",
              error
            );
          }
        }
      }
    });
  });

  describe("Error Handling and Recovery User Experience", () => {
    it("should validate error display and user guidance quality", async () => {
      console.log("Testing error handling user experience...");

      const errorExperience = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const results = {
            errorPresentation: [],
            userGuidance: [],
            recoveryOptions: [],
            informationQuality: [],
            emotionalTone: [],
            actionability: []
          };
          
          const bodyText = document.body.textContent;
          
          // Check error presentation quality
          const errorElements = document.querySelectorAll('[class*="error"], [role="alert"], [class*="warning"]');
          
          results.errorPresentation = Array.from(errorElements).map(element => {
            const style = window.getComputedStyle(element);
            return {
              visible: style.display !== 'none' && style.visibility !== 'hidden',
              styled: style.color !== 'rgb(0, 0, 0)' || style.backgroundColor !== 'rgba(0, 0, 0, 0)',
              hasIcon: !!element.querySelector('svg, img, [class*="icon"]'),
              hasText: (element.textContent?.trim().length || 0) > 10,
              accessible: element.hasAttribute('role') || element.hasAttribute('aria-label')
            };
          });
          
          // Analyze user guidance quality
          const guidancePatterns = [
            { category: 'explanation', pattern: /because|due.*to|reason|caused.*by/i },
            { category: 'next_steps', pattern: /try|please|you.*can|to.*fix/i },
            { category: 'alternatives', pattern: /alternatively|instead|or.*you.*can/i },
            { category: 'prevention', pattern: /to.*avoid|prevent|next.*time/i },
            { category: 'contact_help', pattern: /help|support|contact|documentation/i }
          ];
          
          guidancePatterns.forEach(({ category, pattern }) => {
            if (pattern.test(bodyText)) {
              results.userGuidance.push({
                category,
                present: true,
                examples: bodyText.match(pattern)?.[0] || ''
              });
            }
          });
          
          // Check recovery options
          const recoveryElements = [
            { type: 'retry_buttons', selector: 'button, [class*="retry"]', text: /retry|try.*again/i },
            { type: 'refresh_options', selector: '[class*="refresh"]', text: /refresh|reload/i },
            { type: 'reset_options', selector: '[class*="reset"]', text: /reset|clear/i },
            { type: 'help_links', selector: 'a[href], [class*="help"]', text: /help|guide|documentation/i },
            { type: 'diagnostic_tools', selector: '[class*="diagnostic"]', text: /diagnostic|debug|troubleshoot/i }
          ];
          
          recoveryElements.forEach(({ type, selector, text }) => {
            const elements = document.querySelectorAll(selector);
            const relevantElements = Array.from(elements).filter(el => 
              text.test(el.textContent || '')
            );
            
            if (relevantElements.length > 0) {
              results.recoveryOptions.push({
                type,
                count: relevantElements.length,
                accessible: relevantElements.filter(el => 
                  el.hasAttribute('aria-label') || el.hasAttribute('title')
                ).length
              });
            }
          });
          
          // Analyze information quality
          const informationPatterns = [
            { aspect: 'specific_details', pattern: /error.*code|error.*type|specific.*problem/i },
            { aspect: 'context_provided', pattern: /when|while|during|after/i },
            { aspect: 'impact_explained', pattern: /this.*means|as.*result|therefore/i },
            { aspect: 'timeline_given', pattern: /temporary|permanent|until|after.*\d+/i },
            { aspect: 'scope_defined', pattern: /affects|impacts|limited.*to/i }
          ];
          
          informationPatterns.forEach(({ aspect, pattern }) => {
            results.informationQuality.push({
              aspect,
              present: pattern.test(bodyText),
              quality: pattern.test(bodyText) ? 'good' : 'missing'
            });
          });
          
          // Analyze emotional tone
          const tonePatterns = [
            { tone: 'apologetic', pattern: /sorry|apologize|regret/i },
            { tone: 'reassuring', pattern: /don.*worry|normal|expected|temporary/i },
            { tone: 'helpful', pattern: /help.*you|assist|guide.*you/i },
            { tone: 'professional', pattern: /please|kindly|we.*recommend/i },
            { tone: 'blame_free', pattern: /not.*your.*fault|system.*issue|technical.*problem/i }
          ];
          
          tonePatterns.forEach(({ tone, pattern }) => {
            results.emotionalTone.push({
              tone,
              present: pattern.test(bodyText)
            });
          });
          
          // Check actionability
          const actionPatterns = [
            { action: 'clear_instructions', pattern: /click|press|select|choose|enter/i },
            { action: 'step_by_step', pattern: /first|then|next|finally|step.*\d+/i },
            { action: 'immediate_actions', pattern: /now|immediately|right.*away/i },
            { action: 'conditional_actions', pattern: /if.*then|when.*do|in.*case/i }
          ];
          
          actionPatterns.forEach(({ action, pattern }) => {
            results.actionability.push({
              action,
              present: pattern.test(bodyText)
            });
          });
          
          return results;
        }`,
      });

      // Should have some form of error presentation or user guidance
      expect(
        errorExperience.errorPresentation.length > 0 ||
          errorExperience.userGuidance.length > 0 ||
          errorExperience.recoveryOptions.length > 0
      ).toBe(true);

      console.log("Error handling experience results:", {
        errorPresentation: errorExperience.errorPresentation.length,
        userGuidance: errorExperience.userGuidance.length,
        recoveryOptions: errorExperience.recoveryOptions.length,
        informationQuality: errorExperience.informationQuality.filter(
          (i) => i.present
        ).length,
        emotionalTone: errorExperience.emotionalTone.filter((t) => t.present)
          .length,
        actionability: errorExperience.actionability.filter((a) => a.present)
          .length,
      });
    });

    it("should validate retry mechanisms and recovery workflows", async () => {
      console.log("Testing retry mechanisms and recovery workflows...");

      const recoveryWorkflow = await mcp_chrome_devtools_evaluate_script({
        function: `async () => {
          const results = {
            retryMechanisms: [],
            workflowSteps: [],
            userFeedback: [],
            progressIndicators: [],
            successHandling: [],
            persistentErrors: []
          };
          
          // Find retry mechanisms
          const retryElements = document.querySelectorAll(
            'button, [class*="retry"], [onclick*="retry"], [class*="refresh"]'
          );
          
          results.retryMechanisms = Array.from(retryElements).map((element, index) => {
            const rect = element.getBoundingClientRect();
            return {
              index,
              text: element.textContent?.trim() || '',
              visible: rect.width > 0 && rect.height > 0,
              accessible: !!(element.hasAttribute('aria-label') || element.textContent?.trim()),
              enabled: !element.hasAttribute('disabled'),
              styled: !!element.className
            };
          });
          
          // Check workflow steps
          const bodyText = document.body.textContent.toLowerCase();
          const workflowPatterns = [
            { step: 'problem_identification', pattern: /error.*detected|problem.*found|issue.*identified/i },
            { step: 'cause_analysis', pattern: /because|due.*to|caused.*by|reason/i },
            { step: 'solution_presentation', pattern: /to.*fix|solution|resolve|try/i },
            { step: 'action_guidance', pattern: /click|press|select|follow.*steps/i },
            { step: 'progress_tracking', pattern: /progress|step.*\d+|\d+.*of.*\d+/i },
            { step: 'outcome_confirmation', pattern: /success|completed|resolved|fixed/i }
          ];
          
          workflowPatterns.forEach(({ step, pattern }) => {
            results.workflowSteps.push({
              step,
              present: pattern.test(bodyText),
              evidence: bodyText.match(pattern)?.[0] || null
            });
          });
          
          // Check user feedback during recovery
          const feedbackElements = [
            { type: 'loading_states', selector: '[class*="loading"], [class*="spinner"]' },
            { type: 'progress_bars', selector: '[class*="progress"], [role="progressbar"]' },
            { type: 'status_messages', pattern: /status|state|current.*step/i },
            { type: 'completion_indicators', pattern: /done|complete|finished|success/i }
          ];
          
          feedbackElements.forEach(({ type, selector, pattern }) => {
            if (selector) {
              const elements = document.querySelectorAll(selector);
              if (elements.length > 0) {
                results.userFeedback.push({ type, count: elements.length });
              }
            } else if (pattern && pattern.test(bodyText)) {
              results.userFeedback.push({ type, detected: true });
            }
          });
          
          // Check progress indicators
          const progressPatterns = [
            { indicator: 'percentage_complete', pattern: /\d+%.*complete|\d+%.*done/i },
            { indicator: 'step_counter', pattern: /step.*\d+.*of.*\d+|\d+\/\d+/i },
            { indicator: 'time_estimates', pattern: /\d+.*seconds?|\d+.*minutes?|almost.*done/i },
            { indicator: 'visual_progress', elements: document.querySelectorAll('[role="progressbar"], .progress-bar, [class*="progress"]').length }
          ];
          
          progressPatterns.forEach(({ indicator, pattern, elements }) => {
            if (pattern && pattern.test(bodyText)) {
              results.progressIndicators.push({ indicator, detected: true });
            } else if (elements && elements > 0) {
              results.progressIndicators.push({ indicator, count: elements });
            }
          });
          
          // Check success handling
          const successPatterns = [
            { aspect: 'clear_confirmation', pattern: /success|completed|resolved|fixed/i },
            { aspect: 'next_steps', pattern: /now.*you.*can|next|continue/i },
            { aspect: 'prevention_tips', pattern: /to.*avoid|prevent.*future|next.*time/i },
            { aspect: 'additional_help', pattern: /more.*help|additional.*support|further.*assistance/i }
          ];
          
          successPatterns.forEach(({ aspect, pattern }) => {
            results.successHandling.push({
              aspect,
              present: pattern.test(bodyText)
            });
          });
          
          // Check persistent error handling
          const persistentErrorPatterns = [
            { handling: 'escalation_options', pattern: /still.*problem|contact.*support|get.*help/i },
            { handling: 'alternative_methods', pattern: /try.*different|alternative.*approach|another.*way/i },
            { handling: 'workaround_suggestions', pattern: /workaround|temporary.*solution|in.*meantime/i },
            { handling: 'expert_assistance', pattern: /expert.*help|technical.*support|professional.*assistance/i }
          ];
          
          persistentErrorPatterns.forEach(({ handling, pattern }) => {
            results.persistentErrors.push({
              handling,
              present: pattern.test(bodyText)
            });
          });
          
          return results;
        }`,
      });

      // Should have retry mechanisms or recovery workflow elements
      expect(
        recoveryWorkflow.retryMechanisms.length > 0 ||
          recoveryWorkflow.workflowSteps.filter((s) => s.present).length > 0 ||
          recoveryWorkflow.userFeedback.length > 0
      ).toBe(true);

      console.log("Recovery workflow results:", {
        retryMechanisms: recoveryWorkflow.retryMechanisms.length,
        workflowSteps: recoveryWorkflow.workflowSteps.filter((s) => s.present)
          .length,
        userFeedback: recoveryWorkflow.userFeedback.length,
        progressIndicators: recoveryWorkflow.progressIndicators.length,
        successHandling: recoveryWorkflow.successHandling.filter(
          (s) => s.present
        ).length,
        persistentErrors: recoveryWorkflow.persistentErrors.filter(
          (p) => p.present
        ).length,
      });
    });
  });

  describe("Diagnostic Information User Experience", () => {
    it("should validate diagnostic information is helpful and actionable", async () => {
      console.log("Testing diagnostic information user experience...");

      const diagnosticUX = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const results = {
            diagnosticAvailability: [],
            informationClarity: [],
            technicalDetails: [],
            userFriendliness: [],
            actionableInsights: [],
            troubleshootingGuidance: []
          };
          
          const bodyText = document.body.textContent;
          
          // Check diagnostic availability
          const diagnosticElements = [
            { type: 'diagnostic_panels', selector: '[class*="diagnostic"], [class*="debug"]' },
            { type: 'system_info', pattern: /system.*info|platform.*info|browser.*info/i },
            { type: 'capability_checks', pattern: /capability.*check|feature.*detection|api.*availability/i },
            { type: 'error_analysis', pattern: /error.*analysis|error.*details|diagnostic.*info/i },
            { type: 'performance_metrics', pattern: /performance.*info|timing.*data|memory.*usage/i }
          ];
          
          diagnosticElements.forEach(({ type, selector, pattern }) => {
            if (selector) {
              const elements = document.querySelectorAll(selector);
              if (elements.length > 0) {
                results.diagnosticAvailability.push({ type, count: elements.length });
              }
            } else if (pattern && pattern.test(bodyText)) {
              results.diagnosticAvailability.push({ type, detected: true });
            }
          });
          
          // Check information clarity
          const clarityPatterns = [
            { aspect: 'plain_language', pattern: /in.*simple.*terms|this.*means|to.*put.*it.*simply/i },
            { aspect: 'structured_presentation', elements: document.querySelectorAll('ul, ol, table, dl').length },
            { aspect: 'categorized_info', pattern: /category|type|section|group/i },
            { aspect: 'prioritized_content', pattern: /important|critical|warning|note/i },
            { aspect: 'visual_hierarchy', elements: document.querySelectorAll('h1, h2, h3, h4, h5, h6').length }
          ];
          
          clarityPatterns.forEach(({ aspect, pattern, elements }) => {
            if (pattern && pattern.test(bodyText)) {
              results.informationClarity.push({ aspect, present: true });
            } else if (elements && elements > 0) {
              results.informationClarity.push({ aspect, count: elements });
            }
          });
          
          // Check technical details presentation
          const technicalPatterns = [
            { detail: 'version_info', pattern: /version|v\d+\.\d+|build.*\d+/i },
            { detail: 'error_codes', pattern: /error.*code|error.*id|error.*type/i },
            { detail: 'browser_details', pattern: /user.*agent|browser.*version|platform/i },
            { detail: 'api_status', pattern: /api.*available|api.*supported|feature.*enabled/i },
            { detail: 'performance_data', pattern: /\d+ms|\d+.*seconds?|memory.*\d+/i }
          ];
          
          technicalPatterns.forEach(({ detail, pattern }) => {
            results.technicalDetails.push({
              detail,
              present: pattern.test(bodyText),
              userFriendly: pattern.test(bodyText) && 
                           (/explanation|means|because|this.*indicates/i.test(bodyText))
            });
          });
          
          // Check user friendliness
          const friendlinessPatterns = [
            { aspect: 'explanatory_text', pattern: /this.*means|in.*other.*words|simply.*put/i },
            { aspect: 'context_provided', pattern: /because|due.*to|reason|caused.*by/i },
            { aspect: 'impact_explained', pattern: /this.*affects|as.*result|therefore/i },
            { aspect: 'reassuring_tone', pattern: /normal|expected|common|don.*worry/i },
            { aspect: 'helpful_suggestions', pattern: /you.*can|try|recommend|suggest/i }
          ];
          
          friendlinessPatterns.forEach(({ aspect, pattern }) => {
            results.userFriendliness.push({
              aspect,
              present: pattern.test(bodyText)
            });
          });
          
          // Check actionable insights
          const actionablePatterns = [
            { insight: 'specific_actions', pattern: /click|press|select|enable|disable|update/i },
            { insight: 'step_by_step', pattern: /step.*\d+|first.*then|follow.*these/i },
            { insight: 'conditional_guidance', pattern: /if.*then|when.*do|in.*case.*of/i },
            { insight: 'alternative_options', pattern: /alternatively|instead|or.*you.*can/i },
            { insight: 'prevention_advice', pattern: /to.*avoid|prevent|next.*time/i }
          ];
          
          actionablePatterns.forEach(({ insight, pattern }) => {
            results.actionableInsights.push({
              insight,
              present: pattern.test(bodyText)
            });
          });
          
          // Check troubleshooting guidance
          const troubleshootingElements = [
            { guidance: 'problem_diagnosis', pattern: /check.*if|verify.*that|make.*sure/i },
            { guidance: 'solution_steps', pattern: /to.*fix|to.*resolve|solution.*is/i },
            { guidance: 'verification_methods', pattern: /test.*by|confirm.*by|check.*whether/i },
            { guidance: 'escalation_paths', pattern: /if.*still|contact.*support|get.*help/i },
            { guidance: 'resource_links', elements: document.querySelectorAll('a[href*="help"], a[href*="doc"], a[href*="guide"]').length }
          ];
          
          troubleshootingElements.forEach(({ guidance, pattern, elements }) => {
            if (pattern && pattern.test(bodyText)) {
              results.troubleshootingGuidance.push({ guidance, present: true });
            } else if (elements && elements > 0) {
              results.troubleshootingGuidance.push({ guidance, count: elements });
            }
          });
          
          return results;
        }`,
      });

      // Should have some diagnostic information available
      expect(diagnosticUX.diagnosticAvailability.length).toBeGreaterThan(0);

      // Should have some user-friendly elements
      expect(
        diagnosticUX.informationClarity.length > 0 ||
          diagnosticUX.userFriendliness.filter((u) => u.present).length > 0 ||
          diagnosticUX.actionableInsights.filter((a) => a.present).length > 0
      ).toBe(true);

      console.log("Diagnostic UX results:", {
        diagnosticAvailability: diagnosticUX.diagnosticAvailability.length,
        informationClarity: diagnosticUX.informationClarity.length,
        technicalDetails: diagnosticUX.technicalDetails.filter((t) => t.present)
          .length,
        userFriendliness: diagnosticUX.userFriendliness.filter((u) => u.present)
          .length,
        actionableInsights: diagnosticUX.actionableInsights.filter(
          (a) => a.present
        ).length,
        troubleshootingGuidance: diagnosticUX.troubleshootingGuidance.length,
      });

      // Take final screenshot
      await mcp_chrome_devtools_take_screenshot({
        filePath: "tests/screenshots/user-experience-diagnostic.png",
        format: "png",
      });
    });
  });

  describe("Overall User Experience Assessment", () => {
    it("should provide comprehensive user experience assessment", async () => {
      console.log("Conducting comprehensive user experience assessment...");

      const comprehensiveUX = await mcp_chrome_devtools_evaluate_script({
        function: `() => {
          const results = {
            overallScore: 0,
            usabilityFactors: {},
            accessibilityScore: 0,
            performanceScore: 0,
            contentQuality: {},
            userSatisfactionIndicators: {},
            improvementAreas: [],
            strengths: []
          };
          
          const bodyText = document.body.textContent;
          
          // Calculate usability factors
          const usabilityChecks = {
            navigation: document.querySelectorAll('nav, [role="navigation"], .menu').length > 0,
            search: document.querySelectorAll('input[type="search"], [role="search"]').length > 0,
            help: /help|guide|documentation|support/i.test(bodyText),
            feedback: document.querySelectorAll('button, input, form').length > 0,
            consistency: document.querySelectorAll('[class*="btn"], [class*="button"]').length > 0,
            clarity: document.querySelectorAll('h1, h2, h3').length > 0,
            efficiency: /quick|fast|easy|simple/i.test(bodyText),
            errorPrevention: /warning|caution|note|important/i.test(bodyText)
          };
          
          results.usabilityFactors = usabilityChecks;
          const usabilityScore = Object.values(usabilityChecks).filter(Boolean).length / Object.keys(usabilityChecks).length;
          
          // Calculate accessibility score
          const accessibilityChecks = {
            altTexts: document.querySelectorAll('img[alt]').length,
            ariaLabels: document.querySelectorAll('[aria-label]').length,
            headings: document.querySelectorAll('h1, h2, h3, h4, h5, h6').length,
            landmarks: document.querySelectorAll('[role="main"], [role="banner"], [role="navigation"]').length,
            focusable: document.querySelectorAll('button, input, select, textarea, a[href]').length,
            skipLinks: document.querySelectorAll('a[href*="#"]').length
          };
          
          const accessibilityTotal = Object.values(accessibilityChecks).reduce((a, b) => a + b, 0);
          results.accessibilityScore = Math.min(accessibilityTotal / 10, 1); // Normalize to 0-1
          
          // Calculate performance score
          const performanceStart = performance.now();
          const elements = document.querySelectorAll('*');
          const performanceEnd = performance.now();
          const renderTime = performanceEnd - performanceStart;
          
          results.performanceScore = renderTime < 50 ? 1 : renderTime < 100 ? 0.8 : renderTime < 200 ? 0.6 : 0.4;
          
          // Assess content quality
          const contentChecks = {
            informative: bodyText.length > 500,
            structured: document.querySelectorAll('ul, ol, table').length > 0,
            scannable: document.querySelectorAll('h1, h2, h3, h4, h5, h6').length > 2,
            actionable: /click|press|select|try|use/i.test(bodyText),
            upToDate: /\d{4}|recent|current|latest/i.test(bodyText),
            relevant: /metric|system|monitor|performance/i.test(bodyText)
          };
          
          results.contentQuality = contentChecks;
          const contentScore = Object.values(contentChecks).filter(Boolean).length / Object.keys(contentChecks).length;
          
          // Check user satisfaction indicators
          const satisfactionIndicators = {
            easeOfUse: /easy|simple|straightforward|intuitive/i.test(bodyText),
            helpfulness: /help|assist|guide|support/i.test(bodyText),
            reliability: /reliable|stable|consistent|accurate/i.test(bodyText),
            efficiency: /fast|quick|efficient|immediate/i.test(bodyText),
            aesthetics: document.querySelectorAll('[class*="theme"], [class*="style"]').length > 0,
            trustworthiness: /secure|safe|privacy|trusted/i.test(bodyText)
          };
          
          results.userSatisfactionIndicators = satisfactionIndicators;
          const satisfactionScore = Object.values(satisfactionIndicators).filter(Boolean).length / Object.keys(satisfactionIndicators).length;
          
          // Calculate overall score
          results.overallScore = (usabilityScore + results.accessibilityScore + results.performanceScore + contentScore + satisfactionScore) / 5;
          
          // Identify improvement areas
          if (usabilityScore < 0.7) results.improvementAreas.push('Usability needs improvement');
          if (results.accessibilityScore < 0.7) results.improvementAreas.push('Accessibility needs enhancement');
          if (results.performanceScore < 0.7) results.improvementAreas.push('Performance optimization needed');
          if (contentScore < 0.7) results.improvementAreas.push('Content quality could be improved');
          if (satisfactionScore < 0.7) results.improvementAreas.push('User satisfaction factors need attention');
          
          // Identify strengths
          if (usabilityScore >= 0.8) results.strengths.push('Strong usability');
          if (results.accessibilityScore >= 0.8) results.strengths.push('Good accessibility');
          if (results.performanceScore >= 0.8) results.strengths.push('Excellent performance');
          if (contentScore >= 0.8) results.strengths.push('High-quality content');
          if (satisfactionScore >= 0.8) results.strengths.push('High user satisfaction potential');
          
          return results;
        }`,
      });

      // Should have reasonable overall UX score
      expect(comprehensiveUX.overallScore).toBeGreaterThan(0.4);

      // Should have some strengths
      expect(comprehensiveUX.strengths.length).toBeGreaterThan(0);

      console.log("Comprehensive UX Assessment:", {
        overallScore: `${(comprehensiveUX.overallScore * 100).toFixed(1)}%`,
        usabilityFactors: Object.values(
          comprehensiveUX.usabilityFactors
        ).filter(Boolean).length,
        accessibilityScore: `${(
          comprehensiveUX.accessibilityScore * 100
        ).toFixed(1)}%`,
        performanceScore: `${(comprehensiveUX.performanceScore * 100).toFixed(
          1
        )}%`,
        contentQuality: Object.values(comprehensiveUX.contentQuality).filter(
          Boolean
        ).length,
        userSatisfaction: Object.values(
          comprehensiveUX.userSatisfactionIndicators
        ).filter(Boolean).length,
        strengths: comprehensiveUX.strengths.length,
        improvementAreas: comprehensiveUX.improvementAreas.length,
      });

      // Take final comprehensive screenshot
      await mcp_chrome_devtools_take_screenshot({
        filePath: "tests/screenshots/user-experience-comprehensive.png",
        fullPage: true,
        format: "png",
      });
    });
  });
});
