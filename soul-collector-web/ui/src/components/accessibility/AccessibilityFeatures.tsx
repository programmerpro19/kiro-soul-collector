/**
 * Accessibility Features Component
 * Provides comprehensive accessibility support for the Soul Collector interface
 */

import React, { ReactNode, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { media, spacing } from '../../styles/responsive';
import { ThemeConfig } from '../../styles/themes';
import { useTheme } from '../themes/ThemeProvider';

/**
 * Skip Navigation Props
 */
interface SkipNavigationProps {
  links: Array<{
    href: string;
    label: string;
  }>;
}

/**
 * Skip Navigation Container
 */
const SkipNavContainer = styled.div<{ theme: ThemeConfig }>`
  position: fixed;
  top: -100px;
  left: 0;
  z-index: 9999;
  transition: top 0.3s ease-in-out;

  &:focus-within {
    top: 0;
  }
`;

/**
 * Skip Navigation Link
 */
const SkipNavLink = styled.a<{ theme: ThemeConfig }>`
  display: block;
  padding: ${spacing.mobile.md};
  background: ${props => props.theme.colors.background};
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  text-decoration: none;
  border: 2px solid ${props => props.theme.colors.primary};
  box-shadow: 0 0 15px ${props => props.theme.colors.glow};
  margin: ${spacing.mobile.xs};

  &:focus {
    outline: 3px solid ${props => props.theme.colors.accent};
    outline-offset: 2px;
  }

  &:hover {
    background: rgba(0, 0, 0, 0.8);
    animation: glitch ${props => props.theme.effects.glitchIntensity}s
      ease-in-out;
  }
`;

/**
 * Skip Navigation Component
 */
export const SkipNavigation: React.FC<SkipNavigationProps> = ({ links }) => {
  const { themeConfig } = useTheme();

  return (
    <SkipNavContainer theme={themeConfig}>
      {links.map((link, index) => (
        <SkipNavLink key={index} href={link.href} theme={themeConfig}>
          {link.label}
        </SkipNavLink>
      ))}
    </SkipNavContainer>
  );
};

/**
 * Screen Reader Only Text
 */
const ScreenReaderOnly = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

/**
 * Screen Reader Text Component
 */
interface ScreenReaderTextProps {
  children: ReactNode;
}

export const ScreenReaderText: React.FC<ScreenReaderTextProps> = ({
  children,
}) => {
  return <ScreenReaderOnly>{children}</ScreenReaderOnly>;
};

/**
 * Focus Trap Props
 */
interface FocusTrapProps {
  children: ReactNode;
  active: boolean;
  className?: string;
}

/**
 * Focus Trap Component
 */
export const FocusTrap: React.FC<FocusTrapProps> = ({
  children,
  active,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const firstFocusableRef = useRef<HTMLElement | null>(null);
  const lastFocusableRef = useRef<HTMLElement | null>(null);

  /**
   * Get focusable elements
   */
  const getFocusableElements = (): HTMLElement[] => {
    if (!containerRef.current) return [];

    const focusableSelectors = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      'a[href]',
      '[tabindex]:not([tabindex="-1"])',
      '[contenteditable="true"]',
    ].join(', ');

    return Array.from(
      containerRef.current.querySelectorAll(focusableSelectors)
    );
  };

  /**
   * Handle tab key navigation
   */
  const handleKeyDown = (e: KeyboardEvent) => {
    if (!active || e.key !== 'Tab') return;

    const focusableElements = getFocusableElements();
    if (focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (e.shiftKey) {
      // Shift + Tab
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      // Tab
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  };

  /**
   * Set up focus trap
   */
  useEffect(() => {
    if (active) {
      const focusableElements = getFocusableElements();
      if (focusableElements.length > 0) {
        firstFocusableRef.current = focusableElements[0];
        lastFocusableRef.current =
          focusableElements[focusableElements.length - 1];

        // Focus first element
        firstFocusableRef.current.focus();
      }

      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [active]);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
};

/**
 * Accessible Button Props
 */
interface AccessibleButtonProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'small' | 'medium' | 'large';
}

/**
 * Accessible Button Component
 */
const AccessibleButtonContainer = styled.button<{
  theme: ThemeConfig;
  $variant: 'primary' | 'secondary' | 'danger';
  $size: 'small' | 'medium' | 'large';
}>`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${spacing.mobile.xs};

  /* Size variants */
  ${props => {
    switch (props.$size) {
      case 'small':
        return `
          padding: ${spacing.mobile.xs} ${spacing.mobile.sm};
          font-size: ${props.theme.typography.fontSize.small};
          min-height: 32px;
        `;
      case 'large':
        return `
          padding: ${spacing.mobile.lg} ${spacing.mobile.xl};
          font-size: ${props.theme.typography.fontSize.large};
          min-height: 56px;
        `;
      default:
        return `
          padding: ${spacing.mobile.sm} ${spacing.mobile.md};
          font-size: ${props.theme.typography.fontSize.medium};
          min-height: 44px;
        `;
    }
  }}

  /* Color variants */
  ${props => {
    switch (props.$variant) {
      case 'danger':
        return `
          background: rgba(255, 68, 68, 0.2);
          border: 1px solid #ff4444;
          color: #ff4444;
          text-shadow: 0 0 8px #ff4444;
          
          &:hover:not(:disabled) {
            background: rgba(255, 68, 68, 0.4);
            box-shadow: 0 0 15px #ff444480;
          }
          
          &:focus {
            outline: 2px solid #ff4444;
            outline-offset: 2px;
          }
        `;
      case 'secondary':
        return `
          background: transparent;
          border: 1px solid ${props.theme.colors.secondary};
          color: ${props.theme.colors.secondary};
          text-shadow: ${props.theme.effects.phosphorGlow};
          
          &:hover:not(:disabled) {
            border-color: ${props.theme.colors.primary};
            color: ${props.theme.colors.primary};
            box-shadow: 0 0 10px ${props.theme.colors.glow};
          }
          
          &:focus {
            outline: 2px solid ${props.theme.colors.accent};
            outline-offset: 2px;
          }
        `;
      default:
        return `
          background: rgba(0, 0, 0, 0.6);
          border: 1px solid ${props.theme.colors.primary};
          color: ${props.theme.colors.primary};
          text-shadow: ${props.theme.effects.phosphorGlow};
          
          &:hover:not(:disabled) {
            background: rgba(0, 0, 0, 0.8);
            border-color: ${props.theme.colors.accent};
            box-shadow: 0 0 15px ${props.theme.colors.glow};
          }
          
          &:focus {
            outline: 2px solid ${props.theme.colors.accent};
            outline-offset: 2px;
          }
        `;
    }
  }}

  font-family: ${props => props.theme.typography.fontFamily};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  border-radius: 0;

  /* Disabled state */
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    border-color: ${props => props.theme.colors.secondary};
    color: ${props => props.theme.colors.secondary};
    text-shadow: none;
    box-shadow: none;
  }

  /* Active state */
  &:active:not(:disabled) {
    transform: scale(0.98);
  }

  /* High contrast mode support */
  @media (prefers-contrast: high) {
    border-width: 2px;
    font-weight: bold;
  }

  /* Reduced motion support */
  @media (prefers-reduced-motion: reduce) {
    transition: none;
    animation: none;

    &:hover:not(:disabled) {
      animation: none;
    }
  }

  /* Enhanced hover effects for desktop */
  @media (hover: hover) {
    &:hover:not(:disabled) {
      animation: glitch ${props => props.theme.effects.glitchIntensity}s
        ease-in-out;
    }
  }
`;

export const AccessibleButton: React.FC<AccessibleButtonProps> = ({
  children,
  onClick,
  disabled = false,
  ariaLabel,
  ariaDescribedBy,
  className = '',
  variant = 'primary',
  size = 'medium',
}) => {
  const { themeConfig } = useTheme();

  return (
    <AccessibleButtonContainer
      theme={themeConfig}
      $variant={variant}
      $size={size}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      className={className}
      type="button"
    >
      {children}
    </AccessibleButtonContainer>
  );
};

/**
 * Live Region Props
 */
interface LiveRegionProps {
  children: ReactNode;
  politeness?: 'polite' | 'assertive' | 'off';
  atomic?: boolean;
  className?: string;
}

/**
 * Live Region Container
 */
const LiveRegionContainer = styled.div<{ theme: ThemeConfig }>`
  position: relative;
  padding: ${spacing.mobile.sm};
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid ${props => props.theme.colors.secondary};
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};

  ${media.tablet} {
    padding: ${spacing.tablet.sm};
  }

  ${media.desktop} {
    padding: ${spacing.desktop.md};
  }
`;

/**
 * Live Region Component for Screen Reader Announcements
 */
export const LiveRegion: React.FC<LiveRegionProps> = ({
  children,
  politeness = 'polite',
  atomic = false,
  className = '',
}) => {
  const { themeConfig } = useTheme();

  return (
    <LiveRegionContainer
      theme={themeConfig}
      className={className}
      aria-live={politeness}
      aria-atomic={atomic}
      role="status"
    >
      {children}
    </LiveRegionContainer>
  );
};

/**
 * Accessible Form Field Props
 */
interface AccessibleFormFieldProps {
  label: string;
  children: ReactNode;
  error?: string;
  help?: string;
  required?: boolean;
  className?: string;
}

/**
 * Form Field Container
 */
const FormFieldContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${spacing.mobile.xs};
  margin-bottom: ${spacing.mobile.md};

  ${media.tablet} {
    gap: ${spacing.tablet.xs};
    margin-bottom: ${spacing.tablet.md};
  }

  ${media.desktop} {
    gap: ${spacing.desktop.sm};
    margin-bottom: ${spacing.desktop.lg};
  }
`;

/**
 * Form Label
 */
const FormLabel = styled.label<{ theme: ThemeConfig; $required: boolean }>`
  color: ${props => props.theme.colors.primary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.medium};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  font-weight: bold;

  ${props =>
    props.$required &&
    `
    &::after {
      content: ' *';
      color: #ff4444;
      text-shadow: 0 0 8px #ff4444;
    }
  `}
`;

/**
 * Form Help Text
 */
const FormHelpText = styled.div<{ theme: ThemeConfig }>`
  color: ${props => props.theme.colors.secondary};
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: ${props => props.theme.effects.phosphorGlow};
  opacity: 0.8;
`;

/**
 * Form Error Text
 */
const FormErrorText = styled.div<{ theme: ThemeConfig }>`
  color: #ff4444;
  font-family: ${props => props.theme.typography.fontFamily};
  font-size: ${props => props.theme.typography.fontSize.small};
  letter-spacing: ${props => props.theme.typography.letterSpacing};
  text-shadow: 0 0 8px #ff4444;
  font-weight: bold;
`;

/**
 * Accessible Form Field Component
 */
export const AccessibleFormField: React.FC<AccessibleFormFieldProps> = ({
  label,
  children,
  error,
  help,
  required = false,
  className = '',
}) => {
  const { themeConfig } = useTheme();
  const fieldId = `field-${Math.random().toString(36).substr(2, 9)}`;
  const helpId = help ? `${fieldId}-help` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;

  // Clone children to add accessibility attributes
  const enhancedChildren = React.cloneElement(children as React.ReactElement, {
    id: fieldId,
    'aria-describedby':
      [helpId, errorId].filter(Boolean).join(' ') || undefined,
    'aria-invalid': error ? 'true' : undefined,
    'aria-required': required ? 'true' : undefined,
  });

  return (
    <FormFieldContainer className={className}>
      <FormLabel theme={themeConfig} htmlFor={fieldId} $required={required}>
        {label}
      </FormLabel>

      {enhancedChildren}

      {help && (
        <FormHelpText theme={themeConfig} id={helpId}>
          {help}
        </FormHelpText>
      )}

      {error && (
        <FormErrorText theme={themeConfig} id={errorId} role="alert">
          {error}
        </FormErrorText>
      )}
    </FormFieldContainer>
  );
};

/**
 * High Contrast Mode Detection Hook
 */
export const useHighContrastMode = () => {
  const [isHighContrast, setIsHighContrast] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-contrast: high)');
    setIsHighContrast(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setIsHighContrast(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return isHighContrast;
};

/**
 * Reduced Motion Detection Hook
 */
export const useReducedMotion = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReducedMotion;
};
