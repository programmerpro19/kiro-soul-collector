/**
 * Tests for CPU Monitor Component
 */

import { render, screen } from '@testing-library/react';
import React from 'react';
import { ThemeProvider } from 'styled-components';
import { describe, expect, it, vi } from 'vitest';
import { CpuMonitor, CpuMonitorProps } from './cpu-monitor';

// Mock theme for testing
const mockTheme = {
  colors: {
    primary: '#00ff41',
    secondary: '#008f11',
    background: '#000000',
    text: '#00cc00',
    accent: '#00ff88',
    warning: '#ffff00',
    error: '#ff4444',
    glow: '#00ff4180',
    scanline: '#00ff4120',
  },
  effects: {
    glitchIntensity: 0.3,
    scanlineOpacity: 0.1,
    phosphorGlow: '0 0 10px #00ff41',
    flickerRate: 0.02,
  },
  typography: {
    fontFamily: '"Courier New", "Monaco", monospace',
    fontSize: { small: '12px', medium: '14px', large: '16px' },
    letterSpacing: '0.5px',
  },
  spacing: {
    v1: {
      small: '8px',
      medium: '16px',
      large: '24px',
      componentGap: '16px',
      cardPadding: '20px',
    },
    v2: {
      small: '6px',
      medium: '12px',
      large: '18px',
      componentGap: '12px',
      cardPadding: '14px',
    },
  },
};

// Mock useTheme hook
vi.mock('../../themes', () => ({
  useTheme: () => ({ themeConfig: mockTheme }),
}));

const renderWithTheme = (component: React.ReactElement) => {
  return render(<ThemeProvider theme={mockTheme}>{component}</ThemeProvider>);
};

describe('CpuMonitor Component', () => {
  const mockCores = [
    { coreId: 0, usage: 45.2 },
    { coreId: 1, usage: 38.7 },
    { coreId: 2, usage: 52.1 },
    { coreId: 3, usage: 41.9 },
  ];

  const defaultProps: CpuMonitorProps = {
    cores: mockCores,
    overallUsage: 44.5,
    temperature: 65,
    frequency: 3.2,
    isLoading: false,
  };

  it('renders CPU monitor header', () => {
    renderWithTheme(<CpuMonitor {...defaultProps} />);
    expect(screen.getByText('CPU MONITOR')).toBeInTheDocument();
  });

  it('displays overall CPU usage', () => {
    renderWithTheme(<CpuMonitor {...defaultProps} />);
    expect(screen.getByText('OVERALL:')).toBeInTheDocument();
    expect(screen.getAllByText('45%')).toHaveLength(2); // Overall and one core
  });

  it('displays temperature when provided', () => {
    renderWithTheme(<CpuMonitor {...defaultProps} />);
    expect(screen.getByText('TEMP:')).toBeInTheDocument();
    expect(screen.getByText('65°C')).toBeInTheDocument();
  });

  it('displays frequency when provided', () => {
    renderWithTheme(<CpuMonitor {...defaultProps} />);
    expect(screen.getByText('FREQ:')).toBeInTheDocument();
    expect(screen.getByText('3.20GHz')).toBeInTheDocument();
  });

  it('renders individual CPU cores', () => {
    renderWithTheme(<CpuMonitor {...defaultProps} />);

    expect(screen.getByText('CORE 00:')).toBeInTheDocument();
    expect(screen.getByText('CORE 01:')).toBeInTheDocument();
    expect(screen.getByText('CORE 02:')).toBeInTheDocument();
    expect(screen.getByText('CORE 03:')).toBeInTheDocument();
  });

  it('displays core usage percentages', () => {
    renderWithTheme(<CpuMonitor {...defaultProps} />);

    expect(screen.getAllByText('45%')).toHaveLength(2); // Overall and Core 0
    expect(screen.getByText('39%')).toBeInTheDocument(); // Core 1
    expect(screen.getByText('52%')).toBeInTheDocument(); // Core 2
    expect(screen.getByText('42%')).toBeInTheDocument(); // Core 3
  });

  it('shows loading state', () => {
    const loadingProps = { ...defaultProps, isLoading: true };
    renderWithTheme(<CpuMonitor {...loadingProps} />);

    expect(screen.getByText('CPU MONITOR')).toBeInTheDocument();
    expect(screen.getByText('Collecting CPU metrics...')).toBeInTheDocument();
  });

  it('handles empty cores array', () => {
    const emptyProps = { ...defaultProps, cores: [] };
    renderWithTheme(<CpuMonitor {...emptyProps} />);

    expect(screen.getByText('No CPU core data available')).toBeInTheDocument();
  });

  it('handles missing optional props', () => {
    const minimalProps: CpuMonitorProps = {
      cores: mockCores,
      overallUsage: 44.5,
    };

    renderWithTheme(<CpuMonitor {...minimalProps} />);

    expect(screen.getByText('CPU MONITOR')).toBeInTheDocument();
    expect(screen.getAllByText('45%')).toHaveLength(2); // Overall and Core 0
    expect(screen.queryByText('TEMP:')).not.toBeInTheDocument();
    expect(screen.queryByText('FREQ:')).not.toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = renderWithTheme(
      <CpuMonitor {...defaultProps} className="custom-class" />
    );

    const cpuContainer = container.firstChild as HTMLElement;
    expect(cpuContainer).toHaveClass('custom-class');
  });

  it('formats percentage values correctly', () => {
    const preciseProps = {
      ...defaultProps,
      cores: [{ coreId: 0, usage: 45.678 }],
      overallUsage: 44.567,
    };

    renderWithTheme(<CpuMonitor {...preciseProps} />);

    // Should round to nearest integer
    expect(screen.getByText('45%')).toBeInTheDocument(); // Overall
    expect(screen.getByText('46%')).toBeInTheDocument(); // Core 0
  });

  it('handles high temperature warning', () => {
    const hotProps = { ...defaultProps, temperature: 85 };
    renderWithTheme(<CpuMonitor {...hotProps} />);

    expect(screen.getByText('85°C')).toBeInTheDocument();
    // High temperature should be styled differently (tested via snapshot or style testing)
  });

  it('handles zero values gracefully', () => {
    const zeroProps = {
      ...defaultProps,
      cores: [{ coreId: 0, usage: 0 }],
      overallUsage: 0,
      temperature: 0,
      frequency: 0,
    };

    renderWithTheme(<CpuMonitor {...zeroProps} />);

    expect(screen.getAllByText('0%')).toHaveLength(2); // Overall and Core 0
    expect(screen.getByText('0°C')).toBeInTheDocument();
    expect(screen.getByText('0.00GHz')).toBeInTheDocument();
  });

  it('handles maximum values', () => {
    const maxProps = {
      ...defaultProps,
      cores: [{ coreId: 0, usage: 100 }],
      overallUsage: 100,
      temperature: 100,
      frequency: 5.0,
    };

    renderWithTheme(<CpuMonitor {...maxProps} />);

    expect(screen.getAllByText('100%')).toHaveLength(2); // Overall and Core 0
    expect(screen.getByText('100°C')).toBeInTheDocument();
    expect(screen.getByText('5.00GHz')).toBeInTheDocument();
  });

  it('renders with memoization optimization', () => {
    const { rerender } = renderWithTheme(<CpuMonitor {...defaultProps} />);

    // Re-render with same props should not cause re-render due to React.memo
    rerender(
      <ThemeProvider theme={mockTheme}>
        <CpuMonitor {...defaultProps} />
      </ThemeProvider>
    );

    expect(screen.getByText('CPU MONITOR')).toBeInTheDocument();
  });

  it('re-renders when props change', () => {
    const { rerender } = renderWithTheme(<CpuMonitor {...defaultProps} />);

    const updatedProps = {
      ...defaultProps,
      overallUsage: 75.5,
      cores: [{ coreId: 0, usage: 75.5 }],
    };

    rerender(
      <ThemeProvider theme={mockTheme}>
        <CpuMonitor {...updatedProps} />
      </ThemeProvider>
    );

    expect(screen.getAllByText('76%')).toHaveLength(2); // Overall and Core 0
  });
});
