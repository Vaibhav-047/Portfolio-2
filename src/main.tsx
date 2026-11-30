import { lazy, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/shippori-mincho-b1/latin-800.css'
import '@fontsource/zen-kaku-gothic-new/latin-400.css'
import '@fontsource/zen-kaku-gothic-new/latin-700.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './index.css'
import { path, useStill } from './lib/state'
import { useStore } from './lib/store'

const World = lazy(() => import('./World'))
const Recruiter = lazy(() => import('./Recruiter'))

function App() {
  const p = useStore(path)
  const still = useStill()
  useEffect(() => {
    const f = () => path.set(location.pathname)
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.still = still ? '1' : '0'
  }, [still])
  return <Suspense fallback={null}>{p.replace(/\/$/, '') === '/recruiter' ? <Recruiter /> : <World />}</Suspense>
}
createRoot(document.getElementById('root')!).render(<App />)
