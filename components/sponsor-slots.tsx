import {ArrowUpRight} from 'lucide-react';
import {mailtoLink} from '@/lib/contact';
import './sponsor-slots.css';

const placements={left:[1,2,3,4],right:[5,6,7,8]} as const;

export function SponsorSlots({side}:{side:'left'|'right'}){
 return <aside className={'studio-sponsors studio-sponsors-'+side} aria-label={side==='left'?'Left sponsorship placements':'Right sponsorship placements'}>
  <div className="studio-sponsors-heading">
   <p className="studio-sponsors-kicker">Sponsorship</p>
   <a className="studio-sponsors-contact" href="/contact#sponsorship">Advertise here</a>
  </div>
  <div className="studio-sponsors-grid">
   {placements[side].map(slot=><article className="studio-sponsor-card" key={slot} data-sponsor-slot={slot}>
    <div className="studio-sponsor-meta"><span>Sponsor slot</span><span>0{slot}</span></div>
    <h3>Your brand here</h3>
    <p>Available</p>
    <a href={mailtoLink('sponsorship', 'Interested in sponsorship slot '+slot)} aria-label={'Enquire about sponsorship slot '+slot}>Enquire <ArrowUpRight size={13} aria-hidden="true"/></a>
   </article>)}
  </div>
 </aside>;
}
