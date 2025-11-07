/**
 * Backend API Client
 *
 * HTTP client for communicating with the soul-web-server backend.
 * Provides methods to fetch system metrics via REST API endpoints.
 */

import type { SystemMetrics } from '../wasm-bridge';

export interface BackendApiClientConfig {
  baseUrl: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
}

export class BackendApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public endpoint?: string
  ) {
    super(message);
    this.name = 'BackendApiError';
  }
}

export class BackendApiClient {
  private baseUrl: string;
  private timeout: number;
  private retryAttempts: number;
  private retryDelay: number;

  constructor(config: BackendApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, ''); // Remove trailing slash
    this.timeout = config.timeout ?? 5000;
    this.retryAttempts = config.retryAttempts ?? 3;
    this.retryDelay = config.retryDelay ?? 1000;
  }

  /**
   * Fetch with timeout support
   */
  private async fetchWithTimeout(
    url: string,
    options: RequestInit = {}
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        throw new BackendApiError(
          `Request timeout after ${this.timeout}ms`,
          undefined,
          url
        );
      }
      throw error;
    }
  }

  /**
   * Fetch with retry logic
   */
  private async fetchWithRetry(
    url: string,
    options: RequestInit = {}
  ): Promise<Response> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < this.retryAttempts; attempt++) {
      try {
        const response = await this.fetchWithTimeout(url, options);

        // Don't retry on client errors (4xx)
        if (response.status >= 400 && response.status < 500) {
          return response;
        }

        // Retry on server errors (5xx) or network errors
        if (response.ok || attempt === this.retryAttempts - 1) {
          return response;
        }

        // Wait before retrying
        await this.delay(this.retryDelay * (attempt + 1));
      } catch (error) {
        lastError = error as Error;

        // Don't retry on timeout for the last attempt
        if (attempt === this.retryAttempts - 1) {
          throw error;
        }

        // Wait before retrying
        await this.delay(this.retryDelay * (attempt + 1));
      }
    }

    throw (
      lastError ||
      new BackendApiError('All retry attempts failed', undefined, url)
    );
  }

  /**
   * Delay helper for retry logic
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Parse JSON response with error handling
   */
  private async parseJsonResponse<T>(
    response: Response,
    endpoint: string
  ): Promise<T> {
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new BackendApiError(
        `HTTP ${response.status}: ${errorText}`,
        response.status,
        endpoint
      );
    }

    try {
      return await response.json();
    } catch (error) {
      throw new BackendApiError(
        'Failed to parse JSON response',
        response.status,
        endpoint
      );
    }
  }

  /**
   * Health check endpoint
   */
  async getHealth(): Promise<{ status: string; timestamp: number }> {
    const endpoint = '/api/health';
    const url = `${this.baseUrl}${endpoint}`;

    const response = await this.fetchWithRetry(url);
    return this.parseJsonResponse(response, endpoint);
  }

  /**
   * Get all system metrics
   */
  async getMetrics(): Promise<SystemMetrics> {
    const endpoint = '/api/metrics';
    const url = `${this.baseUrl}${endpoint}`;

    const response = await this.fetchWithRetry(url);
    return this.parseJsonResponse(response, endpoint);
  }

  /**
   * Get CPU metrics only
   */
  async getCpuMetrics(): Promise<{
    timestamp: number;
    cpu_usage: number[];
  }> {
    const endpoint = '/api/metrics/cpu';
    const url = `${this.baseUrl}${endpoint}`;

    const response = await this.fetchWithRetry(url);
    return this.parseJsonResponse(response, endpoint);
  }

  /**
   * Get memory metrics only
   */
  async getMemoryMetrics(): Promise<{
    timestamp: number;
    memory: SystemMetrics['memory'];
  }> {
    const endpoint = '/api/metrics/memory';
    const url = `${this.baseUrl}${endpoint}`;

    const response = await this.fetchWithRetry(url);
    return this.parseJsonResponse(response, endpoint);
  }

  /**
   * Get network metrics only
   */
  async getNetworkMetrics(): Promise<{
    timestamp: number;
    network: SystemMetrics['network'];
  }> {
    const endpoint = '/api/metrics/network';
    const url = `${this.baseUrl}${endpoint}`;

    const response = await this.fetchWithRetry(url);
    return this.parseJsonResponse(response, endpoint);
  }

  /**
   * Get disk metrics only
   */
  async getDiskMetrics(): Promise<{
    timestamp: number;
    disk: SystemMetrics['disk'];
  }> {
    const endpoint = '/api/metrics/disk';
    const url = `${this.baseUrl}${endpoint}`;

    const response = await this.fetchWithRetry(url);
    return this.parseJsonResponse(response, endpoint);
  }

  /**
   * Get GPU metrics only
   */
  async getGpuMetrics(): Promise<{
    timestamp: number;
    gpu?: SystemMetrics['gpu'];
  }> {
    const endpoint = '/api/metrics/gpu';
    const url = `${this.baseUrl}${endpoint}`;

    const response = await this.fetchWithRetry(url);
    return this.parseJsonResponse(response, endpoint);
  }

  /**
   * Get system info only
   */
  async getSystemInfo(): Promise<{
    timestamp: number;
    system_info: SystemMetrics['system_info'];
  }> {
    const endpoint = '/api/metrics/system';
    const url = `${this.baseUrl}${endpoint}`;

    const response = await this.fetchWithRetry(url);
    return this.parseJsonResponse(response, endpoint);
  }

  /**
   * Check if the backend server is reachable
   */
  async isServerReachable(): Promise<boolean> {
    try {
      await this.getHealth();
      return true;
    } catch (error) {
      return false;
    }
  }
}

/**
 * Create a backend API client with default configuration
 */
export const createBackendApiClient = (
  baseUrl: string = 'http://localhost:8080',
  config?: Partial<BackendApiClientConfig>
): BackendApiClient => {
  return new BackendApiClient({
    baseUrl,
    ...config,
  });
};
