import { lazy, StrictMode, Suspense } from 'react'
import { APP_NAME } from './brand'
import { createRoot } from 'react-dom/client'
import './tokens.css'
import './index.css'
import './nav.css'
import './tree.css'
import './motion.css'
import './skeleton.css'
import './touch.css'
import './tutorial.css'
import App from './App.tsx'
import { startTheme } from './lib/theme.ts'

startTheme()

const AdminEntry = lazy(() => import('./admin/AdminEntry.tsx'))
const wantsAdmin = window.location.hash === '#admin'
// Same splash as index.html, so the screen does not go blank while the admin chunk loads.
const splash = (
  <div className="splash" role="status" aria-label={APP_NAME}>
    <span className="splash-brand" aria-hidden="true">{APP_NAME}</span>
  </div>
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {wantsAdmin ? (
      <Suspense fallback={splash}>
        <AdminEntry>
          <App />
        </AdminEntry>
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
