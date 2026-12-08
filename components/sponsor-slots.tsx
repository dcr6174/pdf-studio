import {ArrowUpRight} from 'lucide-react';
import {mailtoLink} from '@/lib/contact';
import './sponsor-slots.css';

export function SponsorSlots() {
  return <aside className="studio-sponsors" aria-label="Sponsored placements">
    <div className="sponsor-heading"><span>Sponsored</span>
      <a href="/contact#sponsorship">Advertise here <ArrowUpRight size={13} aria-hidden="true"/></a>
    </div>
    <div className="studio-sponsors-grid">
      {Array.from({length: 8}, (_, index) => index + 1).map(slot =>
        <a className="studio-sponsor-card" key={slot} data-sponsor-slot={slot}
          href={mailtoLink('sponsorship', 'Interested in sponsorship slot ' + slot)}
          aria-label={'Enquire about sponsorship slot ' + slot}>
          <span>Open slot</span><b>{String(slot).padStart(2, '0')}</b>
        </a>)}
    </div>
  </aside>;
}
