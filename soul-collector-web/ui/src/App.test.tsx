/**
 * Basic tests for the Soul Collector UI App component
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App Component', () => {
  it('renders the main heading', () => {
    render(<App />);

    // Use getAllByRole to handle multiple headings and check the first one
    const headings = screen.getAllByRole('heading', {
      name: /soul collector/i,
    });
    expect(headings.length).toBeGreaterThan(0);
    expect(headings[0]).toBeInTheDocument();
  });

  it('displays the subtitle', () => {
    render(<App />);

    const subtitle = screen.getByText(/data-mancy bridge :: system monitor/i);
    expect(subtitle).toBeInTheDocument();
  });

  it('shows the initialization message', () => {
    render(<App />);

    // Check for the actual initialization text that appears in the loading state
    const message = screen.getByText(/collecting cpu metrics/i);
    expect(message).toBeInTheDocument();
  });

  it('renders the app container', () => {
    render(<App />);

    const container = screen.getByTestId('app-container');
    expect(container).toBeInTheDocument();
  });
});
