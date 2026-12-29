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
import './ux.css'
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

// The splash in index.html spells out the logo. With the app loaded, let that finish, grow the dot over the
// screen and fade the app in from lime.
const GROW_MS = 350
function open() {
  const wipe = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'splash-wipe' }))
  wipe.addEventListener('animationend', () => wipe.remove())
  show()
}
let leaving = false
function leave() {
  if (leaving) return
  leaving = true
  document.querySelector('.splash')?.classList.add('splash-leave')
  setTimeout(open, GROW_MS)
}
if (window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) {
  // The animation's own clock: it starts when the page is first drawn, which can be long after the request.
  const intro = document.querySelector('.wm-dot')?.getAnimations?.() ?? []
  void Promise.all(intro.map((a) => a.finished)).then(leave, leave)
  // A background tab does not run animations; do not wait for them forever.
  setTimeout(leave, 3000)
} else show()
