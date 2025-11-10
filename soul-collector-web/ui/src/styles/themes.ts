/**
 * Necro-CRT Theme System
 * Implements the haunting retro-CRT aesthetic with two theme variants
 */

export interface ThemeConfig {
  colors: {
    primary: string; // Main text color
    secondary: string; // Secondary text/borders
    background: string; // Main background
    accent: string; // Highlights and alerts
    glow: string; // Phosphor glow effect
    scanline: string; // Scanline overlay color
  };
  effects: {
    glitchIntensity: number;
    scanlineOpacity: number;
    phosphorGlow: string;
    flickerRate: number;
  };
  typography: {
    fontFamily: string;
    fontSize: Record<string, string>;
    letterSpacing: string;
  };
  spacing: {
    v1: {
      small: string;
      medium: string;
      large: string;
      componentGap: string;
      cardPadding: string;
    };
    v2: {
      small: string;
      medium: string;
      large: string;
      componentGap: string;
      cardPadding: string;
    };
  };
}

export type ThemeType = 'retro-green' | 'kiro-purple-ghost';

/**
 * Retro Green Theme - Classic matrix terminal aesthetic
 */
export const retroGreenTheme: ThemeConfig = {
  colors: {
    primary: '#00ff41', // Bright matrix green
    secondary: '#008f11', // Darker green for borders
    background: '#000000', // Pure black background
    accent: '#00ff41', // Same as primary for consistency
    glow: '#00ff4180', // Semi-transparent green glow
    scanline: '#00ff4120', // Subtle green scanlines
  },
  effects: {
    glitchIntensity: 0.3,
    scanlineOpacity: 0.1,
    phosphorGlow: '0 0 10px #00ff41',
    flickerRate: 0.02,
  },
  typography: {
    fontFamily: '"Courier New", "Monaco", monospace',
    fontSize: {
      small: '12px',
      medium: '14px',
      large: '16px',
      xlarge: '18px',
      xxlarge: '24px',
    },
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
      small: '6px', // 25% reduction from 8px
      medium: '12px', // 25% reduction from 16px
      large: '18px', // 25% reduction from 24px
      componentGap: '12px', // 25% reduction from 16px
      cardPadding: '14px', // 30% reduction from 20px
    },
  },
};

/**
 * Kiro Purple Ghost Theme - Haunting purple aesthetic
 */
export const kiroPurpleGhostTheme: ThemeConfig = {
  colors: {
    primary: '#b794f6', // Soft purple
    secondary: '#805ad5', // Deeper purple for borders
    background: '#1a0b2e', // Dark purple-black background
    accent: '#e9d8fd', // Light purple for highlights
    glow: '#b794f680', // Semi-transparent purple glow
    scanline: '#b794f620', // Subtle purple scanlines
  },
  effects: {
    glitchIntensity: 0.4,
    scanlineOpacity: 0.15,
    phosphorGlow: '0 0 15px #b794f6',
    flickerRate: 0.025,
  },
  typography: {
    fontFamily: '"Fira Code", "Courier New", monospace',
    fontSize: {
      small: '12px',
      medium: '14px',
      large: '16px',
      xlarge: '18px',
      xxlarge: '24px',
    },
    letterSpacing: '0.8px',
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
      small: '6px', // 25% reduction from 8px
      medium: '12px', // 25% reduction from 16px
      large: '18px', // 25% reduction from 24px
      componentGap: '12px', // 25% reduction from 16px
      cardPadding: '14px', // 30% reduction from 20px
    },
  },
};

/**
 * Theme configuration mapping
 */
export const themeConfigs: Record<ThemeType, ThemeConfig> = {
  'retro-green': retroGreenTheme,
  'kiro-purple-ghost': kiroPurpleGhostTheme,
};

/**
 * Apply theme configuration to DOM via CSS custom properties
 * Enables instant theme switching across all components
 */
export const applyThemeToDOM = (theme: ThemeConfig): void => {
  const root = document.documentElement;

  // Apply color variables
  Object.entries(theme.colors).forEach(([key, value]) => {
    root.style.setProperty(`--color-${key}`, value);
  });

  // Apply effect variables
  Object.entries(theme.effects).forEach(([key, value]) => {
    root.style.setProperty(`--effect-${key}`, value.toString());
  });

  // Apply typography variables
  root.style.setProperty('--font-family', theme.typography.fontFamily);
  root.style.setProperty('--letter-spacing', theme.typography.letterSpacing);

  Object.entries(theme.typography.fontSize).forEach(([key, value]) => {
    root.style.setProperty(`--font-size-${key}`, value);
  });

  // Apply spacing variables for both v1 and v2
  Object.entries(theme.spacing.v1).forEach(([key, value]) => {
    root.style.setProperty(`--spacing-v1-${key}`, value);
  });

  Object.entries(theme.spacing.v2).forEach(([key, value]) => {
    root.style.setProperty(`--spacing-v2-${key}`, value);
  });
};

/**
 * Get theme configuration by type
 */
export const getThemeConfig = (themeType: ThemeType): ThemeConfig => {
  return themeConfigs[themeType];
};
