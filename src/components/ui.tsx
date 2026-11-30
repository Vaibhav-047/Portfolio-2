import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { isTodo } from '../data/portfolio'
import { go } from '../lib/state'

/** Renders text, turning every [TODO: …] into a visible placeholder. */
export const T = ({ children }: { children: string }) => (
  <>{children.split(/(\[TODO[^\]]*\])/).map((s, i) => (s.startsWith('[TODO') ? <span key={i} className="todo">{s.slice(1, -1)}</span> : s))}</>
)

/** A link, or nothing while its URL is missing. */
export function Out({ href, children, className = 'lnk' }: { href: string; children: ReactNode; className?: string }) {
  if (isTodo(href)) return null
  const ext = href.startsWith('http')
  return <a className={className} href={href} data-cursor="brush" {...(ext && { target: '_blank', rel: 'noreferrer' })}>{children}{ext && <span className="sr-only"> (opens in a new tab)</span>}</a>
}
export const RecruiterLink = ({ className = '', children }: { className?: string; children: ReactNode }) => (
  <a href="/recruiter" className={className} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go('/recruiter') }}>{children}</a>
)
export const Pic = ({ name, className = '', eager = false, sizes = '100vw' }: { name: string; className?: string; eager?: boolean; sizes?: string }) => (
  <img className={className} alt="" src={`/art/${name}-1600.webp`} srcSet={`/art/${name}-800.webp 800w, /art/${name}-1600.webp 1600w`} sizes={sizes} width={1600} height={900} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />
)

/** Native modal: the browser traps focus and handles Escape; we restore focus, since React unmounts rather than closes. */
export function Dialog({ title, onClose, children, className = '', hideTitle = false, kind = 'shoji' }: { title: string; onClose: () => void; children: ReactNode; className?: string; hideTitle?: boolean; kind?: 'shoji' | 'unroll' | '' }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const d = ref.current!
    d.showModal()
    return () => {
      d.close()
      const back = before?.isConnected && before !== document.body ? before : document.getElementById('nav-home')
      back?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog ref={ref} aria-label={title.replace(/[[\]]/g, '')} className={`m-auto ${kind} ${className}`} data-lenis-prevent onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => e.target === ref.current && onClose()}>
      {kind === 'shoji' && <><div className="shoji-l" aria-hidden /><div className="shoji-r" aria-hidden /></>}
      <div className="relative flex h-full flex-col">
        {!hideTitle && (
          <div className="flex items-center justify-between gap-4 border-b border-current/25 px-5 py-2">
            <h2 className="display text-2xl"><T>{title}</T></h2>
            <button className="icon-btn" onClick={onClose} aria-label="Close"><X aria-hidden /></button>
          </div>
        )}
        {children}
      </div>
    </dialog>
  )
}
export const SHEET = 'lacquer w-[min(640px,calc(100vw-24px))] max-h-[calc(100dvh-32px)] overflow-y-auto'
