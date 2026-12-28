import { lazy, StrictMode, Suspense } from 'react'
import { APP_NAME } from './brand'
import { createRoot } from 'react-dom/client'
import './tokens.css'
import './index.css'
import './nav.css'
import './timer.css'
import './tree.css'
import './motion.css'
import './skeleton.css'
import './touch.css'
import App from './App.tsx'
import { startTheme } from './lib/theme.ts'
import { startAppIcon } from './lib/appIcon.ts'

startTheme()
startAppIcon()

const AdminEntry = lazy(() => import('./admin/AdminEntry.tsx'))
const wantsAdmin = window.location.hash === '#admin'
// Same splash as index.html, so the screen does not go blank while the admin chunk loads.
const splash = (
  <div className="splash" role="status" aria-label={APP_NAME}>
    <span className="splash-brand" aria-hidden="true">{APP_NAME}</span>
  </div>
)

const show = () => createRoot(document.getElementById('root')!).render(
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

// The splash in index.html spells out the logo. Leave it up until that has played, unless motion is turned down.
const SPLASH_MS = 1550
const animates = window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches
// The dot has filled the screen by then, so the app fades in from lime.
function open() {
  const wipe = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'splash-wipe' }))
  wipe.addEventListener('animationend', () => wipe.remove())
  show()
}
if (animates) setTimeout(open, Math.max(0, SPLASH_MS - performance.now()))
else show()
