import { useEffect, useRef, useState } from 'react'
import { answer, suggested } from '../lib/faq'
import { useSettings } from '../lib/state'
import { sfx } from '../lib/audio'
import { Dialog, SHEET } from './ui'

export default function Archivist({ onClose }: { onClose: () => void }) {
  const { hideContact } = useSettings()
  const [q, setQ] = useState('')
  const [log, setLog] = useState<{ q: string; a: string }[]>([])
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [log])
  const ask = (text: string) => { if (!text.trim()) return; setLog([...log, { q: text, a: answer(text, hideContact) }]); setQ(''); sfx('paper') }
  return (
    <Dialog title="The Archivist" onClose={onClose} className={SHEET}>
      <div className="p-5">
        <p className="text-mist">Runs on this page, with no AI and nothing sent anywhere. Answers come only from this portfolio's own record.</p>
        <ul className="mt-3 flex flex-wrap gap-2">{suggested.map((s) => <li key={s}><button className="min-h-11 border border-[#52648c] bg-night px-3 text-left hover:border-gold" onClick={() => ask(s)}>{s}</button></li>)}</ul>
        <div role="log" aria-label="Answers" className="mt-4 max-h-64 space-y-3 overflow-y-auto" tabIndex={0}>
          {log.map((l, i) => <div key={i}><p className="text-mist">{l.q}</p><p className="border-l-4 border-gold pl-3">{l.a}</p></div>)}
          <div ref={end} />
        </div>
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(q) }}>
          <label className="sr-only" htmlFor="ar-q">Your question</label>
          <input id="ar-q" className="field min-w-0 flex-1" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask a question" maxLength={200} autoComplete="off" />
          <button className="btn btn-gold">Ask</button>
        </form>
      </div>
    </Dialog>
  )
}
