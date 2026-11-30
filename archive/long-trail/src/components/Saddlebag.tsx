import { BookOpen, Compass, Hammer, Map as MapIcon, MessageCircleQuestion, ScrollText, Settings as Cog, TrainFront } from 'lucide-react'
import { portfolio as p } from '../data/portfolio'
import { setUi, travel } from '../lib/state'
import { Dialog, Out, RecruiterLink, SHEET } from './ui'

export default function Saddlebag({ onClose }: { onClose: () => void }) {
  const items = [
    { Icon: MapIcon, label: 'Map', f: () => travel('territory') },
    { Icon: BookOpen, label: 'Journal', f: () => travel('homestead') },
    { Icon: Hammer, label: 'Forge', f: () => travel('forge') },
    { Icon: TrainFront, label: 'Ledger', f: () => travel('depot') },
    { Icon: ScrollText, label: 'Bounties', f: () => travel('bounties') },
    { Icon: MessageCircleQuestion, label: 'Ask the Postmaster', f: () => setUi({ dialog: 'postmaster' }) },
    { Icon: Compass, label: 'Guided tour', f: () => setUi({ dialog: null, tour: true }) },
    { Icon: Cog, label: 'Settings', f: () => setUi({ dialog: 'settings' }) },
  ]
  return (
    <Dialog title="Saddlebag" onClose={onClose} className={SHEET}>
      <ul className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-4">
        {items.map(({ Icon, label, f }) => <li key={label}><button onClick={f} className="flex h-full min-h-24 w-full flex-col items-center justify-center gap-2 border border-[#7d6450] bg-ink p-2 text-center leading-tight hover:border-ochre"><Icon aria-hidden /><span className="slab">{label}</span></button></li>)}
      </ul>
      <ul className="flex flex-wrap gap-x-6 px-5 pb-5">
        <li><Out href={p.contact.github}>GitHub</Out></li><li><Out href={p.contact.linkedin}>LinkedIn</Out></li><li><Out href={p.contact.resume}>Resume</Out></li><li><RecruiterLink className="lnk">Recruiter Mode</RecruiterLink></li>
      </ul>
    </Dialog>
  )
}
