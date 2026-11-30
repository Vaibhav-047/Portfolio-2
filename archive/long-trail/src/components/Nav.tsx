import { Backpack, Menu, Settings as Cog, Volume2, VolumeX } from 'lucide-react'
import { places } from '../data/places'
import { portfolio as p } from '../data/portfolio'
import { scrollToId, setUi, travel, useUi } from '../lib/state'
import { Dialog, RecruiterLink, SHEET } from './ui'

export const SoundToggle = () => {
  const { sound } = useUi()
  return <button className="icon-btn" aria-pressed={sound} aria-label="Sound" title={sound ? 'Turn sound off' : 'Turn sound on'} onClick={() => setUi({ sound: !sound })}>{sound ? <Volume2 aria-hidden size={20} /> : <VolumeX aria-hidden size={20} />}</button>
}

export default function Nav() {
  const { section, dialog, replay } = useUi()
  return (
    <>
      <a href="#territory" className="btn btn-primary fixed left-2 top-2 z-60 -translate-y-24 focus:translate-y-0" onClick={(e) => { e.preventDefault(); scrollToId('territory') }}>Skip to the map</a>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-[#5d4636] bg-ink">
        <nav aria-label="Main" className="mx-auto flex h-14 max-w-7xl items-center gap-1 px-2 sm:px-4">
          <a href="/" aria-label={`${p.name.monogram}, ${p.name.full}, back to the opening`} className="display icon-btn mr-2 text-2xl text-ochre" onClick={(e) => { e.preventDefault(); scrollToId('opening') }}>{p.name.monogram}</a>
          <ul className="hidden flex-1 lg:flex">
            {[{ id: 'territory', nav: 'Map' }, ...places].map((x) => (
              <li key={x.id}>
                <a href={`#${x.id}`} aria-current={section === x.id ? 'true' : undefined} className="group slab relative flex min-h-11 items-center px-2.5 text-[.9rem] xl:px-4" onClick={(e) => { e.preventDefault(); travel(x.id) }}>
                  {x.nav}<span aria-hidden className={`absolute inset-x-2.5 bottom-1 h-[3px] origin-left bg-ochre transition-transform ${section === x.id ? '' : 'scale-x-0 group-hover:scale-x-50'}`} />
                </a>
              </li>
            ))}
          </ul>
          <div className="ml-auto flex items-center">
            <SoundToggle />
            <button id="saddlebag-btn" className="icon-btn" aria-label="Saddlebag" title="Saddlebag" onClick={() => setUi({ dialog: 'saddlebag' })}><Backpack aria-hidden size={20} /></button>
            <button className="icon-btn max-sm:hidden" aria-label="Settings" title="Settings" onClick={() => setUi({ dialog: 'settings' })}><Cog aria-hidden size={20} /></button>
            <RecruiterLink className="slab ml-1 flex min-h-11 items-center border border-[#7d6450] px-3 text-[.9rem] leading-tight hover:border-ochre">Recruiter<span className="max-[419px]:sr-only">&nbsp;Mode</span></RecruiterLink>
            <button className="icon-btn ml-1 lg:hidden" aria-label="Menu" aria-haspopup="dialog" onClick={() => setUi({ dialog: 'menu' })}><Menu aria-hidden size={22} /></button>
          </div>
        </nav>
      </header>
      {dialog === 'menu' && (
        <Dialog title="Menu" onClose={() => setUi({ dialog: null })} className={SHEET}>
          <ul className="p-3">
            {[{ id: 'opening', nav: 'Opening', section: 'The start' }, { id: 'territory', nav: 'Map', section: 'Choose your trail' }, ...places].map((x) => (
              <li key={x.id}><button className="flex min-h-12 w-full items-center justify-between gap-4 border-b border-[#5d4636] px-3 text-left hover:bg-ink" onClick={() => travel(x.id)}><span className="slab">{x.nav}</span><span className="text-muted">{x.section}</span></button></li>
            ))}
            <li><button className="lnk px-3" onClick={() => setUi({ dialog: null, tour: true })}>Guided tour</button></li>
            <li><button className="lnk px-3" onClick={() => { scrollTo(0, 0); setUi({ dialog: null, replay: replay + 1 }) }}>Replay opening</button></li>
            <li><button className="lnk px-3" onClick={() => setUi({ dialog: 'settings' })}>Settings</button></li>
            <li><RecruiterLink className="lnk px-3">Recruiter Mode</RecruiterLink></li>
          </ul>
        </Dialog>
      )}
    </>
  )
}
