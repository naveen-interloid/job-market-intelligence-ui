import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { preloadRoute } from './routePreload'
import { prefetchCurrentUser } from './services/auth'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element was not found')
}

const root = createRoot(rootElement)
const initialPath = window.location.pathname

if (initialPath === '/' || initialPath === '/login') {
  if (initialPath === '/') {
    window.history.replaceState(null, '', '/login')
  }

  import('./pages/Login').then(({ default: Login }) => {
    root.render(
      <StrictMode>
        <Login />
      </StrictMode>,
    )
  })
} else {
  prefetchCurrentUser()
  preloadRoute(initialPath)

  import('./App').then(({ default: App }) => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
}
