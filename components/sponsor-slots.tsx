import {ArrowUpRight} from 'lucide-react';
import {mailtoLink} from '@/lib/contact';
import Image from './browser-image';
import './sponsor-slots.css';

export function SponsorSlots() {
  return <aside className="studio-sponsors" aria-label="Sponsored placements">
    <div className="sponsor-heading"><span>Sponsored</span>
      <a href="/contact#sponsorship">Advertise here <ArrowUpRight size={13} aria-hidden="true"/></a>
    </div>
    <div className="studio-sponsors-grid">
      <a className="studio-sponsor-card sponsor-partner" data-sponsor-slot="1"
        href="https://speakflew.com/" target="_blank" rel="sponsored noopener noreferrer">
        <Image src="/brand/speakflew-mark-v1.svg" width={38} height={38} alt=""/>
        <span><strong>SpeakFlew</strong><small>Practise spoken English</small></span>
        <ArrowUpRight size={15} aria-hidden="true"/>
      </a>
      {Array.from({length: 7}, (_, index) => index + 2).map(slot =>
        <a className="studio-sponsor-card" key={slot} aria-label={'Enquire about sponsorship slot ' + slot} title={'Open sponsor slot ' + slot} data-sponsor-slot={slot}
          href={mailtoLink('sponsorship', 'Interested in sponsorship slot ' + slot)}>
          <span className="slot-caption">Open<span> slot</span></span><b>{String(slot).padStart(2, '0')}</b>
        </a>)}
    </div>
  </aside>;
}
