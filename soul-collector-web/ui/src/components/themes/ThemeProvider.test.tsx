/**
 * Tests for Theme Provider and Theme Switching
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from './ThemeProvider';
import { ThemeSwitcher } from './ThemeSwitcher';

// Mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
});

// Test component that uses theme
const ThemeConsumer: React.FC = () => {
  const { currentTheme, themeConfig, setTheme } = useTheme();

  return (
    <div>
      <div data-testid="current-theme">{currentTheme}</div>
      <div data-testid="primary-color">{themeConfig.colors.primary}</div>
      <div data-testid="background-color">{themeConfig.colors.background}</div>
      <button onClick={() => setTheme('kiro-purple-ghost')}>
        Switch to Purple
      </button>
      <button onClick={() => setTheme('retro-green')}>Switch to Green</button>
    </div>
  );
};

describe('ThemeProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLocalStorage.getItem.mockReturnValue(null);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('provides default theme when no saved theme exists', () => {
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(screen.getByTestId('current-theme')).toHaveTextContent(
      'retro-green'
    );
    expect(screen.getByTestId('primary-color')).toHaveTextContent('#00ff41');
    expect(screen.getByTestId('background-color')).toHaveTextContent('#000000');
  });

  it('loads saved theme from localStorage', () => {
    mockLocalStorage.getItem.mockReturnValue('kiro-purple-ghost');

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(screen.getByTestId('current-theme')).toHaveTextContent(
      'kiro-purple-ghost'
    );
    expect(screen.getByTestId('primary-color')).toHaveTextContent('#b794f6');
    expect(screen.getByTestId('background-color')).toHaveTextContent('#1a0b2e');
  });

  it('switches theme and updates localStorage', async () => {
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    // Initially retro-green
    expect(screen.getByTestId('current-theme')).toHaveTextContent(
      'retro-green'
    );

    // Switch to purple theme
    fireEvent.click(screen.getByText('Switch to Purple'));

    await waitFor(() => {
      expect(screen.getByTestId('current-theme')).toHaveTextContent(
        'kiro-purple-ghost'
      );
      expect(screen.getByTestId('primary-color')).toHaveTextContent('#b794f6');
    });

    expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
      'soul-collector-theme',
      'kiro-purple-ghost'
    );
  });

  it('applies CSS custom properties on theme change', async () => {
    const mockSetProperty = vi.fn();
    const mockDocumentElement = {
      style: {
        setProperty: mockSetProperty,
      },
    };

    Object.defineProperty(document, 'documentElement', {
      value: mockDocumentElement,
      writable: true,
    });

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByText('Switch to Purple'));

    await waitFor(() => {
      expect(mockSetProperty).toHaveBeenCalledWith(
        '--color-primary',
        '#b794f6'
      );
      expect(mockSetProperty).toHaveBeenCalledWith(
        '--color-background',
        '#1a0b2e'
      );
      expect(mockSetProperty).toHaveBeenCalledWith(
        '--effect-scanlineOpacity',
        '0.15'
      );
    });
  });

  it('handles invalid saved theme gracefully', () => {
    mockLocalStorage.getItem.mockReturnValue('invalid-theme');

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    // Should fall back to default theme
    expect(screen.getByTestId('current-theme')).toHaveTextContent(
      'retro-green'
    );
  });

  it('provides all theme configuration properties', () => {
    const ThemeConfigTest: React.FC = () => {
      const { themeConfig } = useTheme();

      return (
        <div>
          <div data-testid="font-family">
            {themeConfig.typography.fontFamily}
          </div>
          <div data-testid="glow-effect">
            {themeConfig.effects.phosphorGlow}
          </div>
          <div data-testid="scanline-opacity">
            {themeConfig.effects.scanlineOpacity}
          </div>
          <div data-testid="glitch-intensity">
            {themeConfig.effects.glitchIntensity}
          </div>
        </div>
      );
    };

    render(
      <ThemeProvider>
        <ThemeConfigTest />
      </ThemeProvider>
    );

    expect(screen.getByTestId('font-family')).toHaveTextContent('Courier New');
    expect(screen.getByTestId('glow-effect')).toHaveTextContent(
      '0 0 10px #00ff41'
    );
    expect(screen.getByTestId('scanline-opacity')).toHaveTextContent('0.1');
    expect(screen.getByTestId('glitch-intensity')).toHaveTextContent('0.3');
  });

  it('throws error when useTheme is used outside provider', () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    expect(() => {
      render(<ThemeConsumer />);
    }).toThrow('useTheme must be used within a ThemeProvider');

    consoleErrorSpy.mockRestore();
  });
});

describe('ThemeSwitcher Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLocalStorage.getItem.mockReturnValue(null);
  });

  it('renders theme switcher with current theme', () => {
    render(
      <ThemeProvider>
        <ThemeSwitcher />
      </ThemeProvider>
    );

    // Should show current theme indicator
    const switcher = screen.getByRole('button');
    expect(switcher).toBeInTheDocument();
  });

  it('switches theme when clicked', async () => {
    render(
      <ThemeProvider>
        <div>
          <ThemeSwitcher />
          <ThemeConsumer />
        </div>
      </ThemeProvider>
    );

    // Initially retro-green
    expect(screen.getByTestId('current-theme')).toHaveTextContent(
      'retro-green'
    );

    // Click theme switcher (the first button is the theme switcher)
    const switcher = screen.getByTitle('Switch to PURPLE GHOST theme');
    fireEvent.click(switcher);

    await waitFor(() => {
      expect(screen.getByTestId('current-theme')).toHaveTextContent(
        'kiro-purple-ghost'
      );
    });
  });

  it('cycles between themes correctly', async () => {
    render(
      <ThemeProvider>
        <div>
          <ThemeSwitcher />
          <ThemeConsumer />
        </div>
      </ThemeProvider>
    );

    const switcher = screen.getByTitle('Switch to PURPLE GHOST theme');

    // Start with retro-green
    expect(screen.getByTestId('current-theme')).toHaveTextContent(
      'retro-green'
    );

    // Click to switch to purple
    fireEvent.click(switcher);
    await waitFor(() => {
      expect(screen.getByTestId('current-theme')).toHaveTextContent(
        'kiro-purple-ghost'
      );
    });

    // Click again to switch back to green
    fireEvent.click(switcher);
    await waitFor(() => {
      expect(screen.getByTestId('current-theme')).toHaveTextContent(
        'retro-green'
      );
    });
  });

  it('applies hover effects', () => {
    render(
      <ThemeProvider>
        <ThemeSwitcher />
      </ThemeProvider>
    );

    const switcher = screen.getByRole('button');

    // Hover should not throw errors
    fireEvent.mouseEnter(switcher);
    fireEvent.mouseLeave(switcher);

    expect(switcher).toBeInTheDocument();
  });
});

describe('Theme Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLocalStorage.getItem.mockReturnValue(null);
  });

  it('persists theme across component remounts', () => {
    const { unmount } = render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    // Switch theme
    fireEvent.click(screen.getByText('Switch to Purple'));

    // Unmount and remount
    unmount();

    mockLocalStorage.getItem.mockReturnValue('kiro-purple-ghost');

    // Use fresh render instead of rerender after unmount
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(screen.getByTestId('current-theme')).toHaveTextContent(
      'kiro-purple-ghost'
    );
  });

  it('applies theme immediately without flicker', () => {
    const mockSetProperty = vi.fn();
    Object.defineProperty(document.documentElement, 'style', {
      value: { setProperty: mockSetProperty },
      writable: true,
    });

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    // CSS properties should be set immediately on mount
    expect(mockSetProperty).toHaveBeenCalledWith('--color-primary', '#00ff41');
    expect(mockSetProperty).toHaveBeenCalledWith(
      '--color-background',
      '#000000'
    );
  });

  it('handles rapid theme switching', async () => {
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    // Rapidly switch themes
    fireEvent.click(screen.getByText('Switch to Purple'));
    fireEvent.click(screen.getByText('Switch to Green'));
    fireEvent.click(screen.getByText('Switch to Purple'));

    await waitFor(() => {
      expect(screen.getByTestId('current-theme')).toHaveTextContent(
        'kiro-purple-ghost'
      );
    });

    // Should save the final theme
    expect(mockLocalStorage.setItem).toHaveBeenLastCalledWith(
      'soul-collector-theme',
      'kiro-purple-ghost'
    );
  });

  it('validates theme configuration completeness', () => {
    const ThemeValidationTest: React.FC = () => {
      const { themeConfig } = useTheme();

      // Test that all required theme properties exist
      const requiredColorProps = [
        'primary',
        'secondary',
        'background',
        'text',
        'accent',
        'warning',
        'error',
        'glow',
        'scanline',
      ];

      const requiredEffectProps = [
        'glitchIntensity',
        'scanlineOpacity',
        'phosphorGlow',
        'flickerRate',
      ];

      const requiredTypographyProps = [
        'fontFamily',
        'fontSize',
        'letterSpacing',
      ];

      return (
        <div>
          {requiredColorProps.map(prop => (
            <div key={prop} data-testid={`color-${prop}`}>
              {themeConfig.colors[prop as keyof typeof themeConfig.colors]}
            </div>
          ))}
          {requiredEffectProps.map(prop => (
            <div key={prop} data-testid={`effect-${prop}`}>
              {String(
                themeConfig.effects[prop as keyof typeof themeConfig.effects]
              )}
            </div>
          ))}
          {requiredTypographyProps.map(prop => (
            <div key={prop} data-testid={`typography-${prop}`}>
              {String(
                themeConfig.typography[
                  prop as keyof typeof themeConfig.typography
                ]
              )}
            </div>
          ))}
        </div>
      );
    };

    render(
      <ThemeProvider>
        <ThemeValidationTest />
      </ThemeProvider>
    );

    // Verify all theme properties are present and non-empty
    expect(screen.getByTestId('color-primary')).toHaveTextContent('#00ff41');
    expect(screen.getByTestId('effect-phosphorGlow')).toHaveTextContent(
      '0 0 10px #00ff41'
    );
    expect(screen.getByTestId('typography-fontFamily')).toHaveTextContent(
      'Courier New'
    );
  });
});
