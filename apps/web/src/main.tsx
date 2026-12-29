import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeProvider } from '@/components/ThemeProvider'
import { registerServiceWorker } from '@/lib/pwa'
import { initPwaInstallListener } from '@/lib/pwa-install'
import { queryClient } from '@/lib/query-client'
import './index.css'
import { router } from './router'

registerServiceWorker()
initPwaInstallListener()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
)
