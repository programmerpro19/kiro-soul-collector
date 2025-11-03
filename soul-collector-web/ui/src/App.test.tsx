/**
 * Basic tests for the Soul Collector UI App component
 */

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

describe('App Component', () => {
  it('renders the main heading', () => {
    render(<App />)
    
    const heading = screen.getByRole('heading', { name: /soul collector/i })
    expect(heading).toBeInTheDocument()
  })

  it('displays the subtitle', () => {
    render(<App />)
    
    const subtitle = screen.getByText(/data-mancy bridge :: system monitor/i)
    expect(subtitle).toBeInTheDocument()
  })

  it('shows the initialization message', () => {
    render(<App />)
    
    const message = screen.getByText(/web interface initialized/i)
    expect(message).toBeInTheDocument()
  })

  it('renders the app container', () => {
    render(<App />)
    
    const container = screen.getByTestId('app-container')
    expect(container).toBeInTheDocument()
  })
})