import { useState, type ReactNode } from 'react'
import { resetExploration, setSetting, setUi, useSettings, useUi, type Settings as S } from '../lib/state'
import { Dialog, SHEET } from './ui'

const Row = ({ label, children }: { label: string; children: ReactNode }) => <label className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 border-b border-[#5d4636] py-1"><span>{label}</span>{children}</label>

export default function Settings({ onClose }: { onClose: () => void }) {
  const s = useSettings(), { sound } = useUi()
  const [done, setDone] = useState(false)
  const pick = <K extends 'time' | 'quality' | 'cursor'>(label: string, key: K, opts: [S[K], string][]) => (
    <Row label={label}><select className="field" value={s[key]} onChange={(e) => setSetting({ [key]: e.target.value } as Partial<S>)}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Row>
  )
  const check = (label: string, key: 'reduceMotion' | 'pauseBackground' | 'hideContact') => <Row label={label}><input type="checkbox" className="h-6 w-6" checked={s[key]} onChange={(e) => setSetting({ [key]: e.target.checked })} /></Row>
  const vol = (label: string, key: 'music' | 'ambience' | 'effects') => <Row label={label}><input type="range" className="h-11 w-44" min={0} max={1} step={0.05} value={s[key]} disabled={!sound} onChange={(e) => setSetting({ [key]: +e.target.value })} /></Row>
  return (
    <Dialog title="Settings" onClose={onClose} className={SHEET}>
      <div className="px-5 pb-5">
        {pick('Time of day', 'time', [['auto', 'Auto'], ['dawn', 'Dawn'], ['golden', 'Golden hour'], ['night', 'Night']])}
        {pick('Graphics quality', 'quality', [['auto', 'Auto'], ['high', 'High'], ['low', 'Low']])}
        {check('Reduce motion', 'reduceMotion')}
        {check('Pause background', 'pauseBackground')}
        {pick('Cursor', 'cursor', [['compass', 'Compass'], ['minimal', 'Minimal'], ['native', 'Native']])}
        <Row label="Mute all sound"><input type="checkbox" className="h-6 w-6" checked={!sound} onChange={(e) => setUi({ sound: !e.target.checked })} /></Row>
        {vol('Music', 'music')}{vol('Ambience', 'ambience')}{vol('Effects', 'effects')}
        {check('Hide email and hometown', 'hideContact')}
        <div className="mt-4 flex flex-wrap items-center gap-4"><button className="btn btn-dark" onClick={() => { resetExploration(); setDone(true) }}>Reset exploration</button><p role="status">{done && 'Exploration reset.'}</p></div>
        <p className="mono mt-4 text-muted">Saved on this device only. Sound always starts muted.</p>
      </div>
    </Dialog>
  )
}
