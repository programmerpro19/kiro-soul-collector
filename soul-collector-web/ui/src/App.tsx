import styled from 'styled-components'

// Styled components for basic CRT aesthetic
const AppContainer = styled.div`
  min-height: 100vh;
  background: #000000;
  color: #00ff41;
  font-family: 'Fira Code', 'Courier New', monospace;
  padding: 20px;
  position: relative;
  
  /* CRT screen flicker effect */
  animation: screen-flicker 0.15s infinite linear;
  
  @keyframes screen-flicker {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.98; }
  }
`

const Header = styled.header`
  text-align: center;
  margin-bottom: 40px;
  
  h1 {
    font-size: 2.5rem;
    font-weight: 600;
    text-shadow: 0 0 10px #00ff41;
    margin-bottom: 10px;
    letter-spacing: 2px;
  }
  
  p {
    font-size: 1rem;
    opacity: 0.8;
    letter-spacing: 1px;
  }
`

const StatusMessage = styled.div`
  text-align: center;
  padding: 20px;
  border: 1px solid #00ff41;
  background: rgba(0, 255, 65, 0.05);
  margin: 20px auto;
  max-width: 600px;
  
  h2 {
    margin-bottom: 10px;
    font-size: 1.2rem;
  }
  
  p {
    opacity: 0.9;
    line-height: 1.6;
  }
`

function App() {
  return (
    <AppContainer role="main" data-testid="app-container">
      <Header>
        <h1>SOUL COLLECTOR</h1>
        <p>Data-Mancy Bridge :: System Monitor</p>
      </Header>
      
      <StatusMessage>
        <h2>Web Interface Initialized</h2>
        <p>
          The Soul Collector web interface project structure has been established.
          <br />
          WASM bridge layer and React components are ready for implementation.
        </p>
      </StatusMessage>
    </AppContainer>
  )
}

export default App