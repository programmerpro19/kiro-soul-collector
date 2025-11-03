/**
 * Test setup for Soul Collector UI
 */

import '@testing-library/jest-dom';

// Mock localStorage for tests
const localStorageMock = {
  getItem: (key: string) => {
    return localStorageMock.store[key] || null;
  },
  setItem: (key: string, value: string) => {
    localStorageMock.store[key] = value;
  },
  removeItem: (key: string) => {
    delete localStorageMock.store[key];
  },
  clear: () => {
    localStorageMock.store = {};
  },
  store: {} as Record<string, string>
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Mock window.addEventListener for storage events
const originalAddEventListener = window.addEventListener;
window.addEventListener = (type: string, listener: any, options?: any) => {
  if (type === 'storage') {
    // Mock storage event listener - do nothing in tests
    return;
  }
  return originalAddEventListener.call(window, type, listener, options);
};