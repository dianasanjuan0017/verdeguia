import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/figtree'
import App from './App.jsx'
import './styles.css'

// Sin StrictMode a propósito: en desarrollo duplicaría el registro de accesos.
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
)
