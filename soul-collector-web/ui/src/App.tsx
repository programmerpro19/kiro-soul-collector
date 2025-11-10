import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { BackendDashboardV1, WasmDashboardV1 } from './components/v1';
import { BackendDashboardV2, WasmDashboardV2 } from './components/v2';
import { AppProvider } from './context/AppProvider';

/**
 * App Content Component with Versioned Routing
 */
const AppContent: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* V2 Routes (Default) */}
        <Route path="/wasm/v2" element={<WasmDashboardV2 />} />
        <Route path="/full-soul/v2" element={<BackendDashboardV2 />} />

        {/* V1 Routes (Preserved) */}
        <Route path="/wasm/v1" element={<WasmDashboardV1 />} />
        <Route path="/full-soul/v1" element={<BackendDashboardV1 />} />

        {/* Legacy Route Redirects to V2 */}
        <Route path="/" element={<Navigate to="/wasm/v2" replace />} />
        <Route
          path="/full-soul"
          element={<Navigate to="/full-soul/v2" replace />}
        />

        {/* Catch-all redirect to default V2 WASM mode */}
        <Route path="*" element={<Navigate to="/wasm/v2" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

/**
 * Main App Component with All Providers and Error Boundary
 */
function App() {
  const handleError = (error: Error, errorInfo: React.ErrorInfo) => {
    // Log error to console for development
    console.error('App Error Boundary caught error:', error, errorInfo);

    // Report to global error handler if available
    if (typeof window !== 'undefined' && (window as any).reportError) {
      (window as any).reportError({
        type: 'AppError',
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: Date.now(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      });
    }
  };

  return (
    <ErrorBoundary
      onError={handleError}
      resetOnPropsChange={true}
      resetKeys={[]}
    >
      <AppProvider>
        <ErrorBoundary onError={handleError} resetOnPropsChange={true}>
          <AppContent />
        </ErrorBoundary>
      </AppProvider>
    </ErrorBoundary>
  );
}

export default App;
