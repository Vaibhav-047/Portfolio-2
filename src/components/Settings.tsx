import { useState, type ReactNode } from 'react'
import { resetExploration, setSetting, setUi, useSettings, useUi, type Settings as S } from '../lib/state'
import { Dialog, SHEET } from './ui'

const Row = ({ label, children }: { label: string; children: ReactNode }) => <label className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 border-b border-[#2d3c60] py-1"><span>{label}</span>{children}</label>

export default function Settings({ onClose }: { onClose: () => void }) {
  const s = useSettings(), { sound } = useUi()
  const [done, setDone] = useState(false)
  const pick = <K extends 'time' | 'effects' | 'cursor' | 'weather'>(label: string, key: K, opts: [S[K], string][]) => <Row label={label}><select className="field" value={s[key]} onChange={(e) => setSetting({ [key]: e.target.value } as Partial<S>)}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Row>
  const check = (label: string, key: 'reduceMotion' | 'hideContact') => <Row label={label}><input type="checkbox" className="h-6 w-6" checked={s[key]} onChange={(e) => setSetting({ [key]: e.target.checked })} /></Row>
  const vol = (label: string, key: 'music' | 'ambience' | 'effectsVol') => <Row label={label}><input type="range" className="h-11 w-44" min={0} max={1} step={0.05} value={s[key]} disabled={!sound} onChange={(e) => setSetting({ [key]: +e.target.value })} /></Row>
  return (
    <Dialog title="Settings" onClose={onClose} className={SHEET}>
      <div className="px-5 pb-5">
        {pick('Effects', 'effects', [['cinematic', 'Cinematic'], ['balanced', 'Balanced'], ['still', 'Still']])}
        {pick('Time of day', 'time', [['auto', 'Auto'], ['dawn', 'Dawn mist'], ['dusk', 'Maple dusk'], ['night', 'Moonlit night'], ['snow', 'Snow']])}
        {pick('Weather at the opening', 'weather', [['auto', 'Auto'], ['leaves', 'Leaves'], ['rain', 'Rain'], ['snow', 'Snow'], ['clear', 'Clear']])}
        {check('Reduce motion', 'reduceMotion')}
        {pick('Cursor', 'cursor', [['blade', 'Blade'], ['minimal', 'Minimal'], ['native', 'Native']])}
        <Row label="Mute all sound"><input type="checkbox" className="h-6 w-6" checked={!sound} onChange={(e) => setUi({ sound: !e.target.checked })} /></Row>
        {vol('Music', 'music')}{vol('Ambience', 'ambience')}{vol('Effect sounds', 'effectsVol')}
        {check('Hide email and hometown', 'hideContact')}
        <div className="mt-4 flex flex-wrap items-center gap-4"><button className="btn btn-dark" onClick={() => { resetExploration(); setDone(true) }}>Reset exploration</button><p role="status">{done && 'Exploration reset.'}</p></div>
        <p className="data mt-4 text-mist">Saved on this device only. Sound always starts muted.</p>
      </div>
    </Dialog>
  )
}
