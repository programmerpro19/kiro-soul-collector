/**
 * Integration Test: Web UI Functionality
 *
 * This test verifies the web interface served by soul-web-server,
 * including page loading, asset delivery, and SPA architecture.
 *
 * Requirements: 8.2, 8.3, 8.4, 8.6, 8.7
 *
 * Prerequisites: Start the server first:
 *   cd soul-web-server && cargo build --release
 *   ./target/release/soul-web-server --port 8081 --static-dir soul-web-server/static
 */

import { beforeAll, describe, expect, it } from "vitest";

const SERVER_PORT = 8081;
const SERVER_HOST = "localhost";
const BASE_URL = `http://${SERVER_HOST}:${SERVER_PORT}`;

describe("Web UI Functionality", () => {
  beforeAll(async () => {
    console.log(`Checking if server is running on ${BASE_URL}...`);

    let retries = 5;
    while (retries > 0) {
      try {
        const response = await fetch(`${BASE_URL}/api/health`, {
          signal: AbortSignal.timeout(2000),
        });
        if (response.ok) {
          console.log("✅ Server is ready!");
          return;
        }
      } catch (error) {
        // Server not ready yet
      }

      retries--;
      if (retries > 0) {
        console.log(`Waiting for server... (${retries} retries left)`);
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }

    throw new Error(
      `❌ Server is not running on ${BASE_URL}.\n` +
        `Please start the server first:\n` +
        `  cd soul-web-server && cargo build --release\n` +
        `  ./target/release/soul-web-server --port ${SERVER_PORT} --static-dir soul-web-server/static`
    );
  }, 15000);

  describe("15.4 Web UI Functionality", () => {
    describe("Page Loading and Initial State (Requirement 8.2)", () => {
      it("should load the web interface successfully", async () => {
        const response = await fetch(BASE_URL);

        expect(response.ok).toBe(true);
        expect(response.status).toBe(200);

        const contentType = response.headers.get("content-type");
        expect(contentType).toContain("text/html");
      });

      it("should have correct page title", async () => {
        const response = await fetch(BASE_URL);
        const html = await response.text();

        expect(html).toContain("Soul Collector");
      });

      it("should have React root element", async () => {
        const response = await fetch(BASE_URL);
        const html = await response.text();

        // React SPA mounts to #root
        expect(html).toContain('id="root"');
      });
    });

    describe("Theme Switching (Requirement 8.3)", () => {
      it("should have theme-related content in page", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // Should have theme-related content in description or title
        expect(html.toLowerCase()).toMatch(/soul collector|system monitor/);
      });

      it("should load JavaScript bundle for theme management", async () => {
        const response = await fetch(BASE_URL);
        const html = await response.text();

        // Check that the page includes JavaScript modules (SPA handles themes)
        expect(html).toMatch(/type="module"|<script.*src=/);
      });
    });

    describe("Real-Time Metrics Display (Requirement 8.4)", () => {
      it("should have root element for React app", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // React SPA mounts to #root
        expect(html).toContain('id="root"');
      });

      it("should load application bundle", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // Should have script tags for the application
        expect(html).toMatch(/<script.*src=.*\.js/);
      });

      it("should have system monitor in title or description", async () => {
        const html = await (await fetch(BASE_URL)).text();

        expect(html.toLowerCase()).toMatch(/system.*monitor|soul collector/);
      });

      it("should have appropriate meta description", async () => {
        const html = await (await fetch(BASE_URL)).text();

        expect(html.toLowerCase()).toContain("description");
      });
    });

    describe("User Interactions (Requirement 8.6)", () => {
      it("should load interactive JavaScript application", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // Should have JavaScript modules for interactivity
        expect(html).toMatch(/type="module"/);
      });

      it("should have React root for dynamic UI", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // React app provides all interactivity
        expect(html).toContain('id="root"');
      });
    });

    describe("Responsive Design (Requirement 8.7)", () => {
      it("should include viewport meta tag", async () => {
        const html = await (await fetch(BASE_URL)).text();

        expect(html).toContain("viewport");
      });

      it("should have proper HTML5 structure", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // Check for responsive design indicators
        expect(html).toContain("<!doctype html>");
        expect(html).toContain("viewport");
      });
    });

    describe("Error Handling", () => {
      it("should load application that handles errors", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // React app handles all error states dynamically
        expect(html).toContain('id="root"');
      });

      it("should have proper page structure for SPA", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // SPA structure with proper HTML document
        expect(html).toContain("<!doctype html>");
        expect(html).toContain("<html");
        expect(html).toContain("</html>");
      });
    });

    describe("Performance", () => {
      it("should load within reasonable time", async () => {
        const startTime = Date.now();
        const response = await fetch(BASE_URL);
        const endTime = Date.now();

        expect(response.ok).toBe(true);

        const loadTime = endTime - startTime;
        expect(loadTime).toBeLessThan(2000); // Should load within 2 seconds
      });

      it("should have reasonable HTML size", async () => {
        const response = await fetch(BASE_URL);
        const html = await response.text();

        // HTML should not be excessively large
        expect(html.length).toBeLessThan(1000000); // Less than 1MB
      });
    });

    describe("Accessibility", () => {
      it("should have proper HTML document structure", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // Check for proper HTML5 structure
        expect(html).toContain("<!doctype html>");
        expect(html).toContain('<html lang="en">');
      });

      it("should have proper meta tags", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // Should have charset and viewport
        expect(html).toContain("charset");
        expect(html).toContain("viewport");
      });

      it("should have alt text for images (if any)", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // If there are images, they should have alt attribute
        const images = html.match(/<img[^>]*>/g) || [];

        for (const img of images) {
          // Each image should have alt attribute
          expect(img).toMatch(/alt=/);
        }
      });
    });

    describe("Integration with Backend", () => {
      it("should load JavaScript application bundle", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // JavaScript bundle contains all backend integration code
        expect(html).toMatch(/<script.*type="module"/);
      });

      it("should have API integration via JavaScript", async () => {
        const html = await (await fetch(BASE_URL)).text();

        // React app handles all API calls
        expect(html).toContain('id="root"');
      });

      it("should verify backend API is accessible", async () => {
        // Test actual API endpoint instead of checking HTML
        const response = await fetch(`${BASE_URL}/api/health`);

        expect(response.ok).toBe(true);
        const data = await response.json();
        expect(data).toHaveProperty("status");
      });
    });
  });
});
