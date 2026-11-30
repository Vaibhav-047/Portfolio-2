import { lazy, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/rye/latin-400.css'
import '@fontsource-variable/roboto-slab/wght.css'
import '@fontsource-variable/source-serif-4/wght.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './index.css'
import { path, useReduced } from './lib/state'
import { useStore } from './lib/store'

const World = lazy(() => import('./World'))
const Recruiter = lazy(() => import('./Recruiter'))

function App() {
  const p = useStore(path)
  const motionOff = useReduced()
  useEffect(() => {
    const f = () => path.set(location.pathname)
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.motion = motionOff ? 'reduced' : 'full'
  }, [motionOff])
  return <Suspense fallback={null}>{p.replace(/\/$/, '') === '/recruiter' ? <Recruiter /> : <World />}</Suspense>
}
createRoot(document.getElementById('root')!).render(<App />)
