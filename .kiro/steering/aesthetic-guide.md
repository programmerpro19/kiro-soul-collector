# Aesthetic Guide: Necro-CRT Theme System

## Core Principle: Consistent Haunting Experience

The entire UI must maintain a cohesive retro-CRT aesthetic with seamless theme switching between Retro Green and Kiro Purple Ghost themes. Every component must respect the selected theme and provide immediate visual feedback when themes change.

## Theme Architecture

### Theme Provider Pattern
```typescript
// Required: Single source of truth for theme state
interface ThemeContextValue {
  currentTheme: 'retro-green' | 'kiro-purple-ghost';
  setTheme: (theme: 'retro-green' | 'kiro-purple-ghost') => void;
  themeConfig: ThemeConfig;
}

// All components must consume theme via React Context
const { currentTheme, themeConfig } = useTheme();
```

### Theme Configuration Structure
```typescript
interface ThemeConfig {
  colors: {
    primary: string;      // Main text color
    secondary: string;    // Secondary text/borders
    background: string;   // Main background
    accent: string;       // Highlights and alerts
    glow: string;         // Phosphor glow effect
    scanline: string;     // Scanline overlay color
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
}
```

## Theme Definitions

### Retro Green Theme
```typescript
const retroGreenTheme: ThemeConfig = {
  colors: {
    primary: '#00ff41',      // Bright matrix green
    secondary: '#008f11',    // Darker green for borders
    background: '#000000',   // Pure black background
    accent: '#00ff41',       // Same as primary for consistency
    glow: '#00ff4180',       // Semi-transparent green glow
    scanline: '#00ff4120',   // Subtle green scanlines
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
};
```

### Kiro Purple Ghost Theme
```typescript
const kiroPurpleGhostTheme: ThemeConfig = {
  colors: {
    primary: '#b794f6',      // Soft purple
    secondary: '#805ad5',    // Deeper purple for borders
    background: '#1a0b2e',   // Dark purple-black background
    accent: '#e9d8fd',       // Light purple for highlights
    glow: '#b794f680',       // Semi-transparent purple glow
    scanline: '#b794f620',   // Subtle purple scanlines
  },
  effects: {
    glitchIntensity: 0.4,
    scanlineOpacity: 0.15,
    phosphorGlow: '0 0 15px #b794f6',
    flickerRate: 0.025,
  },
  typography: {
    fontFamily: '"Fira Code", "Courier New", monospace',
    fontSize: { small: '12px', medium: '14px', large: '16px' },
    letterSpacing: '0.8px',
  },
};
```

## Component Implementation Requirements

### Theme-Aware Styling
```typescript
// Every styled component must use theme values
const StyledComponent = styled.div<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.primary};
  background: ${props => props.theme.colors.background};
  font-family: ${props => props.theme.typography.fontFamily};
  
  // CRT effects must be applied consistently
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  
  &::before {
    // Scanline overlay
    background: linear-gradient(
      transparent 50%, 
      ${props => props.theme.colors.scanline} 50%
    );
    opacity: ${props => props.theme.effects.scanlineOpacity};
  }
`;
```

### Mandatory CRT Effects for All Components

#### Scanline Overlay
```css
/* Required on all containers */
.crt-scanlines::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    transparent 50%, 
    var(--scanline-color) 50%
  );
  background-size: 100% 4px;
  pointer-events: none;
  opacity: var(--scanline-opacity);
}
```

#### Screen Flicker Animation
```css
/* Required on root container */
@keyframes screen-flicker {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.98; }
}

.crt-screen {
  animation: screen-flicker var(--flicker-rate) infinite;
}
```

#### Phosphor Glow Effect
```css
/* Required on all text elements */
.crt-text {
  text-shadow: var(--phosphor-glow);
  filter: brightness(1.1);
}
```

#### Glitch Effect for Interactive Elements
```css
/* Required on buttons and interactive elements */
@keyframes glitch {
  0% { transform: translate(0); }
  20% { transform: translate(-2px, 2px); }
  40% { transform: translate(-2px, -2px); }
  60% { transform: translate(2px, 2px); }
  80% { transform: translate(2px, -2px); }
  100% { transform: translate(0); }
}

.crt-interactive:hover {
  animation: glitch 0.3s ease-in-out;
}
```

## Theme Switching Requirements

### Immediate Application
```typescript
// Theme changes must be applied instantly across all components
const handleThemeChange = (newTheme: ThemeType) => {
  // Update theme context
  setTheme(newTheme);
  
  // Persist to localStorage for next session
  localStorage.setItem('soul-collector-theme', newTheme);
  
  // Apply CSS custom properties immediately
  applyThemeToDOM(themeConfigs[newTheme]);
};
```

### CSS Custom Properties Integration
```typescript
// Required: Update CSS variables for instant theme switching
const applyThemeToDOM = (theme: ThemeConfig) => {
  const root = document.documentElement;
  
  Object.entries(theme.colors).forEach(([key, value]) => {
    root.style.setProperty(`--color-${key}`, value);
  });
  
  Object.entries(theme.effects).forEach(([key, value]) => {
    root.style.setProperty(`--effect-${key}`, value.toString());
  });
};
```

### Theme Persistence
```typescript
// Required: Theme selection must persist across sessions
const useThemePersistence = () => {
  const [theme, setTheme] = useState<ThemeType>(() => {
    const saved = localStorage.getItem('soul-collector-theme');
    return (saved as ThemeType) || 'retro-green';
  });
  
  useEffect(() => {
    localStorage.setItem('soul-collector-theme', theme);
    applyThemeToDOM(themeConfigs[theme]);
  }, [theme]);
  
  return { theme, setTheme };
};
```

## Component Consistency Rules

### Typography Hierarchy
```typescript
// All text components must use theme typography
const TextComponents = {
  Heading: styled.h1`
    font-size: ${props => props.theme.typography.fontSize.large};
    letter-spacing: ${props => props.theme.typography.letterSpacing};
  `,
  Body: styled.p`
    font-size: ${props => props.theme.typography.fontSize.medium};
  `,
  Caption: styled.span`
    font-size: ${props => props.theme.typography.fontSize.small};
  `,
};
```

### Interactive Element Standards
```typescript
// All buttons, inputs, and interactive elements must follow this pattern
const InteractiveElement = styled.button`
  background: transparent;
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  
  &:hover {
    border-color: ${props => props.theme.colors.accent};
    box-shadow: 0 0 10px ${props => props.theme.colors.glow};
  }
  
  &:focus {
    outline: 1px solid ${props => props.theme.colors.accent};
    outline-offset: 2px;
  }
`;
```

### Animation Consistency
```typescript
// All animations must respect theme timing and intensity
const useThemeAnimations = () => {
  const { themeConfig } = useTheme();
  
  return {
    glitchDuration: `${themeConfig.effects.glitchIntensity}s`,
    flickerRate: `${themeConfig.effects.flickerRate}s`,
    transitionSpeed: '0.2s ease-in-out',
  };
};
```

## Quality Assurance Requirements

### Theme Switching Test
```typescript
// Required: Every component must pass theme switching test
describe('Theme Consistency', () => {
  it('applies theme changes immediately', () => {
    const { rerender } = render(<Component theme="retro-green" />);
    
    // Verify initial theme application
    expect(screen.getByTestId('component')).toHaveStyle({
      color: retroGreenTheme.colors.primary
    });
    
    // Switch theme and verify immediate change
    rerender(<Component theme="kiro-purple-ghost" />);
    expect(screen.getByTestId('component')).toHaveStyle({
      color: kiroPurpleGhostTheme.colors.primary
    });
  });
});
```

### Visual Regression Prevention
- All components must maintain CRT effects in both themes
- No component should have hardcoded colors or fonts
- Theme switching must not cause layout shifts or flicker
- All interactive states (hover, focus, active) must be themed

## Forbidden Practices

### Never Use Hardcoded Values
- ❌ `color: #00ff41` (use theme.colors.primary)
- ❌ `font-family: 'Courier New'` (use theme.typography.fontFamily)
- ❌ Direct CSS without theme integration

### Always Use Theme System
- ✅ Theme context for all styling decisions
- ✅ CSS custom properties for instant switching
- ✅ Consistent CRT effects across all components
- ✅ Theme persistence and restoration

This ensures the haunting retro-CRT aesthetic remains consistent and immersive throughout the entire Soul Collector experience, regardless of which theme the user selects.