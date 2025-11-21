import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { I18nProvider } from './i18n'
import './index.css'
import './styles/rtl-support.css' // Importar estilos RTL
import App from './App.tsx'

// Cargar utilidades de testing en desarrollo
if (import.meta.env.DEV) {
  import('./utils/regional-test-utils').then(({ showRegionalHelp }) => {
    console.log('🧪 Utilidades de testing cargadas - ejecuta showRegionalHelp() para ver comandos');
    showRegionalHelp();
  }).catch(() => {
    // Silenciar errores en producción
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <I18nProvider defaultLanguage="es">
        <App />
      </I18nProvider>
    </ErrorBoundary>
  </StrictMode>,
)
