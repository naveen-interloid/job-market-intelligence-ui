import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element was not found')
}

const root = createRoot(rootElement)
const initialPath = window.location.pathname

if (initialPath === '/') {
  window.location.replace('/login')
} else if (initialPath === '/login') {
  import('./pages/Login').then(({ default: Login }) => {
    root.render(
      <StrictMode>
        <Login />
      </StrictMode>,
    )
  })
} else {
  import('./App').then(({ default: App }) => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
}
