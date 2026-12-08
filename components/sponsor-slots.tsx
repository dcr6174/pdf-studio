import {Megaphone, Plus} from 'lucide-react';
import {mailtoLink} from '@/lib/contact';
import './sponsor-slots.css';

const placements = {left: [1, 2, 3, 4], right: [5, 6, 7, 8]};

export function SponsorSlots({side}: {side: 'left' | 'right'}) {
  return <aside className={'studio-sponsors studio-sponsors-' + side} aria-label={'Sponsor placements ' + (side === 'left' ? '1–4' : '5–8')}>
    <div className="sponsor-label"><Megaphone size={14} aria-hidden="true"/> Sponsored</div>
    <div className="studio-sponsors-grid">{placements[side].map(slot =>
      <a key={slot} className="studio-sponsor-card" data-sponsor-slot={slot}
        href={mailtoLink('sponsorship', 'Interested in sponsorship slot ' + slot)}
        aria-label={'Enquire about sponsorship slot ' + slot}>
        <span><small>Placement 0{slot}</small><strong>Your brand here</strong></span><Plus size={15} aria-hidden="true"/>
      </a>
    )}</div>
    <a className="sponsor-info" href="/contact#sponsorship">Advertise here</a>
  </aside>;
}
